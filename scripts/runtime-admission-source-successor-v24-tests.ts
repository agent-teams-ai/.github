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
  FROZEN_PREDECESSOR_IMAGES,
  FROZEN_V23_SHA,
} from "./runtime-admission-source-successor-v24.ts";
import {
  createFrozenV19TestCheckout,
  FROZEN_V19_TEST,
  FULL_CHECK_PREFIX,
  assertFullCheckRecipe,
} from "./runtime-admission-source-successor-v20-tests.ts";
import {
  createFrozenV20TestCheckout,
  FROZEN_V20_TEST,
} from "./runtime-admission-source-successor-v21-tests.ts";
import {
  partitionSource23Tests,
  createFrozenV22TestCheckout,
  FROZEN_V22_TESTS,
  REPLAY_COORDINATES as PREVIOUS_REPLAY_COORDINATES,
} from "./runtime-admission-source-successor-v23-tests.ts";
const repository = fileURLToPath(new URL("../", import.meta.url));
export const FROZEN_V23_TESTS = Object.freeze([
  "scripts/runtime-admission-source-successor-v23.test.ts",
  "scripts/runtime-admission-source-successor-v23-provider.test.ts",
]);
export const FROZEN_V23_TREE = "6986316c7dd1042054ba845034ffefa31013f012";
export const REPLAY_COORDINATES = Object.freeze({
  ...PREVIOUS_REPLAY_COORDINATES,
  frozenV23Revision: FROZEN_V23_SHA,
  frozenV23Tree: FROZEN_V23_TREE,
});
export function partitionSource24Tests(files: readonly string[]) {
  const { after: before } = partitionSource23Tests(files);
  for (const path of FROZEN_V23_TESTS) {
    assert.equal(before.current.filter((entry) => entry === path).length, 1);
  }
  const after = {
    ...before,
    current: before.current.filter((path) => !FROZEN_V23_TESTS.includes(path)),
    frozenV23: [...FROZEN_V23_TESTS],
  };
  assert.deepEqual(
    [
      ...after.current,
      ...after.historical,
      ...after.frozenV4,
      ...after.frozenV14,
      ...after.frozenV19,
      ...after.frozenV20,
      ...after.frozenV22,
      ...after.frozenV23,
    ].toSorted(),
    [...files].toSorted(),
    "Every original and successor test file must execute exactly once",
  );
  return { before, after };
}
export function assertFrozenV23DependencyControl(
  path: string,
  current: Buffer,
  retained: Buffer,
): void {
  assert.ok(BOOTSTRAP_INPUTS.includes(path));
  assert.ok(
    current.equals(retained),
    "V23 replay requires exact unchanged dependency/bootstrap control: " + path,
  );
}
/** Physical retained-source replay only: full frozen test and source bytes, no assertion/port substitutions. */
export async function createFrozenV23TestCheckout(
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
  assert.equal((await git(["rev-parse", `${FROZEN_V23_SHA}^{tree}`])).trim(), FROZEN_V23_TREE);
  for (const [path, blob] of FROZEN_PREDECESSOR_IMAGES) {
    assert.equal(
      blobSHA(await readFile(join(source, path))),
      blob,
      "Current frozen V23 byte drift: " + path,
    );
  }
  for (const path of BOOTSTRAP_INPUTS) {
    assertFrozenV23DependencyControl(
      path,
      await readFile(join(source, path)),
      Buffer.from(await git(["show", `${FROZEN_V23_SHA}:${path}`])),
    );
  }
  const dependencies = await realpath(join(source, "node_modules"));
  assert.ok((await lstat(dependencies)).isDirectory());
  const cwd = await mkdtemp(join(await realpath(tmpdir()), "central-frozen-v23-test-"));
  const cleanup = () => rm(cwd, { recursive: true, force: true });
  try {
    await git(["clone", "--shared", "--no-checkout", "--", source, cwd]);
    await git(["checkout", "--detach", FROZEN_V23_SHA], cwd);
    assert.equal((await git(["rev-parse", "HEAD"], cwd)).trim(), FROZEN_V23_SHA);
    assert.equal((await git(["rev-parse", "HEAD^{tree}"], cwd)).trim(), FROZEN_V23_TREE);
    for (const path of FROZEN_V23_TESTS) {
      const image = FROZEN_PREDECESSOR_IMAGES.find(([candidate]) => candidate === path);
      assert.ok(image);
      assert.equal(blobSHA(await readFile(join(cwd, path))), image[1]);
    }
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
export async function runSource24Tests(): Promise<void> {
  const files = await discoverGovernanceTests(repository),
    { before, after } = partitionSource24Tests(files);
  console.log(
    JSON.stringify({
      scope: "Source24 exact complete test census",
      before,
      after,
      ...REPLAY_COORDINATES,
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
  const frozenV20 = await createFrozenV20TestCheckout(repository, signal, deadline);
  let frozenV20Passed = false;
  try {
    frozenV20Passed = await runGovernanceTestBatch(
      [join(frozenV20.cwd, FROZEN_V20_TEST)],
      frozenV20.cwd,
      signal,
    );
  } finally {
    await frozenV20.cleanup();
  }
  const frozenV22 = await createFrozenV22TestCheckout(repository, signal, deadline);
  let frozenV22Passed = false;
  try {
    frozenV22Passed = await runGovernanceTestBatch(
      FROZEN_V22_TESTS.map((path) => join(frozenV22.cwd, path)),
      frozenV22.cwd,
      signal,
    );
  } finally {
    await frozenV22.cleanup();
  }
  const frozenV23 = await createFrozenV23TestCheckout(repository, signal, deadline);
  let frozenV23Passed = false;
  try {
    frozenV23Passed = await runGovernanceTestBatch(
      FROZEN_V23_TESTS.map((path) => join(frozenV23.cwd, path)),
      frozenV23.cwd,
      signal,
    );
  } finally {
    await frozenV23.cleanup();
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
      scope: "Source24 executed partition results",
      currentPassed,
      historicalPassed,
      frozenV4Passed,
      frozenV14Passed,
      frozenV19Passed,
      frozenV20Passed,
      frozenV22Passed,
      frozenV23Passed,
      ...REPLAY_COORDINATES,
    }),
  );
  assert.ok(
    currentPassed &&
      historicalPassed &&
      frozenV4Passed &&
      frozenV14Passed &&
      frozenV19Passed &&
      frozenV20Passed &&
      frozenV22Passed &&
      frozenV23Passed,
    "Every complete current/retained governance partition must pass",
  );
}
export async function runSource24FullChecks(): Promise<void> {
  assertFullCheckRecipe(
    JSON.parse(await readFile(join(repository, "package.json"), "utf8")) as unknown,
  );
  const commands = [["pnpm", "precheck"], ...FULL_CHECK_PREFIX];
  for (const command of commands) {
    console.log("Source24 full gate prefix: " + command.join(" "));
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
  await runSource24Tests();
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  assert.equal(process.argv.length, 2);
  await runSource24FullChecks();
}

export {
  FULL_CHECK_PREFIX,
  assertFullCheckRecipe,
} from "./runtime-admission-source-successor-v20-tests.ts";
