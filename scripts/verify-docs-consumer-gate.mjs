#!/usr/bin/env node

import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { lstat, mkdir, opendir, readFile, realpath, writeFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

import {
  DocsDataPolicyError,
  parseJsonStrict as parseDocsJson,
  parsePnpmLockStrict as parseDocsPnpmLock,
  parseYamlStrict as parseDocsYaml,
} from "./docs-data-parsers.ts";

import {
  canonicalDocsManagedAssetDigests,
  cohortRecordDigest,
  docsRuntimeClosureAuthority,
  docsRuntimeClosureEvidence,
  docsRuntimeClosureV2Authority,
  docsRuntimeClosureV2Evidence,
  docsCohortTransitionKind,
  isDocsCohortSelectableForRepository,
  isDocsCohortSupportedForExistingBinding,
  QUALIFIED_DOCS_PROFILE_PATH,
  QUALIFIED_DOCS_SKILL_PATH,
  validateDocsProtocolExceptions,
  validateDocsCallerQualifiedCohorts,
} from "./docs-cohort-policy.mjs";
import {
  DocsCallerPolicyError,
  selectDocsCallerCohorts,
  selectDocsCallerPolicy,
} from "./docs-caller-applicability.ts";
import { installedPackageTreeDigest } from "./verify-docs-cohort-v2-receipt.mjs";
import {
  docsQualificationNodeVersion,
  docsQualificationPnpmVersion,
} from "./docs-managed-runtime-policy.ts";
import {
  authorizePortableDocs,
  assertPortableCheckResult,
  assertPortableInstallLock,
  portableRegistryIdentity,
  verifyPortableArtifact,
  PORTABLE_DOCS_CALLER,
  PORTABLE_DOCS_NODE,
  PORTABLE_DOCS_PNPM,
  PORTABLE_DOCS_WORKFLOW,
  portableDocsCaller,
} from "./docs-portable-consumer.ts";
import { createCohortEvidenceAdapters, verifyPackage } from "./verify-docs-cohort-evidence.mjs";

const CONTROLLER_REPOSITORY = "agent-teams-ai/.github";
const REUSABLE_WORKFLOW_PATH = ".github/workflows/docs-protocol-check.yml";
const INTEGRATION_PROFILE_PATH = "architecture/foundation/docs-consumer-integration.json";
const MANAGED_PROJECTION_PATH = "architecture/foundation/docs-protocol-managed-state.json";
const QUALIFICATION_CONTRACT_PATH = "architecture/foundation/docs-protocol-qualification.json";
const CALLER_WORKFLOW_PATH = ".github/workflows/docs-protocol.yml";
const PNPM_WORKSPACE_PATH = "pnpm-workspace.yaml";
const DIGEST = /^sha256:(?!0{64}$)[0-9a-f]{64}$/u;
const MANAGED_PACKAGES = Object.freeze([
  "@agent-teams/engineering-foundation",
  "@agent-teams/docs-protocol",
]);
const MANAGED_PACKAGES_V2 = Object.freeze([
  "@agent-teams/docs-protocol",
  "@agent-teams/docs-protocol-agent-teams",
  "@agent-teams/engineering-foundation",
]);
const COORDINATE_PACKAGES_V2 = Object.freeze([
  "@agent-teams/repository-mutation",
  "@agent-teams/document-authoring",
  ...MANAGED_PACKAGES_V2,
]);
const COORDINATE_PACKAGE_KEYS = Object.freeze([
  ["repositoryMutation", "@agent-teams/repository-mutation"],
  ["documentAuthoring", "@agent-teams/document-authoring"],
  ["docsProtocol", "@agent-teams/docs-protocol"],
  ["docsProtocolAgentTeams", "@agent-teams/docs-protocol-agent-teams"],
  ["engineeringFoundation", "@agent-teams/engineering-foundation"],
]);
const GENERATION3_QUALIFICATION_RECEIPT = Object.freeze({
  namespace: "docs-protocol-cohort-v3-qualification-receipt/v1",
  schemaVersion: 1,
  profileSchemaVersion: 4,
  cohortSchemaVersion: 3,
  managedStateSchemaVersion: 3,
  checkCount: 11,
});
export const CURRENT_CONTROLLER_DATA_PATHS = Object.freeze([
  "governance/docs-protocol-exceptions.json",
  "governance/docs-protocol-policy.json",
  "governance/docs-protocol-policy-v2.json",
  "governance/docs-qualified-cohorts.json",
]);
export function currentDocsAdmissionPolicySource(controllerDataSources) {
  const source = controllerDataSources?.["governance/docs-protocol-policy-v2.json"];
  assert(typeof source === "string", "Current v2 Docs admission authority is missing.");
  return source;
}
const JSON_LIMITS = Object.freeze({
  [INTEGRATION_PROFILE_PATH]: 128 * 1024,
  [MANAGED_PROJECTION_PATH]: 64 * 1024,
  [QUALIFICATION_CONTRACT_PATH]: 512 * 1024,
  "package.json": 512 * 1024,
});
const LOCKFILE_LIMIT = 8 * 1024 * 1024;
const WORKSPACE_LIMIT = 512 * 1024;
const CALLER_LIMIT = 32 * 1024;
const SHA = /^(?!0{40}$)[0-9a-f]{40}$/u;
const SRI = /^sha512-[A-Za-z0-9+/]{86}==$/u;
const EXACT_VERSION = /^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?$/u;
const SUPPORTED_CONSUMER_PNPM = /^pnpm@11\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})$/u;
const ALWAYS_FORBIDDEN_LOCK_KEYS = new Set([
  "packageExtensions",
  "patchedDependencies",
  "patchedDependenciesMeta",
]);
const ROOT_LOCK_POLICY_KEYS = new Set(["overrides", "packageExtensionsChecksum"]);
const PACKAGE_NAME = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/u;
const PACKAGE_EXTENSION_CHECKSUM = /^sha256-[A-Za-z0-9+/]{43}=$/u;
const execFileAsync = promisify(execFile);
const QUALIFICATION_RUNTIME_KEYS = ["architecture", "nodeVersion", "platform", "pnpmVersion"];

export class GatePolicyError extends Error {
  constructor(message) {
    super(message);
    this.name = "GatePolicyError";
  }
}

export class GateInfrastructureError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "GateInfrastructureError";
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new GatePolicyError(message);
  }
}

export function gateErrorCode(error) {
  return error instanceof GatePolicyError ||
    error instanceof DocsCallerPolicyError ||
    error instanceof DocsDataPolicyError ||
    error?.code === "ERR_ASSERTION"
    ? "DOCS_GATE_POLICY_REJECTED"
    : "DOCS_GATE_INFRASTRUCTURE_FAILURE";
}

export function shouldRunDocsGate(eventName, refName, defaultBranch) {
  return eventName !== "push" || refName === defaultBranch;
}

function qualificationRuntimeTuple(value, label) {
  assert(
    exactKeys(value, QUALIFICATION_RUNTIME_KEYS) &&
      typeof value.nodeVersion === "string" &&
      value.nodeVersion.length > 0 &&
      typeof value.pnpmVersion === "string" &&
      value.pnpmVersion.length > 0 &&
      typeof value.platform === "string" &&
      value.platform.length > 0 &&
      typeof value.architecture === "string" &&
      value.architecture.length > 0,
    `${label} is not the closed Node/pnpm/linux-x64 tuple.`,
  );
  return Object.freeze({ ...value });
}

const productPolicyHost = Object.freeze({
  async readQualificationRuntime() {
    const executable = process.env.DOCS_COHORT_PNPM_EXECUTABLE ?? "pnpm";
    assert(
      typeof executable === "string" && executable.length > 0 && executable.length <= 4096,
      "Qualification pnpm executable policy is invalid.",
    );
    let stdout;
    try {
      ({ stdout } = await execFileAsync(executable, ["--version"], {
        encoding: "utf8",
        timeout: 10_000,
        maxBuffer: 64 * 1024,
        windowsHide: true,
      }));
    } catch (error) {
      throw new GateInfrastructureError(
        "Unable to observe the trusted qualification pnpm runtime.",
        { cause: error },
      );
    }
    return qualificationRuntimeTuple(
      {
        nodeVersion: process.versions.node,
        pnpmVersion: stdout.trim(),
        platform: process.platform,
        architecture: process.arch,
      },
      "Observed host qualification runtime",
    );
  },
});

function sha256(source) {
  return `sha256:${createHash("sha256").update(source).digest("hex")}`;
}

function gitBlobSha(source) {
  const bytes = Buffer.from(source);
  return createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
}

