import assert from "node:assert/strict";
import test from "node:test";
import { assertSourceQualification } from "./runtime-admission-source-qualification.ts";
import {
  sourceSnapshot,
  type Execution,
} from "./runtime-admission-source-successor-v25-execution.ts";
import { SHARED_SOURCE_REF_PATTERN } from "./runtime-admission-source-successor-v25-authority.ts";
import {
  REPOSITORY,
  REPOSITORY_ID,
  SOURCE_REF,
  SOURCE_WORKFLOW,
  CALLER_WORKFLOW,
  CANARY_WORKFLOW,
  CANARY_REFS,
} from "./runtime-admission-source-successor-v25.ts";

const sourceSHA = "a".repeat(40);
const execution = {
  repository: REPOSITORY,
  sourceSHA,
  sourceRef: SOURCE_REF,
  workflowPath: SOURCE_WORKFLOW,
};
function fixture(attempt = 1) {
  const repository = { id: REPOSITORY_ID, full_name: REPOSITORY };
  const run = {
    id: 48419951686,
    run_attempt: attempt,
    workflow_id: 446904030,
    repository,
    head_repository: repository,
    event: "push",
    path: SOURCE_WORKFLOW,
    head_sha: sourceSHA,
    head_branch: SOURCE_REF.slice("refs/heads/".length),
    status: "completed",
    conclusion: "success",
  };
  const job = {
    id: 148718176779,
    run_id: run.id,
    run_attempt: attempt,
    head_sha: sourceSHA,
    name: "qualify",
    status: "completed",
    conclusion: "success",
    steps: [
      "Build the allowed native validator dependency with managed Node 24",
      "Check the dedicated strict TypeScript project",
      "Lint all new source and test files",
      "Exercise accepting and rejecting source successor cases",
      "Run the full pinned central quality suite",
    ].map((name, index) => ({
      name,
      number: index + 9,
      status: "completed",
      conclusion: "success",
    })),
  };
  const state = {
    census: { total_count: 1, workflow_runs: [structuredClone(run)] },
    current: structuredClone(run),
    attempt: structuredClone(run),
    after: structuredClone(run),
    jobs: { total_count: 1, jobs: [structuredClone(job)] },
  };
  let reads = 0;
  const root = `repos/${REPOSITORY}/actions/runs`,
    path = `${root}/${run.id}`;
  const api = {
    async get(request: string): Promise<unknown> {
      if (request.startsWith(root + "?")) {
        return structuredClone(state.census);
      }
      if (request === path) {
        return structuredClone(++reads === 1 ? state.current : state.after);
      }
      if (request === path + `/attempts/${attempt}`) {
        return structuredClone(state.attempt);
      }
      if (request === path + `/attempts/${attempt}/jobs?per_page=100&page=1`) {
        return structuredClone(state.jobs);
      }
      throw Error(`Unexpected source-qualification request: ${request}`);
    },
  };
  return { state, api };
}

void test("reuses genuine complete source qualification with a stable witness", async () => {
  const f = fixture();
  const expected = {
    runId: 48419951686,
    attempt: 1,
    workflowId: 446904030,
    sourceSHA,
    sourceRef: SOURCE_REF,
    workflowPath: SOURCE_WORKFLOW,
    qualificationJobId: 148718176779,
  };
  assert.deepEqual(await assertSourceQualification(f.api, execution), expected);
  const unrelated = {
    ...f.state.census.workflow_runs[0]!,
    id: 48419951687,
    path: ".github/workflows/preparation.yml",
  };
  f.state.census.workflow_runs.unshift(unrelated);
  f.state.census.total_count += 1;
  assert.deepEqual(await assertSourceQualification(f.api, execution), expected);
  assert.equal((await assertSourceQualification(fixture(2).api, execution)).attempt, 2);
});

void test("rejects absent, unsuccessful or differently bound push evidence", async () => {
  const mutations: Array<(s: ReturnType<typeof fixture>["state"]) => void> = [
    (s) => {
      s.census.workflow_runs = [];
      s.census.total_count = 0;
    },
    (s) => {
      s.census.total_count = 101;
    },
    (s) => {
      s.current.repository.id += 1;
    },
    (s) => {
      s.current.head_repository.full_name = "other/repository";
    },
    (s) => {
      s.current.head_sha = "b".repeat(40);
    },
    (s) => {
      s.current.head_branch += "-installer";
    },
    (s) => {
      s.current.path = ".github/workflows/another.yml";
    },
    (s) => {
      s.current.event = "workflow_dispatch";
    },
    (s) => {
      s.current.status = "in_progress";
    },
    (s) => {
      s.current.conclusion = "failure";
    },
    (s) => {
      s.attempt.run_attempt += 1;
    },
    (s) => {
      s.after.run_attempt += 1;
    },
  ];
  for (const mutate of mutations) {
    const f = fixture();
    mutate(f.state);
    await assert.rejects(assertSourceQualification(f.api, execution));
  }
});

