import assert from "node:assert/strict";
import type { GitHubStatusApi } from "./runtime-admission-source-successor-v4.ts";
import { REPOSITORY, SOURCE_CONTEXT, gitSHA } from "./runtime-admission-source-successor-v22.ts";
import {
  PROVIDER_GET_RETRY_LIMIT,
  PROVIDER_WAIT_BUDGET_MS,
  type ProviderTransport,
} from "./runtime-admission-source-successor-v20-provider.ts";
const root = "repos/" + REPOSITORY;
const DEFAULT_TRANSPORT: ProviderTransport = {
  fetch: (url, init) => fetch(url, init),
  now: () => Date.now(),
  sleep: (milliseconds) =>
    new Promise((resolve) => {
      setTimeout(resolve, milliseconds);
    }),
  report: (message) => console.error(message),
};
type Request = (method: "GET" | "POST", path: string, body?: unknown) => Promise<unknown>;
function statusPublisher(request: Request): GitHubStatusApi["postStatus"] {
  return (head, value) => {
    gitSHA(head);
    assert.equal(value.context, SOURCE_CONTEXT);
    assert.ok(["pending", "success", "failure"].includes(value.state));
    return request("POST", root + "/statuses/" + head, value);
  };
}
function rateLimitDeadline(response: Response, now: number): number | undefined {
  const deadlines: number[] = [];
  const retryAfter = response.headers.get("retry-after");
  if (retryAfter !== null) {
    if (/^\d+$/u.test(retryAfter)) {
      const seconds = Number(retryAfter);
      const deadline = now + Math.max(1000, seconds * 1000);
      if (Number.isSafeInteger(seconds) && Number.isSafeInteger(deadline)) {
        deadlines.push(deadline);
      }
    } else {
      const deadline = Date.parse(retryAfter);
      if (
        Number.isSafeInteger(deadline) &&
        deadline > now &&
        new Date(deadline).toUTCString() === retryAfter
      ) {
        deadlines.push(deadline + 1000);
      }
    }
  }
  const reset = response.headers.get("x-ratelimit-reset");
  if (
    response.headers.get("x-ratelimit-remaining") === "0" &&
    reset !== null &&
    /^\d+$/u.test(reset)
  ) {
    const deadline = Number(reset) * 1000;
    if (Number.isSafeInteger(deadline) && deadline > now) {
      deadlines.push(deadline + 1000);
    }
  }
  return deadlines.length === 0 ? undefined : Math.max(...deadlines);
}

export function createProvider(
  token: string,
  transport: ProviderTransport = DEFAULT_TRANSPORT,
): GitHubStatusApi {
  assert.ok(token.length > 0, "Job-scoped token required");
  let queue: Promise<unknown> = Promise.resolve();
  let waitedMilliseconds = 0;
  let rateLimitRefusal: Error | undefined;

  const request = (method: "GET" | "POST", path: string, body?: unknown): Promise<unknown> => {
    assert.ok(path === root || path.startsWith(root + "/"));
    const url = "https://api.github.com/" + path;
    const serializedBody = body === undefined ? undefined : JSON.stringify(body);
    const performRequest = async (): Promise<unknown> => {
      if (rateLimitRefusal !== undefined) {
        throw rateLimitRefusal;
      }
      for (let retries = 0; ; retries += 1) {
        const response = await transport.fetch(url, {
          method,
          redirect: "error",
          signal: AbortSignal.timeout(20_000),
          headers: {
            Accept: "application/vnd.github+json",
            Authorization: "Bearer " + token,
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "agent-teams-runtime-admission-v22",
            ...(serializedBody === undefined ? {} : { "Content-Type": "application/json" }),
          },
          ...(serializedBody === undefined ? {} : { body: serializedBody }),
        });
        if (response.ok) {
          const content = await response.text();
          assert.ok(Buffer.byteLength(content) <= 16 * 1024 * 1024);
          return JSON.parse(content) as unknown;
        }
        const limited = response.status === 403 || response.status === 429;
        const limits = limited
          ? "; provider limits " +
            JSON.stringify(
              Object.fromEntries(
                [
                  "x-ratelimit-limit",
                  "x-ratelimit-remaining",
                  "x-ratelimit-reset",
                  "retry-after",
                ].map((name) => [name, response.headers.get(name)]),
              ),
            )
          : "";
        const failure = new Error(
          "Provider " + method + " failed: HTTP " + response.status + limits,
        );
        try {
          await response.body?.cancel();
        } catch {
          // Retain the actual HTTP refusal if cleanup of its unread body also fails.
        }
        if (!limited) {
          throw failure;
        }
        // Close the shared queue before any clock, header or diagnostic callback can fail.
        rateLimitRefusal = failure;
        try {
          const now = transport.now();
          if (!Number.isSafeInteger(now) || now < 0) {
            rateLimitRefusal = new Error(failure.message + "; invalid provider clock");
            transport.report(rateLimitRefusal.message);
            throw rateLimitRefusal;
          }
          const deadline = rateLimitDeadline(response, now);
          const refusal =
            method !== "GET"
              ? "POST is never retried"
              : deadline === undefined
                ? "no valid future rate-limit deadline"
                : retries >= PROVIDER_GET_RETRY_LIMIT
                  ? "GET retry limit exhausted"
                  : deadline - now > PROVIDER_WAIT_BUDGET_MS - waitedMilliseconds
                    ? "shared rate-limit wait budget exhausted"
                    : undefined;
          if (refusal !== undefined) {
            rateLimitRefusal = new Error(failure.message + "; " + refusal);
            transport.report(rateLimitRefusal.message);
            throw rateLimitRefusal;
          }
          assert.ok(deadline !== undefined);
          transport.report(
            failure.message +
              "; waiting " +
              (deadline - now) +
              "ms before GET retry " +
              (retries + 1) +
              "/" +
              PROVIDER_GET_RETRY_LIMIT,
          );
          let before = now;
          while (before < deadline) {
            const delay = deadline - before;
            if (delay > PROVIDER_WAIT_BUDGET_MS - waitedMilliseconds) {
              rateLimitRefusal = new Error(
                failure.message + "; shared rate-limit wait budget exhausted",
              );
              transport.report(rateLimitRefusal.message);
              throw rateLimitRefusal;
            }
            waitedMilliseconds += delay;
            try {
              await transport.sleep(delay);
            } catch (cause) {
              rateLimitRefusal = new Error(failure.message + "; rate-limit wait failed", { cause });
              transport.report(rateLimitRefusal.message);
              throw rateLimitRefusal;
            }
            const after = transport.now();
            if (!Number.isSafeInteger(after) || after <= before) {
              rateLimitRefusal = new Error(
                failure.message + "; provider wait did not advance its clock",
              );
              transport.report(rateLimitRefusal.message);
              throw rateLimitRefusal;
            }
            before = after;
          }
          rateLimitRefusal = undefined;
        } catch (cause) {
          if (cause === rateLimitRefusal) {
            throw cause;
          }
          rateLimitRefusal = new Error(
            (rateLimitRefusal ?? failure).message + "; rate-limit handling failed",
            { cause },
          );
          throw rateLimitRefusal;
        }
      }
    };
    const result = queue.then(performRequest);
    // All calls share one queue. A rate-limited GET holds later requests until its
    // deadline; exhaustion closes this provider instead of draining a queued burst.
    queue = result.then(
      () => null,
      () => null,
    );
    return result;
  };

  return {
    get: (path) => request("GET", path),
    postStatus: statusPublisher(request),
  };
}
