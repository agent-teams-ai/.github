import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
  FROZEN_V26_REF,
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
  FROZEN_V26_SHA,
  CALLER_PATH,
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

// Synthetic current owner PR coordinates deliberately differ from the historical #588 tuple.
const installer = {
  number: 701,
  id: 7010001,
  baseSHA: "e".repeat(40),
  headRef: "fix/ci-delivery",
};
const installedPath = "docs/repository-registration.md";
const installedRevision = "5c885d4d4c17a6d2155844a5cbdf22a75fa7a2a3";
const correctionPaths = [
  "docs/repository-registration.md",
  "governance/docs-protocol-policy-v2.schema.json",
  "governance/repository-registration-supplements.schema.json",
  "scripts/docs-admission-change.test.mjs",
  "scripts/docs-admission-recovery.test.mjs",
  "scripts/docs-portable-consumer.test.ts",
  "scripts/docs-portable-consumer.ts",
  "scripts/governance-policy.test.mjs",
  "scripts/observe-org-repository-inventory.mjs",
  "scripts/repository-bootstrap-observation.test.ts",
  "scripts/repository-registration.test.ts",
  "scripts/repository-registration.ts",
  "scripts/verify-docs-cohort-evidence.mjs",
  "scripts/verify-docs-consumer-gate.mjs",
  "scripts/verify-docs-consumer-gate.test.mjs",
];

function fixture() {
  const base = { ...actualTree(installedRevision), revision: installer.baseSHA };
  const caller = callerWorkflowBytes(sourceSHA);
  // This remains a synthetic provider witness, with independently checked real
  // product images. It is not a defining push or a source qualification receipt.
  const installedImages = correctionPaths.map((path) =>
    leaf(path, readFileSync(new URL("../" + path, import.meta.url))),
  );
  const source = verified(
    rawTree([
      ...[...actualTree("HEAD").entries.values()].filter(
        (entry) => !correctionPaths.includes(entry.path),
      ),
      ...installedImages,
    ]),
    sourceSHA,
  );
  return {
    pull: {
      id: installer.id,
      number: installer.number,
      state: "open",
      merged: false,
      draft: false,
      commits: 1,
      changed_files: correctionPaths.length + 1,
      updated_at: "2026-12-10T00:00:00Z",
      user: actor,
      base: { sha: installer.baseSHA, ref: "main", repo: repository },
      head: { sha: headSHA, ref: installer.headRef, repo: repository },
    },
    repository,
    defaultBranch: { name: "main", protected: true, commit: { sha: installer.baseSHA } },
    base,
    source,
    head: verified(
      rawTree([
        ...[...base.entries.values()].filter(
          (entry) => entry.path !== CALLER_PATH && !correctionPaths.includes(entry.path),
        ),
        leaf(CALLER_PATH, caller),
        ...installedImages,
      ]),
      headSHA,
    ),
    callerBytes: caller,
    files: [
      { filename: CALLER_PATH, status: "modified", sha: blobSHA(caller) },
      ...installedImages.map((entry) => ({
        filename: entry.path,
        status: "modified",
        sha: entry.sha,
      })),
    ],
  };
}

function history() {
  const person = { name: "iliya", email: "iliyazelenkog@gmail.com", date: "2026-12-10T00:00:00Z" };
  return [
    {
      sha: headSHA,
      parents: [{ sha: installer.baseSHA }],
      author: actor,
      committer: actor,
      commit: { author: person, committer: person },
    },
  ];
}

