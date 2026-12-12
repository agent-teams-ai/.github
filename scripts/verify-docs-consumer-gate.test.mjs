import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { chmod, lstat, mkdir, mkdtemp, opendir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import { Script, createContext } from "node:vm";

import { parseDocument, stringify as stringifyYaml } from "yaml";
import { validateDocsProtocolPolicy } from "./governance-policy.mjs";
import { verifyDocsCohortV2SupportingEvidence } from "./verify-docs-cohort-v2-receipt.mjs";
import {
  docsQualificationNodeVersion,
  docsQualificationPnpmVersion,
} from "./docs-managed-runtime-policy.ts";

import {
  cohortEventDigest,
  cohortRecordDigest,
  validateDocsQualifiedCohorts,
  DOCS_COHORT_V2_DEPENDENCY_EDGES,
  DOCS_COHORT_V2_PACKAGES,
  DOCS_COHORT_V3_CURRENT_RUNTIME,
  docsRuntimeClosureAuthority,
  docsRuntimeClosureEvidence,
  docsRuntimeClosureV2Evidence,
} from "./docs-cohort-policy.mjs";
import {
  authorizeConsumerGate,
  canonicalManagedProjection,
  CURRENT_CONTROLLER_DATA_PATHS,
  currentDocsAdmissionPolicySource,
  GatePolicyError,
  gateErrorCode,
  managedStateDigest,
  parseJsonStrict,
  parseYamlStrict,
  runQualificationV3Command,
  shouldRunDocsGate,
  trustedInstallWorkspaceConfig,
  validateExactPnpmLock,
  validateQualificationContractV2Structure,
} from "./verify-docs-consumer-gate.mjs";

const SHA = "1".repeat(40);
const BLOB_SHA = "2".repeat(40);
const DIGEST = `sha256:${"3".repeat(64)}`;
const INTEGRITY = `sha512-${"A".repeat(86)}==`;
const TRANSITIVE_INTEGRITY = `sha512-${"T".repeat(86)}==`;
const REPOSITORY_ID = 1314129620;
const REPOSITORY = "agent-teams-ai/agent-runtime";
const COHORT_ID = "docs-2026-08-18-rc1";
const GENERATION3_COORDINATES = Object.freeze({
  profile_schema_version: 4,
  cohort_schema_version: 3,
  managed_state_schema_version: 3,
  receipt_schema_version: 1,
  execution_envelope_schema_version: 1,
  evidence_class: "cohort-v3-supporting-canary",
});
const CALLER = `name: Documentation Protocol

on:
  pull_request:
  merge_group:
  push:

permissions:
  contents: read
  id-token: write

jobs:
  docs-protocol:
    uses: agent-teams-ai/.github/.github/workflows/docs-protocol-check.yml@${SHA}
`;

function digest(source) {
  return `sha256:${createHash("sha256").update(source).digest("hex")}`;
}

function canonical(value) {
  if (Array.isArray(value)) {
    return `[${value.map(canonical).join(",")}]`;
  }
  if (value !== null && typeof value === "object") {
    return `{${Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, entry]) => `${JSON.stringify(key)}:${canonical(entry)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function receiptCanonical(value) {
  return Array.isArray(value)
    ? `[${value.map(receiptCanonical).join(",")}]`
    : value !== null && typeof value === "object"
      ? `{${Object.entries(value)
          .sort(([a], [b]) => Buffer.compare(Buffer.from(a), Buffer.from(b)))
          .map(([key, entry]) => `${JSON.stringify(key)}:${receiptCanonical(entry)}`)
          .join(",")}}`
      : JSON.stringify(value);
}

const INSTALLED_TREE_DIGEST_DOMAIN = "agent-teams.docs-installed-package-tree/v2";

function updateTreeDigestField(hash, value) {
  const bytes = Buffer.isBuffer(value) ? value : Buffer.from(value, "utf8");
  const length = Buffer.alloc(8);
  length.writeBigUInt64BE(BigInt(bytes.byteLength));
  hash.update(length).update(bytes);
}

async function installedTreeEntries(root) {
  const rootMetadata = await lstat(root);
  assert(
    rootMetadata.isDirectory() && !rootMetadata.isSymbolicLink(),
    "installed fixture tree root is not a directory.",
  );
  const entries = [{ kind: "directory", path: "", absolute: root }];
  async function visit(current) {
    const handle = await opendir(current);
    for await (const entry of handle) {
      const path = join(current, entry.name);
      const portable = relative(root, path).split(sep).join("/");
      assert(!entry.isSymbolicLink(), `${portable} installed fixture tree contains a symlink.`);
      if (entry.isDirectory()) {
        entries.push({ kind: "directory", path: portable, absolute: path });
        await visit(path);
      } else {
        assert(entry.isFile(), `${portable} installed fixture tree contains a non-file entry.`);
        entries.push({ kind: "file", path: portable, absolute: path });
      }
    }
  }
  await visit(root);
  entries.sort((left, right) =>
    Buffer.compare(
      Buffer.from(`${left.kind}\0${left.path}`),
      Buffer.from(`${right.kind}\0${right.path}`),
    ),
  );
  return entries;
}

async function installedTreeDigest(root) {
  const entries = await installedTreeEntries(root);
  const hash = createHash("sha256");
  updateTreeDigestField(hash, INSTALLED_TREE_DIGEST_DOMAIN);
  updateTreeDigestField(hash, String(entries.length));
  for (const entry of entries) {
    const metadata = await lstat(entry.absolute);
    assert(entry.kind === "directory" ? metadata.isDirectory() : metadata.isFile());
    const mode = (metadata.mode & 0o777).toString(8).padStart(3, "0");
    updateTreeDigestField(hash, entry.kind);
    updateTreeDigestField(hash, entry.path);
    updateTreeDigestField(hash, mode);
    updateTreeDigestField(
      hash,
      entry.kind === "file" ? await readFile(entry.absolute) : Buffer.alloc(0),
    );
  }
  return `sha256:${hash.digest("hex")}`;
}

async function legacyUnframedInstalledTreeDigest(root) {
  const entries = (await installedTreeEntries(root)).filter((entry) => entry.path !== "");
  const hash = createHash("sha256");
  for (const entry of entries) {
    const metadata = await lstat(entry.absolute);
    const mode = (metadata.mode & 0o777).toString(8).padStart(3, "0");
    hash.update(entry.kind).update("\0").update(entry.path).update("\0").update(mode).update("\0");
    if (entry.kind === "file") {
      hash.update(await readFile(entry.absolute)).update("\0");
    }
  }
  return `sha256:${hash.digest("hex")}`;
}

test("rejects the exact unframed NUL tree-membership collision", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "docs-tree-digest-collision-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const oneFile = join(root, "one-file");
  const twoFiles = join(root, "two-files");
  await Promise.all([mkdir(oneFile), mkdir(twoFiles)]);
  await Promise.all([
    writeFile(join(oneFile, "a.bin"), Buffer.from("X\u0000file\u0000b.bin\u0000644\u0000Y")),
    writeFile(join(twoFiles, "a.bin"), Buffer.from("X")),
    writeFile(join(twoFiles, "b.bin"), Buffer.from("Y")),
  ]);
  assert.equal(
    await legacyUnframedInstalledTreeDigest(oneFile),
    await legacyUnframedInstalledTreeDigest(twoFiles),
  );
  assert.notEqual(await installedTreeDigest(oneFile), await installedTreeDigest(twoFiles));
});

function registry() {
  const record = {
    cohort_id: COHORT_ID,
    channel: "rc",
    packages: [
      {
        name: "@agent-teams/engineering-foundation",
        version: "0.18.0-rc.0",
        integrity: INTEGRITY,
        registry: "https://registry.npmjs.org/",
        published_at: "2026-08-16T00:00:00Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "4".repeat(40),
          workflow_run_id: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fengineering-foundation@0.18.0-rc.0",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/1",
          signature_verified: true,
        },
      },
      {
        name: "@agent-teams/docs-protocol",
        version: "0.2.0-rc.0",
        integrity: INTEGRITY,
        registry: "https://registry.npmjs.org/",
        published_at: "2026-08-16T00:01:00Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "4".repeat(40),
          workflow_run_id: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocs-protocol@0.2.0-rc.0",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/1",
          signature_verified: true,
        },
      },
    ],
    reusable_workflow: {
      repository: "agent-teams-ai/.github",
      repository_id: 1316243981,
      path: ".github/workflows/docs-protocol-check.yml",
      revision: SHA,
      blob_sha: BLOB_SHA,
    },
    schemas: {
      consumer_integration: 1,
      consumer_plan: 1,
      managed_state: 1,
      foundation_plan: 1,
      foundation_journal: 1,
      foundation_receipt: 1,
      foundation_envelope: 5,
      docs_protocol: 1,
    },
    assets: {
      skill: {
        package: "@agent-teams/docs-protocol",
        path: "skills/docs/SKILL.md",
        digest: DIGEST,
      },
      caller_workflow: {
        package: "@agent-teams/docs-protocol",
        path: "assets/docs-protocol.yml",
        digest: `sha256:${"5".repeat(64)}`,
        rendered_digest: digest(CALLER),
      },
      asset_catalog: {
        package: "@agent-teams/docs-protocol",
        path: "assets/catalog.json",
        digest: `sha256:${"6".repeat(64)}`,
      },
      transition_catalog: {
        package: "@agent-teams/docs-protocol",
        path: "assets/transition-catalog.json",
        digest: `sha256:${"9".repeat(64)}`,
      },
    },
    runtime: {
      node: ">=24.18.0 <25",
      pnpm: ">=11.17.0 <12",
      apply_platforms: ["linux", "macos"],
      check_plan_platforms: ["linux", "macos", "windows"],
    },
    runtime_closure: runtimeClosure(),
    eligible_after: "2026-08-17T00:01:00Z",
    upgrade_from: [],
    rollback_to: [],
    canary_repositories: [{ repository_id: REPOSITORY_ID, repository: REPOSITORY }],
    evidence_references: ["test:packed-pair"],
  };
  record.record_digest = cohortRecordDigest(record);
  const result = {
    $schema: "./docs-qualified-cohorts.schema.json",
    schema_version: 1,
    organization: "agent-teams-ai",
    policy: {
      minimum_release_age_hours: 24,
      inventory_page_size: 100,
      inventory_max_pages: 100,
      inventory_termination: "first_empty_page",
      authority: "recommended_cohort_only",
    },
    cohorts: [record],
    events: [],
  };
  for (const [index, [state, effectiveAt]] of [
    ["PUBLISHED_UNQUALIFIED", "2026-08-16T00:01:00Z"],
    ["VERIFIED", "2026-08-16T00:02:00Z"],
    ["COOLDOWN", "2026-08-16T00:03:00Z"],
    ["QUALIFIED", "2026-08-17T00:01:00Z"],
  ].entries()) {
    const event = {
      sequence: index + 1,
      cohort_id: COHORT_ID,
      state,
      effective_at: effectiveAt,
      evidence_references: [`test:${state.toLowerCase()}`],
      canary_evidence: [],
      support_until: null,
      previous_event_digest: result.events.at(-1)?.event_digest ?? null,
    };
    event.event_digest = cohortEventDigest(event);
    result.events.push(event);
  }
  return result;
}

function policy() {
  return {
    repositories: [
      {
        repository: REPOSITORY,
        repository_id: REPOSITORY_ID,
        source_provenance: { kind: "original", parent_repository: null },
        governance_ownership: "organization_owned",
        repository_lifecycle: "active",
        docs_role: "consumer",
        admission_status: "admitted",
        protocol_required: true,
        desired_cohort_id: COHORT_ID,
        observed_cohort_id: COHORT_ID,
        profile_path: "architecture/foundation/docs-protocol.yaml",
        caller_workflow_path: ".github/workflows/docs-protocol.yml",
      },
    ],
  };
}

function profile(record, qualification) {
  const packageByName = new Map(record.packages.map((entry) => [entry.name, entry]));
  return {
    schemaVersion: 1,
    repository: { provider: "github", id: String(REPOSITORY_ID), nameWithOwner: REPOSITORY },
    integrationRoot: ".",
    packageManager: "pnpm",
    profilePath: "architecture/foundation/docs-protocol.yaml",
    skillPath: ".agents/skills/docs-authoring/SKILL.md",
    callerWorkflowPath: ".github/workflows/docs-protocol.yml",
    managedStatePath: "architecture/foundation/docs-protocol-managed-state.json",
    cohort: {
      schemaVersion: 1,
      cohortId: COHORT_ID,
      channel: record.channel,
      recordDigest: record.record_digest,
      qualificationEventDigest: qualification.event_digest,
      eligibleAfter: record.eligible_after,
      upgradeFrom: record.upgrade_from,
      rollbackTo: record.rollback_to,
      packages: {
        docsProtocol: {
          version: packageByName.get("@agent-teams/docs-protocol").version,
          integrity: packageByName.get("@agent-teams/docs-protocol").integrity,
        },
        engineeringFoundation: {
          version: packageByName.get("@agent-teams/engineering-foundation").version,
          integrity: packageByName.get("@agent-teams/engineering-foundation").integrity,
        },
      },
      workflow: {
        repository: record.reusable_workflow.repository,
        path: record.reusable_workflow.path,
        revision: record.reusable_workflow.revision,
        blobSha: record.reusable_workflow.blob_sha,
      },
      assets: {
        skillDigest: record.assets.skill.digest,
        callerWorkflowDigest: record.assets.caller_workflow.rendered_digest,
        assetCatalogDigest: record.assets.asset_catalog.digest,
        transitionCatalogDigest: record.assets.transition_catalog.digest,
      },
      schemas: { consumerIntegration: 1, managedState: 1, docsProtocol: 1 },
      runtime: {
        node: record.runtime.node,
        pnpm: record.runtime.pnpm,
        runtimeClosureDigest: record.runtime_closure.digest,
      },
    },
  };
}

function projection(record, qualification) {
  const consumerProfile = profile(record, qualification);
  return canonicalManagedProjection(consumerProfile, consumerProfile.cohort, {
    provider: "github",
    id: String(REPOSITORY_ID),
    nameWithOwner: REPOSITORY,
  });
}

function manifest() {
  return {
    name: "test-consumer",
    private: true,
    packageManager: "pnpm@11.18.0",
    devDependencies: {
      "@agent-teams/docs-protocol": "0.2.0-rc.0",
      "@agent-teams/engineering-foundation": "0.18.0-rc.0",
    },
  };
}

function lock() {
  return `lockfileVersion: '9.0'
importers:
  .:
    devDependencies:
      '@agent-teams/docs-protocol':
        specifier: 0.2.0-rc.0
        version: 0.2.0-rc.0
      '@agent-teams/engineering-foundation':
        specifier: 0.18.0-rc.0
        version: 0.18.0-rc.0
packages:
  '@agent-teams/docs-protocol@0.2.0-rc.0':
    resolution:
      integrity: ${INTEGRITY}
  '@agent-teams/engineering-foundation@0.18.0-rc.0':
    resolution:
      integrity: ${INTEGRITY}
  transitive-package@1.0.0:
    resolution:
      integrity: ${TRANSITIVE_INTEGRITY}
snapshots:
  '@agent-teams/docs-protocol@0.2.0-rc.0':
    dependencies:
      '@agent-teams/engineering-foundation': 0.18.0-rc.0
      transitive-package: 1.0.0
  '@agent-teams/engineering-foundation@0.18.0-rc.0': {}
  transitive-package@1.0.0: {}
`;
}

function addWorkspacePolicy(changed, workspaceSource, lockPolicySource) {
  changed.files["pnpm-workspace.yaml"] = workspaceSource;
  changed.files["pnpm-lock.yaml"] = changed.files["pnpm-lock.yaml"].replace(
    "importers:\n",
    `${lockPolicySource}importers:\n`,
  );
  changed.tree.push({ path: "pnpm-workspace.yaml", type: "blob", mode: "100644" });
  return changed;
}

function runtimeClosure() {
  return docsRuntimeClosureAuthority(
    parseDocument(lock(), { strict: true, uniqueKeys: true }).toJS(),
    [
      { name: "@agent-teams/engineering-foundation", version: "0.18.0-rc.0", integrity: INTEGRITY },
      { name: "@agent-teams/docs-protocol", version: "0.2.0-rc.0", integrity: INTEGRITY },
    ],
  );
}

function runtimeClosureEvidence() {
  return docsRuntimeClosureEvidence(
    parseDocument(lock(), { strict: true, uniqueKeys: true }).toJS(),
    [
      { name: "@agent-teams/engineering-foundation", version: "0.18.0-rc.0", integrity: INTEGRITY },
      { name: "@agent-teams/docs-protocol", version: "0.2.0-rc.0", integrity: INTEGRITY },
    ],
  );
}

function cohortV2Coordinates() {
  return DOCS_COHORT_V2_PACKAGES.map((entry) => ({
    ...entry,
    version: "1.0.0-rc.1",
    integrity: INTEGRITY,
  }));
}

function cohortV2Lock() {
  const version = "1.0.0-rc.1";
  const dependencies = (from) =>
    Object.fromEntries(
      DOCS_COHORT_V2_DEPENDENCY_EDGES.filter((edge) => edge.from === from).map((edge) => [
        edge.to,
        version,
      ]),
    );
  return {
    lockfileVersion: "9.0",
    settings: { autoInstallPeers: true, excludeLinksFromLockfile: false },
    importers: {
      ".": {
        devDependencies: Object.fromEntries(
          DOCS_COHORT_V2_PACKAGES.filter(({ role }) => role === "direct").map(({ name }) => [
            name,
            { specifier: version, version },
          ]),
        ),
      },
    },
    packages: Object.fromEntries(
      DOCS_COHORT_V2_PACKAGES.map(({ name }) => [
        `${name}@${version}`,
        { resolution: { integrity: INTEGRITY } },
      ]),
    ),
    snapshots: Object.fromEntries(
      DOCS_COHORT_V2_PACKAGES.map(({ name }) => [
        `${name}@${version}`,
        { dependencies: dependencies(name) },
      ]),
    ),
  };
}

function cohortV2Manifest() {
  return {
    name: "cohort-v2-install",
    private: true,
    packageManager: "pnpm@11.18.0",
    devDependencies: Object.fromEntries(
      cohortV2Coordinates()
        .filter(({ role }) => role === "direct")
        .map(({ name, version }) => [name, version]),
    ),
  };
}

function fixture() {
  const registryValue = registry();
  const record = registryValue.cohorts[0];
  const qualification = registryValue.events.at(-1);
  const closureEvidence = runtimeClosureEvidence();
  const files = {
    "architecture/foundation/docs-consumer-integration.json": `${JSON.stringify(profile(record, qualification))}\n`,
    "architecture/foundation/docs-protocol-managed-state.json": `${JSON.stringify(projection(record, qualification))}\n`,
    ".github/workflows/docs-protocol.yml": CALLER,
    "package.json": `${JSON.stringify(manifest())}\n`,
    "pnpm-lock.yaml": lock(),
  };
  return {
    registry: registryValue,
    policy: policy(),
    // These retained semantic fixtures explicitly choose their minimal schemas.
    // Caller applicability regressions below also exercise the real owned schemas.
    policySchema: {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $defs: {},
      type: "object",
      properties: { repositories: { type: "array", items: { type: "object" } } },
    },
    registrySchema: {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $defs: {},
      type: "object",
      properties: {
        cohorts: { type: "array", items: { type: "object" } },
        events: { type: "array", items: { type: "object" } },
      },
    },
    repository: { id: REPOSITORY_ID, fullName: REPOSITORY, defaultBranch: "main" },
    workflowIdentity: {
      sha: SHA,
      ref: `agent-teams-ai/.github/.github/workflows/docs-protocol-check.yml@${SHA}`,
      repository: "agent-teams-ai/.github",
      filePath: ".github/workflows/docs-protocol-check.yml",
    },
    calledWorkflowBlobSha: BLOB_SHA,
    callerSha: "7".repeat(40),
    controllerSnapshotSha: "8".repeat(40),
    runtimeClosureSources: {
      [record.runtime_closure.projection_path]: closureEvidence.source,
    },
    tree: Object.keys(files).map((path) => ({ path, type: "blob", mode: "100644" })),
    files,
    asOf: "2026-08-18T00:00:00Z",
  };
}

function qualificationV2Fixture() {
  const input = fixture();
  const path = "architecture/foundation/docs-consumer-integration.json";
  const profileValue = JSON.parse(input.files[path]);
  profileValue.schemaVersion = 2;
  profileValue.qualification = {
    contractPath: "architecture/foundation/docs-protocol-qualification.json",
    gateCommand: "pnpm docs:protocol:check",
  };
  input.files[path] = `${JSON.stringify(profileValue)}\n`;
  input.files["architecture/foundation/docs-protocol-qualification.json"] = `${JSON.stringify({
    schemaVersion: 2,
    scenarios: [{ id: "adr", type: "adr", intent: {}, expected: {} }],
  })}\n`;
  input.tree.push({
    path: "architecture/foundation/docs-protocol-qualification.json",
    type: "blob",
    mode: "100644",
  });
  return input;
}

function cohortV2Fixture() {
  const input = fixture();
  const record = input.registry.cohorts.at(-1);
  record.cohort_generation = 2;
  record.packages = cohortV2Coordinates().map(({ name, role, version, integrity }) => ({
    name,
    role,
    version,
    integrity,
    registry: "https://registry.npmjs.org/",
    published_at: "2026-08-16T00:01:00Z",
    provenance: {
      source_repository: "agent-teams-ai/engineering-foundation",
      source_repository_id: 1316243988,
      source_workflow: ".github/workflows/release.yml",
      source_commit: "4".repeat(40),
      workflow_run_id: 1,
      registry_attestation_url: `https://registry.npmjs.org/-/npm/v1/attestations/${name.replace("/", "%2f")}@${version}`,
      workflow_run_url: "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/1",
      signature_verified: true,
    },
  }));
  record.dependency_edges = DOCS_COHORT_V2_DEPENDENCY_EDGES;
  record.schemas = {
    ...record.schemas,
    consumer_integration: 3,
    managed_state: 2,
    docs_protocol: 1,
    qualification_receipt: 3,
  };
  for (const asset of Object.values(record.assets)) {
    asset.package = "@agent-teams/docs-protocol-agent-teams";
  }
  const closure = docsRuntimeClosureV2Evidence(cohortV2Lock(), cohortV2Coordinates());
  record.runtime_closure = closure.authority;
  record.record_digest = cohortRecordDigest(record);
  const qualification = input.registry.events.at(-1);
  const packageByName = new Map(record.packages.map((entry) => [entry.name, entry]));
  const cohort = {
    schemaVersion: 2,
    cohortId: record.cohort_id,
    channel: record.channel,
    recordDigest: record.record_digest,
    qualificationEventDigest: qualification.event_digest,
    eligibleAfter: record.eligible_after,
    upgradeFrom: record.upgrade_from,
    rollbackTo: record.rollback_to,
    packages: Object.fromEntries(
      [
        ["repositoryMutation", "@agent-teams/repository-mutation"],
        ["documentAuthoring", "@agent-teams/document-authoring"],
        ["docsProtocol", "@agent-teams/docs-protocol"],
        ["docsProtocolAgentTeams", "@agent-teams/docs-protocol-agent-teams"],
        ["engineeringFoundation", "@agent-teams/engineering-foundation"],
      ].map(([key, name]) => [
        key,
        {
          version: packageByName.get(name).version,
          integrity: packageByName.get(name).integrity,
        },
      ]),
    ),
    workflow: {
      repository: record.reusable_workflow.repository,
      path: record.reusable_workflow.path,
      revision: record.reusable_workflow.revision,
      blobSha: record.reusable_workflow.blob_sha,
    },
    assets: {
      skillDigest: record.assets.skill.digest,
      callerWorkflowDigest: record.assets.caller_workflow.rendered_digest,
      assetCatalogDigest: record.assets.asset_catalog.digest,
      transitionCatalogDigest: record.assets.transition_catalog.digest,
    },
    schemas: { consumerIntegration: 3, managedState: 2, docsProtocol: 1 },
    runtime: {
      node: record.runtime.node,
      pnpm: record.runtime.pnpm,
      runtimeClosureDigest: record.runtime_closure.digest,
    },
  };
  const consumerProfile = {
    schemaVersion: 3,
    repository: { provider: "github", id: String(REPOSITORY_ID), nameWithOwner: REPOSITORY },
    integrationRoot: ".",
    packageManager: "pnpm",
    profilePath: "architecture/foundation/docs-protocol.yaml",
    skillPath: ".agents/skills/docs-authoring/SKILL.md",
    callerWorkflowPath: ".github/workflows/docs-protocol.yml",
    managedStatePath: "architecture/foundation/docs-protocol-managed-state.json",
    cohort,
  };
  input.files["architecture/foundation/docs-consumer-integration.json"] =
    `${JSON.stringify(consumerProfile)}\n`;
  input.files["architecture/foundation/docs-protocol-managed-state.json"] = `${JSON.stringify(
    canonicalManagedProjection(consumerProfile, cohort, consumerProfile.repository),
  )}\n`;
  input.files["package.json"] = `${JSON.stringify(cohortV2Manifest())}\n`;
  input.files["pnpm-lock.yaml"] = stringifyYaml(cohortV2Lock());
  input.runtimeClosureSources = { [record.runtime_closure.projection_path]: closure.source };
  Object.assign(input.policy.repositories[0], {
    desired_cohort_generation: 2,
    observed_cohort_generation: 2,
    v3_qualification_coordinates: {
      profile_schema_version: 3,
      cohort_schema_version: 2,
      managed_state_schema_version: 2,
      receipt_schema_version: 3,
      execution_envelope_schema_version: 1,
      evidence_class: "cohort-v2-supporting-canary",
    },
  });
  return input;
}

function cohortV3Fixture(policyVersion = "3.0.0") {
  const input = cohortV2Fixture();
  const runtime = structuredClone(DOCS_COHORT_V3_CURRENT_RUNTIME);
  if (["3.1.0", "3.2.0"].includes(policyVersion)) {
    runtime.node = ">=26.12.1 <27";
    runtime.qualificationRuntime.nodeVersion = "26.12.1";
  }
  if (policyVersion === "3.2.0") runtime.qualificationRuntime.pnpmVersion = "11.24.0";
  const record = input.registry.cohorts.at(-1);
  // A generation3 target is a successor, never a fictitious first record without rollback.
  const origin = structuredClone(record);
  origin.cohort_id = "docs-2026-08-17-v2-origin";
  origin.record_digest = cohortRecordDigest(origin);
  const originEvents = structuredClone(input.registry.events).map((event) => ({
    ...event,
    cohort_id: origin.cohort_id,
  }));
  input.registry.cohorts.unshift(origin);
  input.registry.events = [...originEvents, ...input.registry.events];
  for (const [index, event] of input.registry.events.entries()) {
    event.sequence = index + 1;
    if (index >= originEvents.length)
      event.effective_at = `2026-08-17T01:0${index - originEvents.length}:00Z`;
    event.previous_event_digest = input.registry.events[index - 1]?.event_digest ?? null;
    event.event_digest = cohortEventDigest(event);
  }
  for (const entry of record.packages) entry.published_at = "2026-08-17T01:00:00Z";
  record.upgrade_from = [origin.cohort_id];
  record.rollback_to = [origin.cohort_id];
  record.cohort_generation = 3;
  record.candidate_digest = `sha256:${"a".repeat(64)}`;
  record.policy_identity = {
    id: "agent-teams.docs-protocol-current-policy",
    version: policyVersion,
    digest: `sha256:${"b".repeat(64)}`,
  };
  record.schemas = {
    consumer_integration: 4,
    managed_state: 3,
    qualification_receipt: 1,
    docs_protocol: 1,
    foundation_plan: 1,
    foundation_journal: 1,
    foundation_receipt: 1,
    foundation_envelope: 5,
  };
  record.runtime = {
    selected_lane: runtime.selectedLane,
    node: runtime.node,
    pnpm: runtime.pnpm,
    qualification_runtime: {
      node_version: runtime.qualificationRuntime.nodeVersion,
      pnpm_version: runtime.qualificationRuntime.pnpmVersion,
      platform: runtime.qualificationRuntime.platform,
      architecture: runtime.qualificationRuntime.architecture,
    },
  };
  record.record_digest = cohortRecordDigest(record);

  const qualification = input.registry.events.at(-1);
  const packageByName = new Map(record.packages.map((entry) => [entry.name, entry]));
  const packageProjection = Object.fromEntries(
    [
      ["repositoryMutation", "@agent-teams/repository-mutation"],
      ["documentAuthoring", "@agent-teams/document-authoring"],
      ["docsProtocol", "@agent-teams/docs-protocol"],
      ["docsProtocolAgentTeams", "@agent-teams/docs-protocol-agent-teams"],
      ["engineeringFoundation", "@agent-teams/engineering-foundation"],
    ].map(([key, name]) => [
      key,
      {
        version: packageByName.get(name).version,
        integrity: packageByName.get(name).integrity,
      },
    ]),
  );
  const cohort = {
    schemaVersion: 3,
    cohortId: record.cohort_id,
    channel: record.channel,
    candidateDigest: record.candidate_digest,
    recordDigest: record.record_digest,
    qualificationEventDigest: qualification.event_digest,
    eligibleAfter: record.eligible_after,
    upgradeFrom: record.upgrade_from,
    rollbackTo: record.rollback_to,
    packages: packageProjection,
    workflow: {
      repository: record.reusable_workflow.repository,
      path: record.reusable_workflow.path,
      revision: record.reusable_workflow.revision,
      blobSha: record.reusable_workflow.blob_sha,
    },
    assets: {
      skillDigest: record.assets.skill.digest,
      callerWorkflowDigest: record.assets.caller_workflow.rendered_digest,
      assetCatalogDigest: record.assets.asset_catalog.digest,
      transitionCatalogDigest: record.assets.transition_catalog.digest,
    },
    schemas: {
      consumerIntegration: 4,
      managedState: 3,
      qualificationReceipt: 1,
      docsProtocol: 1,
    },
    runtime: {
      policy: { ...record.policy_identity },
      selectedLane: record.runtime.selected_lane,
      node: record.runtime.node,
      pnpm: record.runtime.pnpm,
      qualificationRuntime: {
        nodeVersion: record.runtime.qualification_runtime.node_version,
        pnpmVersion: record.runtime.qualification_runtime.pnpm_version,
        platform: record.runtime.qualification_runtime.platform,
        architecture: record.runtime.qualification_runtime.architecture,
      },
      runtimeClosure: {
        domain: record.runtime_closure.domain,
        digest: record.runtime_closure.digest,
      },
    },
  };
  const consumerProfile = {
    schemaVersion: 4,
    repository: { provider: "github", id: String(REPOSITORY_ID), nameWithOwner: REPOSITORY },
    integrationRoot: ".",
    packageManager: "pnpm",
    profilePath: "architecture/foundation/docs-protocol.yaml",
    skillPath: ".agents/skills/docs-authoring/SKILL.md",
    callerWorkflowPath: ".github/workflows/docs-protocol.yml",
    managedStatePath: "architecture/foundation/docs-protocol-managed-state.json",
    cohort,
    qualification: {
      contractPath: "architecture/foundation/docs-protocol-qualification.json",
      gateCommand: "pnpm docs:protocol:check",
    },
  };
  const qualificationContract = {
    schemaVersion: 2,
    scenarios: [
      {
        id: "synthetic-generation3-qualification",
        type: "synthetic-generation3",
        intent: { purpose: "test-only qualification contract fixture" },
        expected: { cohortAdmissible: true },
      },
    ],
  };
  input.files["architecture/foundation/docs-consumer-integration.json"] =
    `${JSON.stringify(consumerProfile)}\n`;
  input.files["architecture/foundation/docs-protocol-qualification.json"] =
    `${JSON.stringify(qualificationContract)}\n`;
  input.files["architecture/foundation/docs-protocol-managed-state.json"] = `${JSON.stringify(
    canonicalManagedProjection(consumerProfile, cohort, consumerProfile.repository),
  )}\n`;
  input.tree.push({
    path: "architecture/foundation/docs-protocol-qualification.json",
    type: "blob",
    mode: "100644",
  });
  Object.assign(input.policy.repositories[0], {
    desired_cohort_generation: 3,
    observed_cohort_generation: 3,
    v3_qualification_coordinates: { ...GENERATION3_COORDINATES },
  });
  return input;
}

function clone(value) {
  return structuredClone(value);
}

function nonCanaryV2Fixture(state = "RECOMMENDED") {
  const input = cohortV2Fixture();
  const record = input.registry.cohorts.at(-1);
  record.canary_repositories = [
    { repository_id: 1336577313, repository: "agent-teams-ai/docs-protocol-canary-20260817" },
  ];
  record.record_digest = cohortRecordDigest(record);
  const path = "architecture/foundation/docs-consumer-integration.json";
  const consumerProfile = JSON.parse(input.files[path]);
  consumerProfile.cohort.recordDigest = record.record_digest;
  input.files[path] = `${JSON.stringify(consumerProfile)}\n`;
  input.files["architecture/foundation/docs-protocol-managed-state.json"] = `${JSON.stringify(
    canonicalManagedProjection(consumerProfile, consumerProfile.cohort, consumerProfile.repository),
  )}\n`;
  const qualification = input.registry.events.at(-1);
  const states =
    state === "QUALIFIED" ? [] : state === "CANARY" ? ["CANARY"] : ["CANARY", "RECOMMENDED"];
  for (const [index, next] of states.entries()) {
    const event = {
      sequence: input.registry.events.length + 1,
      cohort_id: record.cohort_id,
      state: next,
      effective_at: `2026-08-18T0${index + 1}:00:00Z`,
      support_until: null,
      evidence_references: [`test:${next.toLowerCase()}`],
      canary_evidence:
        next !== "CANARY"
          ? []
          : record.canary_repositories.map((repository) => ({
              ...repository,
              merge_revision: "a".repeat(40),
              observed_cohort_id: record.cohort_id,
              observed_record_digest: record.record_digest,
              observed_event_digest: qualification.event_digest,
              required_context: "docs-protocol / docs-protocol-check",
              integration_id: 15368,
              conclusion: "success",
              check_run_id: 1,
              check_run_url: `https://github.com/${repository.repository}/actions/runs/1/job/1`,
              workflow_run_id: 1,
              workflow_id: 1,
              caller_workflow_path: ".github/workflows/docs-protocol.yml",
              caller_workflow_digest: digest(CALLER),
            })),
      previous_event_digest: input.registry.events.at(-1).event_digest,
    };
    event.event_digest = cohortEventDigest(event);
    input.registry.events.push(event);
  }
  input.asOf = "2026-08-18T03:00:00Z";
  return input;
}

function setPath(value, path, replacement) {
  const segments = path.split(".");
  const leaf = segments.pop();
  let target = value;
  for (const segment of segments) {
    target = target[segment];
  }
  target[leaf] = replacement;
}

test("authorizes an inputless exact caller from central desired/observed authority", () => {
  const result = authorizeConsumerGate(fixture());
  assert.equal(result.repositoryId, REPOSITORY_ID);
  assert.equal(result.cohortId, COHORT_ID);
  assert.equal(result.expectedPackages.length, 2);
});

test("authorizes Cohort v2 only through its explicit selected generation authority", () => {
  const input = cohortV2Fixture();
  const authorization = authorizeConsumerGate(input);
  assert.equal(authorization.schemaVersion, 2);
  assert.equal(authorization.qualificationProfile, "cohort-v2");
  assert.equal(authorization.qualificationPackageManager, "pnpm@11.20.0");
  assert.equal(authorization.expectedPackages.length, 5);
  assert.equal(authorization.qualificationAuthority.qualificationEvent.state, "QUALIFIED");
  const wrongDesired = cohortV2Fixture();
  wrongDesired.policy.repositories[0].desired_cohort_generation = undefined;
  assert.throws(
    () => authorizeConsumerGate(wrongDesired),
    /explicitly match the Cohort generation/u,
  );
  const wrongObserved = cohortV2Fixture();
  wrongObserved.policy.repositories[0].desired_cohort_id = "other-cohort";
  wrongObserved.policy.repositories[0].observed_cohort_generation = null;
  assert.throws(
    () => authorizeConsumerGate(wrongObserved),
    /Caller references unknown central Cohort other-cohort/u,
  );
});

for (const [policyVersion, expectedNode, expectedPnpm] of [
  ["3.0.0", "26.11.1", "11.20.0"],
  ["3.1.0", "26.12.1", "11.20.0"],
  ["3.2.0", "26.12.1", "11.24.0"],
]) {
  test(`authorizes synthetic policy ${policyVersion} with its selected runtime and exact managed state`, () => {
    const input = cohortV3Fixture(policyVersion);
    const authorization = authorizeConsumerGate(input);
    assert.equal(authorization.schemaVersion, 3);
    assert.equal(
      docsQualificationNodeVersion(
        authorization.qualificationProfile,
        authorization.qualificationAuthority.policyIdentity,
      ),
      expectedNode,
    );
    assert.equal(authorization.qualificationProfile, "cohort-v3");
    assert.equal(authorization.qualificationPackageManager, `pnpm@${expectedPnpm}`);
    assert.equal(
      docsQualificationPnpmVersion(
        authorization.qualificationProfile,
        authorization.qualificationAuthority.policyIdentity,
      ),
      expectedPnpm,
    );
    assert.equal(authorization.expectedPackages.length, 5);
    assert.deepEqual(authorization.qualificationAuthority.qualificationReceipt, {
      namespace: "docs-protocol-cohort-v3-qualification-receipt/v1",
      schemaVersion: 1,
      profileSchemaVersion: 4,
      cohortSchemaVersion: 3,
      managedStateSchemaVersion: 3,
      checkCount: 11,
    });
    assert.deepEqual(
      input.policy.repositories[0].v3_qualification_coordinates,
      GENERATION3_COORDINATES,
    );
    assert.deepEqual(
      authorization.qualificationAuthority.registryRecord,
      input.registry.cohorts.at(-1),
    );
    assert.equal(
      authorization.qualificationAuthority.recordDigest,
      input.registry.cohorts.at(-1).record_digest,
    );
    assert.equal(
      authorization.qualificationAuthority.recordDigest,
      cohortRecordDigest(authorization.qualificationAuthority.registryRecord),
    );

    const profile = JSON.parse(
      input.files["architecture/foundation/docs-consumer-integration.json"],
    );
    const managed = JSON.parse(
      input.files["architecture/foundation/docs-protocol-managed-state.json"],
    );
    const cohort = profile.cohort;
    const body = {
      schemaVersion: 3,
      cohortId: cohort.cohortId,
      cohortAuthority: {
        channel: cohort.channel,
        recordDigest: cohort.recordDigest,
        qualificationEventDigest: cohort.qualificationEventDigest,
        eligibleAfter: cohort.eligibleAfter,
        upgradeFrom: cohort.upgradeFrom,
        rollbackTo: cohort.rollbackTo,
        candidateDigest: cohort.candidateDigest,
      },
      repository: profile.repository,
      packages: cohort.packages,
      schemas: cohort.schemas,
      runtime: cohort.runtime,
      profilePath: profile.profilePath,
      skillPath: profile.skillPath,
      callerWorkflowPath: profile.callerWorkflowPath,
      managedStatePath: profile.managedStatePath,
      assets: {
        ...cohort.assets,
        agentsRouteDigest: digest(
          `<!-- agent-teams-docs:route/v1 begin -->\nUse [${profile.skillPath}](${profile.skillPath}) for documentation.\n<!-- agent-teams-docs:route/v1 end -->`,
        ),
        docsScriptsDigest: digest(
          canonical(
            Object.fromEntries(
              ["check", "doctor", "find", "info", "new", "recover"].map((command) => [
                `docs:${command}`,
                `agent-teams-docs ${command} --consumer . --profile ${profile.profilePath}`,
              ]),
            ),
          ),
        ),
      },
      workflow: cohort.workflow,
    };
    assert.deepEqual(managed, { ...body, stateDigest: managedStateDigest(body, 3) });
  });
}

function combinedV3RolloutFixtures() {
  const efSource = cohortV3Fixture("3.1.0");
  const orchestratorSource = cohortV3Fixture("3.1.0");
  const efRepository = {
    id: 1333298097,
    fullName: "agent-teams-ai/extension-foundation",
  };
  const orchestratorRepository = {
    id: 1310245598,
    fullName: "agent-teams-ai/agent-teams-orchestrator",
  };
  const origin = structuredClone(efSource.registry.cohorts[0]);
  const efTarget = structuredClone(efSource.registry.cohorts.at(-1));
  const orchestratorTarget = structuredClone(orchestratorSource.registry.cohorts.at(-1));
  const originId = "docs-2026-10-03-stable31";

  Object.assign(origin, {
    cohort_id: originId,
    channel: "stable",
    canary_repositories: [
      {
        repository_id: efRepository.id,
        repository: efRepository.fullName,
      },
      {
        repository_id: orchestratorRepository.id,
        repository: orchestratorRepository.fullName,
      },
    ],
  });
  origin.record_digest = cohortRecordDigest(origin);

  const configureTarget = (record, cohortId, repository, candidateDigest) => {
    Object.assign(record, {
      cohort_id: cohortId,
      channel: "stable",
      candidate_digest: candidateDigest,
      upgrade_from: [originId],
      rollback_to: [originId],
      canary_repositories: [
        {
          repository_id: repository.id,
          repository: repository.fullName,
        },
      ],
    });
    record.record_digest = cohortRecordDigest(record);
  };
  configureTarget(efTarget, "docs-2026-11-29-stable37", efRepository, "sha256:" + "a".repeat(64));
  configureTarget(
    orchestratorTarget,
    "docs-2026-11-27-orchestrator-v3",
    orchestratorRepository,
    "sha256:" + "c".repeat(64),
  );

  const rawEvents = [
    ...efSource.registry.events.slice(0, 4).map((event) => ({
      ...event,
      cohort_id: originId,
    })),
    ...efSource.registry.events.slice(4).map((event) => ({
      ...event,
      cohort_id: efTarget.cohort_id,
    })),
    ...orchestratorSource.registry.events.slice(4).map((event) => ({
      ...event,
      cohort_id: orchestratorTarget.cohort_id,
    })),
  ].sort((left, right) => left.effective_at.localeCompare(right.effective_at));
  const events = [];
  for (const [index, event] of rawEvents.entries()) {
    const next = {
      ...event,
      sequence: index + 1,
      previous_event_digest: events.at(-1)?.event_digest ?? null,
    };
    next.event_digest = cohortEventDigest(next);
    events.push(next);
  }
  const registry = {
    ...structuredClone(efSource.registry),
    cohorts: [origin, efTarget, orchestratorTarget],
    events,
  };
  const originQualification = events.find(
    ({ cohort_id: cohortId, state }) => cohortId === originId && state === "QUALIFIED",
  );
  const originPackages = new Map(origin.packages.map((entry) => [entry.name, entry]));
  const policyRows = [
    [efRepository, efTarget],
    [orchestratorRepository, orchestratorTarget],
  ].map(([repository, target]) => {
    const row = structuredClone(efSource.policy.repositories[0]);
    Object.assign(row, {
      repository: repository.fullName,
      repository_id: repository.id,
      cohort_binding_status: "rollout_pending",
      desired_cohort_id: target.cohort_id,
      desired_cohort_generation: 3,
      observed_cohort_id: originId,
      observed_cohort_generation: 2,
      observed_cohort_record_digest: origin.record_digest,
      observed_cohort_event_digest: originQualification.event_digest,
      exact_package_version: originPackages.get("@agent-teams/docs-protocol").version,
      exact_foundation_version: originPackages.get("@agent-teams/engineering-foundation").version,
      reusable_workflow_revision: origin.reusable_workflow.revision,
      v3_qualification_coordinates: { ...GENERATION3_COORDINATES },
    });
    return row;
  });
  const policy = { repositories: policyRows };

  const bindConsumer = (source, repository, target) => {
    const input = structuredClone(source);
    input.registry = structuredClone(registry);
    input.policy = structuredClone(policy);
    input.repository = {
      id: repository.id,
      fullName: repository.fullName,
      defaultBranch: "main",
    };
    input.asOf = "2026-08-18T00:00:00Z";
    const profilePath = "architecture/foundation/docs-consumer-integration.json";
    const managedPath = "architecture/foundation/docs-protocol-managed-state.json";
    const profile = JSON.parse(input.files[profilePath]);
    profile.repository = {
      provider: "github",
      id: String(repository.id),
      nameWithOwner: repository.fullName,
    };
    const qualification = events.find(
      ({ cohort_id: cohortId, state }) => cohortId === target.cohort_id && state === "QUALIFIED",
    );
    Object.assign(profile.cohort, {
      cohortId: target.cohort_id,
      channel: target.channel,
      candidateDigest: target.candidate_digest,
      recordDigest: target.record_digest,
      qualificationEventDigest: qualification.event_digest,
      eligibleAfter: target.eligible_after,
      upgradeFrom: target.upgrade_from,
      rollbackTo: target.rollback_to,
    });
    input.files[profilePath] = `${JSON.stringify(profile)}\n`;
    input.files[managedPath] = `${JSON.stringify(
      canonicalManagedProjection(profile, profile.cohort, profile.repository),
    )}\n`;
    return input;
  };

  return {
    efRepository,
    orchestratorRepository,
    efTarget,
    orchestratorTarget,
    efInput: bindConsumer(efSource, efRepository, efTarget),
    orchestratorInput: bindConsumer(orchestratorSource, orchestratorRepository, orchestratorTarget),
  };
}

test("authorizes EF stable37 and Orchestrator v3 through the current gate implementation used by the pinned workflow", () => {
  const fixture = combinedV3RolloutFixtures();
  const efAuthorization = authorizeConsumerGate(fixture.efInput);
  assert.equal(efAuthorization.repositoryId, fixture.efRepository.id);
  assert.equal(efAuthorization.cohortId, "docs-2026-11-29-stable37");
  assert.deepEqual(efAuthorization.qualificationAuthority.canaryRepositories, [
    {
      repository_id: fixture.efRepository.id,
      repository: fixture.efRepository.fullName,
    },
  ]);

  const orchestratorAuthorization = authorizeConsumerGate(fixture.orchestratorInput);
  assert.equal(orchestratorAuthorization.repositoryId, fixture.orchestratorRepository.id);
  assert.equal(orchestratorAuthorization.cohortId, "docs-2026-11-27-orchestrator-v3");
  assert.deepEqual(orchestratorAuthorization.qualificationAuthority.canaryRepositories, [
    {
      repository_id: fixture.orchestratorRepository.id,
      repository: fixture.orchestratorRepository.fullName,
    },
  ]);

  const wrongCanary = structuredClone(fixture.efInput);
  const efPolicyEntry = wrongCanary.policy.repositories.find(
    ({ repository_id: id }) => id === fixture.efRepository.id,
  );
  efPolicyEntry.desired_cohort_id = fixture.orchestratorTarget.cohort_id;
  efPolicyEntry.desired_cohort_generation = 3;
  const profilePath = "architecture/foundation/docs-consumer-integration.json";
  const managedPath = "architecture/foundation/docs-protocol-managed-state.json";
  const wrongProfile = JSON.parse(wrongCanary.files[profilePath]);
  const wrongQualification = wrongCanary.registry.events.find(
    ({ cohort_id: cohortId, state }) =>
      cohortId === fixture.orchestratorTarget.cohort_id && state === "QUALIFIED",
  );
  Object.assign(wrongProfile.cohort, {
    cohortId: fixture.orchestratorTarget.cohort_id,
    channel: fixture.orchestratorTarget.channel,
    candidateDigest: fixture.orchestratorTarget.candidate_digest,
    recordDigest: fixture.orchestratorTarget.record_digest,
    qualificationEventDigest: wrongQualification.event_digest,
    eligibleAfter: fixture.orchestratorTarget.eligible_after,
    upgradeFrom: fixture.orchestratorTarget.upgrade_from,
    rollbackTo: fixture.orchestratorTarget.rollback_to,
  });
  wrongCanary.files[profilePath] = `${JSON.stringify(wrongProfile)}\n`;
  wrongCanary.files[managedPath] = `${JSON.stringify(
    canonicalManagedProjection(wrongProfile, wrongProfile.cohort, wrongProfile.repository),
  )}\n`;
  assert.throws(() => authorizeConsumerGate(wrongCanary), {
    name: "GatePolicyError",
    message:
      "Requested Cohort state QUALIFIED is neither selectable nor supported for this repository.",
  });
});

test("rejects generation3 profile, schema, generation, policy, and physical-canary mixes", () => {
  const wrongProfile = cohortV3Fixture();
  const profilePath = "architecture/foundation/docs-consumer-integration.json";
  const wrongProfileValue = JSON.parse(wrongProfile.files[profilePath]);
  wrongProfileValue.schemaVersion = 3;
  delete wrongProfileValue.qualification;
  wrongProfile.files[profilePath] = `${JSON.stringify(wrongProfileValue)}\n`;
  assert.throws(
    () => authorizeConsumerGate(wrongProfile),
    /profile generation does not explicitly match/u,
  );

  const wrongSchema = cohortV3Fixture();
  const wrongProfileValue2 = JSON.parse(wrongSchema.files[profilePath]);
  wrongProfileValue2.cohort.schemas.managedState = 2;
  wrongSchema.files[profilePath] = `${JSON.stringify(wrongProfileValue2)}\n`;
  wrongSchema.files["architecture/foundation/docs-protocol-managed-state.json"] = `${JSON.stringify(
    canonicalManagedProjection(
      wrongProfileValue2,
      wrongProfileValue2.cohort,
      wrongProfileValue2.repository,
    ),
  )}\n`;
  assert.throws(
    () => authorizeConsumerGate(wrongSchema),
    /differs from the exact central immutable Cohort projection/u,
  );

  const wrongGeneration = cohortV3Fixture();
  wrongGeneration.policy.repositories[0].desired_cohort_generation = 2;
  assert.throws(
    () => authorizeConsumerGate(wrongGeneration),
    /explicitly match the Cohort generation/u,
  );

  const wrongPolicy = cohortV3Fixture();
  wrongPolicy.policy.repositories[0].v3_qualification_coordinates.evidence_class =
    "cohort-v2-supporting-canary";
  assert.throws(
    () => authorizeConsumerGate(wrongPolicy),
    /exact generation3 qualification coordinates/u,
  );

  const rejectedMix = cohortV2Fixture();
  rejectedMix.policy.repositories[0].v3_qualification_coordinates = { ...GENERATION3_COORDINATES };
  assert.throws(
    () => authorizeConsumerGate(rejectedMix),
    /exact Cohort v2 qualification coordinates/u,
  );

  const nonCanary = cohortV3Fixture();
  const record = nonCanary.registry.cohorts.at(-1);
  record.canary_repositories = [
    {
      repository_id: 1336577313,
      repository: "agent-teams-ai/docs-protocol-canary-20260817",
    },
  ];
  record.record_digest = cohortRecordDigest(record);
  const nonCanaryProfile = JSON.parse(nonCanary.files[profilePath]);
  nonCanaryProfile.cohort.recordDigest = record.record_digest;
  nonCanary.files[profilePath] = `${JSON.stringify(nonCanaryProfile)}\n`;
  nonCanary.files["architecture/foundation/docs-protocol-managed-state.json"] = `${JSON.stringify(
    canonicalManagedProjection(
      nonCanaryProfile,
      nonCanaryProfile.cohort,
      nonCanaryProfile.repository,
    ),
  )}\n`;
  assert.throws(() => authorizeConsumerGate(nonCanary), {
    name: "GatePolicyError",
    message:
      "Requested Cohort state QUALIFIED is neither selectable nor supported for this repository.",
  });
});

test("Cohort v2 authorization keeps non-canaries out before RECOMMENDED", () => {
  for (const state of ["QUALIFIED", "CANARY"]) {
    assert.throws(
      () => authorizeConsumerGate(nonCanaryV2Fixture(state)),
      /neither selectable nor supported|restricted to its exact canary/iu,
    );
  }
  assert.equal(authorizeConsumerGate(nonCanaryV2Fixture()).repositoryId, REPOSITORY_ID);
});

test("receipt CLI accepts an authorized RECOMMENDED non-canary without weakening evidence checks", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "docs-v3-consumer-receipt-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const input = nonCanaryV2Fixture();
  const authorization = authorizeConsumerGate(input);
  assert.ok(
    !authorization.qualificationAuthority.canaryRepositories.some(
      ({ repository_id: id }) => id === REPOSITORY_ID,
    ),
  );
  const consumer = join(root, "consumer");
  for (const [path, source] of Object.entries(input.files)) {
    await mkdir(dirname(join(consumer, path)), { recursive: true });
    await writeFile(join(consumer, path), source);
  }
  const install = join(root, "install");
  const installedPackages = [];
  let modeDriftPath;
  let rootDriftPath;
  let rootDriftOriginalMode;
  let rootDriftChangedMode;
  for (const expected of authorization.expectedPackages) {
    const packageRoot = join(install, "node_modules", ...expected.name.split("/"));
    await mkdir(packageRoot, { recursive: true });
    await writeFile(
      join(packageRoot, "package.json"),
      JSON.stringify({ name: expected.name, version: expected.version }),
    );
    if (expected.name === "@agent-teams/repository-mutation") {
      modeDriftPath = join(packageRoot, "executable.js");
      await writeFile(modeDriftPath, "export {};\n");
      await chmod(modeDriftPath, 0o644);
      rootDriftPath = packageRoot;
      rootDriftOriginalMode = (await lstat(packageRoot)).mode & 0o777;
      rootDriftChangedMode = rootDriftOriginalMode === 0o700 ? 0o755 : 0o700;
    }
    installedPackages.push({ ...expected, treeDigest: await installedTreeDigest(packageRoot) });
  }
  const authorizationPath = join(root, "authorization.json");
  const authorizationDigest = digest(
    canonical({ domain: "agent-teams.docs-consumer-gate-authorization/v1", body: authorization }),
  );
  const authorizationSource = canonical({ authorization, authorizationDigest });
  const evidencePath = join(root, "install-evidence.json");
  const evidence = { schemaVersion: 1, authorizationDigest, packages: installedPackages };
  const receiptPath = join(root, "receipt.json");
  const authority = authorization.qualificationAuthority;
  const packageByName = new Map(authorization.expectedPackages.map((entry) => [entry.name, entry]));
  const body = {
    schemaVersion: 3,
    cohortAdmissible: true,
    profileSchemaVersion: 3,
    cohort: {
      schemaVersion: 2,
      cohortId: authority.cohortId,
      recordDigest: authority.recordDigest,
      qualificationEventDigest: authority.qualificationEvent.event_digest,
    },
    packages: [
      "repositoryMutation",
      "documentAuthoring",
      "docsProtocol",
      "docsProtocolAgentTeams",
      "engineeringFoundation",
    ].map((key, index) => {
      const { name, version, integrity } = packageByName.get(DOCS_COHORT_V2_PACKAGES[index].name);
      return { key, name, version, integrity };
    }),
    schemas: { consumerIntegration: 3, managedState: 2, docsProtocol: 1 },
    runtime: { runtimeClosureDigest: authorization.expectedRuntimeClosure.digest },
    checks: [
      "profile-v3",
      "cohort-v2",
      "five-package-closure",
      "exact-package-versions",
      "exact-package-integrities",
      "schema-bindings-3-2-1",
      "runtime-closure-digest",
    ],
  };
  // Producer receipt hashing is UTF-8 ordered; authorization/install fixtures
  // retain the existing central canonicalization above.
  const writeReceipt = (value = body) =>
    writeFile(receiptPath, canonical({ ...value, receiptDigest: digest(receiptCanonical(value)) }));
  await Promise.all([
    writeFile(authorizationPath, authorizationSource),
    writeFile(evidencePath, canonical(evidence)),
    writeReceipt(),
  ]);
  const execute = promisify(execFile);
  const run = (callerSha = authorization.callerSha) =>
    execute(
      process.execPath,
      [
        new URL("./verify-docs-cohort-v2-receipt.mjs", import.meta.url).pathname,
        "--consumer",
        consumer,
        "--install-root",
        install,
        "--authorization",
        authorizationPath,
        "--install-evidence",
        evidencePath,
        "--receipt",
        receiptPath,
        "--caller-sha",
        callerSha,
      ],
      { env: { ...process.env, GITHUB_RUN_ID: "123", GITHUB_RUN_ATTEMPT: "1" } },
    );
  const passed = await run();
  assert.equal(passed.stderr, "");
  assert.match(passed.stdout, /authorized consumer qualification receipt is bound/u);
  assert.match(passed.stdout, /central CANARY remains unsatisfied/u);
  assert.doesNotMatch(passed.stdout, /supporting canary|supporting qualification/u);
  const target3 = cohortV3Fixture();
  assert.throws(
    () =>
      verifyDocsCohortV2SupportingEvidence({
        receipt: { ...body, receiptDigest: digest(receiptCanonical(body)) },
        record: target3.registry.cohorts.at(-1),
        qualificationEvent: target3.registry.events.at(-1),
      }),
    /closed admissible Cohort v3 receipt/u,
  );
  await chmod(modeDriftPath, 0o755);
  await assert.rejects(() => run(), /installed package bytes changed after trusted verification/u);
  await chmod(modeDriftPath, 0o644);
  await chmod(rootDriftPath, rootDriftChangedMode);
  await assert.rejects(() => run(), /installed package bytes changed after trusted verification/u);
  await chmod(rootDriftPath, rootDriftOriginalMode);
  const restored = await run();
  assert.equal(restored.stderr, "");

  const collisionDouble = join(root, "collision-double");
  await mkdir(collisionDouble);
  const collisionManifest = JSON.stringify({
    name: "@agent-teams/repository-mutation",
    version: packageByName.get("@agent-teams/repository-mutation").version,
  });
  await writeFile(join(rootDriftPath, "package.json"), collisionManifest);
  await rm(modeDriftPath, { force: true });
  await writeFile(
    join(rootDriftPath, "a.bin"),
    Buffer.from("X\u0000file\u0000b.bin\u0000644\u0000Y"),
  );
  await writeFile(join(collisionDouble, "package.json"), collisionManifest);
  await writeFile(join(collisionDouble, "a.bin"), Buffer.from("X"));
  await writeFile(join(collisionDouble, "b.bin"), Buffer.from("Y"));
  assert.equal(
    await legacyUnframedInstalledTreeDigest(rootDriftPath),
    await legacyUnframedInstalledTreeDigest(collisionDouble),
  );
  const collisionEntry = evidence.packages.find(
    ({ name }) => name === "@agent-teams/repository-mutation",
  );
  collisionEntry.treeDigest = await installedTreeDigest(rootDriftPath);
  await writeFile(evidencePath, canonical(evidence));
  assert.equal((await run()).stderr, "");
  await rm(join(rootDriftPath, "a.bin"));
  await writeFile(join(rootDriftPath, "a.bin"), Buffer.from("X"));
  await writeFile(join(rootDriftPath, "b.bin"), Buffer.from("Y"));
  await assert.rejects(() => run(), /installed package bytes changed after trusted verification/u);
  await rm(join(rootDriftPath, "b.bin"));
  await writeFile(
    join(rootDriftPath, "a.bin"),
    Buffer.from("X\u0000file\u0000b.bin\u0000644\u0000Y"),
  );
  assert.equal((await run()).stderr, "");
  await assert.rejects(() => run("f".repeat(40)), /central authorization is not exact/u);
  await writeFile(authorizationPath, "{}");
  await assert.rejects(() => run(), /central authorization is not exact/u);
  await writeFile(authorizationPath, authorizationSource);
  await writeFile(
    evidencePath,
    canonical({ ...evidence, authorizationDigest: `sha256:${"f".repeat(64)}` }),
  );
  await assert.rejects(() => run(), /install evidence differs from central authorization/u);
  await writeFile(evidencePath, canonical(evidence));
  const lockPath = join(consumer, "pnpm-lock.yaml");
  await writeFile(lockPath, `${input.files["pnpm-lock.yaml"]}\n# changed after qualification\n`);
  await assert.rejects(() => run(), /Authorized checkout file changed after qualification/u);
  await writeFile(lockPath, input.files["pnpm-lock.yaml"]);
  const wrongIntegrity = structuredClone(body);
  wrongIntegrity.packages[0].integrity = TRANSITIVE_INTEGRITY;
  await writeReceipt(wrongIntegrity);
  await assert.rejects(() => run(), /coordinate .* is not exact/u);
  // A legacy locale digest must not become an accept-both fallback.
  await writeFile(receiptPath, canonical({ ...body, receiptDigest: digest(canonical(body)) }));
  await assert.rejects(() => run(), /Qualification receipt v3 digest is invalid/u);
  await writeFile(receiptPath, canonical({ ...body, receiptDigest: `sha256:${"f".repeat(64)}` }));
  await assert.rejects(() => run(), /Qualification receipt v3 digest is invalid/u);
  await writeReceipt();

  const authorizationFor = async (value) => {
    const authorizationDigest = digest(
      canonical({
        domain: "agent-teams.docs-consumer-gate-authorization/v1",
        body: value,
      }),
    );
    await writeFile(evidencePath, canonical({ ...evidence, authorizationDigest }));
    return canonical({ authorization: value, authorizationDigest });
  };
  const wrongGeneration = structuredClone(authorization);
  wrongGeneration.schemaVersion = 3;
  wrongGeneration.qualificationProfile = "cohort-v3";
  await writeFile(authorizationPath, await authorizationFor(wrongGeneration));
  await assert.rejects(() => run(), /generation or full record digest/u);

  const partialRecord = structuredClone(authorization);
  delete partialRecord.qualificationAuthority.registryRecord.packages;
  await writeFile(authorizationPath, await authorizationFor(partialRecord));
  await assert.rejects(() => run(), /generation or full record digest/u);

  const fullRecordPackageForgery = structuredClone(authorization);
  fullRecordPackageForgery.qualificationAuthority.registryRecord.packages[0].integrity =
    TRANSITIVE_INTEGRITY;
  await writeFile(authorizationPath, await authorizationFor(fullRecordPackageForgery));
  await assert.rejects(() => run(), /generation or full record digest/u);
  await Promise.all([
    writeFile(authorizationPath, authorizationSource),
    writeFile(evidencePath, canonical(evidence)),
  ]);

  const runtimeForgery = structuredClone(body);
  runtimeForgery.runtime.runtimeClosureDigest = `sha256:${"d".repeat(64)}`;
  await writeReceipt(runtimeForgery);
  await assert.rejects(() => run(), /runtime/iu);
  const closureForgery = structuredClone(body);
  closureForgery.runtime = { unexpectedHostTuple: true };
  await writeReceipt(closureForgery);
  await assert.rejects(() => run(), /runtime/iu);
  await writeReceipt();

  await writeFile(
    join(install, "node_modules", "@agent-teams", "repository-mutation", "drift.txt"),
    "changed\n",
  );
  await assert.rejects(() => run(), /installed package bytes changed after trusted verification/u);
});

