import assert from "node:assert/strict";

import { validateSchema } from "./governance-schema.ts";

type Mapping = Record<string, unknown>;
type Caller = Readonly<{ id: number; fullName: string }>;

export class DocsCallerPolicyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DocsCallerPolicyError";
  }
}

const repositoryIdentity = {
  type: "object",
  required: ["repository_id", "repository"],
  properties: {
    repository_id: { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER },
    repository: { type: "string", pattern: "^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$" },
  },
};
const cohortIdentity = {
  type: "object",
  required: ["cohort_id"],
  properties: { cohort_id: { type: "string", pattern: "^[a-z0-9]+(?:[._-][a-z0-9]+)*$" } },
};
const eventEnvelope = {
  ...cohortIdentity,
  required: ["cohort_id", "sequence", "effective_at", "previous_event_digest", "event_digest"],
  properties: {
    ...cohortIdentity.properties,
    sequence: { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER },
    effective_at: { type: "string" },
    previous_event_digest: { type: ["string", "null"] },
    event_digest: { type: "string", pattern: "^sha256:(?!0{64}$)[0-9a-f]{64}$" },
  },
};

function mapping(value: unknown, label: string): Mapping {
  assert.ok(isMapping(value), label);
  return value;
}

function isMapping(value: unknown): value is Mapping {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function array(value: unknown, label: string): unknown[] {
  assert.ok(Array.isArray(value), label);
  return value;
}

// Replace only array item admission; the actual document, its envelope and all
// local $refs remain intact. Publisher validators never use this reader scope.
function envelopeSchema(schema: unknown, items: Readonly<Record<string, unknown>>): Mapping {
  const source = mapping(schema, "Caller schema must be an object.");
  const properties = mapping(source.properties, "Caller schema requires properties.");
  return {
    ...source,
    properties: {
      ...properties,
      ...Object.fromEntries(
        Object.entries(items).map(([key, value]) => [
          key,
          {
            ...mapping(properties[key], `Caller schema requires ${key}.`),
            items: value,
          },
        ]),
      ),
    },
  };
}

function itemSchema(schema: unknown, key: string): Mapping {
  const source = mapping(schema, "Caller schema must be an object.");
  const properties = mapping(source.properties, "Caller schema requires properties.");
  const property = mapping(properties[key], `Caller schema requires ${key}.`);
  const item = mapping(property.items, `Caller schema requires ${key} items.`);
  return { $schema: source.$schema, $defs: source.$defs, ...item };
}

/** Select only after globally unique immutable identities and exact ID/name binding. */
function checkedCallerPolicy(policy: unknown, schema: unknown, caller: Caller): Mapping {
  validateSchema(
    policy,
    envelopeSchema(schema, { repositories: repositoryIdentity }),
    "Central Docs policy envelope",
  );
  const source = mapping(policy, "Central Docs policy must be an object.");
  const repositories = array(source.repositories, "Central Docs policy requires repositories.");
  const ids = new Set<number>();
  const names = new Set<string>();
  let selected: Mapping | undefined;
  for (const value of repositories) {
    const row = mapping(value, "Central Docs repository must be an object.");
    assert.ok(typeof row.repository_id === "number" && typeof row.repository === "string");
    assert.ok(!ids.has(row.repository_id), "Central Docs repository IDs must be unique.");
    assert.ok(
      !names.has(row.repository.toLowerCase()),
      "Central Docs repository names must be unique.",
    );
    ids.add(row.repository_id);
    names.add(row.repository.toLowerCase());
    if (row.repository_id === caller.id) {
      selected = row;
    }
  }
  assert.ok(selected !== undefined, "Caller repository is absent from central Docs admission.");
  assert.equal(
    selected.repository,
    caller.fullName,
    "Caller immutable repository ID/name differs from central admission.",
  );
  validateSchema(selected, itemSchema(schema, "repositories"), "Central Docs caller policy");
  return selected;
}

export function selectDocsCallerPolicy(policy: unknown, schema: unknown, caller: Caller): Mapping {
  try {
    return checkedCallerPolicy(policy, schema, caller);
  } catch (error) {
    throw new DocsCallerPolicyError(error instanceof Error ? error.message : String(error));
  }
}

/** Strict caller contracts include selected, observed, desired and every declared migration origin. */
function checkedCallerCohorts(
  registry: unknown,
  schema: unknown,
  policy: Mapping,
  selectedCohortId: unknown,
): ReadonlySet<string> {
  validateSchema(
    registry,
    envelopeSchema(schema, { cohorts: cohortIdentity, events: eventEnvelope }),
    "Qualified Docs Cohort envelope",
  );
  const source = mapping(registry, "Qualified Docs Cohort registry must be an object.");
  const records = array(source.cohorts, "Qualified Docs Cohort registry requires cohorts.");
  const byId = new Map<string, Mapping>();
  for (const value of records) {
    const record = mapping(value, "Qualified Docs Cohort record must be an object.");
    assert.ok(typeof record.cohort_id === "string");
    assert.ok(!byId.has(record.cohort_id), "Qualified Docs Cohort IDs must be unique.");
    byId.set(record.cohort_id, record);
  }
  assert.ok(typeof selectedCohortId === "string", "Managed projection requires a Cohort ID.");
  const pending = [selectedCohortId];
  for (const key of ["desired_cohort_id", "observed_cohort_id"]) {
    const id = policy[key];
    assert.ok(id === null || typeof id === "string", `Caller policy requires ${key}.`);
    if (id !== null) {
      pending.push(id);
    }
  }
  const applicable = new Set<string>();
  while (pending.length > 0) {
    const id = pending.pop();
    assert.ok(id !== undefined);
    if (applicable.has(id)) {
      continue;
    }
    const record = byId.get(id);
    assert.ok(record !== undefined, `Caller references unknown central Cohort ${id}.`);
    applicable.add(id);
    for (const key of ["upgrade_from", "rollback_to"]) {
      for (const edge of array(record[key], `${id} requires explicit ${key} edges.`)) {
        assert.ok(typeof edge === "string", `${id} migration edges must be Cohort IDs.`);
        pending.push(edge);
      }
    }
  }
  // Do not project, reorder or renumber events. The existing lifecycle engine
  // checks sequence, predecessors and canonical digests over this entire list.
  const applicableItems = (key: string, common: Mapping): Mapping => ({
    if: {
      type: "object",
      required: ["cohort_id"],
      properties: { cohort_id: { enum: [...applicable] } },
    },
    // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema keyword, not a Promise method.
    then: itemSchema(schema, key),
    else: common,
  });
  validateSchema(
    registry,
    envelopeSchema(schema, {
      cohorts: applicableItems("cohorts", cohortIdentity),
      events: applicableItems("events", eventEnvelope),
    }),
    "Caller Cohort contracts",
  );
  return applicable;
}

export function selectDocsCallerCohorts(
  registry: unknown,
  schema: unknown,
  policy: Mapping,
  selectedCohortId: unknown,
): ReadonlySet<string> {
  try {
    return checkedCallerCohorts(registry, schema, policy, selectedCohortId);
  } catch (error) {
    throw new DocsCallerPolicyError(error instanceof Error ? error.message : String(error));
  }
}
