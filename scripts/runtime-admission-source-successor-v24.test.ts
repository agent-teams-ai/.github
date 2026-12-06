import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import type { GitEntry } from "./runtime-admission-source-successor-v4.ts";
import {
  assertMainProtection,
  planProtectionTransition,
  assertSourceLock,
  assertPreservedSource23Protection,
  assertPreservedSourceInputs,
  checkOrdinarySource,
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
  CANARY_WORKFLOW,
  CANARY_REFS,
  ORDINARY_AUTHORITY_PATHS,
  REPOSITORY,
  MECHANISM_PATHS,
  FROZEN_V23_SHA,
} from "./runtime-admission-source-successor-v24.ts";
import {
  assertInstaller,
  requireInstallationBinding,
  assertInstallerPrefix,
  assertInstallerCommitChain,
  assertCallerAddition,
  callerWorkflowBytes,
  assertCallerWorkflow,
  assertNativeWorkflowImage,
  assertFiniteOwnerImage,
  assertInstallerSourceImages,
  assertPreinstallControl,
  preinstallControlBytes,
} from "./runtime-admission-source-successor-v24-installation.ts";
import {
  assertBootstrapInputs,
  assertSourceAncestry,
} from "./runtime-admission-source-successor-v24-bootstrap.ts";
import {
  PREINSTALL_CONTROLS,
  SOURCE_COVERAGE_IMAGES,
  type InstallationImage,
} from "./runtime-admission-source-successor-v24-target.ts";
import { BOOTSTRAP_INPUTS } from "./runtime-admission-source-successor-v14.ts";
import { verifySourceDecision } from "./runtime-admission-source-successor-v24-provider.ts";
import { checkOrdinarySource as checkFrozenSource23 } from "./runtime-admission-source-successor-v23.ts";
import {
  partitionSource24Tests,
  assertFrozenV23DependencyControl,
  createFrozenV23TestCheckout,
  FROZEN_V23_TESTS,
  FROZEN_V23_TREE,
} from "./runtime-admission-source-successor-v24-tests.ts";
import { discoverGovernanceTests } from "./run-governance-tests.ts";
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
  leaf,
  rawTree,
  verified,
  history,
} from "./runtime-admission-source-successor-v24-test-fixtures.ts";

void test("finite installation binding rejects an absent target instead of selecting a fallback", () => {
  assert.throws(() => requireInstallationBinding(null), /binding is required/u);
});

void test("Source24 binds the exact three product images and complete reviewed one-commit prefix", () => {
  assert.ok(binding.pullRequest > 0 && binding.pullId > 0);
  assert.equal(binding.baseSHA, "d0a65c6c702e1783dd5ab606371b6ce3797f850b");
  assert.equal(actualTree(binding.mechanismCommitSHA).sha, binding.mechanismTreeSHA);
  assert.equal(binding.prefix.length, 1);
  assert.equal(binding.changes.length, 3);
  assert.deepEqual(
    git("diff", "--name-only", binding.baseSHA, binding.mechanismCommitSHA)
      .toString()
      .trim()
      .split("\n")
      .toSorted(),
    [...MECHANISM_PATHS].toSorted(),
  );
  assertInstallerPrefix(actualTree(binding.baseSHA), actualTree(binding.mechanismCommitSHA));
  for (const entry of binding.prefix) {
    assert.deepEqual(
      git("rev-list", "--parents", "-n", "1", entry.sha).toString().trim().split(/\s+/u),
      [entry.sha, ...entry.parents],
    );
  }
  for (const image of binding.changes) {
    const revisions: readonly (readonly [string, InstallationImage | null])[] = [
      [binding.baseSHA, image.before],
      [binding.mechanismCommitSHA, image.after],
    ];
    for (const [revision, expected] of revisions) {
      if (expected === null) {
        assert.equal(actualTree(revision).entries.has(image.path), false);
      } else {
        const bytes = git("show", revision + ":" + image.path);
        assert.equal(blobSHA(bytes), expected.blob);
        assert.equal(bytes.length, expected.size);
      }
    }
  }
});