for (const [policyVersion, nodeRange, nodeVersion, pnpmVersion] of [
  ["3.0.0", ">=26.0.0 <27", "26.11.1", "11.20.0"],
  ["3.1.0", ">=26.12.1 <27", "26.12.1", "11.20.0"],
  ["3.2.0", ">=26.12.1 <27", "26.12.1", "11.24.0"],
]) {
  test(`closed synthetic policy ${policyVersion} receipt CLI admits exact fields and rejects targeted drift`, async (t) => {
    // Synthetic closed DocsAgent receipt fixture; public-package proof remains a later E2E.
    const root = await mkdtemp(join(tmpdir(), "docs-generation3-consumer-receipt-"));
    t.after(() => rm(root, { recursive: true, force: true }));
    const input = cohortV3Fixture(policyVersion);
    if (policyVersion === "3.1.0") {
      // Retain the synthetic qualification fixture, with the actual closure's
      // two optional locators whose locale and ordinal key order differs.
      const actualClosure = JSON.parse(
        await readFile(
          new URL(
            "../governance/docs-runtime-closures/sha256-7957b8b2b7e20efc6f940b77ca596670d2a8555a9ccf10dc00926ad270eae475.json",
            import.meta.url,
          ),
          "utf8",
        ),
      );
      const lock = cohortV2Lock();
      const names = ["@typescript/typescript-linux-arm64", "@typescript/typescript-linux-arm"];
      for (const name of names) {
        const locator = `${name}@7.0.2`;
        lock.packages[locator] = actualClosure.pnpmLock.packages[locator];
        lock.snapshots[locator] = actualClosure.pnpmLock.snapshots[locator];
      }
      lock.snapshots["@agent-teams/engineering-foundation@1.0.0-rc.1"].optionalDependencies =
        Object.fromEntries(names.map((name) => [name, "7.0.2"]));
      const record = input.registry.cohorts.at(-1);
      const closure = docsRuntimeClosureV2Evidence(lock, record.packages);
      record.runtime_closure = closure.authority;
      record.record_digest = cohortRecordDigest(record);
      const path = "architecture/foundation/docs-consumer-integration.json";
      const profile = JSON.parse(input.files[path]);
      profile.cohort.recordDigest = record.record_digest;
      profile.cohort.runtime.runtimeClosure.digest = closure.authority.digest;
      input.files[path] = `${JSON.stringify(profile)}\n`;
      input.files["architecture/foundation/docs-protocol-managed-state.json"] = `${JSON.stringify(
        canonicalManagedProjection(profile, profile.cohort, profile.repository),
      )}\n`;
      input.files["pnpm-lock.yaml"] = stringifyYaml(lock);
      input.runtimeClosureSources = { [closure.authority.projection_path]: closure.source };
    }
    const authorization = authorizeConsumerGate(input);
    assert.deepEqual(
      authorization.qualificationAuthority.registryRecord,
      input.registry.cohorts.at(-1),
    );
    assert.equal(
      authorization.qualificationAuthority.recordDigest,
      cohortRecordDigest(authorization.qualificationAuthority.registryRecord),
    );
    const consumer = join(root, "consumer");
    for (const [path, source] of Object.entries(input.files)) {
      await mkdir(dirname(join(consumer, path)), { recursive: true });
      await writeFile(join(consumer, path), source);
    }
    const install = join(root, "install");
    const installedPackages = [];
    for (const expected of authorization.expectedPackages) {
      const packageRoot = join(install, "node_modules", ...expected.name.split("/"));
      await mkdir(packageRoot, { recursive: true });
      await writeFile(
        join(packageRoot, "package.json"),
        JSON.stringify({ name: expected.name, version: expected.version }),
      );
      installedPackages.push({ ...expected, treeDigest: await installedTreeDigest(packageRoot) });
    }
    const authorizationPath = join(root, "authorization.json");
    const evidencePath = join(root, "install-evidence.json");
    const receiptPath = join(root, "receipt.json");
    const authorizationCanonical = (value) => {
      if (Array.isArray(value)) {
        return `[${value.map(authorizationCanonical).join(",")}]`;
      }
      if (value !== null && typeof value === "object") {
        return `{${Object.entries(value)
          .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
          .map(([key, entry]) => `${JSON.stringify(key)}:${authorizationCanonical(entry)}`)
          .join(",")}}`;
      }
      return JSON.stringify(value);
    };
    const installEvidence = {
      schemaVersion: 1,
      authorizationDigest: digest(
        authorizationCanonical({
          domain: "agent-teams.docs-consumer-gate-authorization/v1",
          body: authorization,
        }),
      ),
      packages: installedPackages,
    };
    const writeAuthorization = async (value = authorization) => {
      const authorizationDigest = digest(
        authorizationCanonical({
          domain: "agent-teams.docs-consumer-gate-authorization/v1",
          body: value,
        }),
      );
      await writeFile(authorizationPath, canonical({ authorization: value, authorizationDigest }));
      await writeFile(evidencePath, canonical({ ...installEvidence, authorizationDigest }));
    };
    const authority = authorization.qualificationAuthority;
    const record = authority.registryRecord;
    const packageByName = new Map(
      authorization.expectedPackages.map((entry) => [entry.name, entry]),
    );
    const body = {
      schemaVersion: 1,
      namespace: "docs-protocol-cohort-v3-qualification-receipt/v1",
      cohortAdmissible: true,
      profileSchemaVersion: 4,
      cohort: {
        schemaVersion: 3,
        cohortId: authority.cohortId,
        recordDigest: authority.recordDigest,
        qualificationEventDigest: authority.qualificationEvent.event_digest,
        candidateDigest: record.candidate_digest,
      },
      packages: [
        ["repositoryMutation", "@agent-teams/repository-mutation"],
        ["documentAuthoring", "@agent-teams/document-authoring"],
        ["docsProtocol", "@agent-teams/docs-protocol"],
        ["docsProtocolAgentTeams", "@agent-teams/docs-protocol-agent-teams"],
        ["engineeringFoundation", "@agent-teams/engineering-foundation"],
      ].map(([key, name]) => {
        const expected = packageByName.get(name);
        return { key, name, version: expected.version, integrity: expected.integrity };
      }),
      schemas: {
        consumerIntegration: 4,
        managedState: 3,
        qualificationReceipt: 1,
        docsProtocol: 1,
      },
      policy: {
        id: "agent-teams.docs-protocol-current-policy",
        version: policyVersion,
        sourceDigest: record.policy_identity.digest,
      },
      runtime: {
        selectedLane: DOCS_COHORT_V3_CURRENT_RUNTIME.selectedLane,
        node: nodeRange,
        pnpm: DOCS_COHORT_V3_CURRENT_RUNTIME.pnpm,
        qualificationRuntime: {
          nodeVersion,
          pnpmVersion,
          platform: "linux",
          architecture: "x64",
        },
        runtimeClosure: {
          domain: record.runtime_closure.domain,
          digest: record.runtime_closure.digest,
        },
      },
      checks: [
        "profile-v4",
        "cohort-v3",
        "cohort-assets",
        "five-package-closure",
        "exact-package-versions",
        "exact-package-integrities",
        "schema-bindings-4-3-1-qualification-receipt-1",
        "runtime-closure-digest",
        "policy-identity-source-digest",
        "selected-lane-runtime",
        "observed-node-runtime",
      ],
    };
    const writeReceipt = (value = body) =>
      writeFile(
        receiptPath,
        canonical({ ...value, receiptDigest: digest(receiptCanonical(value)) }),
      );
    await writeAuthorization();
    await writeReceipt();
    const execute = promisify(execFile);
    const preparedInstall = join(root, "prepared-install");
    const prepare = () =>
      execute(
        process.execPath,
        [new URL("./verify-docs-consumer-gate.mjs", import.meta.url).pathname, "prepare-install"],
        {
          env: {
            ...process.env,
            AUTHORIZATION_PATH: authorizationPath,
            TRUSTED_INSTALL_ROOT: preparedInstall,
          },
        },
      );
    const prepared = await prepare();
    assert.equal(prepared.stderr, "");
    const preparedManifest = JSON.parse(
      await readFile(join(preparedInstall, "package.json"), "utf8"),
    );
    assert.equal(preparedManifest.packageManager, `pnpm@${pnpmVersion}`);
    assert.equal(Object.keys(preparedManifest.devDependencies).length, 3);
    assert.deepEqual(
      parseYamlStrict(
        await readFile(join(preparedInstall, "pnpm-lock.yaml"), "utf8"),
        "prepared lock",
        1024 * 1024,
      ),
      authorization.expectedRuntimeClosureLock,
    );
    const wrongManager = structuredClone(authorization);
    wrongManager.qualificationPackageManager =
      pnpmVersion === "11.24.0" ? "pnpm@11.20.0" : "pnpm@11.24.0";
    await writeAuthorization(wrongManager);
    await assert.rejects(prepare, /qualification pnpm does not match its explicit profile/u);
    assert.deepEqual(
      JSON.parse(await readFile(join(preparedInstall, "package.json"), "utf8")),
      preparedManifest,
    );
    await writeAuthorization();
    const run = (callerSha = authorization.callerSha) =>
      execute(
        process.execPath,
        [
          new URL("./verify-docs-cohort-v2-receipt.mjs", import.meta.url).pathname,
          "--consumer",
          consumer,
          "--install-root",
          install,
          "--authorization",
          authorizationPath,
          "--install-evidence",
          evidencePath,
          "--receipt",
          receiptPath,
          "--caller-sha",
          callerSha,
        ],
        { env: { ...process.env, GITHUB_RUN_ID: "123", GITHUB_RUN_ATTEMPT: "1" } },
      );
    if (policyVersion === "3.1.0") {
      // The real authorizer's reader must accept this same digest before the
      // separate receipt CLI binds it; no test-only hash substitutes for it.
      const writerBoundary = await execute(
        process.execPath,
        [new URL("./verify-docs-consumer-gate.mjs", import.meta.url).pathname, "verify-checkout"],
        {
          env: {
            ...process.env,
            AUTHORIZATION_PATH: authorizationPath,
            CONSUMER_CHECKOUT: consumer,
            CALLER_REPOSITORY_ID: String(authorization.repositoryId),
            GITHUB_REPOSITORY: authorization.repository,
            GITHUB_SHA: authorization.callerSha,
          },
        },
      );
      assert.equal(writerBoundary.stderr, "");
      assert.match(writerBoundary.stdout, /centrally authorized immutable caller snapshot/u);
    }
    const passed = await run();
    assert.equal(passed.stderr, "");
    assert.match(
      passed.stdout,
      /Cohort generation 3 authorized consumer qualification receipt is bound/u,
    );
    assert.match(passed.stdout, /central CANARY remains unsatisfied/u);
    if (policyVersion === "3.1.0") {
      const localeDigest = digest(
        canonical({
          domain: "agent-teams.docs-consumer-gate-authorization/v1",
          body: authorization,
        }),
      );
      assert.notEqual(localeDigest, installEvidence.authorizationDigest);
      await writeFile(
        authorizationPath,
        canonical({ authorization, authorizationDigest: localeDigest }),
      );
      await writeFile(
        evidencePath,
        canonical({ ...installEvidence, authorizationDigest: localeDigest }),
      );
      await assert.rejects(() => run(), /Cohort central authorization is not exact/u);
      await writeAuthorization();
    }
    const verifiedReceipt = JSON.parse(await readFile(receiptPath, "utf8"));
    assert.deepEqual(Object.keys(verifiedReceipt.runtime).toSorted(), [
      "node",
      "pnpm",
      "qualificationRuntime",
      "runtimeClosure",
      "selectedLane",
    ]);
    assert.equal("observedHostRuntime" in verifiedReceipt.runtime, false);
    const source2 = input.registry.cohorts[0];
    const sourceQualification = input.registry.events.find(
      (event) => event.cohort_id === source2.cohort_id && event.state === "QUALIFIED",
    );
    assert.throws(
      () =>
        verifyDocsCohortV2SupportingEvidence({
          receipt: verifiedReceipt,
          record: source2,
          qualificationEvent: sourceQualification,
        }),
      /closed admissible v3 receipt/u,
    );

    const wrongGenerationAuthorization = structuredClone(authorization);
    const wrongGenerationRecord =
      wrongGenerationAuthorization.qualificationAuthority.registryRecord;
    wrongGenerationRecord.cohort_generation = 2;
    wrongGenerationRecord.record_digest = cohortRecordDigest(wrongGenerationRecord);
    wrongGenerationAuthorization.qualificationAuthority.recordDigest =
      wrongGenerationRecord.record_digest;
    await writeAuthorization(wrongGenerationAuthorization);
    await writeReceipt({
      ...body,
      cohort: { ...body.cohort, recordDigest: wrongGenerationRecord.record_digest },
    });
    await assert.rejects(() => run(), /generation or full record digest/u);

    const partialRecordAuthorization = structuredClone(authorization);
    delete partialRecordAuthorization.qualificationAuthority.registryRecord.packages;
    await writeAuthorization(partialRecordAuthorization);
    await writeReceipt();
    await assert.rejects(() => run(), /generation or full record digest/u);

    const assetForgeryAuthorization = structuredClone(authorization);
    const assetForgeryRecord = assetForgeryAuthorization.qualificationAuthority.registryRecord;
    assetForgeryRecord.assets.skill.package = "@agent-teams/docs-protocol";
    assetForgeryRecord.record_digest = cohortRecordDigest(assetForgeryRecord);
    assetForgeryAuthorization.qualificationAuthority.recordDigest =
      assetForgeryRecord.record_digest;
    await writeAuthorization(assetForgeryAuthorization);
    await writeReceipt({
      ...body,
      cohort: { ...body.cohort, recordDigest: assetForgeryRecord.record_digest },
    });
    await assert.rejects(() => run(), /assets are not exact/u);
    await writeAuthorization();
    await writeReceipt();

    const packageForgery = structuredClone(body);
    packageForgery.packages[0].version = "0.0.0";
    await writeReceipt(packageForgery);
    await assert.rejects(() => run(), /coordinate .* is not exact/u);

    const runtimeForgery = structuredClone(body);
    runtimeForgery.runtime.qualificationRuntime.pnpmVersion = "11.20.1";
    await writeReceipt(runtimeForgery);
    await assert.rejects(() => run(), /runtime/iu);
    runtimeForgery.runtime.qualificationRuntime.pnpmVersion =
      pnpmVersion === "11.24.0" ? "11.20.0" : "11.24.0";
    await writeReceipt(runtimeForgery);
    await assert.rejects(() => run(), /runtime/iu);

    const crossPolicyReceipt = structuredClone(body);
    crossPolicyReceipt.policy.version = policyVersion === "3.0.0" ? "3.1.0" : "3.0.0";
    await writeReceipt(crossPolicyReceipt);
    await assert.rejects(() => run(), /policy|runtime/iu);
    const crossRuntimeReceipt = structuredClone(body);
    crossRuntimeReceipt.runtime.qualificationRuntime.nodeVersion =
      nodeVersion === "26.11.1" ? "26.12.1" : "26.11.1";
    await writeReceipt(crossRuntimeReceipt);
    await assert.rejects(() => run(), /runtime/iu);

    const closureForgery = structuredClone(body);
    closureForgery.runtime.runtimeClosure.digest = `sha256:${"d".repeat(64)}`;
    await writeReceipt(closureForgery);
    await assert.rejects(() => run(), /runtime/iu);
    await writeReceipt();

    await writeFile(
      join(install, "node_modules", "@agent-teams", "repository-mutation", "drift.txt"),
      "changed\n",
    );
    await assert.rejects(
      () => run(),
      /installed package bytes changed after trusted verification/u,
    );
    await rm(join(install, "node_modules", "@agent-teams", "repository-mutation", "drift.txt"));

    await writeFile(
      join(consumer, "pnpm-lock.yaml"),
      `${input.files["pnpm-lock.yaml"]}\n# drift\n`,
    );
    await assert.rejects(() => run(), /Authorized checkout file changed after qualification/u);
  });
}

