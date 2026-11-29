// One-use A1 assembly from one completed published acquisition; never a qualifier.
// Reconstructed after the local-only helper became unavailable; this source needs fresh review.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

interface FileBinding { path: string; bytes: number; sha256: string; url?: string; }
interface SourceBinding extends FileBinding { blob: string; }
interface Acquisition {
  status: string; actualReleaseCommit: string; completedAt: string;
  owner: { repository: string; revision: string; tree: string; scriptsTree: string; sources: SourceBinding[] };
  runtime: { node: string; pnpm: string; npm: string; platform: string; architecture: string };
  source: { name: string; bytes: number; sha256: string };
  verificationScope: Record<string, boolean>; files: FileBinding[];
}
interface PackageEntry {
  name: string; version: string; role: "direct" | "transitive"; integrity: string;
  registry: string; published_at: string;
  provenance: { source_repository: string; source_repository_id: number; source_workflow: string;
    source_commit: string; workflow_run_id: number; workflow_run_attempt: number;
    registry_attestation_url: string; workflow_run_url: string; signature_verified: boolean };
}
interface PackageManifest { name: string; version: string; dependencies?: Record<string, string>; }
interface ClosureAuthority {
  schema_version: number; domain: string; package_manager: string; lockfile_version: string;
  package_count: number; projection_path: string; digest: string;
}
interface Registry {
  cohorts: { cohort_id: string; [key: string]: unknown }[];
  events: { sequence: number; event_digest: string; [key: string]: unknown }[];
  [key: string]: unknown;
}
interface PolicyOwner {
  DOCS_COHORT_V2_PACKAGES: { name: string; role: string }[];
  DOCS_COHORT_V2_DEPENDENCY_EDGES: { from: string; to: string }[];
  docsRuntimeClosureV2Evidence(lock: unknown, packages: PackageEntry[]): { source: string; authority: ClosureAuthority };
  cohortRecordDigest(record: unknown): string;
  cohortEventDigest(event: unknown): string;
  validateDocsQualifiedCohorts(registry: unknown, schema: unknown): unknown;
  assertDocsCohortAppendOnly(previous: unknown, current: unknown): void;
}
interface WorkflowBinding { repository: string; repository_id: number; path: string; revision: string; blob_sha: string; }
interface EvidenceOwner { renderCallerWorkflowTemplate(content: Buffer, workflow: WorkflowBinding): Buffer; }
interface RuntimeOwner {
  docsCohortV3Runtime(identity: unknown): { selectedLane: string; node: string; pnpm: string;
    qualificationRuntime: { nodeVersion: string; pnpmVersion: string; platform: string; architecture: string } };
}
interface PublishedPolicy {
  schemaVersion: number; policyId: string; policyVersion: string; sourceDigest: string;
  managedCandidate: { cohortSchema: number; consumerIntegrationProfile: number; managedState: number;
    qualificationReceipt: number; runtimeLane: string };
  managedRuntime: { pnpm: string; lanes: Record<string, { node: string;
    qualificationRuntime: { nodeVersion: string; pnpmVersion: string; platform: string; architecture: string } }> };
}

