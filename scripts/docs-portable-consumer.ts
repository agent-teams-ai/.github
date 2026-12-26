import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import { selectDocsCallerPolicy } from "./docs-caller-applicability.ts";
import { parseJsonStrict, parsePnpmLockStrict, parseYamlStrict } from "./docs-data-parsers.ts";

type Mapping = Record<string, unknown>;
type Repository = Readonly<{ id: number; fullName: string; defaultBranch: string }>;
type Workflow = Readonly<{ repository: string; filePath: string; ref: string; sha: string }>;

export const PORTABLE_DOCS_PACKAGE = "@agent-teams/docs-protocol";
export const PORTABLE_DOCS_WORKFLOW = ".github/workflows/docs-protocol-authoring.yml";
export const PORTABLE_DOCS_CALLER = ".github/workflows/docs-protocol.yml";
export const PORTABLE_DOCS_CONTEXT = "docs-protocol / docs-protocol-check";
export const PORTABLE_DOCS_NODE = "26.12.1";
export const PORTABLE_DOCS_PNPM = "11.28.10";
// First released producer contract whose protected publish job requires the
// portable npm/pnpm CLI/MCP E2E. Later versions reuse that owner, not fleet IDs.
export const PORTABLE_PRODUCER_BASELINE = "3cdb6dae33772e3c8623432c5764da69bea5484a";
// This action executes the custom publish command whenever the checked-out root
// has no changesets, even when that command publishes no additional versions.
export const PORTABLE_PRODUCER_ACTION =
  "changesets/action@a45c4d594aa4e2c509dc14a9f2b3b67ba3780d0d";
const PROFILE_PRODUCER_BASELINE = "3b9567633362e31834536c43a430389151481e5b";
const PROFILE_PRODUCER_SUCCESSOR = "ca7daaeefc78c22ab0c67a6b29119c5324ff4c77";
const PROFILE_PRODUCER_WINDOWS_PROJECTION = "839ac1be3839717a6068de5cdda58fdad91ca0a9";
// Invocation/eligibility owners, not the Docs product being qualified. A change
// to this release mechanism is reviewed once; ordinary artifact versions vary.
const PRODUCER_QUALIFICATION_CONTRACT = [
  "scripts/public-docs-release-e2e.mjs",
  "scripts/public-docs-install-e2e.mjs",
  "scripts/registry-install-policy.mjs",
  "scripts/release-publish.mjs",
  "scripts/publishable-packages.mjs",
  "scripts/release-publish-registry-version.mjs",
] as const;
const PROFILE_PRODUCER_CONTRACT = [
  "packages/engineering-foundation/src/capabilities/public-api-compatibility/application/model/public-api.ts",
  "packages/engineering-foundation/src/process-execution/node-runtime-verifier.ts",
  "scripts/npm-package-bootstrap-release-plan.mts",
  "scripts/publishable-packages.mjs",
  "scripts/release-bun-lock.ts",
  "scripts/release-candidate-generated-observation.ts",
  "scripts/release-candidate-host.ts",
  "scripts/release-candidate-observation.ts",
  "scripts/release-candidate-source-facts.ts",
  "scripts/release-publish-registry-version.mjs",
  "tools/dev.mts",
  "tools/executable-policy.mts",
  "tools/git-environment.ts",
  "tools/pnpm-command.mts",
  "tools/profile-projection.ts",
  "tools/profile-root.mts",
  "tools/profile-source.ts",
  "tools/release-profile.mts",
  "tools/repository-command.mts",
  "tools/repository-oxlint.ts",
  "tools/repository-tool-catalog.ts",
  "tools/runtime-policy.mts",
  "tools/typescript-admission.ts",
  "architecture/foundation/repository-runtime.json",
] as const;
const CONTROLLER = "agent-teams-ai/.github";
const SHA = /^(?!0{40}$)[a-f0-9]{40}$/u;
const STABLE_VERSION = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/u;
const INTEGRITY = /^sha512-[A-Za-z0-9+/]{86}==$/u;

function mapping(value: unknown, label: string): Mapping {
  assert.ok(isMapping(value), label);
  return value;
}

function isMapping(value: unknown): value is Mapping {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown, label: string): string {
  assert.ok(typeof value === "string", label);
  return value;
}

function digest(source: string): string {
  return `sha256:${createHash("sha256").update(source).digest("hex")}`;
}

export function portableDocsCaller(revision: string): string {
  assert.match(revision, SHA, "Ordinary Docs caller requires an immutable source revision.");
  return `name: Documentation Protocol\n\non:\n  pull_request:\n  merge_group:\n  push:\n\npermissions:\n  contents: read\n  id-token: write\n\njobs:\n  docs-protocol:\n    uses: ${CONTROLLER}/${PORTABLE_DOCS_WORKFLOW}@${revision}\n`;
}

export function portableCallerRevision(source: string): string | undefined {
  const prefix = `${CONTROLLER}/${PORTABLE_DOCS_WORKFLOW}@`;
  if (!source.includes(prefix)) {
    return undefined;
  }
  const caller = mapping(
    parseYamlStrict(source, "ordinary caller", 32 * 1024),
    "Ordinary caller must be an object.",
  );
  const job = mapping(
    mapping(caller.jobs, "Ordinary caller jobs are absent.")["docs-protocol"],
    "Ordinary caller role is absent.",
  );
  const uses = text(job.uses, "Ordinary caller must name one exact reusable workflow.");
  assert.ok(uses.startsWith(prefix), "Ordinary caller does not use its canonical authority.");
  const revision = uses.slice(prefix.length);
  assert.equal(
    source,
    portableDocsCaller(revision),
    "Ordinary caller must be canonical and inputless.",
  );
  return revision;
}

export interface PortableDocsCoordinate {
  readonly name: typeof PORTABLE_DOCS_PACKAGE;
  readonly version: string;
  readonly integrity: string;
}

