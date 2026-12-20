import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parseCompleteTree } from "./runtime-admission-source-successor-v4.ts";
import { BOOTSTRAP_INPUTS } from "./runtime-admission-source-successor-v14.ts";
import {
  ordinaryFixture,
  actualTree,
  rawTree,
  leaf,
  verified,
} from "./runtime-admission-source-successor-v24-test-fixtures.ts";
import { RENOVATE_DEPENDENCY_PATHS } from "./runtime-admission-renovate-dependencies.ts";
import type { CompleteTree, GitEntry } from "./runtime-admission-source-successor-v4.ts";
import {
  assertBootstrapInputs,
  assertSourceAncestry,
} from "./runtime-admission-source-successor-v25-bootstrap.ts";
import {
  assertPreservedSourceInputs,
  checkOrdinarySource,
  FROZEN_PREDECESSOR_IMAGES,
  treeData,
  inputData,
} from "./runtime-admission-source-successor-v25.ts";
import {
  assertInstallerSourceImages,
  assertInstaller,
  assertInstallerPrefix,
  assertCallerAddition,
  assertInstallerCommitChain,
  assertRegistrationWorkflowClosure,
} from "./runtime-admission-source-successor-v25-installation.ts";
import {
  assertReviewedLockProduct,
  assertReviewedLockInstaller,
  assertAdmissionMigration,
  callerWorkflowBytes,
  CALLER_PATH,
  LOCK_PATH,
  WORKSPACE_PATH,
  FROZEN_V26_SHA,
  BOOTSTRAP_SOURCE_SHA,
  MIGRATION_TARGET,
  TARGET,
  INSTALLER_PREFIX,
  type ReviewedLockProduct,
  type ReviewedLockInstaller,
} from "./runtime-admission-source-successor-v25-target.ts";

const git = (...args: string[]) => execFileSync("git", args, { maxBuffer: 16 * 1024 * 1024 });
function tree(revision: string) {
  const sha = git("rev-parse", revision + "^{tree}")
    .toString()
    .trim();
  const entries = git("ls-tree", "-r", "-t", "-l", "-z", revision)
    .toString()
    .split("\0")
    .filter(Boolean)
    .map((line) => {
      const separator = line.indexOf("\t");
      const [mode, type, hash, size] = line.slice(0, separator).trim().split(/\s+/u);
      return {
        path: line.slice(separator + 1),
        mode,
        type,
        sha: hash,
        ...(size === "-" ? {} : { size: Number(size) }),
      };
    });
  return { sha, truncated: false, tree: entries };
}
const prefix = git("rev-list", "--reverse", "--parents", TARGET.baseSHA + ".." + TARGET.productSHA)
  .toString()
  .trim()
  .split("\n")
  .map((line) => {
    const [sha, ...parents] = line.split(" ");
    assert.ok(sha);
    return { sha, parents };
  });
const observedBase = tree(TARGET.baseSHA);
const observedProduct = tree(TARGET.productSHA);
const actual: ReviewedLockProduct = {
  baseRevision: TARGET.baseSHA,
  productRevision: TARGET.productSHA,
  baseTree: observedBase,
  productTree: observedProduct,
  prefix,
  beforeBytes: git("show", TARGET.baseSHA + ":" + LOCK_PATH),
  afterBytes: git("show", TARGET.productSHA + ":" + LOCK_PATH),
  workspaceBeforeBytes: git("show", TARGET.baseSHA + ":" + WORKSPACE_PATH),
  workspaceAfterBytes: git("show", TARGET.productSHA + ":" + WORKSPACE_PATH),
};
void test("real immutable product prefix changes exactly the reviewed isolated workspace and lockfile", () => {
  assertReviewedLockProduct(actual);
});
void test("refuses stale or substituted product revision", () => {
  assert.throws(() => assertReviewedLockProduct({ ...actual, baseRevision: TARGET.productSHA }));
  assert.throws(() => assertReviewedLockProduct({ ...actual, productRevision: TARGET.baseSHA }));
});
void test("exact owner-reviewed V26 admission migration is bound to its complete tree and PR", () => {
  const repo = { full_name: MIGRATION_TARGET.repository };
  const pull = {
    number: MIGRATION_TARGET.pullRequest,
    id: MIGRATION_TARGET.pullId,
    state: "open",
    draft: false,
    commits: MIGRATION_TARGET.commits,
    changed_files: MIGRATION_TARGET.files.length,
    user: { id: 13103045, login: "777genius" },
    base: { sha: MIGRATION_TARGET.baseSHA, ref: "main", repo },
    head: { sha: MIGRATION_TARGET.headSHA, ref: MIGRATION_TARGET.headRef, repo },
  };
  const files = MIGRATION_TARGET.files.map((file) => ({
    filename: file.path,
    status: file.before === null ? "added" : file.after === null ? "removed" : "modified",
  }));
  const input = {
    pull,
    baseTree: tree(MIGRATION_TARGET.baseSHA),
    headTree: tree(MIGRATION_TARGET.headSHA),
    files,
  };
  assertAdmissionMigration(input);
  assert.throws(() => assertAdmissionMigration({ ...input, pull: { ...pull, number: 585 } }));
  assert.throws(() =>
    assertAdmissionMigration({
      ...input,
      files: [...files, { filename: "unexpected.md", status: "added" }],
    }),
  );
});