const [checkoutArg, selectedMain, acquiredArg] = process.argv.slice(2);
assert(checkoutArg && selectedMain && acquiredArg, "Required: clean Central checkout, exact selected main, verified acquired directory.");
assert.equal(selectedMain, "1abb3d62e359b93920360b664bbcc43975954ca1");
assert.equal(process.version, "v26.12.1"); assert.equal(process.platform, "linux"); assert.equal(process.arch, "x64");
const checkout = realpathSync(resolve(checkoutArg)), acquired = realpathSync(resolve(acquiredArg));
assert.equal(realpathSync(process.cwd()), checkout, "The imported owner has cwd-relative community-file reads.");
const sha256 = (bytes: string | Uint8Array): string => "sha256:" + createHash("sha256").update(bytes).digest("hex");
const json = (value: unknown): string => JSON.stringify(value, null, 2) + "\n";
const parse = <T>(bytes: Buffer): T => {
  const source = bytes.toString("utf8"); assert(Buffer.from(source, "utf8").equals(bytes));
  return JSON.parse(source) as T;
};
const gitBytes = (...args: string[]): Buffer => execFileSync("git", args, { cwd: checkout, maxBuffer: 16 * 1024 * 1024 });
const git = (...args: string[]): string => gitBytes(...args).toString("utf8").trimEnd();
function assertFreshOwner(): void {
  assert(["https://github.com/agent-teams-ai/.github", "https://github.com/agent-teams-ai/.github.git"].includes(git("remote", "get-url", "origin")));
  assert.equal(git("status", "--porcelain"), "");
  assert.equal(git("rev-parse", "HEAD"), selectedMain); assert.equal(git("rev-parse", "origin/main"), selectedMain);
  assert.equal(git("ls-remote", "origin", "refs/heads/main").split(/\s/u)[0], selectedMain);
}
assertFreshOwner();
const acquiredManifestBytes = readFileSync(join(acquired, "acquisition-manifest.json"));
const acquisition = parse<Acquisition>(acquiredManifestBytes);
assert.equal(acquisition.status, "acquired-not-qualified");
assert.equal(acquisition.actualReleaseCommit, "9285758e4bfb0bec9e67d8577162a34c158ef3ca");
assert.deepEqual(acquisition.source, { name: "acquire-runtime-token-v3.ts", bytes: 12377,
  sha256: "sha256:9aef08b6b412cf5c345bf02c5a22e2c29e761dfb077006d1958b92d5d8079961" });
assert.equal(acquisition.runtime.node, "26.12.1"); assert.equal(acquisition.runtime.pnpm, "11.20.0");
assert.equal(acquisition.runtime.npm, "11.19.0"); assert.equal(acquisition.runtime.platform, "linux");
assert.equal(acquisition.runtime.architecture, "x64");
assert.deepEqual(acquisition.verificationScope, { signaturesAndTarballIntegrity: true, freshRuntimeClosure: true,
  liveGitHubSourceProvenance: false, hostedQualification: false, consumerCanary: false });
assert.equal(acquisition.owner.repository, "agent-teams-ai/.github");
assert.equal(acquisition.owner.revision, selectedMain);
assert.equal(acquisition.owner.tree, git("rev-parse", selectedMain + "^{tree}"));
assert.equal(acquisition.owner.scriptsTree, git("rev-parse", selectedMain + ":scripts"));
const ownerPaths = ["scripts/verify-docs-cohort-evidence.mjs", "scripts/docs-cohort-policy.mjs",
  "scripts/docs-managed-runtime-policy.ts", "governance/docs-qualified-cohorts.schema.json", "package.json", "pnpm-lock.yaml"];
assert.deepEqual(acquisition.owner.sources.map(({ path }) => path).toSorted(), ownerPaths.toSorted());
function assertOwnerBytes(): void {
  for (const binding of acquisition.owner.sources) {
    assert.equal(git("ls-tree", selectedMain!, "--", binding.path), "100644 blob " + binding.blob + "\t" + binding.path);
    const bytes = readFileSync(join(checkout, binding.path));
    assert(bytes.equals(gitBytes("show", selectedMain + ":" + binding.path)));
    assert.equal(bytes.length, binding.bytes); assert.equal(sha256(bytes), binding.sha256);
  }
}
assertOwnerBytes();
const coordinates = [
  ["repository-mutation", "0.5.2", "transitive"], ["document-authoring", "0.3.9", "transitive"],
  ["docs-protocol", "0.7.0", "direct"], ["docs-protocol-agent-teams", "0.9.0", "direct"],
  ["engineering-foundation", "4.2.0", "direct"],
] as const;
const expectedCaptures = coordinates.flatMap(([name, version]) =>
  [".metadata.json", ".packument.json", ".attestations.json", ".tgz", ".package.json"].map((suffix) => name + "-" + version + suffix));