export interface PortableDocsAuthorization {
  readonly schemaVersion: 1;
  readonly qualificationProfile: "portable";
  readonly repositoryId: number;
  readonly repository: string;
  readonly callerSha: string;
  readonly controllerSnapshotSha: string;
  readonly workflowIdentity: Workflow;
  readonly profilePath: string;
  readonly coordinate: PortableDocsCoordinate;
  readonly fileDigests: Readonly<Record<string, string>>;
  readonly qualificationPackageManager: "pnpm@11.28.10";
}

interface PortableInput {
  readonly policy: unknown;
  readonly policySchema: unknown;
  readonly repository: Repository;
  readonly workflowIdentity: Workflow;
  readonly calledWorkflowBlobSha: string;
  readonly controllerSource: Readonly<{
    repositoryId: number;
    repository: string;
    defaultBranchProtected: boolean;
    snapshotSha: string;
    workflowIsAncestor: boolean;
    workflowBlobSha: string;
  }>;
  readonly callerSha: string;
  readonly controllerSnapshotSha: string;
  readonly tree: readonly unknown[];
  readonly files: Readonly<Record<string, string>>;
}

function registeredPortableCaller(input: PortableInput): Mapping {
  const row = selectDocsCallerPolicy(input.policy, input.policySchema, input.repository);
  assert.ok(
    row.governance_ownership === "organization_owned" &&
      row.repository_lifecycle === "active" &&
      row.docs_role === "consumer" &&
      row.protocol_required === true &&
      row.admission_status === "admitted",
    "Ordinary Docs requires an active authenticated organization-owned consumer.",
  );
  assert.match(input.callerSha, SHA);
  assert.match(input.controllerSnapshotSha, SHA);
  const workflow = input.workflowIdentity;
  assert.ok(
    workflow.repository === CONTROLLER &&
      workflow.filePath === PORTABLE_DOCS_WORKFLOW &&
      SHA.test(workflow.sha) &&
      workflow.ref === `${CONTROLLER}/${PORTABLE_DOCS_WORKFLOW}@${workflow.sha}`,
    "Ordinary Docs executing workflow differs from its accepted immutable authority.",
  );
  const source = input.controllerSource;
  assert.ok(
    source.repositoryId === 1316243981 &&
      source.repository === CONTROLLER &&
      source.defaultBranchProtected &&
      source.snapshotSha === input.controllerSnapshotSha &&
      source.workflowIsAncestor &&
      SHA.test(source.workflowBlobSha) &&
      input.calledWorkflowBlobSha === source.workflowBlobSha,
    "Ordinary Docs source must be the exact qualified protected controller workflow.",
  );
  assert.equal(row.caller_workflow_path, PORTABLE_DOCS_CALLER);
  assert.equal(
    input.files[PORTABLE_DOCS_CALLER],
    portableDocsCaller(workflow.sha),
    "Ordinary Docs caller must be the exact inputless reviewed workflow.",
  );
  return row;
}

function boundFileDigests(
  input: PortableInput,
  profilePath: string,
): Readonly<Record<string, string>> {
  assert.ok(
    /^(?!\.(?:github|git)(?:\/|$))(?!node_modules(?:\/|$))(?!.*(?:^|\/)\.{1,2}(?:\/|$))[A-Za-z0-9._/-]+\.ya?ml$/u.test(
      profilePath,
    ),
    "Ordinary Docs profile must be one canonical local YAML path.",
  );
  const entries = new Map<string, Mapping>();
  for (const value of input.tree) {
    const entry = mapping(value, "Caller Git tree entry must be an object.");
    const path = text(entry.path, "Caller Git entry requires a path.");
    assert.ok(!entries.has(path), "Caller Git tree paths must be unique.");
    entries.set(path, entry);
  }
  const paths = ["package.json", "pnpm-lock.yaml", profilePath, PORTABLE_DOCS_CALLER];
  const digests: Record<string, string> = {};
  for (const path of paths) {
    const entry = entries.get(path);
    const source = input.files[path];
    assert.ok(
      entry?.type === "blob" && entry.mode === "100644" && typeof source === "string",
      `${path} must be one regular immutable caller file.`,
    );
    const bytes = Buffer.from(source, "utf8");
    const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
    assert.equal(entry.sha, blob, `${path} bytes differ from the caller Git blob.`);
    digests[path] = digest(source);
  }
  return digests;
}

function portableCoordinate(files: Readonly<Record<string, string>>): PortableDocsCoordinate {
  const manifest = mapping(
    parseJsonStrict(
      text(files["package.json"], "Manifest is required."),
      "consumer manifest",
      512 * 1024,
    ),
    "Consumer manifest must be an object.",
  );
  const version = text(
    mapping(manifest.devDependencies, "Portable Docs requires a devDependency.")[
      PORTABLE_DOCS_PACKAGE
    ],
    "Portable Docs requires one exact installed version.",
  );
  assert.match(version, STABLE_VERSION, "Portable Docs requires a qualified stable exact version.");
  for (const key of ["dependencies", "optionalDependencies", "peerDependencies"]) {
    if (manifest[key] !== undefined) {
      assert.equal(
        mapping(manifest[key], key)[PORTABLE_DOCS_PACKAGE],
        undefined,
        "Portable Docs must remain a development-only dependency.",
      );
    }
  }
  assert.match(
    text(manifest.packageManager, "Native pnpm identity is required."),
    /^pnpm@11\.(?:1[7-9]|[2-9][0-9]|[1-9][0-9]{2,})\.[0-9]+$/u,
  );
  const check = mapping(manifest.scripts, "Consumer scripts are required.")["docs:protocol:check"];
  assert.ok(
    typeof check === "string" && check.trim().length > 0,
    "The real repository semantic Docs check remains required.",
  );
  const lock = mapping(
    parsePnpmLockStrict(
      text(files["pnpm-lock.yaml"], "Native lock is required."),
      "consumer native lock",
      8 * 1024 * 1024,
    ),
    "Native lock must be an object.",
  );
  return portableLockCoordinate(lock, version);
}