void test("refuses changed parent order and missing prefix", () => {
  assert.throws(() => assertReviewedLockProduct({ ...actual, prefix: actual.prefix.slice(1) }));
  const last = actual.prefix.at(-1)!;
  assert.throws(() =>
    assertReviewedLockProduct({
      ...actual,
      prefix: [...actual.prefix.slice(0, -1), { ...last, parents: [] }],
    }),
  );
});
void test("refuses changed lock bytes, even with unchanged advertised identity", () => {
  const bytes = Buffer.from(actual.afterBytes);
  bytes[0] = (bytes[0] ?? 0) ^ 1;
  assert.throws(() => assertReviewedLockProduct({ ...actual, afterBytes: bytes }));
  assert.throws(() => assertReviewedLockProduct({ ...actual, beforeBytes: actual.afterBytes }));
  assert.throws(() =>
    assertReviewedLockProduct({ ...actual, workspaceBeforeBytes: actual.workspaceAfterBytes }),
  );
  assert.throws(() =>
    assertReviewedLockProduct({
      ...actual,
      workspaceAfterBytes: Buffer.concat([actual.workspaceAfterBytes, Buffer.from("\n")]),
    }),
  );
});
void test("refuses incomplete, duplicate, missing, wrong-mode or additional tree leaves", () => {
  const candidate = observedProduct;
  assert.throws(() =>
    assertReviewedLockProduct({ ...actual, productTree: { ...candidate, truncated: true } }),
  );
  const entry = candidate.tree.find((row) => row.path === LOCK_PATH);
  assert.ok(entry);
  assert.throws(() =>
    assertReviewedLockProduct({
      ...actual,
      productTree: { ...candidate, tree: [...candidate.tree, entry] },
    }),
  );
  assert.throws(() =>
    assertReviewedLockProduct({
      ...actual,
      productTree: { ...candidate, tree: candidate.tree.filter((row) => row.path !== LOCK_PATH) },
    }),
  );
  assert.throws(() =>
    assertReviewedLockProduct({
      ...actual,
      productTree: {
        ...candidate,
        tree: candidate.tree.map((row) =>
          row.path === LOCK_PATH ? { ...row, mode: "100755" } : row,
        ),
      },
    }),
  );
  assert.throws(() =>
    assertReviewedLockProduct({
      ...actual,
      productTree: {
        ...candidate,
        tree: [...candidate.tree, { ...entry, path: "tools/renovate-validation/other.yaml" }],
      },
    }),
  );
});

