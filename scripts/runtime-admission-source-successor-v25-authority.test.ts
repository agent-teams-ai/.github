import assert from "node:assert/strict";
import { test } from "node:test";
import {
  protections,
  sourceSHA,
  headSHA,
  git,
  actualTree,
  rawTree,
  leaf,
  verified,
  actor,
  repository,
  nativeFixture,
  instantWait,
} from "./runtime-admission-source-successor-v24-test-fixtures.ts";
import {
  assertMainProtection,
  planProtectionTransition,
  assertSourceLock,
  assertPreservedSource24Protection,
  SOURCE_REF,
  INSTALLER_REF,
  SHARED_SOURCE_REF_PATTERN,
  PREDECESSOR_CONTEXT,
  SOURCE_CONTEXT,
} from "./runtime-admission-source-successor-v25-authority.ts";
import {
  mapping,
  array,
  assertSourceLock as assertV24SourceLock,
} from "./runtime-admission-source-successor-v24.ts";
import {
  TARGET,
  INSTALLER_PREFIX,
  MIGRATION_TARGET,
  LOCK_PATH,
  CALLER_PATH,
  INSTALLATION_BINDING as binding,
  callerWorkflowBytes,
} from "./runtime-admission-source-successor-v25-target.ts";
import {
  blobSHA,
  SOURCE_WORKFLOW,
  REPOSITORY,
  REPOSITORY_ID,
  FROZEN_V18_SHA,
  FROZEN_V19_SHA,
  FROZEN_V20_SHA,
  FROZEN_V21_SHA,
  FROZEN_V22_SHA,
  FROZEN_V23_SHA,
  FROZEN_V24_SHA,
} from "./runtime-admission-source-successor-v25.ts";
import {
  collectSource,
  verifySourceDecision,
} from "./runtime-admission-source-successor-v25-provider.ts";
import { executionFromEnvironment } from "./runtime-admission-source-successor-v25-execution.ts";
import type { Execution } from "./runtime-admission-source-successor-v25-execution.ts";

const checks = (value: unknown) =>
  array(
    mapping(
      array(mapping(value).rules)
        .map(mapping)
        .find((r) => r.type === "required_status_checks")!.parameters,
    ).required_status_checks,
  ).map(mapping);

