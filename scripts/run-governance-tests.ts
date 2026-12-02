import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  glob,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve as resolvePath } from "node:path";
import { run } from "node:test";
import { tap } from "node:test/reporters";
import { fileURLToPath } from "node:url";
import { getQualityCommandOutput, runQualityCommand } from "./quality-process.ts";

const repository = fileURLToPath(new URL("../", import.meta.url));
export const FROZEN_SUCCESSOR_TEST = "scripts/check-docs-source-successor-v1.test.mts";
export const HISTORICAL_INSTALL_REVISION = "5abed741aff64506d0e9f87f76541a4e93af7e4a";
export const FROZEN_V14_TEST = "scripts/runtime-admission-source-successor-v14.test.ts";
export const FROZEN_V14_REVISION = "eaeac7c457c11460c0158f75e503116a0a4eb025";
export const FROZEN_V14_TREE = "1c5cfbf0c3c5f48ab29bbd0056a23dfdc188f3bc";
export const FROZEN_V14_TEST_BLOB = "213187f9d23a252d802347ba0be25d6e88cce230";
// The qualified V14 SOURCE_INPUTS roster plus its read-only provider helper.
// Bind current borrowed helpers too, before routing their retained tests away.
export const FROZEN_V14_INPUTS = Object.freeze([
  "scripts/runtime-admission-source-successor-v14.ts",
  FROZEN_V14_TEST,
  "scripts/runtime-admission-source-successor-v14-target.ts",
  "scripts/runtime-admission-source-successor-v7-owners.ts",
  "scripts/runtime-admission-source-successor-v7-owners.test.ts",
  "scripts/runtime-admission-source-successor-v7-target.ts",
  "scripts/runtime-admission-source-successor-v14-target.test.ts",
  ".github/workflows/runtime-admission-source-successor-v14.yml",
  "tsconfig.runtime-admission-source-successor-v14.json",
  "scripts/runtime-admission-source-successor-v14-provider.ts",
]);
const frozenV14DependencyControls = [
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  ".npmrc",
];
export const GOVERNANCE_TEST_TIMEOUT_MS = 600_000;
const featureTest = "tools/feature-module-standard/check.test.mjs";
const scriptTest = /^scripts\/(?:[^/]+\/)*[^/]+\.test\.(?:mjs|mts|ts)$/u;
const workflows = [
  ".github/workflows/docs-cohort-authority-evolution-v8.yml",
  ".github/workflows/docs-source-successor-v1.yml",
];

export const FROZEN_V4_TEST = "scripts/runtime-admission-source-successor-v4.test.ts";
export const FROZEN_V4_TEST_BLOB = "41947395c12cffa9282fe24e36928cd491f48f90";
export const HISTORICAL_PNPM_VERSION = "11.18.0";
const historicalManagerUrl = "https://registry.npmjs.org/pnpm/-/pnpm-11.18.0.tgz";

export interface HistoricalManagerArtifact {
  readonly bytes: number;
  readonly sha256: string;
  readonly integrity: string;
}
// Verified by Engineering original 46975504086/1 at afccaf2385a100220a5cb5809ec1f337c503bf33.
// Descriptor SHA256 dd2d73856f6a7886dab1219e5a3cf3f1a11abf889cbb5c524f366eb6fe2233c8;
// registry signature and publication/build provenance were checked before execution.
// This is a real historical metadata-only manager, not a patched ordinary runtime.
export const HISTORICAL_MANAGER_ARTIFACT: HistoricalManagerArtifact | null = Object.freeze({
  bytes: 8771179,
  sha256: "29c35ca8d2a287988fdee3e0f36e07d9b93783f567b579b7fd5b798a4563dd81",
  integrity:
    "sha512-M9g8d9qC9J+6g2klxvG4QRgewxMrZwY5vQEvcHX1x89jTF+HAUfBmq50ePrAHfCdiJLogEVIlu3SPumzN1dWPA==",
});