void test("installer retains all reviewed history and permits only one canonical caller child", () => {
  const value = fixture(),
    mechanism = actualTree(binding.mechanismCommitSHA);
  assertInstallerCommitChain(history(), binding.baseSHA, headSHA);
  assertCallerAddition(mechanism, value.head, sourceSHA);
  assert.equal(assertInstaller(value, sourceSHA), headSHA);
  const bytes = callerWorkflowBytes(sourceSHA);
  assertCallerWorkflow(bytes, sourceSHA);
  assert.throws(() => assertCallerWorkflow(Buffer.concat([bytes, Buffer.from(" ")]), sourceSHA));
  assert.throws(() => assertCallerWorkflow(bytes, "c".repeat(40)));
  for (const bad of [
    history().slice(1),
    [...history(), history().at(-1)!],
    history().toReversed(),
  ]) {
    assert.throws(() => assertInstallerCommitChain(bad, binding.baseSHA, headSHA));
  }
  const parent = history();
  parent.at(-1)!.parents = [{ sha: binding.baseSHA }];
  assert.throws(() => assertInstallerCommitChain(parent, binding.baseSHA, headSHA));
  const prefix = history();
  prefix[0]!.parents = [{ sha: headSHA }];
  assert.throws(() => assertInstallerCommitChain(prefix, binding.baseSHA, headSHA));
  assert.throws(() => assertInstallerPrefix(actualTree(FROZEN_V23_SHA), mechanism));
});

for (const field of ["number", "id", "commits", "changed_files", "draft"] as const) {
  void test("finite installer rejects changed authorizing field " + field, () => {
    const value = fixture();
    mapping(value.pull)[field] = field === "draft" ? true : 1;
    assert.throws(() => assertInstaller(value, sourceSHA));
  });
}
void test("installer rejects missing product images, hidden Git leaves, renames and caller collateral", () => {
  const value = fixture(),
    entries = new Map(value.head.entries);
  entries.set("unlisted.txt", leaf("unlisted.txt", Buffer.from("unlisted")));
  const hidden = { ...value.head, entries };
  assert.throws(() => assertInstaller({ ...value, head: hidden }, sourceSHA));
  assert.throws(() =>
    assertCallerAddition(actualTree(binding.mechanismCommitSHA), hidden, sourceSHA),
  );
  for (const image of binding.changes) {
    const removed = new Map(value.head.entries);
    removed.delete(image.path);
    assert.throws(() =>
      assertInstaller({ ...value, head: { ...value.head, entries: removed } }, sourceSHA),
    );
  }
  const files = value.files.map((row) => ({ ...mapping(row) }));
  files[0]!.previous_filename = "renamed";
  assert.throws(() => assertInstaller({ ...value, files }, sourceSHA));
  const before = new Map(value.base.entries);
  before.set(CALLER_WORKFLOW, value.head.entries.get(CALLER_WORKFLOW)!);
  assert.throws(() =>
    assertInstaller({ ...value, base: { ...value.base, entries: before } }, sourceSHA),
  );
});

void test("finite admission permission rejects a different owner and every changed product image", () => {
  const value = fixture();
  for (const user of [
    { login: "another-owner", id: 13103045, type: "User" },
    { login: "777genius", id: 1, type: "User" },
    { login: "777genius", id: 13103045, type: "Bot" },
  ]) {
    assert.throws(() =>
      assertInstaller({ ...value, pull: { ...mapping(value.pull), user } }, sourceSHA),
    );
  }
  for (const image of binding.changes) {
    for (const mutation of [{ sha: "c".repeat(40) }, { mode: "100755" }, { size: 1 }]) {
      const entries = new Map(value.head.entries);
      entries.set(image.path, { ...entries.get(image.path)!, ...mutation });
      assert.throws(() =>
        assertInstaller({ ...value, head: { ...value.head, entries } }, sourceSHA),
      );
    }
  }
});

