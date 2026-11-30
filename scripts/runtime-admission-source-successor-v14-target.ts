import assert from "node:assert/strict";

// Finite source preparation for independently reviewed Orchestrator-v6 policy transition PR498.
// The binding records the actual provider head, base, trees, complete file
// tuples and commit census. The registry and consumer policy stay unchanged; the four B304 grant slots are null.
export interface FiniteTarget {
  readonly repository: "agent-teams-ai/.github";
  readonly repositoryId: 1316243981;
  readonly pullRequest: number;
  readonly pullId: number;
  readonly headRef: string;
  readonly baseSHA: string;
  readonly headSHA: string;
  readonly baseTreeSHA: string;
  readonly headTreeSHA: string;
  readonly commits: number;
}
export type FiniteFileTuple = readonly [path: string, before: string | null, after: string];
export interface BoundFiniteTarget {
  readonly target: FiniteTarget;
  readonly tuple: readonly FiniteFileTuple[];
  readonly commits: readonly string[];
}

// Restricted to the reviewed PR498 only, without an active grant.
export const FINITE_PULL = Object.freeze({
  repository: "agent-teams-ai/.github",
  repositoryId: 1316243981,
  pullRequest: 498,
  pullId: 5556584658,
  headRef: "fix/docs-b304-policy-orchestrator-v6-20261129-1d71",
} as const);
export const REQUIRED_ATOMIC_PATHS = Object.freeze([
  ".github/workflows/docs-admission-evidence.yml",
  "docs/development/docs-b304-policy-transition-wip.md",
  "docs/engineering-quality-profile.json",
  "docs/engineering-quality.md",
  "governance/docs-b304-policy-transition.json",
  "scripts/check-quality-scope.mjs",
  "scripts/check-quality-scope.test.mjs",
  "scripts/docs-admission-workflow.test.mjs",
  "scripts/docs-b304-policy-fixtures.ts",
  "scripts/docs-b304-policy-transition.test.ts",
  "scripts/docs-b304-policy-transition.ts",
  "scripts/docs-b304-policy-types.ts",
  "scripts/fixtures/docs-b304-policy-transition/capture-manifest.json",
  "scripts/fixtures/docs-b304-policy-transition/README.md",
  "scripts/fixtures/docs-b304-policy-transition/runtime-aggregate.log.gz",
  "scripts/fixtures/docs-b304-policy-transition/runtime-authorize.log.gz",
  "scripts/fixtures/docs-b304-policy-transition/runtime-jobs.json.gz",
  "scripts/fixtures/docs-b304-policy-transition/runtime-nightly-aggregate.log.gz",
  "scripts/fixtures/docs-b304-policy-transition/runtime-nightly-authorize.log.gz",
  "scripts/fixtures/docs-b304-policy-transition/runtime-nightly-provider.json.gz",
  "scripts/fixtures/docs-b304-policy-transition/runtime-nightly-qualification.log.gz",
  "scripts/fixtures/docs-b304-policy-transition/runtime-provider.json.gz",
  "scripts/fixtures/docs-b304-policy-transition/runtime-qualification.log.gz",
  "scripts/fixtures/docs-b304-policy-transition/runtime-source-files.json.gz",
  "scripts/fixtures/docs-b304-policy-transition/token-aggregate.log.gz",
  "scripts/fixtures/docs-b304-policy-transition/token-authorize.log.gz",
  "scripts/fixtures/docs-b304-policy-transition/token-jobs.json.gz",
  "scripts/fixtures/docs-b304-policy-transition/token-provider.json.gz",
  "scripts/fixtures/docs-b304-policy-transition/token-qualification.log.gz",
  "scripts/fixtures/docs-b304-policy-transition/token-source-files.json.gz",
  "scripts/read-docs-portable-authority-r322.test.mjs",
  "scripts/verify-docs-admission-change.mjs",
  "scripts/verify-docs-cohort-evidence.mjs",
  "toolchain.config.json",
  "tsconfig.tooling.json",
]);
export const PRESERVED_HISTORICAL_PATHS = Object.freeze([
  "governance/docs-b304-registry-recovery.json",
  "governance/evidence/docs-b304-registry-recovery/runtime-20261126.json",
  "scripts/docs-b304-registry-incident.ts",
  "scripts/docs-b304-recovery-staging.ts",
  "scripts/docs-legacy-admission-recovery.mjs",
  "governance/docs-qualified-cohorts.json",
  "governance/docs-protocol-policy-v2.json",
  "governance/docs-protocol-exceptions.json",
]);