test("trusted v3 runner binds profile, lock, install evidence, and adapter bytes before import", async () => {
  const root = await mkdtemp(join(tmpdir(), "docs-v3-runner-"));
  const envKeys = [
    "AUTHORIZATION_PATH",
    "CONSUMER_CHECKOUT",
    "TRUSTED_INSTALL_ROOT",
    "INSTALL_EVIDENCE_PATH",
    "QUALIFICATION_RECEIPT",
  ];
  const priorEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  try {
    const consumer = join(root, "consumer");
    const install = join(root, "install");
    const evidencePath = join(root, "install-evidence.json");
    const authorizationPath = join(root, "authorization.json");
    const receiptPath = join(root, "receipt.json");
    const input = cohortV2Fixture();
    const consumerLock = cohortV2Lock();
    consumerLock.snapshots["@agent-teams/docs-protocol@1.0.0-rc.1"].dependencies[
      "consumer-runtime"
    ] = "2.0.0";
    consumerLock.packages["consumer-runtime@2.0.0"] = {
      resolution: { integrity: TRANSITIVE_INTEGRITY },
    };
    consumerLock.snapshots["consumer-runtime@2.0.0"] = {};
    input.files["pnpm-lock.yaml"] = stringifyYaml(consumerLock);
    const authorization = authorizeConsumerGate(input);
    await mkdir(join(consumer, "architecture", "foundation"), { recursive: true });
    await Promise.all([
      writeFile(
        join(consumer, "architecture/foundation/docs-consumer-integration.json"),
        input.files["architecture/foundation/docs-consumer-integration.json"],
      ),
      writeFile(join(consumer, "pnpm-lock.yaml"), input.files["pnpm-lock.yaml"]),
    ]);
    const adapter = authorization.expectedPackages.find(
      ({ name }) => name === "@agent-teams/docs-protocol-agent-teams",
    );
    const installedRoots = new Map();
    for (const expected of authorization.expectedPackages) {
      const packageRoot = join(install, "node_modules", ...expected.name.split("/"));
      await mkdir(packageRoot, { recursive: true });
      await writeFile(
        join(packageRoot, "package.json"),
        JSON.stringify({
          name: expected.name,
          version: expected.version,
        }),
      );
      installedRoots.set(expected.name, packageRoot);
    }
    const trustedLockBytes = Buffer.from(stringifyYaml(authorization.expectedRuntimeClosureLock));
    await writeFile(join(install, "package.json"), JSON.stringify(cohortV2Manifest()));
    await writeFile(join(install, "pnpm-lock.yaml"), trustedLockBytes);
    assert.notEqual(trustedLockBytes.toString(), input.files["pnpm-lock.yaml"]);
    const adapterRoot = join(install, "node_modules", "@agent-teams", "docs-protocol-agent-teams");
    await mkdir(join(adapterRoot, "dist", "qualification"), { recursive: true });
    await Promise.all([
      writeFile(
        join(adapterRoot, "package.json"),
        JSON.stringify({
          name: adapter.name,
          version: adapter.version,
          exports: { "./qualification": { import: "./dist/qualification/index.js" } },
        }),
      ),
      writeFile(join(adapterRoot, "dist", "qualification", "index.js"), "export {};\n"),
    ]);
    const installedPackages = [];
    for (const entry of authorization.expectedPackages) {
      installedPackages.push({
        ...entry,
        treeDigest: await installedTreeDigest(installedRoots.get(entry.name)),
      });
    }
    const authorizationDigest = digest(
      canonical({
        domain: "agent-teams.docs-consumer-gate-authorization/v1",
        body: authorization,
      }),
    );
    const installEvidence = {
      schemaVersion: 1,
      authorizationDigest,
      packages: installedPackages,
    };
    const writeInstallEvidence = (value = installEvidence) =>
      writeFile(evidencePath, `${canonical(value)}\n`);
    await Promise.all([
      writeFile(authorizationPath, `${canonical({ authorization, authorizationDigest })}\n`),
      writeInstallEvidence(),
    ]);
    Object.assign(process.env, {
      AUTHORIZATION_PATH: authorizationPath,
      CONSUMER_CHECKOUT: consumer,
      TRUSTED_INSTALL_ROOT: install,
      INSTALL_EVIDENCE_PATH: evidencePath,
      QUALIFICATION_RECEIPT: receiptPath,
    });
    const execute = promisify(execFile);
    const runVerifyInstallLock = () =>
      execute(
        process.execPath,
        [
          new URL("./verify-docs-consumer-gate.mjs", import.meta.url).pathname,
          "verify-install-lock",
        ],
        { env: process.env },
      );
    let imports = 0;
    const importModule = async (entrypoint) => {
      imports += 1;
      assert.equal(
        entrypoint,
        await import("node:fs/promises").then(({ realpath }) =>
          realpath(join(adapterRoot, "dist", "qualification", "index.js")),
        ),
      );
      return {
        runDocsProtocolQualificationV3: ({ profile, evidence, lockfileBytes }) => {
          assert.deepEqual(lockfileBytes, trustedLockBytes);
          assert.deepEqual(evidence, {
            packages: Object.fromEntries(
              [
                ["repositoryMutation", "@agent-teams/repository-mutation"],
                ["documentAuthoring", "@agent-teams/document-authoring"],
                ["docsProtocol", "@agent-teams/docs-protocol"],
                ["docsProtocolAgentTeams", "@agent-teams/docs-protocol-agent-teams"],
                ["engineeringFoundation", "@agent-teams/engineering-foundation"],
              ].map(([key, name]) => {
                const expected = authorization.expectedPackages.find(
                  (entry) => entry.name === name,
                );
                return [key, { version: expected.version, integrity: expected.integrity }];
              }),
            ),
            schemas: { consumerIntegration: 3, managedState: 2, docsProtocol: 1 },
            runtimeClosureDigest: authorization.expectedRuntimeClosure.digest,
          });
          assert.equal(
            docsRuntimeClosureV2Evidence(
              parseYamlStrict(lockfileBytes.toString(), "qualified lockfile", 8 * 1024 * 1024),
              authorization.expectedPackages,
            ).authority.digest,
            evidence.runtimeClosureDigest,
          );
          return {
            schemaVersion: 3,
            cohortAdmissible:
              profile.schemaVersion === 3 &&
              evidence.schemas.managedState === 2 &&
              lockfileBytes.length > 0,
            receiptDigest: `sha256:${"b".repeat(64)}`,
          };
        },
      };
    };
    const adapterRootOriginalMode = (await lstat(adapterRoot)).mode & 0o777;
    const adapterRootChangedMode = adapterRootOriginalMode === 0o700 ? 0o755 : 0o700;
    await chmod(adapterRoot, adapterRootChangedMode);
    await assert.rejects(
      () => runQualificationV3Command({ importModule }),
      /installed bytes changed before qualification execution/u,
    );
    assert.equal(imports, 0);
    await chmod(adapterRoot, adapterRootOriginalMode);
    await runQualificationV3Command({ importModule });
    assert.equal(imports, 1);
    await runVerifyInstallLock();
    assert.equal(
      await readFile(receiptPath, "utf8"),
      `${canonical({ schemaVersion: 3, cohortAdmissible: true, receiptDigest: `sha256:${"b".repeat(64)}` })}\n`,
    );

    const unusedLocks = [
      structuredClone(authorization.expectedRuntimeClosureLock),
      structuredClone(authorization.expectedRuntimeClosureLock),
      structuredClone(authorization.expectedRuntimeClosureLock),
    ];
    unusedLocks[0].importers["."].dependencies = { "unused-importer-dependency": "1.0.0" };
    unusedLocks[1].packages["unused-package@1.0.0"] = {
      resolution: { integrity: TRANSITIVE_INTEGRITY },
    };
    unusedLocks[2].snapshots["unused-snapshot@1.0.0"] = {};
    for (const unusedLock of unusedLocks) {
      assert.deepEqual(
        docsRuntimeClosureV2Evidence(unusedLock, authorization.expectedPackages).authority,
        authorization.expectedRuntimeClosure,
      );
      await writeFile(join(install, "pnpm-lock.yaml"), stringifyYaml(unusedLock));
      await assert.rejects(
        () => runQualificationV3Command({ importModule }),
        /exact authorized runtime closure lock/u,
      );
      assert.equal(imports, 1);
      await assert.rejects(() => runVerifyInstallLock(), /exact authorized runtime closure lock/u);
    }
    await writeFile(join(install, "pnpm-lock.yaml"), trustedLockBytes);

    imports = 0;
    await writeFile(join(install, "pnpm-lock.yaml"), input.files["pnpm-lock.yaml"]);
    await assert.rejects(() => runQualificationV3Command({ importModule }), {
      message: "Trusted install lock differs from the exact authorized runtime closure lock.",
    });
    assert.equal(imports, 0);
    await rm(join(install, "pnpm-lock.yaml"));
    await assert.rejects(() => runQualificationV3Command({ importModule }), /ENOENT/u);
    assert.equal(imports, 0);
    await writeFile(join(install, "pnpm-lock.yaml"), trustedLockBytes);
    await writeFile(
      join(adapterRoot, "dist", "qualification", "index.js"),
      "export const tampered = true;\n",
    );
    await assert.rejects(
      () => runQualificationV3Command({ importModule }),
      /installed bytes changed before qualification execution/u,
    );
    assert.equal(imports, 0);
    await writeFile(join(adapterRoot, "dist", "qualification", "index.js"), "export {};\n");
    await chmod(join(adapterRoot, "dist", "qualification", "index.js"), 0o755);
    await assert.rejects(
      () => runQualificationV3Command({ importModule }),
      /installed bytes changed before qualification execution/u,
    );
    assert.equal(imports, 0);
    await chmod(join(adapterRoot, "dist", "qualification", "index.js"), 0o644);

    await writeInstallEvidence({
      ...installEvidence,
      authorizationDigest: `sha256:${"c".repeat(64)}`,
    });
    await assert.rejects(
      () => runQualificationV3Command({ importModule }),
      /install evidence is not bound to the authorization/u,
    );
    assert.equal(imports, 0);

    const wrongTree = structuredClone(installEvidence);
    wrongTree.packages.find(({ name }) => name === adapter.name).treeDigest =
      `sha256:${"d".repeat(64)}`;
    await writeInstallEvidence(wrongTree);
    await assert.rejects(
      () => runQualificationV3Command({ importModule }),
      /installed bytes changed before qualification execution/u,
    );
    assert.equal(imports, 0);

    const duplicateCoordinate = structuredClone(installEvidence);
    duplicateCoordinate.packages[duplicateCoordinate.packages.length - 1] = structuredClone(
      duplicateCoordinate.packages[0],
    );
    await writeInstallEvidence(duplicateCoordinate);
    await assert.rejects(
      () => runQualificationV3Command({ importModule }),
      /five unique authorized installed coordinates/u,
    );
    assert.equal(imports, 0);

    const mismatchedCoordinate = structuredClone(installEvidence);
    mismatchedCoordinate.packages[mismatchedCoordinate.packages.length - 1].name =
      "@agent-teams/not-authorized";
    await writeInstallEvidence(mismatchedCoordinate);
    await assert.rejects(
      () => runQualificationV3Command({ importModule }),
      /installed evidence differs/u,
    );
    assert.equal(imports, 0);
    await writeInstallEvidence();

    await writeFile(
      join(consumer, "pnpm-lock.yaml"),
      `${input.files["pnpm-lock.yaml"]}\n# drift\n`,
    );
    await assert.rejects(
      () => runQualificationV3Command({ importModule }),
      /lockfile changed before qualification/u,
    );
    assert.equal(imports, 0);
    await rm(join(consumer, "pnpm-lock.yaml"));
    await assert.rejects(() => runQualificationV3Command({ importModule }), /ENOENT/u);
    assert.equal(imports, 0);
    await writeFile(join(consumer, "pnpm-lock.yaml"), input.files["pnpm-lock.yaml"]);
    await writeFile(
      join(consumer, "architecture/foundation/docs-consumer-integration.json"),
      "{}\n",
    );
    await assert.rejects(
      () => runQualificationV3Command({ importModule }),
      /profile changed before qualification/u,
    );
    assert.equal(imports, 0);
    await rm(join(consumer, "architecture/foundation/docs-consumer-integration.json"));
    await assert.rejects(() => runQualificationV3Command({ importModule }), /ENOENT/u);
    assert.equal(imports, 0);
  } finally {
    for (const key of envKeys) {
      if (priorEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = priorEnv[key];
      }
    }
    await rm(root, { recursive: true, force: true });
  }
});

