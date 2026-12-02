import assert from "node:assert/strict";
import {
  requireTargetBinding as requirePredecessorBinding,
  type BoundFiniteTarget as PredecessorBinding,
} from "./runtime-admission-source-successor-v16-target.ts";
export { REQUIRED_ATOMIC_PATHS } from "./runtime-admission-source-successor-v16-target.ts";

export interface CommitParents {
  readonly sha: string;
  readonly parents: readonly string[];
}
export interface BoundFiniteTarget extends PredecessorBinding {
  readonly commitParents: readonly CommitParents[];
}

// The immutable V16 and V14 targets and singleton validators remain unchanged.
// V17 admits only the same 35 images after the observed ordinary main carry of
// the accepted ecosystem-vision document into PR501.
const predecessor = requirePredecessorBinding();

// BEGIN OBSERVED FINITE TARGET BINDING
export const TARGET: BoundFiniteTarget | null = {
  target: {
    ...predecessor.target,
    baseSHA: "8e7fa4dbd6d5c423a45c19f5d1f50e0f4159236d",
    headSHA: "947de11d01601ed974f12312abbc49de89e734b7",
    baseTreeSHA: "36c0b4ccd1cbacc32d9142f4377d2cce5a832042",
    headTreeSHA: "5e730ab2e1fc274b5459635bad1e08755625c162",
    commits: 3,
  },
  tuple: predecessor.tuple,
  commits: [
    "77bdf8a39a80c1b090e3f3bfaf82efc0fe58f4db",
    "947de11d01601ed974f12312abbc49de89e734b7",
    "f27d420a5908b9f38d9fad1e42928be532baa588",
  ],
  commitParents: [
    {
      sha: "77bdf8a39a80c1b090e3f3bfaf82efc0fe58f4db",
      parents: [
        "f27d420a5908b9f38d9fad1e42928be532baa588",
        "5a6f97e4caac1bf16ef6360298ed0047be10ece5",
      ],
    },
    {
      sha: "947de11d01601ed974f12312abbc49de89e734b7",
      parents: [
        "77bdf8a39a80c1b090e3f3bfaf82efc0fe58f4db",
        "8e7fa4dbd6d5c423a45c19f5d1f50e0f4159236d",
      ],
    },
    {
      sha: "f27d420a5908b9f38d9fad1e42928be532baa588",
      parents: ["6621fe57f25f4fbb44afb81733b6edaba2495832"],
    },
  ],
};
// END OBSERVED FINITE TARGET BINDING

/** The complete source-owned value is the sole accepted binding. */
export function assertExactReviewedBinding(value: unknown): asserts value is BoundFiniteTarget {
  assert.ok(TARGET !== null, "Composite v17 target is unbound; hosted effects are forbidden.");
  assert.deepEqual(
    value,
    TARGET,
    "Only exact current-base PR501 head, 35 images and complete commit/parent census are allowed",
  );
}

export function requireTargetBinding(binding: unknown = TARGET): BoundFiniteTarget {
  if (binding === null) {
    throw new Error("Composite v17 target is unbound; preparation and publication are forbidden.");
  }
  assertExactReviewedBinding(binding);
  return binding;
}

const isMapping = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
function object(value: unknown): Record<string, unknown> {
  assert.ok(isMapping(value), "Finite commit metadata must be a mapping");
  return value;
}

/** Validate provider parent order, including both merge edges, without normalizing it. */
export function assertTargetCommitParents(values: readonly unknown[]): void {
  const actual = values.map((raw) => {
    const commit = object(raw);
    assert.ok(
      typeof commit["sha"] === "string" && Array.isArray(commit["parents"]),
      "Complete finite commit parent metadata required",
    );
    return {
      sha: commit["sha"],
      parents: commit["parents"].map((parent) => object(parent)["sha"]),
    };
  });
  assert.deepEqual(
    actual.toSorted((left, right) => (left.sha < right.sha ? -1 : 1)),
    requireTargetBinding().commitParents,
    "Finite source complete commit parents changed",
  );
}
