import assert from "node:assert/strict";

// Finite source preparation for independently reviewed policy 3.2 support in PR491.
// The binding records the actual provider head, base, trees, complete file
// tuples and commit census. It contains no Cohort registration, consumer
// selection or activation authority.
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

// Restricted to the actual source-only PR491.
export const FINITE_PULL = Object.freeze({
  repository: "agent-teams-ai/.github",
  repositoryId: 1316243981,
  pullRequest: 491,
  pullId: 5549335465,
  headRef: "wip/docs-policy32-support-20261129",
} as const);
export const REQUIRED_ATOMIC_PATHS = Object.freeze([
  ".github/workflows/docs-protocol-check.yml",
  "docs/decisions/0020-bounded-docs-policy32-pnpm.md",
  "docs/decisions/README.md",
  "docs/engineering-quality.md",
  "docs/governance/docs-gen3-current-policy-mapping.md",
  "governance/docs-qualified-cohorts.schema.json",
  "scripts/check-community-files.mjs",
  "scripts/check-community-files.test.mjs",
  "scripts/docs-cohort-v2.test.mjs",
  "scripts/docs-managed-runtime-policy.test.ts",
  "scripts/docs-managed-runtime-policy.ts",
  "scripts/verify-docs-consumer-gate.mjs",
  "scripts/verify-docs-consumer-gate.test.mjs",
]);
export const PRESERVED_HISTORICAL_PATHS = Object.freeze([
  "governance/docs-b304-registry-recovery.json",
  "governance/evidence/docs-b304-registry-recovery/runtime-20261126.json",
  "scripts/docs-b304-registry-incident.ts",
  "scripts/docs-b304-recovery-staging.ts",
  "scripts/docs-legacy-admission-recovery.mjs",
  "governance/docs-b304-policy-transition.json",
  "governance/docs-qualified-cohorts.json",
  "governance/docs-protocol-policy-v2.json",
  "governance/docs-protocol-exceptions.json",
]);

// BEGIN OBSERVED FINITE TARGET BINDING
export const TARGET: BoundFiniteTarget | null = {
  target: {
    repository: "agent-teams-ai/.github",
    repositoryId: 1316243981,
    pullRequest: 491,
    pullId: 5549335465,
    headRef: "wip/docs-policy32-support-20261129",
    baseSHA: "14a30449f4dc9736fd680b62aa3ea86567cc10e5",
    headSHA: "f9a65b99cfa05e1d97b68cf0f24a6cfb8c3ea633",
    baseTreeSHA: "a07e51c4568f0c3fce7801cce9cc2801c2d1225e",
    headTreeSHA: "38613dc461ffa62f97137bf6eab269ed8c28cd6d",
    commits: 1,
  },
  tuple: [
    [
      ".github/workflows/docs-protocol-check.yml",
      "714af12998ef140dd55a2ec3057f67775586cfd7",
      "e28bc70124a83f279275d827d3a11e7bc14d2388",
    ],
    [
      "docs/decisions/0020-bounded-docs-policy32-pnpm.md",
      null,
      "7c984e9c7d6128ba1b8699ea25eae9d85650a2ac",
    ],
    [
      "docs/decisions/README.md",
      "2106f457b22a9cd53cd6c2ccbe82c5d1ec28735a",
      "060416a7b71fc2be58a4d92fccfd1fdc37b1519e",
    ],
    [
      "docs/engineering-quality.md",
      "b99083fb1a1ff660879a97d3dc788c33935272c8",
      "45fae6763a25fede50720876df7a4c9fb5674040",
    ],
    [
      "docs/governance/docs-gen3-current-policy-mapping.md",
      "ea5259846430568c376b6569044a6dcfbe7e6383",
      "0be5d5450c33771ec2020a2f896ea3b288bd3dc0",
    ],
    [
      "governance/docs-qualified-cohorts.schema.json",
      "4ff09c8d88b01798dc1aa650a8e92a33d3b83e8d",
      "d28a003c629e493f0e361842da071dda77b8b7f6",
    ],
    [
      "scripts/check-community-files.mjs",
      "69d1c284e4f821a15c707bd7c559fa345eb28127",
      "4cb734c0354eee3a6b60df8f894d0ead0b394c89",
    ],
    [
      "scripts/check-community-files.test.mjs",
      "44e6400728b0c5ac68c4704d0dae5949e97c5d57",
      "f4006d187d08b772fb3a1e7929677e69005653ee",
    ],
    [
      "scripts/docs-cohort-v2.test.mjs",
      "1b3f5d4b6dafe2c9a6cf8f282a5930bcdf1681e6",
      "f5df51ad027ae786934168471e812a2ee6edeee5",
    ],
    [
      "scripts/docs-managed-runtime-policy.test.ts",
      "5b4dd3ba18a935c3d95768adf450aed6655ba160",
      "017fb7ca3c42c08e356da0d1f2741732f355025a",
    ],
    [
      "scripts/docs-managed-runtime-policy.ts",
      "78952c0e45290d00be8a2a89c150496435620f18",
      "ca4886e31035611ca7a32521c40c141ff6aab114",
    ],
    [
      "scripts/verify-docs-consumer-gate.mjs",
      "efcc1ae738d2fa603aea6ca06ffd32f2e3000717",
      "cf62787cee26ea3bda5cb18cc297d1bd09663d63",
    ],
    [
      "scripts/verify-docs-consumer-gate.test.mjs",
      "1720cb51da26b4ddfc1f14b855f81cfdfceb8f90",
      "437f44dc5826167ed2cabf05eb225af6aee1250f",
    ],
  ],
  commits: ["f9a65b99cfa05e1d97b68cf0f24a6cfb8c3ea633"],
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
    throw new Error("Composite v13 target is unbound; collection and publication are forbidden.");
  }
  assertFiniteTargetBinding(binding);
  return binding;
}
