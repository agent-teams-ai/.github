import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { validateSchema } from "./governance-schema.ts";
import {
  getQualityCommandOutput,
  QualityCommandExitError,
  runQualityCommand,
} from "./quality-process.ts";
import {
  createRepositoryRegistrationReader,
  createRepositoryRegistrationExecutionPorts,
  parseRepositoryRegistrationJson,
  projectCurrentRepositoryInventory,
  projectRepositoryRegistrations,
  requiredRepositoryBootstrapIds,
  validateRepositoryRegistrationTransition,
  verifyRepositoryRegistrationExecution,
} from "./repository-registration.ts";
import type {
  DocsRepository,
  DocsSnapshot,
  HistoricalPolicyValidators,
  InventorySnapshot,
  LedgerSnapshot,
  RegistrationContext,
  RegistrationScope,
  RepositoryRegistration,
  RegistrationTransitionContext,
  RegistrationExecutionPaths,
  RegistrationExecutionPorts,
} from "./repository-registration.ts";

const loadJson = async (path: string): Promise<unknown> =>
  JSON.parse(await readFile(path, "utf8")) as unknown;
// Immutable inputs keep pending/retirement fixtures valid after the live
// supplement becomes empty. They are historical test data, never census proof.
const FIXTURE_REVISION = "c4d1e9ebd998cfebf8a783828d392ddd84e1ef1f";
const FIXTURE_AS_OF = "2026-12-12T23:59:59Z";
const loadFixtureJson = async (path: string): Promise<unknown> =>
  JSON.parse(
    (
      await runQualityCommand({
        command: "git",
        args: ["show", `${FIXTURE_REVISION}:${path}`],
        cwd: process.cwd(),
        timeoutMs: 30_000,
      })
    ).stdout,
  ) as unknown;
const inventorySchema = await loadJson("governance/organization-repository-inventory.schema.json");
const ledgerSchema = await loadJson("governance/executable-spec-qualification.schema.json");
const docsProtocolSchema = await loadJson("governance/docs-protocol-policy-v2.schema.json");
const registrationSchema = await loadJson(
  "governance/repository-registration-supplements.schema.json",
);
const inventory = validateSchema<InventorySnapshot>(
  await loadFixtureJson("governance/organization-repository-inventory.json"),
  inventorySchema,
  "Inventory",
);
const ledger = validateSchema<LedgerSnapshot>(
  await loadFixtureJson("governance/executable-spec-qualification.json"),
  ledgerSchema,
  "Ledger",
);
const docsProtocol = validateSchema<DocsSnapshot>(
  await loadFixtureJson("governance/docs-protocol-policy-v2.json"),
  docsProtocolSchema,
  "Docs",
);
const registrations = validateSchema<RegistrationScope>(
  await loadFixtureJson("governance/repository-registration-supplements.json"),
  registrationSchema,
  "Registrations",
  [inventorySchema, docsProtocolSchema],
);
const registrationContext: RegistrationContext = {
  inventory,
  ledger,
  docsProtocol,
  inventorySchema,
  docsProtocolSchema,
  asOf: FIXTURE_AS_OF,
};
const validators: HistoricalPolicyValidators = {
  inventory: (value, schema) => {
    validateSchema(value, schema, "Inventory");
  },
  ledger: (value, schema) => {
    validateSchema(value, schema, "Ledger");
  },
  docs: (value, schema) => {
    validateSchema(value, schema, "Docs");
  },
};
const { validateRepositoryRegistrationSupplements } =
  createRepositoryRegistrationReader(validators);
const first = (scope: RegistrationScope): RepositoryRegistration => {
  const value = scope.repositories[0];
  assert.ok(value);
  return value;
};

void test("retained pending fixture preserves historical ownership while current governance still validates", () => {
  const scope = validateRepositoryRegistrationSupplements(
    registrations,
    registrationSchema,
    registrationContext,
  );
  const payment = scope.repositories.find(
    (record) => record.inventory.repository === "agent-teams-ai/payments-sdk",
  );
  assert.ok(payment);
  assert.equal(payment.owner_reference, "https://github.com/777genius");
  assert.equal(payment.executable_specification.specification_maturity, "not_assessed");
  assert.equal(payment.executable_specification.implementation_qualification, "not_qualified");
  assert.equal(payment.feature_module_standard.requirement, "full_adoption_all_production_modules");
  assert.equal(payment.docs_protocol.admission_status, "pending_classification");
  assert.ok(
    !inventory.repositories.some((record) => record.repository === payment.inventory.repository),
  );
  assert.equal(inventory.observed_at, "2026-09-16");
  assert.equal(ledger.snapshot_date, "2026-08-17");
  // Exercise the real retained entrypoint with its original semantic validators,
  // rather than claiming the isolated callback fixtures replace their invariants.
  assert.match(
    execFileSync(process.execPath, ["scripts/validate-governance.mjs"], {
      encoding: "utf8",
      timeout: 30_000,
    }),
    /Governance verified:/u,
  );
});

void test("registration rejects identity collisions, duplicate records and duplicated source coordinates", () => {
  const existing = inventory.repositories[0];
  assert.ok(existing);
  const mutations: ((value: RegistrationScope) => void)[] = [
    (value) => {
      first(value).inventory.id = existing.id;
    },
    (value) => {
      value.repositories.push(structuredClone(first(value)));
    },
    (value) => {
      const record = first(value),
        entry = record.source_change.entries[0];
      assert.ok(entry);
      record.source_change.entries.push({ ...entry, git_blob_sha: "a".repeat(40) });
    },
  ];
  for (const mutate of mutations) {
    const changed = structuredClone(registrations);
    mutate(changed);
    assert.throws(
      () =>
        validateRepositoryRegistrationSupplements(changed, registrationSchema, registrationContext),
      /collides|uniquely cover/u,
    );
  }
});

void test("registration cannot promote maturity, qualification, Docs admission or FMS conformance without a new proof contract", () => {
  const mutations: ((value: RepositoryRegistration) => void)[] = [
    (value) => {
      value.executable_specification.specification_maturity = "implemented_internal_slice";
    },
    (value) => {
      value.executable_specification.implementation_qualification =
        "partially_qualified_internal_slice";
    },
    (value) => {
      value.executable_specification.accepted_revision = "a".repeat(40);
    },
    (value) => {
      value.docs_protocol.admission_status = "admitted";
    },
    (value) => {
      value.feature_module_standard.qualification_status = "qualified";
    },
  ];
  for (const mutate of mutations) {
    const changed = structuredClone(registrations);
    mutate(first(changed));
    assert.throws(
      () =>
        validateRepositoryRegistrationSupplements(changed, registrationSchema, registrationContext),
      /JSON Schema|must remain pending/u,
    );
  }
});