// BEGIN OBSERVED FINITE TARGET BINDING
// Prospective current-base candidate, not the live PR498 head. Provider intake must reject until the exact live PR matches this tuple.
// Includes the exact inert four-null B304 policy record and no active grant.
export const TARGET: BoundFiniteTarget | null = {
  target: {
    repository: "agent-teams-ai/.github",
    repositoryId: 1316243981,
    pullRequest: 498,
    pullId: 5556584658,
    headRef: "fix/docs-b304-policy-orchestrator-v6-20261129-1d71",
    baseSHA: "6621fe57f25f4fbb44afb81733b6edaba2495832",
    headSHA: "f27d420a5908b9f38d9fad1e42928be532baa588",
    baseTreeSHA: "470d0867396ea24c13fd46a992039f7ead6ad911",
    headTreeSHA: "e2f7e800fc55f1507bfe3fff7d7dcf54b4d15465",
    commits: 1,
  },
  tuple: [
    [
      ".github/workflows/docs-admission-evidence.yml",
      "aa6570aa02f19c34085f2e05dc2934514fe9ebd5",
      "b86459dddde58b4a55d55e329811b09fb8234ee0",
    ],
    [
      "docs/development/docs-b304-policy-transition-wip.md",
      null,
      "bfeadc9c4a358333d21bf3ea74a5368f9b18bd5e",
    ],
    [
      "docs/engineering-quality-profile.json",
      "0ef4543c714e948d8447eb656cbb45b7942a5abc",
      "41e75d3d5e7862aca1ad8b1285b725f259634cbe",
    ],
    [
      "docs/engineering-quality.md",
      "45fae6763a25fede50720876df7a4c9fb5674040",
      "a5e5b20695623cb97e880d417b8179069af787d2",
    ],
    [
      "governance/docs-b304-policy-transition.json",
      null,
      "4549f390eaaae82984223dfc2dd26852fddbf149",
    ],
    [
      "scripts/check-quality-scope.mjs",
      "f28b1ed946ef186862206a2c6ee8740c7be8a5e5",
      "c6d41a2b4fcc4d72819bdb1be435dd6eb539e3e2",
    ],
    [
      "scripts/check-quality-scope.test.mjs",
      "f3bfc6a83dedf494789deab2a46193e5a5a61f03",
      "4220de250301cadaebce3c234006ed9df695435f",
    ],
    [
      "scripts/docs-admission-workflow.test.mjs",
      "fb272c2f9ebd5d0c99c20fa2579b06c9029759c7",
      "8d47f778ee5a3eeb195beec220dee8ca3ab34f19",
    ],
    ["scripts/docs-b304-policy-fixtures.ts", null, "c4c85ecc2fff29fb3444012e8ddd15febd1e1809"],
    [
      "scripts/docs-b304-policy-transition.test.ts",
      null,
      "23087b056de4a13fd13ff9c7c276d968d0c346d6",
    ],
    ["scripts/docs-b304-policy-transition.ts", null, "aaf5fcdb4c14d6b9f00594d68c4daa26c10309c7"],
    ["scripts/docs-b304-policy-types.ts", null, "1dceda29359bc3a4a1f054910f7dfd4c703b0769"],
    [
      "scripts/fixtures/docs-b304-policy-transition/capture-manifest.json",
      null,
      "d7b4735223012053d1715b978ca8267df3ea3cb7",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/README.md",
      null,
      "6045255bc59c949855795779115d49d06fdc6a71",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/runtime-aggregate.log.gz",
      null,
      "824198c9d99ccfa55d938b0ea67810cf1f0ad593",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/runtime-authorize.log.gz",
      null,
      "4e2fa848d3ef71dd2b91b0ea091ce70537a4e559",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/runtime-jobs.json.gz",
      null,
      "315f1b3a1bd48362e0f317be6a47e6e60b678fba",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/runtime-nightly-aggregate.log.gz",
      null,
      "635576c917bacf1e1b015d703934a14748ce2ebc",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/runtime-nightly-authorize.log.gz",
      null,
      "c063b4133ed637b9312d9895728dbd15be1ef5b3",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/runtime-nightly-provider.json.gz",
      null,
      "2e1d43f38d532dfcf274c2b6ccb6467c051c08d3",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/runtime-nightly-qualification.log.gz",
      null,
      "70805fc2182664ca9f9e53ff30644d433bc4c312",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/runtime-provider.json.gz",
      null,
      "4a690862bc574af9d85bacf36b8bbd39109984f4",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/runtime-qualification.log.gz",
      null,
      "e30b8c8d940821172cdd4325510c0f261f3233a0",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/runtime-source-files.json.gz",
      null,
      "85f945ea69818adc3d6df2c50d4cbf626a4ca707",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/token-aggregate.log.gz",
      null,
      "e3cf9eabf4d8b831954fdc2daca2d9eea4abe24f",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/token-authorize.log.gz",
      null,
      "e8cf5404d7ffedb43b88b07bf1ffb9bf4c6df22f",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/token-jobs.json.gz",
      null,
      "1ff55e024a2a52b7e7696d30e3a9ab02be5a5d26",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/token-provider.json.gz",
      null,
      "6b43da8cfc9e9142445ebf98ae3e11992169312b",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/token-qualification.log.gz",
      null,
      "6a5924d756dba6c6e0f9fe1daabbec3c6474c478",
    ],
    [
      "scripts/fixtures/docs-b304-policy-transition/token-source-files.json.gz",
      null,
      "704f6a37aaf471019c173e2ea5b93de57760058d",
    ],
    [
      "scripts/read-docs-portable-authority-r322.test.mjs",
      "4c989cb9d409b4b896ac5776818e65e9fe9820bd",
      "e1f9bd388fb599471db7b8cc40d80f1263e495a2",
    ],
    [
      "scripts/verify-docs-admission-change.mjs",
      "109ca56d41ceba6c24fd056fee68cc518abd43e7",
      "60b8127eaf10bfdabca2f10982fa9530a46f6916",
    ],
    [
      "scripts/verify-docs-cohort-evidence.mjs",
      "f7e3d76923ad7c853f568c8a5f6dc4da6b8ce32c",
      "7803ff3cf787b2081b5ff9b4063755df63da5e3c",
    ],
    [
      "toolchain.config.json",
      "904d00f10d4b254b9dccf2ea93466da407665f2a",
      "4382281e58962eb7b90b715c208953aa9b3c9466",
    ],
    [
      "tsconfig.tooling.json",
      "b60690407479bf65e96a53615132ce8c223593e4",
      "5353177139a1fa9ff782f6388ac9786af2d5e71f",
    ],
  ],
  commits: ["f27d420a5908b9f38d9fad1e42928be532baa588"],
};
// END OBSERVED FINITE TARGET BINDING

