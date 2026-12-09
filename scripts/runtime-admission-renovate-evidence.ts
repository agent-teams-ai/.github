import assert from "node:assert/strict";
import { parse } from "yaml";
import {
  readVerifiedDocument,
  type GitHubReadApi,
} from "./runtime-admission-source-successor-v4.ts";
import {
  mapping,
  array,
  gitSHA,
  positive,
  REPOSITORY,
  REPOSITORY_ID,
} from "./runtime-admission-source-successor-v18.ts";
import { tree } from "./runtime-admission-source-successor-v21-execution.ts";
import {
  NativeEvidenceRefused,
  type EvidenceTarget,
  type EvidenceWait,
  type NativeEvidenceWitness,
} from "./runtime-admission-source-successor-v18-evidence.ts";

export interface RenovateEvidenceTarget extends EvidenceTarget {
  /** The caller binds this revision to its actual protected, qualified executor. */
  readonly qualifiedSourceSHA: string;
}
const root = `repos/${REPOSITORY}`;
const workflows = [
  {
    id: 323058653,
    path: ".github/workflows/ci.yml",
    job: "check",
    steps: ["Run pnpm install --frozen-lockfile"],
  },
  {
    id: 395218595,
    path: ".github/workflows/node24-compatibility.yml",
    job: "Node.js 24 compatibility",
    steps: ["Prove selected Node runtime", "Install the frozen compatible toolchain"],
  },
] as const;
type Workflow = (typeof workflows)[number];
const requiredSteps = [
  "Install the isolated Node 24 Renovate tool without lifecycle scripts",
  "Build the allowed native validator dependency with managed Node 24",
  "Run pnpm check",
];
const defaultWait: EvidenceWait = {
  // Native jobs allow ten minutes; leave queue margin without a tight polling loop.
  budgetMs: 900_000,
  intervalMs: 15_000,
  now: () => performance.now(),
  delay: (milliseconds) =>
    new Promise((resolve) => {
      setTimeout(resolve, milliseconds);
    }),
};
function repository(raw: unknown): void {
  const value = mapping(raw);
  assert.ok(value.id === REPOSITORY_ID && value.full_name === REPOSITORY, "Foreign CI repository");
}
function pullBinding(raw: unknown, target: EvidenceTarget): void {
  const pull = mapping(raw),
    base = mapping(pull.base),
    head = mapping(pull.head);
  assert.ok(
    pull.id === target.pullId && pull.number === target.pullRequest,
    "Wrong CI pull request",
  );
  assert.ok(
    mapping(base.repo).id === REPOSITORY_ID && mapping(head.repo).id === REPOSITORY_ID,
    "Foreign CI pull repository",
  );
  assert.ok(
    base.ref === "main" &&
      base.sha === target.baseSHA &&
      head.ref === target.headRef &&
      head.sha === target.headSHA,
    "CI pull request base/head drift",
  );
}
async function liveTarget(api: GitHubReadApi, target: EvidenceTarget): Promise<string> {
  const [pullRaw, mainRaw] = await Promise.all([
    api.get(`${root}/pulls/${target.pullRequest}`),
    api.get(`${root}/branches/main`),
  ]);
  const pull = mapping(pullRaw),
    main = mapping(mainRaw);
  pullBinding(pull, target);
  repository(mapping(pull.base).repo);
  repository(mapping(pull.head).repo);
  assert.ok(pull.state === "open" && pull.merged === false && pull.draft === false);
  assert.ok(
    main.name === "main" && main.protected === true && mapping(main.commit).sha === target.baseSHA,
    "Current protected main differs from CI target",
  );
  return JSON.stringify([pull.id, pull.number, target.baseSHA, target.headSHA, target.headRef]);
}
async function workflowProof(api: GitHubReadApi, target: RenovateEvidenceTarget): Promise<unknown> {
  const [source, base, head, comparisonRaw] = await Promise.all([
    tree(api, target.qualifiedSourceSHA),
    tree(api, target.baseSHA),
    tree(api, target.headSHA),
    api.get(`${root}/compare/${target.baseSHA}...${target.headSHA}`),
  ]);
  const comparison = mapping(comparisonRaw);
  assert.ok(
    comparison.status === "ahead" &&
      comparison.behind_by === 0 &&
      mapping(comparison.base_commit).sha === target.baseSHA &&
      mapping(comparison.merge_base_commit).sha === target.baseSHA,
    "Native CI head must contain current main; stale or future base refused",
  );
  return Promise.all(
    workflows.map(async (workflow) => {
      const expected = source.entries.get(workflow.path);
      assert.ok(expected?.type === "blob" && expected.mode === "100644");
      for (const image of [base, head]) {
        assert.deepEqual(
          image.entries.get(workflow.path),
          expected,
          "Native CI workflow image changed",
        );
      }
      const document = await readVerifiedDocument(
        api,
        source,
        target.qualifiedSourceSHA,
        workflow.path,
      );
      const definition = mapping(
        parse(document.bytes.toString("utf8"), { maxAliasCount: 0 }) as unknown,
      );
      const trigger = mapping(mapping(definition.on).pull_request);
      assert.deepEqual(trigger.branches, ["main"], "Native CI must target main exclusively");
      assert.equal(trigger["branches-ignore"], undefined);
      return [workflow.path, document.blob];
    }),
  );
}
function runIdentity(raw: unknown, workflow: Workflow, target: EvidenceTarget): readonly unknown[] {
  const run = mapping(raw);
  repository(run.repository);
  repository(run.head_repository);
  assert.ok(
    run.workflow_id === workflow.id &&
      run.path === workflow.path &&
      run.event === "pull_request" &&
      run.head_sha === target.headSHA &&
      run.head_branch === target.headRef,
    "Native CI workflow identity or target changed",
  );
  const pulls = array(run.pull_requests);
  // GitHub returns [] for real PR CI runs. The verified main-only workflow images,
  // current PR binding and base ancestry above establish the tested merge contents.
  // When GitHub supplies a PR association, it must also agree exactly.
  assert.ok(pulls.length <= 1, "Ambiguous native CI pull association");
  if (pulls.length === 1) {
    pullBinding(pulls[0], target);
  }
  return [
    positive(run.id),
    positive(run.run_attempt),
    workflow.id,
    workflow.path,
    run.event,
    run.head_sha,
    run.head_branch,
  ];
}
async function observeWorkflow(
  api: GitHubReadApi,
  workflow: Workflow,
  target: EvidenceTarget,
): Promise<unknown> {
  const listed = mapping(
    await api.get(
      `${root}/actions/workflows/${workflow.id}/runs?event=pull_request&head_sha=${target.headSHA}&per_page=100&page=1`,
    ),
  );
  const runs = array(listed.workflow_runs).map(mapping);
  assert.ok(
    Number.isSafeInteger(listed.total_count) &&
      Number(listed.total_count) <= 100 &&
      listed.total_count === runs.length &&
      new Set(runs.map((run) => positive(run.id))).size === runs.length,
    "Incomplete native CI run census",
  );
  const selected = runs.toSorted((left, right) => positive(right.id) - positive(left.id))[0];
  if (selected === undefined) {
    return null;
  }
  const runId = positive(selected.id);
  const current = mapping(await api.get(`${root}/actions/runs/${runId}`));
  const identity = runIdentity(current, workflow, target);
  assert.deepEqual(identity, runIdentity(selected, workflow, target), "Native CI attempt moved");
  if (current.status !== "completed") {
    return null;
  }
  assert.equal(current.conclusion, "success", "Latest native CI run did not succeed");
  const attemptNumber = positive(current.run_attempt);
  const [attemptRaw, jobsRaw] = await Promise.all([
    api.get(`${root}/actions/runs/${runId}/attempts/${attemptNumber}`),
    api.get(`${root}/actions/runs/${runId}/attempts/${attemptNumber}/jobs?per_page=100&page=1`),
  ]);
  const attempt = mapping(attemptRaw),
    jobsData = mapping(jobsRaw);
  assert.deepEqual(runIdentity(attempt, workflow, target), identity);
  assert.ok(attempt.status === "completed" && attempt.conclusion === "success");
  const jobs = array(jobsData.jobs).map(mapping);
  assert.ok(
    jobs.length <= 100 &&
      jobsData.total_count === jobs.length &&
      new Set(jobs.map((job) => positive(job.id))).size === jobs.length,
    "Incomplete native CI jobs",
  );
  const matches = jobs.filter((job) => job.name === workflow.job);
  assert.equal(matches.length, 1, "Missing or duplicate native CI job");
  const job = matches[0]!;
  assert.ok(
    job.run_id === runId &&
      job.run_attempt === attemptNumber &&
      job.head_sha === target.headSHA &&
      job.status === "completed" &&
      job.conclusion === "success",
    "Native CI job did not succeed",
  );
  const steps = array(job.steps).map(mapping);
  assert.ok(
    steps.length > 0 &&
      steps.every(
        (step) =>
          step.status === "completed" && ["success", "skipped"].includes(String(step.conclusion)),
      ),
    "Incomplete native CI steps",
  );
  for (const name of [...workflow.steps, ...requiredSteps]) {
    const found = steps.filter((step) => step.name === name);
    assert.ok(
      found.length === 1 && found[0]!.conclusion === "success",
      `Required native CI step did not execute: ${name}`,
    );
  }
  return {
    run: identity,
    job: [job.id, job.name, job.head_sha, job.conclusion],
    steps: steps.map((step) => [step.number, step.name, step.status, step.conclusion]),
  };
}

