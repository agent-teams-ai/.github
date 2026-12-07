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
  baseSHA: "2252657626bd4385533fdc14524c4ac0b85e60b5",
  baseTreeSHA: "8554541fe8d65e25a66e95689918dc0587ed57cc",
  productSHA: "8506291636fa49e1dd4a31b893276eba61d7e0f1",
  productTreeSHA: "ab04e92afde18a2d40d8101d19a86d736d32c36d",
  predecessorSHA: "3ded011a2f191694b9ad8bb817ce632420d40ef5",
  predecessorLock: 28868135,
  before: Object.freeze({ sha: "822e84110f87b46576f72fce566469b94f989603", size: 174427 }),
  after: Object.freeze({ sha: "864824ea8b34da9b9dac256bb1a0c7406d9fb678", size: 173894 }),
  prefix: Object.freeze([
    Object.freeze({ sha: "27d78368e444d695d8b7c0bb5e7bbb2603bf97f8", parents: Object.freeze(["2e4fda13bc0ae104e18477c390a392af3402bdb0"]) }),
    Object.freeze({ sha: "dfb0c39cf28b732e07e79023015be3dd18382d85", parents: Object.freeze(["27d78368e444d695d8b7c0bb5e7bbb2603bf97f8","22789b7c8b806987862bb77a35e339d1df0502a7"]) }),
    Object.freeze({ sha: "8506291636fa49e1dd4a31b893276eba61d7e0f1", parents: Object.freeze(["dfb0c39cf28b732e07e79023015be3dd18382d85","2252657626bd4385533fdc14524c4ac0b85e60b5"]) }),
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

export const CALLER_PATH = ".github/workflows/runtime-admission-source-successor-v25-caller.yml";

/** Same inputless caller contract as the retained source-installation owners. */
export function callerWorkflowBytes(sourceSHA: string): Buffer {
  assert.match(sourceSHA, /^(?!0{40}$)[a-f0-9]{40}$/u, "Invalid immutable source SHA");
  const permissions = {
    actions: "read",
    contents: "read",
    "pull-requests": "read",
    statuses: "write",
  };
  return Buffer.from(JSON.stringify({
    name: "Trusted Runtime and Admission Source Successor V25",
    on: { pull_request_target: { types: ["opened", "synchronize", "reopened", "edited"] } },
    permissions,
    jobs: {
      source: {
        uses: TARGET.repository + "/.github/workflows/runtime-admission-source-successor-v25.yml@" + sourceSHA,
        permissions,
      },
    },
  }, null, 2) + "\n");
}

export interface ReviewedLockInstaller extends ReviewedLockProduct {
  readonly finalRevision: string;
  readonly finalTreeSHA: string;
  readonly finalTree: unknown;
  readonly commits: readonly CommitImage[];
  readonly sourceSHA: string;
  readonly callerBytes: Buffer;
}

/** Exact final F tree: the reviewed D product plus one generated caller only.
 * The source/run/owner and native evidence must still be authenticated by
 * the source provider; this pure check is not itself publication authority.
 */
export function assertReviewedLockInstaller(input: ReviewedLockInstaller): void {
  assertReviewedLockProduct(input);
  assert.match(input.finalRevision, /^(?!0{40}$)[a-f0-9]{40}$/u);
  assert.notEqual(input.finalRevision, TARGET.productSHA);
  assert.deepEqual(input.commits, [
    ...TARGET.prefix,
    { sha: input.finalRevision, parents: [TARGET.productSHA] },
  ], "Installer must append exactly one caller-only commit");
  const product = parseCompleteTree(input.productTree, TARGET.productTreeSHA);
  const final = parseCompleteTree(input.finalTree, input.finalTreeSHA);
  assert.equal(product.entries.has(CALLER_PATH), false);
  const before = leaves(product);
  const after = leaves(final);
  const paths = new Set([...before.keys(), ...after.keys()]);
  const changed = [...paths].filter((path) => {
    const left = before.get(path), right = after.get(path);
    return left?.sha !== right?.sha || left?.mode !== right?.mode || left?.type !== right?.type;
  });
  assert.deepEqual(changed, [CALLER_PATH], "Final installer must change only the generated caller");
  assert.ok(input.callerBytes.equals(callerWorkflowBytes(input.sourceSHA)), "Caller differs from exact generated bytes");
  assert.deepEqual(final.entries.get(CALLER_PATH), {
    path: CALLER_PATH, mode: "100644", type: "blob",
    sha: gitBlob(input.callerBytes), size: input.callerBytes.length,
  });
}