void test("requires unique current-attempt jobs and executed decisive steps", async () => {
  const mutations: Array<(s: ReturnType<typeof fixture>["state"]) => void> = [
    (s) => {
      s.jobs.total_count += 1;
    },
    (s) => {
      s.jobs.jobs.push(structuredClone(s.jobs.jobs[0]!));
      s.jobs.total_count += 1;
    },
    (s) => {
      s.jobs.jobs[0]!.run_attempt += 1;
    },
    (s) => {
      s.jobs.jobs[0]!.head_sha = "b".repeat(40);
    },
    (s) => {
      s.jobs.jobs[0]!.name = "source";
    },
    (s) => {
      s.jobs.jobs[0]!.conclusion = "skipped";
    },
    (s) => {
      s.jobs.jobs[0]!.steps.pop();
    },
    (s) => {
      s.jobs.jobs[0]!.steps[0]!.conclusion = "skipped";
    },
    (s) => {
      s.jobs.jobs[0]!.steps.push(structuredClone(s.jobs.jobs[0]!.steps[0]!));
    },
  ];
  for (const mutate of mutations) {
    const f = fixture();
    mutate(f.state);
    await assert.rejects(assertSourceQualification(f.api, execution));
  }
});

function snapshotFixture(canary = false) {
  const proof = fixture(),
    root = `repos/${REPOSITORY}`;
  const branchName = canary ? CANARY_REFS[0]!.slice("refs/heads/".length) : "fix/ordinary";
  const common = {
    ...execution,
    runId: 900,
    runAttempt: 1,
    pullRequest: 600,
    targetBaseSHA: "b".repeat(40),
    targetHeadSHA: "c".repeat(40),
    callerWorkflowSHA: (canary ? "c" : "b").repeat(40),
    callerWorkflowRef: `${REPOSITORY}/${canary ? CANARY_WORKFLOW : CALLER_WORKFLOW}@refs/heads/${canary ? branchName : "main"}`,
  };
  const bound: Execution = canary
    ? { ...common, mode: "canary", event: "push" }
    : { ...common, mode: "reusable", event: "pull_request_target" };
  const state = {
    branch: {
      name: SOURCE_REF.slice("refs/heads/".length),
      protected: true,
      commit: { sha: sourceSHA, url: "before" },
    },
    lock: {
      id: 29120089,
      name: "before",
      source: REPOSITORY,
      source_type: "Repository",
      target: "branch",
      enforcement: "active",
      bypass_actors: [],
      current_user_can_bypass: "never",
      conditions: { ref_name: { include: [SHARED_SOURCE_REF_PATTERN], exclude: [] } },
      rules: [{ type: "deletion" }, { type: "non_fast_forward" }, { type: "update" }],
    },
    run: {
      id: bound.runId,
      run_attempt: 1,
      event: bound.event,
      path: canary ? CANARY_WORKFLOW : CALLER_WORKFLOW,
      head_sha: bound.targetHeadSHA,
      head_branch: branchName,
      repository: { id: REPOSITORY_ID, full_name: REPOSITORY },
      actor: { id: 13103045, login: "777genius", type: "User", avatar_url: "before" },
      referenced_workflows: [
        { path: `${REPOSITORY}/${SOURCE_WORKFLOW}@${sourceSHA}`, sha: sourceSHA },
      ],
    },
  };
  const api = {
    async get(path: string): Promise<unknown> {
      if (path === `${root}/branches/${encodeURIComponent(state.branch.name)}`) {
        return structuredClone(state.branch);
      }
      if (path === `${root}/rulesets/29120089`) {
        return structuredClone(state.lock);
      }
      if ([`${root}/actions/runs/900`, `${root}/actions/runs/900/attempts/1`].includes(path)) {
        return structuredClone(state.run);
      }
      return proof.api.get(path);
    },
  };
  return { api, bound, state, proof };
}

void test("ordinary and canary snapshots reuse qualification without reading historical refs", async () => {
  for (const canary of [false, true]) {
    const f = snapshotFixture(canary),
      before = await sourceSnapshot(f.api, f.bound);
    f.state.branch.commit.url = "cosmetic change";
    f.state.lock.name = "cosmetic change";
    f.state.run.actor.avatar_url = "cosmetic change";
    assert.equal(await sourceSnapshot(f.api, f.bound), before);
  }
});

void test("fast snapshots still require live source protection, execution binding and qualification", async () => {
  const mutations: Array<(f: ReturnType<typeof snapshotFixture>) => void> = [
    (f) => {
      f.state.branch.protected = false;
    },
    (f) => {
      f.state.branch.commit.sha = "d".repeat(40);
    },
    (f) => {
      f.state.lock.rules.pop();
    },
    (f) => {
      f.state.run.run_attempt += 1;
    },
    (f) => {
      f.state.run.referenced_workflows[0]!.sha = "d".repeat(40);
    },
    (f) => {
      f.proof.state.jobs.jobs[0]!.steps[0]!.conclusion = "skipped";
    },
  ];
  for (const mutate of mutations) {
    const f = snapshotFixture();
    mutate(f);
    await assert.rejects(sourceSnapshot(f.api, f.bound));
  }
});