function portableLockCoordinate(lock: Mapping, version: string): PortableDocsCoordinate {
  assert.equal(String(lock.lockfileVersion), "9.0", "Native pnpm lock must use version9.");
  const importer = mapping(
    mapping(lock.importers, "Native lock importers are required.")["."],
    "Native root importer is required.",
  );
  const root = mapping(
    mapping(importer.devDependencies, "Native devDependencies are required.")[
      PORTABLE_DOCS_PACKAGE
    ],
    "Native lock must contain the exact portable Docs root.",
  );
  assert.equal(root.specifier, version);
  assert.equal(
    root.version,
    version,
    "Portable Docs root cannot be a patch, alias or peer replacement.",
  );
  const coordinate = mapping(
    mapping(lock.packages, "Native package resolutions are required.")[
      `${PORTABLE_DOCS_PACKAGE}@${version}`
    ],
    "Native lock has no exact portable Docs resolution.",
  );
  const resolution = mapping(coordinate.resolution, "Native resolution is required.");
  assert.deepEqual(
    Object.keys(resolution),
    ["integrity"],
    "Portable Docs must resolve only by public-registry integrity.",
  );
  const integrity = text(resolution.integrity, "Portable Docs registry integrity is required.");
  assert.match(integrity, INTEGRITY);
  assert.ok(
    mapping(lock.snapshots, "Native package snapshots are required.")[
      `${PORTABLE_DOCS_PACKAGE}@${version}`
    ] !== undefined,
    "Native lock lacks the selected portable Docs snapshot.",
  );
  return { name: PORTABLE_DOCS_PACKAGE, version, integrity };
}

export function assertPortableInstallLock(source: string, expected: PortableDocsCoordinate): void {
  const lock = mapping(
    parsePnpmLockStrict(source, "isolated portable lock", 8 * 1024 * 1024),
    "Isolated portable lock must be an object.",
  );
  assert.deepEqual(
    portableLockCoordinate(lock, expected.version),
    expected,
    "Isolated installed Docs coordinate differs from the authorized native lock.",
  );
}

/** Exact local artifacts replace per-version fleet selection, never identity authority. */
export function authorizePortableDocs(input: PortableInput): PortableDocsAuthorization {
  const row = registeredPortableCaller(input);
  const profilePath = text(row.profile_path, "Ordinary Docs profile path is required.");
  const fileDigests = boundFileDigests(input, profilePath);
  const coordinate = portableCoordinate(input.files);
  return Object.freeze({
    schemaVersion: 1,
    qualificationProfile: "portable",
    repositoryId: input.repository.id,
    repository: input.repository.fullName,
    callerSha: input.callerSha,
    controllerSnapshotSha: input.controllerSnapshotSha,
    workflowIdentity: input.workflowIdentity,
    profilePath,
    coordinate,
    qualificationPackageManager: "pnpm@11.28.10",
    fileDigests,
  });
}

/** Exact npm deprecation is producer quarantine, separate from managed Cohort state. */
export function portableRegistryIdentity(
  metadata: unknown,
  expected: PortableDocsCoordinate,
): string {
  const value = mapping(metadata, "Portable registry metadata must be available.");
  assert.equal(value.name, expected.name);
  assert.equal(value.version, expected.version);
  assert.ok(
    value.deprecated === undefined || value.deprecated === "",
    "Portable artifact is deprecated/quarantined or has malformed deprecation metadata.",
  );
  const dist = mapping(value.dist, "Portable registry distribution must be available.");
  assert.equal(dist.integrity, expected.integrity, "Portable artifact registry SRI changed.");
  const attestations = mapping(
    dist.attestations,
    "Portable artifact requires registry provenance.",
  );
  assert.equal(
    attestations.url,
    `https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocs-protocol@${expected.version}`,
  );
  const engines = mapping(value.engines, "Portable artifact must declare its supported runtime.");
  assert.ok(
    typeof engines.node === "string" && engines.node.length > 0,
    "Portable artifact runtime contract is absent.",
  );
  return JSON.stringify({
    name: value.name,
    version: value.version,
    integrity: dist.integrity,
    attestation: attestations.url,
    node: engines.node,
    deprecated: value.deprecated ?? "",
  });
}

export interface PortablePublication {
  readonly name: string;
  readonly version: string;
  readonly integrity: string;
  readonly registry: "https://registry.npmjs.org/";
  readonly published_at: string;
  readonly provenance: {
    readonly source_repository: "agent-teams-ai/engineering-foundation";
    readonly source_repository_id: 1316243988;
    readonly source_workflow: ".github/workflows/release.yml";
    readonly source_commit: string;
    readonly workflow_run_id: number;
    readonly workflow_run_attempt: number;
    readonly registry_attestation_url: string;
    readonly workflow_run_url: string;
    readonly signature_verified: true;
    readonly reconciliation?: Readonly<{
      workflow_run_attempt: number;
      release_job_id: number;
    }>;
  };
}