function initial() {
  const p = protections();
  const rule = p.main.rules.find((r) => r.type === "required_status_checks");
  assert.ok(rule);
  const initialChecks = array(mapping(rule.parameters).required_status_checks).map(mapping);
  for (const check of initialChecks) {
    if (check.context === "runtime-admission-source-successor-v23") {
      check.context = PREDECESSOR_CONTEXT;
    }
  }
  return p;
}
void test("only additive joint then final Source26 profile is accepted", () => {
  const { main, identity } = initial();
  assertMainProtection(main, identity);
  assert.throws(() => planProtectionTransition(main, identity, "finalize"));
  const joint = planProtectionTransition(main, identity, "add");
  assertMainProtection(joint.main, joint.identity);
  const final = planProtectionTransition(joint.main, joint.identity, "finalize");
  assertMainProtection(final.main, final.identity);
  assert.deepEqual(final.identity, identity);
  assert.deepEqual(
    checks(final.main)
      .map((c) => String(c.context))
      .toSorted(),
    checks(main)
      .map((c) => (c.context === PREDECESSOR_CONTEXT ? SOURCE_CONTEXT : String(c.context)))
      .toSorted(),
  );
  assert.ok(checks(joint.main).some((c) => c.context === PREDECESSOR_CONTEXT));
  for (const context of [
    "check",
    "trusted-validation",
    "trusted-admission-evidence",
    "trusted-admission-authority-evolution-v1",
  ]) {
    const bad = structuredClone(final.main);
    const params = mapping(
      array(mapping(bad).rules)
        .map(mapping)
        .find((r) => r.type === "required_status_checks")!.parameters,
    );
    params.required_status_checks = array(params.required_status_checks)
      .map(mapping)
      .filter((c) => c.context !== context);
    assert.throws(() => assertMainProtection(bad, identity));
  }
});
void test("new source lock cannot inherit owner bypass and predecessor is retained", () => {
  const old = {
    id: TARGET.predecessorLock,
    source: TARGET.repository,
    source_type: "Repository",
    target: "branch",
    enforcement: "active",
    conditions: {
      ref_name: {
        include: ["refs/heads/governance/runtime-admission-source-successor-v24"],
        exclude: [],
      },
    },
    bypass_actors: [],
    current_user_can_bypass: "never",
    rules: [{ type: "deletion" }, { type: "non_fast_forward" }, { type: "update" }],
  };
  const next = {
    ...old,
    id: 999,
    conditions: { ref_name: { include: [SHARED_SOURCE_REF_PATTERN], exclude: [] } },
    rules: [
      { type: "deletion" },
      { type: "non_fast_forward" },
      { type: "update", parameters: { update_allows_fetch_and_merge: false } },
    ],
  };
  assert.ok(SOURCE_REF.startsWith(SHARED_SOURCE_REF_PATTERN.slice(0, -1)));
  assert.ok(
    "refs/heads/governance/runtime-admission-source-successor-v24".startsWith(
      SHARED_SOURCE_REF_PATTERN.slice(0, -1),
    ),
  );
  assert.equal(assertSourceLock([old, next]), 999);
  assert.equal(assertV24SourceLock([old, next]), TARGET.predecessorLock);
  assert.equal(assertPreservedSource24Protection([old, next]), TARGET.predecessorLock);
  assert.throws(() => assertSourceLock([old]));
  assert.throws(() =>
    assertSourceLock([
      old,
      { ...next, conditions: { ref_name: { include: [SOURCE_REF], exclude: [] } } },
    ]),
  );
  assert.throws(() => assertSourceLock([old, next, { ...next, id: 1000 }]));
  assert.throws(() =>
    assertSourceLock([
      old,
      {
        ...next,
        bypass_actors: [{ actor_id: 13103045, actor_type: "User", bypass_mode: "always" }],
      },
    ]),
  );
  assert.throws(() => assertPreservedSource24Protection([next]));
  assert.throws(() => assertSourceLock([old, { ...next, rules: next.rules.slice(0, 2) }]));
  assert.equal(
    assertSourceLock([
      old,
      {
        ...next,
        rules: [{ type: "deletion" }, { type: "non_fast_forward" }, { type: "update" }],
      },
    ]),
    999,
  );
  for (const update of [
    { type: "update", parameters: { update_allows_fetch_and_merge: true } },
    { type: "update", parameters: { update_allows_fetch_and_merge: null } },
    { type: "update", parameters: { update_allows_fetch_and_merge: false, extra: false } },
    { type: "update", parameters: {} },
    { type: "update", parameters: null },
    { type: "update", parameters: undefined },
    { type: "update", extra: false },
  ]) {
    assert.throws(() =>
      assertSourceLock([
        old,
        { ...next, rules: [{ type: "deletion" }, { type: "non_fast_forward" }, update] },
      ]),
    );
  }
});

function fixture() {
  const base = actualTree(binding.baseSHA);
  const mechanism = actualTree(binding.mechanismCommitSHA);
  const caller = callerWorkflowBytes(sourceSHA);
  return {
    pull: {
      id: binding.pullId,
      number: binding.pullRequest,
      state: "open",
      merged: false,
      draft: false,
      commits: INSTALLER_PREFIX.length + 1,
      changed_files: 2,
      updated_at: "2026-12-08T00:00:00Z",
      user: actor,
      base: { sha: binding.baseSHA, ref: "main", repo: repository },
      head: { sha: headSHA, ref: binding.headRef, repo: repository },
    },
    repository,
    defaultBranch: { name: "main", protected: true, commit: { sha: binding.baseSHA } },
    base,
    head: verified(rawTree([...mechanism.entries.values(), leaf(CALLER_PATH, caller)]), headSHA),
    callerBytes: caller,
    files: [
      { filename: LOCK_PATH, status: "modified", sha: TARGET.after.sha },
      { filename: CALLER_PATH, status: "added", sha: blobSHA(caller) },
    ],
  };
}