void test("source-only coverage is explicit and cannot expand the three product installer paths", async () => {
  assert.equal(SOURCE_COVERAGE_IMAGES.length, 6);
  const mechanism = actualTree(binding.mechanismCommitSHA),
    entries = new Map(mechanism.entries);
  for (const image of SOURCE_COVERAGE_IMAGES) {
    const bytes = await readFile(new URL("../" + image.path, import.meta.url));
    assert.equal(blobSHA(bytes), image.blob);
    assert.equal(bytes.length, image.size);
    entries.set(image.path, leaf(image.path, bytes));
  }
  assertInstallerSourceImages({ ...mechanism, entries });
  assert.throws(() => assertInstallerSourceImages(mechanism));
  const image = SOURCE_COVERAGE_IMAGES[0]!;
  entries.set(image.path, leaf(image.path, Buffer.from("drift")));
  assert.throws(() => assertInstallerSourceImages({ ...mechanism, entries }));
  assert.equal(binding.changes.length, 3);
});

void test("frozen23 bytes and unchanged native owner images remain exact", () => {
  const retained = actualTree(FROZEN_V23_SHA);
  assertPreservedSourceInputs(retained);
  const retainedPath = "scripts/runtime-admission-source-successor-v23-provider.ts";
  const entries = new Map(retained.entries);
  entries.set(retainedPath, { ...entries.get(retainedPath)!, sha: "c".repeat(40) });
  assert.throws(() => assertPreservedSourceInputs({ ...retained, entries }));
  for (const revision of [binding.baseSHA, binding.mechanismCommitSHA, FROZEN_V23_SHA]) {
    const tree = actualTree(revision);
    assert.equal(assertNativeWorkflowImage(tree), "after");
    assert.equal(assertFiniteOwnerImage(tree), "after");
  }
  for (const [path, check] of [
    [".github/workflows/docs-admission-evidence.yml", assertNativeWorkflowImage],
    ["scripts/docs-b304-policy-transition.ts", assertFiniteOwnerImage],
  ] as const) {
    for (const mutation of [{ sha: "c".repeat(40) }, { mode: "100755" }, { size: 1 }]) {
      const tree = actualTree(binding.baseSHA),
        changed = new Map(tree.entries);
      changed.set(path, { ...changed.get(path)!, ...mutation });
      assert.throws(() => check({ ...tree, entries: changed }));
    }
  }
});

void test("source ancestry retains exactly frozen23 and finalD, while bootstrap inputs remain unchanged", () => {
  assertSourceAncestry([sourceSHA, FROZEN_V23_SHA, binding.mechanismCommitSHA], sourceSHA);
  for (const parents of [
    [sourceSHA, FROZEN_V23_SHA],
    [sourceSHA, binding.mechanismCommitSHA, FROZEN_V23_SHA],
    [sourceSHA, FROZEN_V23_SHA, binding.baseSHA],
    [sourceSHA, FROZEN_V23_SHA, binding.mechanismCommitSHA, headSHA],
  ]) {
    assert.throws(() => assertSourceAncestry(parents, sourceSHA));
  }
  const source = actualTree(binding.mechanismCommitSHA);
  const inputs = new Map(
    BOOTSTRAP_INPUTS.map((path) => [path, git("show", binding.baseSHA + ":" + path)]),
  );
  assertBootstrapInputs(source, inputs);
  const entries = new Map(source.entries);
  entries.set("nested/.pnpmfile.cjs", leaf("nested/.pnpmfile.cjs", Buffer.from("hook")));
  assert.throws(() => assertBootstrapInputs({ ...source, entries }, inputs));
  const first = BOOTSTRAP_INPUTS[0]!;
  entries.delete("nested/.pnpmfile.cjs");
  entries.set(first, { ...entries.get(first)!, sha: "c".repeat(40) });
  assert.throws(() => assertBootstrapInputs({ ...source, entries }, inputs));
});

