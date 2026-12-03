// External controller installation preparation only. No consumer, authority or managed CLI.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { lstat, mkdir, open, readFile, realpath, statfs, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

type Dict = Record<string, unknown>;
const PACKAGE = {
  "name": "docs-common-five-external-controller",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "dependencies": {
    "@agent-teams/docs-protocol-agent-teams": "0.11.0",
    "@types/node": "24.13.3",
    "corepack": "0.36.0",
    "typescript": "7.0.2",
    "yaml": "2.9.0"
  }
} as const;
const COHORT_PACKAGES = [
  {
    "name": "@agent-teams/repository-mutation",
    "version": "0.5.2",
    "integrity": "sha512-eK/HsE/1qt+TXzrrbggXykZJXloFZfZD0ZlwdGbm2Jc9O6lAlhu7+w9BdSeryX/vCyMYWeRLv38S/7V717RPMg=="
  },
  {
    "name": "@agent-teams/document-authoring",
    "version": "0.3.9",
    "integrity": "sha512-a6SOuytNOoKJVW+pp51AUMhrjzTvbYvro6nUuAFqmu0l0G63xkSAnhpwlaPJbHSbSBvoIawm8z+nL8OVMFIY3A=="
  },
  {
    "name": "@agent-teams/docs-protocol",
    "version": "0.7.1",
    "integrity": "sha512-0cMXTDO1zUS4wQOurTbm/Nun9fEF6lVHQ8Rk/RQBSncm79UosUpUBdQhGggwmcljRU+5z/9MfQZs7OWuR7gHqg=="
  },
  {
    "name": "@agent-teams/docs-protocol-agent-teams",
    "version": "0.11.0",
    "integrity": "sha512-5y086eLb4/a+QBdcB/Bb3hloWfC5xszTUEjQOrSgeQ9mg6LgHx47iZVAw6J/uTyhpnNZjpFM4RYqEq0JZUdBaA=="
  }
] as const;
const NODE_VERSION = "24.22.3";
// Official retained Node24.22.3 includes npm11.19.1; no npm/toolchain replacement.
const NPM_VERSION = "11.19.1";
const BRANCH = "refs/heads/test/docs-controller-preparation-20261203";
const sha = (bytes: Uint8Array): string => "sha256:" + createHash("sha256").update(bytes).digest("hex");
function object(value: unknown): Dict { assert(value !== null && typeof value === "object" && !Array.isArray(value)); return value as Dict; }
async function save(out: string, name: string, value: unknown): Promise<void> {
  await writeFile(join(out, name), JSON.stringify(value, null, 2) + "\n");
}
function disjoint(a: string, b: string): boolean {
  const outside = (root: string, path: string): boolean => {
    const part = relative(root, path); return part === ".." || part.startsWith(`..${sep}`) || isAbsolute(part);
  };
  return outside(a, b) && outside(b, a);
}
interface Command { argv: string[]; cwd: string; exitCode: number | null; signal: string | null; timedOut: boolean }
async function run(out: string, label: string, argv: string[], cwd: string, env: NodeJS.ProcessEnv): Promise<Command> {
  await save(out, label + ".command.json", { argv, cwd, status: "starting" });
  const log = await open(join(out, label + ".log"), "wx");
  try {
    const result = await new Promise<Command>((done, reject) => {
      const child = spawn(argv[0]!, argv.slice(1), { cwd, env, detached: true, stdio: ["ignore", log.fd, log.fd] });
      let timedOut = false, killed = false; let kill: ReturnType<typeof setTimeout> | undefined; let exited: Command | undefined;
      const timer = setTimeout(() => { timedOut = true; if (child.pid) {
        try { process.kill(-child.pid, "SIGTERM"); } catch {}
        kill = setTimeout(() => { try { process.kill(-child.pid!, "SIGKILL"); } catch {} killed = true; if (exited) done(exited); }, 5000);
      } }, 8 * 60_000);
      child.once("error", (error) => { clearTimeout(timer); reject(error); });
      child.once("close", (exitCode, signal) => { clearTimeout(timer); exited = { argv, cwd, exitCode, signal, timedOut }; if (!timedOut || !kill || killed) done(exited); });
    });
    await save(out, label + ".command.json", result); return result;
  } catch (error) {
    await save(out, label + ".command.json", { argv, cwd, status: "spawn-or-capture-failed", error: String(error) }); throw error;
  } finally { await log.close(); }
}
interface BuildApi { computeInstalledArtifactBuildIdentity(input: { packageRoot: string; roots: string[] }): Promise<string> }
function isBuildApi(value: unknown): value is BuildApi {
  return value !== null && typeof value === "object" && "computeInstalledArtifactBuildIdentity" in value && typeof value.computeInstalledArtifactBuildIdentity === "function";
}
function selectedLock(bytes: Buffer): Dict {
  const lock = object(JSON.parse(bytes.toString("utf8")));
  assert.equal(lock["lockfileVersion"], 3);
  const packages = object(lock["packages"]);
  assert.deepEqual(object(packages[""])["dependencies"], PACKAGE.dependencies);
  for (const [name, version] of Object.entries(PACKAGE.dependencies)) assert.equal(object(packages[`node_modules/${name}`])["version"], version);
  for (const entry of COHORT_PACKAGES) {
    const actual = object(packages[`node_modules/${entry.name}`]);
    assert.equal(actual["version"], entry.version); assert.equal(actual["integrity"], entry.integrity);
  }
  for (const [path, value] of Object.entries(packages)) {
    if (path === "") continue;
    const item = object(value);
    assert.equal(typeof item["resolved"], "string"); assert(String(item["resolved"]).startsWith("https://registry.npmjs.org/"), `Nonregistry resolution: ${path}`);
    assert.equal(typeof item["integrity"], "string"); assert(/^sha512-[A-Za-z0-9+/]+={0,2}$/u.test(String(item["integrity"])), `Missing registry integrity: ${path}`);
    if (path.endsWith("node_modules/typescript") || path.includes("node_modules/@typescript/typescript-")) assert.equal(item["version"], "7.0.2", `Unsupported TypeScript compiler: ${path}`);
    for (const selected of COHORT_PACKAGES) if (path.endsWith(`node_modules/${selected.name}`)) {
      assert.equal(item["version"], selected.version); assert.equal(item["integrity"], selected.integrity);
    }
  }
  return lock;
}
function args(): { output: string; workspace: string } {
  const input = process.argv.slice(2); assert.equal(input.length, 4);
  const values: Dict = {};
  for (let i = 0; i < input.length; i += 2) { const key = input[i]!; assert((key === "--output" || key === "--workspace") && values[key] === undefined); values[key] = input[i + 1]; }
  assert(typeof values["--output"] === "string" && typeof values["--workspace"] === "string");
  const output = values["--output"], workspace = values["--workspace"];
  assert(isAbsolute(output) && output === resolve(output) && isAbsolute(workspace) && workspace === resolve(workspace) && disjoint(output, workspace));
  return { output, workspace };
}
async function main(): Promise<void> {
  const { output, workspace } = args();
  assert.equal(process.platform, "linux"); assert.equal(process.arch, "x64"); assert.equal(process.versions.node, NODE_VERSION);
  assert.equal(process.env["GITHUB_ACTIONS"], "true"); assert.equal(process.env["GITHUB_REPOSITORY"], "agent-teams-ai/.github");
  assert.equal(process.env["GITHUB_EVENT_NAME"], "push"); assert.equal(process.env["GITHUB_REF"], BRANCH);
  const temp = await realpath(process.env["RUNNER_TEMP"]!);
  const prefix = join(temp, `docs-controller-${process.env["GITHUB_RUN_ID"]}-${process.env["GITHUB_RUN_ATTEMPT"]}`);
  assert.equal(output, prefix + "-evidence"); assert.equal(workspace, prefix + "-workspace");
  const free = await statfs(temp, { bigint: true }); assert(free.bavail * free.bsize >= 4n * 1024n ** 3n, "Fresh controller preparation needs4GiB");
  await mkdir(output); await mkdir(workspace);
  const report: Dict = { schemaVersion: 1, scope: "external-controller-installation-only", status: "started", rootReviewRequired: true,
    installedControllerObserved: false, consumerEffects: false, authorityEffects: false, publicPrepareExecuted: false, sourceFrozen: false,
    runId: process.env["GITHUB_RUN_ID"], runAttempt: process.env["GITHUB_RUN_ATTEMPT"], helperRevision: process.env["GITHUB_SHA"],
    qualifiedInput: { cohortId: "docs-2026-12-03-managed-recovery-v3", recordDigest: "sha256:dfcfdfb372460ef30c42a817eb7a3b16a0d0e7fcb13084744dbb839663d07c72", adapterArchiveSHA256: "f8e2fa320b8734f937ebf75f8c53cde12baf1dbcf9092ddaa04906c2429c3556", foundationVersion: "4.2.2", foundationInstalledByThisController: false } };
  try {
    const manifest = Buffer.from(JSON.stringify(PACKAGE, null, 2) + "\n");
    await writeFile(join(workspace, "package.json"), manifest, { flag: "wx" });
    await writeFile(join(output, "controller-package.json"), manifest, { flag: "wx" });
    await mkdir(join(workspace, "tmp"));
    await writeFile(join(workspace, "empty-user.npmrc"), ""); await writeFile(join(workspace, "empty-global.npmrc"), "");
    const env: NodeJS.ProcessEnv = { ...process.env, NODE_OPTIONS: "", NODE_PATH: "", TMPDIR: join(workspace, "tmp"),
      npm_config_userconfig: join(workspace, "empty-user.npmrc"), npm_config_globalconfig: join(workspace, "empty-global.npmrc"),
      npm_config_cache: join(workspace, "npm-cache"), XDG_CACHE_HOME: join(workspace, "xdg-cache") };
    for (const name of ["NODE_AUTH_TOKEN", "NPM_TOKEN", "GITHUB_TOKEN", "GH_TOKEN"]) delete env[name];
    const npmEntry = await realpath(join(dirname(process.execPath), "../lib/node_modules/npm/bin/npm-cli.js"));
    const npmManifest = object(JSON.parse(await readFile(join(dirname(npmEntry), "../package.json"), "utf8")));
    assert.equal(npmManifest["version"], NPM_VERSION);
    const npm = [process.execPath, npmEntry];
    const observedNpm = await run(output, "npm-version", [...npm, "--version"], workspace, env); assert.equal(observedNpm.exitCode, 0);
    assert.equal((await readFile(join(output, "npm-version.log"), "utf8")).trim(), NPM_VERSION);
    await save(output, "runtime.json", { node: process.versions.node, nodePath: await realpath(process.execPath), nodeSHA256: sha(await readFile(process.execPath)),
      platform: process.platform, architecture: process.arch, npm: NPM_VERSION, npmEntry, npmEntrySHA256: sha(await readFile(npmEntry)), npmEngines: npmManifest["engines"] });
    const common = ["--ignore-scripts", "--engine-strict", "--strict-peer-deps", "--no-audit", "--no-fund", "--registry=https://registry.npmjs.org/"];
    const generated = await run(output, "npm-generate-lock", [...npm, "install", "--package-lock-only", ...common], workspace, env); assert.equal(generated.exitCode, 0);
    assert((await readFile(join(workspace, "package.json"))).equals(manifest), "Lock generation changed controller manifest");
    const lockBytes = await readFile(join(workspace, "package-lock.json")); selectedLock(lockBytes);
    await writeFile(join(output, "controller-package-lock.json"), lockBytes, { flag: "wx" });
    report["packageSha256"] = sha(manifest); report["lockSha256"] = sha(lockBytes);
    const installed = await run(output, "npm-ci", [...npm, "ci", ...common], workspace, env); assert.equal(installed.exitCode, 0);
    assert((await readFile(join(workspace, "package.json"))).equals(manifest), "npmci changed manifest");
    assert((await readFile(join(workspace, "package-lock.json"))).equals(lockBytes), "npmci changed selected lock");
    const controller = await realpath(join(workspace, "node_modules/@agent-teams/docs-protocol-agent-teams"));
    const kernel = await realpath(join(workspace, "node_modules/@agent-teams/repository-mutation"));
    const controllerManifest = object(JSON.parse(await readFile(join(controller, "package.json"), "utf8")));
    const kernelManifest = object(JSON.parse(await readFile(join(kernel, "package.json"), "utf8")));
    assert.equal(controllerManifest["version"], "0.11.0"); assert.equal(kernelManifest["version"], "0.5.2");
    const rootExport = object(object(kernelManifest["exports"])["."]); assert.equal(rootExport["import"], "./dist/index.js");
    const api: unknown = await import(pathToFileURL(join(kernel, "dist/index.js")).href); assert(isBuildApi(api));
    const controllerBuildIdentity = await api.computeInstalledArtifactBuildIdentity({ packageRoot: controller, roots: ["dist", "assets", "schemas"] });
    const kernelBuildIdentity = await api.computeInstalledArtifactBuildIdentity({ packageRoot: kernel, roots: ["dist", "schemas"] });
    assert(/^sha256:[a-f0-9]{64}$/u.test(controllerBuildIdentity) && /^sha256:[a-f0-9]{64}$/u.test(kernelBuildIdentity));
    await save(output, "installed-build-identities.json", { controller: { root: controller, version: "0.11.0", roots: ["dist", "assets", "schemas"], buildIdentity: controllerBuildIdentity },
      kernel: { root: kernel, version: "0.5.2", roots: ["dist", "schemas"], buildIdentity: kernelBuildIdentity },
      packageSha256: sha(manifest), lockSha256: sha(lockBytes), npmCiExitCode: installed.exitCode, scope: "actual installed observation; no consumer or admission proof" });
    report["installedControllerObserved"] = true; report["status"] = "prepared-requires-root-review";
  } catch (error) { report["status"] = "refused-or-failed"; report["error"] = String(error); process.exitCode = 1;
  } finally {
    try {
      const file = join(workspace, "package-lock.json"), info = await lstat(file); assert(info.isFile() && !info.isSymbolicLink());
      const actual = await readFile(file); await writeFile(join(output, "actual-final-package-lock.json"), actual); report["actualFinalLockSha256"] = sha(actual);
    } catch (error) { report["finalLockCaptureError"] = String(error); report["status"] = "failed-final-lock-custody"; process.exitCode = 1; }
    await save(output, "report.json", report);
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) void main().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