/** Verify actual Node 26/24 executions; this function never publishes a status. */
export async function verifyRenovateEvidence(
  api: GitHubReadApi,
  target: RenovateEvidenceTarget,
  wait: EvidenceWait = defaultWait,
): Promise<NativeEvidenceWitness> {
  positive(target.pullRequest);
  positive(target.pullId);
  gitSHA(target.baseSHA);
  gitSHA(target.headSHA);
  gitSHA(target.qualifiedSourceSHA);
  assert.ok(
    target.headRef.length > 0 &&
      wait.budgetMs >= 0 &&
      wait.budgetMs <= 900_000 &&
      wait.intervalMs > 0 &&
      wait.intervalMs <= 15_000,
  );
  const binding = await liveTarget(api, target),
    images = await workflowProof(api, target);
  const deadline = wait.now() + wait.budgetMs;
  const observe = () =>
    Promise.all(workflows.map((workflow) => observeWorkflow(api, workflow, target)));
  for (;;) {
    const evidence = await observe();
    if (evidence.every((value) => value !== null)) {
      const recheck = async (): Promise<void> => {
        assert.equal(await liveTarget(api, target), binding, "Native CI target changed");
        assert.deepEqual(await observe(), evidence, "Native CI run or current attempt changed");
      };
      await recheck();
      return { snapshot: JSON.stringify({ binding, images, evidence }), recheck };
    }
    const remaining = deadline - wait.now();
    if (remaining <= 0) {
      throw new NativeEvidenceRefused(
        "not-terminal",
        "Node 24/26 native CI is missing or pending; no success evidence is available",
      );
    }
    await wait.delay(Math.min(wait.intervalMs, remaining));
  }
}