for (const [policyVersion, nodeRange, nodeVersion, pnpmVersion] of [
  ["3.0.0", ">=26.0.0 <27", "26.11.1", "11.20.0"],
  ["3.1.0", ">=26.12.1 <27", "26.12.1", "11.20.0"],
  ["3.2.0", ">=26.12.1 <27", "26.12.1", "11.24.0"],
]) {
  test(`generation3 policy ${policyVersion} runner passes closed Foundation overload evidence and rejects a mixed authorization`, async () => {
    const root = await mkdtemp(join(tmpdir(), "docs-generation3-runner-"));
    const envKeys = [
      "AUTHORIZATION_PATH",
      "CONSUMER_CHECKOUT",
      "TRUSTED_INSTALL_ROOT",
      "INSTALL_EVIDENCE_PATH",
      "QUALIFICATION_RECEIPT",
    ];
    const priorEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
    try {
      const consumer = join(root, "consumer");
      const install = join(root, "install");
      const evidencePath = join(root, "install-evidence.json");
      const authorizationPath = join(root, "authorization.json");
      const receiptPath = join(root, "receipt.json");
      const input = cohortV3Fixture(policyVersion);
      const authorization = authorizeConsumerGate(input);
      await mkdir(join(consumer, "architecture", "foundation"), { recursive: true });
      await Promise.all([
        writeFile(
          join(consumer, "architecture/foundation/docs-consumer-integration.json"),
          input.files["architecture/foundation/docs-consumer-integration.json"],
        ),
        writeFile(join(consumer, "pnpm-lock.yaml"), input.files["pnpm-lock.yaml"]),
      ]);
      const installedRoots = new Map();
      for (const expected of authorization.expectedPackages) {
        const packageRoot = join(install, "node_modules", ...expected.name.split("/"));
        await mkdir(packageRoot, { recursive: true });
        await writeFile(
          join(packageRoot, "package.json"),
          JSON.stringify({
            name: expected.name,
            version: expected.version,
            ...(expected.name === "@agent-teams/docs-protocol-agent-teams"
              ? { exports: { "./qualification": { import: "./dist/qualification/index.js" } } }
              : {}),
          }),
        );
        installedRoots.set(expected.name, packageRoot);
      }
      const adapterRoot = installedRoots.get("@agent-teams/docs-protocol-agent-teams");
      await mkdir(join(adapterRoot, "dist", "qualification"), { recursive: true });
      await writeFile(join(adapterRoot, "dist", "qualification", "index.js"), "export {};\n");
      const trustedLockBytes = Buffer.from(stringifyYaml(authorization.expectedRuntimeClosureLock));
      await writeFile(join(install, "pnpm-lock.yaml"), trustedLockBytes);
      const installedPackages = [];
      for (const expected of authorization.expectedPackages) {
        installedPackages.push({
          ...expected,
          treeDigest: await installedTreeDigest(installedRoots.get(expected.name)),
        });
      }
      const authorizationDigest = digest(
        canonical({
          domain: "agent-teams.docs-consumer-gate-authorization/v1",
          body: authorization,
        }),
      );
      const installEvidence = {
        schemaVersion: 1,
        authorizationDigest,
        packages: installedPackages,
      };
      const writeInstallEvidence = (value = installEvidence) =>
        writeFile(evidencePath, `${canonical(value)}\n`);
      await Promise.all([
        writeFile(authorizationPath, `${canonical({ authorization, authorizationDigest })}\n`),
        writeInstallEvidence(),
      ]);
      Object.assign(process.env, {
        AUTHORIZATION_PATH: authorizationPath,
        CONSUMER_CHECKOUT: consumer,
        TRUSTED_INSTALL_ROOT: install,
        INSTALL_EVIDENCE_PATH: evidencePath,
        QUALIFICATION_RECEIPT: receiptPath,
      });
      let imports = 0;
      let request;
      const importModule = async () => {
        imports += 1;
        return {
          // Deterministic fixture producer only; this is not package proof.
          runDocsProtocolQualificationV3: (value) => {
            request = value;
            assert.deepEqual(Object.keys(value.evidence.runtime).toSorted(), [
              "node",
              "pnpm",
              "qualificationRuntime",
              "runtimeClosureDigest",
              "selectedLane",
            ]);
            assert.equal("observedHostRuntime" in value.evidence.runtime, false);
            return {
              schemaVersion: 1,
              cohortAdmissible: true,
              runtime: {
                selectedLane: "node-26-managed-qualified",
                node: nodeRange,
                pnpm: ">=11.17.0 <12",
                qualificationRuntime: {
                  nodeVersion,
                  pnpmVersion,
                  platform: "linux",
                  architecture: "x64",
                },
                runtimeClosure: {
                  domain: "agent-teams.docs-runtime-closure/v2",
                  digest: authorization.expectedRuntimeClosure.digest,
                },
              },
              receiptDigest: `sha256:${"c".repeat(64)}`,
            };
          },
        };
      };
      const fixtureHost = Object.freeze({
        // Deterministic Host adapter fixture; product execution uses its read-only host policy.
        async readQualificationRuntime() {
          return {
            nodeVersion,
            pnpmVersion,
            platform: "linux",
            architecture: "x64",
          };
        },
      });
      await runQualificationV3Command({ importModule, host: fixtureHost });
      assert.equal(imports, 1);
      const profile = JSON.parse(
        input.files["architecture/foundation/docs-consumer-integration.json"],
      );
      assert.deepEqual(request, {
        profile,
        evidence: {
          cohort: {
            cohortId: profile.cohort.cohortId,
            recordDigest: profile.cohort.recordDigest,
            qualificationEventDigest: profile.cohort.qualificationEventDigest,
            candidateDigest: profile.cohort.candidateDigest,
          },
          packages: Object.fromEntries(
            [
              ["repositoryMutation", "@agent-teams/repository-mutation"],
              ["documentAuthoring", "@agent-teams/document-authoring"],
              ["docsProtocol", "@agent-teams/docs-protocol"],
              ["docsProtocolAgentTeams", "@agent-teams/docs-protocol-agent-teams"],
              ["engineeringFoundation", "@agent-teams/engineering-foundation"],
            ].map(([key, name]) => {
              const expected = authorization.expectedPackages.find((entry) => entry.name === name);
              return [key, { version: expected.version, integrity: expected.integrity }];
            }),
          ),
          schemas: {
            consumerIntegration: 4,
            managedState: 3,
            qualificationReceipt: 1,
            docsProtocol: 1,
          },
          policy: {
            id: "agent-teams.docs-protocol-current-policy",
            version: policyVersion,
            sourceDigest: `sha256:${"b".repeat(64)}`,
          },
          runtime: {
            selectedLane: "node-26-managed-qualified",
            node: nodeRange,
            pnpm: ">=11.17.0 <12",
            qualificationRuntime: {
              nodeVersion,
              pnpmVersion,
              platform: "linux",
              architecture: "x64",
            },
            runtimeClosureDigest: authorization.expectedRuntimeClosure.digest,
          },
        },
        lockfileBytes: trustedLockBytes,
      });
      const writtenReceipt = JSON.parse(await readFile(receiptPath, "utf8"));
      assert.equal("observedHostRuntime" in writtenReceipt.runtime, false);
      assert.deepEqual(writtenReceipt.runtime.qualificationRuntime, {
        nodeVersion,
        pnpmVersion,
        platform: "linux",
        architecture: "x64",
      });

      const mixedAuthorization = structuredClone(authorization);
      mixedAuthorization.qualificationProfile = "cohort-v2";
      const mixedDigest = digest(
        canonical({
          domain: "agent-teams.docs-consumer-gate-authorization/v1",
          body: mixedAuthorization,
        }),
      );
      await writeFile(
        authorizationPath,
        `${canonical({ authorization: mixedAuthorization, authorizationDigest: mixedDigest })}\n`,
      );
      await assert.rejects(
        () => runQualificationV3Command({ importModule, host: fixtureHost }),
        /one explicit Cohort v2 or generation3 authorization/u,
      );
      assert.equal(imports, 1);

      const wrongManager = structuredClone(authorization);
      wrongManager.qualificationPackageManager =
        pnpmVersion === "11.24.0" ? "pnpm@11.20.0" : "pnpm@11.24.0";
      const wrongManagerDigest = digest(
        canonical({
          domain: "agent-teams.docs-consumer-gate-authorization/v1",
          body: wrongManager,
        }),
      );
      await writeFile(
        authorizationPath,
        `${canonical({ authorization: wrongManager, authorizationDigest: wrongManagerDigest })}\n`,
      );
      await assert.rejects(
        () => runQualificationV3Command({ importModule, host: fixtureHost }),
        /one explicit Cohort v2 or generation3 authorization/u,
      );
      assert.equal(imports, 1);

      const wrongHost = Object.freeze({
        async readQualificationRuntime() {
          return {
            nodeVersion,
            pnpmVersion: pnpmVersion === "11.24.0" ? "11.20.0" : "11.24.0",
            platform: "linux",
            architecture: "x64",
          };
        },
      });
      await writeFile(authorizationPath, `${canonical({ authorization, authorizationDigest })}\n`);
      await assert.rejects(
        () => runQualificationV3Command({ importModule, host: wrongHost }),
        /Observed host differs from evidence\.runtime\.qualificationRuntime/u,
      );
      assert.equal(imports, 1);

      const unavailableHost = Object.freeze({
        async readQualificationRuntime() {
          throw new Error("physical host runtime observation failed");
        },
      });
      await assert.rejects(
        () => runQualificationV3Command({ importModule, host: unavailableHost }),
        /physical host runtime observation failed/u,
      );
      assert.equal(imports, 1);
    } finally {
      for (const key of envKeys) {
        if (priorEnv[key] === undefined) {
          delete process.env[key];
        } else {
          process.env[key] = priorEnv[key];
        }
      }
      await rm(root, { recursive: true, force: true });
    }
  });
}

