import assert from "node:assert/strict";
import { test } from "node:test";
import { protections } from "./runtime-admission-source-successor-v24-test-fixtures.ts";
import { assertMainProtection, planProtectionTransition, assertSourceLock, assertPreservedSource24Protection, SOURCE_REF, PREDECESSOR_CONTEXT, SOURCE_CONTEXT } from "./runtime-admission-source-successor-v25-authority.ts";
import { mapping, array, assertSourceLock as assertV24SourceLock } from "./runtime-admission-source-successor-v24.ts";
import { TARGET } from "./runtime-admission-source-successor-v25-target.ts";

function initial() {
  const p = protections();
  const rule = p.main.rules.find(r => r.type === "required_status_checks");
  assert.ok(rule);
  const checks = array(mapping(rule.parameters).required_status_checks).map(mapping);
  for (const check of checks) if (check.context === "runtime-admission-source-successor-v23") check.context = PREDECESSOR_CONTEXT;
  return p;
}
test("only additive joint then final Source25 profile is accepted", () => {
  const { main, identity } = initial();
  assertMainProtection(main, identity);
  assert.throws(() => planProtectionTransition(main, identity, "finalize"));
  const joint = planProtectionTransition(main, identity, "add");
  assertMainProtection(joint.main, joint.identity);
  const final = planProtectionTransition(joint.main, joint.identity, "finalize");
  assertMainProtection(final.main, final.identity);
  assert.deepEqual(final.identity, identity);
  const checks = (value: unknown) => array(mapping(array(mapping(value).rules).map(mapping).find(r => r.type === "required_status_checks")!.parameters).required_status_checks).map(mapping);
  assert.deepEqual(checks(final.main).map(c => c.context).toSorted(), checks(main).map(c => c.context === PREDECESSOR_CONTEXT ? SOURCE_CONTEXT : c.context).toSorted());
  assert.ok(checks(joint.main).some(c => c.context === PREDECESSOR_CONTEXT));
  for (const context of ["check", "trusted-validation", "trusted-admission-evidence", "trusted-admission-authority-evolution-v1"]) {
    const bad = structuredClone(final.main);
    const params = mapping(array(mapping(bad).rules).map(mapping).find(r => r.type === "required_status_checks")!.parameters);
    params.required_status_checks = array(params.required_status_checks).map(mapping).filter(c => c.context !== context);
    assert.throws(() => assertMainProtection(bad, identity));
  }
});
test("new source lock cannot inherit owner bypass and predecessor is retained", () => {
  const old = { id: TARGET.predecessorLock, source: TARGET.repository, source_type: "Repository", target: "branch", enforcement: "active",
    conditions: { ref_name: { include: ["refs/heads/governance/runtime-admission-source-successor-v24"], exclude: [] } },
    bypass_actors: [], current_user_can_bypass: "never", rules: [{type:"deletion"},{type:"non_fast_forward"},{type:"update"}] };
  const next = { ...old, id: 999, conditions: { ref_name: { include: [SOURCE_REF], exclude: [] } } };
  assert.ok(SOURCE_REF.startsWith(SHARED_SOURCE_REF_PATTERN.slice(0, -1)));
  assert.ok("refs/heads/governance/runtime-admission-source-successor-v24".startsWith(SHARED_SOURCE_REF_PATTERN.slice(0, -1)));
  assert.equal(assertSourceLock([old, next]), 999);
  assert.equal(assertV24SourceLock([old, next]), TARGET.predecessorLock);
  assert.equal(assertPreservedSource24Protection([old, next]), TARGET.predecessorLock);
  assert.throws(() => assertSourceLock([old]));
  assert.throws(() => assertSourceLock([old, { ...next, conditions: { ref_name: { include: [SOURCE_REF], exclude: [] } } }]));
  assert.throws(() => assertSourceLock([old, {...next, bypass_actors:[{actor_id:13103045,actor_type:"User",bypass_mode:"always"}]}]));
  assert.throws(() => assertPreservedSource24Protection([next]));
  assert.throws(() => assertSourceLock([old, {...next, rules:next.rules.slice(0,2)}]));
});