void test("protection transition keeps native evidence and existing owners required throughout", () => {
  const value = protections(),
    joint = planProtectionTransition(value.main, value.identity, "add");
  assert.equal(contexts(joint.main).length, 6);
  const final = planProtectionTransition(joint.main, joint.identity, "finalize");
  assert.equal(contexts(final.main).length, 5);
  for (const profile of [value, joint, final]) {
    assertMainProtection(profile.main, profile.identity);
    assert.ok(contexts(profile.main).includes(EVIDENCE_CONTEXT));
    const missing = structuredClone(profile.main),
      parameters = statusParameters(missing);
    parameters.required_status_checks = array(parameters.required_status_checks)
      .map(mapping)
      .filter((row) => row.context !== EVIDENCE_CONTEXT);
    assert.throws(() => assertMainProtection(missing, profile.identity));
  }
  assert.ok(!contexts(final.main).includes(PREDECESSOR_CONTEXT));
  assert.ok(contexts(final.main).includes(SOURCE_CONTEXT));
  assert.deepEqual(final.identity, value.identity);
  assert.deepEqual(
    array(final.main.rules).filter((row) => mapping(row).type !== "required_status_checks"),
    array(value.main.rules).filter((row) => mapping(row).type !== "required_status_checks"),
  );
  assert.throws(() =>
    Reflect.apply(planProtectionTransition, undefined, [joint.main, joint.identity, "bridge"]),
  );
});

void test("new source lock cannot substitute or weaken the installed frozen23 lock", () => {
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
    id: 28827352,
    conditions: {
      ref_name: {
        include: ["refs/heads/governance/runtime-admission-source-successor-v23"],
        exclude: [],
      },
    },
  };
  assert.equal(assertPreservedSource23Protection([old]), 28827352);
  assert.throws(() => assertPreservedSource23Protection([{ ...old, id: 1 }]));
});

const runOrdinary = (data: ReturnType<typeof ordinaryFixture>) =>
  checkOrdinarySource(data.evidence, data.baseManifest, data.baseLock, sourceSHA);
void test("ordinary validation requires all4 imported authority blobs and preserves original frozen23 evidence", async () => {
  const good = ordinaryFixture(),
    before = structuredClone(good.evidence);
  assert.equal(typeof (await runOrdinary(good)), "string");
  assert.deepEqual(good.evidence, before);
  for (const path of ORDINARY_AUTHORITY_PATHS) {
    for (const mutation of ["delete", "rename", "mode", "bytes", "both-absent"]) {
      const value = ordinaryFixture(),
        base = new Map(value.base.tree.map((entry) => [entry.path, entry])),
        head = new Map(value.head.tree.map((entry) => [entry.path, entry]));
      const original = head.get(path)!;
      assert.ok(original);
      if (mutation === "delete" || mutation === "rename" || mutation === "both-absent") {
        head.delete(path);
      }
      if (mutation === "rename") {
        head.set(path + ".renamed", { ...original, path: path + ".renamed" });
      }
      if (mutation === "mode") {
        head.set(path, { ...original, mode: "100755" });
      }
      if (mutation === "bytes") {
        head.set(path, leaf(path, Buffer.from("changed")));
      }
      if (mutation === "both-absent") {
        base.delete(path);
      }
      value.evidence.baseTree = rawTree([...base.values()]);
      value.evidence.headTree = rawTree([...head.values()]);
      await assert.rejects(runOrdinary(value), /authority/u);
    }
  }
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
      /changes V24 authority/u,
    );
  }
});

void test("the actual admission policy postimage remains forbidden to an ordinary PR", async () => {
  const path = "scripts/check-repository-admission.ts";
  const candidate = ordinaryFixture(
    path,
    git("show", binding.mechanismCommitSHA + ":" + path),
    false,
    binding.baseSHA,
  );
  const original = structuredClone(candidate.evidence);
  await assert.rejects(runOrdinary(candidate), /Protected v2 input changed or missing/u);
  await assert.rejects(
    checkFrozenSource23(candidate.evidence, candidate.baseManifest, candidate.baseLock, sourceSHA),
    /Protected v2 input changed or missing/u,
  );
  assert.deepEqual(candidate.evidence, original);
});

void test("retained V23 test census rejects missing and repeated predecessor suites", async () => {
  const files = await discoverGovernanceTests(new URL("../", import.meta.url).pathname);
  for (const path of FROZEN_V23_TESTS) {
    assert.throws(() => partitionSource24Tests(files.filter((entry) => entry !== path)));
    assert.throws(() => partitionSource24Tests([...files, path]));
  }
  for (const path of BOOTSTRAP_INPUTS) {
    const bytes = git("show", FROZEN_V23_SHA + ":" + path);
    assertFrozenV23DependencyControl(path, bytes, bytes);
    assert.throws(() =>
      assertFrozenV23DependencyControl(path, Buffer.concat([bytes, Buffer.from("\n")]), bytes),
    );
  }
});