test("authorizes only exact consumer pnpm versions in the qualified runtime range", () => {
  for (const packageManager of ["pnpm@11.17.0", "pnpm@11.24.0", "pnpm@11.999999.999999"]) {
    const input = fixture();
    const manifestValue = JSON.parse(input.files["package.json"]);
    manifestValue.packageManager = packageManager;
    input.files["package.json"] = `${JSON.stringify(manifestValue)}\n`;
    assert.doesNotThrow(() => authorizeConsumerGate(input), packageManager);
  }

  for (const packageManager of [
    "pnpm@11.16.999999",
    "pnpm@12.0.0",
    "pnpm@11.024.0",
    "pnpm@11.24.0-rc.1",
    "pnpm@11.1000000.0",
  ]) {
    const input = fixture();
    const manifestValue = JSON.parse(input.files["package.json"]);
    manifestValue.packageManager = packageManager;
    input.files["package.json"] = `${JSON.stringify(manifestValue)}\n`;
    assert.throws(() => authorizeConsumerGate(input), />=11\.17\.0 <12/u, packageManager);
  }
});

test("rejects devEngines packageManager as a competing pnpm identity authority", () => {
  for (const packageManager of [
    {},
    { name: "pnpm" },
    { version: "11.24.0" },
    { version: ">=11.17.0 <12" },
  ]) {
    const input = fixture();
    const manifestValue = JSON.parse(input.files["package.json"]);
    manifestValue.devEngines = { packageManager };
    input.files["package.json"] = `${JSON.stringify(manifestValue)}\n`;
    assert.throws(
      () => authorizeConsumerGate(input),
      /devEngines\.packageManager is forbidden.*sole pnpm identity authority/u,
    );
  }
});

