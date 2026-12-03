import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parse as parseYaml } from "yaml";
import { discoverGovernanceTests } from "./run-governance-tests.ts";
import {
  partitionSource21Tests,
  assertFrozenV20DependencyControl,
  FROZEN_V20_TEST,
  REPLAY_COORDINATES,
  assertFullCheckRecipe,
} from "./runtime-admission-source-successor-v21-tests.ts";
import test from "node:test";
import {
  assertMainProtection,
  planProtectionTransition,
  assertSourceLock,
  assertPreservedSource20Protection,
  assertPreservedSourceInputs,
  checkOrdinarySource,
  authorizingPullSnapshot,
  mapping,
  array,
  blobSHA,
  SOURCE_CONTEXT,
  PREDECESSOR_CONTEXT,
  EVIDENCE_CONTEXT,
  SOURCE_REF,
  SOURCE_WORKFLOW,
  SOURCE_INPUTS,
  CALLER_WORKFLOW,
  assertPackageManagerVersion,
  REPOSITORY,
  MECHANISM_PATHS,
  FROZEN_V20_SHA,
  FROZEN_V19_SHA,
} from "./runtime-admission-source-successor-v21.ts";
import {
  assertInstaller,
  assertInstallerPrefix,
  assertInstallerCommitChain,
  assertCallerAddition,
  callerWorkflowBytes,
  assertCallerWorkflow,
  assertNativeWorkflowImage,
  assertFiniteOwnerImage,
  assertInstallerSourceImages,
} from "./runtime-admission-source-successor-v21-installation.ts";
import { assertBootstrapInputs } from "./runtime-admission-source-successor-v21-bootstrap.ts";
import { BOOTSTRAP_INPUTS } from "./runtime-admission-source-successor-v14.ts";
import { verifySourceDecision } from "./runtime-admission-source-successor-v21-provider.ts";
import {
  verifyNativeEvidence,
  NativeEvidenceRefused,
} from "./runtime-admission-source-successor-v18-evidence.ts";
import {
  binding,
  sourceSHA,
  headSHA,
  git,
  fixture,
  actualTree,
  protections,
  contexts,
  statusParameters,
  ordinaryFixture,
  ordinaryBound,
  nativeFixture,
  instantWait,
  pull,
  leaf,
  rawTree,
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
void test("actual PR540 D is the measured four-path source target, not a guessed F", () => {
  assert.equal(binding.pullRequest, 540);
  assert.equal(binding.pullId, 5634806035);
  assert.equal(binding.baseSHA, "1469c7495d8418939a3d098840418d0cad641721");
  assert.equal(binding.mechanismCommitSHA, "bef12033b5c03588f8b7bf085daa6f225526c263");
  assert.equal(binding.mechanismTreeSHA, "eaea2b9f5970ca9f3a67345a8fc95f9eb53b387e");
  assert.equal(
    git("rev-parse", binding.mechanismCommitSHA + "^")
      .toString()
      .trim(),
    binding.baseSHA,
  );
  assert.equal(actualTree(binding.mechanismCommitSHA).sha, binding.mechanismTreeSHA);
  assert.deepEqual(
    git("diff-tree", "--no-commit-id", "--name-only", "-r", binding.mechanismCommitSHA)
      .toString()
      .trim()
      .split("\n")
      .toSorted(),
    [...MECHANISM_PATHS].toSorted(),
  );
  const revisions: readonly (readonly [string, "before" | "after"])[] = [
    [binding.baseSHA, "before"],
    [binding.mechanismCommitSHA, "after"],
  ];
  for (const image of binding.changes) {
    for (const [revision, side] of revisions) {
      const bytes = git("show", revision + ":" + image.path);
      assert.equal(blobSHA(bytes), image[side].blob);
      assert.equal(bytes.length, image[side].size);
    }
  }
});
void test("two-commit D/F installer accepts only exact images and an inputless canonical caller", () => {
  const value = fixture(),
    base = actualTree(binding.baseSHA),
    mechanism = actualTree(binding.mechanismCommitSHA);
  assertInstallerPrefix(base, mechanism);
  assertCallerAddition(mechanism, value.head, sourceSHA);
  assertInstallerCommitChain(history(), binding.baseSHA, headSHA);
  assert.equal(assertInstaller(value, sourceSHA), headSHA);
  assertInstallerSourceImages(mechanism);
  assert.equal(assertNativeWorkflowImage(base), "before");
  assert.equal(assertFiniteOwnerImage(base), "before");
  assert.equal(assertNativeWorkflowImage(mechanism), "after");
  assert.equal(assertFiniteOwnerImage(mechanism), "after");
  const bytes = callerWorkflowBytes(sourceSHA);
  assertCallerWorkflow(bytes, sourceSHA);
  assert.equal(
    mapping(mapping(JSON.parse(bytes.toString()) as unknown).jobs).source !== undefined,
    true,
  );
  assert.throws(() => assertCallerWorkflow(Buffer.concat([bytes, Buffer.from(" ")]), sourceSHA));
  assert.throws(() => assertCallerWorkflow(bytes, "c".repeat(40)));
  assert.throws(() =>
    assertInstallerCommitChain([...history(), history()[1]], binding.baseSHA, headSHA),
  );
  const wrong = history();
  wrong[1]!.parents = [{ sha: binding.baseSHA }];
  assert.throws(() => assertInstallerCommitChain(wrong, binding.baseSHA, headSHA));
});
for (const field of ["number", "id", "commits", "changed_files", "draft"] as const) {
  void test("installer rejects changed actual PR authorizing field " + field, () => {
    const value = fixture(),
      changed = mapping(value.pull);
    changed[field] = field === "draft" ? true : 1;
    assert.throws(() => assertInstaller(value, sourceSHA));
  });
}
void test("installer rejects hidden leaves, renamed metadata and caller collateral", () => {
  const value = fixture();
  const files = value.files.map((raw) => ({ ...mapping(raw) }));
  files[0]!.previous_filename = "hidden";
  assert.throws(() => assertInstaller({ ...value, files }, sourceSHA));
  const entries = new Map(value.head.entries);
  entries.set("unlisted.txt", leaf("unlisted.txt", Buffer.from("hidden")));
  assert.throws(() => assertInstaller({ ...value, head: { ...value.head, entries } }, sourceSHA));
  assert.throws(() =>
    assertCallerAddition(
      actualTree(binding.mechanismCommitSHA),
      { ...value.head, entries },
      sourceSHA,
    ),
  );
});
void test("new source images require both exact production blobs, modes and lengths", () => {
  const before = actualTree(binding.baseSHA),
    after = actualTree(binding.mechanismCommitSHA);
  for (const [path, check] of [
    [".github/workflows/docs-admission-evidence.yml", assertNativeWorkflowImage],
    ["scripts/docs-b304-policy-transition.ts", assertFiniteOwnerImage],
  ] as const) {
    for (const mutation of ["sha", "size", "mode"] as const) {
      const entries = new Map(after.entries),
        original = entries.get(path);
      assert.ok(original);
      entries.set(path, {
        ...original,
        ...(mutation === "sha"
          ? { sha: "c".repeat(40) }
          : mutation === "size"
            ? { size: Number(original.size) + 1 }
            : { mode: "100755" }),
      });
      assert.throws(() => check({ ...after, entries }));
    }
  }
  assert.equal(assertNativeWorkflowImage(before), assertFiniteOwnerImage(before));
  assert.equal(assertNativeWorkflowImage(after), assertFiniteOwnerImage(after));
});
void test("source-generated profiles retain source20/native5 through joint6 bridge4 final5", () => {
  const value = protections();
  assertMainProtection(value.main, value.identity);
  const joint = planProtectionTransition(value.main, value.identity, "add");
  assert.equal(contexts(joint.main).length, 6);
  const bridge = planProtectionTransition(joint.main, joint.identity, "bridge");
  assert.equal(contexts(bridge.main).length, 4);
  assert.ok(!contexts(bridge.main).includes(PREDECESSOR_CONTEXT));
  const final = planProtectionTransition(bridge.main, bridge.identity, "finalize");
  assert.equal(contexts(final.main).length, 5);
  assert.ok(contexts(final.main).includes(SOURCE_CONTEXT));
  assert.ok(contexts(final.main).includes(EVIDENCE_CONTEXT));
  assert.deepEqual(final.identity, value.identity);
  const beforeRules = array(mapping(value.main).rules)
    .map(mapping)
    .filter((row) => row.type !== "required_status_checks");
  const afterRules = array(mapping(final.main).rules)
    .map(mapping)
    .filter((row) => row.type !== "required_status_checks");
  assert.deepEqual(afterRules, beforeRules);
  assert.deepEqual(final.main.bypass_actors, value.main.bypass_actors);
  const unsupported = structuredClone(final.main);
  mapping(statusParameters(unsupported)).strict_required_status_checks_policy = false;
  assert.throws(() => assertMainProtection(unsupported, final.identity));
});
void test("new dedicated source lock cannot substitute or weaken the frozen Source20 lock", () => {
  const lock = {
    id: 123,
    source: REPOSITORY,
    source_type: "Repository",
    target: "branch",
    enforcement: "active",
    conditions: { ref_name: { include: [SOURCE_REF], exclude: [] } },
    bypass_actors: [],
    current_user_can_bypass: "never",
    rules: [{ type: "deletion" }, { type: "non_fast_forward" }, { type: "update" }],
  };
  assert.equal(assertSourceLock([lock]), 123);
  assert.throws(() => assertSourceLock([lock, { ...lock, id: 124 }]));
  assert.throws(() =>
    assertSourceLock([
      {
        ...lock,
        bypass_actors: [{ actor_id: 13103045, actor_type: "User", bypass_mode: "always" }],
      },
    ]),
  );
  const old = {
    ...lock,
    id: 28680033,
    conditions: {
      ref_name: {
        include: ["refs/heads/governance/runtime-admission-source-successor-v20"],
        exclude: [],
      },
    },
  };
  assert.equal(assertPreservedSource20Protection([old]), 28680033);
  assert.throws(() => assertPreservedSource20Protection([{ ...old, id: 1 }]));
});
void test("frozen Source20 source bytes remain physically unchanged", () => {
  const retained = actualTree(FROZEN_V20_SHA);
  assertPreservedSourceInputs(retained);
  const path = "scripts/runtime-admission-source-successor-v20-provider.ts",
    entry = retained.entries.get(path);
  assert.ok(entry);
  const entries = new Map(retained.entries);
  entries.set(path, { ...entry, sha: "c".repeat(40) });
  assert.throws(() => assertPreservedSourceInputs({ ...retained, entries }));
});
void test("bootstrap accepts only real unchanged D-base dependency controls and no tracked hooks", () => {
  assertPackageManagerVersion("11.28.10");
  assert.throws(() => assertPackageManagerVersion("11.20.0"));
  assert.throws(() => assertPackageManagerVersion("11.18.0"));
  const source = actualTree(binding.mechanismCommitSHA),
    inputs = new Map(
      BOOTSTRAP_INPUTS.map((path) => [path, git("show", binding.baseSHA + ":" + path)]),
    );
  assertBootstrapInputs(source, inputs);
  const entries = new Map(source.entries);
  entries.set("nested/.pnpmfile.cjs", leaf("nested/.pnpmfile.cjs", Buffer.from("hook")));
  assert.throws(() => assertBootstrapInputs({ ...source, entries }, inputs));
  const first = BOOTSTRAP_INPUTS[0]!,
    entry = source.entries.get(first);
  assert.ok(entry);
  const changed = new Map(source.entries);
  changed.set(first, { ...entry, sha: "c".repeat(40) });
  assert.throws(() => assertBootstrapInputs({ ...source, entries: changed }, inputs));
});
void test("metadata observations do not change Source21 authorizing identity but real counts do", () => {
  assert.equal(
    authorizingPullSnapshot(pull()),
    authorizingPullSnapshot({ ...pull(), updated_at: "2026-12-04T00:00:00Z" }),
  );
  assert.notEqual(
    authorizingPullSnapshot(pull()),
    authorizingPullSnapshot({ ...pull(), commits: 3 }),
  );
});
void test("ordinary Source21 retains unchanged runtime AND original native owners", async () => {
  const good = ordinaryFixture(),
    before = structuredClone(good.evidence),
    native = nativeFixture();
  assert.equal(
    typeof (await checkOrdinarySource(good.evidence, good.baseManifest, good.baseLock, sourceSHA)),
    "string",
  );
  assert.deepEqual(good.evidence, before);
  const decision = await verifySourceDecision(native.api, ordinaryBound(good), instantWait);
  assert.equal(typeof decision.digest, "string");
  await decision.recheck();
  const runtime = ordinaryFixture(
    "scripts/compiler-floor.ts",
    Buffer.concat([
      git("show", binding.mechanismCommitSHA + ":scripts/compiler-floor.ts"),
      Buffer.from("\n// unit runtime negative\n"),
    ]),
  );
  await assert.rejects(
    verifySourceDecision(native.api, ordinaryBound(runtime), instantWait),
    (error: unknown) =>
      error instanceof AggregateError &&
      error.message.endsWith("runtime-v20") &&
      error.errors.length === 1,
  );
  const finite = ordinaryFixture(
    "scripts/docs-b304-policy-transition.ts",
    Buffer.concat([
      git("show", binding.mechanismCommitSHA + ":scripts/docs-b304-policy-transition.ts"),
      Buffer.from("\n// unit native-only negative\n"),
    ]),
  );
  assert.equal(
    typeof (await checkOrdinarySource(
      finite.evidence,
      finite.baseManifest,
      finite.baseLock,
      sourceSHA,
    )),
    "string",
  );
  native.run.conclusion = "failure";
  native.job.conclusion = "failure";
  mapping(array(native.job.steps)[0]).conclusion = "failure";
  await assert.rejects(
    verifySourceDecision(native.api, ordinaryBound(finite), instantWait),
    (error: unknown) =>
      error instanceof AggregateError &&
      error.message.endsWith("native-evidence") &&
      error.errors.length === 1,
  );
  await assert.rejects(
    verifySourceDecision(native.api, ordinaryBound(good), instantWait),
    (error: unknown) =>
      error instanceof AggregateError &&
      error.errors.some(
        (cause: unknown) =>
          cause instanceof NativeEvidenceRefused && cause.kind === "semantic-refusal",
      ),
  );
});
void test("a later failed original native run cannot be hidden by an earlier success", async () => {
  const native = nativeFixture(),
    failedRun = { ...native.run, id: 1001, conclusion: "failure" },
    failedJob = {
      ...native.job,
      id: 2001,
      run_id: 1001,
      conclusion: "failure",
      steps: [
        {
          number: 1,
          name: "Run actions/github-script@ed597411d8f924073f98dfc5c65a23a2325f34cd",
          status: "completed",
          conclusion: "failure",
        },
      ],
    };
  const api = {
    get: async (path: string): Promise<unknown> => {
      if (path.includes("/actions/runs?")) {
        return structuredClone({ total_count: 2, workflow_runs: [native.run, failedRun] });
      }
      if (path.includes("/1001/attempts/1/jobs?")) {
        return structuredClone({ total_count: 1, jobs: [failedJob] });
      }
      if (path.includes("/1001")) {
        return structuredClone(failedRun);
      }
      return native.api.get(path);
    },
  };
  await assert.rejects(
    verifyNativeEvidence(api, native.target, instantWait),
    /run 1001 attempt 1/u,
  );
});
void test("native original attempts and independent timestamps remain binding observations", async () => {
  const native = nativeFixture(),
    proof = await verifyNativeEvidence(native.api, native.target, instantWait);
  await proof.recheck();
  native.moveAttempt();
  await assert.rejects(proof.recheck);
  native.run.run_attempt = 2;
  await assert.rejects(
    verifyNativeEvidence(native.api, native.target, instantWait),
    /original evidence/u,
  );
});
void test("complete Source21 test partition retains every test exactly once with actual frozen20 controls", async () => {
  const root = new URL("../", import.meta.url),
    files = await discoverGovernanceTests(root.pathname);
  const { after } = partitionSource21Tests(files);
  assert.deepEqual(after.frozenV20, [FROZEN_V20_TEST]);
  assert.equal(REPLAY_COORDINATES.frozenV19Revision, FROZEN_V19_SHA);
  assert.equal(REPLAY_COORDINATES.frozenV20Revision, FROZEN_V20_SHA);
  assert.notEqual(REPLAY_COORDINATES.frozenV19Revision, REPLAY_COORDINATES.frozenV20Revision);
  for (const [revision, tree] of [
    [REPLAY_COORDINATES.frozenV19Revision, REPLAY_COORDINATES.frozenV19Tree],
    [REPLAY_COORDINATES.frozenV20Revision, REPLAY_COORDINATES.frozenV20Tree],
  ]) {
    assert.equal(
      git("rev-parse", revision + "^{tree}")
        .toString()
        .trim(),
      tree,
    );
  }
  assert.ok(after.current.includes("scripts/runtime-admission-source-successor-v21.test.ts"));
  assert.ok(
    after.current.includes("scripts/runtime-admission-source-successor-v21-provider.test.ts"),
  );
  assert.throws(() => partitionSource21Tests(files.filter((path) => path !== FROZEN_V20_TEST)));
  for (const path of BOOTSTRAP_INPUTS) {
    const bytes = git("show", FROZEN_V20_SHA + ":" + path);
    assertFrozenV20DependencyControl(path, bytes, bytes);
    assert.throws(() =>
      assertFrozenV20DependencyControl(path, Buffer.concat([bytes, Buffer.from("drift")]), bytes),
    );
  }
  assertFullCheckRecipe(
    JSON.parse(await readFile(new URL("package.json", root), "utf8")) as unknown,
  );
});
void test("source workflow retains pinned preflight/bootstrap order and complete two-lane preparation", async () => {
  const workflow = mapping(
    parseYaml(await readFile(new URL("../" + SOURCE_WORKFLOW, import.meta.url), "utf8")) as unknown,
  );
  for (const job of Object.values(mapping(workflow.jobs)).map(mapping)) {
    const steps = array(job.steps).map(mapping),
      preflight = steps.findIndex(
        (step) =>
          step.run === "node scripts/runtime-admission-source-successor-v21-provider.ts preflight",
      ),
      setup = steps.findIndex((step) => String(step.uses).startsWith("pnpm/action-setup@")),
      bootstrap = steps.findIndex(
        (step) =>
          step.run === "node scripts/runtime-admission-source-successor-v21-provider.ts bootstrap",
      ),
      install = steps.findIndex((step) => String(step.run).startsWith("pnpm install"));
    assert.ok(preflight >= 0 && setup > preflight && bootstrap > setup && install > bootstrap);
    assert.equal(mapping(steps[setup]!.with).version, "11.28.10");
    const node = steps.find((step) => String(step.uses).startsWith("actions/setup-node@"));
    assert.ok(node);
    assert.equal(mapping(node.with)["node-version"], "26.11.1");
  }
  const prep = mapping(
    parseYaml(
      await readFile(
        new URL(
          "../.github/workflows/runtime-admission-source-successor-v21-full-preparation.yml",
          import.meta.url,
        ),
        "utf8",
      ),
    ) as unknown,
  );
  const job = mapping(mapping(prep.jobs).native);
  assert.deepEqual(mapping(mapping(job.strategy).matrix)["node-version"], ["26.11.1", "24.21.0"]);
  assert.ok(
    array(job.steps)
      .map(mapping)
      .some((step) => step.run === "node scripts/runtime-admission-source-successor-v21-tests.ts"),
  );
});
void test("ordinary evidence cannot add or change any Source21 authority path", async () => {
  for (const path of [...SOURCE_INPUTS, CALLER_WORKFLOW]) {
    const base = rawTree([leaf(path, Buffer.from("before"))]),
      head = rawTree([leaf(path, Buffer.from("after"))]);
    await assert.rejects(
      checkOrdinarySource(
        { baseTree: base, headTree: head },
        Buffer.from("{}"),
        Buffer.from(""),
        sourceSHA,
      ),
      /changes V21 authority/u,
    );
  }
});
