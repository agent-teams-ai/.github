import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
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
  FROZEN_V24_SHA,
} from "./runtime-admission-source-successor-v25.ts";
import { MIGRATION_TARGET } from "./runtime-admission-source-successor-v25-target.ts";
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
  createFrozenV22TestCheckout,
  FROZEN_V22_TESTS,
} from "./runtime-admission-source-successor-v23-tests.ts";
import {
  partitionSource24Tests,
  createFrozenV23TestCheckout,
  FROZEN_V23_TESTS,
  REPLAY_COORDINATES as PREVIOUS_REPLAY_COORDINATES,
} from "./runtime-admission-source-successor-v24-tests.ts";
const repository = fileURLToPath(new URL("../", import.meta.url));
export const FROZEN_V24_TESTS = Object.freeze([
  "scripts/runtime-admission-source-successor-v24.test.ts",
  "scripts/runtime-admission-source-successor-v24-provider.test.ts",
]);
export const FROZEN_V24_TREE = "460564847dec8e8519e69318a23d4de72dd0e4d7";
export const REPLAY_COORDINATES = Object.freeze({
  ...PREVIOUS_REPLAY_COORDINATES,
  frozenV24Revision: FROZEN_V24_SHA,
  frozenV24Tree: FROZEN_V24_TREE,
});
export function partitionSource25Tests(files: readonly string[]) {
  const { after: before } = partitionSource24Tests(files);
  for (const path of FROZEN_V24_TESTS) {
    assert.equal(before.current.filter((entry) => entry === path).length, 1);
  }
  const after = {
    ...before,
    current: before.current.filter((path) => !FROZEN_V24_TESTS.includes(path)),
    frozenV24: [...FROZEN_V24_TESTS],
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
      ...after.frozenV24,
    ].toSorted(),
    [...files].toSorted(),
    "Every original and successor test file must execute exactly once",
  );
  return { before, after };
}
export function assertFrozenV24DependencyControl(
  path: string,
  current: Buffer,
  retained: Buffer,
): void {
  assert.ok(BOOTSTRAP_INPUTS.includes(path));
  assert.ok(
    current.equals(retained),
    "V24 replay requires exact unchanged dependency/bootstrap control: " + path,
  );
}
/** Physical retained-source replay only: full frozen test and source bytes, no assertion/port substitutions. */
export async function createFrozenV24TestCheckout(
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
  assert.equal((await git(["rev-parse", `${FROZEN_V24_SHA}^{tree}`])).trim(), FROZEN_V24_TREE);
  for (const [path, blob] of FROZEN_PREDECESSOR_IMAGES) {
    assert.equal(
      blobSHA(await readFile(join(source, path))),
      blob,
      "Current frozen V24 byte drift: " + path,
    );
  }
  for (const path of BOOTSTRAP_INPUTS) {
    assertFrozenV24DependencyControl(
      path,
      await readFile(join(source, path)),
      Buffer.from(await git(["show", `${FROZEN_V24_SHA}:${path}`])),
    );
  }
  const dependencies = await realpath(join(source, "node_modules"));
  assert.ok((await lstat(dependencies)).isDirectory());
  const cwd = await mkdtemp(join(await realpath(tmpdir()), "central-frozen-v24-test-"));
  const cleanup = () => rm(cwd, { recursive: true, force: true });
  try {
    await git(["clone", "--shared", "--no-checkout", "--", source, cwd]);
    await git(["checkout", "--detach", FROZEN_V24_SHA], cwd);
    assert.equal((await git(["rev-parse", "HEAD"], cwd)).trim(), FROZEN_V24_SHA);
    assert.equal((await git(["rev-parse", "HEAD^{tree}"], cwd)).trim(), FROZEN_V24_TREE);
    for (const path of FROZEN_V24_TESTS) {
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
export async function runSource25Tests(): Promise<void> {
  const files = await discoverGovernanceTests(repository),
    { before, after } = partitionSource25Tests(files);
  console.log(
    JSON.stringify({
      scope: "Source25 exact complete test census",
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
  const frozenV24 = await createFrozenV24TestCheckout(repository, signal, deadline);
  let frozenV24Passed = false;
  try {
    frozenV24Passed = await runGovernanceTestBatch(
      FROZEN_V24_TESTS.map((path) => join(frozenV24.cwd, path)),
      frozenV24.cwd,
      signal,
    );
  } finally {
    await frozenV24.cleanup();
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
      scope: "Source25 executed partition results",
      currentPassed,
      historicalPassed,
      frozenV4Passed,
      frozenV14Passed,
      frozenV19Passed,
      frozenV20Passed,
      frozenV22Passed,
      frozenV23Passed,
      frozenV24Passed,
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
      frozenV23Passed &&
      frozenV24Passed,
    "Every complete current/retained governance partition must pass",
  );
}
export function prepareMigrationQualificationCheckout(): void {
  const git = (...args: string[]) =>
    execFileSync("git", args, {
      cwd: repository,
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    });
  assert.equal(
    git("status", "--porcelain").trim(),
    "",
    "Migration qualification starts from a clean disposable source checkout",
  );
  git("config", "user.name", "Source25 qualification");
  git("config", "user.email", "source25-qualification@users.noreply.github.com");
  execFileSync("git", ["fetch", "--no-tags", "origin", MIGRATION_TARGET.baseSHA], {
    cwd: repository,
    stdio: "inherit",
  });
  const main = git("rev-parse", "FETCH_HEAD").trim();
  assert.equal(main, MIGRATION_TARGET.baseSHA, "Fetched main differs from the pinned migration base");
  assert.equal(
    git("merge-base", "HEAD", main).trim(),
    MIGRATION_TARGET.mergeBaseSHA,
    "Protected V24 source and migration main have unexpected ancestry",
  );
  execFileSync("git", ["merge", "--no-ff", "--no-edit", "-X", "theirs", main], {
    cwd: repository,
    stdio: "inherit",
  });
  assert.equal(git("rev-parse", "HEAD^2").trim(), MIGRATION_TARGET.baseSHA);
  assert.equal(
    git("merge-base", "HEAD", MIGRATION_TARGET.headSHA).trim(),
    MIGRATION_TARGET.baseSHA,
    "Migration PR no longer descends from the merged main base",
  );
  execFileSync("git", ["fetch", "--no-tags", "origin", MIGRATION_TARGET.headSHA], {
    cwd: repository,
    stdio: "inherit",
  });
  const fetched = git("rev-parse", "FETCH_HEAD").trim();
  assert.equal(fetched, MIGRATION_TARGET.headSHA, "Fetched migration head differs from the pinned owner target");
  execFileSync("git", ["merge", "--no-commit", "--no-ff", fetched], {
    cwd: repository,
    stdio: "inherit",
  });
  assert.equal(git("diff", "--name-only", "--diff-filter=U").trim(), "", "Migration overlay has conflicts");
  const staged = git("diff", "--cached", "--name-only")
    .trim()
    .split("\n")
    .filter(Boolean)
    .toSorted((left, right) => left.localeCompare(right));
  const expected = MIGRATION_TARGET.files
    .map((file) => file.path)
    .toSorted((left, right) => left.localeCompare(right));
  assert.deepEqual(staged, expected, "Ephemeral qualification overlay must contain only the pinned migration PR");
}

export async function runSource25FullChecks(): Promise<void> {
  assertFullCheckRecipe(
    JSON.parse(await readFile(join(repository, "package.json"), "utf8")) as unknown,
  );
  const commands = [["pnpm", "precheck"], ...FULL_CHECK_PREFIX];
  for (const command of commands) {
    console.log("Source25 full gate prefix: " + command.join(" "));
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
  await runSource25Tests();
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "--prepare-migration") {
    assert.equal(process.argv.length, 3);
    prepareMigrationQualificationCheckout();
  } else {
    assert.equal(process.argv.length, 2);
    await runSource25FullChecks();
  }
}

export {
  FULL_CHECK_PREFIX,
  assertFullCheckRecipe,
} from "./runtime-admission-source-successor-v20-tests.ts";
