import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import {
  mapping,
  blobSHA,
  SOURCE_INPUTS,
  SOURCE_CONTEXT,
  PREDECESSOR_CONTEXT,
  MECHANISM_PATHS,
  SOURCE_REF,
  SOURCE_WORKFLOW,
  REPOSITORY,
  FROZEN_V18_SHA,
  FROZEN_V19_SHA,
  FROZEN_V20_SHA,
} from "./runtime-admission-source-successor-v21.ts";
import {
  createProvider,
  collectSource,
  verifySourceDecision,
} from "./runtime-admission-source-successor-v21-provider.ts";
import type { Execution } from "./runtime-admission-source-successor-v21-execution.ts";
import {
  binding,
  sourceSHA,
  headSHA,
  git,
  actualTree,
  fixture,
  rawTree,
  leaf,
  verified,
  protections,
  actor,
  repository,
} from "./runtime-admission-source-successor-v21-test-fixtures.ts";
const person = { name: "iliya", email: "iliyazelenkog@gmail.com", date: "2026-12-03T20:00:00Z" };
const history = () => [
  {
    sha: binding.mechanismCommitSHA,
    parents: [{ sha: binding.baseSHA }],
    author: { id: 13103045, login: "777genius", type: "User" },
    committer: { id: 13103045, login: "777genius", type: "User" },
    commit: { author: person, committer: person },
  },
  {
    sha: headSHA,
    parents: [{ sha: binding.mechanismCommitSHA }],
    author: { id: 13103045, login: "777genius", type: "User" },
    committer: { id: 13103045, login: "777genius", type: "User" },
    commit: { author: person, committer: person },
  },
];
async function providerTrees() {
  const base = actualTree(binding.baseSHA),
    mechanism = actualTree(binding.mechanismCommitSHA),
    value = fixture(),
    head = value.head,
    caller = value.callerBytes;
  const retained = actualTree(FROZEN_V20_SHA),
    sourceLeaves = new Map(retained.entries);
  for (const path of MECHANISM_PATHS) {
    const entry = mechanism.entries.get(path);
    assert.ok(entry);
    sourceLeaves.set(path, entry);
  }
  for (const path of SOURCE_INPUTS) {
    sourceLeaves.set(path, leaf(path, await readFile(new URL("../" + path, import.meta.url))));
  }
  const source = verified(rawTree([...sourceLeaves.values()]), sourceSHA);
  const byRevision = new Map([base, mechanism, head, source].map((tree) => [tree.revision, tree]));
  const byTree = new Map([...byRevision.values()].map((tree) => [tree.sha, tree]));
  const blobs = new Map<string, Buffer>();
  for (const rev of [binding.baseSHA, binding.mechanismCommitSHA]) {
    for (const path of [
      "package.json",
      "pnpm-lock.yaml",
      ".github/workflows/docs-admission-evidence.yml",
      "scripts/docs-b304-policy-transition.ts",
    ]) {
      const bytes = git("show", rev + ":" + path);
      blobs.set(blobSHA(bytes), bytes);
    }
  }
  blobs.set(blobSHA(caller), caller);
  return { base, mechanism, value, head, source, byRevision, byTree, blobs };
}
function sourceLocks() {
  const previous = new Map([
    [SOURCE_REF.slice(11), sourceSHA],
    ["governance/runtime-admission-source-successor-v20", FROZEN_V20_SHA],
    ["governance/runtime-admission-source-successor-v19", FROZEN_V19_SHA],
    ["governance/runtime-admission-source-successor-v18", FROZEN_V18_SHA],
    [
      "governance/runtime-admission-source-successor-v15",
      "7a9a6797f9dbb33a313e4e6b9d4558bf376655b3",
    ],
    [
      "governance/runtime-admission-source-successor-v4",
      "72fa7a8af02e9ba7904c912f0bbb457254381002",
    ],
  ]);
  const locks = [...previous.keys()].map((name, index) => ({
    id: [123, 28680033, 28647908, 28615143, 28593616, 28123607][index]!,
    source: REPOSITORY,
    source_type: "Repository",
    target: "branch",
    enforcement: "active",
    conditions: { ref_name: { include: ["refs/heads/" + name], exclude: [] } },
    bypass_actors: [],
    current_user_can_bypass: "never",
    rules: [{ type: "deletion" }, { type: "non_fast_forward" }, { type: "update" }],
  }));
  return { previous, locks };
}
void test("provider authenticates real PR540 D/F, paired executable images and every frozen source without native-success relabeling", async () => {
  const { base, value, byRevision, byTree, blobs } = await providerTrees();
  const execution: Execution = {
    repository: REPOSITORY,
    sourceRef: SOURCE_REF,
    sourceSHA,
    workflowPath: SOURCE_WORKFLOW,
    runId: 12345,
    runAttempt: 1,
    callerWorkflowSHA: sourceSHA,
    callerWorkflowRef: `${REPOSITORY}/${SOURCE_WORKFLOW}@${SOURCE_REF}`,
    mode: "push",
    event: "push",
    pullRequest: binding.pullRequest,
    targetBaseSHA: binding.baseSHA,
    targetHeadSHA: headSHA,
  };
  const { previous, locks } = sourceLocks();
  const protection = protections(),
    main = { ...protection.main, current_user_can_bypass: "never" },
    identity = { ...protection.identity, current_user_can_bypass: "never" };
  let frozenV19Drift = false,
    blobDrift = false,
    mainDrift = false,
    prefixDrift = false;
  const api = {
    get: async (path: string): Promise<unknown> => {
      const route = path.replace(`repos/${REPOSITORY}/`, "");
      if (path === `repos/${REPOSITORY}`) {
        return repository;
      }
      if (route.startsWith("git/commits/")) {
        const revision = route.slice(12);
        return {
          sha: revision,
          tree: {
            sha:
              prefixDrift && revision === binding.mechanismCommitSHA
                ? base.sha
                : byRevision.get(revision)?.sha,
          },
        };
      }
      if (route.startsWith("git/trees/")) {
        const tree = byTree.get(route.slice(10).split("?")[0]!);
        assert.ok(tree);
        return { sha: tree.sha, truncated: false, tree: [...tree.entries.values()] };
      }
      if (route.startsWith("git/blobs/")) {
        const sha = route.slice(10),
          bytes = blobs.get(sha);
        assert.ok(bytes);
        return {
          sha,
          size: bytes.length,
          encoding: "base64",
          content: (blobDrift ? Buffer.from("drift") : bytes).toString("base64"),
        };
      }
      if (route === "branches/main") {
        return {
          ...mapping(value.defaultBranch),
          commit: { sha: mainDrift ? headSHA : binding.baseSHA },
        };
      }
      if (route.startsWith("branches/")) {
        const name = decodeURIComponent(route.slice(9));
        return {
          name,
          protected: true,
          commit: { sha: frozenV19Drift && name.endsWith("-v19") ? headSHA : previous.get(name) },
        };
      }
      if (route.startsWith("actions/runs/")) {
        return {
          id: execution.runId,
          run_attempt: 1,
          event: "push",
          path: SOURCE_WORKFLOW,
          head_sha: sourceSHA,
          head_branch: SOURCE_REF.slice(11),
          actor,
          repository,
        };
      }
      if (route.startsWith("rulesets?")) {
        return locks.map((lock) => ({ id: lock.id }));
      }
      if (route.startsWith("rulesets/")) {
        const id = Number(route.slice(9));
        return id === main.id
          ? main
          : id === identity.id
            ? identity
            : locks.find((lock) => lock.id === id);
      }
      if (route === "pulls/" + binding.pullRequest) {
        return value.pull;
      }
      if (route.startsWith("pulls/" + binding.pullRequest + "/commits?")) {
        return history();
      }
      if (route.startsWith("pulls/" + binding.pullRequest + "/files?")) {
        return value.files;
      }
      if (route.startsWith("pulls?")) {
        return [value.pull];
      }
      throw Error("Unexpected route: " + route);
    },
  };
  const bound = await collectSource(api, execution),
    decision = await verifySourceDecision(api, bound);
  assert.equal(decision.result, "exact-reviewed-installer-native-not-claimed");
  mapping(value.pull).updated_at = "2026-12-04T00:00:00Z";
  await bound.recheck();
  mapping(mapping(value.pull).head).sha = "c".repeat(40);
  await assert.rejects(bound.recheck());
  mapping(mapping(value.pull).head).sha = headSHA;
  frozenV19Drift = true;
  await assert.rejects(bound.recheck(), /Frozen V19 source changed/u);
  frozenV19Drift = false;
  mainDrift = true;
  await assert.rejects(bound.recheck(), /Current protected main moved/u);
  mainDrift = false;
  blobDrift = true;
  await assert.rejects(collectSource(api, execution), /Git blob content\/length mismatch/u);
  blobDrift = false;
  prefixDrift = true;
  await assert.rejects(
    collectSource(api, execution),
    /strictEqual|Expected values|mechanism|equal/u,
  );
});
void test("Source21 transport publishes only its own context and retains bounded queued GET/never-retried POST", async () => {
  const requests: { url: string; init: RequestInit }[] = [];
  let now = 0,
    limited = true;
  const api = createProvider("unit-token", {
    fetch: async (url, init) => {
      requests.push({ url, init });
      if (limited) {
        limited = false;
        return new Response(null, { status: 429, headers: { "retry-after": "1" } });
      }
      return Response.json({ ok: true });
    },
    now: () => now,
    sleep: async (milliseconds) => {
      now += milliseconds;
    },
    report: () => null,
  });
  await Promise.all([
    api.get("repos/" + REPOSITORY),
    api.get("repos/" + REPOSITORY + "/branches/main"),
  ]);
  assert.equal(requests.length, 3);
  assert.equal(now, 1000);
  await api.postStatus(headSHA, {
    context: SOURCE_CONTEXT,
    state: "pending",
    description: "unit",
    target_url: "https://example.invalid",
  });
  assert.equal(requests.length, 4);
  const body = requests.at(-1)!.init.body;
  assert.ok(typeof body === "string");
  assert.equal(mapping(JSON.parse(body) as unknown).context, SOURCE_CONTEXT);
  assert.throws(() =>
    api.postStatus(headSHA, {
      context: PREDECESSOR_CONTEXT,
      state: "success",
      description: "unit",
      target_url: "https://example.invalid",
    }),
  );
  assert.throws(() => api.get("repos/foreign/repository"));
  let posts = 0;
  const refused = createProvider("unit-token", {
    fetch: async () => {
      posts += 1;
      return new Response(null, { status: 429, headers: { "retry-after": "1" } });
    },
    now: () => 0,
    sleep: async () => assert.fail("POST must never wait/retry"),
    report: () => null,
  });
  await assert.rejects(
    refused.postStatus(headSHA, {
      context: SOURCE_CONTEXT,
      state: "pending",
      description: "unit",
      target_url: "https://example.invalid",
    }),
    /POST is never retried/u,
  );
  await assert.rejects(refused.get("repos/" + REPOSITORY), /POST is never retried/u);
  assert.equal(posts, 1);
});
void test("correction preparation runs only for its fresh exact source ref", async () => {
  const path = "../.github/workflows/runtime-admission-source-successor-v21-full-preparation.yml";
  const workflow = mapping(
    parseYaml(await readFile(new URL(path, import.meta.url), "utf8")) as unknown,
  );
  assert.deepEqual(workflow.on, {
    push: { branches: ["prep/runtime-admission-source-v21-correction2-20261203"] },
  });
});