function requireHistoricalManagerArtifact(
  selected: HistoricalManagerArtifact | null = HISTORICAL_MANAGER_ARTIFACT,
): HistoricalManagerArtifact {
  assert.ok(selected !== null, "Historical metadata manager artifact is not verified");
  assert.ok(
    Number.isSafeInteger(selected.bytes) &&
      selected.bytes > 0 &&
      selected.bytes <= 16 * 1024 * 1024,
  );
  assert.match(selected.sha256, /^[0-9a-f]{64}$/u);
  assert.match(selected.integrity, /^sha512-[A-Za-z0-9+/]{86}==$/u);
  return selected;
}

export function assertHistoricalManagerArchive(
  bytes: Buffer,
  selected: HistoricalManagerArtifact | null = HISTORICAL_MANAGER_ARTIFACT,
): void {
  const verified = requireHistoricalManagerArtifact(selected);
  assert.equal(bytes.length, verified.bytes, "Historical manager archive size drift");
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    verified.sha256,
    "Historical manager archive hash drift",
  );
  assert.equal(
    "sha512-" + createHash("sha512").update(bytes).digest("base64"),
    verified.integrity,
    "Historical manager archive integrity drift",
  );
}

export function assertHistoricalArchiveCensus(
  names: readonly string[],
  details: readonly string[],
): void {
  assert.ok(names.length > 0 && names.length <= 10_000);
  assert.equal(
    new Set(names).size,
    names.length,
    "Historical manager archive has duplicate members",
  );
  assert.equal(details.length, names.length, "Historical manager archive listing is incomplete");
  for (const [index, name] of names.entries()) {
    const normalized = name.endsWith("/") ? name.slice(0, -1) : name;
    assert.ok(
      (normalized.startsWith("package/") ||
        (normalized === "package" && details[index]![0] === "d")) &&
        !normalized.includes("\\") &&
        !/[\0\r\n]/u.test(normalized) &&
        normalized.split("/").every((part) => part !== "" && part !== "." && part !== ".."),
      "Historical manager archive has an unbound path",
    );
    assert.ok(
      ["-", "d"].includes(details[index]![0]!),
      "Historical manager archive must contain only regular files and directories",
    );
  }
  assert.ok(names.includes("package/package.json") && names.includes("package/bin/pnpm.mjs"));
}

export interface HistoricalManagerInstallation {
  readonly directory: string;
  readonly bin: string;
  readonly verify: () => Promise<void>;
  readonly cleanup: () => Promise<void>;
}

export function remainingMetadataBudget(
  deadline: number,
  now = Date.now(),
  commandLimit = 60_000,
): number {
  assert.ok(Number.isSafeInteger(now) && now >= 0, "Invalid metadata replay clock");
  assert.ok(Number.isSafeInteger(deadline) && deadline > now, "Metadata replay budget expired");
  assert.ok(
    Number.isSafeInteger(commandLimit) &&
      commandLimit > 0 &&
      commandLimit <= GOVERNANCE_TEST_TIMEOUT_MS,
  );
  return Math.min(commandLimit, deadline - now);
}

interface ReplayBudget {
  readonly signal: AbortSignal;
  readonly deadline: number;
}

function replayCommandBudget(budget: ReplayBudget | undefined): {
  signal?: AbortSignal;
  timeoutMs?: number;
} {
  if (budget === undefined) {
    return {};
  }
  budget.signal.throwIfAborted();
  return { signal: budget.signal, timeoutMs: remainingMetadataBudget(budget.deadline) };
}