void test("registration rejects stale authority basis, pre-creation observations and cross-repository source spoofing", () => {
  const mutations: ((value: RegistrationScope) => void)[] = [
    (value) => {
      value.complete_inventory_snapshot_revision = "2026-08-17.1";
    },
    (value) => {
      first(value).observed_at = "2026-10-18T00:00:00Z";
    },
    (value) => {
      first(value).observed_at = "2099-01-01T00:00:00Z";
    },
    (value) => {
      first(value).metadata_endpoint = "https://api.github.com/repos/agent-teams-ai/another";
    },
    (value) => {
      first(value).source_change.pull_request_url =
        "https://github.com/agent-teams-ai/another/pull/10";
    },
    (value) => {
      first(value).source_change.observed_head = "a".repeat(40);
    },
  ];
  for (const mutate of mutations) {
    const changed = structuredClone(registrations);
    mutate(changed);
    assert.throws(
      () =>
        validateRepositoryRegistrationSupplements(changed, registrationSchema, registrationContext),
      /exact historical|dated after creation|exact registered|same immutable source/u,
    );
  }
});

void test("registration JSON rejects duplicate keys before schema or status interpretation", () => {
  for (const source of [
    '{"registration_revision":"2026-10-23.1","registration_revision":"2026-10-24.1"}',
    '{"record":{"id":1,"id":2}}',
  ]) {
    assert.throws(() => parseRepositoryRegistrationJson(source), /duplicate record keys/u);
  }
});

void test("typed registration delegates each historical semantic validator and preserves the independent snapshots", async () => {
  const current = {
    inventory: validateSchema<InventorySnapshot>(
      await loadJson("governance/organization-repository-inventory.json"),
      inventorySchema,
      "Current inventory",
    ),
    ledger: validateSchema<LedgerSnapshot>(
      await loadJson("governance/executable-spec-qualification.json"),
      ledgerSchema,
      "Current ledger",
    ),
    docsProtocol: validateSchema<DocsSnapshot>(
      await loadJson("governance/docs-protocol-policy-v2.json"),
      docsProtocolSchema,
      "Current Docs",
    ),
  };
  const calls: string[] = [],
    before = structuredClone(current);
  const reader = createRepositoryRegistrationReader({
    inventory: (value, schema) => {
      calls.push("inventory");
      validators.inventory(value, schema);
    },
    ledger: (value, schema) => {
      calls.push("ledger");
      validators.ledger(value, schema);
    },
    docs: (value, schema) => {
      calls.push("docs");
      validators.docs(value, schema);
    },
  });
  const scope = await reader.loadRepositoryRegistrationScope(current);
  assert.deepEqual(calls, ["inventory", "ledger", "docs", "docs"]);
  const view = projectRepositoryRegistrations(current.inventory, current.docsProtocol, scope);
  assert.equal(
    view.inventoryRecords.length,
    current.inventory.repositories.length + scope.repositories.length,
  );
  assert.equal(
    view.docsRecords.length,
    current.docsProtocol.repositories.length + scope.repositories.length,
  );
  assert.deepEqual(current, before);
});

void test("historical Docs records may omit classification evidence without the projection inventing it", () => {
  const historical = structuredClone(docsProtocol);
  const controller = historical.repositories.find(
    (record) => record.repository === "agent-teams-ai/.github",
  );
  assert.ok(controller);
  delete controller.classification_evidence;
  const validated = validateSchema<DocsSnapshot>(historical, docsProtocolSchema, "Historical Docs");
  const projected = projectRepositoryRegistrations(inventory, validated, registrations);
  const retained = projected.docsRecords.find(
    (record) => record.repository === controller.repository,
  );
  assert.ok(retained);
  assert.equal(Object.hasOwn(retained, "classification_evidence"), false);
  assert.equal(retained.classification_evidence, undefined);
});

void test("current retirement projection preserves historical inputs and pending Payments registration", () => {
  const historical = structuredClone(inventory);
  const policy = structuredClone(docsProtocol);
  const supplement = structuredClone(registrations);
  const canary = policy.repositories.find(
    (record) => record.repository === "agent-teams-ai/docs-protocol-canary-20260817",
  );
  assert.ok(canary);
  canary.repository_lifecycle = "deleted";
  const before = structuredClone({ historical, policy, supplement });
  const view = projectRepositoryRegistrations(historical, policy, supplement);
  const current = projectCurrentRepositoryInventory(view.inventoryRecords, view.docsRecords);
  assert.equal(
    view.inventoryRecords.length,
    inventory.repositories.length + supplement.repositories.length,
  );
  assert.equal(current.length, inventory.repositories.length + supplement.repositories.length - 1);
  assert.ok(
    view.inventoryRecords.some(
      (record) => record.repository === "agent-teams-ai/docs-protocol-canary-20260817",
    ),
  );
  assert.ok(
    !current.some((record) => record.repository === "agent-teams-ai/docs-protocol-canary-20260817"),
  );
  const payment = current.find((record) => record.repository === "agent-teams-ai/payments-sdk");
  assert.ok(payment);
  assert.strictEqual(payment, first(supplement).inventory);
  assert.equal(
    first(supplement).feature_module_standard.requirement,
    "full_adoption_all_production_modules",
  );
  const keeper = current.find((record) => record.repository === "agent-teams-ai/custody-keeper");
  assert.equal(keeper?.id, 1477001557);
  assert.strictEqual(
    keeper,
    supplement.repositories.find((record) => record.inventory.id === 1477001557)?.inventory,
  );
  assert.deepEqual({ historical, policy, supplement }, before);
  assert.notStrictEqual(current, view.inventoryRecords);
});

void test("current retirement requires both exact identity fields and an explicit deleted lifecycle", () => {
  const records = [{ repository: "agent-teams-ai/current", id: 1, archived: false }];
  const tombstone = {
    repository: "agent-teams-ai/current",
    repository_id: 1,
    repository_lifecycle: "deleted",
  };
  assert.deepEqual(projectCurrentRepositoryInventory(records, [tombstone]), []);
  for (const docs of [
    [],
    [{ ...tombstone, repository_id: 2 }],
    [{ ...tombstone, repository: "agent-teams-ai/another" }],
    [{ ...tombstone, repository_lifecycle: "active" }],
    [{ ...tombstone, repository_lifecycle: "archived" }],
    [{ ...tombstone, repository_lifecycle: "transferred" }],
  ]) {
    assert.deepEqual(projectCurrentRepositoryInventory(records, docs), records);
  }
  const archived = [{ repository: "agent-teams-ai/current", id: 1, archived: true }];
  assert.deepEqual(projectCurrentRepositoryInventory(archived, [tombstone]), archived);
});

