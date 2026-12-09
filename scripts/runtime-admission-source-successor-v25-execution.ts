import assert from "node:assert/strict";
import {
  targetPullSnapshot,
  type GitHubReadApi,
  type ProtectedExecutor,
} from "./runtime-admission-source-successor-v4.ts";
import { assertPreviousSourceProtection } from "./runtime-admission-source-successor-v14.ts";
import {
  mapping,
  array,
  gitSHA,
  positive,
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
import { INSTALLER_REF } from "./runtime-admission-source-successor-v25-authority.ts";
import { requireInstallationBinding } from "./runtime-admission-source-successor-v25-installation.ts";
import { MIGRATION_TARGET, TARGET } from "./runtime-admission-source-successor-v25-target.ts";
import type { InstallationBinding } from "./runtime-admission-source-successor-v25-target.ts";
type ExecutionFields = Omit<ProtectedExecutor, "sourceTreeSHA" | "event" | "mode">;
export type Execution =
  | (ExecutionFields & { readonly event: "push"; readonly mode: "push" })
  | (ExecutionFields & { readonly event: "push"; readonly mode: "canary" })
  | (ExecutionFields & { readonly event: "push"; readonly mode: "migration" })
  | (ExecutionFields & { readonly event: "pull_request_target"; readonly mode: "reusable" })
  | (ExecutionFields & { readonly event: "workflow_dispatch"; readonly mode: "migration" });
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
import { owner, pages } from "./runtime-admission-source-successor-v22-execution.ts";
/** Source push resolves only the bound installer; callers cannot supply a target. */
export async function executionFromEnvironment(
  api: GitHubReadApi,
  env: NodeJS.ProcessEnv,
  eventRaw: unknown,
  provided?: InstallationBinding,
): Promise<Execution> {
  requireInstallationBinding(provided);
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
  if (env.GITHUB_EVENT_NAME === "workflow_dispatch") {
    assert.equal(env.SOURCE_WORKFLOW_REF, `${REPOSITORY}/${SOURCE_WORKFLOW}@${SOURCE_REF}`);
    assert.equal(env.GITHUB_REF, SOURCE_REF);
    assert.equal(env.GITHUB_SHA, sourceSHA);
    assert.equal(callerWorkflowSHA, sourceSHA);
    assert.equal(common.callerWorkflowRef, `${REPOSITORY}/${SOURCE_WORKFLOW}@${SOURCE_REF}`);
    const pull = mapping(await api.get(`${root}/pulls/${MIGRATION_TARGET.pullRequest}`));
    targetPullSnapshot(pull, false);
    owner(pull.user);
    assert.ok(
      pull.number === MIGRATION_TARGET.pullRequest &&
        pull.id === MIGRATION_TARGET.pullId &&
        mapping(pull.base).sha === MIGRATION_TARGET.baseSHA &&
        mapping(pull.head).sha === MIGRATION_TARGET.headSHA &&
        mapping(pull.head).ref === MIGRATION_TARGET.headRef &&
        pull.draft === false,
      "Manual migration qualification is bound to the exact owner-reviewed PR",
    );
    return {
      ...common,
      mode: "migration",
      event: "workflow_dispatch",
      pullRequest: MIGRATION_TARGET.pullRequest,
      targetBaseSHA: gitSHA(mapping(pull.base).sha),
      targetHeadSHA: gitSHA(mapping(pull.head).sha),
    };
  }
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
    assert.equal(env.SOURCE_WORKFLOW_REF, `${REPOSITORY}/${SOURCE_WORKFLOW}@${SOURCE_REF}`);
    assert.equal(event.after, sourceSHA);
    assert.equal(callerWorkflowSHA, sourceSHA);
    assert.equal(common.callerWorkflowRef, `${REPOSITORY}/${SOURCE_WORKFLOW}@${SOURCE_REF}`);
    const pull = mapping(await api.get(`${root}/pulls/${MIGRATION_TARGET.pullRequest}`));
    targetPullSnapshot(pull, false);
    owner(pull.user);
    assert.ok(
      pull.number === MIGRATION_TARGET.pullRequest &&
        pull.id === MIGRATION_TARGET.pullId &&
        mapping(pull.base).sha === MIGRATION_TARGET.baseSHA &&
        mapping(pull.head).sha === MIGRATION_TARGET.headSHA &&
        mapping(pull.head).ref === MIGRATION_TARGET.headRef,
      "Source26 push is bound to the exact owner-reviewed migration PR",
    );
    return {
      ...common,
      mode: "migration",
      event: "push",
      pullRequest: MIGRATION_TARGET.pullRequest,
      targetBaseSHA: gitSHA(mapping(pull.base).sha),
      targetHeadSHA: gitSHA(mapping(pull.head).sha),
    };
  }
  if (event.ref === INSTALLER_REF) {
    assert.equal(env.SOURCE_WORKFLOW_REF, `${REPOSITORY}/${SOURCE_WORKFLOW}@${INSTALLER_REF}`);
    assert.equal(event.after, sourceSHA);
    assert.equal(callerWorkflowSHA, sourceSHA);
    assert.equal(common.callerWorkflowRef, `${REPOSITORY}/${SOURCE_WORKFLOW}@${INSTALLER_REF}`);
    const pull = mapping(await api.get(`${root}/pulls/${TARGET.pullRequest}`));
    targetPullSnapshot(pull, false);
    owner(pull.user);
    assert.ok(
      pull.number === TARGET.pullRequest &&
        pull.id === TARGET.pullId &&
        mapping(pull.base).sha === TARGET.baseSHA &&
        mapping(pull.head).ref === TARGET.headRef &&
        pull.draft === false,
      "Installer push is bound to the exact owner-reviewed PR",
    );
    return {
      ...common,
      mode: "push",
      event: "push",
      pullRequest: TARGET.pullRequest,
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
function assertSourceRunPair(run: Record<string, unknown>, current: Record<string, unknown>): void {
  for (const key of [
    "id",
    "run_attempt",
    "event",
    "path",
    "head_sha",
    "head_branch",
    "referenced_workflows",
    "actor",
  ]) {
    assert.deepEqual(
      current[key],
      run[key],
      "Current source run differs from executing attempt: " + key,
    );
  }
}
export async function sourceSnapshot(api: GitHubReadApi, execution: Execution): Promise<string> {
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
    run = mapping(runRaw),
    current = mapping(currentRaw);
  assertSourceRunPair(run, current);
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
        [SOURCE_REF, INSTALLER_REF].some(
          (ref) => run.head_branch === ref.slice("refs/heads/".length),
        ),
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
    source: branch,
    previous,
    preserved,
    frozenV18,
    frozenV19,
    frozenV20,
    frozenV21,
    frozenV22,
    frozenV23,
    frozenV24,
    frozenV24Lock: rules.find((value) => mapping(value).id === frozenV24Lock),
    frozenV23Lock: rules.find((value) => mapping(value).id === frozenV23Lock),
    frozenV21Lock: rules.find((value) => mapping(value).id === frozenV21Lock),
    frozenV22Lock: rules.find((value) => mapping(value).id === frozenV22Lock),
    frozenV20Lock: rules.find((value) => mapping(value).id === frozenV20Lock),
    frozenV19Lock: rules.find((value) => mapping(value).id === frozenV19Lock),
    frozenV18Lock: rules.find((value) => mapping(value).id === frozenV18Lock),
    rulesetIds: ids,
    rulesets: rules,
    run: [
      run.id,
      run.run_attempt,
      run.event,
      run.path,
      run.head_sha,
      run.head_branch,
      run.referenced_workflows,
      run.actor,
    ],
    lock: rules.find((value) => mapping(value).id === lock),
    prior: rules.find((value) => mapping(value).id === prior),
    preservedLock: rules.find((value) => mapping(value).id === preservedLock),
  });
}