expectedCaptures.push("verified-signatures.json", "runtime-closure.json", "runtime-closure-authority.json", "packages.json");
assert.equal(expectedCaptures.length, 29);
assert.deepEqual(acquisition.files.map(({ path }) => path).toSorted(), expectedCaptures.toSorted());
assert.deepEqual(readdirSync(acquired).toSorted(), [...expectedCaptures, "acquisition-manifest.json"].toSorted());
const captures = new Map<string, Buffer>();
for (const binding of acquisition.files) {
  const path = join(acquired, binding.path); assert(lstatSync(path).isFile());
  const bytes = readFileSync(path);
  assert.equal(bytes.length, binding.bytes); assert.equal(sha256(bytes), binding.sha256);
  assert(!captures.has(binding.path)); captures.set(binding.path, bytes);
}
function capture(path: string): Buffer { const bytes = captures.get(path); assert(bytes, "Missing verified capture: " + path); return bytes; }
const policy: PolicyOwner = await import(pathToFileURL(join(checkout, "scripts/docs-cohort-policy.mjs")).href);
const evidence: EvidenceOwner = await import(pathToFileURL(join(checkout, "scripts/verify-docs-cohort-evidence.mjs")).href);
const runtimeOwner: RuntimeOwner = await import(pathToFileURL(join(checkout, "scripts/docs-managed-runtime-policy.ts")).href);
const packages = parse<PackageEntry[]>(capture("packages.json"));
assert.deepEqual(packages.map(({ name, version, role }) => [name, version, role]),
  coordinates.map(([name, version, role]) => ["@agent-teams/" + name, version, role]));
assert.deepEqual(packages.map(({ name, role }) => ({ name, role })), policy.DOCS_COHORT_V2_PACKAGES);
const manifests = new Map<string, PackageManifest>();
function archiveFile(stem: string, path: string): Buffer {
  assert(!path.startsWith("/") && !path.split("/").includes(".."));
  return execFileSync("tar", ["-xOzf", "-", "package/" + path], { input: capture(stem + ".tgz"), maxBuffer: 8 * 1024 * 1024 });
}
for (const entry of packages) {
  const stem = entry.name.slice("@agent-teams/".length) + "-" + entry.version;
  assert.equal(entry.registry, "https://registry.npmjs.org/");
  assert.equal("sha512-" + createHash("sha512").update(capture(stem + ".tgz")).digest("base64"), entry.integrity);
  const metadata = parse<{ name: string; version: string; dist: { integrity: string; attestations: { url: string } } }>(capture(stem + ".metadata.json"));
  assert.equal(metadata.name, entry.name); assert.equal(metadata.version, entry.version);
  assert.equal(metadata.dist.integrity, entry.integrity);
  assert.equal(metadata.dist.attestations.url, entry.provenance.registry_attestation_url);
  const packument = parse<{ time: Record<string, string> }>(capture(stem + ".packument.json"));
  assert.equal(packument.time[entry.version], entry.published_at); assert(Number.isFinite(Date.parse(entry.published_at)));
  const manifestBytes = archiveFile(stem, "package.json"); assert(manifestBytes.equals(capture(stem + ".package.json")));
  const manifest = parse<PackageManifest>(manifestBytes);
  assert.equal(manifest.name, entry.name); assert.equal(manifest.version, entry.version); manifests.set(entry.name, manifest);
  assert.equal(entry.provenance.source_repository, "agent-teams-ai/engineering-foundation");
  assert.equal(entry.provenance.source_repository_id, 1316243988);
  assert.equal(entry.provenance.source_workflow, ".github/workflows/release.yml");
  assert.equal(entry.provenance.signature_verified, true);
  assert(Number.isSafeInteger(entry.provenance.workflow_run_id) && entry.provenance.workflow_run_id > 0);
  assert(Number.isSafeInteger(entry.provenance.workflow_run_attempt) && entry.provenance.workflow_run_attempt > 0);
  assert.equal(entry.provenance.workflow_run_url, "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/" + entry.provenance.workflow_run_id);
  if (entry.role === "direct") {
    assert.equal(entry.provenance.source_commit, acquisition.actualReleaseCommit);
    assert.equal(entry.provenance.workflow_run_id, 46209177796); assert.equal(entry.provenance.workflow_run_attempt, 1);
  }
}
const dependencyEdges = policy.DOCS_COHORT_V2_DEPENDENCY_EDGES.map((entry) => ({ ...entry }));
for (const entry of packages) {
  const manifest = manifests.get(entry.name); assert(manifest);
  const expected = dependencyEdges.filter(({ from }) => from === entry.name).map(({ to }) => to).toSorted();
  assert.deepEqual(packages.filter(({ name }) => Object.hasOwn(manifest.dependencies ?? {}, name)).map(({ name }) => name).toSorted(), expected);
  for (const name of expected) assert.equal(manifest.dependencies?.[name], packages.find((entry) => entry.name === name)?.version);
}
const closureBytes = capture("runtime-closure.json"), closure = parse<{ pnpmLock: unknown }>(closureBytes);
const closureAuthority = parse<ClosureAuthority>(capture("runtime-closure-authority.json"));
const replay = policy.docsRuntimeClosureV2Evidence(closure.pnpmLock, packages);
assert.equal(replay.source, closureBytes.toString("utf8")); assert.deepEqual(replay.authority, closureAuthority);
assert.equal(closureAuthority.digest, sha256(closureBytes));
assert.equal(closureAuthority.digest, "sha256:9f6614c8e0402b400053af5cb46c422ff237962994b6bcadc58021367d2a806a");
const adapterStem = "docs-protocol-agent-teams-0.9.0";
const publishedPolicyBytes = archiveFile(adapterStem, "assets/runtime-policy.v1.json");
const publishedPolicy = parse<PublishedPolicy>(publishedPolicyBytes);
assert.equal(publishedPolicy.schemaVersion, 1);
const policyIdentity = { id: publishedPolicy.policyId, version: publishedPolicy.policyVersion, digest: publishedPolicy.sourceDigest };
assert.deepEqual(policyIdentity, { id: "agent-teams.docs-protocol-current-policy", version: "3.1.0",
  digest: "sha256:18db0135d1d6191ef78c1feb243f5dc672aaed9985f52be1a72af4fdd7e9bb4e" });