/** Call only with the exact result of the existing cryptographic npm audit. */
export function portablePublicationFromAudit(
  expected: PortableDocsCoordinate,
  metadata: unknown,
  publishedAt: unknown,
  audited: unknown,
): PortablePublication {
  portableRegistryIdentity(metadata, expected);
  const proof = mapping(audited, "Verified portable npm audit entry is required.");
  assert.equal(proof.name, expected.name);
  assert.equal(proof.version, expected.version);
  assert.equal(proof.registry, "https://registry.npmjs.org/");
  assert.ok(Array.isArray(proof.attestationBundles), "Verified provenance bundles are required.");
  const bundles = proof.attestationBundles
    .map((item: unknown) => mapping(item, "Invalid attestation bundle."))
    .filter((item: Mapping) => item.predicateType === "https://slsa.dev/provenance/v1");
  assert.equal(bundles.length, 1, "Exactly one verified SLSA provenance bundle is required.");
  const envelope = mapping(
    mapping(bundles[0]!.bundle, "Missing provenance bundle.").dsseEnvelope,
    "Missing provenance envelope.",
  );
  const statement = mapping(
    parseJsonStrict(
      Buffer.from(text(envelope.payload, "Missing signed payload."), "base64").toString("utf8"),
      "verified provenance statement",
      2 * 1024 * 1024,
    ),
    "Invalid provenance statement.",
  );
  const predicate = mapping(statement.predicate, "Missing SLSA predicate.");
  const build = mapping(predicate.buildDefinition, "Missing SLSA build identity.");
  const workflow = mapping(
    mapping(build.externalParameters, "Missing build parameters.").workflow,
    "Missing producer workflow.",
  );
  assert.equal(workflow.repository, "https://github.com/agent-teams-ai/engineering-foundation");
  assert.equal(workflow.path, ".github/workflows/release.yml");
  assert.ok(Array.isArray(build.resolvedDependencies), "Missing provenance source dependency.");
  const sources = build.resolvedDependencies
    .map((item: unknown) => mapping(item, "Invalid source dependency."))
    .map((item: Mapping) => mapping(item.digest, "Invalid source digest."))
    .filter((item: Mapping) => item.gitCommit !== undefined);
  assert.equal(sources.length, 1, "Provenance source commit must be unambiguous.");
  const sourceCommit = text(sources[0]!.gitCommit, "Missing provenance source commit.");
  assert.match(sourceCommit, SHA);
  const invocation = text(
    mapping(
      mapping(predicate.runDetails, "Missing provenance run.").metadata,
      "Missing run metadata.",
    ).invocationId,
    "Missing producer invocation.",
  );
  const match =
    /^https:\/\/github\.com\/agent-teams-ai\/engineering-foundation\/actions\/runs\/([1-9][0-9]*)\/attempts\/([1-9][0-9]*)$/u.exec(
      invocation,
    );
  assert.ok(match !== null, "Provenance must bind the exact producer run and original attempt.");
  const runId = Number(match[1]);
  const attempt = Number(match[2]);
  assert.ok(Number.isSafeInteger(runId) && Number.isSafeInteger(attempt));
  const publication = text(publishedAt, "Exact registry publication time is required.");
  assert.ok(Number.isFinite(Date.parse(publication)), "Invalid registry publication time.");
  return {
    ...expected,
    registry: "https://registry.npmjs.org/",
    published_at: publication,
    provenance: {
      source_repository: "agent-teams-ai/engineering-foundation",
      source_repository_id: 1316243988,
      source_workflow: ".github/workflows/release.yml",
      source_commit: sourceCommit,
      workflow_run_id: runId,
      workflow_run_attempt: attempt,
      registry_attestation_url: `https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocs-protocol@${expected.version}`,
      workflow_run_url: `https://github.com/agent-teams-ai/engineering-foundation/actions/runs/${runId}`,
      signature_verified: true,
    },
  };
}

/** The producer owns required public portable E2E within its release job. */
export function portableReleaseJob(
  publication: PortablePublication,
  attempt: number,
  jobs: unknown,
): number {
  assert.ok(
    Number.isSafeInteger(attempt) && attempt >= publication.provenance.workflow_run_attempt,
  );
  assert.ok(Array.isArray(jobs), "A complete producer attempt job census is required.");
  const matches = jobs
    .map((item: unknown) => mapping(item, "Invalid producer job."))
    .filter((job: Mapping) => job.name === "release");
  assert.equal(matches.length, 1, "Producer qualification requires exactly one release job.");
  const job = matches[0]!;
  assert.ok(typeof job.id === "number" && Number.isSafeInteger(job.id) && job.id > 0);
  assert.ok(
    job.run_id === publication.provenance.workflow_run_id &&
      job.run_attempt === attempt &&
      job.head_sha === publication.provenance.source_commit &&
      job.status === "completed" &&
      job.conclusion === "success" &&
      job.html_url === `${publication.provenance.workflow_run_url}/job/${job.id}`,
    "Producer qualification job does not bind the actual successful source/run/attempt.",
  );
  assert.ok(Array.isArray(job.steps), "Producer qualification requires actual steps.");
  const publicationSteps = job.steps
    .map((item: unknown) => mapping(item, "Invalid release step."))
    .filter(
      (step: Mapping) =>
        typeof step.name === "string" && /^Run changesets\/action@[a-f0-9]{40}$/u.test(step.name),
    );
  assert.equal(
    publicationSteps.length,
    1,
    "Producer release must execute its publication/qualification step.",
  );
  assert.ok(
    publicationSteps[0]!.status === "completed" && publicationSteps[0]!.conclusion === "success",
    "Producer publication/portable qualification was skipped or unsuccessful.",
  );
  return job.id;
}

export interface PortableArtifactAdapters {
  npmView(specifier: string): Promise<unknown>;
  npmTimes(name: string): Promise<unknown>;
  verifySignatures(packages: readonly PortableDocsCoordinate[]): Promise<unknown>;
  getWorkflowRun(repository: string, runId: number, attempt: number): Promise<unknown>;
  getLatestWorkflowRun(repository: string, runId: number): Promise<unknown>;
  getWorkflowAttemptJobs(
    repository: string,
    runId: number,
    attempt: number,
  ): Promise<readonly unknown[]>;
  isCommitAncestor(repository: string, revision: string, descendant: string): Promise<boolean>;
  getRepositoryTree(repository: string, revision: string): Promise<unknown>;
  readRepositoryFile(
    repository: string,
    path: string,
    revision: string,
  ): Promise<Uint8Array | string>;
  verifyPackage(publication: PortablePublication, audit: unknown): Promise<void>;
}

