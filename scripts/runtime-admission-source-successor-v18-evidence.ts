import assert from "node:assert/strict";
import type { GitHubReadApi } from "./runtime-admission-source-successor-v4.ts";
import {
  array,
  gitSHA,
  mapping,
  positive,
  REPOSITORY,
  REPOSITORY_ID,
} from "./runtime-admission-source-successor-v18.ts";
export const EVIDENCE_WORKFLOW = ".github/workflows/docs-admission-evidence.yml";
export const EVIDENCE_WORKFLOW_BLOB = "b86459dddde58b4a55d55e329811b09fb8234ee0";
const context = "trusted-admission-evidence";
const materialize = "Run actions/github-script@ed597411d8f924073f98dfc5c65a23a2325f34cd";
const root = `repos/${REPOSITORY}`;
type Mapping = Record<string, unknown>;
export interface EvidenceTarget {
  readonly pullRequest: number;
  readonly pullId: number;
  readonly baseSHA: string;
  readonly headSHA: string;
  readonly headRef: string;
}
export interface EvidenceWait {
  readonly budgetMs: number;
  readonly intervalMs: number;
  readonly now: () => number;
  readonly delay: (milliseconds: number) => Promise<void>;
}
const defaultWait: EvidenceWait = {
  budgetMs: 300_000,
  intervalMs: 5_000,
  now: () => performance.now(),
  delay: (milliseconds) =>
    new Promise<void>((resolve) => {
      setTimeout(resolve, milliseconds);
    }),
};
export class NativeEvidenceRefused extends Error {
  readonly kind: "not-terminal" | "semantic-refusal" | "infrastructure-failure";
  constructor(kind: NativeEvidenceRefused["kind"], message: string) {
    super(message);
    this.name = "NativeEvidenceRefused";
    this.kind = kind;
  }
}
export interface NativeEvidenceWitness {
  readonly snapshot: string;
  readonly recheck: () => Promise<void>;
}
function assertRun(raw: unknown, target: EvidenceTarget): Mapping {
  const run = mapping(raw),
    repository = mapping(run.repository),
    headRepository = mapping(run.head_repository);
  assert.ok(
    repository.id === REPOSITORY_ID &&
      repository.full_name === REPOSITORY &&
      headRepository.id === REPOSITORY_ID &&
      headRepository.full_name === REPOSITORY,
  );
  positive(run.id);
  positive(run.workflow_id);
  assert.ok(
    run.path === EVIDENCE_WORKFLOW &&
      run.event === "pull_request_target" &&
      run.head_sha === target.headSHA &&
      run.head_branch === target.headRef,
    "Native evidence source/event drift",
  );
  assert.equal(run.run_attempt, 1, "Native reruns cannot replace original evidence attempts");
  const matches = array(run.pull_requests)
    .map(mapping)
    .filter((pull) => pull.id === target.pullId && pull.number === target.pullRequest);
  assert.equal(matches.length, 1);
  const pull = matches[0]!,
    base = mapping(pull.base),
    head = mapping(pull.head);
  assert.ok(
    base.ref === "main" &&
      base.sha === target.baseSHA &&
      head.ref === target.headRef &&
      head.sha === target.headSHA &&
      mapping(base.repo).id === REPOSITORY_ID &&
      mapping(head.repo).id === REPOSITORY_ID,
    "Native evidence actual PR/base/head drift",
  );
  assert.ok(typeof run.created_at === "string" && Number.isFinite(Date.parse(run.created_at)));
  return run;
}
const pullIdentity = (raw: unknown): object => {
  const pull = mapping(raw),
    base = mapping(pull.base),
    head = mapping(pull.head);
  return {
    id: positive(pull.id),
    number: positive(pull.number),
    base: [base.ref, gitSHA(base.sha), positive(mapping(base.repo).id)],
    head: [head.ref, gitSHA(head.sha), positive(mapping(head.repo).id)],
  };
};
const identity = (run: Mapping): object => ({
  id: run.id,
  workflow: run.workflow_id,
  path: run.path,
  event: run.event,
  attempt: run.run_attempt,
  head: run.head_sha,
  branch: run.head_branch,
  pull: array(run.pull_requests).map(pullIdentity),
});
async function census(api: GitHubReadApi, target: EvidenceTarget): Promise<Mapping[]> {
  const values: Mapping[] = [];
  let count: number | undefined;
  for (let page = 1; page <= 10; page += 1) {
    const data = mapping(
      await api.get(
        `${root}/actions/runs?event=pull_request_target&head_sha=${gitSHA(target.headSHA)}&per_page=100&page=${page}`,
      ),
    );
    assert.ok(
      Number.isSafeInteger(data.total_count) &&
        Number(data.total_count) >= 0 &&
        Number(data.total_count) <= 1000,
    );
    count ??= Number(data.total_count);
    assert.equal(data.total_count, count, "Moving native run pagination");
    const next = array(data.workflow_runs).map(mapping);
    assert.ok(next.length <= 100);
    values.push(...next);
    if (next.length < 100) {
      break;
    }
    assert.ok(page < 10, "Native run census exceeds pagination bound");
  }
  assert.ok(
    values.length === count &&
      new Set(values.map((run) => positive(run.id))).size === values.length,
    "Incomplete native run census",
  );
  return values
    .filter(
      (run) =>
        run.path === EVIDENCE_WORKFLOW &&
        array(run.pull_requests)
          .map(mapping)
          .some((pull) => pull.id === target.pullId && pull.number === target.pullRequest),
    )
    .map((run) => assertRun(run, target))
    .toSorted((left, right) => positive(left.id) - positive(right.id));
}
async function observation(
  api: GitHubReadApi,
  pinned: readonly Mapping[],
  target: EvidenceTarget,
): Promise<string | null> {
  const observed: object[] = [];
  let pending = false;
  for (const original of pinned) {
    const runId = positive(original.id),
      current = assertRun(await api.get(`${root}/actions/runs/${runId}`), target);
    assert.deepEqual(identity(current), identity(original), "Pinned native run identity changed");
    if (current.status !== "completed") {
      pending = true;
      continue;
    }
    const [rawAttempt, rawJobs] = await Promise.all([
      api.get(`${root}/actions/runs/${runId}/attempts/1`),
      api.get(`${root}/actions/runs/${runId}/attempts/1/jobs?per_page=100&page=1`),
    ]);
    const attempt = assertRun(rawAttempt, target),
      jobsData = mapping(rawJobs),
      jobs = array(jobsData.jobs).map(mapping);
    assert.deepEqual(identity(attempt), identity(original));
    assert.ok(attempt.status === "completed" && attempt.conclusion === current.conclusion);
    assert.equal(jobsData.total_count, 1);
    assert.equal(jobs.length, 1);
    const job = jobs[0]!;
    positive(job.id);
    assert.ok(
      job.run_id === runId &&
        job.run_attempt === 1 &&
        job.head_sha === target.headSHA &&
        job.name === context &&
        job.status === "completed",
      "Native job differs from the original bound attempt",
    );
    const steps = array(job.steps).map(mapping),
      decisive = steps.filter((step) => step.name === materialize);
    if (current.conclusion !== "success" || job.conclusion !== "success") {
      const semantic = steps.some(
        (step) =>
          step.conclusion === "failure" &&
          [
            materialize,
            "Verify materialized admission data with trusted base code",
            "Verify bounded B304 archive or staging with trusted base code",
            "Verify finite B304 policy archive or staging with trusted base code",
          ].includes(String(step.name)),
      );
      throw new NativeEvidenceRefused(
        semantic ? "semantic-refusal" : "infrastructure-failure",
        `Retained native evidence refused: run ${runId} attempt 1 job ${String(job.id)} (${String(job.conclusion)})`,
      );
    }
    assert.ok(
      steps.length > 0 &&
        steps.every(
          (step) =>
            step.status === "completed" && ["success", "skipped"].includes(String(step.conclusion)),
        ) &&
        decisive.length === 1 &&
        decisive[0]!.conclusion === "success",
      "Native evidence materialization never actually succeeded",
    );
    observed.push({
      run: identity(current),
      // GitHub's run and attempt endpoints report distinct creation times.
      // Retain and recheck each observation without treating them as one identity.
      runCreatedAt: current.created_at,
      attemptCreatedAt: attempt.created_at,
      conclusion: current.conclusion,
      job: {
        id: job.id,
        run: job.run_id,
        attempt: job.run_attempt,
        head: job.head_sha,
        name: job.name,
        status: job.status,
        conclusion: job.conclusion,
        steps: steps.map((step) => [step.number, step.name, step.status, step.conclusion]),
      },
    });
  }
  return pending ? null : JSON.stringify(observed);
}
/** Preserve the real native owner and original attempts; queue time never means success. */
export async function verifyNativeEvidence(
  api: GitHubReadApi,
  target: EvidenceTarget,
  wait: EvidenceWait = defaultWait,
): Promise<NativeEvidenceWitness> {
  positive(target.pullRequest);
  positive(target.pullId);
  gitSHA(target.baseSHA);
  gitSHA(target.headSHA);
  assert.ok(
    target.headRef.length > 0 &&
      wait.budgetMs >= 0 &&
      wait.budgetMs <= 300_000 &&
      wait.intervalMs > 0 &&
      wait.intervalMs <= 5_000,
  );
  const deadline = wait.now() + wait.budgetMs;
  let pinned: Mapping[] | undefined, pinnedIdentity: string | undefined;
  for (;;) {
    const current = await census(api, target),
      currentIdentity = JSON.stringify(current.map(identity));
    if (pinned === undefined && current.length > 0) {
      pinned = current;
      pinnedIdentity = currentIdentity;
    }
    if (pinned !== undefined) {
      assert.equal(
        currentIdentity,
        pinnedIdentity,
        "Native run census changed; requalification required",
      );
      const snapshot = await observation(api, pinned, target);
      if (snapshot !== null) {
        const selected = pinned;
        const recheck = async (): Promise<void> => {
          assert.equal(
            JSON.stringify((await census(api, target)).map(identity)),
            pinnedIdentity,
            "Native run census changed after evaluation",
          );
          assert.equal(
            await observation(api, selected, target),
            snapshot,
            "Native attempt/job changed after evaluation",
          );
        };
        await recheck();
        return { snapshot, recheck };
      }
    }
    const remaining = deadline - wait.now();
    if (remaining <= 0) {
      throw new NativeEvidenceRefused(
        "not-terminal",
        "Original native evidence is missing or nonterminal; wait for its original attempt to finish, then rerun all V18 jobs on the unchanged target; do not rerun native evidence",
      );
    }
    await wait.delay(Math.min(wait.intervalMs, remaining));
  }
}