const selectedRuntime = runtimeOwner.docsCohortV3Runtime(policyIdentity);
assert.equal(publishedPolicy.managedCandidate.cohortSchema, 3);
assert.equal(publishedPolicy.managedCandidate.runtimeLane, selectedRuntime.selectedLane);
const lane = publishedPolicy.managedRuntime.lanes[selectedRuntime.selectedLane]; assert(lane);
assert.equal(lane.node, selectedRuntime.node); assert.equal(publishedPolicy.managedRuntime.pnpm, selectedRuntime.pnpm);
assert.deepEqual(lane.qualificationRuntime, selectedRuntime.qualificationRuntime);
const workflowPath = ".github/workflows/docs-protocol-check.yml";
const workflow: WorkflowBinding = { repository: "agent-teams-ai/.github", repository_id: 1316243981,
  path: workflowPath, revision: selectedMain, blob_sha: git("rev-parse", selectedMain + ":" + workflowPath) };
assert.equal(workflow.blob_sha, "714af12998ef140dd55a2ec3057f67775586cfd7");
const assetPaths = { skill: "skills/docs/SKILL.md", caller_workflow: "assets/docs-protocol.yml",
  asset_catalog: "assets/catalog.json", transition_catalog: "assets/transition-catalog.json" } as const;
const assetBytes = Object.fromEntries(Object.entries(assetPaths).map(([key, path]) => [key, archiveFile(adapterStem, path)])) as Record<keyof typeof assetPaths, Buffer>;
const assets = Object.fromEntries(Object.entries(assetPaths).map(([key, path]) => [key, {
  package: "@agent-teams/docs-protocol-agent-teams", path, digest: sha256(assetBytes[key as keyof typeof assetPaths]),
  ...(key === "caller_workflow" ? { rendered_digest: sha256(evidence.renderCallerWorkflowTemplate(assetBytes.caller_workflow, workflow)) } : {}),
}]));
const catalog = parse<{ schemaVersion: number; skillPath: string; skillDigest: string; callerWorkflowTemplatePath: string; callerWorkflowTemplateDigest: string }>(assetBytes.asset_catalog);
assert.equal(catalog.schemaVersion, 1); assert.equal(catalog.skillPath, assetPaths.skill);
assert.equal(catalog.skillDigest, sha256(assetBytes.skill)); assert.equal(catalog.callerWorkflowTemplatePath, assetPaths.caller_workflow);
assert.equal(catalog.callerWorkflowTemplateDigest, sha256(assetBytes.caller_workflow));
const id = "docs-2026-11-29-runtime-token-v3", origin = "docs-2026-10-03-stable31";
const evidenceRoot = "governance/evidence/docs-cohorts/" + id;
const candidatePath = evidenceRoot + "/candidate-input.json", publicationPath = evidenceRoot + "/publication.json";
const registryPath = "governance/docs-qualified-cohorts.json";
const baseBytes = readFileSync(join(checkout, registryPath)); assert(baseBytes.equals(gitBytes("show", selectedMain + ":" + registryPath)));
const base = parse<Registry>(baseBytes), schema = parse<unknown>(readFileSync(join(checkout, "governance/docs-qualified-cohorts.schema.json")));
policy.validateDocsQualifiedCohorts(base, schema);
assert(!base.cohorts.some(({ cohort_id }) => cohort_id === id)); assert(!existsSync(join(checkout, evidenceRoot)));
assert(!existsSync(join(checkout, closureAuthority.projection_path)), "The exact newly referenced closure must be create-only.");
const publicationMilliseconds = Math.max(...packages.map(({ published_at }) => Date.parse(published_at)));
const latestPublication = new Date(publicationMilliseconds).toISOString().replace(".000Z", "Z");
const eligibleAfter = new Date(Math.ceil(publicationMilliseconds / 1000) * 1000).toISOString().replace(".000Z", "Z");
const releaseReferences = [...new Set(packages.map(({ provenance }) => provenance.workflow_run_url + "/attempts/" + provenance.workflow_run_attempt))];
const references = [candidatePath, publicationPath, ...releaseReferences];
const proposedRecord = {
  cohort_generation: 3, cohort_id: id, channel: "stable", policy_identity: policyIdentity,
  packages, dependency_edges: dependencyEdges, reusable_workflow: workflow,
  schemas: { consumer_integration: publishedPolicy.managedCandidate.consumerIntegrationProfile,
    managed_state: publishedPolicy.managedCandidate.managedState, qualification_receipt: publishedPolicy.managedCandidate.qualificationReceipt,
    docs_protocol: 1, foundation_plan: 1, foundation_journal: 1, foundation_receipt: 1, foundation_envelope: 5 },
  assets, runtime: { selected_lane: selectedRuntime.selectedLane, node: selectedRuntime.node, pnpm: selectedRuntime.pnpm,
    qualification_runtime: { node_version: selectedRuntime.qualificationRuntime.nodeVersion, pnpm_version: selectedRuntime.qualificationRuntime.pnpmVersion,
      platform: selectedRuntime.qualificationRuntime.platform, architecture: selectedRuntime.qualificationRuntime.architecture } },
  runtime_closure: closureAuthority, eligible_after: eligibleAfter, upgrade_from: [origin], rollback_to: [origin],
  canary_repositories: [{ repository_id: 1314129620, repository: "agent-teams-ai/agent-runtime" },
    { repository_id: 1348461381, repository: "agent-teams-ai/agent-teams-token" }],
  evidence_references: references,
};
const assembledAt = new Date().toISOString();
const source = { repository: "agent-teams-ai/.github", revision: selectedMain,
  tree: git("rev-parse", selectedMain + "^{tree}"), registryBlob: git("rev-parse", selectedMain + ":" + registryPath) };