/** Fetch/extract exact reviewed bytes without starting either package manager. */
export async function createHistoricalMetadataManager(
  signal: AbortSignal,
  deadline: number,
): Promise<HistoricalManagerInstallation> {
  const budget = (): number => {
    signal.throwIfAborted();
    return remainingMetadataBudget(deadline);
  };
  budget();
  const selected = requireHistoricalManagerArtifact();
  const directory = await mkdtemp(
    join(await realpath(tmpdir()), "central-historical-pnpm-metadata-"),
  );
  const cleanup = () => rm(directory, { recursive: true, force: true });
  try {
    const response = await fetch(historicalManagerUrl, {
      redirect: "error",
      signal: AbortSignal.any([signal, AbortSignal.timeout(budget())]),
    });
    assert.ok(response.ok, "Historical metadata archive fetch failed: HTTP " + response.status);
    const declared = response.headers.get("content-length");
    if (declared !== null) {
      assert.equal(Number(declared), selected.bytes);
    }
    assert.ok(response.body !== null, "Historical manager archive has no response body");
    const reader = response.body.getReader(),
      chunks: Buffer[] = [];
    let received = 0;
    try {
      for (;;) {
        budget();
        const next = await reader.read();
        if (next.done) {
          break;
        }
        received += next.value.byteLength;
        assert.ok(
          received <= selected.bytes,
          "Historical manager archive exceeds its exact byte bound",
        );
        chunks.push(Buffer.from(next.value));
      }
    } finally {
      await reader.cancel();
    }
    budget();
    const bytes = Buffer.concat(chunks, received);
    assertHistoricalManagerArchive(bytes, selected);
    const archive = join(directory, "pnpm-11.18.0.tgz");
    await writeFile(archive, bytes, { flag: "wx" });
    const list = async (verbose: boolean): Promise<string[]> => {
      const result = await runQualityCommand({
        command: "tar",
        args: [
          "--list",
          ...(verbose ? ["--verbose"] : []),
          "--gzip",
          "--file",
          archive,
          "--quoting-style=literal",
        ],
        cwd: directory,
        signal,
        timeoutMs: budget(),
      });
      return result.stdout.trimEnd().split("\n");
    };
    const names = await list(false),
      details = await list(true);
    assertHistoricalArchiveCensus(names, details);
    await runQualityCommand({
      command: "tar",
      args: [
        "--extract",
        "--gzip",
        "--file",
        archive,
        "--directory",
        directory,
        "--no-same-owner",
        "--no-same-permissions",
      ],
      cwd: directory,
      signal,
      timeoutMs: budget(),
    });
    const installed: { path: string; bytes: number; sha256: string }[] = [];
    for (const [index, path] of names.entries()) {
      budget();
      const local = join(directory, path),
        info = await lstat(local);
      assert.ok(!info.isSymbolicLink());
      if (details[index]![0] === "d") {
        assert.ok(info.isDirectory());
      } else {
        assert.ok(info.isFile());
        const content = await readFile(local);
        installed.push({
          path,
          bytes: content.length,
          sha256: createHash("sha256").update(content).digest("hex"),
        });
      }
    }
    const packageValue: unknown = JSON.parse(
      await readFile(join(directory, "package/package.json"), "utf8"),
    );
    assert.ok(
      packageValue !== null && typeof packageValue === "object" && "version" in packageValue,
    );
    assert.equal(packageValue.version, HISTORICAL_PNPM_VERSION);
    const bin = join(directory, "bin");
    await mkdir(bin);
    // This is a normal path to the real published executable, not a response shim.
    await symlink(join(directory, "package/bin/pnpm.mjs"), join(bin, "pnpm"));
    const verify = async (): Promise<void> => {
      budget();
      assertHistoricalManagerArchive(await readFile(archive), selected);
      for (const image of installed) {
        budget();
        const local = join(directory, image.path),
          info = await lstat(local);
        assert.ok(info.isFile() && !info.isSymbolicLink(), "Historical manager file type drift");
        const content = await readFile(local);
        assert.equal(content.length, image.bytes, "Historical manager file size drift");
        assert.equal(
          createHash("sha256").update(content).digest("hex"),
          image.sha256,
          "Historical manager file hash drift",
        );
      }
      assert.equal(await realpath(join(bin, "pnpm")), join(directory, "package/bin/pnpm.mjs"));
    };
    await verify();
    return { directory, bin, verify, cleanup };
  } catch (error) {
    await cleanup();
    throw error;
  }
}

export function assertFrozenMetadataTest(
  relative: string,
  bytes: Buffer,
  allowed: ReadonlyMap<string, string>,
): void {
  assert.ok(allowed.has(relative), "Only an exact retained test may use the historical manager");
  const blob = createHash("sha1")
    .update("blob " + bytes.length + "\0")
    .update(bytes)
    .digest("hex");
  assert.equal(blob, allowed.get(relative), "Frozen metadata test bytes changed");
}