test("authorizes the v2 qualification wrapper without weakening exact Cohort projection", () => {
  assert.doesNotThrow(() => authorizeConsumerGate(qualificationV2Fixture()));
});

test("retains the original profile2 structural guard with generation3 classification", () => {
  const input = qualificationV2Fixture();
  assert.doesNotThrow(() => authorizeConsumerGate(input));
  const row = input.policy.repositories[0];
  row.classification_evidence = {
    decision: "adopted",
    observed_revision: input.callerSha,
    evidence_paths: [
      row.profile_path,
      row.caller_workflow_path,
      "architecture/foundation/docs-protocol-qualification.json",
    ],
    rationale: "A new classification format cannot bypass the original profile2 contract.",
    v2_qualification_coordinates: { ...GENERATION3_COORDINATES },
  };
  assert.throws(
    () => authorizeConsumerGate(input),
    /Adopted v2 consumer policy lacks exact structural qualification coordinates/u,
  );
});

test("isolated install bypasses release age only for the exact authorized package pair", () => {
  const source = trustedInstallWorkspaceConfig([
    { name: "@agent-teams/docs-protocol", version: "0.2.0-rc.0" },
    { name: "@agent-teams/engineering-foundation", version: "0.18.0-rc.0" },
  ]);
  const config = parseYamlStrict(source, "trusted pnpm workspace", 4096);
  assert.deepEqual(config, {
    packages: [],
    minimumReleaseAgeExclude: [
      "@agent-teams/engineering-foundation@0.18.0-rc.0",
      "@agent-teams/docs-protocol@0.2.0-rc.0",
    ],
  });
  assert.doesNotMatch(source, /@agent-teams\/\*/u);
  assert.doesNotMatch(source, /minimumReleaseAge:\s*0|trustLockfile/iu);
  assert.throws(
    () =>
      trustedInstallWorkspaceConfig([
        { name: "@agent-teams/docs-protocol", version: "0.2.0-rc.0" },
        { name: "@agent-teams/other", version: "1.0.0" },
      ]),
    /exact managed package versions/iu,
  );
});

test("dispatches managed workflow profiles -> three-root install -> exact closure -> receipt verifier", async () => {
  const coordinates = cohortV2Coordinates();
  const lockValue = cohortV2Lock();
  for (const qualificationProfile of ["cohort-v2", "cohort-v3"]) {
    assert.doesNotThrow(() =>
      validateExactPnpmLock(cohortV2Manifest(), lockValue, coordinates, { qualificationProfile }),
    );
    const workspace = parseYamlStrict(
      trustedInstallWorkspaceConfig(coordinates, qualificationProfile),
      `${qualificationProfile} install workspace`,
      8192,
    );
    assert.equal(workspace.minimumReleaseAgeExclude.length, 5);
  }
  assert.deepEqual(Object.keys(cohortV2Manifest().devDependencies).sort(), [
    "@agent-teams/docs-protocol",
    "@agent-teams/docs-protocol-agent-teams",
    "@agent-teams/engineering-foundation",
  ]);
  const evidence = docsRuntimeClosureV2Evidence(lockValue, coordinates);
  assert.equal(evidence.evidence.coordinates.length, 5);
  assert.equal(evidence.evidence.managedEdges.length, 7);
  const workflowSource = await readFile(
    new URL("../.github/workflows/docs-protocol-check.yml", import.meta.url),
    "utf8",
  );
  assert.match(
    workflowSource,
    /qualification-profile:.*authorization\.outputs\.qualification-profile/u,
  );
  assert.match(
    workflowSource,
    /qualification-profile == 'cohort-v2'[\s\S]*qualification-profile == 'cohort-v3'[\s\S]*run-qualification-v3[\s\S]*verify-docs-cohort-v2-receipt\.mjs/u,
  );
  assert.throws(
    () => validateExactPnpmLock(cohortV2Manifest(), lockValue, coordinates),
    /Legacy qualification requires exactly two packages/u,
  );
});

test("rejects v2 transitive roots, missing managed edges, and schema/profile drift", () => {
  const coordinates = cohortV2Coordinates();
  const transitiveRoot = cohortV2Manifest();
  transitiveRoot.devDependencies["@agent-teams/repository-mutation"] = "1.0.0-rc.1";
  assert.throws(
    () =>
      validateExactPnpmLock(transitiveRoot, cohortV2Lock(), coordinates, {
        qualificationProfile: "cohort-v2",
      }),
    /root\/transitive role|transitive coordinate/u,
  );
  const missingEdge = cohortV2Lock();
  delete missingEdge.snapshots["@agent-teams/docs-protocol@1.0.0-rc.1"].dependencies[
    "@agent-teams/repository-mutation"
  ];
  assert.throws(
    () =>
      validateExactPnpmLock(cohortV2Manifest(), missingEdge, coordinates, {
        qualificationProfile: "cohort-v2",
      }),
    /dependency edges are not exactly closed/u,
  );
  assert.throws(
    () => trustedInstallWorkspaceConfig(coordinates, "legacy"),
    /exactly the managed Cohort packages/u,
  );
});

test("rejects hidden peer-suffixed managed snapshots and nested importer roots", () => {
  const coordinates = cohortV2Coordinates();
  const peerVariant = cohortV2Lock();
  peerVariant.snapshots["@agent-teams/docs-protocol@1.0.0-rc.1(peer@1.0.0)"] = {
    dependencies: { "@agent-teams/engineering-foundation": "1.0.0-rc.1" },
  };
  assert.throws(
    () =>
      validateExactPnpmLock(cohortV2Manifest(), peerVariant, coordinates, {
        qualificationProfile: "cohort-v2",
      }),
    /additional or unresolved managed snapshot variant/u,
  );
  const nestedRoot = cohortV2Lock();
  nestedRoot.importers["packages/hostile"] = {
    devDependencies: {
      "@agent-teams/repository-mutation": { specifier: "1.0.0-rc.1", version: "1.0.0-rc.1" },
    },
  };
  assert.throws(
    () =>
      validateExactPnpmLock(cohortV2Manifest(), nestedRoot, coordinates, {
        qualificationProfile: "cohort-v2",
      }),
    /must not be a direct root in nested importer/u,
  );
});

test("rejects every mutated field of the exact central Cohort profile projection", async (t) => {
  const mutations = [
    ["schemaVersion", 2],
    ["cohortId", "docs-2026-08-19-rc2"],
    ["channel", "stable"],
    ["recordDigest", `sha256:${"a".repeat(64)}`],
    ["qualificationEventDigest", `sha256:${"b".repeat(64)}`],
    ["eligibleAfter", "2026-08-18T00:01:00Z"],
    ["upgradeFrom", ["docs-2026-08-17-rc0"]],
    ["rollbackTo", ["docs-2026-08-17-rc0"]],
    ["packages.docsProtocol.version", "0.2.1-rc.0"],
    ["packages.docsProtocol.integrity", `sha512-${"B".repeat(86)}==`],
    ["packages.engineeringFoundation.version", "0.18.1-rc.0"],
    ["packages.engineeringFoundation.integrity", `sha512-${"C".repeat(86)}==`],
    ["workflow.repository", "agent-teams-ai/engineering-foundation"],
    ["workflow.path", ".github/workflows/other.yml"],
    ["workflow.revision", "a".repeat(40)],
    ["workflow.blobSha", "b".repeat(40)],
    ["assets.skillDigest", `sha256:${"c".repeat(64)}`],
    ["assets.callerWorkflowDigest", `sha256:${"d".repeat(64)}`],
    ["assets.assetCatalogDigest", `sha256:${"e".repeat(64)}`],
    ["assets.transitionCatalogDigest", `sha256:${"f".repeat(64)}`],
    ["schemas.consumerIntegration", 2],
    ["schemas.managedState", 2],
    ["schemas.docsProtocol", 2],
    ["runtime.node", ">=25 <26"],
    ["runtime.pnpm", ">=12 <13"],
    ["runtime.runtimeClosureDigest", `sha256:${"2".repeat(64)}`],
  ];

  for (const [path, replacement] of mutations) {
    await t.test(path, () => {
      const changed = fixture();
      const integrationPath = "architecture/foundation/docs-consumer-integration.json";
      const value = JSON.parse(changed.files[integrationPath]);
      setPath(value.cohort, path, replacement);
      changed.files[integrationPath] = `${JSON.stringify(value)}\n`;
      assert.throws(
        () => authorizeConsumerGate(changed),
        /profile differs from the exact central immutable Cohort projection/iu,
      );
    });
  }
});

test("recomputed local stateDigest cannot authorize any managed projection mutation", async (t) => {
  const mutations = [
    ["schemaVersion", 2],
    ["cohortId", "docs-2026-08-19-rc2"],
    ["cohortAuthority.channel", "stable"],
    ["cohortAuthority.recordDigest", `sha256:${"a".repeat(64)}`],
    ["cohortAuthority.qualificationEventDigest", `sha256:${"b".repeat(64)}`],
    ["cohortAuthority.eligibleAfter", "2026-08-18T00:01:00Z"],
    ["cohortAuthority.upgradeFrom", ["docs-2026-08-17-rc0"]],
    ["cohortAuthority.rollbackTo", ["docs-2026-08-17-rc0"]],
    ["repository.provider", "forgejo"],
    ["repository.id", "999"],
    ["repository.nameWithOwner", "agent-teams-ai/other"],
    ["packages.docsProtocol.version", "0.2.1-rc.0"],
    ["packages.docsProtocol.integrity", `sha512-${"B".repeat(86)}==`],
    ["packages.engineeringFoundation.version", "0.18.1-rc.0"],
    ["packages.engineeringFoundation.integrity", `sha512-${"C".repeat(86)}==`],
    ["schemas.consumerIntegration", 2],
    ["schemas.managedState", 2],
    ["schemas.docsProtocol", 2],
    ["runtime.node", ">=25 <26"],
    ["runtime.pnpm", ">=12 <13"],
    ["runtime.runtimeClosureDigest", `sha256:${"2".repeat(64)}`],
    ["profilePath", "architecture/foundation/other.yaml"],
    ["skillPath", ".agents/skills/other/SKILL.md"],
    ["callerWorkflowPath", ".github/workflows/other.yml"],
    ["managedStatePath", "architecture/foundation/other.json"],
    ["assets.skillDigest", `sha256:${"c".repeat(64)}`],
    ["assets.callerWorkflowDigest", `sha256:${"d".repeat(64)}`],
    ["assets.assetCatalogDigest", `sha256:${"e".repeat(64)}`],
    ["assets.transitionCatalogDigest", `sha256:${"f".repeat(64)}`],
    ["assets.agentsRouteDigest", `sha256:${"0".repeat(64)}`],
    ["assets.docsScriptsDigest", `sha256:${"1".repeat(64)}`],
  ];

  for (const [path, replacement] of mutations) {
    await t.test(path, () => {
      const changed = fixture();
      const managedPath = "architecture/foundation/docs-protocol-managed-state.json";
      const value = JSON.parse(changed.files[managedPath]);
      setPath(value, path, replacement);
      delete value.stateDigest;
      value.stateDigest = managedStateDigest(value);
      changed.files[managedPath] = `${JSON.stringify(value)}\n`;
      assert.throws(
        () => authorizeConsumerGate(changed),
        /(?:Managed projection differs from the exact central immutable Cohort projection|Caller references unknown central Cohort)/iu,
      );
    });
  }
});

test("authorizes the first candidate PR without pretending default-branch observation", () => {
  const changed = fixture();
  Object.assign(changed.policy.repositories[0], {
    admission_status: "admission_candidate",
    cohort_binding_status: "bootstrap_pending",
    desired_cohort_id: COHORT_ID,
    observed_cohort_id: null,
  });
  assert.doesNotThrow(() => authorizeConsumerGate(changed));
});

test("rejects premature admission before an observed default-branch binding", () => {
  const changed = fixture();
  Object.assign(changed.policy.repositories[0], {
    admission_status: "admitted",
    cohort_binding_status: "bound",
    observed_cohort_id: null,
  });
  assert.throws(() => authorizeConsumerGate(changed), /admitted or bootstrap-candidate/u);
});

test("rejects QUALIFIED observed binding for an undeclared non-canary repository", () => {
  const changed = fixture();
  const record = changed.registry.cohorts.at(-1);
  record.canary_repositories = [
    {
      repository_id: 1319378484,
      repository: "agent-teams-ai/agent-teams-platform",
    },
  ];
  record.record_digest = cohortRecordDigest(record);
  for (const path of [
    "architecture/foundation/docs-consumer-integration.json",
    "architecture/foundation/docs-protocol-managed-state.json",
  ]) {
    const value = JSON.parse(changed.files[path]);
    if (value.cohort !== undefined) {
      value.cohort.recordDigest = record.record_digest;
    }
    if (value.cohortAuthority !== undefined) {
      value.cohortAuthority.recordDigest = record.record_digest;
    }
    changed.files[path] = `${JSON.stringify(value)}\n`;
  }
  assert.throws(() => authorizeConsumerGate(changed), /neither selectable nor supported/iu);
});

test("rejects a forged caller workflow", () => {
  const changed = fixture();
  changed.files[".github/workflows/docs-protocol.yml"] = CALLER.replace(SHA, "9".repeat(40));
  assert.throws(() => authorizeConsumerGate(changed), /caller workflow bytes differ/iu);
});

test("rejects a forged consumer profile repository identity", () => {
  const changed = fixture();
  const value = JSON.parse(changed.files["architecture/foundation/docs-consumer-integration.json"]);
  value.repository.id = "999";
  changed.files["architecture/foundation/docs-consumer-integration.json"] = JSON.stringify(value);
  assert.throws(() => authorizeConsumerGate(changed), /profile repository identity is forged/iu);
});

test("rejects a forged physical lock integrity", () => {
  const changed = fixture();
  changed.files["pnpm-lock.yaml"] = lock().replace(INTEGRITY, `sha512-${"B".repeat(86)}==`);
  assert.throws(() => authorizeConsumerGate(changed), /integrity differs/iu);
});

test("allows package-manager-owned transitive resolution without changing trusted Cohort install evidence", () => {
  const changed = fixture();
  changed.files["pnpm-lock.yaml"] = lock()
    .replaceAll("transitive-package@1.0.0", "transitive-package@1.0.1")
    .replace("transitive-package: 1.0.0", "transitive-package: 1.0.1")
    .replace(TRANSITIVE_INTEGRITY, `sha512-${"U".repeat(86)}==`);
  const authorization = authorizeConsumerGate(changed);
  assert.equal(
    authorization.expectedRuntimeClosureLock.packages["transitive-package@1.0.0"].resolution
      .integrity,
    TRANSITIVE_INTEGRITY,
  );
});

test("rejects forged content-addressed runtime closure evidence", () => {
  const changed = fixture();
  const path = changed.registry.cohorts.at(-1).runtime_closure.projection_path;
  changed.runtimeClosureSources[path] = changed.runtimeClosureSources[path].replace(
    TRANSITIVE_INTEGRITY,
    `sha512-${"V".repeat(86)}==`,
  );
  assert.throws(
    () => authorizeConsumerGate(changed),
    /runtime closure evidence is missing or has the wrong content digest/iu,
  );
});

test("rejects package patches before consumer package execution", () => {
  const changed = fixture();
  const value = JSON.parse(changed.files["package.json"]);
  value.pnpm = { patchedDependencies: { "x@1.0.0": "patches/x.patch" } };
  changed.files["package.json"] = JSON.stringify(value);
  assert.throws(() => authorizeConsumerGate(changed), /forbidden pnpm mutation policy/iu);
});

test("allows bounded exact security overlays outside managed package authority", () => {
  const changed = addWorkspacePolicy(
    fixture(),
    `packages: []
overrides:
  transitive-package: 1.0.0
  js-yaml: 5.2.2
packageExtensions:
  dependency-cruiser@18.1.0:
    peerDependencies:
      typescript: ">=2.0.0 <7.0.0"
`,
    `overrides:
  transitive-package: 1.0.0
  js-yaml: 5.2.2
packageExtensionsChecksum: sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=
`,
  );
  assert.doesNotThrow(() => authorizeConsumerGate(changed));
});

test("rejects pnpm policy overlays that can replace qualified runtime authority", async (t) => {
  const cases = [
    {
      name: "managed package override",
      workspace: `overrides:\n  '@agent-teams/docs-protocol': 0.2.0-rc.0\n`,
      lockPolicy: `overrides:\n  '@agent-teams/docs-protocol': 0.2.0-rc.0\n`,
      pattern: /must not target a managed Cohort package/iu,
    },
    {
      name: "qualified transitive replacement",
      workspace: `overrides:\n  transitive-package: 1.0.1\n`,
      lockPolicy: `overrides:\n  transitive-package: 1.0.1\n`,
      pattern: /changes a Cohort-qualified runtime package/iu,
    },
    {
      name: "registry alias",
      workspace: `overrides:\n  js-yaml: npm:other@5.2.2\n`,
      lockPolicy: `overrides:\n  js-yaml: npm:other@5.2.2\n`,
      pattern: /must select one exact registry version/iu,
    },
    {
      name: "workspace and lock mismatch",
      workspace: `overrides:\n  js-yaml: 5.2.2\n`,
      lockPolicy: `overrides:\n  js-yaml: 5.2.1\n`,
      pattern: /exact root policy projection/iu,
    },
    {
      name: "qualified package extension",
      workspace: `packageExtensions:\n  transitive-package@1.0.0:\n    peerDependencies:\n      typescript: ">=5"\n`,
      lockPolicy: `packageExtensionsChecksum: sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=\n`,
      pattern: /must not target the qualified Docs runtime/iu,
    },
    {
      name: "managed peer injection",
      workspace: `packageExtensions:\n  dependency-cruiser@18.1.0:\n    peerDependencies:\n      '@agent-teams/docs-protocol': 0.2.0-rc.0\n`,
      lockPolicy: `packageExtensionsChecksum: sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=\n`,
      pattern: /unsafe peer dependency/iu,
    },
    {
      name: "workspace patch",
      workspace: `patchedDependencies:\n  x@1.0.0: patches/x.patch\n`,
      lockPolicy: "",
      pattern: /forbidden patches or hooks/iu,
    },
  ];
  for (const entry of cases) {
    await t.test(entry.name, () => {
      const changed = addWorkspacePolicy(fixture(), entry.workspace, entry.lockPolicy);
      assert.throws(() => authorizeConsumerGate(changed), entry.pattern);
    });
  }
});

