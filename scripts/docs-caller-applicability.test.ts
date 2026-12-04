import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  DocsCallerPolicyError,
  selectDocsCallerCohorts,
  selectDocsCallerPolicy,
} from "./docs-caller-applicability.ts";
import { validateSchema } from "./governance-schema.ts";

type Row = Record<string, unknown>;
type Policy = Row & { repositories: Row[] };
type Registry = Row & { cohorts: Row[]; events: Row[] };

function readJson(path: string): unknown {
  const value: unknown = JSON.parse(
    readFileSync(new URL("../governance/" + path, import.meta.url), "utf8"),
  );
  return value;
}

const policySchema = readJson("docs-protocol-policy-v2.schema.json");
const registrySchema = readJson("docs-qualified-cohorts.schema.json");
const policy = validateSchema<Policy>(
  readJson("docs-protocol-policy-v2.json"),
  policySchema,
  "Test policy",
);
const registry = validateSchema<Registry>(
  readJson("docs-qualified-cohorts.json"),
  registrySchema,
  "Test registry",
);
const caller = { id: 1314129620, fullName: "agent-teams-ai/agent-runtime" };
const callerRow = selectDocsCallerPolicy(policy, policySchema, caller);
const selectedId = callerRow.observed_cohort_id;
assert.equal(typeof selectedId, "string");

function recordFor(value: Registry, id: unknown): Row {
  const matches = value.cohorts.filter((row) => row.cohort_id === id);
  assert.equal(matches.length, 1);
  const record = matches[0];
  assert.ok(record !== undefined);
  return record;
}

function callerFor(value: Policy): Row {
  const matches = value.repositories.filter((row) => row.repository_id === caller.id);
  assert.equal(matches.length, 1);
  const row = matches[0];
  assert.ok(row !== undefined);
  return row;
}

function foreignRow(): Row {
  return {
    repository_id: 900000000001,
    repository: "agent-teams-ai/future-unrelated",
    admission_status: "future-pending-state",
    desired_cohort_generation: 999,
    future_contract: { version: 999 },
  };
}

void test("caller ignores unrelated future policy while retaining its exact row", () => {
  const changed = structuredClone(policy);
  changed.repositories.push(foreignRow());
  assert.deepEqual(selectDocsCallerPolicy(changed, policySchema, caller), callerRow);
  assert.throws(() => validateSchema(changed, policySchema, "Full publisher"));
});

for (const [label, mutate] of Object.entries({
  "unknown caller field": (row: Row) => {
    row.future_contract = true;
  },
  "unknown caller generation": (row: Row) => {
    row.desired_cohort_generation = 999;
  },
  "unknown caller admission": (row: Row) => {
    row.admission_status = "future-pending-state";
  },
})) {
  void test("caller schema rejects " + label, () => {
    const changed = structuredClone(policy);
    mutate(callerFor(changed));
    assert.throws(
      () => selectDocsCallerPolicy(changed, policySchema, caller),
      /Central Docs caller policy/u,
    );
  });
}

void test("caller binding rejects an ID/name mismatch and a missing caller", () => {
  assert.throws(
    () =>
      selectDocsCallerPolicy(policy, policySchema, {
        ...caller,
        fullName: "agent-teams-ai/other",
      }),
    /ID\/name differs/u,
  );
  const changed = structuredClone(policy);
  changed.repositories = changed.repositories.filter((row) => row.repository_id !== caller.id);
  assert.throws(
    () => selectDocsCallerPolicy(changed, policySchema, caller),
    /absent from central Docs admission/u,
  );
});

void test("duplicate identities anywhere reject before selecting the caller", () => {
  for (const duplicate of ["id", "name", "case-folded-name"]) {
    const changed = structuredClone(policy);
    const first = foreignRow();
    const second = {
      ...foreignRow(),
      repository_id: 900000000002,
      repository: "agent-teams-ai/second-unrelated",
    };
    if (duplicate === "id") {
      second.repository_id = Number(first.repository_id);
    } else {
      second.repository =
        duplicate === "name" ? String(first.repository) : String(first.repository).toUpperCase();
    }
    changed.repositories.push(first, second);
    assert.throws(() => selectDocsCallerPolicy(changed, policySchema, caller), /must be unique/u);
  }
});

void test("future unrelated rows cannot loosen the common policy envelope", () => {
  const changed = structuredClone(policy);
  changed.future_envelope = true;
  assert.throws(() => selectDocsCallerPolicy(changed, policySchema, caller), /policy envelope/u);
});

void test("caller closure retains opaque sibling records and the original document", () => {
  const expected = selectDocsCallerCohorts(registry, registrySchema, callerRow, selectedId);
  const changed = structuredClone(registry);
  changed.cohorts.push({
    cohort_id: "docs-future-unrelated",
    cohort_generation: 999,
    future_contract: true,
  });
  const before = structuredClone(changed);
  assert.deepEqual(
    selectDocsCallerCohorts(changed, registrySchema, callerRow, selectedId),
    expected,
  );
  assert.deepEqual(changed, before);
  assert.throws(() => validateSchema(changed, registrySchema, "Full publisher"));
});

