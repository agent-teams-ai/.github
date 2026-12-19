import assert from "node:assert/strict";
import { lstat, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { parseDocument } from "yaml";
import { validateSchema } from "./governance-schema.ts";

type Data = Record<string, unknown>;
export interface InventoryRepository extends Data {
  repository: string;
  id: number;
  created_at: string;
  archived: boolean;
  visibility: string;
  default_branch: string;
  is_fork: boolean;
  fork_parent: string | null;
}
export interface InventorySnapshot extends Data {
  snapshot_revision: string;
  observed_at: string;
  repositories: InventoryRepository[];
}
export interface LedgerSnapshot extends Data {
  ledger_revision: string;
  snapshot_date: string;
  repositories: { repository: string; repository_id: number }[];
}
export interface DocsRepository extends Data {
  repository: string;
  repository_id: number;
  governance_ownership: string;
  repository_lifecycle: string;
  docs_role: string;
  admission_status: string;
  source_provenance: { kind: string; parent_repository: string | null };
  classification_evidence?: {
    decision: string;
    observed_revision: string;
    evidence_paths: string[];
    rationale: string;
    v2_qualification_coordinates: unknown;
  } | null;
}
export interface DocsSnapshot extends Data {
  snapshot_revision: string;
  admission: Data & { expected_repository_count: number; owned_repository_count: number };
  repositories: DocsRepository[];
}
export interface RepositoryRegistration extends Data {
  inventory: InventoryRepository;
  owner_reference: string;
  observed_at: string;
  metadata_endpoint: string;
  source_change: {
    repository: string;
    pull_request_number: number;
    pull_request_url: string;
    observed_head: string;
    entries: { path: string; git_blob_sha: string }[];
  };
  executable_specification: Data;
  docs_protocol: DocsRepository;
  feature_module_standard: Data & { profile_path: string; adoption_decision_path: string };
}
export interface RetainedRegistrationRequirement {
  repository: string;
  repository_id: number;
  owner_reference: RepositoryRegistration["owner_reference"];
  source_change: RepositoryRegistration["source_change"];
  feature_module_standard: RepositoryRegistration["feature_module_standard"];
}
export interface RegistrationScope extends Data {
  registration_revision: string;
  observation_scope: string;
  complete_inventory_snapshot_revision: string;
  historical_executable_ledger_revision: string;
  docs_policy_snapshot_revision: string;
  repositories: RepositoryRegistration[];
  retained_requirements?: RetainedRegistrationRequirement[];
}
export interface RegistrationBaseContext {
  inventory: InventorySnapshot;
  ledger: LedgerSnapshot;
  docsProtocol: DocsSnapshot;
  asOf?: string;
}
export interface RegistrationContext extends RegistrationBaseContext {
  inventorySchema: unknown;
  docsProtocolSchema: unknown;
}
export interface HistoricalPolicyValidators {
  inventory: (value: unknown, schema: unknown) => void;
  ledger: (value: unknown, schema: unknown) => void;
  docs: (value: unknown, schema: unknown) => void;
}

const isMapping = (value: unknown): value is Data =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const loadJson = async (path: string): Promise<unknown> =>
  JSON.parse(await readFile(path, "utf8")) as unknown;
const canonicalPath = (path: string): boolean => {
  for (const character of path) {
    const point = character.codePointAt(0);
    if (point !== undefined && (point <= 0x1f || point === 0x7f)) {
      return false;
    }
  }
  return (
    path === path.normalize("NFC") &&
    !path.includes("\\") &&
    !path.includes(":") &&
    !path.startsWith("/") &&
    path.split("/").every((part) => part !== "" && part !== "." && part !== "..")
  );
};

export function parseRepositoryRegistrationJson(source: string): unknown {
  assert.ok(
    Buffer.byteLength(source) <= 1024 * 1024,
    "Registration supplement exceeds its bounded JSON size.",
  );
  const value: unknown = JSON.parse(source);
  const document = parseDocument(source, { uniqueKeys: true });
  assert.equal(
    document.errors.length,
    0,
    "Registration supplement JSON must not contain duplicate record keys.",
  );
  return value;
}

export function projectRepositoryRegistrations<I, D>(
  inventory: { repositories: readonly I[] },
  docs: { repositories: readonly D[] },
  registrations?: { repositories: readonly { inventory: I; docs_protocol: D }[] },
): { inventoryRecords: I[]; docsRecords: D[] } {
  return {
    inventoryRecords: [
      ...inventory.repositories,
      ...(registrations?.repositories.map((record) => record.inventory) ?? []),
    ],
    docsRecords: [
      ...docs.repositories,
      ...(registrations?.repositories.map((record) => record.docs_protocol) ?? []),
    ],
  };
}

// This view applies current lifecycle decisions without rewriting dated inputs.
// Only active-to-deleted retirement is projected; historical validation stays raw.
export function projectCurrentRepositoryInventory<
  I extends Pick<InventoryRepository, "repository" | "id" | "archived">,
>(
  inventoryRecords: readonly I[],
  docsRecords: readonly Pick<
    DocsRepository,
    "repository" | "repository_id" | "repository_lifecycle"
  >[],
): I[] {
  assert.ok(
    inventoryRecords.every(
      (record) =>
        Number.isSafeInteger(record.id) &&
        record.id > 0 &&
        record.repository.length > 0 &&
        typeof record.archived === "boolean",
    ) &&
      new Set(inventoryRecords.map((record) => record.id)).size === inventoryRecords.length &&
      new Set(inventoryRecords.map((record) => record.repository)).size === inventoryRecords.length,
    "Current inventory projection requires valid, unambiguous inventory identities.",
  );
  const activeDocs = docsRecords.filter((record) => record.repository_lifecycle === "active");
  assert.ok(
    docsRecords.every(
      (record) =>
        Number.isSafeInteger(record.repository_id) &&
        record.repository_id > 0 &&
        record.repository.length > 0 &&
        ["active", "archived", "transferred", "deleted"].includes(record.repository_lifecycle),
    ) &&
      new Set(docsRecords.map((record) => record.repository_id)).size === docsRecords.length &&
      new Set(activeDocs.map((record) => record.repository)).size === activeDocs.length,
    "Current inventory projection requires valid, unambiguous Docs identities and lifecycle states.",
  );
  const docsById = new Map(docsRecords.map((record) => [record.repository_id, record]));
  return inventoryRecords.filter((record) => {
    const docs = docsById.get(record.id);
    return (
      record.archived ||
      docs?.repository_lifecycle !== "deleted" ||
      docs.repository !== record.repository
    );
  });
}

function validateRegistrationSource(
  repository: string,
  source: RepositoryRegistration["source_change"],
  fms: RepositoryRegistration["feature_module_standard"],
): void {
  assert.ok(
    source.repository === repository &&
      source.pull_request_url ===
        `https://github.com/${repository}/pull/${source.pull_request_number}`,
    "Registration source change must belong to the exact registered repository.",
  );
  const paths = source.entries.map((entry) => entry.path);
  assert.ok(
    new Set(paths).size === paths.length &&
      paths.every(canonicalPath) &&
      [
        "AGENTS.md",
        "README.md",
        "package.json",
        fms.profile_path,
        fms.adoption_decision_path,
      ].every((path) => paths.includes(path)),
    "Registration source coordinates must uniquely cover owner routes, package, FMS profile and adoption decision.",
  );
}

// This is an obligation inherited from registration, not another inventory or
// qualification axis. Consumer markers cannot revoke the centrally owned scope.
export function requiredRepositoryBootstrapIds(scope: RegistrationScope): Set<number> {
  return new Set([
    ...scope.repositories.map((record) => record.inventory.id),
    ...(scope.retained_requirements ?? []).map((record) => record.repository_id),
  ]);
}

function retainRegistrationRequirement(
  registration: RepositoryRegistration,
): RetainedRegistrationRequirement {
  return {
    repository: registration.inventory.repository,
    repository_id: registration.inventory.id,
    owner_reference: registration.owner_reference,
    source_change: registration.source_change,
    feature_module_standard: registration.feature_module_standard,
  };
}

function validateRegistrations(
  value: unknown,
  schema: unknown,
  context: RegistrationContext,
  validateDocs: HistoricalPolicyValidators["docs"],
): RegistrationScope {
  const { inventory, ledger, docsProtocol, inventorySchema, docsProtocolSchema } = context;
  const registrations = validateSchema<RegistrationScope>(
    value,
    schema,
    "Repository registration supplements",
    [inventorySchema, docsProtocolSchema],
  );
  assert.ok(
    registrations.complete_inventory_snapshot_revision === inventory.snapshot_revision &&
      registrations.historical_executable_ledger_revision === ledger.ledger_revision &&
      registrations.docs_policy_snapshot_revision === docsProtocol.snapshot_revision,
    "Registration supplement must bind the exact historical inventory, ledger and Docs policy basis.",
  );
  const names = new Set(inventory.repositories.map((record) => record.repository));
  const ids = new Set(inventory.repositories.map((record) => record.id));
  const ledgerNames = new Set(ledger.repositories.map((record) => record.repository));
  const ledgerIds = new Set(ledger.repositories.map((record) => record.repository_id));
  const docsNames = new Set(docsProtocol.repositories.map((record) => record.repository));
  const docsIds = new Set(docsProtocol.repositories.map((record) => record.repository_id));
  let latestObservation = "";
  for (const registration of registrations.repositories) {
    const record = registration.inventory,
      source = registration.source_change;
    const docs = registration.docs_protocol,
      fms = registration.feature_module_standard;
    assert.match(
      record.repository,
      /^agent-teams-ai\/[A-Za-z0-9_.-]+$/u,
      "Registration repository must be one canonical GitHub organization/repository identity.",
    );
    assert.ok(
      !names.has(record.repository) &&
        !ids.has(record.id) &&
        !ledgerNames.has(record.repository) &&
        !ledgerIds.has(record.id) &&
        !docsNames.has(record.repository) &&
        !docsIds.has(record.id),
      "Registration supplement identity collides with another registration or historical authority.",
    );
    names.add(record.repository);
    ids.add(record.id);
    assert.ok(
      !record.archived && !record.is_fork && record.fork_parent === null,
      "Pending registration v1 supports active owned original repositories only.",
    );
    assert.ok(
      Number.isFinite(Date.parse(registration.observed_at)) &&
        new Date(registration.observed_at).toISOString() ===
          registration.observed_at.replace(/Z$/u, ".000Z") &&
        Number.isFinite(Date.parse(record.created_at)) &&
        new Date(record.created_at).toISOString() === record.created_at.replace(/Z$/u, ".000Z") &&
        record.created_at <= registration.observed_at &&
        record.created_at.slice(0, 10) > ledger.snapshot_date &&
        registration.observed_at.slice(0, 10) >= inventory.observed_at &&
        registration.observed_at <= (context.asOf ?? new Date().toISOString()),
      "Registration observation must be valid, dated after creation and outside the historical ledger snapshot, never in the future.",
    );
    latestObservation =
      [latestObservation, registration.observed_at.slice(0, 10)].toSorted().at(-1) ?? "";
    assert.ok(
      registration.metadata_endpoint === `https://api.github.com/repos/${record.repository}`,
      "Registration metadata must belong to the exact registered repository.",
    );
    validateRegistrationSource(record.repository, source, fms);
    const paths = source.entries.map((entry) => entry.path);
    assert.ok(
      docs.repository === record.repository &&
        docs.repository_id === record.id &&
        docs.governance_ownership === "organization_owned" &&
        docs.repository_lifecycle === "active" &&
        docs.source_provenance.kind === "original" &&
        docs.source_provenance.parent_repository === null &&
        docs.docs_role === "pending_classification" &&
        docs.admission_status === "pending_classification" &&
        docs.classification_evidence?.decision === "pending_onboarding" &&
        docs.classification_evidence.observed_revision === source.observed_head &&
        docs.classification_evidence.evidence_paths.every((path) => paths.includes(path)),
      "Registration Docs classification must remain pending and bind the same immutable source observation.",
    );
  }
  const retainedIds = new Set(registrations.repositories.map((record) => record.inventory.id));
  const retainedNames = new Set(
    registrations.repositories.map((record) => record.inventory.repository),
  );
  for (const retained of registrations.retained_requirements ?? []) {
    assert.ok(
      !retainedIds.has(retained.repository_id) && !retainedNames.has(retained.repository),
      "Retained registration requirements must have unique identities outside pending registrations.",
    );
    retainedIds.add(retained.repository_id);
    retainedNames.add(retained.repository);
    const current = inventory.repositories.find((record) => record.id === retained.repository_id);
    const docs = docsProtocol.repositories.find(
      (record) => record.repository_id === retained.repository_id,
    );
    assert.ok(
      docs?.repository === retained.repository &&
        docs.governance_ownership === "organization_owned" &&
        docs.source_provenance.kind === "original" &&
        docs.source_provenance.parent_repository === null &&
        (current?.repository === retained.repository ||
          (current === undefined && docs.repository_lifecycle === "deleted")),
      "Retained registration requirements must bind the exact canonical inventory/Docs identity or its deleted tombstone.",
    );
    validateRegistrationSource(
      retained.repository,
      retained.source_change,
      retained.feature_module_standard,
    );
  }
  const revisionDate = registrations.registration_revision.slice(0, 10);
  const revisionTime = Date.parse(`${revisionDate}T00:00:00Z`);
  assert.ok(
    Number.isFinite(revisionTime) &&
      new Date(revisionTime).toISOString().slice(0, 10) === revisionDate &&
      revisionDate <= (context.asOf ?? new Date().toISOString()).slice(0, 10),
    "Registration revision must contain a real, nonfuture observation date.",
  );
  if (registrations.repositories.length > 0) {
    assert.ok(
      registrations.registration_revision.startsWith(`${latestObservation}.`),
      "Registration revision date must match its latest individual observation; it is not a census date.",
    );
  }
  const { docsRecords } = projectRepositoryRegistrations(inventory, docsProtocol, registrations);
  validateDocs(
    {
      ...docsProtocol,
      admission: {
        ...docsProtocol.admission,
        expected_repository_count:
          docsProtocol.admission.expected_repository_count + registrations.repositories.length,
        owned_repository_count:
          docsProtocol.admission.owned_repository_count + registrations.repositories.length,
      },
      repositories: docsRecords,
    },
    docsProtocolSchema,
  );
  return registrations;
}

// The retained semantic validators remain their owners. Only this narrow binding
// crosses the legacy entrypoint; no consumer code or configurable command enters it.
export function createRepositoryRegistrationReader(validators: HistoricalPolicyValidators): {
  validateRepositoryRegistrationSupplements: (
    value: unknown,
    schema: unknown,
    context: RegistrationContext,
  ) => RegistrationScope;
  loadRepositoryRegistrationScope: (context: RegistrationBaseContext) => Promise<RegistrationScope>;
} {
  return {
    validateRepositoryRegistrationSupplements: (value, schema, context) =>
      validateRegistrations(value, schema, context, validators.docs),
    loadRepositoryRegistrationScope: async (context) => {
      const [source, schema, inventorySchema, docsProtocolSchema, ledgerSchema] = await Promise.all(
        [
          readFile("governance/repository-registration-supplements.json", "utf8"),
          loadJson("governance/repository-registration-supplements.schema.json"),
          loadJson("governance/organization-repository-inventory.schema.json"),
          loadJson("governance/docs-protocol-policy-v2.schema.json"),
          loadJson("governance/executable-spec-qualification.schema.json"),
        ],
      );
      validators.inventory(context.inventory, inventorySchema);
      validators.ledger(context.ledger, ledgerSchema);
      validators.docs(context.docsProtocol, docsProtocolSchema);
      return validateRegistrations(
        parseRepositoryRegistrationJson(source),
        schema,
        { ...context, inventorySchema, docsProtocolSchema },
        validators.docs,
      );
    },
  };
}

const REGISTRATION_PATH = "governance/repository-registration-supplements.json";
const INVENTORY_PATH = "governance/organization-repository-inventory.json";
const LEDGER_PATH = "governance/executable-spec-qualification.json";
const DOCS_PATH = "governance/docs-protocol-policy-v2.json";
type RegistrationChangeMode = "pending-registration" | "registration-handoff";

export interface RegistrationTransitionContext {
  base: RegistrationBaseContext;
  proposed: RegistrationBaseContext;
  changedFiles: readonly string[];
}
export interface RegistrationTransitionResult {
  mode: RegistrationChangeMode;
  moved: number;
}

// Both scopes must first pass the existing reader against their own exact basis.
// This transition preserves pending classifications; it grants no positive axis.
export function validateRepositoryRegistrationTransition(
  before: RegistrationScope,
  after: RegistrationScope,
  context: RegistrationTransitionContext,
): RegistrationTransitionResult {
  const { base, proposed, changedFiles } = context;
  assert.ok(
    changedFiles.includes(REGISTRATION_PATH) &&
      new Set(changedFiles).size === changedFiles.length &&
      changedFiles.every(canonicalPath),
    "A registration transition requires its complete canonical changed-file set.",
  );
  assert.deepEqual(
    proposed.ledger,
    base.ledger,
    "The historical executable ledger must stay unchanged.",
  );
  if (after.repositories.length === 0) {
    assert.equal(
      after.registration_revision,
      before.registration_revision,
      "An empty supplement must retain the exact previous registration revision.",
    );
  }
  const remaining = new Map(after.repositories.map((record) => [record.inventory.id, record]));
  const moved = before.repositories.filter((record) => !remaining.has(record.inventory.id));
  const sameBasis =
    before.complete_inventory_snapshot_revision === after.complete_inventory_snapshot_revision &&
    before.historical_executable_ledger_revision === after.historical_executable_ledger_revision &&
    before.docs_policy_snapshot_revision === after.docs_policy_snapshot_revision;
  if (moved.length === 0 && sameBasis) {
    assert.deepEqual(
      after.retained_requirements ?? [],
      before.retained_requirements ?? [],
      "Pending updates must preserve retained registration requirements exactly.",
    );
    assert.ok(
      changedFiles.every((path) => path === REGISTRATION_PATH || /^docs\/.*\.md$/u.test(path)),
      "Pending registration updates may include only their data and accompanying documentation.",
    );
    assert.deepEqual(
      proposed.inventory,
      base.inventory,
      "Pending updates cannot change the inventory basis.",
    );
    assert.deepEqual(
      proposed.docsProtocol,
      base.docsProtocol,
      "Pending updates cannot change the Docs basis.",
    );
    for (const previous of before.repositories) {
      const next = remaining.get(previous.inventory.id);
      assert.ok(
        next?.inventory.repository === previous.inventory.repository &&
          next.observed_at >= previous.observed_at,
        "A pending refresh must preserve repository identity and cannot backdate its observation.",
      );
    }
    return { mode: "pending-registration", moved: 0 };
  }
  const handoffPaths = [INVENTORY_PATH, DOCS_PATH, REGISTRATION_PATH];
  assert.ok(
    handoffPaths.every((path) => changedFiles.includes(path)) &&
      changedFiles.every(
        (path) =>
          handoffPaths.includes(path) ||
          /^governance\/evidence\/docs-admission\/[a-z0-9][a-z0-9._/-]*\.(?:json|md)$/u.test(path),
      ),
    "Registration removal or basis changes require the atomic inventory, Docs policy and supplement handoff.",
  );
  assert.equal(
    proposed.inventory.observed_at,
    (proposed.asOf ?? new Date().toISOString()).slice(0, 10),
    "The proposed census date must match the fresh handoff observation day.",
  );
  // GitHub keeps the repository ID across a rename. Only a live ID already in
  // the base census may change its name; every name-derived field follows it.
  const liveIds = new Set(
    base.docsProtocol.repositories
      .filter((record) => ["active", "archived"].includes(record.repository_lifecycle))
      .map((record) => record.repository_id),
  );
  const baseNames = new Map(
    base.inventory.repositories.map((record) => [record.id, record.repository]),
  );
  const renamed = new Map(
    proposed.inventory.repositories
      .filter(
        (record) =>
          liveIds.has(record.id) &&
          baseNames.has(record.id) &&
          baseNames.get(record.id) !== record.repository,
      )
      .map((record) => [record.id, record.repository]),
  );
  assert.deepEqual(
    { ...after, retained_requirements: after.retained_requirements ?? [] },
    {
      ...before,
      registration_revision: after.registration_revision,
      complete_inventory_snapshot_revision: proposed.inventory.snapshot_revision,
      docs_policy_snapshot_revision: proposed.docsProtocol.snapshot_revision,
      repositories: after.repositories,
      retained_requirements: [
        ...(before.retained_requirements ?? []).map((record) =>
          renameRetainedRequirement(record, renamed.get(record.repository_id)),
        ),
        ...moved.map(retainRegistrationRequirement),
      ],
    },
    "Handoff must preserve retained registration requirements and append exactly the moved obligations while changing only the inventory/Docs basis and pending rows.",
  );
  const previousById = new Map(before.repositories.map((record) => [record.inventory.id, record]));
  for (const next of after.repositories) {
    assert.deepEqual(
      next,
      previousById.get(next.inventory.id),
      "Handoff cannot add or refresh individual observations.",
    );
  }
  const inventoryById = new Map(
    proposed.inventory.repositories.map((record) => [record.id, record]),
  );
  for (const record of moved) {
    const observed = inventoryById.get(record.inventory.id);
    assert.ok(
      observed?.repository === record.inventory.repository &&
        observed.created_at === record.inventory.created_at &&
        !observed.archived &&
        !observed.is_fork &&
        observed.fork_parent === null,
      "Every removed registration must enter the census with the same active original identity.",
    );
  }
  const knownIdentities = new Map([
    ...base.inventory.repositories.map((record) => [record.id, record.repository] as const),
    ...moved.map((record) => [record.inventory.id, record.inventory.repository] as const),
  ]);
  // Tombstones and still-pending registrations keep their own lifecycle owners.
  const reservedIds = new Set([
    ...base.docsProtocol.repositories.map((record) => record.repository_id),
    ...before.repositories.map((record) => record.inventory.id),
  ]);
  const proposedDocsById = new Map(
    proposed.docsProtocol.repositories.map((record) => [record.repository_id, record]),
  );
  const discovered = proposed.inventory.repositories.filter(
    (record) => !knownIdentities.has(record.id),
  );
  assert.ok(
    proposed.inventory.repositories.every(
      (record) =>
        renamed.has(record.id) ||
        knownIdentities.get(record.id) === record.repository ||
        (!knownIdentities.has(record.id) && !reservedIds.has(record.id)),
    ),
    "A registration handoff cannot rename a pending identity or resurrect a known census identity.",
  );
  const censusIds = new Set(proposed.inventory.repositories.map((record) => record.id));
  const expectedDocs = new Map([
    // An active row absent from the complete census can only become a deleted tombstone.
    ...base.docsProtocol.repositories.map(
      (record) =>
        [
          record.repository_id,
          record.repository_lifecycle === "active" && !censusIds.has(record.repository_id)
            ? { ...record, repository_lifecycle: "deleted" }
            : renameDocsRecord(record, renamed.get(record.repository_id)),
        ] as const,
    ),
    ...moved.map((record) => [record.inventory.id, record.docs_protocol] as const),
    ...discovered.map((record) => {
      const evidence = proposedDocsById.get(record.id)?.classification_evidence;
      assert.ok(
        evidence,
        "A new census identity requires its dated pending classification evidence.",
      );
      return [record.id, pendingClassification(record, evidence)] as const;
    }),
  ]);
  assert.equal(
    proposed.docsProtocol.repositories.length,
    expectedDocs.size,
    "Handoff must preserve every existing Docs row and classify every census identity.",
  );
  const counts = proposed.docsProtocol.admission;
  assert.deepEqual(
    proposed.docsProtocol,
    {
      ...base.docsProtocol,
      snapshot_revision: proposed.docsProtocol.snapshot_revision,
      observed_at: proposed.inventory.observed_at,
      inventory_snapshot_revision: proposed.inventory.snapshot_revision,
      // The native Docs validator binds these counts to the proposed rows.
      admission: {
        ...base.docsProtocol.admission,
        expected_repository_count: counts.expected_repository_count,
        owned_repository_count: counts.owned_repository_count,
        external_repository_count: counts["external_repository_count"],
        fork_source_count: counts["fork_source_count"],
      },
      repositories: proposed.docsProtocol.repositories.map((record) =>
        expectedDocs.get(record.repository_id),
      ),
    },
    "Handoff must preserve Docs authority, move exact pending rows and classify new census identities only as pending.",
  );
  return { mode: "registration-handoff", moved: moved.length };
}

const renameRepositoryUrl = (url: string, from: string, to: string): string =>
  url.startsWith(`https://github.com/${from}/`)
    ? `https://github.com/${to}/${url.slice(`https://github.com/${from}/`.length)}`
    : url;

function renameRetainedRequirement(
  record: RetainedRegistrationRequirement,
  to: string | undefined,
): RetainedRegistrationRequirement {
  if (to === undefined) {
    return record;
  }
  const source = record.source_change;
  return {
    ...record,
    repository: to,
    source_change: {
      ...source,
      repository: to,
      pull_request_url: renameRepositoryUrl(source.pull_request_url, record.repository, to),
    },
  };
}

function renameDocsRecord(record: DocsRepository, to: string | undefined): DocsRepository {
  if (to === undefined) {
    return record;
  }
  const evidence = record["observed_default_branch_evidence"];
  return {
    ...record,
    repository: to,
    ...(isMapping(evidence) && typeof evidence["check_run_url"] === "string"
      ? {
          observed_default_branch_evidence: {
            ...evidence,
            check_run_url: renameRepositoryUrl(evidence["check_run_url"], record.repository, to),
          },
        }
      : {}),
  };
}

// The canonical unbound row for a census identity first seen by the handoff.
// Only its dated source observation comes from the proposal; no axis is positive.
function pendingClassification(
  record: InventoryRepository,
  evidence: NonNullable<DocsRepository["classification_evidence"]>,
): DocsRepository {
  return {
    repository: record.repository,
    repository_id: record.id,
    source_provenance: {
      kind: record.is_fork ? "fork" : "original",
      parent_repository: record.fork_parent,
    },
    governance_ownership: "organization_owned",
    repository_lifecycle: record.archived ? "archived" : "active",
    docs_role: "pending_classification",
    protocol_required: false,
    admission_status: "pending_classification",
    exact_package_version: null,
    exact_foundation_version: null,
    cohort_binding_status: "not_applicable",
    desired_cohort_id: null,
    observed_cohort_id: null,
    observed_cohort_record_digest: null,
    observed_cohort_event_digest: null,
    profile_path: null,
    caller_workflow_path: null,
    reusable_workflow_revision: null,
    qualification_evidence_path: null,
    fixed_gate_command: null,
    required_check_context: null,
    observed_default_branch_evidence: null,
    qualification: { status: "not_applicable", observed_revision: null, evidence_paths: [] },
    classification_evidence: {
      decision: "pending_onboarding",
      observed_revision: evidence.observed_revision,
      evidence_paths: evidence.evidence_paths,
      rationale: evidence.rationale,
      v2_qualification_coordinates: null,
    },
    exemption: null,
    required_check_exception_id: null,
  };
}

export interface RegistrationChangeInput {
  mode: RegistrationChangeMode;
  baseRevision: string;
  changedFiles: readonly string[];
  proposedInventory: unknown;
  proposedDocs: unknown;
  registrationsPath: string;
  censusPath?: string;
  asOf: string;
  readBaseFile: (path: string, revision: string) => Promise<Uint8Array | null>;
}
export interface RegistrationChangeValidators extends HistoricalPolicyValidators {
  references: (
    ledger: LedgerSnapshot,
    security: unknown,
    actions: unknown,
    inventory: InventorySnapshot,
    docs: DocsSnapshot,
    registrations: RegistrationScope,
  ) => void;
  currentInventory: (
    repositories: readonly unknown[],
    inventory: InventorySnapshot,
    docs: DocsSnapshot,
    registrations?: RegistrationScope,
  ) => unknown;
}

// The base-owned host supplies only materialized JSON and its exact Git reader.
// No candidate code, credential, observer or replacement ledger is accepted.
export async function verifyMaterializedRepositoryRegistrationChange(
  input: RegistrationChangeInput,
  validators: RegistrationChangeValidators,
): Promise<RegistrationTransitionResult> {
  const [schema, inventorySchema, docsProtocolSchema, ledgerSchema, security, actions] =
    await Promise.all([
      loadJson("governance/repository-registration-supplements.schema.json"),
      loadJson("governance/organization-repository-inventory.schema.json"),
      loadJson("governance/docs-protocol-policy-v2.schema.json"),
      loadJson("governance/executable-spec-qualification.schema.json"),
      loadJson("governance/code-security-defaults.json"),
      loadJson("governance/actions-policy.json"),
    ]);
  const readBase = async (path: string): Promise<unknown> => {
    const bytes = await input.readBaseFile(path, input.baseRevision);
    assert.ok(bytes, "Registration transition requires every exact base authority file.");
    return parseRepositoryRegistrationJson(Buffer.from(bytes).toString("utf8"));
  };
  const [inventoryValue, ledgerValue, docsValue, beforeValue, afterSource] = await Promise.all([
    readBase(INVENTORY_PATH),
    readBase(LEDGER_PATH),
    readBase(DOCS_PATH),
    readBase(REGISTRATION_PATH),
    readFile(input.registrationsPath, "utf8"),
  ]);
  const inventory = validateSchema<InventorySnapshot>(
    inventoryValue,
    inventorySchema,
    "Base inventory",
  );
  const ledger = validateSchema<LedgerSnapshot>(ledgerValue, ledgerSchema, "Historical ledger");
  const docs = validateSchema<DocsSnapshot>(docsValue, docsProtocolSchema, "Base Docs");
  const proposedInventory = validateSchema<InventorySnapshot>(
    input.proposedInventory,
    inventorySchema,
    "Proposed inventory",
  );
  const proposedDocs = validateSchema<DocsSnapshot>(
    input.proposedDocs,
    docsProtocolSchema,
    "Proposed Docs",
  );
  validators.ledger(ledger, ledgerSchema);
  const base = { inventory, ledger, docsProtocol: docs, asOf: input.asOf };
  const proposed = {
    inventory: proposedInventory,
    ledger,
    docsProtocol: proposedDocs,
    asOf: input.asOf,
  };
  const { validateRepositoryRegistrationSupplements } =
    createRepositoryRegistrationReader(validators);
  const before = validateRepositoryRegistrationSupplements(beforeValue, schema, {
    ...base,
    inventorySchema,
    docsProtocolSchema,
  });
  const after = validateRepositoryRegistrationSupplements(
    parseRepositoryRegistrationJson(afterSource),
    schema,
    { ...proposed, inventorySchema, docsProtocolSchema },
  );
  for (const [view, registrations] of [
    [base, before],
    [proposed, after],
  ] as const) {
    validators.inventory(view.inventory, inventorySchema);
    validators.docs(view.docsProtocol, docsProtocolSchema);
    validators.references(
      ledger,
      security,
      actions,
      view.inventory,
      view.docsProtocol,
      registrations,
    );
  }
  const result = validateRepositoryRegistrationTransition(before, after, {
    base,
    proposed,
    changedFiles: input.changedFiles,
  });
  assert.equal(
    result.mode,
    input.mode,
    "Materialized registration mode does not match the actual transition.",
  );
  if (result.mode === "registration-handoff") {
    assert.ok(input.censusPath, "Registration handoff requires a successful fresh native census.");
    try {
      const source = await readFile(input.censusPath, "utf8");
      assert.ok(Buffer.byteLength(source) <= 16 * 1024 * 1024);
      const observation: unknown = JSON.parse(source);
      assert.ok(
        observation !== null && typeof observation === "object" && !Array.isArray(observation),
      );
      assert.ok(
        "organization" in observation &&
          observation.organization === "agent-teams-ai" &&
          "registration_scope" in observation &&
          observation.registration_scope === before.observation_scope &&
          "registration_revision" in observation &&
          observation.registration_revision === before.registration_revision &&
          "drift_status" in observation &&
          observation.drift_status === "not_evaluated" &&
          "bootstrap_status" in observation &&
          observation.bootstrap_status === "not_evaluated" &&
          "bootstrap" in observation &&
          Array.isArray(observation.bootstrap) &&
          observation.bootstrap.length === 0 &&
          "repositories" in observation &&
          Array.isArray(observation.repositories) &&
          "repository_count" in observation &&
          observation.repository_count === observation.repositories.length,
      );
      assert.equal(observation.repositories.length, proposedInventory.repositories.length);
      validators.currentInventory(observation.repositories, proposedInventory, proposedDocs);
      validators.currentInventory(observation.repositories, proposedInventory, proposedDocs, after);
    } catch {
      // The native diff can name private repositories absent from the public PR.
      throw new Error(
        "Fresh native census does not match the proposed registration view; private diagnostics are not published.",
      );
    }
  } else {
    assert.equal(
      input.censusPath,
      undefined,
      "Pending registration updates do not consume census evidence.",
    );
  }
  return result;
}

export interface RegistrationExecutionPaths {
  mode: string;
  policy: string;
  inventory: string;
  registrations: string;
  execution: string;
  census?: string;
}
export interface RegistrationExecutionPorts {
  readBaseFile: RegistrationChangeInput["readBaseFile"];
  verifyController: (execution: unknown) => Promise<unknown>;
  validators: RegistrationChangeValidators;
}

async function materializedJson(path: string): Promise<unknown> {
  const info = await lstat(path);
  assert.ok(
    info.isFile() && info.size > 0 && info.size <= 1024 * 1024,
    "Registration execution requires bounded regular materialized JSON.",
  );
  const bytes = await readFile(path);
  return parseRepositoryRegistrationJson(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

// This owns only registration coordination. The unchanged Docs verifier runs
// separately after a successful handoff and retains all admission/recovery work.
export async function verifyRepositoryRegistrationExecution(
  paths: RegistrationExecutionPaths,
  ports: RegistrationExecutionPorts,
  asOf = new Date().toISOString(),
): Promise<{ registration_change: RegistrationTransitionResult; execution: Data }> {
  const mode = paths.mode;
  assert.ok(
    mode === "pending-registration" || mode === "registration-handoff",
    "Registration execution requires one fixed registration mode.",
  );
  const execution = await materializedJson(paths.execution);
  assert.deepEqual(
    await ports.verifyController(execution),
    execution,
    "The native controller must return the exact checked execution envelope.",
  );
  assert.ok(isMapping(execution), "The checked execution must be an object.");
  const baseRevision = execution["base"],
    changedFiles = execution["changed_files"];
  assert.ok(typeof baseRevision === "string", "The checked execution must contain its base.");
  assert.ok(
    Array.isArray(changedFiles) && changedFiles.every((path: unknown) => typeof path === "string"),
    "The checked execution must contain its complete changed-file list.",
  );
  const [proposedInventory, proposedDocs] = await Promise.all([
    materializedJson(paths.inventory),
    materializedJson(paths.policy),
  ]);
  const registrationChange = await verifyMaterializedRepositoryRegistrationChange(
    {
      mode,
      baseRevision,
      changedFiles,
      proposedInventory,
      proposedDocs,
      registrationsPath: paths.registrations,
      ...(paths.census === undefined ? {} : { censusPath: paths.census }),
      asOf,
      readBaseFile: ports.readBaseFile,
    },
    ports.validators,
  );
  assert.deepEqual(
    await ports.verifyController(execution),
    execution,
    "The native controller must preserve the checked execution after registration verification.",
  );
  return { registration_change: registrationChange, execution };
}

// The existing native exports remain the only controller, Git reader and policy
// owners. Validate the legacy boundary without admitting untyped semantic code.
export function createRepositoryRegistrationExecutionPorts(
  controller: unknown,
  governance: unknown,
  observer: unknown,
): RegistrationExecutionPorts {
  const invoke = (owner: unknown, name: string, args: unknown[]): unknown => {
    assert.ok(isMapping(owner), "Existing registration owner exports must be an object.");
    const callable = owner[name];
    assert.ok(typeof callable === "function", "Missing existing registration owner " + name);
    const result: unknown = Reflect.apply(callable, undefined, args);
    return result;
  };
  const validate = (name: string, args: unknown[]): void => {
    assert.equal(
      invoke(governance, name, args),
      undefined,
      "The existing governance validator must complete synchronously.",
    );
  };
  return {
    readBaseFile: async (path, revision) => {
      const bytes: unknown = await invoke(controller, "readAdmissionBaseFile", [path, revision]);
      assert.ok(
        bytes === null || Buffer.isBuffer(bytes),
        "Existing base reader must return bytes.",
      );
      return bytes;
    },
    verifyController: (execution) =>
      Promise.resolve(invoke(controller, "verifyAdmissionController", [execution])),
    validators: {
      inventory: (value, schema) =>
        validate("validateOrganizationRepositoryInventory", [value, schema]),
      ledger: (value, schema) => validate("validateExecutableSpecLedger", [value, schema]),
      docs: (value, schema) => validate("validateDocsProtocolPolicy", [value, schema]),
      references: (...args) => validate("validateGovernanceReferences", args),
      currentInventory: (...args) => {
        const result = invoke(observer, "assertRepositoryInventoryCurrent", args);
        assert.ok(
          isMapping(result) && !(result instanceof Promise),
          "Existing census comparison must complete synchronously.",
        );
        return result;
      },
    },
  };
}

async function productionPorts(): Promise<RegistrationExecutionPorts> {
  const [controller, governance, observer]: unknown[] = await Promise.all([
    import(new URL("./verify-docs-admission-change.mjs", import.meta.url).href),
    import(new URL("./governance-policy.mjs", import.meta.url).href),
    import(new URL("./observe-org-repository-inventory.mjs", import.meta.url).href),
  ]);
  return createRepositoryRegistrationExecutionPorts(controller, governance, observer);
}
function requiredEnvironment(name: string): string {
  const value = process.env[name];
  assert.ok(typeof value === "string" && value.length > 0, "Missing registration input " + name);
  return value;
}
async function main(): Promise<void> {
  const census = process.env["DOCS_REGISTRATION_CENSUS_PATH"];
  const paths: RegistrationExecutionPaths = {
    mode: requiredEnvironment("DOCS_REGISTRATION_MODE"),
    policy: requiredEnvironment("DOCS_ADMISSION_POLICY_PATH"),
    inventory: requiredEnvironment("DOCS_ADMISSION_INVENTORY_PATH"),
    registrations: requiredEnvironment("DOCS_ADMISSION_REGISTRATIONS_PATH"),
    execution: requiredEnvironment("DOCS_ADMISSION_EXECUTION_PATH"),
    ...(census ? { census } : {}),
  };
  console.log(
    JSON.stringify(await verifyRepositoryRegistrationExecution(paths, await productionPorts())),
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Let evaluation finish before importing the native owners, which import this
  // module themselves. Awaiting those imports here would create an ESM cycle.
  void main();
}