function canonicalJson(value) {
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return JSON.stringify(value);
  }
  if (typeof value === "number") {
    assert(Number.isSafeInteger(value), "Canonical JSON accepts only safe integers.");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(",")}]`;
  }
  assert(typeof value === "object" && value !== undefined, "Value is not canonical JSON.");
  return `{${Object.entries(value)
    .toSorted(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([key, entry]) => `${JSON.stringify(key)}:${canonicalJson(entry)}`)
    .join(",")}}`;
}

export function parseJsonStrict(source, label, limit) {
  try {
    return parseDocsJson(source, label, limit);
  } catch (error) {
    if (error instanceof DocsDataPolicyError) {
      throw new GatePolicyError(error.message);
    }
    throw error;
  }
}

function parsePnpmLockStrict(source, label, limit, packageManager) {
  try {
    return parseDocsPnpmLock(source, label, limit, packageManager);
  } catch (error) {
    if (error instanceof DocsDataPolicyError) {
      throw new GatePolicyError(error.message);
    }
    throw error;
  }
}

export function parseYamlStrict(source, label, limit) {
  try {
    return parseDocsYaml(source, label, limit);
  } catch (error) {
    if (error instanceof DocsDataPolicyError) {
      throw new GatePolicyError(error.message);
    }
    throw error;
  }
}

function exactObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function exactKeys(value, keys) {
  return (
    exactObject(value) &&
    canonicalJson(
      Object.keys(value).toSorted((left, right) =>
        String(left) < String(right) ? -1 : String(left) > String(right) ? 1 : 0,
      ),
    ) ===
      canonicalJson(
        [...keys].toSorted((left, right) =>
          String(left) < String(right) ? -1 : String(left) > String(right) ? 1 : 0,
        ),
      )
  );
}

function assertRepositoryAuthority(policyEntry, repository) {
  assert(policyEntry !== undefined, "Caller repository is absent from central Docs admission.");
  const ownership = policyEntry.governance_ownership ?? policyEntry.ownership;
  const role = policyEntry.docs_role ?? policyEntry.role;
  const lifecycle = policyEntry.repository_lifecycle ?? "active";
  assert(
    policyEntry.repository_id === repository.id && policyEntry.repository === repository.fullName,
    "Caller immutable repository ID/name differs from central admission.",
  );
  const admitted =
    policyEntry.admission_status === "admitted" &&
    ["bound", "rollout_pending"].includes(policyEntry.cohort_binding_status ?? "bound") &&
    policyEntry.observed_cohort_id !== null;
  const bootstrap =
    policyEntry.admission_status === "admission_candidate" &&
    policyEntry.cohort_binding_status === "bootstrap_pending" &&
    policyEntry.desired_cohort_id !== null &&
    policyEntry.observed_cohort_id === null;
  assert(
    ownership === "organization_owned" &&
      role === "consumer" &&
      lifecycle === "active" &&
      (admitted || bootstrap) &&
      policyEntry.protocol_required === true,
    "Caller is not an active admitted or bootstrap-candidate organization-owned Docs consumer.",
  );
}

function stateFor(lifecycle, repositoryEntry, record, repositoryId, asOf) {
  const cohortId = record.cohort_id;
  const desired = repositoryEntry.desired_cohort_id;
  const observed = repositoryEntry.observed_cohort_id;
  assert(
    cohortId === desired || cohortId === observed,
    "Requested Cohort is neither the central desired nor observed state for this repository.",
  );
  const registryState = lifecycle.stateById.get(cohortId);
  let selectable =
    cohortId === desired &&
    isDocsCohortSelectableForRepository(record, registryState, repositoryId);
  if (cohortId === desired && desired !== observed) {
    if (repositoryEntry.cohort_binding_status === "bootstrap_pending" && observed === null) {
      assert(
        repositoryEntry.admission_status === "admission_candidate" && selectable,
        "Bootstrap candidate does not select an eligible desired Cohort.",
      );
    } else {
      const observedRecord = lifecycle.cohortById.get(observed);
      const transitionKind = docsCohortTransitionKind(observedRecord, record);
      assert(
        transitionKind !== undefined,
        "Central desired/observed Cohorts lack an explicit migration edge.",
      );
      selectable =
        transitionKind === "upgrade"
          ? selectable
          : isDocsCohortSupportedForExistingBinding(
              registryState,
              lifecycle.supportUntilById.get(cohortId),
              Date.parse(asOf),
              record,
              repositoryId,
            );
    }
  }
  const supported =
    cohortId === observed &&
    isDocsCohortSupportedForExistingBinding(
      registryState,
      lifecycle.supportUntilById.get(cohortId),
      Date.parse(asOf),
      record,
      repositoryId,
    );
  assert(
    selectable || supported,
    `Requested Cohort state ${registryState} is neither selectable nor supported for this repository.`,
  );
}

function packagesFor(record) {
  const packages = new Map(record.packages.map((entry) => [entry.name, entry]));
  const fivePackage = [2, 3].includes(record.cohort_generation);
  const names = fivePackage ? COORDINATE_PACKAGES_V2 : MANAGED_PACKAGES;
  return names.map((name) => {
    const value = packages.get(name);
    assert(
      value !== undefined && EXACT_VERSION.test(value.version) && SRI.test(value.integrity),
      `${name} Cohort package authority is invalid.`,
    );
    return {
      name,
      version: value.version,
      integrity: value.integrity,
      ...(fivePackage ? { role: value.role } : {}),
    };
  });
}

export function managedStateDigest(body, schemaVersion = 1) {
  return sha256(
    canonicalJson({
      domain: `agent-teams.docs-protocol.managed-state/v${schemaVersion}`,
      body,
    }),
  );
}

export function canonicalManagedProjection(profile, cohort, repositoryIdentity) {
  const derivedAssets = {
    ...cohort.assets,
    ...canonicalDocsManagedAssetDigests(profile),
  };
  const stateVersion = cohort.schemaVersion === 3 ? 3 : cohort.schemaVersion === 2 ? 2 : 1;
  const cohortAuthority = {
    channel: cohort.channel,
    recordDigest: cohort.recordDigest,
    qualificationEventDigest: cohort.qualificationEventDigest,
    eligibleAfter: cohort.eligibleAfter,
    upgradeFrom: cohort.upgradeFrom,
    rollbackTo: cohort.rollbackTo,
    ...(stateVersion === 3 ? { candidateDigest: cohort.candidateDigest } : {}),
  };
  const body = {
    schemaVersion: stateVersion,
    cohortId: cohort.cohortId,
    cohortAuthority,
    repository: repositoryIdentity,
    packages: cohort.packages,
    schemas: cohort.schemas,
    runtime: cohort.runtime,
    profilePath: profile.profilePath,
    skillPath: profile.skillPath,
    callerWorkflowPath: profile.callerWorkflowPath,
    managedStatePath: profile.managedStatePath,
    assets: derivedAssets,
    ...(stateVersion === 3 ? { workflow: cohort.workflow } : {}),
  };
  return Object.freeze({
    ...body,
    stateDigest: managedStateDigest(body, stateVersion),
  });
}

export function trustedInstallWorkspaceConfig(expectedPackages, qualificationProfile = "legacy") {
  const fivePackage = ["cohort-v2", "cohort-v3"].includes(qualificationProfile);
  const excludedNames = fivePackage ? COORDINATE_PACKAGES_V2 : MANAGED_PACKAGES;
  assert(
    ["legacy", "cohort-v2", "cohort-v3"].includes(qualificationProfile) &&
      Array.isArray(expectedPackages) &&
      expectedPackages.length === (fivePackage ? 5 : 2),
    "Trusted install must select exactly the managed Cohort packages.",
  );
  const exactVersions = new Map(expectedPackages.map(({ name, version }) => [name, version]));
  assert(
    exactVersions.size === excludedNames.length &&
      excludedNames.every((name) => EXACT_VERSION.test(exactVersions.get(name) ?? "")),
    "Trusted install package exclusions must be exact managed package versions.",
  );
  return [
    "packages: []",
    "minimumReleaseAgeExclude:",
    ...excludedNames.map((name) => `  - '${name}@${exactVersions.get(name)}'`),
    // The qualified lock describes the Cohort only; pnpm itself comes from the pinned setup action.
    ...(qualificationProfile === "cohort-v3" ? ["pmOnFail: ignore"] : []),
    "",
  ].join("\n");
}

function assertProjection(projection, profile, expected, repository) {
  const repositoryIdentity = {
    provider: "github",
    id: String(repository.id),
    nameWithOwner: repository.fullName,
  };

  assert(
    [1, 2, 3, 4].includes(profile.schemaVersion) &&
      profile.schemaVersion ===
        (expected.cohort.schemaVersion === 3
          ? 4
          : expected.cohort.schemaVersion === 2
            ? 3
            : profile.schemaVersion) &&
      profile.integrationRoot === "." &&
      profile.packageManager === "pnpm" &&
      profile.profilePath === QUALIFIED_DOCS_PROFILE_PATH &&
      profile.skillPath === QUALIFIED_DOCS_SKILL_PATH &&
      profile.callerWorkflowPath === CALLER_WORKFLOW_PATH &&
      profile.managedStatePath === MANAGED_PROJECTION_PATH,
    "Consumer integration profile has a non-canonical managed topology.",
  );
  assert(
    canonicalJson(profile.repository) === canonicalJson(repositoryIdentity),
    "Consumer integration profile repository identity is forged.",
  );
  assert(
    canonicalJson(profile.cohort) === canonicalJson(expected.cohort),
    "Consumer integration profile differs from the exact central immutable Cohort projection.",
  );
  if (profile.schemaVersion === 4) {
    const optionalKeys = profile.governedDocsRoots === undefined ? [] : ["governedDocsRoots"];
    assert(
      exactKeys(profile, [
        "schemaVersion",
        "repository",
        "integrationRoot",
        "packageManager",
        "profilePath",
        "skillPath",
        "callerWorkflowPath",
        "managedStatePath",
        "cohort",
        "qualification",
        ...optionalKeys,
      ]),
      "Consumer integration profile v4 has a non-canonical closed shape.",
    );
    assert(
      canonicalJson(profile.qualification) ===
        canonicalJson({
          contractPath: QUALIFICATION_CONTRACT_PATH,
          gateCommand: "pnpm docs:protocol:check",
        }),
      "Consumer integration profile v4 lacks the exact managed qualification route.",
    );
    assert(
      profile.governedDocsRoots === undefined ||
        (Array.isArray(profile.governedDocsRoots) &&
          profile.governedDocsRoots.length > 0 &&
          profile.governedDocsRoots.length <= 32 &&
          new Set(profile.governedDocsRoots).size === profile.governedDocsRoots.length &&
          profile.governedDocsRoots.every(
            (path) =>
              typeof path === "string" &&
              path.length > 0 &&
              path.length <= 512 &&
              /^(?!.*(?:^|\/)\.{1,2}(?:\/|$))[A-Za-z0-9._@-]{1,255}(?:\/[A-Za-z0-9._@-]{1,255})*$/u.test(
                path,
              ),
          )),
      "Consumer integration profile v4 governedDocsRoots are not canonical.",
    );
  }

  const expectedManagedProjection = canonicalManagedProjection(
    profile,
    expected.cohort,
    repositoryIdentity,
  );
  assert(
    canonicalJson(projection) === canonicalJson(expectedManagedProjection),
    "Managed projection differs from the exact central immutable Cohort projection.",
  );
}

function assertCallerWorkflow(workflow, source, expected) {
  assert(
    sha256(source) === expected.callerWorkflowDigest,
    "Caller workflow bytes differ from the Cohort-qualified rendered asset.",
  );
  assert(
    exactKeys(workflow, ["name", "on", "permissions", "jobs"]) &&
      workflow.name === "Documentation Protocol" &&
      canonicalJson(workflow.permissions) ===
        canonicalJson({ contents: "read", "id-token": "write" }) &&
      exactKeys(workflow.jobs, ["docs-protocol"]),
    "Caller workflow root is not the canonical inputless shape.",
  );
  assert(
    exactKeys(workflow.on, ["merge_group", "pull_request", "push"]) &&
      workflow.on.pull_request === null &&
      workflow.on.merge_group === null &&
      workflow.on.push === null,
    "Caller workflow must use identical inputless PR, merge queue, and unfiltered push triggers.",
  );
  const job = workflow.jobs["docs-protocol"];
  assert(
    exactKeys(job, ["uses"]) &&
      job.uses ===
        `${expected.workflow.repository}/${expected.workflow.path}@${expected.workflow.revision}`,
    "Caller workflow must be inputless and bind the exact reusable workflow revision.",
  );
}

function assertManifest(manifest, expectedPackages) {
  assert(
    manifest.devEngines?.packageManager === undefined,
    "Consumer devEngines.packageManager is forbidden; packageManager is the sole pnpm identity authority.",
  );
  const pnpmVersion = SUPPORTED_CONSUMER_PNPM.exec(manifest.packageManager ?? "");
  assert(
    pnpmVersion !== null && Number(pnpmVersion[1]) >= 17,
    "Consumer packageManager must pin an exact pnpm version in >=11.17.0 <12.",
  );
  const pnpm = manifest.pnpm;
  assert(
    !exactObject(pnpm) ||
      !["overrides", "packageExtensions", "patchedDependencies"].some((key) =>
        Object.hasOwn(pnpm, key),
      ),
    "Consumer package.json contains forbidden pnpm mutation policy.",
  );
  assert(
    manifest.resolutions === undefined,
    "Consumer package.json contains forbidden resolutions.",
  );
  const rootPackages = expectedPackages.filter(({ role }) => role !== "transitive");
  const transitivePackages = expectedPackages.filter(({ role }) => role === "transitive");
  for (const expected of rootPackages) {
    assert(
      manifest.devDependencies?.[expected.name] === expected.version,
      `${expected.name} must be one exact root devDependency.`,
    );
    for (const section of ["dependencies", "optionalDependencies", "peerDependencies"]) {
      assert(
        manifest[section]?.[expected.name] === undefined,
        `${expected.name} must not appear in ${section}.`,
      );
    }
  }
  for (const expected of transitivePackages) {
    for (const section of [
      "dependencies",
      "devDependencies",
      "optionalDependencies",
      "peerDependencies",
    ]) {
      assert(
        manifest[section]?.[expected.name] === undefined,
        `${expected.name} must remain a Cohort-qualified transitive coordinate.`,
      );
    }
  }
}

function validateExactPnpmLockV2(manifest, lock, expectedPackages, options) {
  assertNoForbiddenLockPolicy(lock);
  assert(
    exactObject(lock.importers?.["."]) && exactObject(lock.packages) && exactObject(lock.snapshots),
    "Consumer v2 lockfile is missing its root importer, packages, or snapshots.",
  );
  const byName = new Map(expectedPackages.map((entry) => [entry.name, entry]));
  const root = lock.importers["."];
  const resolvedLocators = new Map();
  for (const expected of expectedPackages) {
    const rootValues = managedEntries(root, expected.name);
    assert(
      rootValues.length === (expected.role === "direct" ? 1 : 0),
      `${expected.name} v2 root/transitive role differs from the Cohort.`,
    );
    if (expected.role === "direct") {
      assert(
        rootValues[0]?.specifier === expected.version &&
          rootValues[0]?.version?.split("(", 1)[0] === expected.version,
        `${expected.name} v2 root binding is not exact.`,
      );
      resolvedLocators.set(expected.name, `${expected.name}@${rootValues[0].version}`);
    }
    const physicalKey = `${expected.name}@${expected.version}`;
    const physicalKeys = Object.keys(lock.packages).filter((key) =>
      key.startsWith(`${expected.name}@`),
    );
    assert(
      physicalKeys.length === 1 &&
        physicalKeys[0] === physicalKey &&
        lock.packages[physicalKey]?.resolution?.integrity === expected.integrity,
      `${expected.name} v2 physical resolution is not exact.`,
    );
  }
  for (const [importerName, importer] of Object.entries(lock.importers)) {
    if (importerName === ".") {
      continue;
    }
    for (const expected of expectedPackages) {
      assert(
        managedEntries(importer, expected.name).length === 0,
        `${expected.name} must not be a direct root in nested importer ${importerName}.`,
      );
    }
  }
  const internalEdges = [];
  const pending = [...resolvedLocators.keys()];
  const visited = new Set();
  while (pending.length > 0) {
    const name = pending.shift();
    if (visited.has(name)) {
      continue;
    }
    visited.add(name);
    const locator = resolvedLocators.get(name);
    const snapshot = lock.snapshots[locator];
    assert(exactObject(snapshot), `${name} v2 snapshot is missing at its exact resolved locator.`);
    for (const section of ["dependencies", "optionalDependencies"]) {
      for (const [dependencyName, raw] of Object.entries(snapshot[section] ?? {})) {
        if (!byName.has(dependencyName)) {
          continue;
        }
        assert(
          typeof raw === "string" && raw.split("(", 1)[0] === byName.get(dependencyName).version,
          `${name} -> ${dependencyName} does not bind the exact Cohort version.`,
        );
        const dependencyLocator = `${dependencyName}@${raw}`;
        assert(
          resolvedLocators.get(dependencyName) === undefined ||
            resolvedLocators.get(dependencyName) === dependencyLocator,
          `${dependencyName} has ambiguous managed snapshot variants.`,
        );
        resolvedLocators.set(dependencyName, dependencyLocator);
        internalEdges.push({ from: name, to: dependencyName });
        pending.push(dependencyName);
      }
    }
  }
  assert(
    resolvedLocators.size === expectedPackages.length,
    "Consumer v2 runtime closure does not resolve all five managed identities.",
  );
  for (const expected of expectedPackages) {
    const physical = `${expected.name}@${expected.version}`;
    const variants = Object.keys(lock.snapshots).filter(
      (locator) => locator.split("(", 1)[0] === physical,
    );
    assert(
      variants.length === 1 && variants[0] === resolvedLocators.get(expected.name),
      `${expected.name} has an additional or unresolved managed snapshot variant.`,
    );
  }
  internalEdges.sort(({ from: a, to: b }, { from: c, to: d }) =>
    a === c ? b.localeCompare(d) : a.localeCompare(c),
  );
  const expectedEdges = [
    { from: "@agent-teams/document-authoring", to: "@agent-teams/repository-mutation" },
    { from: "@agent-teams/docs-protocol", to: "@agent-teams/document-authoring" },
    { from: "@agent-teams/docs-protocol", to: "@agent-teams/repository-mutation" },
    { from: "@agent-teams/docs-protocol-agent-teams", to: "@agent-teams/docs-protocol" },
    { from: "@agent-teams/docs-protocol-agent-teams", to: "@agent-teams/repository-mutation" },
    { from: "@agent-teams/engineering-foundation", to: "@agent-teams/document-authoring" },
    { from: "@agent-teams/engineering-foundation", to: "@agent-teams/repository-mutation" },
  ];
  expectedEdges.sort(({ from: a, to: b }, { from: c, to: d }) =>
    a === c ? b.localeCompare(d) : a.localeCompare(c),
  );
  assert(
    canonicalJson(internalEdges) === canonicalJson(expectedEdges),
    "Consumer v2 managed dependency edges are not exactly closed.",
  );
  assertManifest(manifest, expectedPackages);
  assertSafeWorkspacePolicy(options.workspace, lock, options.qualifiedRuntimeClosureLock);
}

function managedEntries(container, name) {
  return ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"].flatMap(
    (section) => (container?.[section]?.[name] === undefined ? [] : [container[section][name]]),
  );
}

function assertNoForbiddenLockPolicy(value, path = "pnpm-lock.yaml") {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => assertNoForbiddenLockPolicy(entry, `${path}/${index}`));
    return;
  }
  if (!exactObject(value)) {
    return;
  }
  for (const [key, entry] of Object.entries(value)) {
    assert(!ALWAYS_FORBIDDEN_LOCK_KEYS.has(key), `${path} contains forbidden lock policy ${key}.`);
    assert(
      !ROOT_LOCK_POLICY_KEYS.has(key) || path === "pnpm-lock.yaml",
      `${path} contains nested lock policy ${key}.`,
    );
    assertNoForbiddenLockPolicy(entry, `${path}/${key}`);
  }
}

function packageSelectorPart(value, label) {
  assert(
    typeof value === "string" && value.length > 0 && value.length <= 214,
    `${label} is not a bounded package selector.`,
  );
  const separator = value.startsWith("@")
    ? value.indexOf("@", value.indexOf("/") + 1)
    : value.indexOf("@");
  const name = separator === -1 ? value : value.slice(0, separator);
  const range = separator === -1 ? null : value.slice(separator + 1);
  assert(
    PACKAGE_NAME.test(name) && (range === null || (range.length > 0 && !/[>\s]/u.test(range))),
    `${label} is not a supported package selector.`,
  );
  return { name, range };
}

function overrideSelector(value) {
  assert(
    typeof value === "string" && value.split(">").length <= 2,
    `pnpm override selector ${String(value)} is not a supported single-edge selector.`,
  );
  const parts = value.split(">");
  const child = packageSelectorPart(parts.at(-1), `pnpm override selector ${value}`);
  const parent =
    parts.length === 2 ? packageSelectorPart(parts[0], `pnpm override parent ${value}`) : null;
  return { child, parent };
}

function locatorPackage(locator) {
  const separator = locator.startsWith("@")
    ? locator.indexOf("@", locator.indexOf("/") + 1)
    : locator.indexOf("@");
  assert(separator > 0, `Qualified runtime closure locator ${locator} is malformed.`);
  return {
    name: locator.slice(0, separator),
    version: locator.slice(separator + 1).split("(", 1)[0],
  };
}

function qualifiedVersionsByName(qualifiedRuntimeClosureLock) {
  const result = new Map();
  for (const locator of Object.keys(qualifiedRuntimeClosureLock?.packages ?? {})) {
    const { name, version } = locatorPackage(locator);
    const versions = result.get(name) ?? new Set();
    versions.add(version);
    result.set(name, versions);
  }
  return result;
}

function assertExactSecurityOverrides(workspace, lock, qualifiedRuntimeClosureLock) {
  const workspaceOverrides = workspace?.overrides;
  const lockOverrides = lock.overrides;
  assert(
    (workspaceOverrides === undefined) === (lockOverrides === undefined),
    "pnpm overrides must be present identically in root workspace policy and lockfile metadata.",
  );
  if (workspaceOverrides === undefined) {
    return;
  }
  assert(
    exactObject(workspaceOverrides) &&
      exactObject(lockOverrides) &&
      Object.keys(workspaceOverrides).length <= 64 &&
      canonicalJson(workspaceOverrides) === canonicalJson(lockOverrides),
    "pnpm overrides must be one bounded exact root policy projection.",
  );
  const qualifiedVersions = qualifiedVersionsByName(qualifiedRuntimeClosureLock);
  for (const [selector, target] of Object.entries(workspaceOverrides)) {
    const { child } = overrideSelector(selector);
    assert(
      !MANAGED_PACKAGES.includes(child.name),
      `pnpm override ${selector} must not target a managed Cohort package.`,
    );
    assert(
      typeof target === "string" && EXACT_VERSION.test(target),
      `pnpm override ${selector} must select one exact registry version.`,
    );
    const qualified = qualifiedVersions.get(child.name);
    assert(
      qualified === undefined || (qualified.size === 1 && qualified.has(target)),
      `pnpm override ${selector} changes a Cohort-qualified runtime package.`,
    );
  }
}

function assertSafePackageExtensions(workspace, lock, qualifiedRuntimeClosureLock) {
  const extensions = workspace?.packageExtensions;
  const checksum = lock.packageExtensionsChecksum;
  assert(
    (extensions === undefined) === (checksum === undefined),
    "pnpm package extensions must have one lockfile checksum projection.",
  );
  if (extensions === undefined) {
    return;
  }
  assert(
    exactObject(extensions) &&
      Object.keys(extensions).length <= 32 &&
      typeof checksum === "string" &&
      PACKAGE_EXTENSION_CHECKSUM.test(checksum),
    "pnpm package extensions or their checksum exceed the safe policy shape.",
  );
  const qualifiedNames = qualifiedVersionsByName(qualifiedRuntimeClosureLock);
  for (const [selector, extension] of Object.entries(extensions)) {
    const selected = packageSelectorPart(selector, `pnpm package extension selector ${selector}`);
    assert(
      !MANAGED_PACKAGES.includes(selected.name) && !qualifiedNames.has(selected.name),
      `pnpm package extension ${selector} must not target the qualified Docs runtime.`,
    );
    assert(
      exactKeys(extension, ["peerDependencies"]) &&
        exactObject(extension.peerDependencies) &&
        Object.keys(extension.peerDependencies).length <= 32,
      `pnpm package extension ${selector} may declare only bounded peerDependencies.`,
    );
    for (const [name, range] of Object.entries(extension.peerDependencies)) {
      assert(
        PACKAGE_NAME.test(name) &&
          !MANAGED_PACKAGES.includes(name) &&
          typeof range === "string" &&
          range.length > 0 &&
          range.length <= 128 &&
          !/[:/\\$]/u.test(range),
        `pnpm package extension ${selector} contains an unsafe peer dependency.`,
      );
    }
  }
}

function assertSafeWorkspacePolicy(workspace, lock, qualifiedRuntimeClosureLock) {
  assert(
    workspace === undefined || exactObject(workspace),
    "pnpm-workspace.yaml must be one mapping.",
  );
  assert(
    workspace?.patchedDependencies === undefined && workspace?.hooks === undefined,
    "pnpm workspace contains forbidden patches or hooks.",
  );
  assertExactSecurityOverrides(workspace, lock, qualifiedRuntimeClosureLock);
  assertSafePackageExtensions(workspace, lock, qualifiedRuntimeClosureLock);
}

export function validateExactPnpmLock(manifest, lock, expectedPackages, options = {}) {
  assert(
    ["legacy", "cohort-v2", "cohort-v3"].includes(options.qualificationProfile ?? "legacy"),
    "Qualification profile must be explicit.",
  );
  if (["cohort-v2", "cohort-v3"].includes(options.qualificationProfile)) {
    validateExactPnpmLockV2(manifest, lock, expectedPackages, options);
    return;
  }
  assert(expectedPackages.length === 2, "Legacy qualification requires exactly two packages.");
  assertNoForbiddenLockPolicy(lock);
  assert(
    exactObject(lock.importers) && exactObject(lock.importers["."]) && exactObject(lock.packages),
    "Consumer pnpm lockfile is missing its root importer or packages map.",
  );
  const root = lock.importers["."];
  const rawByName = new Map();
  for (const expected of expectedPackages) {
    const rootValues = managedEntries(root, expected.name);
    assert(
      rootValues.length === 1 && exactObject(rootValues[0]),
      `${expected.name} root lock binding must be exact and unique.`,
    );
    const binding = rootValues[0];
    assert(
      binding.specifier === expected.version &&
        typeof binding.version === "string" &&
        !binding.version.startsWith("npm:") &&
        binding.version.split("(", 1)[0] === expected.version,
      `${expected.name} root lock binding differs from its exact Cohort version.`,
    );
    rawByName.set(expected.name, binding.version);
    for (const [importerName, importer] of Object.entries(lock.importers)) {
      if (importerName === ".") {
        continue;
      }
      assert(
        managedEntries(importer, expected.name).length === 0,
        `${expected.name} is forbidden in nested importer ${importerName}.`,
      );
    }
    const physicalKey = `${expected.name}@${expected.version}`;
    const physicalKeys = Object.keys(lock.packages).filter((key) =>
      key.startsWith(`${expected.name}@`),
    );
    assert(
      physicalKeys.length === 1 && physicalKeys[0] === physicalKey,
      `${expected.name} must have one exact physical package resolution.`,
    );
    assert(
      lock.packages[physicalKey]?.resolution?.integrity === expected.integrity,
      `${expected.name} physical resolution integrity differs from the Cohort.`,
    );
    const snapshotKeys = Object.keys(lock.snapshots ?? {}).filter((key) =>
      key.startsWith(`${expected.name}@`),
    );
    assert(
      snapshotKeys.length === 1 && snapshotKeys[0] === `${expected.name}@${binding.version}`,
      `${expected.name} must have one root-bound physical snapshot.`,
    );
  }
  const docsSnapshot =
    lock.snapshots?.[`@agent-teams/docs-protocol@${rawByName.get("@agent-teams/docs-protocol")}`];
  const foundationRaw = rawByName.get("@agent-teams/engineering-foundation");
  assert(
    docsSnapshot?.dependencies?.["@agent-teams/engineering-foundation"] === foundationRaw,
    "Docs Protocol lock snapshot has the wrong exact Foundation dependency.",
  );
  assertManifest(manifest, expectedPackages);
  assertSafeWorkspacePolicy(options.workspace, lock, options.qualifiedRuntimeClosureLock);
}

function assertRepositoryTree(paths) {
  assert(
    Array.isArray(paths) && paths.length <= 100_000,
    "Caller Git tree is missing or exceeds its safety bound.",
  );
  const normalized = paths.map(({ path, type, mode }) => ({ path, type, mode }));
  const files = new Map(normalized.map((entry) => [entry.path, entry]));
  for (const required of [
    INTEGRATION_PROFILE_PATH,
    MANAGED_PROJECTION_PATH,
    CALLER_WORKFLOW_PATH,
    "package.json",
    "pnpm-lock.yaml",
  ]) {
    const entry = files.get(required);
    assert(
      entry?.type === "blob" && entry.mode !== "120000",
      `${required} must be one regular committed file.`,
    );
  }
  const workspace = files.get(PNPM_WORKSPACE_PATH);
  assert(
    workspace === undefined || (workspace.type === "blob" && workspace.mode !== "120000"),
    `${PNPM_WORKSPACE_PATH} must be one regular committed file when present.`,
  );
  for (const { path } of normalized) {
    assert(
      !path.split("/").includes("node_modules"),
      "Consumer tree must not commit or prepopulate node_modules.",
    );
    assert(
      path !== ".pnpmfile.cjs" && !path.endsWith("/.pnpmfile.cjs"),
      "Consumer tree contains forbidden .pnpmfile.cjs.",
    );
    assert(
      path === "pnpm-lock.yaml" || !path.endsWith("/pnpm-lock.yaml"),
      `Consumer tree contains unsupported nested lockfile ${path}.`,
    );
    assert(
      path === PNPM_WORKSPACE_PATH || !path.endsWith(`/${PNPM_WORKSPACE_PATH}`),
      `Consumer tree contains unsupported nested workspace policy ${path}.`,
    );
  }
}

export function validateQualificationContractV2Structure(integration, contract) {
  assert(
    [2, 4].includes(integration?.schemaVersion) &&
      canonicalJson(integration.qualification) ===
        canonicalJson({
          contractPath: QUALIFICATION_CONTRACT_PATH,
          gateCommand: "pnpm docs:protocol:check",
        }),
    "Managed integration qualification wrapper must own the exact contract path and semantic gate command.",
  );
  assert(
    contract !== null &&
      typeof contract === "object" &&
      !Array.isArray(contract) &&
      canonicalJson(
        Object.keys(contract).toSorted((left, right) =>
          String(left) < String(right) ? -1 : String(left) > String(right) ? 1 : 0,
        ),
      ) === canonicalJson(["scenarios", "schemaVersion"]) &&
      contract.schemaVersion === 2 &&
      Array.isArray(contract.scenarios) &&
      contract.scenarios.length >= 1 &&
      contract.scenarios.length <= 32,
    "Qualification contract must be one bounded schemaVersion 2 scenarios document.",
  );
  const ids = [];
  const types = [];
  for (const scenario of contract.scenarios) {
    assert(
      scenario !== null &&
        typeof scenario === "object" &&
        !Array.isArray(scenario) &&
        canonicalJson(
          Object.keys(scenario).toSorted((left, right) =>
            String(left) < String(right) ? -1 : String(left) > String(right) ? 1 : 0,
          ),
        ) === canonicalJson(["expected", "id", "intent", "type"]) &&
        typeof scenario.id === "string" &&
        scenario.id.length > 0 &&
        typeof scenario.type === "string" &&
        scenario.type.length > 0 &&
        scenario.intent !== null &&
        typeof scenario.intent === "object" &&
        !Array.isArray(scenario.intent) &&
        scenario.expected !== null &&
        typeof scenario.expected === "object" &&
        !Array.isArray(scenario.expected),
      "Every qualification scenario must have the exact v2 structural envelope.",
    );
    ids.push(scenario.id);
    types.push(scenario.type);
  }
  assert(new Set(ids).size === ids.length, "Qualification scenario IDs must be unique.");
  assert(
    new Set(types).size === types.length,
    "Qualification scenarios must contain exactly one scenario per declared type.",
  );
}

export function authorizeConsumerGate(input) {
  const workflow = input.workflowIdentity;
  assert(
    SHA.test(input.callerSha) && SHA.test(input.controllerSnapshotSha),
    "Caller or controller snapshot is not an immutable commit SHA.",
  );
  assert(
    workflow.repository === CONTROLLER_REPOSITORY &&
      workflow.filePath === REUSABLE_WORKFLOW_PATH &&
      SHA.test(workflow.sha) &&
      workflow.ref === `${workflow.repository}/${workflow.filePath}@${workflow.sha}`,
    "Called reusable workflow identity is not the exact trusted controller workflow.",
  );
  const policyEntry = selectDocsCallerPolicy(input.policy, input.policySchema, input.repository);
  if (input.exceptions !== undefined && input.exceptionsSchema !== undefined) {
    validateDocsProtocolExceptions(input.exceptions, input.exceptionsSchema, {
      asOf: input.asOf.slice(0, 10),
    });
  }
  assertRepositoryAuthority(policyEntry, input.repository);
  assertRepositoryTree(input.tree);

  const managed = parseJsonStrict(
    input.files[MANAGED_PROJECTION_PATH],
    MANAGED_PROJECTION_PATH,
    JSON_LIMITS[MANAGED_PROJECTION_PATH],
  );
  const lifecycle = validateDocsCallerQualifiedCohorts(
    input.registry,
    input.registrySchema,
    policyEntry,
    managed.cohortId,
    { asOf: input.asOf },
  );
  const profile = parseJsonStrict(
    input.files[INTEGRATION_PROFILE_PATH],
    INTEGRATION_PROFILE_PATH,
    JSON_LIMITS[INTEGRATION_PROFILE_PATH],
  );
  if ([2, 4].includes(profile.schemaVersion)) {
    assert(
      typeof input.files[QUALIFICATION_CONTRACT_PATH] === "string",
      "Managed integration qualification contract is missing at the exact authorized path.",
    );
    const qualificationContract = parseJsonStrict(
      input.files[QUALIFICATION_CONTRACT_PATH],
      QUALIFICATION_CONTRACT_PATH,
      JSON_LIMITS[QUALIFICATION_CONTRACT_PATH],
    );
    validateQualificationContractV2Structure(profile, qualificationContract);
    // Classification is dated history; the selected Cohort below owns the
    // current generation. Preserve profile2's original structural requirement.
    if (
      policyEntry.classification_evidence?.decision === "adopted" &&
      (profile.schemaVersion === 2 ||
        policyEntry.classification_evidence.v2_qualification_coordinates?.schema_version === 2)
    ) {
      const coordinates = policyEntry.classification_evidence.v2_qualification_coordinates;
      assert(
        coordinates?.schema_version === 2 &&
          coordinates.integration_path === INTEGRATION_PROFILE_PATH &&
          coordinates.contract_path === QUALIFICATION_CONTRACT_PATH &&
          coordinates.gate_command === profile.qualification.gateCommand &&
          coordinates.receipt_schema_version === 2 &&
          coordinates.receipt_evidence_class === "released-cohort",
        "Adopted v2 consumer policy lacks exact structural qualification coordinates.",
      );
    }
  }
  const manifest = parseJsonStrict(
    input.files["package.json"],
    "package.json",
    JSON_LIMITS["package.json"],
  );
  const lock = parsePnpmLockStrict(
    input.files["pnpm-lock.yaml"],
    "pnpm-lock.yaml",
    LOCKFILE_LIMIT,
    manifest.packageManager,
  );
  const workspace =
    input.files[PNPM_WORKSPACE_PATH] === undefined
      ? undefined
      : parseYamlStrict(input.files[PNPM_WORKSPACE_PATH], PNPM_WORKSPACE_PATH, WORKSPACE_LIMIT);
  const callerSource = input.files[CALLER_WORKFLOW_PATH];
  const caller = parseYamlStrict(callerSource, CALLER_WORKFLOW_PATH, CALLER_LIMIT);
  const record = lifecycle.cohortById.get(managed.cohortId);
  assert(record !== undefined, "Managed projection selects an unknown central Cohort.");
  const originalRecordDigest = cohortRecordDigest(record);
  assert(
    record.record_digest === originalRecordDigest,
    "Selected Cohort record differs from its exact original canonical digest.",
  );
  const selectedGeneration =
    policyEntry.desired_cohort_id === record.cohort_id
      ? policyEntry.desired_cohort_generation
      : policyEntry.observed_cohort_id === record.cohort_id
        ? policyEntry.observed_cohort_generation
        : undefined;
  assert(
    record.cohort_generation === undefined
      ? selectedGeneration === undefined
      : selectedGeneration === record.cohort_generation,
    "Central consumer policy does not explicitly match the Cohort generation.",
  );
  const state = lifecycle.stateById.get(record.cohort_id);
  stateFor(lifecycle, policyEntry, record, input.repository.id, input.asOf);
  if (["QUALIFIED", "CANARY"].includes(state)) {
    assert(
      record.canary_repositories.some(({ repository_id: id }) => id === input.repository.id),
      "Pre-recommendation Cohort is restricted to its exact canary repository IDs.",
    );
  }
  assert(
    record.reusable_workflow.revision === workflow.sha &&
      record.reusable_workflow.path === workflow.filePath &&
      record.reusable_workflow.repository === workflow.repository,
    "Cohort reusable workflow authority differs from the executing job identity.",
  );
  assert(
    input.calledWorkflowBlobSha === record.reusable_workflow.blob_sha,
    "Executing workflow blob differs from the Cohort authority.",
  );

  const qualification = lifecycle.qualificationEventById.get(record.cohort_id);
  assert(qualification !== undefined, "Requested Cohort never reached QUALIFIED.");
  const packageByName = new Map(record.packages.map((entry) => [entry.name, entry]));
  if (policyEntry.observed_cohort_id === record.cohort_id) {
    assert(
      policyEntry.observed_cohort_record_digest === undefined ||
        policyEntry.observed_cohort_record_digest === record.record_digest,
      "Central observed repository state has the wrong Cohort record digest.",
    );
    assert(
      policyEntry.observed_cohort_event_digest === undefined ||
        policyEntry.observed_cohort_event_digest === qualification.event_digest,
      "Central observed repository state has the wrong QUALIFIED event digest.",
    );
    assert(
      policyEntry.exact_package_version === undefined ||
        policyEntry.exact_package_version ===
          packageByName.get("@agent-teams/docs-protocol")?.version,
      "Central observed repository state has the wrong Docs Protocol version.",
    );
    assert(
      policyEntry.exact_foundation_version === undefined ||
        policyEntry.exact_foundation_version ===
          packageByName.get("@agent-teams/engineering-foundation")?.version,
      "Central observed repository state has the wrong Foundation version.",
    );
    assert(
      policyEntry.reusable_workflow_revision === undefined ||
        policyEntry.reusable_workflow_revision === record.reusable_workflow.revision,
      "Central observed repository state has the wrong reusable workflow revision.",
    );
  }
  const v2 = record.cohort_generation === 2;
  const v3 = record.cohort_generation === 3;
  assert(
    (v3 && profile.schemaVersion === 4) ||
      (v2 && profile.schemaVersion === 3) ||
      (!v2 && !v3 && [1, 2].includes(profile.schemaVersion)),
    "Consumer profile generation does not explicitly match the selected Cohort generation.",
  );
  // Policy coordinates describe the desired target; checkout and receipt contracts
  // below always describe the exact selected source or target record independently.
  const desiredRecord = lifecycle.cohortById.get(policyEntry.desired_cohort_id);
  assert(
    desiredRecord !== undefined &&
      policyEntry.desired_cohort_generation === desiredRecord.cohort_generation,
    "Central desired Cohort generation is not explicit and exact.",
  );
  if (desiredRecord.cohort_generation === 2) {
    assert(
      canonicalJson(policyEntry.v3_qualification_coordinates) ===
        canonicalJson({
          profile_schema_version: 3,
          cohort_schema_version: 2,
          managed_state_schema_version: 2,
          receipt_schema_version: 3,
          execution_envelope_schema_version: 1,
          evidence_class: "cohort-v2-supporting-canary",
        }),
      "Central consumer policy lacks exact Cohort v2 qualification coordinates.",
    );
  } else if (desiredRecord.cohort_generation === 3) {
    assert(
      canonicalJson(policyEntry.v3_qualification_coordinates) ===
        canonicalJson({
          profile_schema_version: 4,
          cohort_schema_version: 3,
          managed_state_schema_version: 3,
          receipt_schema_version: 1,
          execution_envelope_schema_version: 1,
          evidence_class: "cohort-v3-supporting-canary",
        }),
      "Central consumer policy lacks exact generation3 qualification coordinates.",
    );
  }
  const packageProjection = Object.fromEntries(
    COORDINATE_PACKAGE_KEYS.map(([key, name]) => [
      key,
      {
        version: packageByName.get(name)?.version,
        integrity: packageByName.get(name)?.integrity,
      },
    ]),
  );
  const cohortProjection = {
    schemaVersion: v3 ? 3 : v2 ? 2 : 1,
    cohortId: record.cohort_id,
    channel: record.channel,
    ...(v3 ? { candidateDigest: record.candidate_digest } : {}),
    recordDigest: record.record_digest,
    qualificationEventDigest: qualification.event_digest,
    eligibleAfter: record.eligible_after,
    upgradeFrom: record.upgrade_from,
    rollbackTo: record.rollback_to,
    packages:
      v2 || v3
        ? packageProjection
        : {
            docsProtocol: {
              version: packageByName.get("@agent-teams/docs-protocol")?.version,
              integrity: packageByName.get("@agent-teams/docs-protocol")?.integrity,
            },
            engineeringFoundation: {
              version: packageByName.get("@agent-teams/engineering-foundation")?.version,
              integrity: packageByName.get("@agent-teams/engineering-foundation")?.integrity,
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
    schemas: v3
      ? {
          consumerIntegration: record.schemas.consumer_integration,
          managedState: record.schemas.managed_state,
          qualificationReceipt: record.schemas.qualification_receipt,
          docsProtocol: record.schemas.docs_protocol,
        }
      : {
          consumerIntegration: record.schemas.consumer_integration,
          managedState: record.schemas.managed_state,
          docsProtocol: record.schemas.docs_protocol,
        },
    runtime: v3
      ? {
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
        }
      : {
          node: record.runtime.node,
          pnpm: record.runtime.pnpm,
          runtimeClosureDigest: record.runtime_closure.digest,
        },
  };
  const expectedPackages = packagesFor(record);
  const qualificationProfile = v3
    ? "cohort-v3"
    : v2
      ? "cohort-v2"
      : profile.schemaVersion === 2
        ? "legacy"
        : "none";
  const expected = {
    cohort: cohortProjection,
    callerWorkflowDigest: cohortProjection.assets.callerWorkflowDigest,
    workflow: cohortProjection.workflow,
  };
  assertProjection(managed, profile, expected, input.repository);
  assert(
    policyEntry.profile_path === profile.profilePath &&
      policyEntry.caller_workflow_path === profile.callerWorkflowPath,
    "Consumer profile/caller paths differ from central repository authority.",
  );
  assertCallerWorkflow(caller, callerSource, expected);
  const runtimeClosureSource =
    input.runtimeClosureSources?.[record.runtime_closure.projection_path];
  assert(
    typeof runtimeClosureSource === "string" &&
      sha256(runtimeClosureSource) === record.runtime_closure.digest,
    "Qualified runtime closure evidence is missing or has the wrong content digest.",
  );
  const runtimeClosureEvidence = parseJsonStrict(
    runtimeClosureSource,
    record.runtime_closure.projection_path,
    2 * 1024 * 1024,
  );
  const regeneratedRuntimeClosure =
    v2 || v3
      ? docsRuntimeClosureV2Evidence(runtimeClosureEvidence.pnpmLock, expectedPackages)
      : docsRuntimeClosureEvidence(runtimeClosureEvidence.pnpmLock, expectedPackages);
  assert(
    regeneratedRuntimeClosure.source === runtimeClosureSource &&
      canonicalJson(regeneratedRuntimeClosure.authority) === canonicalJson(record.runtime_closure),
    "Qualified runtime closure evidence is not the canonical exact Cohort projection.",
  );
  validateExactPnpmLock(manifest, lock, expectedPackages, {
    qualificationProfile: v2 || v3 ? qualificationProfile : "legacy",
    workspace,
    qualifiedRuntimeClosureLock: runtimeClosureEvidence.pnpmLock,
  });
  return Object.freeze({
    schemaVersion: v3 ? 3 : v2 ? 2 : 1,
    repositoryId: input.repository.id,
    repository: input.repository.fullName,
    callerSha: input.callerSha,
    controllerSnapshotSha: input.controllerSnapshotSha,
    workflowIdentity: workflow,
    cohortId: record.cohort_id,
    profilePath: profile.profilePath,
    qualificationProfile,
    qualificationPackageManager: `pnpm@${docsQualificationPnpmVersion(
      qualificationProfile,
      v3 ? record.policy_identity : undefined,
    )}`,
    ...(v2 || v3
      ? {
          qualificationAuthority: {
            cohortGeneration: record.cohort_generation,
            cohortId: record.cohort_id,
            ...(v3 ? { candidateDigest: record.candidate_digest } : {}),
            registryRecord: record,
            recordDigest: originalRecordDigest,
            qualificationEvent: qualification,
            canaryRepositories: record.canary_repositories,
            reusableWorkflow: record.reusable_workflow,
            schemas: record.schemas,
            ...(v3
              ? {
                  policyIdentity: record.policy_identity,
                  runtime: record.runtime,
                  qualificationReceipt: GENERATION3_QUALIFICATION_RECEIPT,
                }
              : {}),
          },
        }
      : {}),
    expectedPackages,
    expectedRuntimeClosure: record.runtime_closure,
    expectedRuntimeClosureLock: runtimeClosureEvidence.pnpmLock,
    controllerDataDigests: Object.fromEntries(
      Object.entries(input.controllerDataSources ?? {}).map(([path, source]) => [
        path,
        sha256(source),
      ]),
    ),
    fileDigests: Object.fromEntries(
      Object.entries(input.files).map(([path, source]) => [path, sha256(source)]),
    ),
  });
}

function authorizationDigest(authorization) {
  return sha256(
    canonicalJson({
      domain: "agent-teams.docs-consumer-gate-authorization/v1",
      body: authorization,
    }),
  );
}

async function githubJson(path, token) {
  let response;
  try {
    response = await fetch(`https://api.github.com${path}`, {
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${token}`,
        "user-agent": "agent-teams-docs-consumer-gate/1",
        "x-github-api-version": "2022-11-28",
      },
    });
  } catch (error) {
    throw new GateInfrastructureError(`GitHub API ${path} could not be reached.`, { cause: error });
  }
  if (!response.ok) {
    const transient =
      response.status === 408 ||
      response.status === 429 ||
      response.status >= 500 ||
      (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0");
    const ErrorType = transient ? GateInfrastructureError : GatePolicyError;
    throw new ErrorType(`GitHub API ${path} failed with ${response.status}.`);
  }
  try {
    return await response.json();
  } catch (error) {
    throw new GateInfrastructureError(`GitHub API ${path} returned invalid JSON.`, {
      cause: error,
    });
  }
}

async function fetchBlob(repository, sha, token, limit, label) {
  const blob = await githubJson(`/repos/${repository}/git/blobs/${sha}`, token);
  assert(
    blob.encoding === "base64" && typeof blob.content === "string",
    `${label} is not a base64 Git blob.`,
  );
  const bytes = Buffer.from(blob.content.replaceAll("\n", ""), "base64");
  assert(bytes.length <= limit, `${label} exceeds its ${limit}-byte safety bound.`);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new GatePolicyError(`${label} is not valid UTF-8.`);
  }
}

async function fetchRepositoryText(repository, path, ref, token, limit, label) {
  const response = await githubJson(`/repos/${repository}/contents/${path}?ref=${ref}`, token);
  assert(
    !Array.isArray(response) &&
      response.type === "file" &&
      response.encoding === "base64" &&
      typeof response.content === "string" &&
      SHA.test(response.sha ?? ""),
    `${label} is not one immutable base64 repository file.`,
  );
  const bytes = Buffer.from(response.content.replaceAll("\n", ""), "base64");
  assert(bytes.length <= limit, `${label} exceeds its ${limit}-byte safety bound.`);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new GatePolicyError(`${label} is not valid UTF-8.`);
  }
}

export async function authorizePortableCommand() {
  const token = process.env.GITHUB_TOKEN;
  const repository = process.env.GITHUB_REPOSITORY;
  const callerSha = process.env.GITHUB_SHA;
  const snapshot = process.env.CONTROLLER_SNAPSHOT_SHA;
  const workflowSha = process.env.JOB_WORKFLOW_SHA;
  assert(
    token &&
      repository &&
      SHA.test(callerSha ?? "") &&
      SHA.test(snapshot ?? "") &&
      SHA.test(workflowSha ?? ""),
    "Ordinary Docs authorization environment is incomplete.",
  );
  const metadata = await githubJson(`/repos/${repository}`, token);
  const [policySource, schemaSource] = await Promise.all([
    fetchRepositoryText(
      CONTROLLER_REPOSITORY,
      "governance/docs-protocol-policy-v2.json",
      snapshot,
      token,
      4 * 1024 * 1024,
      "current Docs registration",
    ),
    readFile(
      join(process.env.TRUSTED_GOVERNANCE_ROOT, "governance/docs-protocol-policy-v2.schema.json"),
      "utf8",
    ),
  ]);
  assert(
    metadata.id === Number(process.env.CALLER_REPOSITORY_ID) &&
      metadata.full_name === repository &&
      metadata.archived === false &&
      metadata.disabled === false,
    "Live ordinary caller identity differs from the authenticated job.",
  );
  const callerRepository = {
    id: metadata.id,
    fullName: metadata.full_name,
    defaultBranch: metadata.default_branch,
  };
  const policy = parseJsonStrict(policySource, "Docs registration", 4 * 1024 * 1024);
  const policySchema = parseJsonStrict(schemaSource, "Docs registration schema", 4 * 1024 * 1024);
  const row = selectDocsCallerPolicy(policy, policySchema, callerRepository);
  const tree = await githubJson(`/repos/${repository}/git/trees/${callerSha}?recursive=1`, token);
  assert(
    tree.truncated === false && Array.isArray(tree.tree),
    "Ordinary caller Git tree is incomplete.",
  );
  assert(typeof row.profile_path === "string", "Ordinary registered profile path is absent.");
  const paths = ["package.json", "pnpm-lock.yaml", row.profile_path, PORTABLE_DOCS_CALLER];
  const files = {};
  for (const path of paths) {
    const matches = tree.tree.filter((entry) => entry.path === path);
    assert(
      matches.length === 1 && matches[0].type === "blob" && matches[0].mode === "100644",
      `${String(path)} is not one regular file.`,
    );
    files[path] = await fetchBlob(
      repository,
      matches[0].sha,
      token,
      path === "pnpm-lock.yaml" ? LOCKFILE_LIMIT : 512 * 1024,
      path,
    );
  }
  const controller = await githubJson(`/repos/${CONTROLLER_REPOSITORY}`, token);
  const branch = await githubJson(
    `/repos/${CONTROLLER_REPOSITORY}/branches/${controller.default_branch}`,
    token,
  );
  assert(branch.commit?.sha === snapshot, "Controller moved before ordinary authorization.");
  const [calledSource, currentSource, ancestry] = await Promise.all([
    fetchRepositoryText(
      CONTROLLER_REPOSITORY,
      PORTABLE_DOCS_WORKFLOW,
      workflowSha,
      token,
      256 * 1024,
      "called ordinary workflow",
    ),
    fetchRepositoryText(
      CONTROLLER_REPOSITORY,
      PORTABLE_DOCS_WORKFLOW,
      snapshot,
      token,
      256 * 1024,
      "current ordinary workflow",
    ),
    githubJson(`/repos/${CONTROLLER_REPOSITORY}/compare/${workflowSha}...${snapshot}`, token),
  ]);
  const authorization = authorizePortableDocs({
    policy,
    policySchema,
    repository: callerRepository,
    workflowIdentity: {
      sha: workflowSha,
      ref: process.env.JOB_WORKFLOW_REF,
      repository: process.env.JOB_WORKFLOW_REPOSITORY,
      filePath: process.env.JOB_WORKFLOW_FILE_PATH,
    },
    calledWorkflowBlobSha: gitBlobSha(calledSource),
    callerSha,
    controllerSnapshotSha: snapshot,
    controllerSource: {
      repositoryId: controller.id,
      repository: controller.full_name,
      defaultBranchProtected:
        branch.protected === true && controller.archived === false && controller.disabled === false,
      snapshotSha: branch.commit.sha,
      workflowIsAncestor:
        ["ahead", "identical"].includes(ancestry.status) &&
        ancestry.merge_base_commit?.sha === workflowSha,
      workflowBlobSha: gitBlobSha(currentSource),
    },
    tree: tree.tree,
    files,
  });
  await writeFile(
    process.env.AUTHORIZATION_PATH,
    `${canonicalJson({ authorization, authorizationDigest: authorizationDigest(authorization) })}\n`,
    { mode: 0o600 },
  );
  console.log(`Authorized ordinary portable Docs for ${repository} at ${callerSha}.`);
}

async function authorizeCommand() {
  const root = process.env.TRUSTED_GOVERNANCE_ROOT;
  const token = process.env.GITHUB_TOKEN;
  const repository = process.env.GITHUB_REPOSITORY;
  const callerSha = process.env.GITHUB_SHA;
  assert(
    root && token && repository && SHA.test(callerSha ?? ""),
    "Gate authorization environment is incomplete.",
  );
  const metadata = await githubJson(`/repos/${repository}`, token);
  assert(
    metadata.id === Number(process.env.CALLER_REPOSITORY_ID) && metadata.full_name === repository,
    "Live caller repository identity differs from the workflow context.",
  );
  const tree = await githubJson(`/repos/${repository}/git/trees/${callerSha}?recursive=1`, token);
  assert(
    tree.truncated === false && Array.isArray(tree.tree),
    "Caller Git tree response is truncated or invalid.",
  );
  const entryByPath = new Map(tree.tree.map((entry) => [entry.path, entry]));
  const limits = {
    ...JSON_LIMITS,
    [CALLER_WORKFLOW_PATH]: CALLER_LIMIT,
    "pnpm-lock.yaml": LOCKFILE_LIMIT,
  };
  if (entryByPath.has(PNPM_WORKSPACE_PATH)) {
    limits[PNPM_WORKSPACE_PATH] = WORKSPACE_LIMIT;
  }
  const files = {};
  for (const [path, limit] of Object.entries(limits)) {
    const entry = entryByPath.get(path);
    assert(
      entry?.type === "blob" && entry.mode !== "120000" && SHA.test(entry.sha),
      `${path} is not one regular file at the caller SHA.`,
    );
    files[path] = await fetchBlob(repository, entry.sha, token, limit, path);
  }
  const workflowSource = await fetchRepositoryText(
    CONTROLLER_REPOSITORY,
    REUSABLE_WORKFLOW_PATH,
    process.env.JOB_WORKFLOW_SHA,
    token,
    256 * 1024,
    "called reusable workflow",
  );
  const controllerDataSources = Object.fromEntries(
    await Promise.all(
      CURRENT_CONTROLLER_DATA_PATHS.map(async (path) => [
        path,
        await fetchRepositoryText(
          CONTROLLER_REPOSITORY,
          path,
          process.env.CONTROLLER_SNAPSHOT_SHA,
          token,
          4 * 1024 * 1024,
          `current controller data ${path}`,
        ),
      ]),
    ),
  );
  const [registrySchemaSource, policyV2SchemaSource, exceptionsSchemaSource] = await Promise.all([
    readFile(join(root, "governance/docs-qualified-cohorts.schema.json"), "utf8"),
    readFile(join(root, "governance/docs-protocol-policy-v2.schema.json"), "utf8"),
    readFile(join(root, "governance/docs-protocol-exceptions.schema.json"), "utf8"),
  ]);
  const registry = parseJsonStrict(
    controllerDataSources["governance/docs-qualified-cohorts.json"],
    "central Cohort registry",
    4 * 1024 * 1024,
  );
  const managedProjection = parseJsonStrict(
    files[MANAGED_PROJECTION_PATH],
    MANAGED_PROJECTION_PATH,
    JSON_LIMITS[MANAGED_PROJECTION_PATH],
  );
  parseJsonStrict(
    files[INTEGRATION_PROFILE_PATH],
    INTEGRATION_PROFILE_PATH,
    JSON_LIMITS[INTEGRATION_PROFILE_PATH],
  );
  const policy = parseJsonStrict(
    currentDocsAdmissionPolicySource(controllerDataSources),
    "central Docs policy",
    4 * 1024 * 1024,
  );
  const policySchema = parseJsonStrict(
    policyV2SchemaSource,
    "central Docs policy schema",
    4 * 1024 * 1024,
  );
  const callerRepository = {
    id: metadata.id,
    fullName: metadata.full_name,
    defaultBranch: metadata.default_branch,
  };
  const registrySchema = parseJsonStrict(
    registrySchemaSource,
    "central Cohort schema",
    4 * 1024 * 1024,
  );
  // Apply the same caller boundary before reading its selected closure evidence.
  // The pure authorization API checks its own inputs independently.
  const policyEntry = selectDocsCallerPolicy(policy, policySchema, callerRepository);
  selectDocsCallerCohorts(registry, registrySchema, policyEntry, managedProjection.cohortId);
  const cohortById = new Map(registry.cohorts.map((record) => [record.cohort_id, record]));
  const selectedCohort = cohortById.get(managedProjection.cohortId);
  const runtimeClosurePath = selectedCohort.runtime_closure.projection_path;
  assert(
    typeof runtimeClosurePath === "string",
    "Managed Cohort has no central runtime closure evidence path.",
  );
  const runtimeClosureSource = await fetchRepositoryText(
    CONTROLLER_REPOSITORY,
    runtimeClosurePath,
    process.env.CONTROLLER_SNAPSHOT_SHA,
    token,
    2 * 1024 * 1024,
    "qualified runtime closure evidence",
  );
  const authorization = authorizeConsumerGate({
    registry,
    registrySchema,
    policy,
    policySchema,
    exceptions: parseJsonStrict(
      controllerDataSources["governance/docs-protocol-exceptions.json"],
      "central Docs exceptions",
      4 * 1024 * 1024,
    ),
    exceptionsSchema: parseJsonStrict(
      exceptionsSchemaSource,
      "central Docs exceptions schema",
      4 * 1024 * 1024,
    ),
    controllerDataSources,
    runtimeClosureSources: { [runtimeClosurePath]: runtimeClosureSource },
    repository: callerRepository,
    workflowIdentity: {
      sha: process.env.JOB_WORKFLOW_SHA,
      ref: process.env.JOB_WORKFLOW_REF,
      repository: process.env.JOB_WORKFLOW_REPOSITORY,
      filePath: process.env.JOB_WORKFLOW_FILE_PATH,
    },
    calledWorkflowBlobSha: gitBlobSha(Buffer.from(workflowSource, "utf8")),
    callerSha,
    controllerSnapshotSha: process.env.CONTROLLER_SNAPSHOT_SHA,
    tree: tree.tree,
    files,
    asOf: new Date().toISOString().replace(/\.\d{3}Z$/u, "Z"),
  });
  const envelope = { authorization, authorizationDigest: authorizationDigest(authorization) };
  await writeFile(process.env.AUTHORIZATION_PATH, `${canonicalJson(envelope)}\n`, { mode: 0o600 });
  if (process.env.GITHUB_OUTPUT) {
    const qualificationNodeVersion = docsQualificationNodeVersion(
      authorization.qualificationProfile,
      authorization.qualificationAuthority?.policyIdentity,
    );
    const qualificationPnpmVersion = docsQualificationPnpmVersion(
      authorization.qualificationProfile,
      authorization.qualificationAuthority?.policyIdentity,
    );
    await writeFile(
      process.env.GITHUB_OUTPUT,
      `qualification-profile=${authorization.qualificationProfile}\nqualification-node-version=${qualificationNodeVersion}\nqualification-pnpm-version=${qualificationPnpmVersion}\n`,
      { flag: "a" },
    );
  }
  console.log(
    `Authorized ${authorization.repository} at ${authorization.callerSha} for ${authorization.cohortId}.`,
  );
}

async function readAuthorization() {
  const source = await readFile(process.env.AUTHORIZATION_PATH, "utf8");
  const envelope = parseJsonStrict(source, "gate authorization", 4 * 1024 * 1024);
  assert(
    envelope.authorizationDigest === authorizationDigest(envelope.authorization),
    "Gate authorization digest is invalid.",
  );
  return envelope.authorization;
}

async function qualificationInstalledPackageRoot(installRoot, expected) {
  const direct = join(installRoot, "node_modules", expected.name);
  try {
    const root = await realpath(direct);
    const manifest = parseJsonStrict(
      await readFile(join(root, "package.json"), "utf8"),
      `${expected.name} installed package.json`,
      JSON_LIMITS["package.json"],
    );
    if (manifest.name === expected.name && manifest.version === expected.version) {
      return root;
    }
  } catch (error) {
    if (error?.code !== "ENOENT") {
      throw error;
    }
  }
  const matches = [];
  const virtualStore = join(installRoot, "node_modules", ".pnpm");
  const handle = await opendir(virtualStore);
  for await (const entry of handle) {
    if (!entry.isDirectory()) {
      continue;
    }
    try {
      const root = await realpath(join(virtualStore, entry.name, "node_modules", expected.name));
      const installedManifest = parseJsonStrict(
        await readFile(join(root, "package.json"), "utf8"),
        `${expected.name} installed package.json`,
        JSON_LIMITS["package.json"],
      );
      if (
        installedManifest.name === expected.name &&
        installedManifest.version === expected.version
      ) {
        matches.push(root);
      }
    } catch (error) {
      if (error?.code !== "ENOENT") {
        throw error;
      }
    }
  }
  assert(
    new Set(matches).size === 1,
    `${expected.name} does not have one exact installed package root.`,
  );
  return matches[0];
}

function assertQualifiedRuntimeLockExact(lock, authorization) {
  if (!["cohort-v2", "cohort-v3"].includes(authorization.qualificationProfile)) {
    return;
  }
  assert(
    canonicalJson(lock) === canonicalJson(authorization.expectedRuntimeClosureLock),
    "Trusted install lock differs from the exact authorized runtime closure lock.",
  );
}

export async function runQualificationV3Command(options = {}) {
  const authorization = await readAuthorization();
  assert(
    ["cohort-v2", "cohort-v3"].includes(authorization.qualificationProfile) &&
      authorization.schemaVersion ===
        (authorization.qualificationProfile === "cohort-v3" ? 3 : 2) &&
      authorization.qualificationPackageManager ===
        `pnpm@${docsQualificationPnpmVersion(
          authorization.qualificationProfile,
          authorization.qualificationAuthority?.policyIdentity,
        )}`,
    "Managed qualification requires one explicit Cohort v2 or generation3 authorization.",
  );
  const consumerRoot = resolve(process.env.CONSUMER_CHECKOUT);
  const profilePath = resolve(consumerRoot, INTEGRATION_PROFILE_PATH);
  const lockPath = resolve(consumerRoot, "pnpm-lock.yaml");
  for (const [path, absolute] of [
    [INTEGRATION_PROFILE_PATH, profilePath],
    ["pnpm-lock.yaml", lockPath],
  ]) {
    assert(absolute.startsWith(`${consumerRoot}${sep}`), `${path} escapes the consumer checkout.`);
    const metadata = await lstat(absolute);
    assert(
      metadata.isFile() && !metadata.isSymbolicLink(),
      `${path} is not a regular authorized file.`,
    );
  }
  const [profileBytes, lockBytes, installEvidenceSource] = await Promise.all([
    readFile(profilePath),
    readFile(lockPath),
    readFile(process.env.INSTALL_EVIDENCE_PATH, "utf8"),
  ]);
  assert(
    sha256(profileBytes) === authorization.fileDigests[INTEGRATION_PROFILE_PATH],
    "Authorized Cohort profile changed before qualification execution.",
  );
  assert(
    sha256(lockBytes) === authorization.fileDigests["pnpm-lock.yaml"],
    "Authorized Cohort lockfile changed before qualification execution.",
  );
  const profile = parseJsonStrict(
    profileBytes.toString("utf8"),
    INTEGRATION_PROFILE_PATH,
    JSON_LIMITS[INTEGRATION_PROFILE_PATH],
  );
  assert(
    profile.schemaVersion === (authorization.qualificationProfile === "cohort-v3" ? 4 : 3),
    "Managed qualification profile schema is invalid.",
  );
  const installEvidence = parseJsonStrict(
    installEvidenceSource,
    "trusted install evidence",
    4 * 1024 * 1024,
  );
  assert(
    installEvidence.schemaVersion === 1 &&
      installEvidence.authorizationDigest === authorizationDigest(authorization) &&
      Array.isArray(installEvidence.packages) &&
      installEvidence.packages.length === 5,
    "Qualification v3 install evidence is not bound to the authorization.",
  );
  const expectedByName = new Map(
    authorization.expectedPackages.map((entry) => [entry.name, entry]),
  );
  const installedByName = new Map(installEvidence.packages.map((entry) => [entry.name, entry]));
  assert(
    expectedByName.size === 5 && installedByName.size === 5,
    "Qualification v3 requires five unique authorized installed coordinates.",
  );
  for (const [name, expected] of expectedByName) {
    const installed = installedByName.get(name);
    assert(
      installed !== undefined &&
        canonicalJson({
          name: installed.name,
          role: installed.role,
          version: installed.version,
          integrity: installed.integrity,
        }) === canonicalJson(expected) &&
        DIGEST.test(installed.treeDigest ?? ""),
      `Qualification v3 installed evidence differs for ${name}.`,
    );
  }
  const adapter = expectedByName.get("@agent-teams/docs-protocol-agent-teams");
  assert(adapter?.role === "direct", "Qualification v3 adapter is not one authorized direct root.");
  assert(
    typeof process.env.TRUSTED_INSTALL_ROOT === "string",
    "Qualification v3 trusted install root is required.",
  );
  const trustedLockPath = join(resolve(process.env.TRUSTED_INSTALL_ROOT), "pnpm-lock.yaml");
  const trustedLockMetadata = await lstat(trustedLockPath);
  assert(
    trustedLockMetadata.isFile() && !trustedLockMetadata.isSymbolicLink(),
    "Qualification v3 trusted lockfile is not a regular file.",
  );
  const trustedLockBytes = await readFile(trustedLockPath);
  const trustedLock = parseYamlStrict(
    trustedLockBytes.toString("utf8"),
    "trusted install pnpm-lock.yaml",
    LOCKFILE_LIMIT,
  );
  assertQualifiedRuntimeLockExact(trustedLock, authorization);
  assert(
    canonicalJson(docsRuntimeClosureV2Authority(trustedLock, authorization.expectedPackages)) ===
      canonicalJson(authorization.expectedRuntimeClosure),
    "Trusted install runtime closure differs from the qualified Cohort authority.",
  );
  const installedRoots = new Map();
  for (const expected of authorization.expectedPackages) {
    const root = await qualificationInstalledPackageRoot(
      process.env.TRUSTED_INSTALL_ROOT,
      expected,
    );
    assert(
      (await installedPackageTreeDigest(root, expected.name)) ===
        installedByName.get(expected.name).treeDigest,
      `${expected.name} installed bytes changed before qualification execution.`,
    );
    installedRoots.set(expected.name, root);
  }
  const adapterRoot = installedRoots.get(adapter.name);
  const adapterManifest = parseJsonStrict(
    await readFile(join(adapterRoot, "package.json"), "utf8"),
    "installed adapter package.json",
    JSON_LIMITS["package.json"],
  );
  assert(
    adapterManifest.name === adapter.name &&
      adapterManifest.version === adapter.version &&
      adapterManifest.exports?.["./qualification"]?.import === "./dist/qualification/index.js",
    "Installed adapter does not expose the exact qualification entrypoint.",
  );
  const entrypoint = await realpath(join(adapterRoot, "dist", "qualification", "index.js"));
  assert(
    entrypoint.startsWith(`${adapterRoot}${sep}`) && (await lstat(entrypoint)).isFile(),
    "Qualification v3 entrypoint escapes the exact installed adapter.",
  );
  const packages = Object.fromEntries(
    COORDINATE_PACKAGE_KEYS.map(([key, name]) => [
      key,
      {
        version: expectedByName.get(name).version,
        integrity: expectedByName.get(name).integrity,
      },
    ]),
  );
  const evidence =
    authorization.qualificationProfile === "cohort-v3"
      ? {
          cohort: {
            cohortId: profile.cohort.cohortId,
            recordDigest: profile.cohort.recordDigest,
            qualificationEventDigest: profile.cohort.qualificationEventDigest,
            candidateDigest: profile.cohort.candidateDigest,
          },
          packages,
          schemas: {
            consumerIntegration: 4,
            managedState: 3,
            qualificationReceipt: 1,
            docsProtocol: 1,
          },
          policy: {
            id: profile.cohort.runtime.policy.id,
            version: profile.cohort.runtime.policy.version,
            sourceDigest: profile.cohort.runtime.policy.digest,
          },
          runtime: {
            selectedLane: profile.cohort.runtime.selectedLane,
            node: profile.cohort.runtime.node,
            pnpm: profile.cohort.runtime.pnpm,
            qualificationRuntime: { ...profile.cohort.runtime.qualificationRuntime },
            runtimeClosureDigest: authorization.expectedRuntimeClosure.digest,
          },
        }
      : {
          packages,
          schemas: { ...profile.cohort.schemas },
          runtimeClosureDigest: authorization.expectedRuntimeClosure.digest,
        };
  const host = options.host ?? productPolicyHost;
  const observedHostRuntime =
    authorization.qualificationProfile === "cohort-v3"
      ? qualificationRuntimeTuple(
          await host.readQualificationRuntime(),
          "Host qualification runtime",
        )
      : undefined;
  if (observedHostRuntime !== undefined) {
    assert(
      exactKeys(evidence.runtime, [
        "selectedLane",
        "node",
        "pnpm",
        "qualificationRuntime",
        "runtimeClosureDigest",
      ]) &&
        canonicalJson(
          qualificationRuntimeTuple(
            evidence.runtime.qualificationRuntime,
            "evidence.runtime.qualificationRuntime",
          ),
        ) === canonicalJson(observedHostRuntime),
      "Observed host differs from evidence.runtime.qualificationRuntime.",
    );
  }
  const importModule = options.importModule ?? ((path) => import(pathToFileURL(path).href));
  const module = await importModule(entrypoint);
  assert(
    typeof module.runDocsProtocolQualificationV3 === "function",
    "Installed adapter qualification entrypoint lacks runDocsProtocolQualificationV3.",
  );
  const receipt = await module.runDocsProtocolQualificationV3({
    profile,
    evidence,
    lockfileBytes: trustedLockBytes,
  });
  if (observedHostRuntime !== undefined) {
    assert(
      exactKeys(receipt?.runtime, [
        "selectedLane",
        "node",
        "pnpm",
        "qualificationRuntime",
        "runtimeClosure",
      ]) &&
        canonicalJson(
          qualificationRuntimeTuple(
            receipt.runtime.qualificationRuntime,
            "receipt.runtime.qualificationRuntime",
          ),
        ) === canonicalJson(observedHostRuntime),
      "Package receipt differs from the observed runtime qualification tuple.",
    );
  }
  assert(
    typeof process.env.QUALIFICATION_RECEIPT === "string",
    "Qualification receipt path is required.",
  );
  await writeFile(process.env.QUALIFICATION_RECEIPT, `${canonicalJson(receipt)}\n`, {
    mode: 0o600,
  });
  console.log(
    `Trusted base-owned runner wrote the ${authorization.qualificationProfile} qualification receipt.`,
  );
}

async function verifyCheckoutCommand() {
  const authorization = await readAuthorization();
  const checkout = resolve(process.env.CONSUMER_CHECKOUT);
  assert(
    authorization.repositoryId === Number(process.env.CALLER_REPOSITORY_ID) &&
      authorization.repository === process.env.GITHUB_REPOSITORY &&
      authorization.callerSha === process.env.GITHUB_SHA,
    "Checkout verification context differs from the authorization.",
  );
  for (const [path, digest] of Object.entries(authorization.fileDigests)) {
    const absolute = resolve(checkout, path);
    assert(
      absolute.startsWith(`${checkout}${sep}`),
      `Authorized path ${path} escapes the checkout.`,
    );
    const stat = await lstat(absolute);
    assert(stat.isFile() && !stat.isSymbolicLink(), `${path} is not a regular checkout file.`);
    assert(
      sha256(await readFile(absolute)) === digest,
      `${path} changed after central authorization.`,
    );
  }
  console.log("Consumer checkout matches the centrally authorized immutable caller snapshot.");
}

async function verifyControllerSnapshotCommand() {
  const authorization = await readAuthorization();
  const token = process.env.GITHUB_TOKEN;
  assert(
    typeof token === "string" && token.length > 0,
    "Controller stability verification lacks a GitHub token.",
  );
  const controller = await githubJson(`/repos/${CONTROLLER_REPOSITORY}`, token);
  assert(
    controller.id === 1316243981 &&
      controller.full_name === CONTROLLER_REPOSITORY &&
      !controller.archived &&
      !controller.disabled,
    "Live controller repository identity changed after authorization.",
  );
  const branch = await githubJson(
    `/repos/${CONTROLLER_REPOSITORY}/branches/${encodeURIComponent(controller.default_branch)}`,
    token,
  );
  if (branch.commit?.sha !== authorization.controllerSnapshotSha) {
    throw new GateInfrastructureError(
      "Current controller authority moved during this run; retry against one fresh snapshot.",
    );
  }
  console.log("Current controller data authority remained on the authorized exact snapshot.");
}

async function prepareInstallCommand() {
  const authorization = await readAuthorization();
  const directory = resolve(process.env.TRUSTED_INSTALL_ROOT);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  assert(
    ["legacy", "cohort-v2", "cohort-v3"].includes(authorization.qualificationProfile),
    "Central authorization lacks an explicit qualification profile.",
  );
  assert(
    authorization.qualificationPackageManager ===
      `pnpm@${docsQualificationPnpmVersion(
        authorization.qualificationProfile,
        authorization.qualificationAuthority?.policyIdentity,
      )}`,
    "Central authorization qualification pnpm does not match its explicit profile.",
  );
  const fivePackage = ["cohort-v2", "cohort-v3"].includes(authorization.qualificationProfile);
  const rootPackages = fivePackage
    ? authorization.expectedPackages.filter(({ role }) => role === "direct")
    : authorization.expectedPackages;
  assert(
    rootPackages.length === (fivePackage ? 3 : 2),
    "Trusted install has the wrong explicit root package set.",
  );
  const devDependencies = Object.fromEntries(
    rootPackages.map(({ name, version }) => [name, version]),
  );
  await Promise.all([
    writeFile(
      join(directory, "package.json"),
      `${JSON.stringify(
        {
          name: "agent-teams-docs-trusted-gate",
          version: "0.0.0",
          private: true,
          packageManager: authorization.qualificationPackageManager,
          devDependencies,
        },
        null,
        2,
      )}\n`,
      { mode: 0o600 },
    ),
    writeFile(
      join(directory, ".npmrc"),
      [
        "registry=https://registry.npmjs.org/",
        "@agent-teams:registry=https://registry.npmjs.org/",
        "ignore-scripts=true",
        "verify-store-integrity=true",
        "strict-peer-dependencies=true",
        "",
      ].join("\n"),
      { mode: 0o600 },
    ),
    writeFile(
      join(directory, "pnpm-workspace.yaml"),
      trustedInstallWorkspaceConfig(
        authorization.expectedPackages,
        authorization.qualificationProfile,
      ),
      { mode: 0o600 },
    ),
    writeFile(
      join(directory, "pnpm-lock.yaml"),
      `${canonicalJson(authorization.expectedRuntimeClosureLock)}\n`,
      { mode: 0o600 },
    ),
  ]);
}

async function readPortableAuthorization() {
  const authorization = await readAuthorization();
  assert(
    authorization.qualificationProfile === "portable" &&
      authorization.qualificationPackageManager === `pnpm@${PORTABLE_DOCS_PNPM}` &&
      authorization.workflowIdentity?.filePath === PORTABLE_DOCS_WORKFLOW,
    "Ordinary command requires its explicit authorized portable workflow.",
  );
  assert(
    process.versions.node === PORTABLE_DOCS_NODE &&
      process.platform === "linux" &&
      process.arch === "x64",
    "Ordinary qualification requires the exact tested host runtime.",
  );
  return authorization;
}

export async function preparePortableInstallCommand() {
  const authorization = await readPortableAuthorization();
  const directory = resolve(process.env.TRUSTED_INSTALL_ROOT);
  // Refuse a reused directory: no consumer hooks, workspace or cached manifest
  // may become authority for the isolated package execution.
  await mkdir(directory, { mode: 0o700 });
  await Promise.all([
    writeFile(
      join(directory, "package.json"),
      `${JSON.stringify(
        {
          name: "agent-teams-docs-portable-check",
          version: "0.0.0",
          private: true,
          packageManager: authorization.qualificationPackageManager,
          devDependencies: { [authorization.coordinate.name]: authorization.coordinate.version },
        },
        null,
        2,
      )}\n`,
      { flag: "wx", mode: 0o600 },
    ),
    writeFile(
      join(directory, ".npmrc"),
      [
        "registry=https://registry.npmjs.org/",
        "@agent-teams:registry=https://registry.npmjs.org/",
        "ignore-scripts=true",
        "verify-store-integrity=true",
        "strict-peer-dependencies=true",
        "engine-strict=true",
        "manage-package-manager-versions=false",
        "",
      ].join("\n"),
      { flag: "wx", mode: 0o600 },
    ),
    writeFile(join(directory, "pnpm-workspace.yaml"), "packages:\n  - .\n", {
      flag: "wx",
      mode: 0o600,
    }),
  ]);
}

export async function verifyPortableInstallCommand() {
  const authorization = await readPortableAuthorization();
  const directory = resolve(process.env.TRUSTED_INSTALL_ROOT);
  const { stdout: manager } = await execFileAsync("pnpm", ["--version"], { cwd: directory });
  assert(
    manager.trim() === PORTABLE_DOCS_PNPM,
    "Ordinary install used a different package manager.",
  );
  const lockSource = await readFile(join(directory, "pnpm-lock.yaml"), "utf8");
  assertPortableInstallLock(lockSource, authorization.coordinate);
  const root = await qualificationInstalledPackageRoot(directory, authorization.coordinate);
  assert(
    root.startsWith(`${directory}${sep}node_modules${sep}`),
    "Portable package escapes its isolated install.",
  );
  const cli = await realpath(join(root, "dist", "cli.js"));
  assert(
    cli.startsWith(`${root}${sep}`) && (await lstat(cli)).isFile(),
    "Portable CLI is not inside the exact installed package.",
  );
  const adapters = createCohortEvidenceAdapters();
  const proof = await verifyPortableArtifact(authorization.coordinate, {
    ...adapters,
    verifyPackage: (publication, audit) => verifyPackage(publication, adapters, audit),
  });
  await writeFile(
    process.env.INSTALL_EVIDENCE_PATH,
    `${canonicalJson({
      schemaVersion: 1,
      authorizationDigest: authorizationDigest(authorization),
      coordinate: authorization.coordinate,
      lockDigest: sha256(lockSource),
      treeDigest: await installedPackageTreeDigest(root, authorization.coordinate.name),
      proof,
    })}\n`,
    { mode: 0o600 },
  );
  console.log(
    `Verified producer-qualified portable ${authorization.coordinate.name}@${authorization.coordinate.version}.`,
  );
}

export async function runPortableCheckCommand() {
  const authorization = await readPortableAuthorization();
  const directory = resolve(process.env.TRUSTED_INSTALL_ROOT);
  const evidence = parseJsonStrict(
    await readFile(process.env.INSTALL_EVIDENCE_PATH, "utf8"),
    "portable installed evidence",
    1024 * 1024,
  );
  assert(
    evidence.authorizationDigest === authorizationDigest(authorization) &&
      canonicalJson(evidence.coordinate) === canonicalJson(authorization.coordinate),
    "Portable installation evidence differs from authorization.",
  );
  const lockSource = await readFile(join(directory, "pnpm-lock.yaml"), "utf8");
  assert(
    sha256(lockSource) === evidence.lockDigest,
    "Portable native lock changed after installation.",
  );
  assertPortableInstallLock(lockSource, authorization.coordinate);
  const root = await qualificationInstalledPackageRoot(directory, authorization.coordinate);
  assert(
    root.startsWith(`${directory}${sep}node_modules${sep}`) &&
      (await installedPackageTreeDigest(root, authorization.coordinate.name)) ===
        evidence.treeDigest,
    "Portable installed bytes changed before execution.",
  );
  const cli = await realpath(join(root, "dist", "cli.js"));
  assert(
    cli.startsWith(`${root}${sep}`) && (await lstat(cli)).isFile(),
    "Portable CLI escaped its exact package.",
  );
  await verifyCheckoutCommand();
  const { stdout } = await execFileAsync(
    process.execPath,
    [
      cli,
      "check",
      "--consumer",
      resolve(process.env.CONSUMER_CHECKOUT),
      "--profile",
      authorization.profilePath,
      "--json",
    ],
    { cwd: directory, encoding: "utf8", timeout: 300_000, maxBuffer: 8 * 1024 * 1024 },
  );
  const result = parseJsonStrict(stdout, "released portable Docs result", 8 * 1024 * 1024);
  assertPortableCheckResult(result);
  await verifyCheckoutCommand();
  const adapters = createCohortEvidenceAdapters();
  assert(
    portableRegistryIdentity(
      await adapters.npmView(
        `${authorization.coordinate.name}@${authorization.coordinate.version}`,
      ),
      authorization.coordinate,
    ) === evidence.proof.registryIdentity,
    "Portable package availability or quarantine changed during validation.",
  );
  console.log(stdout.trim());
}

async function verifyInstallCommand() {
  const authorization = await readAuthorization();
  const directory = resolve(process.env.TRUSTED_INSTALL_ROOT);
  const manifest = parseJsonStrict(
    await readFile(join(directory, "package.json"), "utf8"),
    "trusted install package.json",
    JSON_LIMITS["package.json"],
  );
  const lock = parseYamlStrict(
    await readFile(join(directory, "pnpm-lock.yaml"), "utf8"),
    "trusted install pnpm-lock.yaml",
    LOCKFILE_LIMIT,
  );
  validateExactPnpmLock(manifest, lock, authorization.expectedPackages, {
    qualificationProfile: authorization.qualificationProfile,
  });
  const runtimeClosureAuthority = ["cohort-v2", "cohort-v3"].includes(
    authorization.qualificationProfile,
  )
    ? docsRuntimeClosureV2Authority
    : docsRuntimeClosureAuthority;
  assert(
    canonicalJson(runtimeClosureAuthority(lock, authorization.expectedPackages)) ===
      canonicalJson(authorization.expectedRuntimeClosure),
    "Trusted install runtime closure differs from the qualified Cohort authority.",
  );
  async function installedPackageRoot(expected) {
    const direct = join(directory, "node_modules", expected.name);
    try {
      const root = await realpath(direct);
      const installedManifest = parseJsonStrict(
        await readFile(join(root, "package.json"), "utf8"),
        `${expected.name} installed package.json`,
        JSON_LIMITS["package.json"],
      );
      if (
        installedManifest.name === expected.name &&
        installedManifest.version === expected.version
      ) {
        return root;
      }
    } catch (error) {
      if (error?.code !== "ENOENT") {
        throw error;
      }
    }
    const virtualStore = join(directory, "node_modules", ".pnpm");
    const matches = [];
    const handle = await opendir(virtualStore);
    for await (const entry of handle) {
      if (!entry.isDirectory()) {
        continue;
      }
      const candidate = join(virtualStore, entry.name, "node_modules", expected.name);
      try {
        const root = await realpath(candidate);
        const installedManifest = parseJsonStrict(
          await readFile(join(root, "package.json"), "utf8"),
          `${expected.name} installed package.json`,
          JSON_LIMITS["package.json"],
        );
        if (
          installedManifest.name === expected.name &&
          installedManifest.version === expected.version
        ) {
          matches.push(root);
        }
      } catch (error) {
        if (error?.code !== "ENOENT") {
          throw error;
        }
      }
    }
    assert(
      new Set(matches).size === 1,
      `${expected.name} does not have one exact installed package root.`,
    );
    return matches[0];
  }
  const installedRoots = new Map();
  for (const expected of authorization.expectedPackages) {
    const root = await installedPackageRoot(expected);
    installedRoots.set(expected.name, root);
    const installed = parseJsonStrict(
      await readFile(join(root, "package.json"), "utf8"),
      `${expected.name} installed package.json`,
      JSON_LIMITS["package.json"],
    );
    assert(
      installed.name === expected.name && installed.version === expected.version,
      `${expected.name} installed identity differs from the authorized Cohort.`,
    );
  }
  const docs = authorization.expectedPackages.find(
    ({ name }) => name === "@agent-teams/docs-protocol",
  );
  const docsManifest = parseJsonStrict(
    await readFile(join(installedRoots.get(docs.name), "package.json"), "utf8"),
    "installed Docs Protocol package.json",
    JSON_LIMITS["package.json"],
  );
  if (["cohort-v2", "cohort-v3"].includes(authorization.qualificationProfile)) {
    const byName = new Map(authorization.expectedPackages.map((entry) => [entry.name, entry]));
    const installedEdges = [];
    for (const expected of authorization.expectedPackages) {
      const installed = parseJsonStrict(
        await readFile(join(installedRoots.get(expected.name), "package.json"), "utf8"),
        `${expected.name} installed package.json`,
        JSON_LIMITS["package.json"],
      );
      for (const section of ["dependencies", "optionalDependencies"]) {
        for (const [name, version] of Object.entries(installed[section] ?? {})) {
          if (!byName.has(name)) {
            continue;
          }
          assert(
            version === byName.get(name).version,
            `${expected.name} -> ${name} installed dependency is not exact.`,
          );
          installedEdges.push({ from: expected.name, to: name });
        }
      }
    }
    installedEdges.sort(({ from: a, to: b }, { from: c, to: d }) =>
      a === c ? b.localeCompare(d) : a.localeCompare(c),
    );
    const expectedEdges = [
      ["@agent-teams/document-authoring", "@agent-teams/repository-mutation"],
      ["@agent-teams/docs-protocol", "@agent-teams/document-authoring"],
      ["@agent-teams/docs-protocol", "@agent-teams/repository-mutation"],
      ["@agent-teams/docs-protocol-agent-teams", "@agent-teams/docs-protocol"],
      ["@agent-teams/docs-protocol-agent-teams", "@agent-teams/repository-mutation"],
      ["@agent-teams/engineering-foundation", "@agent-teams/document-authoring"],
      ["@agent-teams/engineering-foundation", "@agent-teams/repository-mutation"],
    ].map(([from, to]) => ({ from, to }));
    expectedEdges.sort(({ from: a, to: b }, { from: c, to: d }) =>
      a === c ? b.localeCompare(d) : a.localeCompare(c),
    );
    assert(
      canonicalJson(installedEdges) === canonicalJson(expectedEdges),
      "Installed Cohort managed dependency edges are not exactly closed.",
    );
  } else {
    const foundation = authorization.expectedPackages.find(
      ({ name }) => name === "@agent-teams/engineering-foundation",
    );
    assert(
      docsManifest.dependencies?.[foundation.name] === foundation.version,
      "Installed Docs Protocol has the wrong exact Foundation dependency.",
    );
  }
  const cli = await realpath(join(installedRoots.get(docs.name), "dist", "cli.js"));
  const packageRoot = installedRoots.get(docs.name);
  assert(
    cli.startsWith(`${packageRoot}${sep}`) && (await lstat(cli)).isFile(),
    "Trusted Docs CLI does not resolve to a regular file inside the exact package.",
  );
  const installedPackages = [];
  for (const expected of authorization.expectedPackages) {
    installedPackages.push({
      ...expected,
      treeDigest: await installedPackageTreeDigest(
        installedRoots.get(expected.name),
        expected.name,
      ),
    });
  }
  assert(
    typeof process.env.INSTALL_EVIDENCE_PATH === "string",
    "Trusted install evidence path is required.",
  );
  await writeFile(
    process.env.INSTALL_EVIDENCE_PATH,
    `${canonicalJson({
      schemaVersion: 1,
      authorizationDigest: authorizationDigest(authorization),
      packages: installedPackages,
    })}\n`,
    { mode: 0o600 },
  );
  if (process.env.GITHUB_OUTPUT) {
    await writeFile(
      process.env.GITHUB_OUTPUT,
      `cli=${cli}\nprofile_path=${authorization.profilePath}\n`,
      { flag: "a" },
    );
  }
  console.log("Trusted isolated Docs Protocol installation matches the Cohort.");
}

async function verifyInstallLockCommand() {
  const authorization = await readAuthorization();
  const directory = resolve(process.env.TRUSTED_INSTALL_ROOT);
  const manifest = parseJsonStrict(
    await readFile(join(directory, "package.json"), "utf8"),
    "trusted install package.json",
    JSON_LIMITS["package.json"],
  );
  const lock = parseYamlStrict(
    await readFile(join(directory, "pnpm-lock.yaml"), "utf8"),
    "trusted install pnpm-lock.yaml",
    LOCKFILE_LIMIT,
  );
  assertQualifiedRuntimeLockExact(lock, authorization);
  validateExactPnpmLock(manifest, lock, authorization.expectedPackages, {
    qualificationProfile: authorization.qualificationProfile,
    qualifiedRuntimeClosureLock: authorization.expectedRuntimeClosureLock,
  });
  console.log("Trusted isolated install lock matches the exact Cohort before package execution.");
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isEntrypoint) {
  const commands = new Map([
    [
      "render-portable-caller",
      async () => {
        assert(
          process.argv.length === 4,
          "Rendering requires exactly one reviewed immutable source revision.",
        );
        process.stdout.write(portableDocsCaller(process.argv[3]));
      },
    ],
    ["authorize", authorizeCommand],
    ["authorize-portable", authorizePortableCommand],
    ["prepare-portable-install", preparePortableInstallCommand],
    ["verify-portable-install", verifyPortableInstallCommand],
    ["run-portable-check", runPortableCheckCommand],
    ["verify-checkout", verifyCheckoutCommand],
    ["verify-controller-snapshot", verifyControllerSnapshotCommand],
    ["prepare-install", prepareInstallCommand],
    ["verify-install-lock", verifyInstallLockCommand],
    ["verify-install", verifyInstallCommand],
    ["run-qualification-v3", runQualificationV3Command],
  ]);
  const command = commands.get(process.argv[2]);
  if (command === undefined) {
    console.error(`Usage: verify-docs-consumer-gate.mjs <${[...commands.keys()].join("|")}>`);
    process.exitCode = 2;
  } else {
    try {
      await command();
    } catch (error) {
      console.error(
        `${gateErrorCode(error)}: ${error instanceof Error ? error.message : String(error)}`,
      );
      process.exitCode = 1;
    }
  }
}