export async function runFrozenMetadataTestBatch(
  relative: string,
  cwd: string,
  manager: HistoricalManagerInstallation,
  allowed: ReadonlyMap<string, string>,
  signal: AbortSignal,
  deadline: number,
): Promise<boolean> {
  signal.throwIfAborted();
  const file = join(cwd, relative);
  assertFrozenMetadataTest(relative, await readFile(file), allowed);
  await manager.verify();
  const remaining = deadline - Date.now();
  assert.ok(
    Number.isSafeInteger(remaining) && remaining > 0,
    "Frozen metadata test budget expired",
  );
  const driver =
    "import assert from 'node:assert/strict';" +
    "import { runGovernanceTestBatch } from " +
    JSON.stringify(import.meta.url) +
    ";" +
    "assert.ok(await runGovernanceTestBatch(" +
    JSON.stringify([file]) +
    "," +
    JSON.stringify(cwd) +
    ",AbortSignal.timeout(" +
    remaining +
    ")));";
  // A physical CLI file avoids forwarding the eval driver's source to test workers.
  const driverPath = join(
    manager.directory,
    "metadata-runner-" + createHash("sha256").update(relative).digest("hex") + ".mjs",
  );
  await writeFile(driverPath, driver, { flag: "wx" });
  const environment: Record<string, string> = {};
  for (const [name, value] of Object.entries(process.env)) {
    if (typeof value === "string") {
      environment[name] = value;
    }
  }
  environment.PATH = manager.bin + ":" + (process.env.PATH ?? "");
  try {
    const result = await runQualityCommand({
      command: process.execPath,
      args: [driverPath],
      cwd,
      environment,
      signal,
      timeoutMs: remaining,
    });
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    return true;
  } catch (error) {
    const output = getQualityCommandOutput(error);
    if (output === null) {
      throw error;
    }
    process.stdout.write(output.stdout);
    process.stderr.write(output.stderr);
    return false;
  } finally {
    await rm(driverPath, { force: true });
    await manager.verify();
    signal.throwIfAborted();
  }
}

export async function discoverGovernanceTests(root = repository): Promise<string[]> {
  const files: string[] = [];
  for await (const path of glob(
    ["scripts/**/*.test.mjs", "scripts/**/*.test.mts", "scripts/**/*.test.ts"],
    { cwd: root },
  )) {
    assert.ok(
      (await lstat(join(root, path))).isFile(),
      `Governance test must be a regular file: ${path}`,
    );
    files.push(path.replaceAll("\\", "/"));
  }
  assert.ok(
    (await lstat(join(root, featureTest))).isFile(),
    "Feature Module Standard test must be a regular file",
  );
  return [...files, featureTest].toSorted();
}

export function partitionGovernanceTests(files: readonly string[]): {
  current: string[];
  historical: string[];
  frozenV4: string[];
  frozenV14: string[];
} {
  assert.equal(new Set(files).size, files.length, "Governance test census contains duplicates");
  assert.ok(
    files.includes(FROZEN_SUCCESSOR_TEST),
    "Frozen source-successor test is missing from the complete census",
  );
  assert.ok(files.includes(FROZEN_V14_TEST), "Frozen V14 test is missing from the complete census");
  assert.ok(files.includes(FROZEN_V4_TEST), "Frozen V4 test is missing from the complete census");
  assert.ok(
    files.includes(featureTest),
    "Feature Module Standard test is missing from the complete census",
  );
  assert.ok(
    files.every((file) => scriptTest.test(file) || file === featureTest),
    "Unexpected governance test path",
  );
  return {
    current: files.filter(
      (file) =>
        file !== FROZEN_SUCCESSOR_TEST && file !== FROZEN_V14_TEST && file !== FROZEN_V4_TEST,
    ),
    historical: [FROZEN_SUCCESSOR_TEST],
    frozenV4: [FROZEN_V4_TEST],
    frozenV14: [FROZEN_V14_TEST],
  };
}