test("rejects a live repository ID that differs from central admission", () => {
  const changed = fixture();
  changed.repository.id = 999;
  assert.throws(() => authorizeConsumerGate(changed), /absent from central Docs admission/iu);
});

test("rejects caller workflow identity substituted for called reusable workflow identity", () => {
  const changed = fixture();
  changed.workflowIdentity = {
    sha: changed.callerSha,
    ref: `${REPOSITORY}/.github/workflows/docs-protocol.yml@${changed.callerSha}`,
    repository: REPOSITORY,
    filePath: ".github/workflows/docs-protocol.yml",
  };
  assert.throws(() => authorizeConsumerGate(changed), /called reusable workflow identity/iu);
});

test("rejects nested managed pins and wrong Docs to Foundation resolution", () => {
  const nested = fixture();
  nested.files["pnpm-lock.yaml"] = lock().replace(
    "packages:\n",
    `  packages/app:\n    devDependencies:\n      '@agent-teams/docs-protocol':\n        specifier: 0.2.0-rc.0\n        version: 0.2.0-rc.0\npackages:\n`,
  );
  assert.throws(() => authorizeConsumerGate(nested), /forbidden in nested importer/iu);

  const dependency = fixture();
  dependency.files["pnpm-lock.yaml"] = lock().replace(
    "'@agent-teams/engineering-foundation': 0.18.0-rc.0",
    "'@agent-teams/engineering-foundation': 0.17.0",
  );
  assert.throws(() => authorizeConsumerGate(dependency), /wrong exact Foundation dependency/iu);
});

test("rejects duplicate JSON and YAML keys", () => {
  assert.throws(
    () => parseJsonStrict('{"a":1,"a":2}', "fixture.json", 1024),
    /duplicate JSON key/iu,
  );
  assert.throws(
    () => parseYamlStrict("a: 1\na: 2\n", "fixture.yml", 1024),
    /duplicate-free YAML/iu,
  );
});

test("requires one bounded v2 qualification scenario per type", () => {
  const integration = {
    schemaVersion: 2,
    qualification: {
      contractPath: "architecture/foundation/docs-protocol-qualification.json",
      gateCommand: "pnpm docs:protocol:check",
    },
  };
  const scenario = { id: "adr", type: "adr", intent: {}, expected: {} };
  assert.doesNotThrow(() =>
    validateQualificationContractV2Structure(integration, {
      schemaVersion: 2,
      scenarios: [scenario],
    }),
  );
  assert.throws(
    () =>
      validateQualificationContractV2Structure(integration, {
        schemaVersion: 2,
        scenarios: [scenario, { ...scenario, id: "adr-two" }],
      }),
    /exactly one scenario per declared type/u,
  );
});

test("rejects pnpm hooks, nested lockfiles, and symlinked governed files", () => {
  for (const entry of [
    { path: ".pnpmfile.cjs", type: "blob", mode: "100644" },
    { path: "packages/app/node_modules/poison/index.js", type: "blob", mode: "100644" },
    { path: "packages/app/pnpm-lock.yaml", type: "blob", mode: "100644" },
    { path: "package.json", type: "blob", mode: "120000", replace: true },
  ]) {
    const changed = fixture();
    if (entry.replace) {
      changed.tree = changed.tree.map((value) => (value.path === entry.path ? entry : value));
    } else {
      changed.tree.push(entry);
    }
    assert.throws(
      () => authorizeConsumerGate(changed),
      /forbidden|node_modules|nested lockfile|regular committed file/iu,
    );
  }
});

test("uses v2 pending, revocation, and eligibility admission even for a schemaVersion 1 pinned consumer", () => {
  const stableCompatibility = policy();
  for (const mutate of [
    (entry) => {
      entry.admission_status = "pending_classification";
    },
    (entry) => {
      entry.repository_lifecycle = "deleted";
    },
    (entry) => {
      entry.observed_cohort_id = null;
    },
  ]) {
    const currentV2 = clone(stableCompatibility);
    mutate(currentV2.repositories[0]);
    const selected = JSON.parse(
      currentDocsAdmissionPolicySource({
        "governance/docs-protocol-policy.json": JSON.stringify(stableCompatibility),
        "governance/docs-protocol-policy-v2.json": JSON.stringify(currentV2),
      }),
    );
    const changed = fixture();
    assert.equal(
      JSON.parse(changed.files["architecture/foundation/docs-consumer-integration.json"])
        .schemaVersion,
      1,
    );
    changed.policy = selected;
    assert.throws(() => authorizeConsumerGate(changed), /not an active admitted/u);
  }
});

test("runs on PR, merge queue, and actual default branch but skips feature push", () => {
  assert.equal(shouldRunDocsGate("pull_request", "feature", "trunk"), true);
  assert.equal(shouldRunDocsGate("merge_group", "gh-readonly-queue/trunk/pr-1", "trunk"), true);
  assert.equal(shouldRunDocsGate("push", "trunk", "trunk"), true);
  assert.equal(shouldRunDocsGate("push", "feature", "trunk"), false);
});

test("isolates exact Cohort qualification from the untrusted semantic gate", async () => {
  const source = await readFile(
    new URL("../.github/workflows/docs-protocol-check.yml", import.meta.url),
    "utf8",
  );
  const workflow = parseDocument(source, { strict: true, uniqueKeys: true }).toJS();
  assert.deepEqual(workflow.on, { workflow_call: {} });
  const trusted = workflow.jobs["trusted-structural"];
  const authorize = workflow.jobs["trusted-authorize"];
  const qualification = workflow.jobs["trusted-qualification"];
  const semantic = workflow.jobs["docs-protocol-check"];
  assert.equal(
    semantic.if,
    "always() && (github.event_name != 'push' || github.ref_name == github.event.repository.default_branch)",
  );
  assert.deepEqual(authorize.permissions, { contents: "read", "id-token": "write" });
  assert.deepEqual(trusted.permissions, { contents: "read" });
  assert.deepEqual(qualification.permissions, { contents: "read" });
  assert.deepEqual(semantic.permissions, { contents: "read" });
  assert.doesNotMatch(
    JSON.stringify(authorize.steps),
    /consumer revision|agent-teams-docs qualify|docs:protocol:check/u,
  );
  assert.match(
    JSON.stringify(qualification.steps),
    /agent-teams-docs qualify[\s\S]*verify-docs-qualification-receipt/u,
  );
  assert.doesNotMatch(
    JSON.stringify(semantic.steps),
    /agent-teams-docs qualify|verify-docs-qualification-receipt/u,
  );
  assert.match(JSON.stringify(semantic.steps), /pnpm docs:protocol:check/u);
  assert.deepEqual(semantic.needs, ["trusted-authorize", "trusted-qualification"]);
  const legacyPnpm = qualification.steps.find(
    (step) => step.name === "Set up pnpm for legacy trusted qualification tooling",
  );
  const managedPnpm = qualification.steps.find(
    (step) => step.name === "Set up pnpm for Cohort v2 or v3 trusted qualification tooling",
  );
  const managedDispatch =
    "needs.trusted-authorize.outputs.qualification-profile == 'cohort-v2' || needs.trusted-authorize.outputs.qualification-profile == 'cohort-v3'";
  assert.equal(
    legacyPnpm.if.replace(/\s+/gu, " "),
    "needs.trusted-authorize.outputs.qualification-profile != 'cohort-v2' && needs.trusted-authorize.outputs.qualification-profile != 'cohort-v3'",
  );
  assert.equal(managedPnpm.if.replace(/\s+/gu, " "), managedDispatch);
  assert.equal(legacyPnpm.with.version, "11.18.0");
  assert.equal(
    managedPnpm.with.version,
    "${{ needs.trusted-authorize.outputs.qualification-pnpm-version }}",
  );
  assert.equal(
    authorize.outputs["qualification-pnpm-version"],
    "${{ steps.authorization.outputs.qualification-pnpm-version }}",
  );
  assert.ok(
    qualification.steps.indexOf(managedPnpm) <
      qualification.steps.findIndex((step) => step.run?.includes("pnpm install")),
  );
  for (const command of ["run-qualification-v3", "verify-docs-cohort-v2-receipt.mjs"]) {
    const step = qualification.steps.find((entry) => entry.run?.includes(command));
    assert.ok(step, `${command} must remain on the managed qualification route`);
    assert.equal(step.if.replace(/\s+/gu, " "), managedDispatch);
  }
});

test("declares the exact Node runtime before every owned Docs installation", async () => {
  // Workflow configuration evidence; this does not execute actions/setup-node.
  const launchers = [
    [
      "docs-protocol-authoring.yml",
      {
        "trusted-authorize": "26.12.1",
        "trusted-structural": "26.12.1",
        "trusted-qualification": "26.12.1",
        "docs-protocol-check": "26.12.1",
      },
    ],
    [
      "docs-protocol-check.yml",
      {
        "trusted-authorize": "24.22.3",
        "trusted-structural": "24.22.3",
        "trusted-qualification":
          "${{ needs.trusted-authorize.outputs.qualification-node-version }}",
        "docs-protocol-check": "${{ needs.trusted-authorize.outputs.qualification-node-version }}",
      },
    ],
    ["docs-cohort-append-only.yml", { "trusted-validation": "24.21.0" }],
    ["docs-admission-evidence.yml", { "trusted-admission-evidence": "24.21.0" }],
    ["docs-fleet-audit.yml", { "current-fleet": "24.21.0" }],
  ];
  for (const [file, expectedNodeVersions] of launchers) {
    const workflow = parseDocument(
      await readFile(new URL(`../.github/workflows/${file}`, import.meta.url), "utf8"),
      { strict: true, uniqueKeys: true },
    ).toJS();
    for (const [name, expectedNodeVersion] of Object.entries(expectedNodeVersions)) {
      const steps = workflow.jobs[name].steps;
      const nodes = steps.filter((step) => step.uses?.startsWith("actions/setup-node@"));
      assert.equal(nodes.length, 1, `${file}:${name} must select exactly one Node launcher`);
      assert.equal(nodes[0].uses, "actions/setup-node@820762786026740c76f36085b0efc47a31fe5020");
      assert.equal(
        nodes[0].with["node-version"],
        expectedNodeVersion,
        `${file}:${name} must select its exact runtime`,
      );
      assert.ok(
        steps.indexOf(nodes[0]) <
          steps.findIndex((step) =>
            /(?:\bpnpm|"\$DOCS_COHORT_PNPM_(?:V1|CURRENT)_BIN") install/u.test(step.run ?? ""),
          ),
        `${file}:${name} selects Node before installation`,
      );
    }
  }
});

for (const workflowFile of ["docs-protocol-check.yml", "docs-protocol-authoring.yml"]) {
  test(`${workflowFile} executes its OIDC resolver and rejects changed identities before checkout`, async () => {
    const workflow = parseDocument(
      await readFile(new URL(`../.github/workflows/${workflowFile}`, import.meta.url), "utf8"),
      { strict: true, uniqueKeys: true },
    ).toJS();
    const program = new Script(
      `(async () => {\n${workflow.jobs["trusted-authorize"].steps[0].with.script}\n})()`,
    );
    const calledSha = "a".repeat(40),
      controllerSha = "b".repeat(40),
      callerSha = "c".repeat(40);
    const workflowRef = `agent-teams-ai/.github/.github/workflows/${workflowFile}@${calledSha}`;
    const claims = {
      iss: "https://token.actions.githubusercontent.com",
      aud: "agent-teams-docs-gate",
      repository: "agent-teams-ai/agent-runtime",
      repository_id: "1314129620",
      sha: callerSha,
      ref: "refs/heads/main",
      job_workflow_sha: calledSha,
      job_workflow_ref: workflowRef,
    };
    const run = async (changes = {}, repositoryChanges = {}, revision = controllerSha) => {
      const outputs = new Map(),
        reads = [];
      const sandbox = createContext({
        Buffer,
        context: {
          repo: { owner: "agent-teams-ai", repo: "agent-runtime" },
          sha: callerSha,
          ref: "refs/heads/main",
        },
        process: { env: { CALLER_REPOSITORY_ID: "1314129620" } },
        core: {
          getIDToken: async (audience) => {
            assert.equal(audience, "agent-teams-docs-gate");
            return `header.${Buffer.from(JSON.stringify({ ...claims, ...changes })).toString("base64url")}.signature`;
          },
          setOutput: (key, value) => outputs.set(key, value),
        },
        github: {
          rest: {
            repos: {
              get: async (args) => {
                assert.deepEqual(structuredClone(args), {
                  owner: "agent-teams-ai",
                  repo: ".github",
                });
                reads.push("repository");
                return {
                  data: {
                    id: 1316243981,
                    full_name: "agent-teams-ai/.github",
                    default_branch: "main",
                    archived: false,
                    disabled: false,
                    ...repositoryChanges,
                  },
                };
              },
              getBranch: async (args) => {
                assert.deepEqual(structuredClone(args), {
                  owner: "agent-teams-ai",
                  repo: ".github",
                  branch: "main",
                });
                reads.push("branch");
                return { data: { commit: { sha: revision } } };
              },
            },
          },
        },
      });
      await program.runInContext(sandbox, { timeout: 1000 });
      return { outputs, reads };
    };
    const accepted = await run();
    assert.deepEqual(Object.fromEntries(accepted.outputs), {
      "workflow-sha": calledSha,
      "workflow-ref": workflowRef,
      "workflow-repository": "agent-teams-ai/.github",
      "workflow-file-path": `.github/workflows/${workflowFile}`,
      "controller-sha": controllerSha,
    });
    assert.deepEqual(accepted.reads, ["repository", "branch"]);
    for (const changes of [
      { iss: "https://foreign.invalid" },
      { aud: "other" },
      { repository: "foreign/consumer" },
      { repository_id: "7" },
      { sha: controllerSha },
      { ref: "refs/heads/other" },
      { job_workflow_sha: "0".repeat(40) },
      { job_workflow_sha: "main" },
      { job_workflow_ref: workflowRef.replace(".github/.github/", ".github/other/") },
      { job_workflow_ref: workflowRef.replace(calledSha, controllerSha) },
    ]) {
      await assert.rejects(() => run(changes), /exact pinned controller workflow/u);
    }
    for (const changes of [
      { id: 7 },
      { full_name: "foreign/.github" },
      { archived: true },
      { disabled: true },
    ]) {
      await assert.rejects(() => run({}, changes), /controller repository identity/u);
    }
    await assert.rejects(() => run({}, {}, "0".repeat(40)), /immutable commit SHA/u);
  });
}

