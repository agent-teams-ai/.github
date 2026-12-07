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
    Object.freeze({
      sha: "27d78368e444d695d8b7c0bb5e7bbb2603bf97f8",
      parents: Object.freeze(["2e4fda13bc0ae104e18477c390a392af3402bdb0"]),
    }),
    Object.freeze({
      sha: "dfb0c39cf28b732e07e79023015be3dd18382d85",
      parents: Object.freeze([
        "27d78368e444d695d8b7c0bb5e7bbb2603bf97f8",
        "22789b7c8b806987862bb77a35e339d1df0502a7",
      ]),
    }),
    Object.freeze({
      sha: "8506291636fa49e1dd4a31b893276eba61d7e0f1",
      parents: Object.freeze([
        "dfb0c39cf28b732e07e79023015be3dd18382d85",
        "2252657626bd4385533fdc14524c4ac0b85e60b5",
      ]),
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

function assertImage(
  tree: CompleteTree,
  expected: Readonly<{ sha: string; size: number }>,
  bytes: Buffer,
) {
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
  const before = leaves(base),
    after = leaves(product);
  const paths = new Set([...before.keys(), ...after.keys()]);
  const changed = [...paths].filter((path) => {
    const left = before.get(path),
      right = after.get(path);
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
  return Buffer.from(
    JSON.stringify(
      {
        name: "Trusted Runtime and Admission Source Successor V25",
        on: { pull_request_target: { types: ["opened", "synchronize", "reopened", "edited"] } },
        permissions,
        jobs: {
          source: {
            uses:
              TARGET.repository +
              "/.github/workflows/runtime-admission-source-successor-v25.yml@" +
              sourceSHA,
            permissions,
          },
        },
      },
      null,
      2,
    ) + "\n",
  );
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
  assert.deepEqual(
    input.commits,
    [...TARGET.prefix, { sha: input.finalRevision, parents: [TARGET.productSHA] }],
    "Installer must append exactly one caller-only commit",
  );
  const product = parseCompleteTree(input.productTree, TARGET.productTreeSHA);
  const final = parseCompleteTree(input.finalTree, input.finalTreeSHA);
  assert.equal(product.entries.has(CALLER_PATH), false);
  const before = leaves(product);
  const after = leaves(final);
  const paths = new Set([...before.keys(), ...after.keys()]);
  const changed = [...paths].filter((path) => {
    const left = before.get(path),
      right = after.get(path);
    return left?.sha !== right?.sha || left?.mode !== right?.mode || left?.type !== right?.type;
  });
  assert.deepEqual(changed, [CALLER_PATH], "Final installer must change only the generated caller");
  assert.ok(
    input.callerBytes.equals(callerWorkflowBytes(input.sourceSHA)),
    "Caller differs from exact generated bytes",
  );
  assert.deepEqual(final.entries.get(CALLER_PATH), {
    path: CALLER_PATH,
    mode: "100644",
    type: "blob",
    sha: gitBlob(input.callerBytes),
    size: input.callerBytes.length,
  });
}

export interface InstallationImage {
  readonly blob: string;
  readonly size: number;
}
export interface InstallationChange {
  readonly path: string;
  readonly before: InstallationImage | null;
  readonly after: InstallationImage;
}
export interface InstallationBinding {
  readonly pullRequest: number;
  readonly pullId: number;
  readonly headRef: string;
  readonly baseSHA: string;
  readonly baseTreeSHA: string;
  readonly mechanismCommitSHA: string;
  readonly mechanismTreeSHA: string;
  readonly prefix: readonly { readonly sha: string; readonly parents: readonly string[] }[];
  readonly changes: readonly InstallationChange[];
}

export const INSTALLATION_BASE = { commit: TARGET.baseSHA, tree: TARGET.baseTreeSHA } as const;
export const INSTALLATION_CHANGES: readonly InstallationChange[] = [
  {
    path: LOCK_PATH,
    before: { blob: TARGET.before.sha, size: TARGET.before.size },
    after: { blob: TARGET.after.sha, size: TARGET.after.size },
  },
];
export const INSTALLATION_BINDING: InstallationBinding = {
  pullRequest: TARGET.pullRequest,
  pullId: TARGET.pullId,
  headRef: TARGET.headRef,
  baseSHA: TARGET.baseSHA,
  baseTreeSHA: TARGET.baseTreeSHA,
  mechanismCommitSHA: TARGET.productSHA,
  mechanismTreeSHA: TARGET.productTreeSHA,
  prefix: TARGET.prefix,
  changes: INSTALLATION_CHANGES,
};
export const SOURCE_COVERAGE_IMAGES = [
  {
    path: "docs/engineering-quality-profile.json",
    blob: "209579cacd05f6aab0f2071950847ff3916532b8",
    size: 9863,
  },
  {
    path: "scripts/check-quality-scope.mjs",
    blob: "ae60b6429fd6d8dc08692308636ae8b44e041181",
    size: 48640,
  },
  {
    path: "scripts/check-quality-scope.test.mjs",
    blob: "4e5064de58f3f487a44bf6aaa172815bf3cac3be",
    size: 39903,
  },
  {
    path: "scripts/read-docs-portable-authority-r322.test.mjs",
    blob: "918fefad08836385b9ad17e668bd683eb4325bea",
    size: 42704,
  },
  {
    path: "toolchain.config.json",
    blob: "805958c6b0ad6c03d2a053c717bc139f69a515e0",
    size: 24413,
  },
  {
    path: "tsconfig.tooling.json",
    blob: "280ff946924c29230819ff6a84307e363ad960f0",
    size: 7757,
  },
] as const;
export const PREINSTALL_CONTROLS = [
  {
    ref: "refs/heads/qualification/runtime-admission-positive-v25",
    path: "README.md",
    suffix: "\n<!-- Source25 preinstallation positive control. -->\n",
    before: {
      blob: "20d607cd03a41f1010393f37bdec02c6da3ffea0",
      size: 9199,
    },
    after: {
      blob: "057d51e54cc6acac2027ed267df87f183699f277",
      size: 9252,
    },
  },
  {
    ref: "refs/heads/qualification/runtime-admission-runtime-negative-v25",
    path: "scripts/compiler-floor.ts",
    suffix: "\n// Source25 preinstallation runtime-negative control.\n",
    before: {
      blob: "ad1ea2749bf2f2b86f61ba9cbecd2e26249ba3cd",
      size: 6595,
    },
    after: {
      blob: "eb4626efabc9598a3a74e31c7505fe4d40e9c59c",
      size: 6650,
    },
  },
  {
    ref: "refs/heads/qualification/runtime-admission-admission-negative-v25",
    path: "scripts/docs-b304-policy-transition.ts",
    suffix: "\n// Source25 preinstallation admission-negative control.\n",
    before: {
      blob: "82cb539d9c4c465486e16d27535cccb6efe80074",
      size: 91971,
    },
    after: {
      blob: "4d50df358aeb98b382578b69bdfa2cea202c2b43",
      size: 92028,
    },
  },
] as const;
