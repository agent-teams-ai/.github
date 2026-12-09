import assert from "node:assert/strict";
import {
  targetPullSnapshot,
  readVerifiedDocument,
  type GitHubReadApi,
  type ProtectedExecutor,
} from "./runtime-admission-source-successor-v4.ts";
import { assertPreviousSourceProtection } from "./runtime-admission-source-successor-v14.ts";
import {
  mapping,
  array,
  gitSHA,
  positive,
  blobSHA,
  REPOSITORY,
  REPOSITORY_ID,
  SOURCE_REF,
  SOURCE_WORKFLOW,
  CALLER_WORKFLOW,
  CANARY_REFS,
  CANARY_WORKFLOW,
  FROZEN_V18_SHA,
  FROZEN_V19_SHA,
  FROZEN_V20_SHA,
  FROZEN_V21_SHA,
  FROZEN_V22_SHA,
  FROZEN_V23_SHA,
  FROZEN_V24_SHA,
  PREPARATION_PREDECESSOR_SHA,
  assertSourceLock,
  assertPreservedV15Protection,
  assertPreservedV18Protection,
  assertPreservedV19Protection,
  assertPreservedSource20Protection,
  assertPreservedSource21Protection,
  assertPreservedSource22Protection,
  assertPreservedSource23Protection,
  assertPreservedSource24Protection,
} from "./runtime-admission-source-successor-v25.ts";
import { FROZEN_V26_REF } from "./runtime-admission-source-successor-v25-authority.ts";
import { callerWorkflowBytes } from "./runtime-admission-source-successor-v25-installation.ts";
import { assertSourceQualification } from "./runtime-admission-source-qualification.ts";
import { FROZEN_V26_SHA } from "./runtime-admission-source-successor-v25-target.ts";
import type { InstallationBinding } from "./runtime-admission-source-successor-v25-target.ts";
type ExecutionFields = Omit<ProtectedExecutor, "sourceTreeSHA" | "event" | "mode">;
export type Execution =
  | (ExecutionFields & { readonly event: "push"; readonly mode: "push" })
  | (ExecutionFields & { readonly event: "push"; readonly mode: "canary" })
  | (ExecutionFields & { readonly event: "push"; readonly mode: "migration" })
  | (ExecutionFields & { readonly event: "pull_request_target"; readonly mode: "reusable" });
const root = "repos/" + REPOSITORY;
const priorSHA = "72fa7a8af02e9ba7904c912f0bbb457254381002",
  priorRef = "governance/runtime-admission-source-successor-v4";