test("ordinary caller rendering works outside the Central checkout and rejects mutable refs", async () => {
  const directory = await mkdtemp(join(tmpdir(), "docs-ordinary-host-"));
  const execute = promisify(execFile);
  const script = new URL("./verify-docs-consumer-gate.mjs", import.meta.url);
  try {
    const { stdout, stderr } = await execute(
      process.execPath,
      [script.pathname, "render-portable-caller", SHA],
      { cwd: directory },
    );
    assert.equal(stdout, CALLER.replace("docs-protocol-check.yml", "docs-protocol-authoring.yml"));
    assert.equal(stderr, "");
    await assert.rejects(
      execute(process.execPath, [script.pathname, "render-portable-caller", "main"], {
        cwd: directory,
      }),
      (error) => error.code === 1 && /DOCS_GATE_POLICY_REJECTED/u.test(error.stderr),
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("ordinary reusable workflow retains capability isolation and the actual native gate", async () => {
  const workflow = parseDocument(
    await readFile(
      new URL("../.github/workflows/docs-protocol-authoring.yml", import.meta.url),
      "utf8",
    ),
    { strict: true, uniqueKeys: true },
  ).toJS();
  assert.deepEqual(workflow.on, { workflow_call: {} });
  assert.deepEqual(workflow.permissions, { contents: "read" });
  assert.deepEqual(Object.keys(workflow.jobs).sort(), [
    "docs-protocol-check",
    "trusted-authorize",
    "trusted-qualification",
    "trusted-structural",
  ]);
  for (const [name, job] of Object.entries(workflow.jobs)) {
    assert.deepEqual(
      job.permissions,
      name === "trusted-authorize"
        ? { contents: "read", "id-token": "write" }
        : { contents: "read" },
    );
    assert.equal(job["runs-on"], "ubuntu-24.04");
    assert.equal(job["timeout-minutes"], 15);
    assert.ok(!JSON.stringify(job.env ?? {}).includes("runner.temp"));
    for (const step of job.steps) {
      assert.equal(step["continue-on-error"], undefined);
      if (step.uses?.startsWith("actions/checkout@"))
        assert.equal(step.with["persist-credentials"], false);
    }
  }
  const qualification = workflow.jobs["trusted-qualification"];
  assert.deepEqual(qualification.needs, ["trusted-authorize", "trusted-structural"]);
  const byName = new Map(qualification.steps.map((step) => [step.name, step]));
  const initializer = byName.get("Initialize isolated qualification paths");
  assert.match(initializer.run, /RUNNER_TEMP/u);
  assert.match(initializer.run, /GITHUB_ENV/u);
  assert.ok(
    qualification.steps.indexOf(initializer) <
      qualification.steps.findIndex((step) => step.run?.includes("prepare-portable-install")),
  );
  const released = byName.get("Run released portable Docs validation without credentials");
  assert.equal(
    released.run,
    'node "$TRUSTED_GOVERNANCE_ROOT/scripts/verify-docs-consumer-gate.mjs" run-portable-check',
  );
  assert.equal(released.env.GITHUB_TOKEN, undefined);
  assert.equal(released.if, undefined);
  assert.equal(byName.get("Verify portable native lock and producer qualification").if, undefined);
  const semantic = workflow.jobs["docs-protocol-check"];
  assert.deepEqual(semantic.needs, ["trusted-authorize", "trusted-qualification"]);
  assert.equal(semantic.steps.at(-1).run, "pnpm docs:protocol:check");
  assert.equal(semantic.steps.at(-1).if, undefined);
});

test("later controller main changes only mutable lifecycle data, never pinned validator code", async () => {
  assert.deepEqual(CURRENT_CONTROLLER_DATA_PATHS, [
    "governance/docs-protocol-exceptions.json",
    "governance/docs-protocol-policy.json",
    "governance/docs-protocol-policy-v2.json",
    "governance/docs-qualified-cohorts.json",
  ]);
  assert.ok(CURRENT_CONTROLLER_DATA_PATHS.every((path) => path.endsWith(".json")));
  assert.ok(
    !CURRENT_CONTROLLER_DATA_PATHS.some(
      (path) =>
        path.startsWith("scripts/") || path === "package.json" || path.endsWith("pnpm-lock.yaml"),
    ),
  );

  const source = await readFile(
    new URL("../.github/workflows/docs-protocol-check.yml", import.meta.url),
    "utf8",
  );
  const workflow = parseDocument(source, { strict: true, uniqueKeys: true }).toJS();
  const checkout = workflow.jobs["trusted-authorize"].steps.find(
    ({ name }) => name === "Check out exact Cohort-bound validator implementation",
  );
  assert.equal(checkout.with.repository, "${{ steps.authority.outputs.workflow-repository }}");
  assert.equal(checkout.with.ref, "${{ steps.authority.outputs.workflow-sha }}");
  assert.notEqual(checkout.with.ref, "${{ steps.authority.outputs.controller-sha }}");

  const before = fixture();
  before.controllerDataSources = {
    "governance/docs-protocol-exceptions.json": "{}",
    "governance/docs-protocol-policy.json": JSON.stringify(before.policy),
    "governance/docs-protocol-policy-v2.json": JSON.stringify(before.policy),
    "governance/docs-qualified-cohorts.json": JSON.stringify(before.registry),
  };
  const after = clone(before);
  after.controllerDataSources["governance/docs-qualified-cohorts.json"] += "\n";
  const first = authorizeConsumerGate(before);
  const second = authorizeConsumerGate(after);
  assert.equal(first.workflowIdentity.sha, second.workflowIdentity.sha);
  assert.notEqual(
    first.controllerDataDigests["governance/docs-qualified-cohorts.json"],
    second.controllerDataDigests["governance/docs-qualified-cohorts.json"],
  );
});

test("uses stable policy rejection and transient infrastructure failure codes", () => {
  assert.equal(gateErrorCode(new GatePolicyError("forged caller")), "DOCS_GATE_POLICY_REJECTED");
  assert.equal(gateErrorCode(new Error("network unavailable")), "DOCS_GATE_INFRASTRUCTURE_FAILURE");
});

function generation3RolloutPair(policyVersion = "3.0.0") {
  const target = cohortV3Fixture(policyVersion),
    source = cohortV2Fixture();
  source.registry = structuredClone(target.registry);
  const origin = source.registry.cohorts[0];
  const profilePath = "architecture/foundation/docs-consumer-integration.json";
  const value = JSON.parse(source.files[profilePath]);
  const qualification = source.registry.events.find(
    (event) => event.cohort_id === origin.cohort_id && event.state === "QUALIFIED",
  );
  Object.assign(value.cohort, {
    cohortId: origin.cohort_id,
    recordDigest: origin.record_digest,
    qualificationEventDigest: qualification.event_digest,
  });
  source.files[profilePath] = `${JSON.stringify(value)}\n`;
  source.files["architecture/foundation/docs-protocol-managed-state.json"] = `${JSON.stringify(
    canonicalManagedProjection(value, value.cohort, value.repository),
  )}\n`;
  const row = {
    ...target.policy.repositories[0],
    cohort_binding_status: "rollout_pending",
    desired_cohort_id: target.registry.cohorts.at(-1).cohort_id,
    desired_cohort_generation: 3,
    observed_cohort_id: origin.cohort_id,
    observed_cohort_generation: 2,
  };
  source.policy.repositories[0] = structuredClone(row);
  target.policy.repositories[0] = structuredClone(row);
  return { source, target, row, origin };
}

for (const [policyVersion, expectedNode, expectedPnpm] of [
  ["3.0.0", "26.11.1", "11.20.0"],
  ["3.1.0", "26.12.1", "11.20.0"],
  ["3.2.0", "26.12.1", "11.24.0"],
]) {
  test(`pending policy ${policyVersion} rollout and rollback retain the actual selected runtime`, () => {
    const { source, target, row, origin } = generation3RolloutPair(policyVersion);
    const check = (input, generation) => {
      const result = authorizeConsumerGate(input);
      assert.equal(result.qualificationProfile, `cohort-v${generation}`);
      assert.equal(
        docsQualificationNodeVersion(
          result.qualificationProfile,
          result.qualificationAuthority.policyIdentity,
        ),
        generation === 3 ? expectedNode : "24.21.0",
      );
      assert.equal(result.qualificationAuthority.registryRecord.cohort_generation, generation);
      assert.equal(
        result.qualificationPackageManager,
        `pnpm@${generation === 3 ? expectedPnpm : "11.20.0"}`,
      );
      assert.equal(
        docsQualificationPnpmVersion(
          result.qualificationProfile,
          result.qualificationAuthority.policyIdentity,
        ),
        generation === 3 ? expectedPnpm : "11.20.0",
      );
      assert.equal(
        result.qualificationAuthority.schemas.consumer_integration,
        generation === 3 ? 4 : 3,
      );
      return result;
    };
    const targetCoordinates = structuredClone(row.v3_qualification_coordinates);
    const sourceCoordinates = cohortV2Fixture().policy.repositories[0].v3_qualification_coordinates;
    // Initial bound2, then both real source2 and target3 during a single rollout row.
    source.policy.repositories[0] = {
      ...row,
      cohort_binding_status: "bound",
      desired_cohort_id: origin.cohort_id,
      desired_cohort_generation: 2,
      v3_qualification_coordinates: sourceCoordinates,
    };
    check(source, 2);
    source.policy.repositories[0] = structuredClone(row);
    check(source, 2);
    check(target, 3);
    assert.deepEqual(source.policy.repositories[0].v3_qualification_coordinates, targetCoordinates);
    // A claimed observed3 cannot authorize the still-committed source2 bytes.
    source.policy.repositories[0].observed_cohort_generation = 3;
    assert.throws(() => check(source, 2), /explicitly match|generation/u);
    source.policy.repositories[0] = structuredClone(row);
    const bound3 = {
      ...row,
      cohort_binding_status: "bound",
      observed_cohort_id: row.desired_cohort_id,
      observed_cohort_generation: 3,
    };
    target.policy.repositories[0] = bound3;
    check(target, 3);
    // Rollback target coordinates are2 while a still-committed source3 retains a v3 receipt/runtime.
    const rollback = {
      ...row,
      desired_cohort_id: origin.cohort_id,
      desired_cohort_generation: 2,
      observed_cohort_id: row.desired_cohort_id,
      observed_cohort_generation: 3,
      v3_qualification_coordinates: sourceCoordinates,
    };
    source.policy.repositories[0] = structuredClone(rollback);
    target.policy.repositories[0] = structuredClone(rollback);
    check(target, 3);
    check(source, 2);
    target.policy.repositories[0].v3_qualification_coordinates = targetCoordinates;
    assert.throws(() => check(target, 3), /exact Cohort v2 qualification coordinates/u);
    source.policy.repositories[0] = {
      ...rollback,
      cohort_binding_status: "bound",
      observed_cohort_id: origin.cohort_id,
      observed_cohort_generation: 2,
    };
    check(source, 2);
  });
}

async function strictCallerFixture() {
  const input = cohortV3Fixture("3.2.0");
  const retained = registry();
  const initial = retained.cohorts[0];
  initial.cohort_id = "docs-2026-08-16-v1-origin";
  initial.record_digest = cohortRecordDigest(initial);
  for (const event of retained.events) event.cohort_id = initial.cohort_id;
  const generation2 = input.registry.cohorts[0];
  generation2.upgrade_from = [initial.cohort_id];
  generation2.rollback_to = [initial.cohort_id];
  input.registry.cohorts.unshift(initial);
  for (const record of input.registry.cohorts) {
    for (const entry of record.packages) {
      entry.provenance.workflow_run_id = 11;
      entry.provenance.workflow_run_attempt = 1;
      entry.provenance.workflow_run_url =
        "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/11";
    }
    if (record.cohort_generation === 2) delete record.schemas.consumer_plan;
    record.record_digest = cohortRecordDigest(record);
  }
  input.registry.events.unshift(...retained.events);
  // This constructs a fresh synthetic fixture; production never rewrites events.
  for (const [index, event] of input.registry.events.entries()) {
    event.sequence = index + 1;
    event.previous_event_digest = input.registry.events[index - 1]?.event_digest ?? null;
    event.event_digest = cohortEventDigest(event);
  }
  const profilePath = "architecture/foundation/docs-consumer-integration.json";
  const integration = JSON.parse(input.files[profilePath]);
  integration.cohort.recordDigest = input.registry.cohorts.at(-1).record_digest;
  integration.cohort.qualificationEventDigest = input.registry.events.at(-1).event_digest;
  input.files[profilePath] = JSON.stringify(integration) + "\n";
  input.files["architecture/foundation/docs-protocol-managed-state.json"] =
    JSON.stringify(
      canonicalManagedProjection(integration, integration.cohort, integration.repository),
    ) + "\n";
  const [policySource, policySchema, registrySchema] = await Promise.all(
    [
      "docs-protocol-policy-v2.json",
      "docs-protocol-policy-v2.schema.json",
      "docs-qualified-cohorts.schema.json",
    ].map(async (path) => {
      const source = await readFile(new URL("../governance/" + path, import.meta.url), "utf8");
      return JSON.parse(source);
    }),
  );
  const matches = policySource.repositories.filter((row) => row.repository_id === REPOSITORY_ID);
  assert.equal(matches.length, 1);
  const record = input.registry.cohorts.at(-1);
  const qualification = input.registry.events.at(-1);
  const packages = new Map(record.packages.map((entry) => [entry.name, entry]));
  const row = {
    ...matches[0],
    ...input.policy.repositories[0],
    cohort_binding_status: "bound",
    exact_package_version: packages.get("@agent-teams/docs-protocol").version,
    exact_foundation_version: packages.get("@agent-teams/engineering-foundation").version,
    exact_cohort_v2_packages: Object.fromEntries(
      [
        ["repository_mutation", "@agent-teams/repository-mutation"],
        ["document_authoring", "@agent-teams/document-authoring"],
        ["docs_protocol", "@agent-teams/docs-protocol"],
        ["docs_protocol_agent_teams", "@agent-teams/docs-protocol-agent-teams"],
        ["engineering_foundation", "@agent-teams/engineering-foundation"],
      ].map(([key, name]) => [key, packages.get(name).version]),
    ),
    observed_cohort_record_digest: record.record_digest,
    observed_cohort_event_digest: qualification.event_digest,
    reusable_workflow_revision: record.reusable_workflow.revision,
    classification_evidence: null,
  };
  input.policy = { ...policySource, repositories: [row] };
  input.policySchema = policySchema;
  input.registrySchema = registrySchema;
  return input;
}

async function strictRollbackPair() {
  const source = await strictCallerFixture();
  const target = cohortV2Fixture();
  const origin = source.registry.cohorts.at(-2);
  const qualification = source.registry.events.find(
    (event) => event.cohort_id === origin.cohort_id && event.state === "QUALIFIED",
  );
  target.registry = structuredClone(source.registry);
  target.registrySchema = source.registrySchema;
  target.policySchema = source.policySchema;
  const profilePath = "architecture/foundation/docs-consumer-integration.json";
  const profile = JSON.parse(target.files[profilePath]);
  Object.assign(profile.cohort, {
    cohortId: origin.cohort_id,
    recordDigest: origin.record_digest,
    qualificationEventDigest: qualification.event_digest,
    upgradeFrom: origin.upgrade_from,
    rollbackTo: origin.rollback_to,
  });
  target.files[profilePath] = `${JSON.stringify(profile)}\n`;
  target.files["architecture/foundation/docs-protocol-managed-state.json"] =
    `${JSON.stringify(canonicalManagedProjection(profile, profile.cohort, profile.repository))}\n`;
  const row = {
    ...source.policy.repositories[0],
    cohort_binding_status: "rollout_pending",
    desired_cohort_id: origin.cohort_id,
    desired_cohort_generation: 2,
    v3_qualification_coordinates: target.policy.repositories[0].v3_qualification_coordinates,
  };
  row.classification_evidence = {
    decision: "adopted",
    observed_revision: "6".repeat(40),
    evidence_paths: [row.profile_path, row.caller_workflow_path, row.qualification_evidence_path],
    rationale: "Synthetic dated generation3 adoption retained during its declared rollback.",
    v2_qualification_coordinates: { ...GENERATION3_COORDINATES },
  };
  source.policy.repositories[0] = structuredClone(row);
  target.policy = { ...structuredClone(source.policy), repositories: [structuredClone(row)] };
  return { source, target, origin, qualification };
}

test("retains generation3 adoption history through reverse pending and completed rollback", async (t) => {
  const { source, target, origin, qualification } = await strictRollbackPair();
  assert.equal(authorizeConsumerGate(source).qualificationProfile, "cohort-v3");
  assert.equal(authorizeConsumerGate(target).qualificationProfile, "cohort-v2");
  const completed = structuredClone(target);
  Object.assign(completed.policy.repositories[0], {
    cohort_binding_status: "bound",
    observed_cohort_id: origin.cohort_id,
    observed_cohort_generation: 2,
    observed_cohort_record_digest: origin.record_digest,
    observed_cohort_event_digest: qualification.event_digest,
  });
  assert.equal(authorizeConsumerGate(completed).qualificationProfile, "cohort-v2");
  assert.deepEqual(
    completed.policy.repositories[0].classification_evidence,
    source.policy.repositories[0].classification_evidence,
  );
  for (const [name, path, replacement, pattern] of [
    ["profile", "schemaVersion", 3, /profile generation does not explicitly match/u],
    [
      "runtime",
      "cohort.runtime.qualificationRuntime.nodeVersion",
      "24.21.0",
      /profile differs from the exact central immutable Cohort projection/u,
    ],
    [
      "record",
      "cohort.recordDigest",
      `sha256:${"f".repeat(64)}`,
      /profile differs from the exact central immutable Cohort projection/u,
    ],
  ]) {
    await t.test(`historical classification cannot replace the selected ${name}`, () => {
      const changed = structuredClone(source);
      const profilePath = "architecture/foundation/docs-consumer-integration.json";
      const profile = JSON.parse(changed.files[profilePath]);
      setPath(profile, path, replacement);
      changed.files[profilePath] = `${JSON.stringify(profile)}\n`;
      changed.files["architecture/foundation/docs-protocol-managed-state.json"] =
        `${JSON.stringify(canonicalManagedProjection(profile, profile.cohort, profile.repository))}\n`;
      assert.throws(() => authorizeConsumerGate(changed), pattern);
    });
  }
});

test("authorizes truthful generation3 adopted classification with the owned schema", async () => {
  const input = await strictCallerFixture();
  const row = input.policy.repositories[0];
  row.classification_evidence = {
    decision: "adopted",
    observed_revision: input.callerSha,
    evidence_paths: [row.profile_path, row.caller_workflow_path, row.qualification_evidence_path],
    rationale: "Synthetic first adoption using the actual generation3 contract.",
    v2_qualification_coordinates: { ...GENERATION3_COORDINATES },
  };
  const authorization = authorizeConsumerGate(input);
  assert.equal(authorization.qualificationProfile, "cohort-v3");
  assert.equal(authorization.qualificationAuthority.qualificationReceipt.schemaVersion, 1);
});

test("retains historical legacy adopted coordinates while authorizing a generation3 profile", async () => {
  const input = await strictCallerFixture();
  const policySource = JSON.parse(
    await readFile(new URL("../governance/docs-protocol-policy-v2.json", import.meta.url), "utf8"),
  );
  const historical = policySource.repositories.find(
    ({ repository }) => repository === "agent-teams-ai/agent-teams-token",
  ).classification_evidence;
  input.policy.repositories[0].classification_evidence = clone(historical);
  assert.notEqual(historical.observed_revision, input.callerSha);
  assert.equal(historical.v2_qualification_coordinates.receipt_schema_version, 2);
  const authorization = authorizeConsumerGate(input);
  assert.equal(authorization.qualificationProfile, "cohort-v3");
  assert.equal(authorization.qualificationAuthority.qualificationReceipt.schemaVersion, 1);
});

function withUnrelatedFutureRollout(input) {
  input.policy.repositories.push({
    repository_id: 900000000001,
    repository: "agent-teams-ai/future-unrelated",
    admission_status: "future-pending-state",
    desired_cohort_generation: 999,
    future_contract: { version: 999 },
  });
  input.registry.cohorts.push({
    cohort_id: "docs-future-unrelated",
    cohort_generation: 999,
    future_contract: { version: 999 },
  });
  for (const state of ["FUTURE_FIRST", "FUTURE_SECOND"]) {
    const event = {
      sequence: input.registry.events.length + 1,
      cohort_id: "docs-future-unrelated",
      state,
      effective_at: input.asOf,
      support_until: null,
      evidence_references: ["test:unrelated-future"],
      canary_evidence: [],
      previous_event_digest: input.registry.events.at(-1).event_digest,
      future_event_field: { version: 999 },
    };
    event.event_digest = cohortEventDigest(event);
    input.registry.events.push(event);
  }
  return input;
}

test("caller authorization is unchanged by an unrelated future rollout", async () => {
  const input = await strictCallerFixture();
  const expected = authorizeConsumerGate(input);
  const changed = withUnrelatedFutureRollout(structuredClone(input));
  const originalRegistry = structuredClone(changed.registry);
  assert.deepEqual(authorizeConsumerGate(changed), expected);
  assert.deepEqual(changed.registry, originalRegistry);
});

for (const [label, mutate, pattern] of [
  [
    "missing unrelated event",
    (input) => {
      input.registry.events.splice(-2, 1);
    },
    /sequence must be contiguous/u,
  ],
  [
    "reordered unrelated events",
    (input) => {
      const last = input.registry.events.length - 1;
      [input.registry.events[last - 1], input.registry.events[last]] = [
        input.registry.events[last],
        input.registry.events[last - 1],
      ];
    },
    /sequence must be contiguous/u,
  ],
  [
    "tampered unrelated payload",
    (input) => {
      input.registry.events.at(-1).future_event_field.version = 1000;
    },
    /digest is invalid/u,
  ],
  [
    "forged unrelated predecessor",
    (input) => {
      const event = input.registry.events.at(-1);
      event.previous_event_digest = "sha256:" + "a".repeat(64);
      event.event_digest = cohortEventDigest(event);
    },
    /chain predecessor is invalid/u,
  ],
  [
    "future unrelated timestamp",
    (input) => {
      const event = input.registry.events.at(-1);
      event.effective_at = "2099-01-01T00:00:00Z";
      event.event_digest = cohortEventDigest(event);
    },
    /cannot be effective in the future/u,
  ],
  [
    "backward unrelated timestamp",
    (input) => {
      const event = input.registry.events.at(-1);
      event.effective_at = "2026-08-17T00:00:00Z";
      event.event_digest = cohortEventDigest(event);
    },
    /effective_at cannot move backwards/u,
  ],
  [
    "unknown unrelated event identity",
    (input) => {
      const event = input.registry.events.at(-1);
      event.cohort_id = "docs-undeclared-unrelated";
      event.event_digest = cohortEventDigest(event);
    },
    /references an unknown cohort/u,
  ],
]) {
  test("caller retains global chain rejection: " + label, async () => {
    const input = withUnrelatedFutureRollout(await strictCallerFixture());
    mutate(input);
    assert.throws(
      () => authorizeConsumerGate(input),
      (error) => {
        assert.equal(gateErrorCode(error), "DOCS_GATE_POLICY_REJECTED");
        return pattern.test(error.message);
      },
    );
  });
}

for (const [label, mutate, pattern] of [
  [
    "caller schema",
    (input) => {
      input.policy.repositories[0].future_contract = true;
    },
    /Central Docs caller policy/u,
  ],
  [
    "selected record schema",
    (input) => {
      input.registry.cohorts.at(-2).future_contract = true;
    },
    /Caller Cohort contracts/u,
  ],
  [
    "selected workflow blob",
    (input) => {
      input.calledWorkflowBlobSha = "9".repeat(40);
    },
    /Executing workflow blob differs/u,
  ],
  [
    "selected physical lock",
    (input) => {
      input.files["pnpm-lock.yaml"] = input.files["pnpm-lock.yaml"].replace(
        INTEGRITY,
        "sha512-" + "B".repeat(86) + "==",
      );
    },
    /v2 physical resolution is not exact/u,
  ],
]) {
  test("unrelated future rollout cannot hide invalid " + label, async () => {
    const input = withUnrelatedFutureRollout(await strictCallerFixture());
    mutate(input);
    assert.throws(() => authorizeConsumerGate(input), pattern);
  });
}

test("unrelated future rollout cannot hide selected suspension", async () => {
  const input = withUnrelatedFutureRollout(await strictCallerFixture());
  const event = {
    sequence: input.registry.events.length + 1,
    cohort_id: input.policy.repositories[0].desired_cohort_id,
    state: "SUSPENDED",
    effective_at: input.asOf,
    support_until: null,
    evidence_references: ["test:selected-suspension"],
    canary_evidence: [],
    previous_event_digest: input.registry.events.at(-1).event_digest,
  };
  event.event_digest = cohortEventDigest(event);
  input.registry.events.push(event);
  assert.throws(() => authorizeConsumerGate(input), /neither selectable nor supported/u);
});

test("full publisher still rejects unrelated future policy and registry contracts", async () => {
  const input = withUnrelatedFutureRollout(await strictCallerFixture());
  assert.throws(
    () => validateDocsProtocolPolicy(input.policy, input.policySchema),
    /does not satisfy its JSON Schema/u,
  );
  assert.throws(
    () => validateDocsQualifiedCohorts(input.registry, input.registrySchema, { asOf: input.asOf }),
    /does not satisfy its JSON Schema/u,
  );
});

test("unknown selected caller Cohort is a policy refusal, not transient infrastructure", async () => {
  const input = await strictCallerFixture();
  const path = "architecture/foundation/docs-protocol-managed-state.json";
  const managed = JSON.parse(input.files[path]);
  managed.cohortId = "docs-missing-selected";
  input.files[path] = JSON.stringify(managed) + "\n";
  assert.throws(
    () => authorizeConsumerGate(input),
    (error) => {
      assert.equal(gateErrorCode(error), "DOCS_GATE_POLICY_REJECTED");
      return /unknown central Cohort/u.test(error.message);
    },
  );
});
