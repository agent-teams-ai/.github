import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { parseCompleteTree } from "./runtime-admission-source-successor-v4.ts";
import type { CompleteTree } from "./runtime-admission-source-successor-v4.ts";

// Source25 preparation only: this finite product proof neither publishes a
// required status nor authorizes a ruleset change. Integrate it with the
// existing authenticated source installer, native evidence, and publisher.
export const LOCK_PATH = "tools/renovate-validation/pnpm-lock.yaml";
export const TARGET = Object.freeze({
  repository: "agent-teams-ai/.github",
  repositoryId: 1316243981,
  pullRequest: 581,
  pullId: 5700278328,
  headRef: "fix/renovate-validation-transitive-updates-20261207",
  baseSHA: "22789b7c8b806987862bb77a35e339d1df0502a7",
  baseTreeSHA: "560f5ea9d103a9971e8d96503b8db373b217b954",
  productSHA: "dfb0c39cf28b732e07e79023015be3dd18382d85",
  productTreeSHA: "47fb727980aeaf1639421c97503faf271ead186c",
  predecessorSHA: "3ded011a2f191694b9ad8bb817ce632420d40ef5",
  predecessorLock: 28868135,
  before: Object.freeze({ sha: "822e84110f87b46576f72fce566469b94f989603", size: 174427 }),
  after: Object.freeze({ sha: "864824ea8b34da9b9dac256bb1a0c7406d9fb678", size: 173894 }),
  prefix: Object.freeze([
    Object.freeze({
      sha: "27d78368e444d695d8b7c0bb5e7bbb2603bf97f8",
      parents: Object.freeze(["2e4fda13bc0ae104e18477c390a392af3402bdb0"]),
    }),
    Object.freeze({
      sha: "dfb0c39cf28b732e07e79023015be3dd18382d85",
      parents: Object.freeze(["27d78368e444d695d8b7c0bb5e7bbb2603bf97f8", "22789b7c8b806987862bb77a35e339d1df0502a7"]),
    }),
  ]),
});

type CommitImage = Readonly<{ sha: string; parents: readonly string[] }>;

export interface ReviewedLockProduct {
  readonly baseRevision: string;
  readonly productRevision: string;
  readonly baseTree: unknown;
  readonly productTree: unknown;
  readonly prefix: readonly CommitImage[];
  readonly beforeBytes: Buffer;
  readonly afterBytes: Buffer;
}

function gitBlob(bytes: Buffer): string {
  return createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
}

function leaves(tree: CompleteTree) {
  return new Map([...tree.entries].filter(([, entry]) => entry.type !== "tree"));
}

function assertImage(tree: CompleteTree, expected: Readonly<{ sha: string; size: number }>, bytes: Buffer) {
  const image = tree.entries.get(LOCK_PATH);
  assert.deepEqual(image, { path: LOCK_PATH, mode: "100644", type: "blob", ...expected });
  assert.equal(bytes.length, expected.size, "Lockfile byte length differs");
  assert.equal(gitBlob(bytes), expected.sha, "Lockfile bytes differ from Git blob");
}

/** Prove only the reviewed product prefix. No success status or live admission. */
export function assertReviewedLockProduct(input: ReviewedLockProduct): void {
  assert.equal(input.baseRevision, TARGET.baseSHA, "Reviewed base moved");
  assert.equal(input.productRevision, TARGET.productSHA, "Reviewed product moved");
  assert.deepEqual(input.prefix, TARGET.prefix, "Reviewed ordered commit history changed");
  const base = parseCompleteTree(input.baseTree, TARGET.baseTreeSHA);
  const product = parseCompleteTree(input.productTree, TARGET.productTreeSHA);
  const before = leaves(base), after = leaves(product);
  const paths = new Set([...before.keys(), ...after.keys()]);
  const changed = [...paths].filter((path) => {
    const left = before.get(path), right = after.get(path);
    return left?.sha !== right?.sha || left?.mode !== right?.mode || left?.type !== right?.type;
  });
  assert.deepEqual(changed, [LOCK_PATH], "Unexpected product Git leaf");
  assertImage(base, TARGET.before, input.beforeBytes);
  assertImage(product, TARGET.after, input.afterBytes);
}