function providerTrees(movedBase = false) {
  const value = fixture();
  const base = value.base;
  const head = value.head;
  const current = movedBase ? { ...base, revision: "d".repeat(40) } : base;
  if (movedBase) {
    value.pull.base.sha = current.revision;
    value.defaultBranch.commit.sha = current.revision;
  }
  const byRevision = new Map([base, current, head, value.source].map((row) => [row.revision, row]));
  const byTree = new Map([...byRevision.values()].map((row) => [row.sha, row]));
  const blobs = new Map<string, Buffer>();
  for (const revision of [installedRevision, "HEAD"]) {
    for (const path of [
      "package.json",
      "pnpm-lock.yaml",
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
    [FROZEN_V26_REF.slice(11), FROZEN_V26_SHA],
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
  const retained = [...previous.keys()].filter(
    (name) => name !== SOURCE_REF.slice(11) && name !== FROZEN_V26_REF.slice(11),
  );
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
void test("source push discovers one current owner PR from its verified canonical caller", async () => {
  const { value } = providerTrees();
  const env = {
    GITHUB_REPOSITORY: REPOSITORY,
    SOURCE_WORKFLOW_REPOSITORY: REPOSITORY,
    SOURCE_WORKFLOW_PATH: SOURCE_WORKFLOW,
    SOURCE_WORKFLOW_SHA: sourceSHA,
    SOURCE_WORKFLOW_REF: `${REPOSITORY}/${SOURCE_WORKFLOW}@${SOURCE_REF}`,
    GITHUB_WORKFLOW_SHA: sourceSHA,
    GITHUB_WORKFLOW_REF: `${REPOSITORY}/${SOURCE_WORKFLOW}@${SOURCE_REF}`,
    GITHUB_RUN_ID: "12345",
    GITHUB_RUN_ATTEMPT: "1",
    GITHUB_EVENT_NAME: "push",
    GITHUB_REF: SOURCE_REF,
    GITHUB_SHA: sourceSHA,
  } as NodeJS.ProcessEnv;
  const event = {
    repository: { id: REPOSITORY_ID, full_name: REPOSITORY },
    deleted: false,
    after: sourceSHA,
    ref: SOURCE_REF,
  };
  let candidates = [value.pull],
    currentHead = value.head;
  const api = {
    get: async (path: string): Promise<unknown> => {
      const route = path.replace(`repos/${REPOSITORY}/`, "");
      if (route === "pulls?state=open&base=main&per_page=100&page=1") {
        return candidates;
      }
      if (route.startsWith("pulls/")) {
        return candidates.find((pull) => pull.number === Number(route.slice(6)));
      }
      if (route === "git/commits/" + headSHA) {
        return { sha: headSHA, tree: { sha: currentHead.sha } };
      }
      if (route === `git/trees/${currentHead.sha}?recursive=true`) {
        return { sha: currentHead.sha, truncated: false, tree: [...currentHead.entries.values()] };
      }
      if (route === "git/blobs/" + blobSHA(value.callerBytes)) {
        return {
          sha: blobSHA(value.callerBytes),
          size: value.callerBytes.length,
          encoding: "base64",
          content: value.callerBytes.toString("base64"),
        };
      }
      throw Error("Unexpected discovery route: " + route);
    },
  };
  const execution = await executionFromEnvironment(api, env, event);
  assert.equal(execution.mode, "push");
  assert.equal(execution.event, "push");
  assert.equal(execution.pullRequest, installer.number);
  assert.equal(execution.targetBaseSHA, installer.baseSHA);
  assert.equal(execution.targetHeadSHA, headSHA);
  value.pull.base.sha = "d".repeat(40);
  assert.equal(
    (await executionFromEnvironment(api, env, event)).targetBaseSHA,
    value.pull.base.sha,
  );
  value.pull.base.sha = installer.baseSHA;
  await assert.rejects(
    executionFromEnvironment(api, { ...env, GITHUB_EVENT_NAME: "workflow_dispatch" }, event),
    { code: "ERR_ASSERTION", actual: "workflow_dispatch", expected: "push" },
  );
  for (const ref of [
    INSTALLER_REF,
    "refs/heads/governance/runtime-admission-source-successor-v26-r6",
  ]) {
    const workflowRef = `${REPOSITORY}/${SOURCE_WORKFLOW}@${ref}`;
    await assert.rejects(
      executionFromEnvironment(
        api,
        {
          ...env,
          GITHUB_REF: ref,
          SOURCE_WORKFLOW_REF: workflowRef,
          GITHUB_WORKFLOW_REF: workflowRef,
        },
        { ...event, ref },
      ),
    );
  }

  candidates = [value.pull, { ...value.pull, id: installer.id + 1, number: installer.number + 1 }];
  await assert.rejects(executionFromEnvironment(api, env, event), /exactly one owner PR/u);
  candidates = [value.pull];
  for (const changed of [
    { ...value.pull, draft: true },
    { ...value.pull, user: { ...actor, id: 999 } },
    { ...value.pull, base: { ...value.pull.base, ref: "develop" } },
  ]) {
    candidates = [changed];
    await assert.rejects(executionFromEnvironment(api, env, event), /exactly one owner PR/u);
  }
  candidates = [value.pull];
  currentHead = { ...value.base, revision: headSHA };
  await assert.rejects(executionFromEnvironment(api, env, event), /exactly one owner PR/u);
});

async function verifyProvider(movedBase = false) {
  const { base, current, value, byRevision, byTree, blobs } = providerTrees(movedBase);
  const liveHeadSHA = value.pull.head.sha;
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
    pullRequest: installer.number,
    targetBaseSHA: base.revision,
    targetHeadSHA: liveHeadSHA,
  };
  const { previous, locks } = sourceLocks();
  const native = nativeFixture({
    pullRequest: installer.number,
    pullId: installer.id,
    baseSHA: current.revision,
    headSHA: liveHeadSHA,
    headRef: installer.headRef,
  });
  const metadataNative = nativeFixture(native.target);
  metadataNative.run.id = 1001;
  metadataNative.job.id = 2001;
  metadataNative.job.run_id = 1001;
  let metadataEvidenceAdded = false;
  const predecessor = initial();
  const joint = planProtectionTransition(predecessor.main, predecessor.identity, "add");
  const protection = planProtectionTransition(joint.main, joint.identity, "finalize"),
    main = { ...protection.main, current_user_can_bypass: "never" },
    identity = { ...protection.identity, current_user_can_bypass: "never" };
  let frozenV19Drift = false,
    frozenV21Drift = false,
    frozenV22Drift = false,
    frozenV23Drift = false,
    frozenV24Drift = false,
    frozenV26Drift = false,
    blobDrift = false,
    mainDrift = false;
  const api = {
    get: async (path: string): Promise<unknown> => {
      const route = path.replace(`repos/${REPOSITORY}/`, "");
      if (path === `repos/${REPOSITORY}`) {
        return repository;
      }
      if (route.startsWith("git/commits/")) {
        const revision = route.slice(12);
        return { sha: revision, tree: { sha: byRevision.get(revision)?.sha } };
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
              (frozenV24Drift && name.endsWith("-v24")) ||
              (frozenV26Drift && name === FROZEN_V26_REF.slice(11))
                ? headSHA
                : previous.get(name),
          },
        };
      }
      if (route.startsWith("actions/runs?")) {
        const runs = metadataEvidenceAdded ? [native.run, metadataNative.run] : [native.run];
        return structuredClone({ total_count: runs.length, workflow_runs: runs });
      }
      if (route.startsWith("actions/runs/1000")) {
        return native.api.get(path);
      }
      if (route.startsWith("actions/runs/1001")) {
        return metadataNative.api.get(path);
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
        return id === mapping(main).id
          ? main
          : id === mapping(identity).id
            ? identity
            : locks.find((lock) => lock.id === id);
      }
      if (route === "pulls/" + installer.number) {
        return value.pull;
      }
      if (route.startsWith("pulls/" + installer.number + "/commits?")) {
        return history();
      }
      if (route.startsWith("pulls/" + installer.number + "/files?")) {
        return value.files;
      }
      if (route.startsWith("pulls?")) {
        return [value.pull];
      }
      throw Error("Unexpected route: " + route);
    },
  };
  if (movedBase) {
    await assert.rejects(collectSource(api, execution));
    return;
  }
  const bound = await collectSource(api, execution),
    decision = await verifySourceDecision(api, bound, instantWait);
  assert.equal(decision.result, "qualified-source-installation");
  metadataEvidenceAdded = true;
  mapping(value.pull).title = "Metadata-only title update";
  mapping(value.pull).body = "Metadata-only body update";
  mapping(value.pull).updated_at = "2026-12-04T00:00:00Z";
  await decision.recheck();
  assert.equal((await verifySourceDecision(api, bound, instantWait)).digest, decision.digest);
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
  frozenV26Drift = true;
  await assert.rejects(bound.recheck(), /Frozen Source26 source changed/u);
  frozenV26Drift = false;
  mainDrift = true;
  await assert.rejects(bound.recheck(), /Current protected main moved/u);
  mainDrift = false;
  blobDrift = true;
  await assert.rejects(collectSource(api, execution), /Git blob content\/length mismatch/u);
  blobDrift = false;
  const unqualifiedBytes = Buffer.from("Unqualified installer content.\n");
  const unqualifiedHead = verified(
    rawTree([
      ...[...value.head.entries.values()].filter((entry) => entry.path !== installedPath),
      leaf(installedPath, unqualifiedBytes),
    ]),
    headSHA,
  );
  byRevision.set(headSHA, unqualifiedHead);
  byTree.set(unqualifiedHead.sha, unqualifiedHead);
  value.files.find((file) => file.filename === installedPath)!.sha = blobSHA(unqualifiedBytes);
  await assert.rejects(
    collectSource(api, execution),
    /Installed bytes differ from the qualified source/u,
  );
}
void test("provider binds qualified installation and frozen sources without duplicating required evidence", () =>
  verifyProvider());
void test("provider rejects main movement after discovery even when its Git tree is unchanged", () =>
  verifyProvider(true));