export async function createHistoricalTestCwd(
  root = repository,
  budget?: ReplayBudget,
): Promise<{ cwd: string; cleanup: () => Promise<void> }> {
  replayCommandBudget(budget);
  const cwd = await mkdtemp(join(await realpath(tmpdir()), "central-frozen-successor-test-"));
  const cleanup = () => rm(cwd, { recursive: true, force: true });
  try {
    for (const path of ["package.json", "pnpm-lock.yaml"]) {
      const { stdout } = await runQualityCommand({
        command: "git",
        args: ["show", `${HISTORICAL_INSTALL_REVISION}:${path}`],
        cwd: root,
        ...replayCommandBudget(budget),
      });
      await writeFile(join(cwd, path), stdout);
    }
    for (const path of workflows) {
      replayCommandBudget(budget);
      const target = join(cwd, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, await readFile(join(root, path)));
    }
    return { cwd, cleanup };
  } catch (error) {
    await cleanup();
    throw error;
  }
}

/** Only the two current manager selectors differ from the frozen dependency graph. */
export function assertFrozenV14DependencyControl(
  path: string,
  current: Buffer,
  historical: Buffer,
): void {
  if (current.equals(historical)) {
    return;
  }
  const label = "Frozen V14 dependency control differs from the current installation: " + path;
  assert.equal(path, "package.json", label);
  const original = historical.toString("utf8");
  const oldManager = '"packageManager": "pnpm@11.18.0"';
  const oldFloor = '"pnpm": ">=11.17.0 <12"';
  assert.equal(original.split(oldManager).length, 2, label);
  assert.equal(original.split(oldFloor).length, 2, label);
  const expected = original
    .replace(oldManager, '"packageManager": "pnpm@11.28.10"')
    .replace(oldFloor, '"pnpm": ">=11.28.10 <12"');
  assert.deepEqual(current, Buffer.from(expected), label);
}

/** The qualified V14 test binds HEAD and import-relative files to its finite source.
 * Run its exact bytes once in that whole historical checkout, never patch its fixtures. */
export async function createFrozenV14TestCheckout(
  root = repository,
  budget?: ReplayBudget,
): Promise<{ cwd: string; cleanup: () => Promise<void> }> {
  replayCommandBudget(budget);
  const source = await realpath(root);
  const git = async (args: string[], cwd?: string): Promise<string> =>
    (
      await runQualityCommand({
        command: "git",
        args,
        cwd: cwd ?? source,
        ...replayCommandBudget(budget),
      })
    ).stdout;
  assert.equal(
    (await git(["rev-parse", `${FROZEN_V14_REVISION}^{tree}`])).trim(),
    FROZEN_V14_TREE,
    "Frozen V14 source tree must match its qualified revision",
  );
  assert.equal(
    (await git(["rev-parse", `${FROZEN_V14_REVISION}:${FROZEN_V14_TEST}`])).trim(),
    FROZEN_V14_TEST_BLOB,
    "Frozen V14 test identity changed",
  );
  const originalTest = Buffer.from(
    await git(["show", `${FROZEN_V14_REVISION}:${FROZEN_V14_TEST}`]),
  );
  for (const path of FROZEN_V14_INPUTS) {
    replayCommandBudget(budget);
    const expected =
      path === FROZEN_V14_TEST
        ? originalTest
        : Buffer.from(await git(["show", `${FROZEN_V14_REVISION}:${path}`]));
    assert.deepEqual(
      await readFile(join(source, path)),
      expected,
      "Current V14 input must retain the exact qualified bytes: " + path,
    );
  }
  for (const path of frozenV14DependencyControls) {
    replayCommandBudget(budget);
    assertFrozenV14DependencyControl(
      path,
      await readFile(join(source, path)),
      Buffer.from(await git(["show", `${FROZEN_V14_REVISION}:${path}`])),
    );
  }
  const dependencies = await realpath(join(source, "node_modules"));
  assert.ok((await lstat(dependencies)).isDirectory(), "Installed dependencies must exist");
  const cwd = await mkdtemp(join(await realpath(tmpdir()), "central-frozen-v14-test-"));
  const cleanup = () => rm(cwd, { recursive: true, force: true });
  try {
    // A local shared clone retains complete Git history without changing the
    // current checkout or registering mutable worktree metadata in its repository.
    await git(["clone", "--shared", "--no-checkout", "--", source, cwd]);
    await git(["checkout", "--detach", FROZEN_V14_REVISION], cwd);
    assert.equal((await git(["rev-parse", "HEAD"], cwd)).trim(), FROZEN_V14_REVISION);
    assert.equal((await git(["rev-parse", "HEAD^{tree}"], cwd)).trim(), FROZEN_V14_TREE);
    assert.deepEqual(await readFile(join(cwd, FROZEN_V14_TEST)), originalTest);
    // The installed dependency graph is shared only after its complete owning
    // controls above match except the exact two manager selectors; the historical
    // test, production source and dependency graph remain intact.
    const linkedDependencies = join(cwd, "node_modules");
    await mkdir(linkedDependencies);
    for (const entry of await readdir(dependencies)) {
      replayCommandBudget(budget);
      await symlink(join(dependencies, entry), join(linkedDependencies, entry));
    }
    assert.equal(
      (await git(["status", "--porcelain=v1", "--untracked-files=all"], cwd)).trim(),
      "",
      "Historical V14 checkout must remain clean",
    );
    return { cwd, cleanup };
  } catch (error) {
    await cleanup();
    throw error;
  }
}