export interface PortableArtifactProof {
  readonly publication: PortablePublication;
  readonly qualificationAttempt: number;
  readonly releaseJobId: number;
  readonly registryIdentity: string;
}

function producerSourceEntries(treeValue: unknown): ReadonlyMap<string, Mapping> {
  const tree = mapping(treeValue, "Producer source tree is unavailable.");
  assert.equal(tree.truncated, false, "Producer source tree must be complete.");
  assert.ok(Array.isArray(tree.tree), "Producer source entries are absent.");
  const entries = new Map<string, Mapping>();
  for (const value of tree.tree) {
    const entry = mapping(value, "Invalid producer source entry.");
    const path = text(entry.path, "Producer source entry requires a path.");
    assert.ok(!entries.has(path), "Producer source paths must be unique.");
    entries.set(path, entry);
  }
  return entries;
}

export function assertProducerPublishBranch(
  treeValue: unknown,
  steps: readonly Mapping[],
  publisher: Mapping,
): Readonly<{ checkoutAction: string; entries: ReadonlyMap<string, Mapping> }> {
  assert.equal(
    publisher.uses,
    PORTABLE_PRODUCER_ACTION,
    "The producer publication action must retain its reviewed execution contract.",
  );
  const inputs = mapping(publisher.with, "Producer publish inputs are absent.");
  assert.ok(
    inputs.cwd === undefined || inputs.cwd === ".",
    "Producer publication must read changesets from the immutable source root.",
  );
  const checkouts = steps.filter(
    (step) => typeof step.uses === "string" && step.uses.startsWith("actions/checkout@"),
  );
  assert.equal(checkouts.length, 1, "Producer publication requires one source checkout.");
  const checkout = checkouts[0]!;
  assert.ok(
    /^actions\/checkout@[a-f0-9]{40}$/u.test(String(checkout.uses)) &&
      steps.indexOf(checkout) < steps.indexOf(publisher),
    "Producer checkout must precede publication and use an immutable action.",
  );
  const checkoutInputs = mapping(checkout.with ?? {}, "Invalid producer checkout inputs.");
  for (const key of ["repository", "ref", "path"]) {
    assert.equal(
      checkoutInputs[key],
      undefined,
      "Producer checkout must retain the original workflow source and root.",
    );
  }
  const entries = producerSourceEntries(treeValue);
  const changesets: string[] = [];
  for (const [path, entry] of entries) {
    if (path === ".changeset") {
      assert.ok(
        entry.type === "tree" && entry.mode === "040000",
        "Changesets root must be a directory.",
      );
    } else if (path.startsWith(".changeset/")) {
      assert.ok(
        entry.type === "blob" && entry.mode === "100644",
        "Changesets configuration must retain regular immutable files.",
      );
      changesets.push(path);
    }
  }
  assert.ok(entries.has(".changeset"), "Producer changesets directory is absent.");
  assert.deepEqual(
    changesets.toSorted(),
    [".changeset/README.md", ".changeset/config.json"],
    "Pending changesets or prerelease state can select a successful non-publication branch.",
  );
  return { checkoutAction: String(checkout.uses), entries };
}

function producerExecution(workflow: Mapping): Mapping {
  const release = mapping(
    mapping(workflow.jobs, "Producer jobs are absent.").release,
    "Producer release role is absent.",
  );
  assert.ok(Array.isArray(release.steps), "Producer release steps are absent.");
  const steps = release.steps.map((value: unknown) => mapping(value, "Invalid producer step."));
  const publisher = steps.findIndex((step) => step.uses === PORTABLE_PRODUCER_ACTION);
  assert.ok(publisher >= 0, "Reviewed producer publication step is absent.");
  return {
    defaults: workflow.defaults,
    environment: workflow.env,
    runner: release["runs-on"],
    container: release.container,
    services: release.services,
    releaseDefaults: release.defaults,
    releaseEnvironment: release.env,
    permissions: release.permissions,
    steps: steps.slice(0, publisher + 1),
  };
}

