// Disposable Linux resolver only. No authority, target construction, source freeze or adoption.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { lstat, mkdir, open, readFile, realpath, statfs, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";

type Dict = Record<string, unknown>;
const CLOSURE = "ce5c20deb8ae1e6072bbb63c6f1771e3cdf040878ceb61479501abdf39e46d5e";
const SOURCES = {
  orch: { repository: "agent-teams-ai/agent-teams-orchestrator", revision: "b2265ed0a59edf52f71a9f80ce4752587ab0a169", tree: "093916a435a93ff7fd4a49a6376dc57cabf9607e", lock: "f7b8f13d039be48ed517a4933a4a431db878648a67d0838ba6657a5e9fbb896c", names: ["tslib", "@napi-rs/wasm-runtime", "fast-uri"] },
  runtime: { repository: "agent-teams-ai/agent-runtime", revision: "3c94079f0b2502e750276178311ff28594590637", tree: "5f9d82fddac053dc0793063d265170026aebd74a", lock: "2c532798a2e8f685c8200bd705d8da9700164a6af31f9018763603f6a0166091", names: ["@microsoft/tsdoc-config", "resolve", "fast-uri", "graceful-fs", "ajv-formats"] },
  platform: { repository: "agent-teams-ai/agent-teams-platform", revision: "09d064fe88d2d49908d0e125a2fce581b3fc9872", tree: "4ff54360e83f0026e2a7e3526598633ca175a266", lock: "df7682c52f7e62978c841fefd5d7413caa45d52c8e15a7e1cf3dccbc8498a6b7", names: ["fast-uri"] },
} as const;
const TOOLS = [
  { name: "pnpm", version: "11.18.0", sri: "sha512-M9g8d9qC9J+6g2klxvG4QRgewxMrZwY5vQEvcHX1x89jTF+HAUfBmq50ePrAHfCdiJLogEVIlu3SPumzN1dWPA==" },
  { name: "yaml", version: "2.9.0", sri: "sha512-2AvhNX3mb8zd6Zy7INTtSpl1F15HW6Wnqj0srWlkKLcpYl/gMIMJiyuGq2KeI2YFxUPjdlB+3Lc10seMLtL4cA==" },
  { name: "semver", version: "7.7.4", sri: "sha512-vFKC2IEtQnVhpT78h1Yp8wzwrf8CM+MzKMHGJZfBtzhZNycRFnXsHk6E5TxIkkMsgNS7mdX3AGB7x2QM2di4lA==" },
] as const;
const INSPECTOR_URL = "https://raw.githubusercontent.com/agent-teams-ai/agent-teams-orchestrator/d0f2c75a994aa16c93c94815f3b305bf25f0ae8e/.github/scripts/orchestrator-selected-lock.mjs";
const INSPECTOR_SHA = "fa648f53c76c2762fb40eda89331d931e91c633007ae57c126d341c698b7924b";
function record(value: unknown): Dict { assert.ok(value !== null && typeof value === "object" && !Array.isArray(value)); return value as Dict; }
const sha = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");
const json = (value: unknown): string => JSON.stringify(value, null, 2) + "\n";
async function save(out: string, name: string, value: unknown): Promise<void> { await writeFile(join(out, name), json(value)); }
async function bytes(url: string, max = 32 * 1024 * 1024): Promise<Buffer> {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000), redirect: "error" });
  assert.ok(response.ok, `${url}: HTTP${response.status}`);
  const result = Buffer.from(await response.arrayBuffer()); assert.ok(result.length > 0 && result.length <= max, "Input size bound"); return result;
}
async function metadata(name: string, version: string): Promise<Dict> {
  const value = record(JSON.parse((await bytes(`https://registry.npmjs.org/${name.replace("/", "%2f")}/${version}`, 2 * 1024 * 1024)).toString("utf8")));
  assert.equal(value["name"], name); assert.equal(value["version"], version); return value;
}
interface Command { argv: string[]; cwd: string; exitCode: number | null; signal: string | null; timedOut: boolean }
async function run(out: string, label: string, argv: string[], cwd: string, env: NodeJS.ProcessEnv, timeout = 12 * 60_000): Promise<Command> {
  await save(out, `${label}.command.json`, { argv, cwd, status: "starting" });
  const log = await open(join(out, `${label}.log`), "wx");
  try {
    const result = await new Promise<Command>((done, reject) => {
      const child = spawn(argv[0]!, argv.slice(1), { cwd, env, detached: true, stdio: ["ignore", log.fd, log.fd] });
      let timedOut = false, killed = false; let kill: ReturnType<typeof setTimeout> | undefined; let exited: Command | undefined;
      const timer = setTimeout(() => { timedOut = true; if (child.pid) { try { process.kill(-child.pid, "SIGTERM"); } catch {} kill = setTimeout(() => { try { process.kill(-child.pid!, "SIGKILL"); } catch {} killed = true; if (exited) done(exited); }, 5000); } }, timeout);
      child.once("error", (error) => { clearTimeout(timer); reject(error); });
      child.once("close", (exitCode, signal) => { clearTimeout(timer); exited = { argv, cwd, exitCode, signal, timedOut }; if (!timedOut || !kill || killed) done(exited); });
    });
    await save(out, `${label}.command.json`, result); return result;
  } catch (error) { await save(out, `${label}.command.json`, { argv, cwd, status: "spawn-or-capture-failed", error: String(error) }); throw error;
  } finally { await log.close(); }
}
async function git(root: string, ...args: string[]): Promise<string> {
  return new Promise((done, reject) => {
    const child = spawn("git", ["--no-replace-objects", "-C", root, ...args], { stdio: ["ignore", "pipe", "pipe"] });
    const output: Buffer[] = [], errors: Buffer[] = []; child.stdout.on("data", (chunk: Buffer) => output.push(chunk)); child.stderr.on("data", (chunk: Buffer) => errors.push(chunk));
    child.once("error", reject); child.once("close", (code) => code === 0 ? done(Buffer.concat(output).toString("utf8")) : reject(new Error(Buffer.concat(errors).toString("utf8"))));
  });
}
async function bootstrap(tools: string, out: string, env: NodeJS.ProcessEnv): Promise<string[]> {
  const roots: string[] = [];
  for (const tool of TOOLS) {
    const archive = await bytes(`https://registry.npmjs.org/${tool.name}/-/${tool.name}-${tool.version}.tgz`);
    assert.equal(`sha512-${createHash("sha512").update(archive).digest("base64")}`, tool.sri);
    const target = join(tools, tool.name); await mkdir(target); const archivePath = join(tools, `${tool.name}.tgz`); await writeFile(archivePath, archive);
    const result = await run(out, `extract-${tool.name}`, ["tar", "--extract", "--gzip", "--file", archivePath, "--directory", target, "--strip-components=1", "--no-same-owner"], tools, env, 60_000);
    assert.equal(result.exitCode, 0); const pkg = record(JSON.parse(await readFile(join(target, "package.json"), "utf8"))); assert.equal(pkg["name"], tool.name); assert.equal(pkg["version"], tool.version); roots.push(target);
  }
  const legacy = await bytes(INSPECTOR_URL, 64 * 1024); assert.equal(sha(legacy), INSPECTOR_SHA); const path = join(tools, "retained-inspector.mjs"); await writeFile(path, legacy); roots.push(path); return roots;
}
interface Parser { parse(source: string): unknown }
interface Semver { satisfies(version: string, range: string): boolean }
interface Inspector { createSelectedLockDraft(input: { sourceLockBytes: Uint8Array; closureBytes: Uint8Array; expectedClosureDigest: string; yaml: unknown; mode: "inspect" }): { report: Dict; bytes?: Uint8Array } }
function parser(value: unknown): value is Parser { return value !== null && typeof value === "object" && "parse" in value && typeof value.parse === "function"; }
function semver(value: unknown): value is Semver { return value !== null && typeof value === "object" && "satisfies" in value && typeof value.satisfies === "function"; }
function inspector(value: unknown): value is Inspector { return value !== null && typeof value === "object" && "createSelectedLockDraft" in value && typeof value.createSelectedLockDraft === "function"; }
interface FileRow { path: string; sha256: string; mode: number }
async function census(root: string, paths: string[]): Promise<FileRow[]> {
  return Promise.all(paths.map(async (path) => { const info = await lstat(join(root, path)); assert.ok(info.isFile(), `Nonregular tracked input ${path}`); return { path, sha256: sha(await readFile(join(root, path))), mode: info.mode & 0o777 }; }));
}
const base = (locator: string): string => locator.split("(", 1)[0]!;
function outside(root: string, path: string): boolean {
  const value = relative(root, path); return value === ".." || value.startsWith(`..${sep}`) || isAbsolute(value);
}
function coordinate(locator: string): { name: string; version: string } {
  const value = base(locator), split = value.lastIndexOf("@"); assert.ok(split > 0); return { name: value.slice(0, split), version: value.slice(split + 1) };
}
function normalize(locator: string, names: readonly string[]): string {
  return locator.replaceAll(/(^|\()([^()]+)/gu, (match: string, prefix: string, token: string): string => {
    const split = token.lastIndexOf("@"), name = token.slice(0, split);
    return split > 0 && names.includes(name) ? `${prefix}${name}@<named-leaf>` : match;
  });
}
function inventoryChanges(before: Dict, after: Dict, names: readonly string[]): Dict {
  for (const field of ["importers", "settings", "catalogs", "overrides"]) assert.deepEqual(after[field], before[field], `${field} changed`);
  const old = record(before["packages"]), next = record(after["packages"]), keys = [...new Set([...Object.keys(old), ...Object.keys(next)])];
  const changed = keys.filter((key) => !isDeepStrictEqual(old[key], next[key]));
  const identities = keys.filter((key) => old[key] === undefined || next[key] === undefined);
  for (const key of keys) if (old[key] !== undefined && next[key] !== undefined && !names.includes(coordinate(key).name)) {
    assert.deepEqual(record(next[key])["resolution"], record(old[key])["resolution"], `Unrequested immutable package resolution changed: ${key}`);
  }
  return { changedPackages: changed, addedOrRemovedPackageIdentities: identities, unexpectedNameOrVersionChanges: identities.filter((key) => !names.includes(coordinate(key).name)) };
}
function normalizedSnapshot(value: unknown, snapshots: Dict, names: readonly string[]): Dict {
  const copy = { ...record(value) };
  for (const section of ["dependencies", "optionalDependencies"]) {
    if (copy[section] === undefined) continue;
    copy[section] = Object.fromEntries(Object.entries(record(copy[section])).map(([name, version]) => {
      assert.equal(typeof version, "string");
      return [name, normalize(Object.hasOwn(snapshots, String(version)) ? String(version) : `${name}@${String(version)}`, names)];
    }));
  }
  return copy;
}
async function rangeAndEdgeAudit(before: Dict, after: Dict, names: readonly string[], sem: Semver): Promise<Dict> {
  const old = record(before["snapshots"]), next = record(after["snapshots"]), groups = new Map<string, { old: string[]; next: string[] }>();
  for (const [section, snapshots] of [["old", old], ["next", next]] as const) for (const key of Object.keys(snapshots)) {
    if (names.includes(coordinate(key).name)) continue;
    const tag = normalize(key, names), group = groups.get(tag) ?? { old: [], next: [] }; group[section].push(key); groups.set(tag, group);
  }
  const unexpected: Dict[] = [], checks: Dict[] = [], cache = new Map<string, Promise<Dict>>();
  const published = (parent: string): Promise<Dict> => { let value = cache.get(parent); if (!value) { const part = coordinate(parent); value = metadata(part.name, part.version); cache.set(parent, value); } return value; };
  for (const [tag, group] of groups) {
    if (!group.old.length || !group.next.length) { unexpected.push({ tag, reason: "unrequested snapshot context added/deleted", ...group }); continue; }
    const expected = normalizedSnapshot(old[group.old[0]!], old, names);
    for (const key of group.old) if (!isDeepStrictEqual(expected, normalizedSnapshot(old[key], old, names))) unexpected.push({ tag, locator: key, reason: "distinct old snapshot semantics would be merged" });
    for (const key of group.next) {
      const current = record(next[key]);
      if (!isDeepStrictEqual(expected, normalizedSnapshot(current, next, names))) unexpected.push({ tag, locator: key, reason: "unrequested edge or non-edge snapshot metadata changed", before: group.old.map((name) => ({ locator: name, snapshot: old[name] })), after: current });
      for (const section of ["dependencies", "optionalDependencies"]) for (const [name, rawVersion] of Object.entries(record(current[section] ?? {}))) {
        if (!names.includes(name)) continue;
        const info = await published(base(key)), declared = record(info[section] ?? {})[name] ?? (section === "dependencies" ? record(info["peerDependencies"] ?? {})[name] : undefined);
        const reference = String(rawVersion), version = Object.hasOwn(next, reference) ? coordinate(reference).version : base(reference);
        const valid = typeof declared === "string" && sem.satisfies(version, declared);
        checks.push({ parent: base(key), section, name, after: rawVersion, declaredRange: declared, parentIntegrity: record(info["dist"])["integrity"], satisfies: valid });
        if (!valid) unexpected.push({ locator: key, section, name, reason: "published parent range mismatch" });
      }
    }
  }
  return { namedLeafRangeChecks: checks, unexpectedEdges: unexpected };
}

async function preserveSource(consumer: string, out: string, before: FileRow[]): Promise<boolean> {
  const after = await census(consumer, before.map((row) => row.path)); await save(out, "after-census.json", after);
  const changed = after.filter((row, i) => !isDeepStrictEqual(row, before[i])).map((row) => row.path);
  const manifests = before.filter((row) => row.path.endsWith("package.json") || row.path === "pnpm-workspace.yaml" || row.path === ".npmrc" || row.path === ".node-version");
  await save(out, "manifest-config-census.json", { before: manifests, after: after.filter((row) => manifests.some((item) => item.path === row.path)), changedTrackedPaths: changed, untracked: (await git(consumer, "ls-files", "--others", "--exclude-standard")).trim().split("\n").filter(Boolean) });
  return changed.every((path) => path === "pnpm-lock.yaml") && (await git(consumer, "ls-files", "--others", "--exclude-standard")).trim() === "";
}
function options(): Record<string, string> {
  const values: Record<string, string> = {}; const args = process.argv.slice(2); assert.equal(args.length, 10);
  for (let i = 0; i < args.length; i += 2) { const key = args[i]!; assert.ok(["--selection", "--consumer", "--output", "--tools", "--canonical"].includes(key) && !values[key]); values[key] = args[i + 1]!; }
  return values;
}
async function main(): Promise<void> {
  const args = options(), out = resolve(args["--output"]!), tools = resolve(args["--tools"]!), consumer = resolve(args["--consumer"]!);
  assert.ok(isAbsolute(args["--output"]!) && isAbsolute(args["--tools"]!) && isAbsolute(args["--consumer"]!));
  assert.ok(outside(consumer, out) && outside(out, consumer) && outside(consumer, tools) && outside(tools, consumer) && outside(out, tools) && outside(tools, out), "Tool/output directories must be outside consumer and separate");
  await mkdir(out); const report: Dict = { status: "started", rootReviewRequired: true, candidateAccepted: false, targetConstructed: false, physicalLifecycleExecuted: false, sourceFreezePerformed: false };
  let before: FileRow[] | undefined, updateStarted = false;
  try {
    assert.equal(process.platform, "linux", "Resolver is Linux-only; never run on the user host"); assert.equal(process.arch, "x64"); assert.equal(process.versions.node, "24.22.3"); assert.equal(process.env["GITHUB_ACTIONS"], "true");
    assert.equal(process.env["GITHUB_REPOSITORY"], "agent-teams-ai/.github");
    assert.equal(process.env["GITHUB_EVENT_NAME"], "push"); assert.equal(process.env["GITHUB_REF"], "refs/heads/test/docs-source-edge-alignment-20261203"); const key = args["--selection"]!; assert.ok(Object.hasOwn(SOURCES, key)); const source = SOURCES[key as keyof typeof SOURCES]; const selectedNames: readonly string[] = source.names;
    assert.equal(await realpath(consumer), consumer); assert.equal((await git(consumer, "rev-parse", "HEAD")).trim(), source.revision); assert.equal((await git(consumer, "rev-parse", "HEAD^{tree}")).trim(), source.tree); assert.equal((await git(consumer, "status", "--porcelain=v1", "--untracked-files=all")).trim(), "");
    const free = await statfs(consumer, { bigint: true }); report["freeBytesBefore"] = String(free.bavail * free.bsize); assert.ok(free.bavail * free.bsize >= 8n * 1024n ** 3n, "Fresh runner needs at least8GiB before optional materialization");
    const lockBefore = await readFile(join(consumer, "pnpm-lock.yaml")); assert.equal(sha(lockBefore), source.lock); await writeFile(join(out, "before.pnpm-lock.yaml"), lockBefore);
    before = await census(consumer, (await git(consumer, "ls-files", "-z")).split("\0").filter(Boolean)); await save(out, "before-census.json", before);
    const manifest = record(JSON.parse(await readFile(join(consumer, "package.json"), "utf8"))); assert.equal(manifest["packageManager"], "pnpm@11.18.0");
    for (const section of ["dependencies", "devDependencies", "optionalDependencies"]) for (const name of selectedNames) assert.equal(record(manifest[section] ?? {})[name], undefined, `Selected leaf is now direct: ${name}`);
    await mkdir(tools);
    const env = { ...process.env, NODE_OPTIONS: "", NODE_PATH: "", PNPM_HOME: join(tools, "pnpm-home"), XDG_CACHE_HOME: join(tools, "xdg-cache"), XDG_DATA_HOME: join(tools, "xdg-data"), XDG_STATE_HOME: join(tools, "xdg-state"), NODE_COMPILE_CACHE: join(tools, "node-compile"), npm_config_pm_on_fail: "error", npm_config_userconfig: join(tools, "empty.npmrc"), npm_config_globalconfig: join(tools, "empty.npmrc"), npm_config_store_dir: join(tools, "store"), npm_config_cache_dir: join(tools, "metadata-cache") }; await writeFile(env.npm_config_userconfig, "");
    await save(out, "actual-tool-versions.json", { node: process.versions.node, nodePath: await realpath(process.execPath), nodeSHA256: sha(await readFile(process.execPath)), platform: process.platform, arch: process.arch, expectedArchives: TOOLS, pnpmObserved: false, source });
    const [pnpmRoot, yamlRoot, semverRoot, legacyPath] = await bootstrap(tools, out, env); assert.ok(pnpmRoot && yamlRoot && semverRoot && legacyPath);
    const require = createRequire(import.meta.url), yaml: unknown = require(join(yamlRoot, "dist/index.js")), sem: unknown = require(join(semverRoot, "index.js")), legacy: unknown = await import(pathToFileURL(legacyPath).href); assert.ok(parser(yaml) && semver(sem) && inspector(legacy));
    assert.ok(sem.satisfies(process.versions.node, String(record(manifest["engines"])["node"])));
    assert.ok(sem.satisfies("11.18.0", String(record(manifest["engines"])["pnpm"])));
    const canonicalBytes = await readFile(resolve(args["--canonical"]!)); assert.equal(sha(canonicalBytes), CLOSURE); const lockBeforeValue = record(yaml.parse(lockBefore.toString("utf8")));
    const inspect = (value: Buffer): Dict => { const observed = legacy.createSelectedLockDraft({ sourceLockBytes: value, closureBytes: canonicalBytes, expectedClosureDigest: `sha256:${CLOSURE}`, yaml, mode: "inspect" }); assert.equal(observed.bytes, undefined); assert.equal(observed.report["selectedLock"], null); return observed.report; };
    await save(out, "collisions-before.json", inspect(lockBefore));
    const pnpm = [process.execPath, join(pnpmRoot, "bin/pnpm.mjs")]; const version = await run(out, "pnpm-version", [...pnpm, "--version", "--pm-on-fail=error"], consumer, env, 60_000); assert.equal(version.exitCode, 0); assert.equal((await readFile(join(out, "pnpm-version.log"), "utf8")).trim(), "11.18.0");
    await save(out, "actual-tool-versions.json", { node: process.versions.node, nodePath: await realpath(process.execPath), nodeSHA256: sha(await readFile(process.execPath)), platform: process.platform, arch: process.arch, pinnedArchives: TOOLS, pnpmBundleSHA256: sha(await readFile(join(pnpmRoot, "dist/pnpm.mjs"))), retainedInspectorSHA256: INSPECTOR_SHA, source, runId: process.env["GITHUB_RUN_ID"], runAttempt: process.env["GITHUB_RUN_ATTEMPT"] });
    const common = ["--ignore-scripts", "--ignore-pnpmfile", "--pm-on-fail=error", "--engine-strict", "--config.strict-peer-dependencies=true", `--store-dir=${join(tools, "store")}`, `--cache-dir=${join(tools, "metadata-cache")}`];
    const command = [...pnpm, "update", ...source.names, "--lockfile-only", ...common, "--reporter=append-only"];
    await save(out, "resolver-selection.json", { command, noLatest: true, noNoSave: true, sourcePolicyUnchanged: true, materializationAllowedOnDisposableLinux: true, lockOnlyMaterializationCause: "unknown; do not infer --no-save causality", oneUpdateOnly: true });
    updateStarted = true; const update = await run(out, "update", command, consumer, env); report["update"] = update;
    const lockAfter = await readFile(join(consumer, "pnpm-lock.yaml")); await writeFile(join(out, "candidate.pnpm-lock.yaml"), lockAfter); report["candidateSHA256"] = sha(lockAfter); await writeFile(join(out, "before-after.patch"), await git(consumer, "diff", "--binary", "--no-ext-diff", "--no-textconv", "--", "pnpm-lock.yaml"));
    const custody = await preserveSource(consumer, out, before); report["trackedInputsUnchangedExceptLock"] = custody; const afterValue = record(yaml.parse(lockAfter.toString("utf8")));
    const names = inventoryChanges(lockBeforeValue, afterValue, source.names), edges = await rangeAndEdgeAudit(lockBeforeValue, afterValue, source.names, sem); await save(out, "named-leaf-delta.json", { ...names, ...edges });
    const leafSRI: Dict[] = [];
    for (const [identity, value] of Object.entries(record(afterValue["packages"]))) {
      const parsed = coordinate(identity); if (!selectedNames.includes(parsed.name)) continue;
      const info = await metadata(parsed.name, parsed.version), integrity = record(record(value)["resolution"])["integrity"];
      assert.equal(integrity, record(info["dist"])["integrity"], `Named leaf SRI differs: ${identity}`); leafSRI.push({ identity, integrity });
    }
    await save(out, "named-leaf-sri.json", leafSRI);
    const collisions = inspect(lockAfter); await save(out, "collisions-after.json", collisions); report["collisionOutcome"] = collisions["outcome"];
    assert.equal(update.exitCode, 0, "Resolver failed; candidate is retained only for forensic review"); assert.ok(custody, "Manifest/config/source mutation rejected"); assert.deepEqual(names["unexpectedNameOrVersionChanges"], []); assert.deepEqual(edges["unexpectedEdges"], []);
    const frozen = await run(out, "frozen-offline", [...pnpm, "install", "--lockfile-only", "--frozen-lockfile", "--offline", ...common], consumer, env); assert.equal(frozen.exitCode, 0); assert.equal(sha(await readFile(join(consumer, "pnpm-lock.yaml"))), sha(lockAfter));
    const peers = await run(out, "peers", [...pnpm, "peers", "check", "--lockfile-only", "--pm-on-fail=error"], consumer, env); assert.equal(peers.exitCode, 0); assert.ok(await preserveSource(consumer, out, before)); assert.equal(sha(await readFile(join(consumer, "pnpm-lock.yaml"))), sha(lockAfter));
    assert.equal((await git(consumer, "rev-parse", "HEAD")).trim(), source.revision); assert.equal((await git(consumer, "diff", "--cached", "--name-only")).trim(), "");
    report["status"] = collisions["outcome"] === "inspection-clear" ? "candidate-requires-root-review" : "candidate-with-remaining-collisions";
    if (collisions["outcome"] !== "inspection-clear") process.exitCode = 1;
  } catch (error) { report["status"] = "refused-or-failed"; report["error"] = error instanceof Error ? error.message : String(error); process.exitCode = 1; }
  finally {
    if (updateStarted) {
      try {
        const actual = await readFile(join(consumer, "pnpm-lock.yaml")), prior = report["candidateSHA256"];
        if (typeof prior === "string" && prior !== sha(actual)) await writeFile(join(out, "candidate-after-update.pnpm-lock.yaml"), await readFile(join(out, "candidate.pnpm-lock.yaml")));
        await writeFile(join(out, "candidate.pnpm-lock.yaml"), actual); report["finalCandidateSHA256"] = sha(actual); report["candidateFileRole"] = "actual post-command bytes; not accepted source";
      } catch (error) { report["finalLockCaptureError"] = String(error); process.exitCode = 1; }
      try { await writeFile(join(out, "before-after.patch"), await git(consumer, "diff", "--binary", "--no-ext-diff", "--no-textconv", "--", "pnpm-lock.yaml")); } catch (error) { report["finalDiffCaptureError"] = String(error); process.exitCode = 1; }
      if (before) {
        try { const custody = await preserveSource(consumer, out, before); report["finalTrackedInputCustody"] = custody; assert.ok(custody, "Final input custody changed"); }
        catch (error) { report["finalCustodyError"] = String(error); report["status"] = "refused-final-custody"; process.exitCode = 1; }
      }
    }
    try { const free = await statfs(consumer, { bigint: true }); report["freeBytesAfter"] = String(free.bavail * free.bsize); } catch (error) { report["diskObservationError"] = String(error); process.exitCode = 1; }
    await save(out, "report.json", report);
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) void main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