const collectorSource = readFileSync(fileURLToPath(import.meta.url));
const acquisitionReference = { runId: 46212426800, attempt: 1, jobId: 141188879270, revision: "090630492b76e8de91a55e1989dbd116de03b1b2",
  artifactId: 15290486388, artifactZipBytes: 2506920, artifactZipSha256: "sha256:eb908e384555be357dd3b6b429124e859b01b7969230cc86f2a66f482bc71071",
  manifestBytes: acquiredManifestBytes.length, manifestSha256: sha256(acquiredManifestBytes), captured: acquisition };
const verificationScope = { acquisitionSignatureAuditAndArchiveIntegrityPassed: true, acquisitionFullClosureResolved: true,
  retainedClosureReplayedThroughOwner: true, publishedAssetBytesMatched: true, ownerSchemaLifecycleDigestAppendOnlyChecksPassed: true,
  freshSourceProvenanceVerificationExecuted: false, hostedTrustedQualificationCompleted: false, consumerCanaryExecuted: false };
const candidate = { evidenceClass: "preparatory-published-cohort-candidate", qualified: false, assembledAt, source,
  proposedRecord, acquisition: acquisitionReference, publishedRuntimePolicy: { path: "assets/runtime-policy.v1.json",
    bytes: publishedPolicyBytes.length, sha256: sha256(publishedPolicyBytes), identity: policyIdentity },
  localAssemblyRuntime: { node: process.version.slice(1), platform: process.platform, architecture: process.arch,
    pnpmInvoked: false, runtimeClosureResolvedDuringAssembly: false },
  collector: { sourceName: "assemble-runtime-token-v3-a1.ts", sourceSha256: sha256(collectorSource), sourceBytes: collectorSource.length,
    ownerRecordDigest: "scripts/docs-cohort-policy.mjs#cohortRecordDigest",
    ownerEventDigest: "scripts/docs-cohort-policy.mjs#cohortEventDigest",
    ownerClosureReplay: "scripts/docs-cohort-policy.mjs#docsRuntimeClosureV2Evidence",
    ownerCallerRenderer: "scripts/verify-docs-cohort-evidence.mjs#renderCallerWorkflowTemplate" } };
