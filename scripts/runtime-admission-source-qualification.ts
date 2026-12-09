import assert from "node:assert/strict";
import type { GitHubReadApi } from "./runtime-admission-source-successor-v4.ts";
import type { Execution } from "./runtime-admission-source-successor-v25-execution.ts";
import {
  array,
  gitSHA,
  mapping,
  positive,
  REPOSITORY,
  REPOSITORY_ID,
  SOURCE_REF,
  SOURCE_WORKFLOW,
} from "./runtime-admission-source-successor-v25.ts";

type SourceIdentity = Pick<Execution, "repository" | "sourceRef" | "sourceSHA" | "workflowPath">;
export interface SourceQualificationWitness {
  readonly runId: number;
  readonly attempt: number;
  readonly workflowId: number;
  readonly sourceSHA: string;
  readonly sourceRef: string;
  readonly workflowPath: string;
  readonly qualificationJobId: number;
}
const root = `repos/${REPOSITORY}`;
const requiredSteps = [
  "Check the dedicated strict TypeScript project",
  "Lint all new source and test files",
  "Exercise accepting and rejecting source successor cases",
  "Run the full pinned central quality suite",
  "Build the allowed native validator dependency with managed Node 24",
];

function runIdentity(raw: unknown, execution: SourceIdentity) {
  const run = mapping(raw);
  for (const rawRepository of [run.repository, run.head_repository]) {
    const repository = mapping(rawRepository);
    assert.ok(repository.id === REPOSITORY_ID && repository.full_name === REPOSITORY);
  }
  assert.ok(
    run.event === "push" &&
      run.path === SOURCE_WORKFLOW &&
      run.head_sha === execution.sourceSHA &&
      run.head_branch === execution.sourceRef.slice("refs/heads/".length) &&
      run.status === "completed" &&
      run.conclusion === "success",
    "Source qualification is not a successful push of the exact defining source",
  );
  return {
    runId: positive(run.id),
    attempt: positive(run.run_attempt),
    workflowId: positive(run.workflow_id),
    sourceSHA: execution.sourceSHA,
    sourceRef: execution.sourceRef,
    workflowPath: execution.workflowPath,
  };
}

/** The caller independently verifies the live immutable source ref and its protection. */
export async function assertSourceQualification(
  api: GitHubReadApi,
  execution: SourceIdentity,
): Promise<SourceQualificationWitness> {
  assert.equal(execution.repository, REPOSITORY);
  assert.equal(execution.workflowPath, SOURCE_WORKFLOW);
  assert.equal(execution.sourceRef, SOURCE_REF);
  const sourceSHA = gitSHA(execution.sourceSHA),
    branch = execution.sourceRef.slice("refs/heads/".length);
  const census = mapping(
    await api.get(
      `${root}/actions/runs?event=push&head_sha=${sourceSHA}&branch=${encodeURIComponent(branch)}&per_page=100&page=1`,
    ),
  );
  const runs = array(census.workflow_runs).map(mapping);
  assert.ok(
    runs.length <= 100 &&
      census.total_count === runs.length &&
      new Set(runs.map((run) => positive(run.id))).size === runs.length,
    "Source qualification run census is incomplete or duplicated",
  );
  const candidates = runs
    .filter(
      (run) =>
        run.path === SOURCE_WORKFLOW &&
        run.head_branch === branch &&
        run.head_sha === sourceSHA &&
        run.event === "push" &&
        run.status === "completed" &&
        run.conclusion === "success",
    )
    .toSorted((left, right) => positive(left.id) - positive(right.id));
  assert.ok(candidates.length > 0, "No successful qualification of this defining source");
  const selected = runIdentity(candidates[0], execution);
  const runPath = `${root}/actions/runs/${selected.runId}`;
  const [currentRaw, attemptRaw, jobsRaw] = await Promise.all([
    api.get(runPath),
    api.get(`${runPath}/attempts/${selected.attempt}`),
    api.get(`${runPath}/attempts/${selected.attempt}/jobs?per_page=100&page=1`),
  ]);
  assert.deepEqual(runIdentity(currentRaw, execution), selected);
  assert.deepEqual(runIdentity(attemptRaw, execution), selected);
  const jobsData = mapping(jobsRaw),
    jobs = array(jobsData.jobs).map(mapping);
  assert.ok(
    jobs.length <= 100 &&
      jobsData.total_count === jobs.length &&
      new Set(jobs.map((job) => positive(job.id))).size === jobs.length &&
      new Set(jobs.map((job) => job.name)).size === jobs.length,
    "Qualification jobs are incomplete or duplicated",
  );
  for (const job of jobs) {
    assert.ok(
      job.run_id === selected.runId &&
        job.run_attempt === selected.attempt &&
        job.head_sha === sourceSHA,
      "Qualification job belongs to another run or attempt",
    );
  }
  const qualifying = jobs.filter((job) => job.name === "qualify");
  assert.equal(qualifying.length, 1, "Expected exactly one defining-source qualification job");
  const job = qualifying[0]!;
  assert.ok(job.status === "completed" && job.conclusion === "success");
  const steps = array(job.steps).map(mapping);
  for (const name of requiredSteps) {
    const matches = steps.filter((step) => step.name === name);
    assert.ok(
      matches.length === 1 &&
        matches[0]!.status === "completed" &&
        matches[0]!.conclusion === "success",
      `Qualification step did not execute successfully: ${name}`,
    );
    positive(matches[0]!.number);
  }
  assert.deepEqual(
    runIdentity(await api.get(runPath), execution),
    selected,
    "Source qualification changed during verification",
  );
  return { ...selected, qualificationJobId: positive(job.id) };
}