void test("caller-only repin preserves the published installer and rejects a second change", () => {
  // Disposable local index only; the fixture does not publish a commit, ref or status.
  const directory = mkdtempSync(join(tmpdir(), "source26-f-"));
  const env = { ...process.env, GIT_INDEX_FILE: join(directory, "index") };
  const indexGit = (args: string[], input?: Buffer) =>
    execFileSync("git", args, { env, input, maxBuffer: 16 * 1024 * 1024 });
  const sourceSHA = "a".repeat(40);
  const bytes = callerWorkflowBytes(sourceSHA);
  const finalRevision = "b".repeat(40);
  try {
    indexGit(["read-tree", TARGET.productTreeSHA]);
    const blob = indexGit(["hash-object", "-w", "--stdin"], bytes).toString().trim();
    indexGit(["update-index", "--add", "--cacheinfo", "100644," + blob + "," + CALLER_PATH]);
    const finalTreeSHA = indexGit(["write-tree"]).toString().trim();
    const installer: ReviewedLockInstaller = {
      ...actual,
      sourceSHA,
      callerBytes: bytes,
      finalRevision,
      finalTreeSHA,
      finalTree: tree(finalTreeSHA),
      commits: [
        ...INSTALLER_PREFIX,
        { sha: finalRevision, parents: [INSTALLER_PREFIX.at(-1)!.sha] },
      ],
    };
    assertReviewedLockInstaller(installer);
    for (const commits of [
      [...actual.prefix.slice(0, -1), { sha: finalRevision, parents: [TARGET.productSHA] }],
      [...INSTALLER_PREFIX, { sha: finalRevision, parents: [TARGET.baseSHA] }],
      [
        ...INSTALLER_PREFIX.slice(0, -1),
        { sha: "8".repeat(40), parents: [TARGET.productSHA] },
        { sha: finalRevision, parents: ["8".repeat(40)] },
      ],
      [...installer.commits, { sha: "8".repeat(40), parents: [finalRevision] }],
    ]) {
      assert.throws(() => assertReviewedLockInstaller({ ...installer, commits }));
      assert.throws(() =>
        assertInstallerCommitChain(
          commits.map((row) => ({
            sha: row.sha,
            parents: row.parents.map((sha) => ({ sha })),
          })),
          TARGET.baseSHA,
          finalRevision,
        ),
      );
    }
    const base = {
      ...parseCompleteTree(observedBase, TARGET.baseTreeSHA),
      revision: TARGET.baseSHA,
    };
    const product = {
      ...parseCompleteTree(observedProduct, TARGET.productTreeSHA),
      revision: TARGET.productSHA,
    };
    const final = {
      ...parseCompleteTree(installer.finalTree, finalTreeSHA),
      revision: finalRevision,
    };
    assertInstallerPrefix(base, product);
    assertCallerAddition(product, final, sourceSHA);
    const repo = {
      id: TARGET.repositoryId,
      full_name: TARGET.repository,
      default_branch: "main",
      fork: false,
      archived: false,
      disabled: false,
    };
    const pull = {
      id: TARGET.pullId,
      number: TARGET.pullRequest,
      state: "open",
      merged: false,
      draft: false,
      commits: installer.commits.length,
      changed_files: 3,
      user: { id: 13103045, type: "User", login: "777genius" },
      base: { sha: TARGET.baseSHA, ref: "main", repo },
      head: { sha: finalRevision, ref: TARGET.headRef, repo },
    };
    const snapshot = {
      pull,
      repository: repo,
      defaultBranch: { name: "main", protected: true, commit: { sha: TARGET.baseSHA } },
      base,
      head: final,
      callerBytes: bytes,
      files: [
        { filename: LOCK_PATH, status: "modified", sha: TARGET.after.sha },
        { filename: WORKSPACE_PATH, status: "modified", sha: TARGET.workspaceAfter.sha },
        { filename: CALLER_PATH, status: "modified", sha: blob },
      ],
      baseAdvance: {
        baseSHA: TARGET.baseSHA,
        headSHA: TARGET.baseSHA,
        comparison: {
          base_commit: { sha: TARGET.baseSHA },
          merge_base_commit: { sha: TARGET.baseSHA },
          status: "identical",
          ahead_by: 0,
          behind_by: 0,
          commits: [],
          files: [],
        },
        head: base,
      },
    };
    assert.equal(assertInstaller(snapshot, sourceSHA), finalRevision);
    const movedMainSHA = "c".repeat(40);
    assert.throws(
      () =>
        assertInstaller(
          {
            ...snapshot,
            pull: { ...pull, base: { ...pull.base, sha: movedMainSHA } },
            defaultBranch: { name: "main", protected: true, commit: { sha: movedMainSHA } },
            baseAdvance: {
              ...snapshot.baseAdvance,
              headSHA: movedMainSHA,
              head: { ...base, revision: movedMainSHA },
            },
          },
          sourceSHA,
        ),
      /reviewed base/u,
    );
    assert.throws(
      () =>
        assertInstallerCommitChain(
          installer.commits.map((row) => ({
            sha: row.sha,
            parents: row.parents.map((sha) => ({ sha })),
          })),
          movedMainSHA,
          finalRevision,
        ),
      /reviewed base/u,
    );
    assert.throws(() =>
      assertInstaller({ ...snapshot, pull: { ...pull, number: pull.number + 1 } }, sourceSHA),
    );
    assert.throws(() =>
      assertInstaller({ ...snapshot, pull: { ...pull, draft: true } }, sourceSHA),
    );
    const wrongCallerPreimage = new Map(base.entries);
    wrongCallerPreimage.set(CALLER_PATH, {
      ...wrongCallerPreimage.get(CALLER_PATH)!,
      sha: "9".repeat(40),
    });
    assert.throws(() =>
      assertInstaller({ ...snapshot, base: { ...base, entries: wrongCallerPreimage } }, sourceSHA),
    );
    assertInstallerCommitChain(
      installer.commits.map((row) => ({
        sha: row.sha,
        parents: row.parents.map((sha) => ({ sha })),
      })),
      TARGET.baseSHA,
      finalRevision,
    );
    assert.throws(() =>
      assertInstaller(
        {
          ...snapshot,
          files: [...snapshot.files, { filename: "unrelated.txt", status: "added", sha: blob }],
        },
        sourceSHA,
      ),
    );
    assert.throws(() => assertReviewedLockInstaller({ ...installer, sourceSHA: "c".repeat(40) }));
    assert.throws(() => assertReviewedLockInstaller({ ...installer, commits: actual.prefix }));
    assert.throws(() =>
      assertReviewedLockInstaller({
        ...installer,
        commits: [...actual.prefix, { sha: finalRevision, parents: [TARGET.baseSHA] }],
      }),
    );
    assert.throws(() =>
      assertReviewedLockInstaller({
        ...installer,
        callerBytes: Buffer.concat([bytes, Buffer.from("# unexpected\n")]),
      }),
    );
    indexGit(["update-index", "--add", "--cacheinfo", "100644," + blob + ",unrelated.txt"]);
    const extraTree = indexGit(["write-tree"]).toString().trim();
    assert.throws(() =>
      assertReviewedLockInstaller({
        ...installer,
        finalTreeSHA: extraTree,
        finalTree: tree(extraTree),
      }),
    );
    indexGit(["update-index", "--force-remove", "--", "unrelated.txt"]);
    indexGit(["update-index", "--cacheinfo", "100755," + blob + "," + CALLER_PATH]);
    const executableTree = indexGit(["write-tree"]).toString().trim();
    assert.throws(() =>
      assertReviewedLockInstaller({
        ...installer,
        finalTreeSHA: executableTree,
        finalTree: tree(executableTree),
      }),
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

void test("actual source retains the predecessor and bootstrap lock preimage", () => {
  const raw = tree("HEAD");
  const source = parseCompleteTree(raw, raw.sha);
  const inputs = new Map(
    BOOTSTRAP_INPUTS.map((path) => [path, git("show", BOOTSTRAP_SOURCE_SHA + ":" + path)]),
  );
  assertPreservedSourceInputs(source);
  assertBootstrapInputs(source, inputs);
  assertInstallerSourceImages(source);
  const lock = source.entries.get(LOCK_PATH);
  assert.ok(lock);
  const changed = new Map(source.entries);
  changed.set(LOCK_PATH, { ...lock, sha: TARGET.after.sha, size: TARGET.after.size });
  assert.throws(() => assertBootstrapInputs({ ...source, entries: changed }, inputs));
  assert.throws(() => assertInstallerSourceImages({ ...source, entries: changed }));
  const path = FROZEN_PREDECESSOR_IMAGES[0]![0];
  const old = source.entries.get(path);
  assert.ok(old);
  const corrupted = new Map(source.entries);
  corrupted.set(path, { ...old, sha: "c".repeat(40) });
  assert.throws(() => assertPreservedSourceInputs({ ...source, entries: corrupted }));
  const sourceSHA = "a".repeat(40);
  assertSourceAncestry([sourceSHA, FROZEN_V26_SHA, TARGET.productSHA], sourceSHA);
  assert.throws(() =>
    assertSourceAncestry([sourceSHA, TARGET.productSHA, FROZEN_V26_SHA], sourceSHA),
  );
});

void test("ordinary docs retain the frozen owner and dependency changes require complete graph evidence", async () => {
  const sourceSHA = "a".repeat(40);
  const good = ordinaryFixture(
    "README.md",
    Buffer.from("Ordinary change\n"),
    false,
    TARGET.productSHA,
  );
  const original = structuredClone(good.evidence);
  await checkOrdinarySource(good.evidence, good.baseManifest, good.baseLock, sourceSHA);
  assert.deepEqual(good.evidence, original);
  const bad = ordinaryFixture(LOCK_PATH, Buffer.from("Changed lock\n"), false, TARGET.productSHA);
  await assert.rejects(
    checkOrdinarySource(bad.evidence, bad.baseManifest, bad.baseLock, sourceSHA),
    /Complete base\/head Renovate dependency data required/u,
  );
  const workspace = ordinaryFixture(
    WORKSPACE_PATH,
    Buffer.from("Changed workspace\n"),
    false,
    TARGET.productSHA,
  );
  await assert.rejects(
    checkOrdinarySource(workspace.evidence, workspace.baseManifest, workspace.baseLock, sourceSHA),
    /Complete base\/head Renovate dependency data required/u,
  );
  const caller = ordinaryFixture(
    CALLER_PATH,
    Buffer.from("Changed caller\n"),
    false,
    TARGET.productSHA,
  );
  await assert.rejects(
    checkOrdinarySource(caller.evidence, caller.baseManifest, caller.baseLock, sourceSHA),
    /Ordinary PR changes V26 authority/u,
  );
});

void test("provider bootstrap imports only builtins before package-manager installation", () => {
  const provider = new URL("./runtime-admission-source-successor-v25-provider.ts", import.meta.url);
  const program = `
    import assert from "node:assert/strict";
    import { registerHooks } from "node:module";
    registerHooks({resolve(specifier, context, next) {
      assert.ok(/^(?:node:|file:|\\.\\.?\\/)/u.test(specifier), "Bootstrap cannot load an installed package: " + specifier);
      return next(specifier, context);
    }});
    await assert.rejects(import("yaml"), /Bootstrap cannot load an installed package/u);
    await import(${JSON.stringify(provider.href)});
  `;
  execFileSync(process.execPath, ["--input-type=module", "--eval", program], { timeout: 20_000 });
});

// Synthetic trees use the independent actual c4 before tree and final product
// bytes. They exercise the native predicates and do not represent a source run.
const registrationProductPaths = [
  ".github/workflows/docs-admission-evidence.yml",
  "docs/repository-admission.md",
  "docs/repository-registration.md",
  "governance/docs-protocol-policy-v2.schema.json",
  "governance/repository-registration-supplements.schema.json",
  "scripts/docs-admission-change.test.mjs",
  "scripts/docs-admission-recovery.test.mjs",
  "scripts/docs-admission-workflow.test.mjs",
  "scripts/docs-portable-consumer.test.ts",
  "scripts/docs-portable-consumer.ts",
  "scripts/governance-policy.mjs",
  "scripts/governance-policy.test.mjs",
  "scripts/observe-org-repository-inventory.mjs",
  "scripts/observe-org-repository-inventory.test.mjs",
  "scripts/repository-bootstrap-observation.test.ts",
  "scripts/repository-registration.test.ts",
  "scripts/repository-registration.ts",
  "scripts/verify-docs-cohort-evidence.mjs",
  "scripts/verify-docs-consumer-gate.mjs",
  "scripts/verify-docs-consumer-gate.test.mjs",
];
function registrationClosureFixture() {
  const base = actualTree("c4d1e9ebd998cfebf8a783828d392ddd84e1ef1f");
  const source = verified(
    rawTree([
      ...[...base.entries.values()].filter(
        (entry) => entry.type !== "tree" && !registrationProductPaths.includes(entry.path),
      ),
      ...registrationProductPaths.map((path) =>
        leaf(path, readFileSync(new URL("../" + path, import.meta.url))),
      ),
    ]),
    "e".repeat(40),
  );
  return {
    base,
    installed: actualTree("74e90272262a35db1504333e5b1f24092a4d0157"),
    handoff: actualTree("5c885d4d4c17a6d2155844a5cbdf22a75fa7a2a3"),
    admission: actualTree("892b51f09f8370c14ac7cc08a73d3c4959d1432b"),
    rename: actualTree("8bb3223c674679e1f700200f1619971b4caac396"),
    source,
    head: { ...source, revision: "b".repeat(40) },
  };
}
function replaceClosureEntry(value: CompleteTree, entry: GitEntry): CompleteTree {
  return verified(
    rawTree([
      ...[...value.entries.values()].filter(
        (old) => old.type !== "tree" && old.path !== entry.path,
      ),
      entry,
    ]),
    value.revision!,
  );
}
void test("registration closure permits only one forward phase on a defining push", () => {
  const { source, base, installed, handoff, admission, rename, head } =
    registrationClosureFixture();
  const phases = [base, installed, handoff, admission, rename, head];
  for (const [index, before] of phases.slice(0, -1).entries()) {
    const after = phases[index + 1]!;
    assertRegistrationWorkflowClosure(source, before, after, "push");
    for (const mode of ["reusable", "canary", "migration"] as const) {
      assert.throws(
        () => assertRegistrationWorkflowClosure(source, before, after, mode),
        /defining source push/u,
      );
    }
  }
  for (const state of phases) {
    for (const mode of ["push", "reusable", "canary"] as const) {
      assertRegistrationWorkflowClosure(source, state, state, mode);
    }
  }
  for (const [from, before] of phases.entries()) {
    for (const [to, after] of phases.entries()) {
      if (to === from || to === from + 1) {
        continue;
      }
      assert.throws(
        () => assertRegistrationWorkflowClosure(source, before, after, "push"),
        /cannot roll back or skip/u,
      );
    }
  }
});
void test("registration closure rejects a partial source tuple and partial base or head execution", () => {
  const { source, base, head } = registrationClosureFixture();
  for (const path of registrationProductPaths) {
    assert.throws(
      () =>
        assertRegistrationWorkflowClosure(
          replaceClosureEntry(source, leaf(path, Buffer.from("unreviewed source"))),
          base,
          head,
          "push",
        ),
      /complete reviewed image tuple/u,
    );
  }
  for (const path of [
    ".github/workflows/docs-admission-evidence.yml",
    "governance/repository-registration-supplements.schema.json",
    "scripts/repository-registration.ts",
    "scripts/governance-policy.mjs",
    "scripts/observe-org-repository-inventory.mjs",
  ]) {
    assert.throws(
      () =>
        assertRegistrationWorkflowClosure(
          source,
          replaceClosureEntry(base, head.entries.get(path)!),
          head,
          "push",
        ),
      /complete reviewed state/u,
    );
    assert.throws(
      () =>
        assertRegistrationWorkflowClosure(
          source,
          base,
          replaceClosureEntry(head, base.entries.get(path)!),
          "push",
        ),
      /complete reviewed state/u,
    );
    assert.throws(
      () =>
        assertRegistrationWorkflowClosure(
          source,
          head,
          replaceClosureEntry(head, leaf(path, Buffer.from("changed installed owner"))),
          "reusable",
        ),
      /complete reviewed state/u,
    );
  }
});
void test("admission closure rejects every mixed corrected executable owner", () => {
  const { source, handoff, admission: head } = registrationClosureFixture();
  for (const path of [
    "governance/docs-protocol-policy-v2.schema.json",
    "governance/repository-registration-supplements.schema.json",
    "scripts/docs-portable-consumer.ts",
    "scripts/observe-org-repository-inventory.mjs",
    "scripts/repository-registration.ts",
    "scripts/verify-docs-cohort-evidence.mjs",
    "scripts/verify-docs-consumer-gate.mjs",
  ]) {
    for (const [before, after] of [
      [replaceClosureEntry(handoff, head.entries.get(path)!), head],
      [handoff, replaceClosureEntry(head, handoff.entries.get(path)!)],
    ]) {
      assert.throws(
        () => assertRegistrationWorkflowClosure(source, before!, after!, "push"),
        /complete reviewed state/u,
        path,
      );
    }
  }
});
void test("installed registration documentation retains the original ordinary owner predicate", async () => {
  const { source, head: base } = registrationClosureFixture();
  const path = "docs/repository-registration.md";
  const content = Buffer.from("A supported ordinary registration documentation update.\n");
  const head = replaceClosureEntry(base, leaf(path, content));
  assertRegistrationWorkflowClosure(source, base, head, "reusable");
  const original = ordinaryFixture(
    path,
    content,
    false,
    "c4d1e9ebd998cfebf8a783828d392ddd84e1ef1f",
  );
  const evidence = {
    ...original.evidence,
    baseTree: treeData(base),
    headTree: treeData(head),
    baseInputs: inputData(base),
    headInputs: inputData(head),
  };
  const snapshot = structuredClone(evidence);
  await checkOrdinarySource(evidence, original.baseManifest, original.baseLock, "e".repeat(40));
  assert.deepEqual(evidence, snapshot);
  // A qualified image still cannot enter through the ordinary input route.
  const owner = ordinaryFixture(
    "scripts/repository-registration.ts",
    readFileSync(new URL("./repository-registration.ts", import.meta.url)),
    false,
    "c4d1e9ebd998cfebf8a783828d392ddd84e1ef1f",
  );
  await assert.rejects(
    checkOrdinarySource(owner.evidence, owner.baseManifest, owner.baseLock, "e".repeat(40)),
  );
});

const registrationDependencyImages = (values: Record<string, Buffer>) =>
  Object.fromEntries(
    RENOVATE_DEPENDENCY_PATHS.map((path) => {
      const bytes = values[path]!;
      return [
        path,
        { sha: leaf(path, bytes).sha, encoding: "base64", content: bytes.toString("base64") },
      ];
    }),
  );
void test("installed registration owners retain the native bounded dependency route", async () => {
  const { source, head: base } = registrationClosureFixture();
  const before = Object.fromEntries(
    RENOVATE_DEPENDENCY_PATHS.map((path) => [
      path,
      git("show", "c4d1e9ebd998cfebf8a783828d392ddd84e1ef1f:" + path),
    ]),
  );
  // A harmless real-lock byte change exercises the unchanged dependency owner.
  // It is a unit fixture, not a native Renovate build or hosted admission receipt.
  const lock = Buffer.concat([before[LOCK_PATH]!, Buffer.from("\n")]);
  const head = replaceClosureEntry(base, leaf(LOCK_PATH, lock));
  assertRegistrationWorkflowClosure(source, base, head, "reusable");
  const original = ordinaryFixture(
    LOCK_PATH,
    lock,
    false,
    "c4d1e9ebd998cfebf8a783828d392ddd84e1ef1f",
  );
  const evidence = {
    ...original.evidence,
    baseTree: treeData(base),
    headTree: treeData(head),
    baseInputs: inputData(base),
    headInputs: inputData(head),
    renovateData: {
      base: registrationDependencyImages(before),
      head: registrationDependencyImages({ ...before, [LOCK_PATH]: lock }),
    },
  };
  const snapshot = structuredClone(evidence);
  assert.equal(
    await checkOrdinarySource(evidence, original.baseManifest, original.baseLock, "e".repeat(40)),
    "renovate-dependencies",
  );
  assert.deepEqual(evidence, snapshot);
});