void test("current retirement cannot remove a different ID that reuses a historical name", () => {
  const records = [{ repository: "agent-teams-ai/recreated", id: 2, archived: false }];
  const policy = [
    {
      repository: "agent-teams-ai/recreated",
      repository_id: 1,
      repository_lifecycle: "deleted",
    },
    {
      repository: "agent-teams-ai/recreated",
      repository_id: 2,
      repository_lifecycle: "active",
    },
  ];
  assert.deepEqual(projectCurrentRepositoryInventory(records, policy), records);
});

void test("current retirement refuses ambiguous or invalid identity inputs instead of masking them", () => {
  const record = { repository: "agent-teams-ai/current", id: 1, archived: false };
  const tombstone = {
    repository: "agent-teams-ai/current",
    repository_id: 1,
    repository_lifecycle: "deleted",
  };
  for (const records of [
    [record, { ...record }],
    [record, { ...record, repository: "agent-teams-ai/another" }],
    [record, { ...record, id: 2 }],
    [{ ...record, id: 0 }],
    [{ ...record, id: Number.NaN }],
    [{ ...record, repository: "" }],
  ]) {
    assert.throws(
      () => projectCurrentRepositoryInventory(records, [tombstone]),
      /unambiguous inventory identities/u,
    );
  }
  for (const policy of [
    [tombstone, { ...tombstone }],
    [tombstone, { ...tombstone, repository_lifecycle: "active" }],
    [tombstone, { ...tombstone, repository: "agent-teams-ai/another" }],
    [
      { ...tombstone, repository_lifecycle: "active" },
      { ...tombstone, repository_id: 2, repository_lifecycle: "active" },
    ],
    [{ ...tombstone, repository_id: 0 }],
    [{ ...tombstone, repository_id: Number.NaN }],
    [{ ...tombstone, repository: "" }],
    [{ ...tombstone, repository_lifecycle: "unknown" }],
  ]) {
    assert.throws(
      () => projectCurrentRepositoryInventory([record], policy),
      /unambiguous Docs identities and lifecycle/u,
    );
  }
});

void test("current retirement retains real historical guards, live drift rejection and full-fleet admission", () => {
  // This JavaScript fixture executes the retained .mjs runtime boundary. Its
  // successful execution does not claim strict type coverage of those modules.
  const source = String.raw`
    import assert from "node:assert/strict";
    import { readFile } from "node:fs/promises";
    import {
      loadJson, validateRepositoryRegistrationSupplements, validateDocsProtocolPolicy,
      validateGovernanceReferences, validateOrganizationRepositoryInventory,
    } from "./scripts/governance-policy.mjs";
    import { assertRepositoryInventoryCurrent } from "./scripts/observe-org-repository-inventory.mjs";
    import { currentAdmissionScope } from "./scripts/verify-docs-cohort-evidence.mjs";
    import { POLICY_PATH } from "./scripts/docs-legacy-admission-recovery.mjs";
    import { readAdmissionBaseFile } from "./scripts/verify-docs-admission-change.mjs";
    const paths = ["organization-repository-inventory", "executable-spec-qualification",
      "code-security-defaults", "actions-policy", "docs-protocol-policy-v2"]
      .map((name) => "governance/" + name + ".json");
    const checkoutBytes = await Promise.all(paths.map((path) => readFile(path)));
    const bytes = await Promise.all(paths.map(async (path) => {
      const value = await readAdmissionBaseFile(path, "${FIXTURE_REVISION}");
      assert.ok(value);
      return value;
    }));
    const [inventory, ledger, security, actions, recordedPolicy] = bytes.map((value) => JSON.parse(value.toString("utf8")));
    const basePolicy = structuredClone(recordedPolicy);
    const canaryName = "agent-teams-ai/docs-protocol-canary-20260817";
    const prior = basePolicy.repositories.find((record) => record.repository === canaryName);
    assert.equal(prior.repository_id, 1336577313);
    assert.ok(["active", "deleted"].includes(prior.repository_lifecycle));
    // Keep this transition fixture usable after the actual data-only retirement.
    if (prior.repository_lifecycle === "deleted") {
      prior.repository_lifecycle = "active";
      basePolicy.admission.expected_repository_count += 1;
      basePolicy.admission.owned_repository_count += 1;
    }
    const policySchema = await loadJson("governance/docs-protocol-policy-v2.schema.json");
    validateOrganizationRepositoryInventory(inventory,
      await loadJson("governance/organization-repository-inventory.schema.json"));
    validateDocsProtocolPolicy(basePolicy, policySchema);
    const registrationBytes = await readAdmissionBaseFile(
      "governance/repository-registration-supplements.json", "${FIXTURE_REVISION}");
    const registrations = validateRepositoryRegistrationSupplements(
      JSON.parse(registrationBytes.toString("utf8")),
      await loadJson("governance/repository-registration-supplements.schema.json"),
      { inventory, ledger, docsProtocol: basePolicy, asOf: "${FIXTURE_AS_OF}",
        inventorySchema: await loadJson("governance/organization-repository-inventory.schema.json"),
        docsProtocolSchema: policySchema });
    const originals = structuredClone({ inventory, ledger, security, actions, basePolicy, registrations });
    const policy = structuredClone(basePolicy);
    const canary = policy.repositories.find((record) => record.repository === canaryName);
    assert.equal(canary.repository_id, 1336577313);
    canary.repository_lifecycle = "deleted";
    policy.admission.expected_repository_count -= 1;
    policy.admission.owned_repository_count -= 1;
    validateDocsProtocolPolicy(policy, policySchema);
    const verify = (docs = policy, historical = inventory, specification = ledger, defaults = security) =>
      validateGovernanceReferences(specification, defaults, actions, historical, docs, registrations);
    verify();
    assert.equal(currentAdmissionScope(policy, basePolicy, [POLICY_PATH]), null);
    for (const change of [
      (docs) => { docs.repositories = docs.repositories.filter((record) => record.repository !== canaryName); },
      (docs) => { docs.repositories.find((record) => record.repository === canaryName).repository_id += 1; },
      (docs) => { docs.repositories.find((record) => record.repository === canaryName).repository = "agent-teams-ai/another"; },
      (docs) => { docs.repositories.find((record) => record.repository === canaryName).repository_lifecycle = "archived"; },
      (docs) => { docs.repositories.find((record) => record.repository === canaryName).repository_lifecycle = "transferred"; },
    ]) {
      const changed = structuredClone(policy);
      change(changed);
      assert.throws(() => verify(changed), /documentation protocol identity must match the active inventory/u);
    }
    const changedLedger = structuredClone(ledger);
    changedLedger.repositories.find((record) => record.repository === canaryName).repository_id += 1;
    assert.throws(() => verify(policy, inventory, changedLedger), /active ledger identity/u);
    const changedSecurity = structuredClone(security);
    assert.equal(changedSecurity.repository_attachments[0].visibility, "private");
    changedSecurity.repository_attachments[0].visibility = "public";
    // A same-day attachment is a current claim; older dated claims are historical.
    changedSecurity.repository_attachments[0].observed_at = inventory.observed_at;
    assert.throws(() => verify(policy, inventory, ledger, changedSecurity), /security attachment identity/u);
    const declared = [...inventory.repositories, ...registrations.repositories.map((record) => record.inventory)];
    const liveRow = ({ repository, is_fork, ...record }) => ({ ...record, full_name: repository, fork: is_fork });
    const live = declared.filter((record) => record.id !== 1336577313).map(liveRow);
    assert.deepEqual(assertRepositoryInventoryCurrent(live, inventory, policy, registrations), {
      missingFromSnapshot: [], absentFromOrganization: [], structuralChanges: [], missingClassification: [],
    });
    const retired = liveRow(declared.find((record) => record.id === 1336577313));
    for (const present of [retired, { ...retired, id: 2000000017 }]) {
      assert.throws(() => assertRepositoryInventoryCurrent([...live, present], inventory, policy, registrations),
        /Organization repository inventory drift detected/u);
    }
    assert.deepEqual({ inventory, ledger, security, actions, basePolicy, registrations }, originals);
    assert.deepEqual(await Promise.all(paths.map((path) => readFile(path))), checkoutBytes);
    process.stdout.write("current-retirement-boundaries:PASS\n");
  `;
  assert.match(
    execFileSync(
      process.execPath,
      ["--input-type=module", "--eval", source, "repository-retirement-fixture.mjs"],
      {
        encoding: "utf8",
        timeout: 30_000,
        maxBuffer: 1024 * 1024,
      },
    ),
    /^current-retirement-boundaries:PASS\n$/u,
  );
});