void test("retained V23 replay physically selects the original tree and both unchanged suites", async () => {
  const root = new URL("../", import.meta.url).pathname;
  const retained = await createFrozenV23TestCheckout(
    root,
    AbortSignal.timeout(60_000),
    Date.now() + 60_000,
  );
  try {
    assert.equal(git("-C", retained.cwd, "rev-parse", "HEAD").toString().trim(), FROZEN_V23_SHA);
    assert.equal(
      git("-C", retained.cwd, "rev-parse", "HEAD^{tree}").toString().trim(),
      FROZEN_V23_TREE,
    );
    for (const path of FROZEN_V23_TESTS) {
      const bytes = await readFile(retained.cwd + "/" + path);
      assert.ok(bytes.equals(git("show", FROZEN_V23_SHA + ":" + path)));
    }
  } finally {
    await retained.cleanup();
  }
});

function preinstall(index: number) {
  const control = PREINSTALL_CONTROLS[index]!;
  const data = ordinaryFixture(
    control.path,
    preinstallControlBytes(control.ref, git("show", binding.baseSHA + ":" + control.path)),
    true,
    binding.baseSHA,
  );
  const bound = ordinaryBound(data);
  const pull = {
    ...mapping(bound.installer.pull),
    head: {
      ...mapping(mapping(bound.installer.pull).head),
      ref: control.ref.slice("refs/heads/".length),
    },
  };
  return {
    ...bound,
    execution: {
      ...bound.execution,
      mode: "canary" as const,
      event: "push" as const,
      callerWorkflowSHA: headSHA,
      callerWorkflowRef: REPOSITORY + "/" + CANARY_WORKFLOW + "@" + control.ref,
    },
    installer: { ...bound.installer, pull, callerBytes: callerWorkflowBytes(sourceSHA, true) },
  };
}
const nativeFor = (bound: ReturnType<typeof preinstall>) =>
  nativeFixture({
    pullRequest: binding.pullRequest,
    pullId: binding.pullId,
    baseSHA: binding.baseSHA,
    headSHA,
    headRef: String(mapping(mapping(bound.installer.pull).head).ref),
  });

void test("authenticated complete preinstall controls exercise positive, runtime refusal and independent native refusal", async () => {
  const positive = preinstall(0),
    original = structuredClone(positive.evidence);
  assertPreinstallControl(positive.execution, positive.installer);
  const proof = await verifySourceDecision(nativeFor(positive).api, positive, instantWait);
  await proof.recheck();
  assert.deepEqual(positive.evidence, original);
  assert.equal(
    typeof (await checkOrdinarySource(
      positive.evidence,
      positive.baseManifest,
      positive.baseLock,
      sourceSHA,
    )),
    "string",
  );
  const runtime = preinstall(1);
  assertPreinstallControl(runtime.execution, runtime.installer);
  await assert.rejects(
    verifySourceDecision(nativeFor(runtime).api, runtime, instantWait),
    (error: unknown) =>
      error instanceof AggregateError &&
      error.message.endsWith("runtime-v23") &&
      error.errors.length === 1,
  );
  const admission = preinstall(2),
    native = nativeFor(admission);
  assertPreinstallControl(admission.execution, admission.installer);
  assert.equal(
    typeof (await checkFrozenSource23(
      admission.evidence,
      admission.baseManifest,
      admission.baseLock,
      sourceSHA,
    )),
    "string",
  );
  native.run.conclusion = "failure";
  native.job.conclusion = "failure";
  mapping(array(native.job.steps)[0]).conclusion = "failure";
  await assert.rejects(
    verifySourceDecision(native.api, admission, instantWait),
    (error: unknown) =>
      error instanceof AggregateError &&
      error.message.endsWith("native-evidence") &&
      error.errors.length === 1,
  );
});

