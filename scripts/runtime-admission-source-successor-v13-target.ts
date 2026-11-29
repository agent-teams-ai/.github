import assert from "node:assert/strict";

// Finite source preparation for PR486. No target is asserted before the
// corrected producer cohort and final independently reviewed source exist.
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

// Restricted to actual PR486. Final commit/tree/diff/commit census remain unbound.
export const FINITE_PULL = Object.freeze({
  repository: "agent-teams-ai/.github",
  repositoryId: 1316243981,
  pullRequest: 486,
  pullId: 5545541520,
  headRef: "fix/docs-b304-policy-transition",
} as const);
export const INERT_B304_AUTHORITY = Object.freeze({
  path: "governance/docs-b304-policy-transition.json",
  blob: "b70424ec18414180891632d06e0d2eba5893d558",
});
export const REQUIRED_ATOMIC_PATHS = Object.freeze([
  ".github/workflows/docs-admission-evidence.yml",
  "governance/docs-b304-policy-transition.json",
  "scripts/docs-b304-policy-transition.ts",
  "scripts/docs-b304-policy-transition.test.ts",
  "scripts/docs-b304-policy-types.ts",
  "scripts/docs-b304-policy-fixtures.ts",
  "scripts/verify-docs-admission-change.mjs",
  "scripts/verify-docs-cohort-evidence.mjs",
]);
export const PRESERVED_HISTORICAL_PATHS = Object.freeze([
  "governance/docs-b304-registry-recovery.json",
  "governance/evidence/docs-b304-registry-recovery/runtime-20261126.json",
  "scripts/docs-b304-registry-incident.ts",
  "scripts/docs-b304-recovery-staging.ts",
  "scripts/docs-legacy-admission-recovery.mjs",
]);

// BEGIN OBSERVED FINITE TARGET BINDING
export const TARGET: BoundFiniteTarget | null = null;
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
  assert.ok(tuple.length >= REQUIRED_ATOMIC_PATHS.length && tuple.length <= 3000);
  const images = new Map<string, unknown[]>();
  for (const raw of tuple) {
    const entry = list(raw);
    assert.equal(entry.length, 3);
    assertFinitePath(entry[0]);
    assert.ok(!images.has(entry[0]), "Duplicate finite path");
    assert.ok(
      !PRESERVED_HISTORICAL_PATHS.includes(entry[0]) &&
        !entry[0].includes("runtime-admission-source-successor-") &&
        !entry[0].includes("docs-quality-source-successor-"),
      "The functional target must preserve historical owners and exclude source machinery",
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
  assert.deepEqual(
    images.get(INERT_B304_AUTHORITY.path),
    [INERT_B304_AUTHORITY.path, null, INERT_B304_AUTHORITY.blob],
    "The source leg may only add the exact inert-null policy authority",
  );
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