void test("the shared synchronous schema boundary rejects invalid data and asynchronous schema claims", () => {
  const schema = {
    type: "object",
    properties: { id: { type: "number" } },
    required: ["id"],
    additionalProperties: false,
  };
  assert.deepEqual(validateSchema<{ id: number }>({ id: 1 }, schema, "Fixture"), { id: 1 });
  assert.throws(
    () => validateSchema({ id: "1" }, schema, "Fixture"),
    /Fixture does not satisfy its JSON Schema/u,
  );
  assert.throws(
    () => validateSchema({}, { $async: true, ...schema }, "Fixture"),
    /must validate synchronously/u,
  );
});

function handoffFixture(): {
  before: RegistrationScope;
  after: RegistrationScope;
  context: RegistrationTransitionContext;
} {
  const before = structuredClone(registrations);
  const repositories = [
    ...projectCurrentRepositoryInventory(inventory.repositories, docsProtocol.repositories),
    ...before.repositories.map((record) => record.inventory),
  ];
  const canonical = repositories
    .toSorted((left, right) => left.repository.localeCompare(right.repository, "en"))
    .map(
      (record) =>
        `${record.repository}\0${record.id}\0${record.created_at}\0${record.archived}\0${record.visibility}\0${record.default_branch}\0${record.is_fork}\0${JSON.stringify(record.fork_parent)}\n`,
    )
    .join("");
  const proposedInventory: InventorySnapshot = {
    ...inventory,
    snapshot_revision: "2026-12-12.2",
    observed_at: "2026-12-12",
    checksum_sha256: createHash("sha256").update(canonical).digest("hex"),
    repositories,
  };
  const proposedDocs: DocsSnapshot = {
    ...docsProtocol,
    snapshot_revision: "2026-12-12.2",
    observed_at: "2026-12-12",
    inventory_snapshot_revision: proposedInventory.snapshot_revision,
    admission: {
      ...docsProtocol.admission,
      expected_repository_count:
        docsProtocol.admission.expected_repository_count + before.repositories.length,
      owned_repository_count:
        docsProtocol.admission.owned_repository_count + before.repositories.length,
    },
    repositories: [
      ...docsProtocol.repositories,
      ...before.repositories.map((record) => record.docs_protocol),
    ],
  };
  return {
    before,
    after: {
      ...before,
      complete_inventory_snapshot_revision: proposedInventory.snapshot_revision,
      docs_policy_snapshot_revision: proposedDocs.snapshot_revision,
      repositories: [],
      retained_requirements: before.repositories.map((record) => ({
        repository: record.inventory.repository,
        repository_id: record.inventory.id,
        owner_reference: record.owner_reference,
        source_change: structuredClone(record.source_change),
        feature_module_standard: structuredClone(record.feature_module_standard),
      })),
    },
    context: {
      base: structuredClone(registrationContext),
      proposed: {
        inventory: structuredClone(proposedInventory),
        ledger: structuredClone(ledger),
        docsProtocol: structuredClone(proposedDocs),
        asOf: FIXTURE_AS_OF,
      },
      changedFiles: [
        "governance/organization-repository-inventory.json",
        "governance/docs-protocol-policy-v2.json",
        "governance/repository-registration-supplements.json",
      ],
    },
  };
}

void test("complete handoff moves all four exact pending classifications and retains the dated ledger", () => {
  const { before, after, context } = handoffFixture();
  const originals = structuredClone({ before, after, context });
  validateRepositoryRegistrationSupplements(before, registrationSchema, registrationContext);
  validateRepositoryRegistrationSupplements(after, registrationSchema, {
    ...context.proposed,
    inventorySchema,
    docsProtocolSchema,
  });
  assert.deepEqual(validateRepositoryRegistrationTransition(before, after, context), {
    mode: "registration-handoff",
    moved: 4,
  });
  assert.equal(after.registration_revision, "2026-12-12.1");
  assert.equal(context.proposed.ledger.snapshot_date, "2026-08-17");
  assert.deepEqual(requiredRepositoryBootstrapIds(after), requiredRepositoryBootstrapIds(before));
  assert.equal(after.retained_requirements?.length, 4);
  const projection = projectRepositoryRegistrations(
    context.proposed.inventory,
    context.proposed.docsProtocol,
    after,
  );
  assert.deepEqual(projection.inventoryRecords, context.proposed.inventory.repositories);
  assert.deepEqual(projection.docsRecords, context.proposed.docsProtocol.repositories);
  assert.deepEqual({ before, after, context }, originals);
});