const advancedHeadSHA = "e".repeat(40);
function history(advanced = false) {
  const person = { name: "iliya", email: "iliyazelenkog@gmail.com", date: "2026-12-08T00:00:00Z" };
  const rows: { sha: string; parents: readonly string[] }[] = [
    ...INSTALLER_PREFIX,
    { sha: headSHA, parents: [INSTALLER_PREFIX.at(-1)!.sha] },
  ];
  if (advanced) {
    rows.push({ sha: advancedHeadSHA, parents: [headSHA, MIGRATION_TARGET.headSHA] });
  }
  return rows.map((row) => ({
    sha: row.sha,
    parents: row.parents.map((sha) => ({ sha })),
    author: actor,
    committer: actor,
    commit: { author: person, committer: person },
  }));
}

function providerTrees(advanced = false) {
  const value = fixture();
  const base = value.base;
  const mechanism = actualTree(binding.mechanismCommitSHA);
  const reviewedFinal = value.head;
  const current = advanced ? actualTree(MIGRATION_TARGET.headSHA) : base;
  const head = advanced
    ? verified(
        rawTree([
          ...[...current.entries.values()].filter((entry) => entry.path !== LOCK_PATH),
          mechanism.entries.get(LOCK_PATH)!,
          leaf(CALLER_PATH, value.callerBytes),
        ]),
        advancedHeadSHA,
      )
    : reviewedFinal;
  if (advanced) {
    value.pull.commits += 1;
    value.pull.base.sha = current.revision;
    value.pull.head.sha = head.revision;
    value.defaultBranch.commit.sha = current.revision;
    value.head = head;
  }
  const source = { ...actualTree("HEAD"), revision: sourceSHA };
  const byRevision = new Map(
    [base, current, mechanism, reviewedFinal, head, source].map((row) => [row.revision, row]),
  );
  const byTree = new Map([...byRevision.values()].map((row) => [row.sha, row]));
  const blobs = new Map<string, Buffer>();
  for (const revision of [binding.baseSHA, binding.mechanismCommitSHA]) {
    for (const path of [
      "package.json",
      "pnpm-lock.yaml",
      LOCK_PATH,
      ".github/workflows/docs-admission-evidence.yml",
      "scripts/docs-b304-policy-transition.ts",
    ]) {
      const bytes = git("show", revision + ":" + path);
      blobs.set(blobSHA(bytes), bytes);
    }
  }
  blobs.set(blobSHA(value.callerBytes), value.callerBytes);
  return { base, current, value, byRevision, byTree, blobs };
}
function sourceLocks() {
  const previous = new Map([
    [SOURCE_REF.slice(11), sourceSHA],
    ["governance/runtime-admission-source-successor-v24", FROZEN_V24_SHA],
    ["governance/runtime-admission-source-successor-v23", FROZEN_V23_SHA],
    ["governance/runtime-admission-source-successor-v22", FROZEN_V22_SHA],
    ["governance/runtime-admission-source-successor-v21", FROZEN_V21_SHA],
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
  const shared = {
    id: 999,
    source: REPOSITORY,
    source_type: "Repository",
    target: "branch",
    enforcement: "active",
    conditions: { ref_name: { include: [SHARED_SOURCE_REF_PATTERN], exclude: [] } },
    bypass_actors: [],
    current_user_can_bypass: "never",
    rules: [{ type: "deletion" }, { type: "non_fast_forward" }, { type: "update" }],
  };
  const retained = [...previous.keys()].filter((name) => name !== SOURCE_REF.slice(11));
  const locks = [
    shared,
    ...retained.map((name, index) => ({
      id: [
        28868135, 28827352, 28748051, 28710150, 28680033, 28647908, 28615143, 28593616, 28123607,
      ][index]!,
      source: REPOSITORY,
      source_type: "Repository",
      target: "branch",
      enforcement: "active",
      conditions: { ref_name: { include: ["refs/heads/" + name], exclude: [] } },
      bypass_actors: [],
      current_user_can_bypass: "never",
      rules: [{ type: "deletion" }, { type: "non_fast_forward" }, { type: "update" }],
    })),
  ];
  return { previous, locks };
}
void test("installer qualification push binds the exact PR without trusting a caller-supplied target", async () => {
  const { value } = providerTrees();
  const env = {
    GITHUB_REPOSITORY: REPOSITORY,
    SOURCE_WORKFLOW_REPOSITORY: REPOSITORY,
    SOURCE_WORKFLOW_PATH: SOURCE_WORKFLOW,
    SOURCE_WORKFLOW_SHA: sourceSHA,
    SOURCE_WORKFLOW_REF: `${REPOSITORY}/${SOURCE_WORKFLOW}@${INSTALLER_REF}`,
    GITHUB_WORKFLOW_SHA: sourceSHA,
    GITHUB_WORKFLOW_REF: `${REPOSITORY}/${SOURCE_WORKFLOW}@${INSTALLER_REF}`,
    GITHUB_RUN_ID: "12345",
    GITHUB_RUN_ATTEMPT: "1",
    GITHUB_EVENT_NAME: "push",
    GITHUB_REF: INSTALLER_REF,
    GITHUB_SHA: sourceSHA,
  } as NodeJS.ProcessEnv;
  const api = {
    get: async (path: string): Promise<unknown> => {
      assert.equal(path, `repos/${REPOSITORY}/pulls/${binding.pullRequest}`);
      return value.pull;
    },
  };
  const execution = await executionFromEnvironment(api, env, {
    repository: { id: REPOSITORY_ID, full_name: REPOSITORY },
    deleted: false,
    after: sourceSHA,
    ref: INSTALLER_REF,
  });
  assert.equal(execution.mode, "push");
  assert.equal(execution.event, "push");
  assert.equal(execution.pullRequest, binding.pullRequest);
  assert.equal(execution.targetBaseSHA, binding.baseSHA);
  assert.equal(execution.targetHeadSHA, headSHA);

  // The reviewed migration may be merged before the installer is published.
  // Execution binds the actual current main SHA; assertInstaller later proves
  // that this advance contains only the exact migration/caller images.
  const advancedBaseSHA = "d".repeat(40);
  const advancedPull = structuredClone(value.pull);
  mapping(advancedPull.base).sha = advancedBaseSHA;
  const advancedApi = {
    get: async (path: string): Promise<unknown> => {
      assert.equal(path, `repos/${REPOSITORY}/pulls/${binding.pullRequest}`);
      return advancedPull;
    },
  };
  const advanced = await executionFromEnvironment(advancedApi, env, {
    repository: { id: REPOSITORY_ID, full_name: REPOSITORY },
    deleted: false,
    after: sourceSHA,
    ref: INSTALLER_REF,
  });
  assert.equal(advanced.targetBaseSHA, advancedBaseSHA);
  assert.equal(advanced.targetHeadSHA, headSHA);
});

async function verifyProvider(advanced: boolean) {
  const { base, current, value, byRevision, byTree, blobs } = providerTrees(advanced);
  const liveHeadSHA = value.pull.head.sha;
  const execution: Execution = {
    repository: REPOSITORY,
    sourceRef: SOURCE_REF,
    sourceSHA,
    workflowPath: SOURCE_WORKFLOW,
    runId: 12345,
    runAttempt: 1,
    callerWorkflowSHA: sourceSHA,
    callerWorkflowRef: `${REPOSITORY}/${SOURCE_WORKFLOW}@${INSTALLER_REF}`,
    mode: "push",
    event: "push",
    pullRequest: binding.pullRequest,
    targetBaseSHA: current.revision,
    targetHeadSHA: liveHeadSHA,
  };
  const { previous, locks } = sourceLocks();
  const native = nativeFixture({
    pullRequest: binding.pullRequest,
    pullId: binding.pullId,
    baseSHA: current.revision,
    headSHA: liveHeadSHA,
    headRef: binding.headRef,
  });
  const protection = initial(),
    main = { ...protection.main, current_user_can_bypass: "never" },
    identity = { ...protection.identity, current_user_can_bypass: "never" };
  let frozenV19Drift = false,
    frozenV21Drift = false,
    frozenV22Drift = false,
    frozenV23Drift = false,
    frozenV24Drift = false,
    blobDrift = false,
    mainDrift = false,
    prefixDrift = false;
  const api = {
    get: async (path: string): Promise<unknown> => {
      const route = path.replace(`repos/${REPOSITORY}/`, "");
      if (path === `repos/${REPOSITORY}`) {
        return repository;
      }
      if (route.startsWith("compare/")) {
        return {
          base_commit: { sha: binding.baseSHA },
          merge_base_commit: { sha: binding.baseSHA },
          status: advanced ? "ahead" : "identical",
          ahead_by: advanced ? 1 : 0,
          behind_by: 0,
          commits: advanced ? [{ sha: current.revision }] : [],
          files: advanced ? MIGRATION_TARGET.files.map((file) => ({ filename: file.path })) : [],
        };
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
          commit: { sha: mainDrift ? headSHA : current.revision },
        };
      }
      if (route.startsWith("branches/")) {
        const name = decodeURIComponent(route.slice(9));
        return {
          name,
          protected: true,
          commit: {
            sha:
              (frozenV19Drift && name.endsWith("-v19")) ||
              (frozenV21Drift && name.endsWith("-v21")) ||
              (frozenV22Drift && name.endsWith("-v22")) ||
              (frozenV23Drift && name.endsWith("-v23")) ||
              (frozenV24Drift && name.endsWith("-v24"))
                ? headSHA
                : previous.get(name),
          },
        };
      }
      if (route.startsWith("actions/runs?") || route.startsWith("actions/runs/1000")) {
        return native.api.get(path);
      }
      if (route.startsWith("actions/runs/")) {
        return {
          id: execution.runId,
          run_attempt: 1,
          event: "push",
          path: SOURCE_WORKFLOW,
          head_sha: sourceSHA,
          head_branch: INSTALLER_REF.slice(11),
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
        return history(advanced);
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
    decision = await verifySourceDecision(api, bound, instantWait);
  assert.equal(decision.result, "exact-reviewed-installer-with-original-native-evidence");
  native.run.conclusion = "failure";
  native.job.conclusion = "failure";
  await assert.rejects(verifySourceDecision(api, bound, instantWait));
  native.run.conclusion = "success";
  native.job.conclusion = "success";
  mapping(value.pull).updated_at = "2026-12-04T00:00:00Z";
  await bound.recheck();
  mapping(mapping(value.pull).head).sha = "c".repeat(40);
  await assert.rejects(bound.recheck());
  mapping(mapping(value.pull).head).sha = liveHeadSHA;
  frozenV19Drift = true;
  await assert.rejects(bound.recheck(), /Frozen V19 source changed/u);
  frozenV19Drift = false;
  frozenV21Drift = true;
  await assert.rejects(bound.recheck(), /Frozen Source21 source changed/u);
  frozenV21Drift = false;
  frozenV22Drift = true;
  await assert.rejects(bound.recheck(), /Frozen Source22 source changed/u);
  frozenV22Drift = false;
  frozenV23Drift = true;
  await assert.rejects(bound.recheck(), /Frozen Source23 source changed/u);
  frozenV23Drift = false;
  frozenV24Drift = true;
  await assert.rejects(bound.recheck(), /Frozen Source24 source changed/u);
  frozenV24Drift = false;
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
  prefixDrift = false;
}
void test("provider binds the exact reviewed product prefix, original native evidence and every frozen source", () =>
  verifyProvider(false));
void test("provider preserves the original F proof and authenticates a strict main merge update", () =>
  verifyProvider(true));
