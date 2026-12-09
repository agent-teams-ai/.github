import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parseCompleteTree } from "./runtime-admission-source-successor-v4.ts";
import { BOOTSTRAP_INPUTS } from "./runtime-admission-source-successor-v14.ts";
import { ordinaryFixture } from "./runtime-admission-source-successor-v24-test-fixtures.ts";
import {
  assertBootstrapInputs,
  assertSourceAncestry,
} from "./runtime-admission-source-successor-v25-bootstrap.ts";
import {
  assertPreservedSourceInputs,
  checkOrdinarySource,
  FROZEN_PREDECESSOR_IMAGES,
} from "./runtime-admission-source-successor-v25.ts";
import {
  assertInstallerSourceImages,
  assertInstaller,
  assertInstallerPrefix,
  assertCallerAddition,
  assertInstallerCommitChain,
} from "./runtime-admission-source-successor-v25-installation.ts";
import {
  assertReviewedLockProduct,
  assertReviewedLockInstaller,
  assertAdmissionMigration,
  callerWorkflowBytes,
  CALLER_PATH,
  LOCK_PATH,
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
};
void test("real immutable product prefix changes exactly the reviewed isolated lockfile", () => {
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
      [...actual.prefix, { sha: finalRevision, parents: [TARGET.productSHA] }],
      [...INSTALLER_PREFIX, { sha: finalRevision, parents: [TARGET.productSHA] }],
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
      changed_files: 2,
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
        { filename: CALLER_PATH, status: "added", sha: blob },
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
    indexGit(["read-tree", TARGET.baseTreeSHA]);
    const mainSHA = "c".repeat(40);
    indexGit(["update-index", "--add", "--cacheinfo", "100644," + blob + "," + CALLER_PATH]);
    const mainTreeSHA = indexGit(["write-tree"]).toString().trim();
    const mainTree = {
      ...parseCompleteTree(tree(mainTreeSHA), mainTreeSHA),
      revision: mainSHA,
    };
    const updatedHeadSHA = "1".repeat(40);
    const advanced = {
      ...snapshot,
      head: { ...final, revision: updatedHeadSHA },
      pull: {
        ...pull,
        commits: pull.commits + 1,
        changed_files: 1,
        base: { ...pull.base, sha: mainSHA },
        head: { ...pull.head, sha: updatedHeadSHA },
      },
      defaultBranch: { name: "main", protected: true, commit: { sha: mainSHA } },
      files: [{ filename: LOCK_PATH, status: "modified", sha: TARGET.after.sha }],
      baseAdvance: {
        baseSHA: TARGET.baseSHA,
        headSHA: mainSHA,
        comparison: {
          base_commit: { sha: TARGET.baseSHA },
          merge_base_commit: { sha: TARGET.baseSHA },
          status: "ahead",
          ahead_by: 1,
          behind_by: 0,
          commits: [{ sha: mainSHA }],
          files: [{ filename: CALLER_PATH, status: "added" }],
        },
        head: mainTree,
      },
    };
    assert.equal(assertInstaller(advanced, sourceSHA), updatedHeadSHA);

    // Strict main requires the installer head to include the exact admitted migration.
    const migratedMainSHA = "d".repeat(40);
    const migratedMain = {
      ...parseCompleteTree(tree(MIGRATION_TARGET.headSHA), MIGRATION_TARGET.headTreeSHA),
      revision: migratedMainSHA,
    };
    const migratedEntries = new Map(migratedMain.entries);
    indexGit(["read-tree", MIGRATION_TARGET.headTreeSHA]);
    indexGit(["update-index", "--cacheinfo", "100644," + TARGET.after.sha + "," + LOCK_PATH]);
    indexGit(["update-index", "--add", "--cacheinfo", "100644," + blob + "," + CALLER_PATH]);
    const mergedTreeSHA = indexGit(["write-tree"]).toString().trim();
    const mergedRevision = "2".repeat(40);
    const mergedHead = {
      ...parseCompleteTree(tree(mergedTreeSHA), mergedTreeSHA),
      revision: mergedRevision,
    };
    const migrationAdvance = {
      ...snapshot,
      head: mergedHead,
      pull: {
        ...pull,
        commits: pull.commits + 1,
        base: { ...pull.base, sha: migratedMainSHA },
        head: { ...pull.head, sha: mergedRevision },
      },
      defaultBranch: { name: "main", protected: true, commit: { sha: migratedMainSHA } },
      baseAdvance: {
        baseSHA: TARGET.baseSHA,
        headSHA: migratedMainSHA,
        comparison: {
          base_commit: { sha: TARGET.baseSHA },
          merge_base_commit: { sha: TARGET.baseSHA },
          status: "ahead",
          ahead_by: 1,
          behind_by: 0,
          commits: [{ sha: migratedMainSHA }],
          files: MIGRATION_TARGET.files.map((file) => ({
            filename: file.path,
            status: file.after === null ? "removed" : "modified",
          })),
        },
        head: migratedMain,
      },
    };
    assert.equal(assertInstaller(migrationAdvance, sourceSHA), mergedRevision);
    assert.throws(() =>
      assertInstaller(
        {
          ...migrationAdvance,
          head: final,
          pull: { ...migrationAdvance.pull, commits: pull.commits, head: pull.head },
        },
        sourceSHA,
      ),
    );
    const restoredOldHead = { ...final, revision: mergedRevision };
    assert.throws(() => assertInstaller({ ...migrationAdvance, head: restoredOldHead }, sourceSHA));
    const reviewedCommits = installer.commits.map((row) => ({
      sha: row.sha,
      parents: row.parents.map((sha) => ({ sha })),
    }));
    const updatedCommits = [
      ...reviewedCommits,
      { sha: mergedRevision, parents: [{ sha: finalRevision }, { sha: migratedMainSHA }] },
    ];
    assert.equal(
      assertInstallerCommitChain(updatedCommits, migratedMainSHA, mergedRevision),
      finalRevision,
    );
    assert.throws(() =>
      assertInstallerCommitChain(reviewedCommits, migratedMainSHA, finalRevision),
    );
    assert.throws(() =>
      assertInstallerCommitChain(
        [
          ...reviewedCommits,
          { sha: mergedRevision, parents: [{ sha: finalRevision }, { sha: TARGET.baseSHA }] },
        ],
        migratedMainSHA,
        mergedRevision,
      ),
    );
    indexGit(["read-tree", finalTreeSHA]);
    const wrongMigrationEntries = new Map(migratedEntries);
    const wrongImage = MIGRATION_TARGET.files.find((file) => file.after !== null)!;
    wrongMigrationEntries.set(wrongImage.path, {
      path: wrongImage.path,
      mode: "100644",
      type: "blob",
      sha: "9".repeat(40),
    });
    assert.throws(() =>
      assertInstaller(
        {
          ...migrationAdvance,
          baseAdvance: {
            ...migrationAdvance.baseAdvance,
            head: { ...migratedMain, entries: wrongMigrationEntries },
          },
        },
        sourceSHA,
      ),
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
    BOOTSTRAP_INPUTS.map((path) => [path, git("show", TARGET.baseSHA + ":" + path)]),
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
  assertSourceAncestry([sourceSHA, TARGET.predecessorSHA, TARGET.productSHA], sourceSHA);
  assert.throws(() =>
    assertSourceAncestry([sourceSHA, TARGET.productSHA, TARGET.predecessorSHA], sourceSHA),
  );
});

void test("ordinary source after the reviewed lock update still uses the frozen owner", async () => {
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
    /Protected authority path/u,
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