const candidateBytes = Buffer.from(json(candidate), "utf8");
const withCandidate = { ...proposedRecord, candidate_digest: sha256(candidateBytes) };
const record = { ...withCandidate, record_digest: policy.cohortRecordDigest(withCandidate) };
const previous = base.events.at(-1); assert(previous);
const eventBody = { sequence: previous.sequence + 1, cohort_id: id, state: "PUBLISHED_UNQUALIFIED",
  effective_at: latestPublication, support_until: null, evidence_references: references, canary_evidence: [],
  previous_event_digest: previous.event_digest };
const event = { ...eventBody, event_digest: policy.cohortEventDigest(eventBody) };
const next: Registry = { ...base, cohorts: [...base.cohorts, record], events: [...base.events, event] };
policy.validateDocsQualifiedCohorts(next, schema); policy.assertDocsCohortAppendOnly(base, next);
const publication = { evidenceClass: "preparatory-published-cohort-candidate", qualified: false, assembledAt, source,
  cohortId: id, state: "PUBLISHED_UNQUALIFIED", candidateInputPath: candidatePath, candidateInputDigest: record.candidate_digest,
  recordDigest: record.record_digest, initialEventDigest: event.event_digest, latestActualPublication: latestPublication,
  runtimeClosure: { ...closureAuthority, exactSourceSha256: sha256(closureBytes), resolutionPerformedDuringAssembly: false },
  acquisition: acquisitionReference, verificationScope,
  scope: "New Runtime/Token data proposal from the completed five-package acquisition. The unchanged base-owned A1 live verifier must qualify this new record; VERIFIED and QUALIFIED, B validation, protected-main delivery, consumer adoption and CANARY remain separate." };
const files = new Map<string, Buffer>([[registryPath, Buffer.from(json(next))], [candidatePath, candidateBytes],
  [publicationPath, Buffer.from(json(publication))], [closureAuthority.projection_path, closureBytes]]);
assertFreshOwner(); assertOwnerBytes(); assert(baseBytes.equals(readFileSync(join(checkout, registryPath))));
for (const [path, bytes] of files) {
  if (path !== registryPath) { assert(!existsSync(join(checkout, path))); mkdirSync(dirname(join(checkout, path)), { recursive: true }); }
  writeFileSync(join(checkout, path), bytes, { flag: path === registryPath ? "w" : "wx" });
}
console.log(json({ status: "a1-proposal-not-qualified", cohortId: id, base: source, recordDigest: record.record_digest,
  candidateDigest: record.candidate_digest, eventDigest: event.event_digest, verificationScope,
  files: [...files].map(([path, bytes]) => ({ path, bytes: bytes.length, sha256: sha256(bytes) })) }));
