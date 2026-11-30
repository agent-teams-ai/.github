import assert from "node:assert/strict";
import test from "node:test";
import {
  FINITE_PULL,
  PRESERVED_HISTORICAL_PATHS,
  REQUIRED_ATOMIC_PATHS,
  assertExactReviewedBinding,
  assertFiniteTargetBinding,
  requireTargetBinding,
} from "./runtime-admission-source-successor-v14-target.ts";

type MutableBinding = {
  target: Record<string, unknown>;
  tuple: Array<Array<string | null>>;
  commits: string[];
};
function fixture(): MutableBinding {
  const binding = requireTargetBinding();
  return {
    target: { ...binding.target },
    tuple: binding.tuple.map((row) => [...row]),
    commits: [...binding.commits],
  };
}
function reject(name: string, change: (value: MutableBinding) => void): void {
  void test(name, () => {
    const candidate = fixture();
    change(candidate);
    assert.throws(() => assertExactReviewedBinding(candidate));
  });
}
void test("V14 binds the exact PR498 identity and 35 file images", () => {
  const binding = requireTargetBinding();
  assertFiniteTargetBinding(binding);
  assertExactReviewedBinding(binding);
  assert.equal(FINITE_PULL.pullRequest, 498);
  assert.equal(FINITE_PULL.pullId, 5556584658);
  assert.equal(binding.target.repositoryId, 1316243981);
  assert.equal(binding.target.commits, 1);
  assert.equal(binding.commits[0], binding.target.headSHA);
  assert.equal(binding.tuple.length, 35);
  assert.equal(binding.tuple.filter(([, before]) => before === null).length, 24);
  assert.equal(binding.tuple.filter(([, before]) => before !== null).length, 11);
  assert.deepEqual(
    binding.tuple.map(([path]) => path).toSorted(),
    [...REQUIRED_ATOMIC_PATHS].toSorted(),
  );
  assert.equal(new Set(REQUIRED_ATOMIC_PATHS).size, REQUIRED_ATOMIC_PATHS.length);
  assert.equal(new Set(binding.tuple.map(([path]) => path)).size, binding.tuple.length);
  assert.ok(PRESERVED_HISTORICAL_PATHS.includes("governance/docs-qualified-cohorts.json"));
  assert.ok(PRESERVED_HISTORICAL_PATHS.includes("governance/docs-protocol-policy-v2.json"));
  assert.ok(!REQUIRED_ATOMIC_PATHS.includes("governance/docs-qualified-cohorts.json"));
  assert.ok(!REQUIRED_ATOMIC_PATHS.includes("governance/docs-protocol-policy-v2.json"));
  assert.ok(!REQUIRED_ATOMIC_PATHS.some((path) => path.includes("source-successor-v14")));
});
void test("the only included B304 grant record is the inert four-null image", () => {
  const row = requireTargetBinding().tuple.find(
    ([path]) => path === "governance/docs-b304-policy-transition.json",
  );
  assert.deepEqual(row, [
    "governance/docs-b304-policy-transition.json",
    null,
    "4549f390eaaae82984223dfc2dd26852fddbf149",
  ]);
});
reject("a different provider head is refused", (x) => {
  x.target["headSHA"] = "a".repeat(40);
});
reject("a different protected base is refused", (x) => {
  x.target["baseSHA"] = "a".repeat(40);
});
reject("a different target tree is refused", (x) => {
  x.target["headTreeSHA"] = "a".repeat(40);
});
reject("a different target PR is refused", (x) => {
  x.target["pullRequest"] = 486;
});
reject("a different pull identity is refused", (x) => {
  x.target["pullId"] = 1;
});
reject("a foreign repository is refused", (x) => {
  x.target["repository"] = "another/repo";
});
reject("an altered head ref is refused", (x) => {
  x.target["headRef"] = "main";
});
reject("an incomplete tuple is refused", (x) => {
  x.tuple.pop();
});
reject("an extra path is refused", (x) => {
  x.tuple.push(["README.md", null, "b".repeat(40)]);
});
reject("a repeated path is refused", (x) => {
  x.tuple[1] = [...x.tuple[0]!];
});
reject("a tampered file image is refused", (x) => {
  x.tuple[0]![2] = "b".repeat(40);
});
reject("a different inert B304 record is refused", (x) => {
  const row = x.tuple.find(([path]) => path === "governance/docs-b304-policy-transition.json");
  assert.ok(row);
  row[2] = "b".repeat(40);
});
reject("a forged previous B304 record is refused", (x) => {
  const row = x.tuple.find(([path]) => path === "governance/docs-b304-policy-transition.json");
  assert.ok(row);
  row[1] = "a".repeat(40);
});
reject("an unreviewed commit is refused", (x) => {
  x.commits.push("a".repeat(40));
});
reject("a fake current commit is refused", (x) => {
  x.commits[0] = "a".repeat(40);
});
reject("an extra object property is refused", (x) => {
  x.target["permission"] = "bypass";
});