export async function verifyProducerExecutionContract(
  input: Readonly<{
    repository: string;
    entries: ReadonlyMap<string, Mapping>;
    workflow: Mapping;
    manifest: Mapping;
    authority: Mapping;
    publishCommand: string;
  }>,
  adapters: PortableArtifactAdapters,
): Promise<void> {
  const profile = input.publishCommand === "node tools/release-profile.mts publish";
  assert.ok(
    profile || input.publishCommand === "pnpm release:publish",
    "Unknown producer publication route.",
  );
  const contracts = new Set<string>([
    ...PRODUCER_QUALIFICATION_CONTRACT,
    ...(profile ? PROFILE_PRODUCER_CONTRACT : []),
  ]);
  const baselines = profile
    ? [PROFILE_PRODUCER_BASELINE, PROFILE_PRODUCER_SUCCESSOR, PROFILE_PRODUCER_WINDOWS_PROJECTION]
    : [PORTABLE_PRODUCER_BASELINE];
  const candidates = await Promise.all(
    baselines.map(async (revision) => {
      const tree = await adapters.getRepositoryTree(input.repository, revision);
      const entries = producerSourceEntries(tree);
      for (const path of contracts) {
        const entry = entries.get(path);
        assert.ok(
          entry?.type === "blob" &&
            entry.mode === "100644" &&
            typeof entry.sha === "string" &&
            SHA.test(entry.sha),
          `${path} baseline contract is unavailable.`,
        );
      }
      return { revision, tree, entries };
    }),
  );
  const matches = candidates.filter((candidate) =>
    [...contracts].every((path) => {
      const actual = input.entries.get(path);
      const expected = candidate.entries.get(path)!;
      return actual?.type === "blob" && actual.mode === "100644" && actual.sha === expected.sha;
    }),
  );
  assert.equal(
    matches.length,
    1,
    "Producer invocation/eligibility must match one complete reviewed contract; mixed or changed contracts are refused.",
  );
  const selected = matches[0]!;
  const baseline = selected.revision;
  const paths = [
    "package.json",
    ".github/workflows/release.yml",
    "architecture/foundation/open-source-docs-release.json",
  ];
  const sources = await Promise.all(
    paths.map(async (path) =>
      Buffer.from(await adapters.readRepositoryFile(input.repository, path, baseline)).toString(
        "utf8",
      ),
    ),
  );
  const manifest = mapping(
    parseJsonStrict(
      text(sources[0], "Baseline manifest is absent."),
      "producer baseline manifest",
      512 * 1024,
    ),
    "Invalid baseline manifest.",
  );
  const workflow = mapping(
    parseYamlStrict(
      text(sources[1], "Baseline workflow is absent."),
      "producer baseline workflow",
      512 * 1024,
    ),
    "Invalid baseline workflow.",
  );
  const authority = mapping(
    parseJsonStrict(
      text(sources[2], "Baseline authority is absent."),
      "producer baseline authority",
      512 * 1024,
    ),
    "Invalid baseline authority.",
  );
  const execution = producerExecution(workflow);
  assert.deepEqual(
    producerExecution(input.workflow),
    execution,
    "Producer source execution differs from its reviewed release mechanism.",
  );
  const steps = execution.steps;
  assert.ok(Array.isArray(steps));
  const sourceSteps = steps.map((value: unknown) => mapping(value, "Invalid baseline step."));
  assertProducerPublishBranch(selected.tree, sourceSteps, sourceSteps.at(-1)!);
  const currentScripts = mapping(input.manifest.scripts, "Producer scripts are absent.");
  const originalScripts = mapping(manifest.scripts, "Baseline producer scripts are absent.");
  for (const name of ["release:publish", "public-docs-release:e2e"]) {
    for (const prefix of ["", "pre", "post"]) {
      assert.equal(
        currentScripts[`${prefix}${name}`],
        originalScripts[`${prefix}${name}`],
        "Producer qualification script differs from its reviewed invocation.",
      );
    }
  }
  for (const key of ["source", "qualifiedPackageManagers"]) {
    assert.deepEqual(
      input.authority[key],
      authority[key],
      "Producer qualification identity or install profiles changed.",
    );
  }
}

