import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { assertReviewedLockProduct, LOCK_PATH, TARGET, type ReviewedLockProduct } from "./runtime-admission-source-successor-v25-target.ts";

const git = (...args: string[]) => execFileSync("git", args, { maxBuffer: 16 * 1024 * 1024 });
function tree(revision: string) {
  const sha = git("rev-parse", revision + "^{tree}").toString().trim();
  const tree = git("ls-tree", "-r", "-t", "-l", "-z", revision).toString().split("\0").filter(Boolean).map((line) => {
    const separator = line.indexOf("\t");
    const [mode, type, hash, size] = line.slice(0, separator).trim().split(/\s+/u);
    return { path: line.slice(separator + 1), mode, type, sha: hash, ...(size === "-" ? {} : { size: Number(size) }) };
  });
  return { sha, truncated: false, tree };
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
test("real immutable product prefix changes exactly the reviewed isolated lockfile", () => {
  assertReviewedLockProduct(actual);
});
test("refuses stale or substituted product revision", () => {
  assert.throws(() => assertReviewedLockProduct({ ...actual, baseRevision: TARGET.productSHA }));
  assert.throws(() => assertReviewedLockProduct({ ...actual, productRevision: TARGET.baseSHA }));
});
test("refuses changed parent order and missing prefix", () => {
  assert.throws(() => assertReviewedLockProduct({ ...actual, prefix: actual.prefix.slice(1) }));
  const [first, second] = actual.prefix;
  assert.ok(first && second);
  assert.throws(() => assertReviewedLockProduct({ ...actual, prefix: [first, { ...second, parents: [...second.parents].reverse() }] }));
});
test("refuses changed lock bytes, even with unchanged advertised identity", () => {
  const bytes = Buffer.from(actual.afterBytes);
  bytes[0] = (bytes[0] ?? 0) ^ 1;
  assert.throws(() => assertReviewedLockProduct({ ...actual, afterBytes: bytes }));
  assert.throws(() => assertReviewedLockProduct({ ...actual, beforeBytes: actual.afterBytes }));
});
test("refuses incomplete, duplicate, missing, wrong-mode or additional tree leaves", () => {
  const candidate = observedProduct;
  assert.throws(() => assertReviewedLockProduct({ ...actual, productTree: { ...candidate, truncated: true } }));
  const entry = candidate.tree.find((row) => row.path === LOCK_PATH);
  assert.ok(entry);
  assert.throws(() => assertReviewedLockProduct({ ...actual, productTree: { ...candidate, tree: [...candidate.tree, entry] } }));
  assert.throws(() => assertReviewedLockProduct({ ...actual, productTree: { ...candidate, tree: candidate.tree.filter((row) => row.path !== LOCK_PATH) } }));
  assert.throws(() => assertReviewedLockProduct({ ...actual, productTree: { ...candidate, tree: candidate.tree.map((row) => row.path === LOCK_PATH ? { ...row, mode: "100755" } : row) } }));
  assert.throws(() => assertReviewedLockProduct({ ...actual, productTree: { ...candidate, tree: [...candidate.tree, { ...entry, path: "tools/renovate-validation/other.yaml" }] } }));
});
