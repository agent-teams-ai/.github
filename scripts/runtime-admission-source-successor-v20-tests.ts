import assert from "node:assert/strict";
import { lstat, mkdir, mkdtemp, readFile, readdir, realpath, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createFrozenV14TestCheckout,
  createHistoricalMetadataManager,
  createHistoricalTestCwd,
  discoverGovernanceTests,
  partitionGovernanceTests,
  runFrozenMetadataTestBatch,
  runGovernanceTestBatch,
  GOVERNANCE_TEST_TIMEOUT_MS,
  FROZEN_V4_TEST,
  FROZEN_V4_TEST_BLOB,
  FROZEN_V14_TEST,
  FROZEN_V14_TEST_BLOB,
} from "./run-governance-tests.ts";
import { runQualityCommand, getQualityCommandOutput } from "./quality-process.ts";
import { BOOTSTRAP_INPUTS } from "./runtime-admission-source-successor-v14.ts";
import {
  blobSHA,
  mapping,
  FROZEN_PREDECESSOR_IMAGES,
  FROZEN_V19_SHA,
} from "./runtime-admission-source-successor-v20.ts";
const repository = fileURLToPath(new URL("../", import.meta.url));
export const FROZEN_V19_TEST = "scripts/runtime-admission-source-successor-v19.test.ts";
export const FROZEN_V19_TREE = "4c9d76285d647abce79a88a213d7a6dda96eb378";
export const FULL_CHECK_PREFIX: readonly (readonly string[])[] = Object.freeze([
  ["pnpm", "quality:lint"],
  ["pnpm", "quality:boundaries"],
  ["pnpm", "quality:typecheck"],
  ["pnpm", "format:check"],
  ["pnpm", "renovate:validate"],
  ["pnpm", "governance:validate"],
  ["pnpm", "governance:cohorts:append-only"],
  ["node", "scripts/check-community-files.mjs"],
  ["node", "scripts/check-reviewrouter-workflow.mjs"],
  ["pnpm", "test:critical"],
]);
export function assertFullCheckRecipe(manifest: unknown): void {
  const scripts = mapping(mapping(manifest).scripts);
  assert.equal(
    scripts.precheck,
    "node scripts/compiler-floor.ts && node scripts/check-quality-scope.mjs",
  );
  assert.equal(
    scripts.check,
    [...FULL_CHECK_PREFIX.map((row) => row.join(" ")), "pnpm test"].join(" && "),
  );
  assert.equal(scripts.test, "node scripts/run-governance-tests.ts");
}
export function partitionSource20Tests(files: readonly string[]) {
  const before = partitionGovernanceTests(files);
  assert.equal(before.current.filter((path) => path === FROZEN_V19_TEST).length, 1);
  const after = {
    ...before,
    current: before.current.filter((path) => path !== FROZEN_V19_TEST),
    frozenV19: [FROZEN_V19_TEST],
  };
  assert.deepEqual(
    [
      ...after.current,
      ...after.historical,
      ...after.frozenV4,
      ...after.frozenV14,
      ...after.frozenV19,
    ].toSorted(),
    [...files].toSorted(),
    "Every original test file must execute exactly once",
  );
  return { before, after };
}
export function assertFrozenV19DependencyControl(
  path: string,
  current: Buffer,
  retained: Buffer,
): void {
  assert.ok(BOOTSTRAP_INPUTS.includes(path));
  assert.ok(
    current.equals(retained),
    "V19 replay requires exact unchanged dependency/bootstrap control: " + path,
  );
}
/** Physical retained-source replay only: full frozen test and source bytes, no assertion/port substitutions. */
export async function createFrozenV19TestCheckout(
  root: string,
  signal: AbortSignal,
  deadline: number,
) {
  const source = await realpath(root);
  const git = async (args: string[], cwd = source) => {
    signal.throwIfAborted();
    assert.ok(deadline > Date.now());
    return (
      await runQualityCommand({
        command: "git",
        args,
        cwd,
        signal,
        timeoutMs: deadline - Date.now(),
      })
    ).stdout;
  };
  assert.equal((await git(["rev-parse", `${FROZEN_V19_SHA}^{tree}`])).trim(), FROZEN_V19_TREE);
  for (const [path, blob] of FROZEN_PREDECESSOR_IMAGES) {
    assert.equal(
      blobSHA(await readFile(join(source, path))),
      blob,
      "Current frozen V19 byte drift: " + path,
    );
  }
  for (const path of BOOTSTRAP_INPUTS) {
    assertFrozenV19DependencyControl(
      path,
      await readFile(join(source, path)),
      Buffer.from(await git(["show", `${FROZEN_V19_SHA}:${path}`])),
    );
  }
  const dependencies = await realpath(join(source, "node_modules"));
  assert.ok((await lstat(dependencies)).isDirectory());
  const cwd = await mkdtemp(join(await realpath(tmpdir()), "central-frozen-v19-test-"));
  const cleanup = () => rm(cwd, { recursive: true, force: true });
  try {
    await git(["clone", "--shared", "--no-checkout", "--", source, cwd]);
    await git(["checkout", "--detach", FROZEN_V19_SHA], cwd);
    assert.equal((await git(["rev-parse", "HEAD"], cwd)).trim(), FROZEN_V19_SHA);
    assert.equal((await git(["rev-parse", "HEAD^{tree}"], cwd)).trim(), FROZEN_V19_TREE);
    const testBlob = FROZEN_PREDECESSOR_IMAGES.find(([path]) => path === FROZEN_V19_TEST)![1];
    assert.equal(blobSHA(await readFile(join(cwd, FROZEN_V19_TEST))), testBlob);
    await mkdir(join(cwd, "node_modules"));
    for (const entry of await readdir(dependencies)) {
      await symlink(join(dependencies, entry), join(cwd, "node_modules", entry));
    }
    assert.equal(
      (await git(["status", "--porcelain=v1", "--untracked-files=all"], cwd)).trim(),
      "",
    );
    return { cwd, cleanup };
  } catch (error) {
    await cleanup();
    throw error;
  }
}
export async function runSource20Tests(): Promise<void> {
  const files = await discoverGovernanceTests(repository),
    { before, after } = partitionSource20Tests(files);
  console.log(
    JSON.stringify({
      scope: "Source20 exact complete test census",
      before,
      after,
      frozenV19Revision: FROZEN_V19_SHA,
      frozenV19Tree: FROZEN_V19_TREE,
    }),
  );
  const deadline = Date.now() + GOVERNANCE_TEST_TIMEOUT_MS,
    signal = AbortSignal.timeout(GOVERNANCE_TEST_TIMEOUT_MS);
  const currentPassed = await runGovernanceTestBatch(
    after.current.map((file) => join(repository, file)),
    repository,
    signal,
  );
  const historical = await createHistoricalTestCwd(repository, { signal, deadline });
  let historicalPassed = false;
  try {
    historicalPassed = await runGovernanceTestBatch(
      after.historical.map((file) => join(repository, file)),
      historical.cwd,
      signal,
    );
  } finally {
    await historical.cleanup();
  }
  const frozenV19 = await createFrozenV19TestCheckout(repository, signal, deadline);
  let frozenV19Passed = false;
  try {
    frozenV19Passed = await runGovernanceTestBatch(
      [join(frozenV19.cwd, FROZEN_V19_TEST)],
      frozenV19.cwd,
      signal,
    );
  } finally {
    await frozenV19.cleanup();
  }
  const manager = await createHistoricalMetadataManager(signal, deadline);
  let frozenV4Passed = false,
    frozenV14Passed = false;
  try {
    const allowed = new Map([
      [FROZEN_V4_TEST, FROZEN_V4_TEST_BLOB],
      [FROZEN_V14_TEST, FROZEN_V14_TEST_BLOB],
    ]);
    frozenV4Passed = await runFrozenMetadataTestBatch(
      FROZEN_V4_TEST,
      repository,
      manager,
      allowed,
      signal,
      deadline,
    );
    const retained = await createFrozenV14TestCheckout(repository, { signal, deadline });
    try {
      frozenV14Passed = await runFrozenMetadataTestBatch(
        FROZEN_V14_TEST,
        retained.cwd,
        manager,
        allowed,
        signal,
        deadline,
      );
    } finally {
      await retained.cleanup();
    }
  } finally {
    await manager.cleanup();
  }
  console.log(
    JSON.stringify({
      scope: "Source20 executed partition results",
      currentPassed,
      historicalPassed,
      frozenV4Passed,
      frozenV14Passed,
      frozenV19Passed,
      frozenV19Revision: FROZEN_V19_SHA,
    }),
  );
  assert.ok(
    currentPassed && historicalPassed && frozenV4Passed && frozenV14Passed && frozenV19Passed,
    "Every complete current/retained governance partition must pass",
  );
}
export async function runSource20FullChecks(): Promise<void> {
  assertFullCheckRecipe(
    JSON.parse(await readFile(join(repository, "package.json"), "utf8")) as unknown,
  );
  const commands = [["pnpm", "precheck"], ...FULL_CHECK_PREFIX];
  for (const command of commands) {
    console.log("Source20 full gate prefix: " + command.join(" "));
    try {
      const result = await runQualityCommand({
        command: command[0]!,
        args: command.slice(1),
        cwd: repository,
        timeoutMs: GOVERNANCE_TEST_TIMEOUT_MS,
      });
      process.stdout.write(result.stdout);
      process.stderr.write(result.stderr);
    } catch (error) {
      const output = getQualityCommandOutput(error);
      if (output) {
        process.stdout.write(output.stdout);
        process.stderr.write(output.stderr);
      }
      throw error;
    }
  }
  await runSource20Tests();
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  assert.equal(process.argv.length, 2);
  await runSource20FullChecks();
}