void test("handoff cannot erase, invent or rewrite retained full-FMS requirements", () => {
  const mutations: ((scope: RegistrationScope) => void)[] = [
    (scope) => {
      delete scope.retained_requirements;
    },
    (scope) => {
      scope.retained_requirements = [];
    },
    (scope) => {
      scope.retained_requirements?.pop();
    },
    (scope) => {
      const retained = scope.retained_requirements?.[0];
      assert.ok(retained);
      scope.retained_requirements?.push({ ...retained, repository_id: 2000000099 });
    },
    (scope) => {
      const retained = scope.retained_requirements?.[0];
      assert.ok(retained);
      retained.source_change.observed_head = "a".repeat(40);
    },
    (scope) => {
      const retained = scope.retained_requirements?.[0];
      assert.ok(retained);
      retained.owner_reference = "https://github.com/another-owner";
    },
  ];
  for (const mutate of mutations) {
    const { before, after, context } = handoffFixture();
    mutate(after);
    assert.throws(
      () => validateRepositoryRegistrationTransition(before, after, context),
      /preserve retained registration requirements/u,
    );
  }
});

void test("retained requirements stay exact across pending refreshes and later census handoffs", () => {
  const { after: before, context: initial } = handoffFixture();
  const sameBasis: RegistrationTransitionContext = {
    base: initial.proposed,
    proposed: initial.proposed,
    changedFiles: ["governance/repository-registration-supplements.json"],
  };
  assert.deepEqual(
    validateRepositoryRegistrationTransition(before, structuredClone(before), sameBasis),
    {
      mode: "pending-registration",
      moved: 0,
    },
  );
  const removed = structuredClone(before);
  removed.retained_requirements?.pop();
  assert.throws(
    () => validateRepositoryRegistrationTransition(before, removed, sameBasis),
    /preserve retained registration requirements/u,
  );
  const proposed = structuredClone(initial.proposed);
  proposed.inventory.snapshot_revision = "2026-12-12.3";
  proposed.docsProtocol.snapshot_revision = "2026-12-12.3";
  proposed.docsProtocol.inventory_snapshot_revision = proposed.inventory.snapshot_revision;
  const after = {
    ...structuredClone(before),
    complete_inventory_snapshot_revision: proposed.inventory.snapshot_revision,
    docs_policy_snapshot_revision: proposed.docsProtocol.snapshot_revision,
  };
  const context = { ...initial, base: initial.proposed, proposed };
  validateRepositoryRegistrationSupplements(after, registrationSchema, {
    ...proposed,
    inventorySchema,
    docsProtocolSchema,
  });
  assert.deepEqual(validateRepositoryRegistrationTransition(before, after, context), {
    mode: "registration-handoff",
    moved: 0,
  });
  assert.equal(after.retained_requirements?.length, 4);
  after.retained_requirements?.pop();
  assert.throws(
    () => validateRepositoryRegistrationTransition(before, after, context),
    /preserve retained registration requirements/u,
  );
});

function rewriteCheckRunUrl(record: DocsRepository, rewrite: (url: string) => string): void {
  const evidence = record["observed_default_branch_evidence"];
  assert.ok(
    evidence !== null &&
      typeof evidence === "object" &&
      "check_run_url" in evidence &&
      typeof evidence.check_run_url === "string",
  );
  Object.assign(evidence, { check_run_url: rewrite(evidence.check_run_url) });
}

void test("census handoff follows a GitHub rename by stable ID and nothing else", () => {
  const { after: before, context: initial } = handoffFixture();
  const renameFixture = () => {
    const proposed = structuredClone(initial.proposed);
    proposed.inventory.snapshot_revision = "2026-12-12.3";
    proposed.docsProtocol.snapshot_revision = "2026-12-12.3";
    proposed.docsProtocol.inventory_snapshot_revision = proposed.inventory.snapshot_revision;
    const after = {
      ...structuredClone(before),
      complete_inventory_snapshot_revision: proposed.inventory.snapshot_revision,
      docs_policy_snapshot_revision: proposed.docsProtocol.snapshot_revision,
    };
    const rename = (id: number, to: string) => {
      const row = proposed.inventory.repositories.find((record) => record.id === id);
      const docs = proposed.docsProtocol.repositories.find((record) => record.repository_id === id);
      assert.ok(row && docs);
      const url = (value: string) => value.replace(`/${row.repository}/`, `/${to}/`);
      if (docs["observed_default_branch_evidence"] !== null) {
        rewriteCheckRunUrl(docs, url);
      }
      for (const retained of after.retained_requirements ?? []) {
        if (retained.repository_id === id) {
          retained.repository = retained.source_change.repository = to;
          retained.source_change.pull_request_url = url(retained.source_change.pull_request_url);
        }
      }
      row.repository = docs.repository = to;
    };
    const retainedId = before.retained_requirements?.[0]?.repository_id;
    assert.ok(retainedId);
    rename(retainedId, "agent-teams-ai/renamed-retained");
    rename(1314129620, "agent-teams-ai/renamed-runtime");
    return {
      before,
      after,
      context: { ...initial, base: initial.proposed, proposed },
    };
  };
  const value = renameFixture();
  validateRepositoryRegistrationSupplements(value.after, registrationSchema, {
    ...value.context.proposed,
    inventorySchema,
    docsProtocolSchema,
  });
  assert.deepEqual(
    validateRepositoryRegistrationTransition(value.before, value.after, value.context),
    {
      mode: "registration-handoff",
      moved: 0,
    },
  );
  const mutations: [string, (fixture: ReturnType<typeof renameFixture>) => void, RegExp][] = [
    [
      "stale retained name",
      (fixture) => {
        const retained = fixture.after.retained_requirements?.[0];
        assert.ok(retained);
        retained.repository = before.retained_requirements?.[0]?.repository ?? "";
      },
      /preserve retained registration requirements/u,
    ],
    [
      "stale evidence URL",
      (fixture) =>
        rewriteCheckRunUrl(censusRow(fixture, 1314129620), (url) =>
          url.replace("renamed-runtime", "agent-runtime"),
        ),
      /preserve Docs authority/u,
    ],
    [
      "Docs name without census rename",
      (fixture) => void (censusRow(fixture, 1310245598).repository = "agent-teams-ai/other"),
      /preserve Docs authority/u,
    ],
  ];
  for (const [name, mutate, expected] of mutations) {
    const fixture = renameFixture();
    mutate(fixture);
    assert.throws(
      () =>
        validateRepositoryRegistrationTransition(fixture.before, fixture.after, fixture.context),
      expected,
      name,
    );
  }
  // A pending registration has no census identity yet, so its name stays exact.
  const pending = handoffFixture();
  const moved = pending.context.proposed.inventory.repositories.find(
    (record) => record.id === first(pending.before).inventory.id,
  );
  assert.ok(moved);
  moved.repository = "agent-teams-ai/renamed-pending";
  assert.throws(
    () => validateRepositoryRegistrationTransition(pending.before, pending.after, pending.context),
    /same active original identity/u,
  );
});