const preservedRef = "governance/runtime-admission-source-successor-v15";
export {
  owner,
  repoIdentity,
  pages,
  tree,
} from "./runtime-admission-source-successor-v22-execution.ts";
import { owner, pages, tree } from "./runtime-admission-source-successor-v22-execution.ts";
function eligibleInstaller(raw: unknown): boolean {
  const pull = mapping(raw),
    actor = mapping(pull.user);
  if (
    pull.state !== "open" ||
    pull.draft !== false ||
    actor.id !== 13103045 ||
    actor.type !== "User" ||
    actor.login !== "777genius"
  ) {
    return false;
  }
  const base = mapping(pull.base),
    head = mapping(pull.head);
  if (base.ref !== "main" || base.repo === null || head.repo === null) {
    return false;
  }
  const baseRepo = mapping(base.repo),
    headRepo = mapping(head.repo);
  return (
    baseRepo.id === REPOSITORY_ID &&
    baseRepo.full_name === REPOSITORY &&
    headRepo.id === REPOSITORY_ID &&
    headRepo.full_name === REPOSITORY
  );
}
async function sourceInstaller(
  api: GitHubReadApi,
  sourceSHA: string,
): Promise<Record<string, unknown>> {
  const expected = callerWorkflowBytes(sourceSHA),
    expectedBlob = blobSHA(expected);
  const listed = (await pages(api, `${root}/pulls?state=open&base=main`)).map(mapping);
  assert.equal(new Set(listed.map((pull) => positive(pull.number))).size, listed.length);
  const selected = await Promise.all(
    listed.filter(eligibleInstaller).map(async (candidate) => {
      const pull = mapping(await api.get(`${root}/pulls/${positive(candidate.number)}`));
      assert.equal(pull.number, candidate.number);
      if (!eligibleInstaller(pull)) {
        return null;
      }
      targetPullSnapshot(pull, false);
      const head = gitSHA(mapping(pull.head).sha),
        snapshot = await tree(api, head);
      if (snapshot.entries.get(CALLER_WORKFLOW)?.sha !== expectedBlob) {
        return null;
      }
      const caller = await readVerifiedDocument(api, snapshot, head, CALLER_WORKFLOW);
      assert.ok(caller.bytes.equals(expected));
      return pull;
    }),
  );
  const matches = selected.filter((pull) => pull !== null);
  assert.equal(
    matches.length,
    1,
    "Source push requires exactly one owner PR with its canonical caller",
  );
  return matches[0]!;
}
/** Discover the current owner installer from verified caller bytes, never a supplied PR/SHA tuple. */
export async function executionFromEnvironment(
  api: GitHubReadApi,
  env: NodeJS.ProcessEnv,
  eventRaw: unknown,
  _historicalBinding?: InstallationBinding,
): Promise<Execution> {
  const event = mapping(eventRaw),
    eventRepo = mapping(event.repository);
  assert.ok(eventRepo.id === REPOSITORY_ID && eventRepo.full_name === REPOSITORY);
  assert.equal(env.GITHUB_REPOSITORY, REPOSITORY);
  assert.equal(env.SOURCE_WORKFLOW_REPOSITORY, REPOSITORY);
  assert.equal(env.SOURCE_WORKFLOW_PATH, SOURCE_WORKFLOW);
  const sourceSHA = gitSHA(env.SOURCE_WORKFLOW_SHA),
    callerWorkflowSHA = gitSHA(env.GITHUB_WORKFLOW_SHA);

  assert.ok(
    /^[1-9][0-9]*$/u.test(env.GITHUB_RUN_ID ?? "") &&
      /^[1-9][0-9]*$/u.test(env.GITHUB_RUN_ATTEMPT ?? ""),
  );
  const common = {
    repository: REPOSITORY,
    sourceRef: SOURCE_REF,
    sourceSHA,
    workflowPath: SOURCE_WORKFLOW,
    runId: positive(Number(env.GITHUB_RUN_ID)),
    runAttempt: positive(Number(env.GITHUB_RUN_ATTEMPT)),
    callerWorkflowSHA,
    callerWorkflowRef: String(env.GITHUB_WORKFLOW_REF),
  };
  if (env.GITHUB_EVENT_NAME === "pull_request_target") {
    const pull = mapping(event.pull_request);
    targetPullSnapshot(pull, false);
    assert.equal(env.SOURCE_WORKFLOW_REF, `${REPOSITORY}/${SOURCE_WORKFLOW}@${sourceSHA}`);
    assert.equal(env.GITHUB_REF, "refs/heads/main");
    assert.equal(env.GITHUB_SHA, mapping(pull.base).sha);
    assert.equal(common.callerWorkflowRef, `${REPOSITORY}/${CALLER_WORKFLOW}@refs/heads/main`);
    assert.equal(callerWorkflowSHA, mapping(pull.base).sha);
    return {
      ...common,
      mode: "reusable",
      event: "pull_request_target",
      pullRequest: positive(pull.number),
      targetBaseSHA: gitSHA(mapping(pull.base).sha),
      targetHeadSHA: gitSHA(mapping(pull.head).sha),
    };
  }
  assert.equal(env.GITHUB_EVENT_NAME, "push");
  assert.equal(event.deleted, false);
  assert.equal(event.after, env.GITHUB_SHA);
  assert.equal(event.ref, env.GITHUB_REF);
  if (event.ref === SOURCE_REF) {
    const definingRef = event.ref;
    assert.equal(env.SOURCE_WORKFLOW_REF, `${REPOSITORY}/${SOURCE_WORKFLOW}@${definingRef}`);
    assert.equal(event.after, sourceSHA);
    assert.equal(callerWorkflowSHA, sourceSHA);
    assert.equal(common.callerWorkflowRef, `${REPOSITORY}/${SOURCE_WORKFLOW}@${definingRef}`);
    const pull = await sourceInstaller(api, sourceSHA);
    return {
      ...common,
      mode: "push",
      event: "push",
      pullRequest: positive(pull.number),
      targetBaseSHA: gitSHA(mapping(pull.base).sha),
      targetHeadSHA: gitSHA(mapping(pull.head).sha),
    };
  }
  assert.ok(CANARY_REFS.includes(String(event.ref)));
  assert.equal(env.SOURCE_WORKFLOW_REF, `${REPOSITORY}/${SOURCE_WORKFLOW}@${sourceSHA}`);
  assert.equal(common.callerWorkflowRef, `${REPOSITORY}/${CANARY_WORKFLOW}@${String(event.ref)}`);
  assert.equal(callerWorkflowSHA, event.after);
  const matches = (await pages(api, `${root}/pulls?state=open&base=main`))
    .map(mapping)
    .filter(
      (pull) =>
        mapping(pull.head).sha === event.after &&
        mapping(pull.head).ref === String(event.ref).slice("refs/heads/".length) &&
        mapping(mapping(pull.head).repo).full_name === REPOSITORY,
    );
  assert.equal(matches.length, 1, "Canary requires one real current open PR");
  const pull = mapping(await api.get(`${root}/pulls/${positive(matches[0]!.number)}`));
  targetPullSnapshot(pull, false);
  owner(pull.user);
  assert.equal(pull.draft, false);
  assert.equal(mapping(pull.head).sha, event.after);
  return {
    ...common,
    mode: "canary",
    event: "push",
    pullRequest: positive(pull.number),
    targetBaseSHA: gitSHA(mapping(pull.base).sha),
    targetHeadSHA: gitSHA(mapping(pull.head).sha),
  };
}
function runAuthority(run: Record<string, unknown>) {
  const actor = mapping(run.actor),
    repository = mapping(run.repository);
  return {
    id: run.id,
    attempt: run.run_attempt,
    event: run.event,
    path: run.path,
    head: run.head_sha,
    branch: run.head_branch,
    repository: [repository.id, repository.full_name],
    actor: [actor.id, actor.type, actor.login],
    references:
      run.referenced_workflows === undefined
        ? []
        : array(run.referenced_workflows)
            .map(mapping)
            .map((value) => [value.path, value.sha, value.ref])
            .toSorted((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right))),
  };
}
function protectionAuthority(raw: unknown) {
  const value = mapping(raw);
  return {
    id: value.id,
    source: value.source,
    sourceType: value.source_type,
    target: value.target,
    enforcement: value.enforcement,
    conditions: value.conditions,
    rules: value.rules,
    bypassActors: value.bypass_actors,
    currentUserCanBypass: value.current_user_can_bypass,
  };
}
function branchAuthority(raw: unknown) {
  const value = mapping(raw);
  return [value.name, value.protected, mapping(value.commit).sha];
}
function assertExecutionRun(
  run: Record<string, unknown>,
  current: Record<string, unknown>,
  execution: Execution,
): void {
  assert.deepEqual(
    runAuthority(run),
    runAuthority(current),
    "Current source run differs from executing attempt",
  );
  const repository = mapping(run.repository);
  assert.ok(repository.id === REPOSITORY_ID && repository.full_name === REPOSITORY);
  assert.ok(
    run.id === execution.runId &&
      run.run_attempt === execution.runAttempt &&
      run.event === execution.event,
  );
  if (execution.mode === "push") {
    owner(run.actor);
    assert.ok(
      run.path === SOURCE_WORKFLOW &&
        run.head_sha === execution.sourceSHA &&
        run.head_branch === SOURCE_REF.slice("refs/heads/".length),
    );
  } else if (execution.mode === "migration") {
    owner(run.actor);
    assert.ok(
      run.event === execution.event &&
        run.path === SOURCE_WORKFLOW &&
        run.head_sha === execution.sourceSHA &&
        run.head_branch === SOURCE_REF.slice("refs/heads/".length),
      "Migration run must execute the protected defining source",
    );
  } else {
    assert.equal(run.path, execution.mode === "canary" ? CANARY_WORKFLOW : CALLER_WORKFLOW);
    assert.equal(run.head_sha, execution.targetHeadSHA);
    if (execution.mode === "canary") {
      owner(run.actor);
      assert.equal(
        execution.callerWorkflowRef,
        `${REPOSITORY}/${CANARY_WORKFLOW}@refs/heads/${String(run.head_branch)}`,
      );
    }
    const references = array(run.referenced_workflows)
      .map(mapping)
      .filter(
        (value) =>
          value.path === `${REPOSITORY}/${SOURCE_WORKFLOW}@${execution.sourceSHA}` &&
          value.sha === execution.sourceSHA,
      );
    assert.equal(references.length, 1, "Run must invoke the actual immutable source once");
  }
}
export async function sourceSnapshot(api: GitHubReadApi, execution: Execution): Promise<string> {
  assert.equal(execution.repository, REPOSITORY);
  assert.equal(execution.sourceRef, SOURCE_REF);
  assert.equal(execution.workflowPath, SOURCE_WORKFLOW);
  if (execution.mode === "push" || execution.mode === "migration") {
    return historicalSourceSnapshot(api, execution);
  }
  const [branchRaw, lockRaw, runRaw, currentRaw, qualification] = await Promise.all([
    api.get(`${root}/branches/${encodeURIComponent(SOURCE_REF.slice("refs/heads/".length))}`),
    api.get(`${root}/rulesets/29120089`),
    api.get(`${root}/actions/runs/${execution.runId}/attempts/${execution.runAttempt}`),
    api.get(`${root}/actions/runs/${execution.runId}`),
    assertSourceQualification(api, execution),
  ]);
  const branch = mapping(branchRaw),
    run = mapping(runRaw),
    current = mapping(currentRaw);
  assert.deepEqual(
    branchAuthority(branch),
    [SOURCE_REF.slice("refs/heads/".length), true, execution.sourceSHA],
    "Defining source is not immutable at executing SHA",
  );
  assert.equal(assertSourceLock([lockRaw], "public_read"), 29120089);
  assertExecutionRun(run, current, execution);
  return JSON.stringify({
    source: branchAuthority(branch),
    lock: protectionAuthority(lockRaw),
    run: runAuthority(run),
    qualification,
  });
}
async function historicalSourceSnapshot(api: GitHubReadApi, execution: Execution): Promise<string> {
  const [
    branchRaw,
    previousRaw,
    preservedRaw,
    frozenV18Raw,
    frozenV19Raw,
    frozenV20Raw,
    frozenV21Raw,
    frozenV22Raw,
    frozenV23Raw,
    frozenV24Raw,
    frozenV26Raw,
    runRaw,
    currentRaw,
    listed,
  ] = await Promise.all([
    api.get(`${root}/branches/${encodeURIComponent(SOURCE_REF.slice("refs/heads/".length))}`),
    api.get(`${root}/branches/${encodeURIComponent(priorRef)}`),
    api.get(`${root}/branches/${encodeURIComponent(preservedRef)}`),
    api.get(
      `${root}/branches/${encodeURIComponent("governance/runtime-admission-source-successor-v18")}`,
    ),
    api.get(
      `${root}/branches/${encodeURIComponent("governance/runtime-admission-source-successor-v19")}`,
    ),
    api.get(
      root + "/branches/" + encodeURIComponent("governance/runtime-admission-source-successor-v20"),
    ),
    api.get(
      root + "/branches/" + encodeURIComponent("governance/runtime-admission-source-successor-v21"),
    ),
    api.get(
      root + "/branches/" + encodeURIComponent("governance/runtime-admission-source-successor-v22"),
    ),
    api.get(
      root + "/branches/" + encodeURIComponent("governance/runtime-admission-source-successor-v23"),
    ),
    api.get(
      root + "/branches/" + encodeURIComponent("governance/runtime-admission-source-successor-v24"),
    ),
    api.get(`${root}/branches/${encodeURIComponent(FROZEN_V26_REF.slice("refs/heads/".length))}`),
    api.get(`${root}/actions/runs/${execution.runId}/attempts/${execution.runAttempt}`),
    api.get(`${root}/actions/runs/${execution.runId}`),
    pages(api, `${root}/rulesets?includes_parents=true`),
  ]);
  const branch = mapping(branchRaw),
    previous = mapping(previousRaw),
    preserved = mapping(preservedRaw),
    frozenV18 = mapping(frozenV18Raw),
    frozenV19 = mapping(frozenV19Raw),
    frozenV20 = mapping(frozenV20Raw),
    frozenV21 = mapping(frozenV21Raw),
    frozenV22 = mapping(frozenV22Raw),
    frozenV23 = mapping(frozenV23Raw),
    frozenV24 = mapping(frozenV24Raw),
    frozenV26 = mapping(frozenV26Raw),
    run = mapping(runRaw),
    current = mapping(currentRaw);
  assert.ok(
    branch.name === SOURCE_REF.slice("refs/heads/".length) &&
      branch.protected === true &&
      mapping(branch.commit).sha === execution.sourceSHA,
    "Defining source is not immutable at executing SHA",
  );
  assert.ok(
    previous.name === priorRef &&
      previous.protected === true &&
      mapping(previous.commit).sha === priorSHA,
    "Frozen V4 source changed",
  );
  assert.ok(
    preserved.name === preservedRef &&
      preserved.protected === true &&
      mapping(preserved.commit).sha === PREPARATION_PREDECESSOR_SHA,
    "Frozen V15 source changed",
  );
  assert.ok(
    frozenV18.name === "governance/runtime-admission-source-successor-v18" &&
      frozenV18.protected === true &&
      mapping(frozenV18.commit).sha === FROZEN_V18_SHA,
    "Frozen V18 source changed",
  );
  assert.ok(
    frozenV19.name === "governance/runtime-admission-source-successor-v19" &&
      frozenV19.protected === true &&
      mapping(frozenV19.commit).sha === FROZEN_V19_SHA,
    "Frozen V19 source changed",
  );
  assert.ok(
    frozenV20.name === "governance/runtime-admission-source-successor-v20" &&
      frozenV20.protected === true &&
      mapping(frozenV20.commit).sha === FROZEN_V20_SHA,
    "Frozen Source20 source changed",
  );
  assert.ok(
    frozenV21.name === "governance/runtime-admission-source-successor-v21" &&
      frozenV21.protected === true &&
      mapping(frozenV21.commit).sha === FROZEN_V21_SHA,
    "Frozen Source21 source changed",
  );
  assert.ok(
    frozenV22.name === "governance/runtime-admission-source-successor-v22" &&
      frozenV22.protected === true &&
      mapping(frozenV22.commit).sha === FROZEN_V22_SHA,
    "Frozen Source22 source changed",
  );
  assert.ok(
    frozenV23.name === "governance/runtime-admission-source-successor-v23" &&
      frozenV23.protected === true &&
      mapping(frozenV23.commit).sha === FROZEN_V23_SHA,
    "Frozen Source23 source changed",
  );
  assert.ok(
    frozenV24.name === "governance/runtime-admission-source-successor-v24" &&
      frozenV24.protected === true &&
      mapping(frozenV24.commit).sha === FROZEN_V24_SHA,
    "Frozen Source24 source changed",
  );
  assert.ok(
    frozenV26.name === FROZEN_V26_REF.slice("refs/heads/".length) &&
      frozenV26.protected === true &&
      mapping(frozenV26.commit).sha === FROZEN_V26_SHA,
    "Frozen Source26 source changed",
  );
  assertExecutionRun(run, current, execution);
  const ids = listed
    .map((value) => positive(mapping(value).id))
    .toSorted((left, right) => left - right);
  assert.equal(new Set(ids).size, ids.length);
  const rules = await Promise.all(ids.map((id) => api.get(`${root}/rulesets/${id}`)));
  const lock = assertSourceLock(rules, "public_read"),
    prior = assertPreviousSourceProtection(rules, "public_read"),
    preservedLock = assertPreservedV15Protection(rules, "public_read"),
    frozenV18Lock = assertPreservedV18Protection(rules, "public_read"),
    frozenV19Lock = assertPreservedV19Protection(rules, "public_read"),
    frozenV20Lock = assertPreservedSource20Protection(rules, "public_read"),
    frozenV21Lock = assertPreservedSource21Protection(rules, "public_read"),
    frozenV22Lock = assertPreservedSource22Protection(rules, "public_read"),
    frozenV23Lock = assertPreservedSource23Protection(rules, "public_read"),
    frozenV24Lock = assertPreservedSource24Protection(rules, "public_read");
  return JSON.stringify({
    branches: [
      branch,
      previous,
      preserved,
      frozenV18,
      frozenV19,
      frozenV20,
      frozenV21,
      frozenV22,
      frozenV23,
      frozenV24,
      frozenV26,
    ].map(branchAuthority),
    rulesets: rules.map(protectionAuthority),
    rulesetIds: ids,
    locks: [
      lock,
      prior,
      preservedLock,
      frozenV18Lock,
      frozenV19Lock,
      frozenV20Lock,
      frozenV21Lock,
      frozenV22Lock,
      frozenV23Lock,
      frozenV24Lock,
    ],
    run: runAuthority(run),
  });
}