export async function runGovernanceTestBatch(
  files: readonly string[],
  cwd: string,
  signal: AbortSignal,
): Promise<boolean> {
  assert.equal(
    process.env.NODE_TEST_CONTEXT,
    undefined,
    "Run the governance runner as an ordinary Node CLI, outside a test worker",
  );
  assert.ok(
    files.length > 0 && files.every((file) => file === resolvePath(file)),
    "Test batch requires absolute file paths",
  );
  const completed: string[] = [];
  const lifecycle = new AbortController();
  let success = true;
  const tests = run({
    files,
    cwd,
    concurrency: true,
    execArgv: [],
    signal: AbortSignal.any([signal, lifecycle.signal]),
    timeout: GOVERNANCE_TEST_TIMEOUT_MS,
  });
  tests.on("test:summary", (summary) => {
    if (summary.file !== undefined) {
      completed.push(resolvePath(cwd, summary.file));
    }
    if (!summary.success) {
      success = false;
    }
  });
  try {
    for await (const chunk of tests.compose(tap)) {
      const output: unknown = chunk;
      assert.ok(typeof output === "string");
      await new Promise<void>((resolve, reject) => {
        process.stdout.write(output, (error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    }
    assert.deepEqual(
      completed.toSorted(),
      [...files].toSorted(),
      "Every selected governance test file must complete exactly once",
    );
    return success;
  } finally {
    lifecycle.abort();
  }
}

export async function runGovernanceTests(): Promise<void> {
  const partition = partitionGovernanceTests(await discoverGovernanceTests());
  const deadline = Date.now() + GOVERNANCE_TEST_TIMEOUT_MS;
  const signal = AbortSignal.timeout(GOVERNANCE_TEST_TIMEOUT_MS);
  const currentPassed = await runGovernanceTestBatch(
    partition.current.map((file) => join(repository, file)),
    repository,
    signal,
  );
  const historical = await createHistoricalTestCwd(repository, { signal, deadline });
  let historicalPassed: boolean;
  try {
    historicalPassed = await runGovernanceTestBatch(
      partition.historical.map((file) => join(repository, file)),
      historical.cwd,
      signal,
    );
  } finally {
    await historical.cleanup();
  }
  const manager = await createHistoricalMetadataManager(signal, deadline);
  try {
    const allowed = new Map([
      [FROZEN_V4_TEST, FROZEN_V4_TEST_BLOB],
      [FROZEN_V14_TEST, FROZEN_V14_TEST_BLOB],
    ]);
    const frozenV4Passed = await runFrozenMetadataTestBatch(
      partition.frozenV4[0]!,
      repository,
      manager,
      allowed,
      signal,
      deadline,
    );
    const frozenV14 = await createFrozenV14TestCheckout(repository, { signal, deadline });
    try {
      const frozenV14Passed = await runFrozenMetadataTestBatch(
        partition.frozenV14[0]!,
        frozenV14.cwd,
        manager,
        allowed,
        signal,
        deadline,
      );
      assert.ok(
        currentPassed && historicalPassed && frozenV4Passed && frozenV14Passed,
        "Governance tests failed; current, frozen V1, frozen V4 and frozen V14 partitions were executed",
      );
    } finally {
      await frozenV14.cleanup();
    }
  } finally {
    await manager.cleanup();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await runGovernanceTests();
}
