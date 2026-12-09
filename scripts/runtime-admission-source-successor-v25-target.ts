import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { parseCompleteTree } from "./runtime-admission-source-successor-v4.ts";
import type { CompleteTree } from "./runtime-admission-source-successor-v4.ts";

// Source26 preparation only: this finite product proof neither publishes a
// required status nor authorizes a ruleset change. Integrate it with the
// existing authenticated source installer, native evidence, and publisher.
export const LOCK_PATH = "tools/renovate-validation/pnpm-lock.yaml";
export const WORKSPACE_PATH = "tools/renovate-validation/pnpm-workspace.yaml";
export const FROZEN_V26_SHA = "c7b84c11ecced276a8e339aa233d845278c8ea48";
export const BOOTSTRAP_SOURCE_SHA = FROZEN_V26_SHA;
export const SOURCE_BOOTSTRAP_IMAGES = Object.freeze([
  { path: LOCK_PATH, blob: "822e84110f87b46576f72fce566469b94f989603", size: 174427 },
  { path: WORKSPACE_PATH, blob: "2071f8a20fe474b01c1abd99cb1e3c1b638d6fd9", size: 354 },
]);
export const TARGET = Object.freeze({
  repository: "agent-teams-ai/.github",
  repositoryId: 1316243981,
  pullRequest: 588,
  pullId: 5743237557,
  headRef: "fix/renovate-glob-security-20261210",
  baseSHA: "c1ada09a3efa5caa42e20a9d28d5d955fa33d600",
  baseTreeSHA: "9b781a3c6e963873f531df580a1215a81140eb42",
  productSHA: "fdd4cbf95dfa5fe66cd12ca93f787e65e20ad2f1",
  productTreeSHA: "0624ef30af56c804dbfedbea341e415aae9ea02d",
  predecessorSHA: "3ded011a2f191694b9ad8bb817ce632420d40ef5",
  predecessorLock: 28868135,
  before: Object.freeze({ sha: "5f871fb8ce045bc048575f7369505bebfa01c94f", size: 174551 }),
  after: Object.freeze({ sha: "f8ea8bad97b2c4e9e95cafd206b3ac6a43fcd841", size: 166518 }),
  workspaceBefore: Object.freeze({ sha: "2071f8a20fe474b01c1abd99cb1e3c1b638d6fd9", size: 354 }),
  workspaceAfter: Object.freeze({ sha: "918254093991b52f01c2204f7506bb4d11168c15", size: 422 }),
  callerBefore: Object.freeze({ sha: "d9171005c76b1071d4ff630ba2c2d5d6ed88459b", size: 828 }),
  prefix: Object.freeze([
    Object.freeze({
      sha: "fdd4cbf95dfa5fe66cd12ca93f787e65e20ad2f1",
      parents: Object.freeze(["c1ada09a3efa5caa42e20a9d28d5d955fa33d600"]),
    }),
  ]),
});

/** Preserve the reviewed product commits and append exactly one caller repin. */
export const INSTALLER_PREFIX = TARGET.prefix;