void test("retained requirements reject identity/source spoofing and positive qualification", () => {
  const mutations: ((scope: RegistrationScope) => void)[] = [
    (scope) => {
      const retained = scope.retained_requirements?.[0];
      assert.ok(retained);
      scope.retained_requirements?.push(structuredClone(retained));
    },
    (scope) => {
      const retained = scope.retained_requirements?.[0];
      assert.ok(retained);
      retained.repository_id = 2000000099;
    },
    (scope) => {
      const retained = scope.retained_requirements?.[0];
      assert.ok(retained);
      retained.source_change.repository = "agent-teams-ai/another";
    },
    (scope) => {
      const retained = scope.retained_requirements?.[0];
      assert.ok(retained);
      retained.source_change.entries = retained.source_change.entries.filter(
        (entry) => entry.path !== retained.feature_module_standard.profile_path,
      );
    },
    (scope) => {
      const retained = scope.retained_requirements?.[0];
      assert.ok(retained);
      retained.feature_module_standard.qualification_status = "qualified";
    },
    (scope) => {
      scope.repositories.push(structuredClone(first(registrations)));
    },
  ];
  for (const mutate of mutations) {
    const { after, context } = handoffFixture();
    mutate(after);
    assert.throws(() =>
      validateRepositoryRegistrationSupplements(after, registrationSchema, {
        ...context.proposed,
        inventorySchema,
        docsProtocolSchema,
      }),
    );
  }
});

void test("retained requirements preserve an exact deleted tombstone without inventing inventory rows", () => {
  const { after, context } = handoffFixture();
  const retired = after.retained_requirements?.[0];
  assert.ok(retired);
  context.proposed.inventory.repositories = context.proposed.inventory.repositories.filter(
    (record) => record.id !== retired.repository_id,
  );
  const docs = context.proposed.docsProtocol.repositories.find(
    (record) => record.repository_id === retired.repository_id,
  );
  assert.ok(docs);
  docs.repository_lifecycle = "deleted";
  const validate = () =>
    validateRepositoryRegistrationSupplements(after, registrationSchema, {
      ...context.proposed,
      inventorySchema,
      docsProtocolSchema,
    });
  validate();
  assert.ok(requiredRepositoryBootstrapIds(after).has(retired.repository_id));
  docs.repository_lifecycle = "active";
  assert.throws(validate, /exact canonical inventory\/Docs identity/u);
});

void test("pending additions and genuine forward refreshes stay separate from census handoff", () => {
  const after = structuredClone(registrations);
  const before = {
    ...structuredClone(registrations),
    repositories: registrations.repositories.slice(0, -1),
  };
  before.registration_revision = "2026-12-11.1";
  const context: RegistrationTransitionContext = {
    base: registrationContext,
    proposed: registrationContext,
    changedFiles: [
      "governance/repository-registration-supplements.json",
      "docs/development/typescript-starter-managed-onboarding.md",
    ],
  };
  validateRepositoryRegistrationSupplements(before, registrationSchema, registrationContext);
  validateRepositoryRegistrationSupplements(after, registrationSchema, registrationContext);
  assert.deepEqual(validateRepositoryRegistrationTransition(before, after, context), {
    mode: "pending-registration",
    moved: 0,
  });
  const refreshed = structuredClone(after);
  first(refreshed).observed_at = FIXTURE_AS_OF;
  validateRepositoryRegistrationSupplements(refreshed, registrationSchema, registrationContext);
  assert.equal(
    validateRepositoryRegistrationTransition(after, refreshed, context).mode,
    "pending-registration",
  );
  first(refreshed).observed_at = "2026-10-18T00:00:00Z";
  assert.throws(
    () => validateRepositoryRegistrationTransition(after, refreshed, context),
    /cannot backdate/u,
  );
  assert.throws(
    () => validateRepositoryRegistrationTransition(after, before, context),
    /atomic inventory/u,
  );
});

void test("empty scope retains semantic validation and rejects invalid, future or rewritten revision dates", () => {
  const empty = { ...structuredClone(registrations), repositories: [] };
  let docsCalls = 0;
  const reader = createRepositoryRegistrationReader({
    ...validators,
    docs: (value, schema) => {
      docsCalls++;
      validators.docs(value, schema);
    },
  });
  reader.validateRepositoryRegistrationSupplements(empty, registrationSchema, registrationContext);
  assert.equal(docsCalls, 1);
  const view = projectRepositoryRegistrations(inventory, docsProtocol, empty);
  assert.deepEqual(view.inventoryRecords, inventory.repositories);
  assert.deepEqual(view.docsRecords, docsProtocol.repositories);
  for (const revision of ["2026-02-30.1", "2099-01-01.1"]) {
    assert.throws(
      () =>
        reader.validateRepositoryRegistrationSupplements(
          { ...empty, registration_revision: revision },
          registrationSchema,
          registrationContext,
        ),
      /real, nonfuture/u,
    );
  }
  const fixture = handoffFixture();
  fixture.after.registration_revision = "2026-12-12.2";
  assert.throws(
    () => validateRepositoryRegistrationTransition(fixture.before, fixture.after, fixture.context),
    /retain the exact previous/u,
  );
  const nonempty = structuredClone(registrations);
  nonempty.repositories = nonempty.repositories.slice(0, -1);
  assert.throws(
    () =>
      validateRepositoryRegistrationSupplements(nonempty, registrationSchema, registrationContext),
    /latest individual observation/u,
  );
  nonempty.registration_revision = "2026-12-11.1";
  validateRepositoryRegistrationSupplements(nonempty, registrationSchema, registrationContext);
  const newerInventory = {
    ...inventory,
    snapshot_revision: "2026-12-12.2",
    observed_at: "2026-12-12",
  };
  nonempty.complete_inventory_snapshot_revision = newerInventory.snapshot_revision;
  assert.throws(
    () =>
      validateRepositoryRegistrationSupplements(nonempty, registrationSchema, {
        ...registrationContext,
        inventory: newerInventory,
      }),
    /dated after creation/u,
  );
});

