import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import { validateSchema } from "./governance-schema.ts";

const CENTRAL = "agent-teams-ai/.github";
const CENTRAL_ID = 1316243981;
const WORKFLOW_PATH = ".github/workflows/docs-protocol-check.yml";
const SCHEMAS = {
  policy: "governance/docs-protocol-policy-v2.schema.json",
  registry: "governance/docs-qualified-cohorts.schema.json",
} as const;
const MAX_SCHEMA_BYTES = 1024 * 1024;
const SHA = /^(?!0{40}$)[0-9a-f]{40}$/u;

interface ObservedConsumer {
  repository: string;
  repository_lifecycle: string;
  docs_role: string;
  admission_status: string;
  cohort_binding_status: string;
  observed_cohort_id: string | null;
  reusable_workflow_revision: string | null;
}

interface Policy {
  repositories: ObservedConsumer[];
}

interface Cohort {
  cohort_id: string;
  reusable_workflow: {
    repository: string;
    repository_id: number;
    path: string;
    revision: string;
  };
}

interface Registry {
  cohorts: Cohort[];
}

export interface DocsReaderCompatibilityInputs {
  basePolicy: unknown;
  policy: unknown;
  baseRegistry: unknown;
  registry: unknown;
  policySchema: unknown;
  registrySchema: unknown;
}

export interface DocsReaderSchemaAdapters {
  getGitCommit(repository: string, revision: string): Promise<unknown>;
  getGitTree(repository: string, tree: string): Promise<unknown>;
  readGitFile(repository: string, path: string, revision: string): Promise<Buffer | null>;
}

function isMapping(entry: unknown): entry is Record<string, unknown> {
  return entry !== null && typeof entry === "object" && !Array.isArray(entry);
}

function mapping(value: unknown, label: string): Record<string, unknown> {
  assert.ok(isMapping(value), label);
  return value;
}

function revision(value: unknown, label: string): string {
  assert.ok(typeof value === "string" && SHA.test(value), label);
  return value;
}

function gitBlob(bytes: Buffer): string {
  return createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
}

function addObservedReaders(
  policy: Policy,
  registry: Registry,
  readers: Map<string, Set<string>>,
): void {
  const records = new Map<string, Cohort>();
  for (const record of registry.cohorts) {
    assert.ok(!records.has(record.cohort_id), `Duplicate Cohort ${record.cohort_id}`);
    records.set(record.cohort_id, record);
  }
  for (const row of policy.repositories) {
    if (
      row.repository_lifecycle !== "active" ||
      row.docs_role !== "consumer" ||
      row.admission_status !== "admitted"
    ) {
      continue;
    }
    assert.ok(
      row.cohort_binding_status === "bound" || row.cohort_binding_status === "rollout_pending",
      `${row.repository}: admitted consumer lacks an observed reader binding`,
    );
    const pin = revision(row.reusable_workflow_revision, `${row.repository}: invalid reader pin`);
    assert.ok(row.observed_cohort_id !== null, `${row.repository}: missing observed Cohort`);
    const cohort = records.get(row.observed_cohort_id);
    assert.ok(cohort, `${row.repository}: unknown observed Cohort ${row.observed_cohort_id}`);
    const workflow = cohort.reusable_workflow;
    assert.ok(
      workflow.repository === CENTRAL &&
        workflow.repository_id === CENTRAL_ID &&
        workflow.path === WORKFLOW_PATH &&
        workflow.revision === pin,
      `${row.repository}: observed reader does not match its immutable Central Cohort`,
    );
    const consumers = readers.get(pin) ?? new Set<string>();
    consumers.add(row.repository);
    readers.set(pin, consumers);
  }
}

async function readSchemas(pin: string, adapters: DocsReaderSchemaAdapters) {
  const commit = mapping(await adapters.getGitCommit(CENTRAL, pin), "Missing reader commit");
  assert.equal(commit["sha"], pin, "Reader commit identity changed");
  const treeSha = revision(mapping(commit["tree"], "Missing reader tree")["sha"], "Invalid tree");
  const tree = mapping(await adapters.getGitTree(CENTRAL, treeSha), "Missing reader Git tree");
  assert.ok(tree["sha"] === treeSha && tree["truncated"] === false, "Incomplete reader Git tree");
  const rawEntries = tree["tree"];
  assert.ok(Array.isArray(rawEntries) && rawEntries.length > 0 && rawEntries.length <= 20000);
  const entries = rawEntries.map((entry: unknown) => mapping(entry, "Malformed Git tree entry"));
  const read = async (path: string) => {
    const matches = entries.filter((entry) => entry["path"] === path);
    const entry = matches[0];
    assert.ok(
      matches.length === 1 && entry?.["mode"] === "100644" && entry["type"] === "blob",
      `${pin}:${path} must be one ordinary immutable Git blob`,
    );
    const blob = revision(entry["sha"], "Invalid schema blob identity");
    const bytes = await adapters.readGitFile(CENTRAL, path, pin);
    assert.ok(
      Buffer.isBuffer(bytes) && bytes.length > 0 && bytes.length <= MAX_SCHEMA_BYTES,
      `${pin}:${path} is missing or exceeds the schema size limit`,
    );
    assert.equal(gitBlob(bytes), blob, `${pin}:${path} does not match its immutable Git blob`);
    const schema: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    return { schema, blob };
  };
  const [policy, registry] = await Promise.all([read(SCHEMAS.policy), read(SCHEMAS.registry)]);
  return { policy, registry };
}

/**
 * Check prospective shared data with every observed immutable reader.
 * This is schema compatibility only; existing semantic/evidence owners still run.
 * There is deliberately no incident waiver or comparison with inherited errors.
 */
export async function verifyDocsReaderCompatibility(
  inputs: DocsReaderCompatibilityInputs,
  adapters: DocsReaderSchemaAdapters,
) {
  const basePolicy = validateSchema<Policy>(inputs.basePolicy, inputs.policySchema, "Base policy");
  const policy = validateSchema<Policy>(inputs.policy, inputs.policySchema, "Candidate policy");
  const baseRegistry = validateSchema<Registry>(
    inputs.baseRegistry,
    inputs.registrySchema,
    "Base registry",
  );
  const registry = validateSchema<Registry>(
    inputs.registry,
    inputs.registrySchema,
    "Candidate registry",
  );
  const readers = new Map<string, Set<string>>();
  addObservedReaders(basePolicy, baseRegistry, readers);
  addObservedReaders(policy, registry, readers);
  assert.ok(readers.size > 0, "Docs compatibility has no observed reader census");
  const checked = [];
  for (const [pin, repositories] of [...readers].toSorted(([left], [right]) =>
    left.localeCompare(right),
  )) {
    const consumers = [...repositories].toSorted();
    const schemas = await readSchemas(pin, adapters);
    const label = `Docs reader ${pin} (${consumers.join(", ")})`;
    validateSchema(inputs.policy, schemas.policy.schema, `${label}: complete policy`);
    validateSchema(inputs.registry, schemas.registry.schema, `${label}: complete registry`);
    checked.push({
      revision: pin,
      repositories: consumers,
      schema_blobs: { policy: schemas.policy.blob, registry: schemas.registry.blob },
    });
  }
  return { verdict: "compatible" as const, readers: checked };
}
