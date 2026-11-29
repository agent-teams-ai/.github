// One-use local acquisition for the Runtime/Token A1 proposal. No repository writes.
// Run only after the actual producer release completes; it is not a qualifier.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

interface Metadata {
  name: string; version: string;
  dist: { integrity: string; tarball: string; attestations: { url: string } };
}
interface Bundle {
  predicateType: string;
  bundle: { dsseEnvelope: { payload: string } };
}
interface VerifiedEntry {
  name: string; version: string; registry: string;
  attestations: { url: string }; attestationBundles: Bundle[];
}
interface Statement {
  subject: { name: string; digest: { sha512: string } }[];
  predicate: {
    buildDefinition: { externalParameters: { workflow: { repository: string; path: string } };
      resolvedDependencies: { digest: { gitCommit?: string } }[] };
    runDetails: { metadata: { invocationId: string } };
  };
}
interface EvidenceOwner {
  verifyInstalledPackageSignatures(packages: { name: string; version: string }[]): Promise<VerifiedEntry[]>;
  resolvePublishedRuntimeClosure(packages: { name: string; version: string; role: string; integrity: string }[],
    options: { cohortGeneration: 3; pnpmBinary: string }): Promise<{ source: string; authority: unknown; evidence: unknown }>;
}

const [checkoutArg, outputArg, pnpmArg, actualReleaseCommit, selectedOwnerMain] = process.argv.slice(2);
assert(checkoutArg && outputArg && pnpmArg && actualReleaseCommit && selectedOwnerMain,
  "Required: clean owner checkout, new acquisition directory, absolute pnpm11.20 binary, actual merged release SHA, exact selected Central main.");
assert.match(actualReleaseCommit, /^[0-9a-f]{40}$/u);
assert.match(selectedOwnerMain, /^[0-9a-f]{40}$/u);
assert.equal(process.version, "v26.12.1");
assert.equal(process.platform, "linux"); assert.equal(process.arch, "x64");
assert.equal(execFileSync("node", ["--version"], { encoding: "utf8" }).trim(), process.version,
  "The owner npm/pnpm subprocesses must resolve the same exact Node26 runtime from PATH.");
const checkout = realpathSync(resolve(checkoutArg));
const output = resolve(outputArg);
const pnpmBinary = realpathSync(resolve(pnpmArg));
const temporaryRoot = process.env.GITHUB_ACTIONS === "true" ? process.env.RUNNER_TEMP : "/home/agent";
assert(temporaryRoot && output.startsWith(`${realpathSync(temporaryRoot)}/`),
  "Acquisition artifacts must use the local owned tmpfs or this hosted runner's temporary directory.");