void test("handoff rejects missing absorption, changed authorities and incomplete changed-file scope", () => {
  const mutations: ((value: ReturnType<typeof handoffFixture>) => void)[] = [
    (value) => {
      value.context.changedFiles = value.context.changedFiles.slice(1);
    },
    (value) => {
      value.context.changedFiles = [
        ...value.context.changedFiles,
        "governance/executable-spec-qualification.json",
      ];
    },
    (value) => {
      value.context.proposed.ledger = { ...ledger, ledger_revision: "2026-08-17.2" };
    },
    (value) => {
      value.context.proposed.inventory.repositories = inventory.repositories;
    },
    (value) => {
      const moved = value.context.proposed.inventory.repositories.find(
        (row) => row.id === first(value.before).inventory.id,
      );
      assert.ok(moved);
      moved.repository = "agent-teams-ai/renamed";
    },
    (value) => {
      const previous = value.context.proposed.docsProtocol.repositories[0];
      assert.ok(previous);
      previous.admission_status = "pending_classification";
    },
    (value) => {
      value.context.proposed.docsProtocol.protocol = { package: "unreviewed" };
    },
    (value) => {
      const moved = value.context.proposed.docsProtocol.repositories.at(-1);
      assert.ok(moved);
      moved.admission_status = "admitted";
    },
    (value) => {
      value.after.repositories.push(structuredClone(first(value.before)));
    },
  ];
  for (const mutate of mutations) {
    const value = structuredClone(handoffFixture());
    mutate(value);
    assert.throws(() =>
      validateRepositoryRegistrationTransition(value.before, value.after, value.context),
    );
  }
});

// Census-only identities use real 2026-12-12 coordinates; this is not census proof.
const RETIRED_FIXTURE_ID = 1341702691;
function censusHandoffFixture(): ReturnType<typeof handoffFixture> {
  const value = handoffFixture();
  const { inventory: census, docsProtocol: docs } = value.context.proposed;
  const template = docs.repositories.find((row) => row.repository === "agent-teams-ai/get-modular");
  const evidence = template?.classification_evidence;
  assert.ok(template && evidence);
  const discovered = [
    {
      repository: "agent-teams-ai/account-gateway",
      id: 1402347800,
      created_at: "2026-10-02T20:55:54Z",
      archived: false,
      visibility: "public",
      default_branch: "main",
      is_fork: false,
      fork_parent: null,
    },
    {
      repository: "agent-teams-ai/sub2api",
      id: 1402588123,
      created_at: "2026-10-03T03:04:16Z",
      archived: true,
      visibility: "public",
      default_branch: "main",
      is_fork: true,
      fork_parent: "Wei-Shaw/sub2api",
    },
  ];
  census.repositories = [
    ...census.repositories.filter((row) => row.id !== RETIRED_FIXTURE_ID),
    ...discovered,
  ];
  docs.repositories = [
    ...docs.repositories.map((row) =>
      row.repository_id === RETIRED_FIXTURE_ID ? { ...row, repository_lifecycle: "deleted" } : row,
    ),
    ...discovered.map((record) => ({
      ...structuredClone(template),
      repository: record.repository,
      repository_id: record.id,
      repository_lifecycle: record.archived ? "archived" : "active",
      source_provenance: {
        kind: record.is_fork ? "fork" : "original",
        parent_repository: record.fork_parent,
      },
      classification_evidence: {
        ...structuredClone(evidence),
        observed_revision: "1".repeat(40),
        evidence_paths: ["README.md"],
        rationale: "Observed by the complete census; Docs applicability remains pending.",
      },
    })),
  ];
  return value;
}

function censusRow(fixture: ReturnType<typeof handoffFixture>, id: number) {
  const found = fixture.context.proposed.docsProtocol.repositories.find(
    (record) => record.repository_id === id,
  );
  assert.ok(found);
  return found;
}

void test("handoff accepts census-only identities only as canonical pending rows and retires absent rows", () => {
  const value = censusHandoffFixture();
  const originals = structuredClone(value);
  assert.deepEqual(
    validateRepositoryRegistrationTransition(value.before, value.after, value.context),
    { mode: "registration-handoff", moved: 4 },
  );
  assert.deepEqual(value, originals);
  const mutations: [string, (fixture: ReturnType<typeof handoffFixture>) => void][] = [
    [
      "missing pending row",
      (fixture) => {
        fixture.context.proposed.docsProtocol.repositories =
          fixture.context.proposed.docsProtocol.repositories.filter(
            (record) => record.repository_id !== 1402347800,
          );
      },
    ],
    ["positive role", (fixture) => void (censusRow(fixture, 1402347800).docs_role = "consumer")],
    [
      "positive admission",
      (fixture) => void (censusRow(fixture, 1402347800).admission_status = "admitted"),
    ],
    [
      "exemption",
      (fixture) => {
        const record = censusRow(fixture, 1402588123);
        record.governance_ownership = "external";
        record.docs_role = "not_applicable";
        record.admission_status = "exception";
      },
    ],
    [
      "classification decision",
      (fixture) => {
        const evidence = censusRow(fixture, 1402347800).classification_evidence;
        assert.ok(evidence);
        evidence.decision = "not_applicable_test_fixture";
      },
    ],
    [
      "archived lifecycle",
      (fixture) => void (censusRow(fixture, 1402588123).repository_lifecycle = "active"),
    ],
    [
      "fork provenance",
      (fixture) => void (censusRow(fixture, 1402588123).source_provenance.parent_repository = null),
    ],
    [
      "retired row edited",
      (fixture) => void (censusRow(fixture, RETIRED_FIXTURE_ID).admission_status = "exception"),
    ],
    [
      "census row retired",
      (fixture) => void (censusRow(fixture, 1316243988).repository_lifecycle = "deleted"),
    ],
    [
      "resurrected tombstone",
      (fixture) => {
        fixture.context.proposed.inventory.repositories.push({
          repository: "agent-teams-ai/craig-meeting-gateway",
          id: 1319652670,
          created_at: "2026-08-01T00:00:00Z",
          archived: false,
          visibility: "public",
          default_branch: "main",
          is_fork: false,
          fork_parent: null,
        });
      },
    ],
  ];
  for (const [name, mutate] of mutations) {
    const fixture = censusHandoffFixture();
    mutate(fixture);
    assert.throws(
      () =>
        validateRepositoryRegistrationTransition(fixture.before, fixture.after, fixture.context),
      Error,
      name,
    );
  }
});