type Mapping = Record<string, unknown>;
const isMapping = (value: unknown): value is Mapping =>
  value !== null && typeof value === "object" && !Array.isArray(value);
function object(value: unknown): Mapping {
  assert.ok(isMapping(value), "Finite target must be a mapping");
  return value;
}
function list(value: unknown): unknown[] {
  assert.ok(Array.isArray(value), "Finite target list required");
  return value;
}
const oid = /^(?!0{40}$)[0-9a-f]{40}$/u;
function sha(value: unknown): void {
  assert.ok(typeof value === "string" && oid.test(value), "Unbound finite Git identity");
}
function assertFinitePath(value: unknown): asserts value is string {
  assert.ok(
    typeof value === "string" &&
      value.length > 0 &&
      value.length <= 4096 &&
      !value.includes("\\") &&
      !/\p{Cc}/u.test(value) &&
      value.split("/").every((part) => part !== "" && part !== "." && part !== ".."),
    "Canonical finite source path required",
  );
}
export function assertFiniteTargetBinding(value: unknown): asserts value is BoundFiniteTarget {
  const binding = object(value),
    target = object(binding["target"]);
  assert.deepEqual(Object.keys(binding).toSorted(), ["commits", "target", "tuple"]);
  assert.deepEqual(
    Object.keys(target).toSorted(),
    [
      "repository",
      "repositoryId",
      "pullRequest",
      "pullId",
      "headRef",
      "baseSHA",
      "headSHA",
      "baseTreeSHA",
      "headTreeSHA",
      "commits",
    ].toSorted(),
  );
  for (const [key, expected] of Object.entries(FINITE_PULL)) {
    assert.equal(target[key], expected, "Finite policy PR identity drift: " + key);
  }
  for (const key of ["pullRequest", "pullId", "commits"]) {
    assert.ok(Number.isSafeInteger(target[key]) && Number(target[key]) > 0);
  }
  assert.ok(Number(target["commits"]) <= 250);
  assert.equal(target["commits"], 1, "The source-support target has exactly one reviewed commit");
  assert.ok(
    typeof target["headRef"] === "string" &&
      target["headRef"].length > 0 &&
      target["headRef"] !== "main" &&
      !/[\s\p{Cc}]/u.test(target["headRef"]),
    "Real same-repository operation head ref required",
  );
  for (const key of ["baseSHA", "headSHA", "baseTreeSHA", "headTreeSHA"]) {
    sha(target[key]);
  }
  assert.notEqual(target["baseSHA"], target["headSHA"]);
  assert.notEqual(target["baseTreeSHA"], target["headTreeSHA"]);

  const tuple = list(binding["tuple"]);
  assert.equal(
    tuple.length,
    REQUIRED_ATOMIC_PATHS.length,
    "Complete source-support path census required",
  );
  const images = new Map<string, unknown[]>();
  for (const raw of tuple) {
    const entry = list(raw);
    assert.equal(entry.length, 3);
    assertFinitePath(entry[0]);
    assert.ok(!images.has(entry[0]), "Duplicate finite path");
    assert.ok(
      REQUIRED_ATOMIC_PATHS.includes(entry[0]),
      "Path is outside the exact policy 3.2 source-support target",
    );
    assert.ok(
      !PRESERVED_HISTORICAL_PATHS.includes(entry[0]) &&
        !entry[0].includes("runtime-admission-source-successor-") &&
        !entry[0].includes("docs-quality-source-successor-"),
      "The source-support target must preserve authority data and exclude source machinery",
    );
    if (entry[1] !== null) {
      sha(entry[1]);
    }
    sha(entry[2]);
    assert.notEqual(entry[1], entry[2], "Unchanged finite tuple member");
    images.set(entry[0], entry);
  }
  for (const required of REQUIRED_ATOMIC_PATHS) {
    assert.ok(images.has(required), "Incomplete atomic source target: " + required);
  }
  const commits = list(binding["commits"]);
  assert.equal(commits.length, target["commits"]);
  assert.equal(new Set(commits).size, commits.length);
  for (const commit of commits) {
    sha(commit);
  }
  assert.deepEqual(
    commits,
    commits.toSorted((left, right) =>
      String(left) < String(right) ? -1 : String(left) > String(right) ? 1 : 0,
    ),
    "Canonical complete commit census required",
  );
  assert.ok(commits.includes(target["headSHA"]), "Exact head absent from finite commit census");
}

export function requireTargetBinding(binding: unknown = TARGET): BoundFiniteTarget {
  if (binding === null) {
    throw new Error("Composite v14 target is unbound; preparation and publication are forbidden.");
  }
  assertFiniteTargetBinding(binding);
  return binding;
}

/** For actual provider intake, structure alone is not sufficient to authorize a different tuple. */
export function assertExactReviewedBinding(value: unknown): asserts value is BoundFiniteTarget {
  assertFiniteTargetBinding(value);
  assert.deepEqual(
    value,
    TARGET,
    "Only exact PR498 head/base/commit and 35 immutable image tuples may be used",
  );
}