/** The producer owns qualification once; consumers reuse its exact signed release. */
export async function verifyPortableArtifact(
  coordinate: PortableDocsCoordinate,
  adapters: PortableArtifactAdapters,
): Promise<PortableArtifactProof> {
  const specifier = `${coordinate.name}@${coordinate.version}`;
  const [metadata, times, audit] = await Promise.all([
    adapters.npmView(specifier),
    adapters.npmTimes(coordinate.name),
    adapters.verifySignatures([coordinate]),
  ]);
  const registryIdentity = portableRegistryIdentity(metadata, coordinate);
  assert.ok(Array.isArray(audit), "Cryptographic npm audit must return its verified entries.");
  const matches = audit.filter((value: unknown) => {
    const entry = mapping(value, "Malformed verified npm entry.");
    return entry.name === coordinate.name && entry.version === coordinate.version;
  });
  assert.equal(matches.length, 1, "The exact portable artifact needs one verified npm entry.");
  let publication = portablePublicationFromAudit(
    coordinate,
    metadata,
    mapping(times, "Registry publication times are required.")[coordinate.version],
    matches[0],
  );
  const origin = publication.provenance;
  const originalRun = mapping(
    await adapters.getWorkflowRun(
      origin.source_repository,
      origin.workflow_run_id,
      origin.workflow_run_attempt,
    ),
    "Original producer attempt is unavailable.",
  );
  let attempt = origin.workflow_run_attempt;
  if (originalRun.conclusion !== "success") {
    const latest = mapping(
      await adapters.getLatestWorkflowRun(origin.source_repository, origin.workflow_run_id),
      "Producer reconciliation is unavailable.",
    );
    assert.ok(
      Number.isSafeInteger(latest.run_attempt) && Number(latest.run_attempt) > attempt,
      "Unsuccessful publication needs a later successful exact-source reconciliation.",
    );
    attempt = Number(latest.run_attempt);
  }
  const jobs = await adapters.getWorkflowAttemptJobs(
    origin.source_repository,
    origin.workflow_run_id,
    attempt,
  );
  const releaseJobId = portableReleaseJob(publication, attempt, jobs);
  if (attempt !== origin.workflow_run_attempt) {
    publication = {
      ...publication,
      provenance: {
        ...origin,
        reconciliation: { workflow_run_attempt: attempt, release_job_id: releaseJobId },
      },
    };
  }
  // Retain the cryptographic, registry, protected-source and exact original/run
  // verifier. Failed attempts and provenance are never rewritten into success.
  await adapters.verifyPackage(publication, matches[0]);
  assert.ok(
    await adapters.isCommitAncestor(
      origin.source_repository,
      PORTABLE_PRODUCER_BASELINE,
      origin.source_commit,
    ),
    "Portable package predates the accepted public release qualification contract.",
  );
  const paths = [
    "package.json",
    "packages/docs-protocol/package.json",
    "packages/docs-protocol-mcp/package.json",
    "architecture/foundation/open-source-docs-release.json",
  ];
  const sources = await Promise.all(
    paths.map(async (path) =>
      mapping(
        parseJsonStrict(
          Buffer.from(
            await adapters.readRepositoryFile(origin.source_repository, path, origin.source_commit),
          ).toString("utf8"),
          `producer ${path}`,
          512 * 1024,
        ),
        `Producer ${path} is invalid.`,
      ),
    ),
  );
  const workflow = mapping(
    parseYamlStrict(
      Buffer.from(
        await adapters.readRepositoryFile(
          origin.source_repository,
          origin.source_workflow,
          origin.source_commit,
        ),
      ).toString("utf8"),
      "producer release workflow",
      512 * 1024,
    ),
    "Producer release workflow is invalid.",
  );
  const steps = mapping(
    mapping(workflow.jobs, "Producer jobs are absent.").release,
    "Producer release role is absent.",
  ).steps;
  assert.ok(Array.isArray(steps), "Producer release steps are absent.");
  const sourceSteps = steps.map((value: unknown) =>
    mapping(value, "Invalid producer workflow step."),
  );
  const calls = sourceSteps.filter(
    (step: Mapping) =>
      typeof step.uses === "string" && /^changesets\/action@[a-f0-9]{40}$/u.test(step.uses),
  );
  assert.equal(
    calls.length,
    1,
    "The source must declare exactly one immutable producer publication step.",
  );
  const publisher = calls[0]!;
  const { checkoutAction, entries } = assertProducerPublishBranch(
    await adapters.getRepositoryTree(origin.source_repository, origin.source_commit),
    sourceSteps,
    publisher,
  );
  const publishCommand = text(
    mapping(publisher.with, "Producer publish inputs are absent.").publish,
    "Producer publication command is absent.",
  );
  assert.ok(
    (publisher["continue-on-error"] === undefined || publisher["continue-on-error"] === false) &&
      ["pnpm release:publish", "node tools/release-profile.mts publish"].includes(publishCommand),
    "The source producer step does not execute its accepted ordered release route.",
  );
  const releaseJobs = jobs
    .map((value: unknown) => mapping(value, "Invalid producer job."))
    .filter((job: Mapping) => job.id === releaseJobId);
  const executed = releaseJobs[0]!.steps;
  assert.ok(Array.isArray(executed), "Producer execution steps are absent.");
  const executionSteps: readonly Mapping[] = executed.map((value: unknown) =>
    mapping(value, "Invalid producer execution step."),
  );
  for (const action of [checkoutAction, String(publisher.uses)]) {
    const matching: Mapping[] = executionSteps.filter((step) => step.name === `Run ${action}`);
    assert.equal(matching.length, 1, "Producer execution must identify one exact source action.");
    const step = mapping(matching[0], "Invalid producer execution step.");
    assert.ok(
      step.status === "completed" && step.conclusion === "success",
      "Producer source checkout/publication was skipped or unsuccessful.",
    );
  }
  await verifyProducerExecutionContract(
    {
      repository: origin.source_repository,
      entries,
      workflow,
      manifest: sources[0]!,
      authority: sources[3]!,
      publishCommand,
    },
    adapters,
  );
  assert.equal(sources[1]!.name, coordinate.name);
  assert.equal(sources[1]!.version, coordinate.version);
  assert.equal(sources[2]!.name, "@agent-teams/docs-protocol-mcp");
  for (const manifest of [sources[1]!, sources[2]!]) {
    assert.ok(
      manifest.private === undefined || manifest.private === false,
      "The producer qualification target must retain both public Docs packages.",
    );
  }
  assert.match(
    text(sources[2]!.version, "Producer MCP target is absent."),
    STABLE_VERSION,
    "The producer public pair must be stable so release qualification cannot skip it.",
  );
  const authority = sources[3]!;
  assert.equal(authority.schemaVersion, 1);
  assert.equal(authority.registry, "https://registry.npmjs.org/");
  const names = Object.values(
    mapping(authority.packages, "Public Docs qualification targets are absent."),
  )
    .map((value) =>
      text(
        mapping(value, "Invalid public Docs target.").name,
        "Public Docs target name is absent.",
      ),
    )
    .toSorted();
  assert.deepEqual(
    names,
    [coordinate.name, "@agent-teams/docs-protocol-mcp"].toSorted(),
    "The actual source qualification must target the selected public Docs pair.",
  );
  assert.equal(
    portableRegistryIdentity(await adapters.npmView(specifier), coordinate),
    registryIdentity,
    "Portable registry identity changed during producer qualification verification.",
  );
  return Object.freeze({
    publication,
    qualificationAttempt: attempt,
    releaseJobId,
    registryIdentity,
  });
}

export function assertPortableCheckResult(value: unknown): void {
  const envelope = mapping(value, "The released Docs CLI must return its real result.");
  assert.equal(envelope.schemaVersion, 2);
  assert.deepEqual(envelope.protocol, { id: "agent-teams.docs-protocol", version: 1 });
  assert.equal(envelope.command, "docs.check");
  assert.equal(envelope.outcome, "success", "The real portable Docs check did not succeed.");
  const result = mapping(envelope.result, "Portable check result is missing.");
  assert.ok(
    result.kind === "check" && result.valid === true && result.catalogStatus === "complete",
    "Portable validation requires a complete valid catalog.",
  );
  assert.ok(Number.isSafeInteger(result.documents) && Number(result.documents) >= 0);
  assert.ok(
    Array.isArray(envelope.diagnostics) &&
      envelope.diagnostics.every(
        (diagnostic: unknown) =>
          mapping(diagnostic, "Malformed Docs diagnostic.").severity !== "error",
      ),
    "Portable validation returned an error diagnostic.",
  );
}

interface PortableAdmissionInput {
  readonly repository: Repository;
  readonly revision: string;
  readonly integrationId: number;
  readonly workflowId: number;
  readonly caller: string;
  readonly check: unknown;
  readonly run: unknown;
  readonly jobs: readonly unknown[];
  readonly controller: Readonly<{
    repositoryId: number;
    repository: string;
    protected: boolean;
    workflowIsAncestor: boolean;
    calledSource: string;
    currentSource: string;
  }>;
}

interface PortableExecution {
  readonly check: unknown;
  readonly run: unknown;
}