void test("registration execution binds the native controller before and after the transition", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "registration-execution-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const paths: RegistrationExecutionPaths = {
    mode: "pending-registration",
    policy: join(directory, "policy.json"),
    inventory: join(directory, "inventory.json"),
    registrations: join(directory, "registrations.json"),
    execution: join(directory, "execution.json"),
  };
  // These are unit port inputs, not live API responses or census evidence.
  const execution = {
    base: FIXTURE_REVISION,
    changed_files: ["governance/repository-registration-supplements.json"],
  };
  await Promise.all([
    writeFile(paths.policy, JSON.stringify(docsProtocol)),
    writeFile(paths.inventory, JSON.stringify(inventory)),
    writeFile(paths.registrations, JSON.stringify(registrations)),
    writeFile(paths.execution, JSON.stringify(execution)),
  ]);
  const baseFiles = new Map<string, unknown>([
    ["governance/organization-repository-inventory.json", inventory],
    ["governance/executable-spec-qualification.json", ledger],
    ["governance/docs-protocol-policy-v2.json", docsProtocol],
    ["governance/repository-registration-supplements.json", registrations],
  ]);
  const calls: string[] = [];
  const ports: RegistrationExecutionPorts = {
    readBaseFile: async (path, revision) => {
      assert.equal(revision, FIXTURE_REVISION);
      calls.push("base:" + path);
      assert.ok(baseFiles.has(path));
      return Buffer.from(JSON.stringify(baseFiles.get(path)));
    },
    verifyController: async (value) => {
      calls.push("controller");
      return value;
    },
    validators: {
      ...validators,
      references: () => {
        calls.push("references");
      },
      currentInventory: () => assert.fail("Pending registration must not consume census output."),
    },
  };
  assert.deepEqual(await verifyRepositoryRegistrationExecution(paths, ports, FIXTURE_AS_OF), {
    registration_change: { mode: "pending-registration", moved: 0 },
    execution,
  });
  assert.equal(calls[0], "controller");
  assert.equal(calls.at(-1), "controller");
  assert.equal(calls.filter((entry) => entry === "controller").length, 2);
  assert.equal(calls.filter((entry) => entry.startsWith("base:")).length, 4);

  calls.length = 0;
  await assert.rejects(
    verifyRepositoryRegistrationExecution({ ...paths, mode: "admission" }, ports),
    /fixed registration mode/u,
  );
  assert.deepEqual(calls, []);
  await assert.rejects(
    verifyRepositoryRegistrationExecution({ ...paths, execution: directory }, ports),
    /bounded regular/u,
  );
  assert.deepEqual(calls, []);
  await assert.rejects(
    verifyRepositoryRegistrationExecution(
      paths,
      {
        ...ports,
        verifyController: () => Promise.reject(new Error("native controller changed before")),
      },
      FIXTURE_AS_OF,
    ),
    /controller changed before/u,
  );
  assert.deepEqual(calls, []);
  await assert.rejects(
    verifyRepositoryRegistrationExecution(
      paths,
      {
        ...ports,
        verifyController: () => Promise.resolve({}),
      },
      FIXTURE_AS_OF,
    ),
    /exact checked execution/u,
  );
  let reads = 0;
  await assert.rejects(
    verifyRepositoryRegistrationExecution(
      paths,
      {
        ...ports,
        verifyController: async (value) => {
          if (++reads === 2) {
            throw new Error("native controller changed after");
          }
          return value;
        },
      },
      FIXTURE_AS_OF,
    ),
    /controller changed after/u,
  );
  assert.equal(reads, 2);
  await assert.rejects(
    verifyRepositoryRegistrationExecution(
      paths,
      {
        ...ports,
        readBaseFile: () => Promise.resolve(null),
      },
      FIXTURE_AS_OF,
    ),
    /every exact base authority/u,
  );
});

void test("native port boundary rejects missing exports and malformed legacy results", async () => {
  const incomplete = createRepositoryRegistrationExecutionPorts({}, {}, {});
  await assert.rejects(
    incomplete.readBaseFile("file", FIXTURE_REVISION),
    /Missing existing registration owner/u,
  );
  await assert.rejects(
    createRepositoryRegistrationExecutionPorts(
      { readAdmissionBaseFile: () => "text" },
      {},
      {},
    ).readBaseFile("file", FIXTURE_REVISION),
    /must return bytes/u,
  );
  assert.throws(() => incomplete.validators.docs({}, {}), /Missing existing registration owner/u);
  assert.throws(
    () =>
      createRepositoryRegistrationExecutionPorts(
        {},
        {
          validateDocsProtocolPolicy: () => Promise.resolve(),
        },
        {},
      ).validators.docs({}, {}),
    /complete synchronously/u,
  );
  assert.throws(
    () =>
      createRepositoryRegistrationExecutionPorts(
        {},
        {},
        {
          assertRepositoryInventoryCurrent: () => Promise.resolve({}),
        },
      ).validators.currentInventory([], inventory, docsProtocol),
    /complete synchronously/u,
  );
  const bytes = Buffer.from("native-bytes");
  const valid = createRepositoryRegistrationExecutionPorts(
    { readAdmissionBaseFile: () => bytes },
    {},
    {},
  );
  assert.deepEqual(await valid.readBaseFile("file", FIXTURE_REVISION), bytes);
});

void test("actual registration CLI resolves the native owner cycle and rejects an unsupported mode", async () => {
  await assert.rejects(
    runQualityCommand({
      command: process.execPath,
      args: ["scripts/repository-registration.ts"],
      cwd: process.cwd(),
      environment: {
        PATH: process.env["PATH"] ?? "",
        DOCS_REGISTRATION_MODE: "unsupported-mode",
        DOCS_ADMISSION_POLICY_PATH: "unused-policy.json",
        DOCS_ADMISSION_INVENTORY_PATH: "unused-inventory.json",
        DOCS_ADMISSION_REGISTRATIONS_PATH: "unused-registrations.json",
        DOCS_ADMISSION_EXECUTION_PATH: "unused-execution.json",
      },
      timeoutMs: 30_000,
    }),
    (error: unknown) => {
      assert.ok(error instanceof QualityCommandExitError);
      assert.equal(error.exitCode, 1);
      assert.match(getQualityCommandOutput(error)?.stderr ?? "", /fixed registration mode/u);
      assert.equal(getQualityCommandOutput(error)?.stdout, "");
      return true;
    },
  );
});
