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
  baseSHA: "e262b472cac181a8ca76640d56e0b4c0cebe85a5",
  baseTreeSHA: "9e93cc5a8bb0b5843e743b564df3ff2ab64a882d",
  productSHA: "6222f8b57283b89eca1b62bc76272ff2e6d0aeb0",
  productTreeSHA: "0411d532751716b3a11b6f7231e0c8a43c7f620c",
  predecessorSHA: "3ded011a2f191694b9ad8bb817ce632420d40ef5",
  predecessorLock: 28868135,
  before: Object.freeze({ sha: "822e84110f87b46576f72fce566469b94f989603", size: 174427 }),
  after: Object.freeze({ sha: "864824ea8b34da9b9dac256bb1a0c7406d9fb678", size: 173894 }),
  prefix: Object.freeze([
    Object.freeze({
      sha: "6222f8b57283b89eca1b62bc76272ff2e6d0aeb0",
      parents: Object.freeze(["e262b472cac181a8ca76640d56e0b4c0cebe85a5"]),
    }),
  ]),
});

/** One-time owner-reviewed migration from the frozen V24 admission input set. */
export const MIGRATION_TARGET = Object.freeze({
  repository: "agent-teams-ai/.github",
  repositoryId: 1316243981,
  pullRequest: 584,
  pullId: 5702329597,
  headRef: "docs/strict-agent-navigation-bootstrap-20261208",
  baseSHA: "e262b472cac181a8ca76640d56e0b4c0cebe85a5",
  baseTreeSHA: "9e93cc5a8bb0b5843e743b564df3ff2ab64a882d",
  headSHA: "92b90c82858f5b77926b7147b06dbc44db945a20",
  headTreeSHA: "bb81681afd38fb4954fb42ce9dfca03977403644",
  mergeBaseSHA: "2252657626bd4385533fdc14524c4ac0b85e60b5",
  commits: 16,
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
      after: "ced74cb0343f917df845e9b7c11fd1db4fb2acfc",
    },
    {
      path: "scripts/check-repository-admission.test.ts",
      before: "7d3f51062e323c9fc932b63922d82e2089aa79d2",
      after: "7aded4ebb774759a8cc970e03bcc8413e694d4f6",
    },
    {
      path: "scripts/check-repository-admission.ts",
      before: "7a411a6982fdf90744a83c2714902aa29d4908fe",
      after: "889387dbd4ab690bc6e0c8ca7e6572c2337f3370",
    },
    {
      path: "scripts/repository-bootstrap-observation.test.ts",
      before: "e45ef691f2e0166f5a94c299fdf5d3feed157aed",
      after: "e1aa3cd9e86634b042aac6eca495381c66012cb2",
    },
    {
      path: "templates/agent-teams-repository/CLAUDE.md",
      before: "43c994c2d3617f947bcb5adf1933e21dabe46bb5",
      after: null,
    },
    {
      path: "templates/agent-teams-repository/README.md",
      before: "face0b40726239ac5d26fc776785021fbef70495",
      after: "c67d8c5d0baa8a54194071d0a436669657f372f4",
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
    blob: "df5b9a5e0a1076c6921b1231d853822d28ffa9bd",
    size: 3554,
  },
  {
    path: "scripts/check-quality-scope.mjs",
    blob: "3dfc9aad805f95f9a521c0891ae5da12acbb8c20",
    size: 32231,
  },
  {
    path: "scripts/check-quality-scope.test.mjs",
    blob: "b961fccc920144d0933aa142b743dc27746768f1",
    size: 33661,
  },
  {
    path: "scripts/read-docs-portable-authority-r322.test.mjs",
    blob: "2145bb29bea9f2d9c8ed1e71ded2631d62e63bb3",
    size: 37055,
  },
  {
    path: "toolchain.config.json",
    blob: "36c055c96320febf19fbbb8505bbe498f2a8a823",
    size: 9758,
  },
  {
    path: "tsconfig.tooling.json",
    blob: "68f35dc590e0d97eaaad339ba9b0f3c76a341d29",
    size: 2035,
  },
] as const;
export const PREINSTALL_CONTROLS = [
  {
    ref: "refs/heads/qualification/runtime-admission-positive-v25",
    path: "README.md",
    suffix: "\n<!-- Source25 preinstallation positive control. -->\n",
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