assert(!existsSync(output), "Do not overwrite a retained acquisition.");
assert.equal(execFileSync(pnpmBinary, ["--version"], { encoding: "utf8", cwd: temporaryRoot }).trim(), "11.20.0");
const npmVersion = execFileSync("npm", ["--version"], { encoding: "utf8", cwd: temporaryRoot }).trim();
assert.equal(npmVersion, "11.19.0", "Use the separately prepared exact npm signature verifier.");
const sha256 = (bytes: Uint8Array | string): string => `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
const json = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;
const gitBytes = (...args: string[]): Buffer => execFileSync("git", args, { cwd: checkout, maxBuffer: 16 * 1024 * 1024 });
const git = (...args: string[]): string => gitBytes(...args).toString("utf8").trimEnd();
assert(["https://github.com/agent-teams-ai/.github", "https://github.com/agent-teams-ai/.github.git"].includes(git("remote", "get-url", "origin")));
assert.equal(git("status", "--short"), ""); assert.equal(git("rev-parse", "HEAD"), selectedOwnerMain);
assert.equal(git("rev-parse", "origin/main"), selectedOwnerMain);
assert.equal(git("ls-remote", "origin", "refs/heads/main").split(/\s/u)[0], selectedOwnerMain);
const ownerPaths = ["scripts/verify-docs-cohort-evidence.mjs", "scripts/docs-cohort-policy.mjs",
  "scripts/docs-managed-runtime-policy.ts", "governance/docs-qualified-cohorts.schema.json", "package.json", "pnpm-lock.yaml"];
const ownerSource = { repository: "agent-teams-ai/.github", revision: selectedOwnerMain,
  tree: git("rev-parse", `${selectedOwnerMain}^{tree}`), scriptsTree: git("rev-parse", `${selectedOwnerMain}:scripts`),
  sources: ownerPaths.map((path) => {
    const bytes = readFileSync(join(checkout, path)); assert(bytes.equals(gitBytes("show", `${selectedOwnerMain}:${path}`)));
    return { path, blob: git("rev-parse", `${selectedOwnerMain}:${path}`), bytes: bytes.length, sha256: sha256(bytes) };
  }) };
const owner: EvidenceOwner = await import(pathToFileURL(join(checkout, "scripts/verify-docs-cohort-evidence.mjs")).href);
const files: { path: string; bytes: number; sha256: string; url?: string }[] = [];
mkdirSync(output);
function save(path: string, content: string | Uint8Array, url?: string): void {
  const bytes = typeof content === "string" ? Buffer.from(content, "utf8") : Buffer.from(content);
  writeFileSync(join(output, path), bytes, { flag: "wx" });
  files.push({ path, bytes: bytes.length, sha256: sha256(bytes), ...(url ? { url } : {}) });
}
async function download(url: string): Promise<Buffer> {
  const parsed = new URL(url); assert.equal(parsed.protocol, "https:");
  assert.equal(parsed.hostname, "registry.npmjs.org");
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  assert(response.ok, `${url} returned HTTP ${response.status}; publication is not ready.`);
  return Buffer.from(await response.arrayBuffer());
}
const versions = [
  ["repository-mutation", "0.5.2", "transitive"],
  ["document-authoring", "0.3.9", "transitive"],
  ["docs-protocol", "0.7.0", "direct"],
  ["docs-protocol-agent-teams", "0.9.0", "direct"],
  ["engineering-foundation", "4.2.0", "direct"],
] as const;
const observed = [];
for (const [shortName, version, role] of versions) {
  const name = `@agent-teams/${shortName}`, encoded = name.replace("/", "%2f");
  const metadataUrl = `https://registry.npmjs.org/${encoded}/${version}`;
  const metadataBytes = await download(metadataUrl);
  const metadata = JSON.parse(metadataBytes.toString("utf8")) as Metadata;
  assert.equal(metadata.name, name); assert.equal(metadata.version, version);
  assert.match(metadata.dist.integrity, /^sha512-[A-Za-z0-9+/]{86}==$/u);
  const packumentUrl = `https://registry.npmjs.org/${encoded}`;
  const packumentBytes = await download(packumentUrl);
  const packument = JSON.parse(packumentBytes.toString("utf8")) as { time: Record<string, string> };
  const publishedAt = packument.time[version];
  assert(publishedAt && Number.isFinite(Date.parse(publishedAt)));
  const attestationUrl = `https://registry.npmjs.org/-/npm/v1/attestations/${encoded}@${version}`;
  assert.equal(metadata.dist.attestations.url, attestationUrl);
  const attestationsBytes = await download(attestationUrl);
  const attestations = JSON.parse(attestationsBytes.toString("utf8")) as { attestations: Bundle[] };
  const archive = await download(metadata.dist.tarball);
  assert.equal(`sha512-${createHash("sha512").update(archive).digest("base64")}`, metadata.dist.integrity);
  const stem = `${shortName}-${version}`;
  save(`${stem}.metadata.json`, metadataBytes, metadataUrl);
  save(`${stem}.packument.json`, packumentBytes, packumentUrl);
  save(`${stem}.attestations.json`, attestationsBytes, attestationUrl);
  save(`${stem}.tgz`, archive, metadata.dist.tarball);
  const packageBytes = execFileSync("tar", ["-xOzf", "-", "package/package.json"], { input: archive });
  const manifest = JSON.parse(packageBytes.toString("utf8")) as { name: string; version: string };
  assert.equal(manifest.name, name); assert.equal(manifest.version, version);
  save(`${stem}.package.json`, packageBytes);
  observed.push({ name, version, role, integrity: metadata.dist.integrity, registry: "https://registry.npmjs.org/",
    published_at: publishedAt, metadata, attestations, stem });
}
const signatureStartedAt = new Date().toISOString();
const verified = await owner.verifyInstalledPackageSignatures(observed);
const signatureCompletedAt = new Date().toISOString();
save("verified-signatures.json", json(verified));
const packages = observed.map(({ name, version, role, integrity, registry, published_at, metadata, attestations }) => {
  const matches = verified.filter((entry) => entry.name === name && entry.version === version);
  assert.equal(matches.length, 1); const checked = matches[0]!;
  assert.equal(checked.registry, registry); assert.equal(checked.attestations.url, metadata.dist.attestations.url);
  assert.deepEqual(checked.attestationBundles, attestations.attestations);
  const slsa = checked.attestationBundles.filter((entry) => entry.predicateType === "https://slsa.dev/provenance/v1");
  assert.equal(slsa.length, 1);
  const statement = JSON.parse(Buffer.from(slsa[0]!.bundle.dsseEnvelope.payload, "base64").toString("utf8")) as Statement;
  const subject = statement.subject.filter((entry) => entry.name.endsWith(`@${version}`)); assert.equal(subject.length, 1);
  assert.equal(subject[0]!.digest.sha512, Buffer.from(integrity.slice(7), "base64").toString("hex"));
  const build = statement.predicate.buildDefinition, workflow = build.externalParameters.workflow;
  assert.equal(workflow.repository, "https://github.com/agent-teams-ai/engineering-foundation");
  assert.equal(workflow.path, ".github/workflows/release.yml");
  const commits = build.resolvedDependencies.filter((entry) => entry.digest.gitCommit);
  assert.equal(commits.length, 1); const sourceCommit = commits[0]!.digest.gitCommit!;
  assert.match(sourceCommit, /^[0-9a-f]{40}$/u);
  if (role === "direct") assert.equal(sourceCommit, actualReleaseCommit);
  const invocation = /^https:\/\/github\.com\/agent-teams-ai\/engineering-foundation\/actions\/runs\/([1-9][0-9]*)\/attempts\/([1-9][0-9]*)$/u.exec(statement.predicate.runDetails.metadata.invocationId);
  assert(invocation); const runId = Number(invocation[1]), attempt = Number(invocation[2]);
  assert(Number.isSafeInteger(runId) && Number.isSafeInteger(attempt));
  return { name, version, role, integrity, registry, published_at, provenance: {
    source_repository: "agent-teams-ai/engineering-foundation", source_repository_id: 1316243988,
    source_workflow: workflow.path, source_commit: sourceCommit, workflow_run_id: runId, workflow_run_attempt: attempt,
    registry_attestation_url: metadata.dist.attestations.url,
    workflow_run_url: `https://github.com/agent-teams-ai/engineering-foundation/actions/runs/${runId}`, signature_verified: true,
  } };
});
const closureStartedAt = new Date().toISOString();
const closure = await owner.resolvePublishedRuntimeClosure(packages, { cohortGeneration: 3, pnpmBinary });
const closureCompletedAt = new Date().toISOString();
save("runtime-closure.json", closure.source);
save("runtime-closure-authority.json", json(closure.authority));
save("packages.json", json(packages));
const source = readFileSync(fileURLToPath(import.meta.url));
assert.equal(git("status", "--short"), ""); assert.equal(git("rev-parse", "HEAD"), selectedOwnerMain);
assert.equal(git("rev-parse", `${selectedOwnerMain}^{tree}`), ownerSource.tree);
for (const binding of ownerSource.sources) {
  const bytes = readFileSync(join(checkout, binding.path)); assert.equal(bytes.length, binding.bytes); assert.equal(sha256(bytes), binding.sha256);
}
const result = { status: "acquired-not-qualified", actualReleaseCommit, completedAt: new Date().toISOString(),
  owner: ownerSource,
  runtime: { node: process.version.slice(1), nodeBinary: realpathSync(process.execPath), pnpm: "11.20.0", pnpmBinary,
    npm: npmVersion, platform: process.platform, architecture: process.arch },
  signatureStartedAt, signatureCompletedAt, closureStartedAt, closureCompletedAt,
  source: { name: "acquire-runtime-token-v3.ts", bytes: source.length, sha256: sha256(source) },
  verificationScope: { signaturesAndTarballIntegrity: true, freshRuntimeClosure: true,
    liveGitHubSourceProvenance: false, hostedQualification: false, consumerCanary: false }, files };
writeFileSync(join(output, "acquisition-manifest.json"), json(result), { flag: "wx" });
console.log(json({ ...result, files: files.map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 })) }));