/** Check names are shared by nested workflows; select identity before verifying success. */
export function selectPortableAdmissionExecution(
  input: Pick<PortableAdmissionInput, "repository" | "revision" | "workflowId">,
  executions: readonly PortableExecution[],
): PortableExecution {
  let selected: PortableExecution | undefined;
  let latestCheckId = 0;
  for (const execution of executions) {
    const check = mapping(execution.check, "Ordinary candidate check is absent.");
    const run = mapping(execution.run, "Ordinary candidate execution is absent.");
    const repository = mapping(run.repository, "Ordinary candidate repository is absent.");
    if (
      run.workflow_id === input.workflowId &&
      run.path === PORTABLE_DOCS_CALLER &&
      run.event === "push" &&
      run.head_sha === input.revision &&
      run.head_branch === input.repository.defaultBranch &&
      repository.id === input.repository.id &&
      repository.full_name === input.repository.fullName
    ) {
      assert.ok(Number.isSafeInteger(check.id) && Number(check.id) > 0);
      if (Number(check.id) > latestCheckId) {
        selected = execution;
        latestCheckId = Number(check.id);
      }
    }
  }
  assert.ok(selected !== undefined, "Current ordinary canonical push execution is absent.");
  return selected;
}

/** Current ordinary success is observed independently of historical managed receipts. */
export function verifyPortableAdmissionExecution(input: PortableAdmissionInput): void {
  const workflowSha = portableCallerRevision(input.caller);
  assert.ok(workflowSha !== undefined, "Current admission is not an explicit ordinary caller.");
  assert.match(input.revision, SHA);
  const controller = input.controller;
  assert.ok(
    controller.repositoryId === 1316243981 &&
      controller.repository === CONTROLLER &&
      controller.protected &&
      controller.workflowIsAncestor &&
      controller.calledSource.length > 0 &&
      controller.calledSource === controller.currentSource,
    "Current ordinary caller is not bound to the qualified protected source.",
  );
  const check = mapping(input.check, "Ordinary required check is absent.");
  const run = mapping(input.run, "Ordinary workflow execution is absent.");
  assert.ok(
    Number.isSafeInteger(check.id) &&
      Number(check.id) > 0 &&
      check.name === PORTABLE_DOCS_CONTEXT &&
      check.head_sha === input.revision &&
      check.status === "completed" &&
      check.conclusion === "success" &&
      mapping(check.app, "Ordinary check app is absent.").id === input.integrationId,
    "Ordinary required check does not bind exact repository revision/context/app/success.",
  );
  assert.ok(
    Number.isSafeInteger(run.id) &&
      Number(run.id) > 0 &&
      Number.isSafeInteger(run.run_attempt) &&
      Number(run.run_attempt) > 0 &&
      run.workflow_id === input.workflowId &&
      run.head_sha === input.revision &&
      run.head_branch === input.repository.defaultBranch &&
      run.event === "push" &&
      run.path === PORTABLE_DOCS_CALLER &&
      run.status === "completed" &&
      run.conclusion === "success" &&
      run.html_url ===
        `https://github.com/${input.repository.fullName}/actions/runs/${Number(run.id)}`,
    "Ordinary execution is not one successful exact default-branch push.",
  );
  const repository = mapping(run.repository, "Ordinary run repository is absent.");
  assert.ok(
    repository.id === input.repository.id && repository.full_name === input.repository.fullName,
  );
  assert.ok(Array.isArray(run.referenced_workflows) && run.referenced_workflows.length === 1);
  const reference = mapping(run.referenced_workflows[0], "Ordinary source reference is absent.");
  assert.ok(
    reference.sha === workflowSha &&
      reference.path === `${CONTROLLER}/${PORTABLE_DOCS_WORKFLOW}@${workflowSha}`,
    "Ordinary run executed a different reusable source.",
  );
  const required: Readonly<Record<string, readonly string[]>> = {
    "trusted-authorize": [
      "Resolve trusted controller snapshot and called-workflow identity",
      "Authorize exact consumer snapshot without executing consumer code",
    ],
    "trusted-structural": [
      "Bind checkout bytes to central authorization",
      "Confirm current controller authority stayed stable through structural validation",
    ],
    "trusted-qualification": [
      "Verify portable native lock and producer qualification",
      "Run released portable Docs validation without credentials",
      "Confirm current controller authority stayed stable through qualification",
    ],
    "docs-protocol-check": [
      "Install consumer dependencies in the untrusted context",
      "Run repository semantic documentation gate",
    ],
  };
  const jobs = input.jobs.map((value) => mapping(value, "Ordinary job is invalid."));
  assert.ok(
    jobs.length === 4 && new Set(jobs.map((job) => job.id)).size === 4,
    "Ordinary execution must retain the four distinct capability jobs.",
  );
  for (const [role, steps] of Object.entries(required)) {
    const matches = jobs.filter((job) => job.name === `docs-protocol / ${role}`);
    assert.equal(matches.length, 1, `Ordinary ${role} is missing or ambiguous.`);
    const job = matches[0]!;
    const url = `https://github.com/${input.repository.fullName}/actions/runs/${Number(run.id)}/job/${Number(job.id)}`;
    assert.ok(
      Number.isSafeInteger(job.id) &&
        Number(job.id) > 0 &&
        job.run_id === run.id &&
        job.run_attempt === run.run_attempt &&
        job.head_sha === input.revision &&
        job.html_url === url &&
        job.status === "completed" &&
        job.conclusion === "success",
      `Ordinary ${role} does not bind the actual successful attempt.`,
    );
    assert.ok(Array.isArray(job.steps), `Ordinary ${role} has no actual steps.`);
    for (const name of steps) {
      const selected = job.steps
        .map((value: unknown) => mapping(value, "Ordinary execution step is invalid."))
        .filter((step: Mapping) => step.name === name);
      assert.ok(
        selected.length === 1 &&
          selected[0]!.status === "completed" &&
          selected[0]!.conclusion === "success",
        `Ordinary required step did not actually succeed: ${name}.`,
      );
    }
    if (role === "docs-protocol-check") {
      assert.ok(
        check.id === job.id && check.html_url === url,
        "Ordinary semantic job differs from the required check.",
      );
    }
  }
}