/** One-time owner-reviewed migration from the frozen V24 admission input set. */
export const MIGRATION_TARGET = Object.freeze({
  repository: "agent-teams-ai/.github",
  repositoryId: 1316243981,
  pullRequest: 584,
  pullId: 5702329597,
  headRef: "docs/strict-agent-navigation-bootstrap-20261208",
  baseSHA: "ced908bed7c4ef6b7f256c057b789f7e2af78c65",
  baseTreeSHA: "60308e5bc8fd2ea3304dedc8c8973711ad31dc9d",
  headSHA: "776b3eee60c9b3b305f280a5041e111318c00c2d",
  headTreeSHA: "540b99cde133c35e52e100aa8e34653c28da93eb",
  commits: 1,
  files: [
    {
      path: "AGENTS.md",
      before: "8de922b69dcb2166b1ced1ed33c9a3561022c815",
      after: "90d9e7fcf9d8a1558c6ac1ca2312cf789e2175fe",
    },
    {
      path: "docs/engineering-quality-standard.md",
      before: "1ce7cdc0387afdff67f80f46466f7f964dd5e108",
      after: "9b6bd4580443fd65b10cc513aee8f5b3bd67e6bd",
    },
    {
      path: "docs/repository-admission.md",
      before: "519a03360cdbdb3ebf6800a63c0c9c3af048d34a",
      after: "adbdbc7bdd37b510a7f2526c84a1ce67a88f26ea",
    },
    {
      path: "scripts/check-repository-admission.test.ts",
      before: "7d3f51062e323c9fc932b63922d82e2089aa79d2",
      after: "8f2d0e301733c012fe1a0faa0ef0383c2a4b3ce1",
    },
    {
      path: "scripts/check-repository-admission.ts",
      before: "7a411a6982fdf90744a83c2714902aa29d4908fe",
      after: "3b2222d51416cc83de3fdedc7cd82f6d7b64d375",
    },
    {
      path: "scripts/repository-bootstrap-observation.test.ts",
      before: "e45ef691f2e0166f5a94c299fdf5d3feed157aed",
      after: "37c88d9dfcca382c9ebdc878b55229f223449d1a",
    },
    {
      path: "templates/agent-teams-repository/CLAUDE.md",
      before: "43c994c2d3617f947bcb5adf1933e21dabe46bb5",
      after: null,
    },
    {
      path: "templates/agent-teams-repository/README.md",
      before: "face0b40726239ac5d26fc776785021fbef70495",
      after: "6d64f904a657ef3a81d7554be9fd3672a5a16676",
    },
    {
      path: "templates/agent-teams-repository/README.template.md",
      before: "0e43da8e61efdb9644b5dfd7827179b99b05f9f4",
      after: "c1c6cd0696baabb6d363318b4ec418b6c94501a0",
    },
    {
      path: "templates/agent-teams-repository/docs/README.template.md",
      before: "274354960c727110ef62116c89c419274c5b7823",
      after: "3a69a8ed6274c1d78f3f29d8159fe02488f94845",
    },
  ],
});
export function assertAdmissionMigration(input: {
  readonly pull: unknown;
  readonly baseTree: unknown;
  readonly headTree: unknown;
  readonly files: readonly unknown[];
}): void {
  const pull = record(input.pull);
  assert.equal(pull.number, MIGRATION_TARGET.pullRequest);
  assert.equal(pull.id, MIGRATION_TARGET.pullId);
  assert.equal(pull.state, "open");
  assert.equal(pull.draft, false);
  assert.equal(pull.commits, MIGRATION_TARGET.commits);
  assert.equal(pull.changed_files, MIGRATION_TARGET.files.length);
  const base = record(pull.base),
    head = record(pull.head);
  assert.equal(base.ref, "main");
  assert.equal(record(base.repo).full_name, MIGRATION_TARGET.repository);
  assert.equal(base.sha, MIGRATION_TARGET.baseSHA);
  assert.equal(head.ref, MIGRATION_TARGET.headRef);
  assert.equal(record(head.repo).full_name, MIGRATION_TARGET.repository);
  assert.equal(head.sha, MIGRATION_TARGET.headSHA);
  const user = record(pull.user);
  assert.equal(user.id, 13103045);
  assert.equal(user.login, "777genius");
  const baseTree = parseCompleteTree(input.baseTree, MIGRATION_TARGET.baseTreeSHA);
  const headTree = parseCompleteTree(input.headTree, MIGRATION_TARGET.headTreeSHA);
  const before = leaves(baseTree),
    after = leaves(headTree);
  const changed = [...new Set([...before.keys(), ...after.keys()])].filter((path) => {
    const left = before.get(path),
      right = after.get(path);
    return left?.sha !== right?.sha || left?.mode !== right?.mode || left?.type !== right?.type;
  });
  assert.deepEqual(
    changed.toSorted((left, right) => left.localeCompare(right)),
    MIGRATION_TARGET.files
      .map((file) => file.path)
      .toSorted((left, right) => left.localeCompare(right)),
  );
  for (const file of MIGRATION_TARGET.files) {
    const left = before.get(file.path),
      right = after.get(file.path);
    assert.equal(left?.sha ?? null, file.before);
    assert.equal(right?.sha ?? null, file.after);
    if (left !== undefined) {
      assert.ok(left.type === "blob" && left.mode === "100644");
    }
    if (right !== undefined) {
      assert.ok(right.type === "blob" && right.mode === "100644");
    }
  }
  const actualFiles = input.files
    .map((value) => {
      const file = record(value);
      return { path: String(file.filename), status: String(file.status) };
    })
    .toSorted((left, right) => left.path.localeCompare(right.path));
  const expectedFiles = MIGRATION_TARGET.files
    .map((file) => ({
      path: file.path,
      status: file.before === null ? "added" : file.after === null ? "removed" : "modified",
    }))
    .toSorted((left, right) => left.path.localeCompare(right.path));
  assert.deepEqual(actualFiles, expectedFiles);
}
function record(value: unknown): Record<string, unknown> {
  assert.ok(value !== null && typeof value === "object" && !Array.isArray(value));
  return Object.fromEntries(Object.entries(value));
}

type CommitImage = Readonly<{ sha: string; parents: readonly string[] }>;

export interface ReviewedLockProduct {
  readonly baseRevision: string;
  readonly productRevision: string;
  readonly baseTree: unknown;
  readonly productTree: unknown;
  readonly prefix: readonly CommitImage[];
  readonly beforeBytes: Buffer;
  readonly afterBytes: Buffer;
  readonly workspaceBeforeBytes: Buffer;
  readonly workspaceAfterBytes: Buffer;
}

function gitBlob(bytes: Buffer): string {
  return createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
}

function leaves(tree: CompleteTree) {
  return new Map([...tree.entries].filter(([, entry]) => entry.type !== "tree"));
}