void test("preinstall control cannot be selected by an ordinary PR, forged source event, stale tree or inserted authority", () => {
  const good = preinstall(0);
  for (const change of [
    { mode: "reusable" as const },
    { event: "pull_request_target" as const },
    { sourceRef: "refs/heads/untrusted" },
    { sourceSHA: headSHA },
    { targetBaseSHA: headSHA },
    { callerWorkflowSHA: sourceSHA },
    { callerWorkflowRef: REPOSITORY + "/" + CANARY_WORKFLOW + "@" + CANARY_REFS[1] },
  ]) {
    assert.throws(() => assertPreinstallControl({ ...good.execution, ...change }, good.installer));
  }
  assert.throws(() =>
    assertPreinstallControl(good.execution, {
      ...good.installer,
      base: { ...good.installer.base, sha: headSHA },
    }),
  );
  assert.throws(() =>
    assertPreinstallControl(good.execution, {
      ...good.installer,
      head: { ...good.installer.head, revision: sourceSHA },
    }),
  );
  for (const path of [...ORDINARY_AUTHORITY_PATHS, "unlisted.txt"]) {
    const entries = new Map<string, GitEntry>(good.installer.head.entries);
    entries.set(path, leaf(path, Buffer.from("inserted")));
    const head = verified(rawTree([...entries.values()]), headSHA);
    assert.throws(() => assertPreinstallControl(good.execution, { ...good.installer, head }));
  }
  const renamed = good.installer.files.map((row) => ({ ...mapping(row) }));
  renamed[0]!.previous_filename = "renamed";
  assert.throws(() =>
    assertPreinstallControl(good.execution, { ...good.installer, files: renamed }),
  );
  assert.throws(() => preinstallControlBytes(CANARY_REFS[0]!, Buffer.from("wrong base")));
  assert.throws(() => preinstallControlBytes("refs/heads/unrelated", Buffer.from("")));
});

void test("source workflow keeps immutable bootstrap order and reuses the complete existing native runner", async () => {
  const workflow = mapping(
    parseYaml(await readFile(new URL("../" + SOURCE_WORKFLOW, import.meta.url), "utf8")) as unknown,
  );
  for (const job of Object.values(mapping(workflow.jobs)).map(mapping)) {
    const steps = array(job.steps).map(mapping);
    const preflight = steps.findIndex(
      (step) =>
        step.run === "node scripts/runtime-admission-source-successor-v24-provider.ts preflight",
    );
    const setup = steps.findIndex((step) => String(step.uses).startsWith("pnpm/action-setup@"));
    const bootstrap = steps.findIndex(
      (step) =>
        step.run === "node scripts/runtime-admission-source-successor-v24-provider.ts bootstrap",
    );
    const install = steps.findIndex((step) => String(step.run).startsWith("pnpm install"));
    assert.ok(preflight >= 0 && setup > preflight && bootstrap > setup && install > bootstrap);
    assert.equal(mapping(steps[setup]!.with).version, "11.28.10");
  }
  const prep = mapping(
    parseYaml(
      await readFile(
        new URL(
          "../.github/workflows/runtime-admission-source-successor-v24-full-preparation.yml",
          import.meta.url,
        ),
        "utf8",
      ),
    ) as unknown,
  );
  const job = mapping(mapping(prep.jobs).native);
  assert.deepEqual(mapping(mapping(job.strategy).matrix)["node-version"], ["26.11.1", "24.21.0"]);
  const full = array(job.steps)
    .map(mapping)
    .filter((step) => step.run === "node scripts/runtime-admission-source-successor-v24-tests.ts");
  assert.equal(full.length, 1);
  assert.equal(full[0]!.if, undefined);
  assert.equal(full[0]!["continue-on-error"], undefined);
  const files = await discoverGovernanceTests(new URL("../", import.meta.url).pathname);
  const { after } = partitionSource24Tests(files);
  for (const path of [
    "scripts/runtime-admission-source-successor-v24.test.ts",
    "scripts/runtime-admission-source-successor-v24-provider.test.ts",
    "scripts/runtime-admission-source-successor-v21.test.ts",
    "scripts/runtime-admission-source-successor-v21-provider.test.ts",
  ]) {
    assert.ok(after.current.includes(path));
  }
  assert.deepEqual(after.frozenV23, [
    "scripts/runtime-admission-source-successor-v23.test.ts",
    "scripts/runtime-admission-source-successor-v23-provider.test.ts",
  ]);
});
