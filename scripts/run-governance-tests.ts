import assert from "node:assert/strict";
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
import { runQualityCommand } from "./quality-process.ts";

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
  frozenV14: string[];
} {
  assert.equal(new Set(files).size, files.length, "Governance test census contains duplicates");
  assert.ok(
    files.includes(FROZEN_SUCCESSOR_TEST),
    "Frozen source-successor test is missing from the complete census",
  );
  assert.ok(files.includes(FROZEN_V14_TEST), "Frozen V14 test is missing from the complete census");
  assert.ok(
    files.includes(featureTest),
    "Feature Module Standard test is missing from the complete census",
  );
  assert.ok(
    files.every((file) => scriptTest.test(file) || file === featureTest),
    "Unexpected governance test path",
  );
  return {
    current: files.filter((file) => file !== FROZEN_SUCCESSOR_TEST && file !== FROZEN_V14_TEST),
    historical: [FROZEN_SUCCESSOR_TEST],
    frozenV14: [FROZEN_V14_TEST],
  };
}

export async function createHistoricalTestCwd(
  root = repository,
): Promise<{ cwd: string; cleanup: () => Promise<void> }> {
  const cwd = await mkdtemp(join(await realpath(tmpdir()), "central-frozen-successor-test-"));
  const cleanup = () => rm(cwd, { recursive: true, force: true });
  try {
    for (const path of ["package.json", "pnpm-lock.yaml"]) {
      const { stdout } = await runQualityCommand({
        command: "git",
        args: ["show", `${HISTORICAL_INSTALL_REVISION}:${path}`],
        cwd: root,
      });
      await writeFile(join(cwd, path), stdout);
    }
    for (const path of workflows) {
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

/** The qualified V14 test binds HEAD and import-relative files to its finite source.
 * Run its exact bytes once in that whole historical checkout, never patch its fixtures. */
export async function createFrozenV14TestCheckout(
  root = repository,
): Promise<{ cwd: string; cleanup: () => Promise<void> }> {
  const source = await realpath(root);
  const git = async (args: string[], cwd?: string): Promise<string> =>
    (await runQualityCommand({ command: "git", args, cwd: cwd ?? source })).stdout;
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
    assert.deepEqual(
      await readFile(join(source, path)),
      Buffer.from(await git(["show", `${FROZEN_V14_REVISION}:${path}`])),
      "Frozen V14 dependency control differs from the current installation: " + path,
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
    // controls above match; the historical test and production source stay intact.
    const linkedDependencies = join(cwd, "node_modules");
    await mkdir(linkedDependencies);
    for (const entry of await readdir(dependencies)) {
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
  const signal = AbortSignal.timeout(GOVERNANCE_TEST_TIMEOUT_MS);
  const currentPassed = await runGovernanceTestBatch(
    partition.current.map((file) => join(repository, file)),
    repository,
    signal,
  );
  const historical = await createHistoricalTestCwd();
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
  const frozenV14 = await createFrozenV14TestCheckout();
  try {
    const frozenV14Passed = await runGovernanceTestBatch(
      partition.frozenV14.map((file) => join(frozenV14.cwd, file)),
      frozenV14.cwd,
      signal,
    );
    assert.ok(
      currentPassed && historicalPassed && frozenV14Passed,
      "Governance tests failed; current, frozen V1 and frozen V14 partitions were executed",
    );
  } finally {
    await frozenV14.cleanup();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await runGovernanceTests();
}