void test("selected, observed, desired and transitive origins define the caller closure", () => {
  const last = registry.cohorts.at(-1);
  assert.ok(last !== undefined && typeof last.cohort_id === "string");
  const row = { ...callerRow, desired_cohort_id: last.cohort_id };
  const ids = selectDocsCallerCohorts(registry, registrySchema, row, selectedId);
  assert.ok(ids.has(last.cohort_id));
  assert.ok(typeof selectedId === "string" && ids.has(selectedId));
  for (const id of ids) {
    const record = recordFor(registry, id);
    for (const key of ["upgrade_from", "rollback_to"]) {
      const edges = record[key];
      assert.ok(Array.isArray(edges));
      for (const edge of edges) {
        assert.ok(typeof edge === "string" && ids.has(edge));
      }
    }
  }
});

for (const location of ["selected", "observed", "desired", "declared-migration-origin"]) {
  void test("caller closure rejects a missing " + location + " Cohort", () => {
    const changed = structuredClone(registry);
    const row = { ...callerRow };
    let requested = selectedId;
    if (location === "selected") {
      requested = "docs-missing";
    } else if (location === "observed") {
      row.observed_cohort_id = "docs-missing";
    } else if (location === "desired") {
      row.desired_cohort_id = "docs-missing";
    } else {
      recordFor(changed, selectedId).upgrade_from = ["docs-missing"];
    }
    assert.throws(
      () => selectDocsCallerCohorts(changed, registrySchema, row, requested),
      /unknown central Cohort/u,
    );
  });
}

void test("applicable future fields and future migration contracts reject", () => {
  const changed = structuredClone(registry);
  recordFor(changed, selectedId).future_contract = true;
  assert.throws(
    () => selectDocsCallerCohorts(changed, registrySchema, callerRow, selectedId),
    /Caller Cohort contracts/u,
  );
  const future = structuredClone(registry);
  future.cohorts.push({
    cohort_id: "docs-future-origin",
    cohort_generation: 999,
    upgrade_from: [],
    rollback_to: [],
  });
  recordFor(future, selectedId).upgrade_from = ["docs-future-origin"];
  assert.throws(
    () => selectDocsCallerCohorts(future, registrySchema, callerRow, selectedId),
    /Caller Cohort contracts/u,
  );
});

void test("global Cohort identity is unique even when duplicate records are unrelated", () => {
  const changed = structuredClone(registry);
  changed.cohorts.push(
    { cohort_id: "docs-future-unrelated" },
    { cohort_id: "docs-future-unrelated" },
  );
  assert.throws(
    () => selectDocsCallerCohorts(changed, registrySchema, callerRow, selectedId),
    /IDs must be unique/u,
  );
});

void test("every applicable event still uses the full immutable event schema", () => {
  const changed = structuredClone(registry);
  const events = changed.events.filter((event) => event.cohort_id === selectedId);
  const event = events[0];
  assert.ok(event !== undefined);
  event.future_event_field = true;
  assert.throws(
    () => selectDocsCallerCohorts(changed, registrySchema, callerRow, selectedId),
    /Caller Cohort contracts/u,
  );
});

void test("the common registry envelope is not widened by caller scoping", () => {
  const changed = structuredClone(registry);
  changed.future_envelope = true;
  assert.throws(
    () => selectDocsCallerCohorts(changed, registrySchema, callerRow, selectedId),
    /Cohort envelope/u,
  );
});

void test("caller validation requires explicit immutable schema inputs", () => {
  assert.throws(
    () => selectDocsCallerPolicy(policy, undefined, caller),
    /schema must be an object/u,
  );
  assert.throws(
    () => selectDocsCallerCohorts(registry, undefined, callerRow, selectedId),
    /schema must be an object/u,
  );
});

for (const [label, malformed] of Object.entries({
  "null registry": null,
  "null unrelated Cohort": { ...registry, cohorts: [...registry.cohorts, null] },
  "null unrelated event": { ...registry, events: [...registry.events, null] },
  "missing selected record shape": {
    ...registry,
    cohorts: registry.cohorts.map((record) =>
      record.cohort_id === selectedId ? { cohort_id: selectedId } : record,
    ),
  },
})) {
  void test("malformed caller data is a policy refusal: " + label, () => {
    assert.throws(
      () => selectDocsCallerCohorts(malformed, registrySchema, callerRow, selectedId),
      DocsCallerPolicyError,
    );
  });
}

void test("null unrelated policy rows fail as policy data before caller selection", () => {
  const malformed = { ...policy, repositories: [...policy.repositories, null] };
  assert.throws(
    () => selectDocsCallerPolicy(malformed, policySchema, caller),
    DocsCallerPolicyError,
  );
});
