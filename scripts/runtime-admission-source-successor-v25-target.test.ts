import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { assertReviewedLockProduct, assertReviewedLockInstaller, callerWorkflowBytes, CALLER_PATH, LOCK_PATH, TARGET, type ReviewedLockProduct, type ReviewedLockInstaller } from "./runtime-admission-source-successor-v25-target.ts";

const git = (...args: string[]) => execFileSync("git", args, { maxBuffer: 16 * 1024 * 1024 });
function tree(revision: string) {
  const sha = git("rev-parse", revision + "^{tree}").toString().trim();
  const entries = git("ls-tree", "-r", "-t", "-l", "-z", revision).toString().split("\0").filter(Boolean).map((line) => {
    const separator = line.indexOf("\t");
    const [mode, type, hash, size] = line.slice(0, separator).trim().split(/\s+/u);
    return { path: line.slice(separator + 1), mode, type, sha: hash, ...(size === "-" ? {} : { size: Number(size) }) };
  });
  return { sha, truncated: false, tree: entries };
}
const prefix = git("rev-list", "--reverse", "--parents", TARGET.baseSHA + ".." + TARGET.productSHA)
  .toString().trim().split("\n").map((line) => {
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
void test("refuses changed parent order and missing prefix", () => {
  assert.throws(() => assertReviewedLockProduct({ ...actual, prefix: actual.prefix.slice(1) }));
  const last = actual.prefix.at(-1)!;
  assert.throws(() => assertReviewedLockProduct({ ...actual, prefix: [...actual.prefix.slice(0, -1), { ...last, parents: last.parents.toReversed() }] }));
});
void test("refuses changed lock bytes, even with unchanged advertised identity", () => {
  const bytes = Buffer.from(actual.afterBytes);
  bytes[0] = (bytes[0] ?? 0) ^ 1;
  assert.throws(() => assertReviewedLockProduct({ ...actual, afterBytes: bytes }));
  assert.throws(() => assertReviewedLockProduct({ ...actual, beforeBytes: actual.afterBytes }));
});
void test("refuses incomplete, duplicate, missing, wrong-mode or additional tree leaves", () => {
  const candidate = observedProduct;
  assert.throws(() => assertReviewedLockProduct({ ...actual, productTree: { ...candidate, truncated: true } }));
  const entry = candidate.tree.find((row) => row.path === LOCK_PATH);
  assert.ok(entry);
  assert.throws(() => assertReviewedLockProduct({ ...actual, productTree: { ...candidate, tree: [...candidate.tree, entry] } }));
  assert.throws(() => assertReviewedLockProduct({ ...actual, productTree: { ...candidate, tree: candidate.tree.filter((row) => row.path !== LOCK_PATH) } }));
  assert.throws(() => assertReviewedLockProduct({ ...actual, productTree: { ...candidate, tree: candidate.tree.map((row) => row.path === LOCK_PATH ? { ...row, mode: "100755" } : row) } }));
  assert.throws(() => assertReviewedLockProduct({ ...actual, productTree: { ...candidate, tree: [...candidate.tree, { ...entry, path: "tools/renovate-validation/other.yaml" }] } }));
});

void test("caller-only F proof accepts exact product history and rejects a second change", () => {
  // Disposable local index only; the fixture does not publish a commit, ref or status.
  const directory = mkdtempSync(join(tmpdir(), "source25-f-"));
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
      ...actual, sourceSHA, callerBytes: bytes, finalRevision,
      finalTreeSHA, finalTree: tree(finalTreeSHA),
      commits: [...actual.prefix, { sha: finalRevision, parents: [TARGET.productSHA] }],
    };
    assertReviewedLockInstaller(installer);
    assert.throws(() => assertReviewedLockInstaller({ ...installer, sourceSHA: "c".repeat(40) }));
    assert.throws(() => assertReviewedLockInstaller({ ...installer, commits: actual.prefix }));
    assert.throws(() => assertReviewedLockInstaller({ ...installer, commits: [...actual.prefix, { sha: finalRevision, parents: [TARGET.baseSHA] }] }));
    assert.throws(() => assertReviewedLockInstaller({ ...installer, callerBytes: Buffer.concat([bytes, Buffer.from("# unexpected\n")]) }));
    indexGit(["update-index", "--add", "--cacheinfo", "100644," + blob + ",unrelated.txt"]);
    const extraTree = indexGit(["write-tree"]).toString().trim();
    assert.throws(() => assertReviewedLockInstaller({ ...installer, finalTreeSHA: extraTree, finalTree: tree(extraTree) }));
    indexGit(["update-index", "--force-remove", "--", "unrelated.txt"]);
    indexGit(["update-index", "--cacheinfo", "100755," + blob + "," + CALLER_PATH]);
    const executableTree = indexGit(["write-tree"]).toString().trim();
    assert.throws(() => assertReviewedLockInstaller({ ...installer, finalTreeSHA: executableTree, finalTree: tree(executableTree) }));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