function assertImage(
  tree: CompleteTree,
  path: string,
  expected: Readonly<{ sha: string; size: number }>,
  bytes: Buffer,
) {
  const image = tree.entries.get(path);
  assert.deepEqual(image, { path, mode: "100644", type: "blob", ...expected });
  assert.equal(bytes.length, expected.size, "Dependency input byte length differs");
  assert.equal(gitBlob(bytes), expected.sha, "Dependency input bytes differ from Git blob");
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
  assert.deepEqual(
    changed.toSorted(),
    [LOCK_PATH, WORKSPACE_PATH].toSorted(),
    "Unexpected product Git leaf",
  );
  assertImage(base, LOCK_PATH, TARGET.before, input.beforeBytes);
  assertImage(product, LOCK_PATH, TARGET.after, input.afterBytes);
  assertImage(base, WORKSPACE_PATH, TARGET.workspaceBefore, input.workspaceBeforeBytes);
  assertImage(product, WORKSPACE_PATH, TARGET.workspaceAfter, input.workspaceAfterBytes);
}

export const CALLER_PATH = ".github/workflows/runtime-admission-source-successor-v26-caller.yml";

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
        name: "Trusted Runtime and Admission Source Successor V26",
        on: {
          pull_request_target: {
            branches: ["main"],
            types: ["opened", "synchronize", "reopened", "edited"],
          },
        },
        concurrency: {
          group:
            "runtime-admission-v26-${{ github.workflow }}-${{ github.event.pull_request.number }}-${{ github.event.action == 'edited' && !github.event.changes.base && (github.event.changes.title || github.event.changes.body) && 'metadata' || 'qualification' }}",
          "cancel-in-progress": true,
        },
        permissions,
        jobs: {
          source: {
            if: "${{ github.event.action != 'edited' || github.event.changes.base || !(github.event.changes.title || github.event.changes.body) }}",
            uses:
              TARGET.repository +
              "/.github/workflows/runtime-admission-source-successor-v26.yml@" +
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

/** Exact repinned F tree: the reviewed D product plus the r3 generated caller only.
 * The source/run/owner and native evidence must still be authenticated by
 * the source provider; this pure check is not itself publication authority.
 */
export function assertReviewedLockInstaller(input: ReviewedLockInstaller): void {
  assertReviewedLockProduct(input);
  assert.match(input.finalRevision, /^(?!0{40}$)[a-f0-9]{40}$/u);
  assert.notEqual(input.finalRevision, TARGET.productSHA);
  assert.ok(!INSTALLER_PREFIX.some((row) => row.sha === input.finalRevision));
  assert.deepEqual(
    input.commits,
    [...INSTALLER_PREFIX, { sha: input.finalRevision, parents: [INSTALLER_PREFIX.at(-1)!.sha] }],
    "Installer must preserve the published prefix and append exactly one caller-only repin",
  );
  const product = parseCompleteTree(input.productTree, TARGET.productTreeSHA);
  const final = parseCompleteTree(input.finalTree, input.finalTreeSHA);
  assert.deepEqual(product.entries.get(CALLER_PATH), {
    path: CALLER_PATH,
    mode: "100644",
    type: "blob",
    ...TARGET.callerBefore,
  });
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
  {
    path: WORKSPACE_PATH,
    before: { blob: TARGET.workspaceBefore.sha, size: TARGET.workspaceBefore.size },
    after: { blob: TARGET.workspaceAfter.sha, size: TARGET.workspaceAfter.size },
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
    blob: "f7cd2ccd83ee85cb7860637ed05f5f206aa85def",
    size: 10349,
  },
  {
    path: "scripts/check-quality-scope.mjs",
    blob: "4270080f9e855d001a36288e204bbed85fc681b0",
    size: 49660,
  },
  {
    path: "scripts/check-quality-scope.test.mjs",
    blob: "c345e8d72b5e3af257bf8da64fb48ab602a6bc83",
    size: 40373,
  },
  {
    path: "scripts/read-docs-portable-authority-r322.test.mjs",
    blob: "035e67ae06fedd7c87b6a0a98f2dbf8e1e2f8080",
    size: 43174,
  },
  {
    path: "toolchain.config.json",
    blob: "f03f79da3cd54594edb5fc99cb10b95b9fce6aa1",
    size: 25385,
  },
  {
    path: "tsconfig.tooling.json",
    blob: "7f1dea5afb20f2a245a67d164ca0c06719316646",
    size: 8227,
  },
] as const;
export const PREINSTALL_CONTROLS = [
  {
    ref: "refs/heads/qualification/runtime-admission-positive-v26",
    path: "README.md",
    suffix: "\n<!-- Source26 preinstallation positive control. -->\n",
    before: {
      blob: "26a681f9956a37b19198f5a0b594ce045a553293",
      size: 9396,
    },
    after: {
      blob: "be1aab956eb71861a4ca561ef79c6b7dc4fd0ddb",
      size: 9449,
    },
  },
  {
    ref: "refs/heads/qualification/runtime-admission-runtime-negative-v26",
    path: "scripts/compiler-floor.ts",
    suffix: "\n// Source26 preinstallation runtime-negative control.\n",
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
    ref: "refs/heads/qualification/runtime-admission-admission-negative-v26",
    path: "scripts/docs-b304-policy-transition.ts",
    suffix: "\n// Source26 preinstallation admission-negative control.\n",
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
