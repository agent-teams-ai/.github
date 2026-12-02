import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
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
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { getQualityCommandOutput, runQualityCommand } from "./quality-process.ts";
import {
  createHistoricalTestCwd,
  createFrozenV14TestCheckout,
  assertFrozenV14DependencyControl,
  discoverGovernanceTests,
  FROZEN_SUCCESSOR_TEST,
  FROZEN_V4_TEST,
  FROZEN_V4_TEST_BLOB,
  assertFrozenMetadataTest,
  assertHistoricalManagerArchive,
  assertHistoricalArchiveCensus,
  remainingMetadataBudget,
  FROZEN_V14_INPUTS,
  FROZEN_V14_REVISION,
  FROZEN_V14_TEST,
  FROZEN_V14_TEST_BLOB,
  FROZEN_V14_TREE,
  GOVERNANCE_TEST_TIMEOUT_MS,
  HISTORICAL_INSTALL_REVISION,
  partitionGovernanceTests,
} from "./run-governance-tests.ts";

const repository = fileURLToPath(new URL("../", import.meta.url));
const featureTest = "tools/feature-module-standard/check.test.mjs";

async function fixture(): Promise<{
  root: string;
  cleanup: () => Promise<void>;
  put: (path: string, source: string) => Promise<void>;
}> {
  const root = await mkdtemp(join(await realpath(tmpdir()), "central-test-runner-"));
  return {
    root,
    cleanup: () => rm(root, { recursive: true, force: true }),
    async put(path, source) {
      const target = join(root, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, source);
    },
  };
}

void test("complete test discovery and partition retain mjs, mts and ts exactly once", async (t) => {
  const f = await fixture();
  t.after(f.cleanup);
  const expected = [
    featureTest,
    FROZEN_SUCCESSOR_TEST,
    FROZEN_V4_TEST,
    FROZEN_V14_TEST,
    "scripts/current.test.mjs",
    "scripts/typed.test.ts",
    "scripts/nested/another.test.mts",
  ].toSorted();
  for (const path of [...expected, "scripts/helper.ts", "scripts/data.test.mjs.gz"]) {
    await f.put(path, "");
  }
  const discovered = await discoverGovernanceTests(f.root);
  assert.deepEqual(discovered, expected);
  const partition = partitionGovernanceTests(discovered);
  assert.deepEqual(partition.historical, [FROZEN_SUCCESSOR_TEST]);
  assert.deepEqual(partition.frozenV4, [FROZEN_V4_TEST]);
  assert.deepEqual(partition.frozenV14, [FROZEN_V14_TEST]);
  assert.deepEqual(
    partition.current,
    expected.filter(
      (path) =>
        path !== FROZEN_SUCCESSOR_TEST && path !== FROZEN_V14_TEST && path !== FROZEN_V4_TEST,
    ),
  );
  assert.deepEqual(
    [
      ...partition.current,
      ...partition.historical,
      ...partition.frozenV4,
      ...partition.frozenV14,
    ].toSorted(),
    expected,
  );
  assert.throws(
    () => partitionGovernanceTests(expected.filter((path) => path !== FROZEN_SUCCESSOR_TEST)),
    /Frozen source-successor test is missing/u,
  );
  assert.throws(
    () => partitionGovernanceTests(expected.filter((path) => path !== FROZEN_V14_TEST)),
    /Frozen V14 test is missing/u,
  );
  assert.throws(
    () => partitionGovernanceTests(expected.filter((path) => path !== FROZEN_V4_TEST)),
    /Frozen V4 test is missing/u,
  );
  assert.throws(
    () => partitionGovernanceTests([...expected, FROZEN_SUCCESSOR_TEST]),
    /duplicates/u,
  );
  assert.throws(
    () => partitionGovernanceTests([...expected, "other/unowned.test.ts"]),
    /Unexpected governance test path/u,
  );
  assert.throws(
    () => partitionGovernanceTests(expected.filter((path) => path !== featureTest)),
    /Feature Module Standard test is missing/u,
  );
  await symlink(join(f.root, "scripts/helper.ts"), join(f.root, "scripts/symlink.test.ts"));
  await assert.rejects(discoverGovernanceTests(f.root), /regular file/u);
});

void test("frozen successor runs from its original file with exact historical install and current workflow bytes", async (t) => {
  const historical = await createHistoricalTestCwd();
  t.after(historical.cleanup);
  assert.equal(HISTORICAL_INSTALL_REVISION, "5abed741aff64506d0e9f87f76541a4e93af7e4a");
  const frozenBytes = await readFile(join(repository, FROZEN_SUCCESSOR_TEST));
  assert.deepEqual(
    frozenBytes,
    execFileSync("git", ["cat-file", "blob", "281032ebb0afecd5bb425f7f4018c99b20ee6635"], {
      cwd: repository,
      timeout: 5_000,
    }),
  );
  for (const path of ["package.json", "pnpm-lock.yaml"]) {
    const expected = execFileSync(
      "git",
      ["show", `5abed741aff64506d0e9f87f76541a4e93af7e4a:${path}`],
      { cwd: repository, timeout: 5_000 },
    );
    assert.deepEqual(await readFile(join(historical.cwd, path)), expected);
  }
  for (const path of [
    ".github/workflows/docs-cohort-authority-evolution-v8.yml",
    ".github/workflows/docs-source-successor-v1.yml",
  ]) {
    assert.deepEqual(
      await readFile(join(historical.cwd, path)),
      await readFile(join(repository, path)),
    );
  }
  await assert.rejects(readFile(join(historical.cwd, FROZEN_SUCCESSOR_TEST)), { code: "ENOENT" });
  const discovered = await discoverGovernanceTests();
  assert.equal(discovered.filter((path) => path === FROZEN_SUCCESSOR_TEST).length, 1);
  assert.ok(discovered.includes("scripts/quality-process.test.ts"));
  assert.ok(discovered.includes("scripts/run-governance-tests.test.ts"));
  assert.equal(GOVERNANCE_TEST_TIMEOUT_MS, 600_000);
});

void test("frozen V14 runs from its exact whole source while current code retains its own partition", async (t) => {
  const historical = await createFrozenV14TestCheckout();
  t.after(historical.cleanup);
  const git = (...args: string[]): Buffer =>
    execFileSync("git", args, { cwd: historical.cwd, timeout: 5_000 });
  assert.equal(git("rev-parse", "HEAD").toString().trim(), FROZEN_V14_REVISION);
  assert.equal(git("rev-parse", "HEAD^{tree}").toString().trim(), FROZEN_V14_TREE);
  assert.equal(git("rev-parse", `HEAD:${FROZEN_V14_TEST}`).toString().trim(), FROZEN_V14_TEST_BLOB);
  const testBytes = await readFile(join(historical.cwd, FROZEN_V14_TEST));
  assert.deepEqual(testBytes, await readFile(join(repository, FROZEN_V14_TEST)));
  assert.deepEqual(testBytes, git("cat-file", "blob", FROZEN_V14_TEST_BLOB));
  const { SOURCE_INPUTS }: { SOURCE_INPUTS: readonly string[] } = await import(
    pathToFileURL(join(historical.cwd, "scripts/runtime-admission-source-successor-v14.ts")).href
  );
  assert.deepEqual(FROZEN_V14_INPUTS, [
    ...SOURCE_INPUTS,
    "scripts/runtime-admission-source-successor-v14-provider.ts",
  ]);
  for (const path of ["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".npmrc"]) {
    assertFrozenV14DependencyControl(
      path,
      await readFile(join(repository, path)),
      await readFile(join(historical.cwd, path)),
    );
  }
  const installedEntries = (await readdir(join(repository, "node_modules"))).toSorted();
  assert.deepEqual(
    (await readdir(join(historical.cwd, "node_modules"))).toSorted(),
    installedEntries,
  );
  for (const entry of installedEntries) {
    assert.ok((await lstat(join(historical.cwd, "node_modules", entry))).isSymbolicLink());
    assert.equal(
      await realpath(join(historical.cwd, "node_modules", entry)),
      await realpath(join(repository, "node_modules", entry)),
    );
  }
  assert.equal(git("status", "--porcelain=v1", "--untracked-files=all").toString().trim(), "");
  const partition = partitionGovernanceTests(await discoverGovernanceTests());
  assert.ok(partition.current.includes("scripts/docs-b304-policy-transition.test.ts"));
  assert.ok(partition.current.includes("scripts/runtime-admission-source-successor-v15.test.ts"));
  assert.deepEqual(partition.frozenV14, [FROZEN_V14_TEST]);
  assert.equal(
    [
      ...partition.current,
      ...partition.historical,
      ...partition.frozenV4,
      ...partition.frozenV14,
    ].filter((path) => path === FROZEN_V14_TEST).length,
    1,
  );

  // Reject drift in a disposable checkout before creating another test checkout.
  // Neither the actual selected test nor its original source is patched for execution.
  await writeFile(
    join(historical.cwd, FROZEN_V14_TEST),
    Buffer.concat([testBytes, Buffer.from("\n")]),
  );
  await assert.rejects(
    createFrozenV14TestCheckout(historical.cwd),
    /Current V14 input must retain the exact qualified bytes/u,
  );
  await writeFile(join(historical.cwd, FROZEN_V14_TEST), testBytes);
  const corePath = join(historical.cwd, "scripts/runtime-admission-source-successor-v14.ts");
  const coreBytes = await readFile(corePath);
  await writeFile(corePath, Buffer.concat([coreBytes, Buffer.from("\n")]));
  await assert.rejects(
    createFrozenV14TestCheckout(historical.cwd),
    /Current V14 input must retain the exact qualified bytes: scripts\/runtime-admission-source-successor-v14\.ts/u,
  );
  await writeFile(corePath, coreBytes);
  await writeFile(join(historical.cwd, "package.json"), "{}\n");
  await assert.rejects(
    createFrozenV14TestCheckout(historical.cwd),
    /Frozen V14 dependency control differs/u,
  );
  await historical.cleanup();
  await assert.rejects(lstat(historical.cwd), { code: "ENOENT" });
  assert.ok((await lstat(await realpath(join(repository, "node_modules")))).isDirectory());
});

void test(
  "real native test batches preserve distinct cwd, original imports, exactly-once execution and failure",
  { timeout: 15_000 },
  async (t) => {
    const f = await fixture();
    t.after(f.cleanup);
    await f.put("source.ts", 'export const marker = "original-import";\n');
    for (const [path, name] of [
      ["first.test.mjs", "first"],
      ["second.test.ts", "second"],
      ["frozen.test.mts", "historical"],
    ]) {
      await f.put(
        path!,
        `import test from "node:test"; import { appendFileSync } from "node:fs"; import { marker } from "./source.ts"; test(${JSON.stringify(name)}, () => appendFileSync("visits", ${JSON.stringify(name + ":")} + marker + "\\n"));\n`,
      );
    }
    await f.put(
      "failure.test.ts",
      'import test from "node:test"; import assert from "node:assert/strict"; test("actual rejecting test", () => assert.fail("runner-negative-control"));\n',
    );
    await mkdir(join(f.root, "current"));
    await mkdir(join(f.root, "historical"));
    await mkdir(join(f.root, "manager"));
    const frozenBlob = createHash("sha1")
      .update("blob " + (await readFile(join(f.root, "frozen.test.mts"))).length + "\0")
      .update(await readFile(join(f.root, "frozen.test.mts")))
      .digest("hex");
    const source = `import assert from "node:assert/strict"; import { runGovernanceTestBatch, runFrozenMetadataTestBatch } from ${JSON.stringify(pathToFileURL(join(repository, "scripts/run-governance-tests.ts")).href)};
const signal = AbortSignal.timeout(10_000);
assert.equal(await runGovernanceTestBatch(${JSON.stringify([join(f.root, "first.test.mjs"), join(f.root, "second.test.ts")])}, ${JSON.stringify(join(f.root, "current"))}, signal), true);
assert.equal(await runGovernanceTestBatch(${JSON.stringify([join(f.root, "frozen.test.mts")])}, ${JSON.stringify(join(f.root, "historical"))}, signal), true);
assert.equal(await runGovernanceTestBatch(${JSON.stringify([join(f.root, "failure.test.ts")])}, ${JSON.stringify(f.root)}, signal), false);
const manager = { directory: ${JSON.stringify(join(f.root, "manager"))}, bin: ${JSON.stringify(join(f.root, "manager"))}, verify: () => Promise.resolve(), cleanup: () => Promise.resolve() };
assert.equal(await runFrozenMetadataTestBatch("frozen.test.mts", ${JSON.stringify(f.root)}, manager, new Map([["frozen.test.mts", ${JSON.stringify(frozenBlob)}]]), signal, Date.now() + 10_000), true);`;
    await f.put("driver.mjs", source);
    // Model an ordinary CLI launch with an exact synthetic environment. Production
    // leaves its environment intact and rejects recursive Node test-worker calls.
    const result = await runQualityCommand({
      command: process.execPath,
      args: [join(f.root, "driver.mjs")],
      cwd: f.root,
      environment: {
        PATH: process.env.PATH ?? "",
        ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
      },
      timeoutMs: 12_000,
    }).catch((error) => {
      const output = getQualityCommandOutput(error);
      assert.fail(output === null ? String(error) : output.stdout + output.stderr);
    });
    assert.deepEqual(
      (await readFile(join(f.root, "current/visits"), "utf8")).trim().split("\n").toSorted(),
      ["first:original-import", "second:original-import"],
    );
    assert.equal(
      await readFile(join(f.root, "historical/visits"), "utf8"),
      "historical:original-import\n",
    );
    assert.equal(await readFile(join(f.root, "visits"), "utf8"), "historical:original-import\n");
    assert.deepEqual(await readdir(join(f.root, "manager")), []);
    assert.match(result.stdout, /not ok.*actual rejecting test/u);
  },
);

void test("historical dependency sharing permits only the two reviewed manager selectors", () => {
  const historical = Buffer.from(
    '{\n  "packageManager": "pnpm@11.18.0",\n  "engines": { "pnpm": ">=11.17.0 <12" },\n  "dependencies": { "owned": "1.2.3" }\n}\n',
  );
  const current = Buffer.from(
    historical
      .toString()
      .replace('"pnpm@11.18.0"', '"pnpm@11.28.10"')
      .replace('">=11.17.0 <12"', '">=11.28.10 <12"'),
  );
  assertFrozenV14DependencyControl("package.json", historical, historical);
  assertFrozenV14DependencyControl("package.json", current, historical);
  for (const changed of [
    current.toString().replace('"1.2.3"', '"1.2.4"'),
    current.toString().replace('"pnpm@11.28.10"', '"pnpm@11.28.5"'),
    current.toString().replace('">=11.28.10 <12"', '">=11.17.0 <12"'),
    current.toString() + "\n",
  ]) {
    assert.throws(() =>
      assertFrozenV14DependencyControl("package.json", Buffer.from(changed), historical),
    );
  }
  for (const path of ["pnpm-lock.yaml", "pnpm-workspace.yaml", ".npmrc"]) {
    assert.throws(() => assertFrozenV14DependencyControl(path, current, historical));
  }
});

void test("metadata replay retains the exact V4 test and refuses an unlisted or changed test", async () => {
  const bytes = await readFile(join(repository, FROZEN_V4_TEST));
  const allowed = new Map([[FROZEN_V4_TEST, FROZEN_V4_TEST_BLOB]]);
  assertFrozenMetadataTest(FROZEN_V4_TEST, bytes, allowed);
  assert.throws(() =>
    assertFrozenMetadataTest(FROZEN_V4_TEST, Buffer.concat([bytes, Buffer.from("\n")]), allowed),
  );
  assert.throws(() => assertFrozenMetadataTest("scripts/not-a-retained-test.ts", bytes, allowed));
  const partition = partitionGovernanceTests(await discoverGovernanceTests());
  assert.deepEqual(partition.frozenV4, [FROZEN_V4_TEST]);
  assert.ok(!partition.current.includes(FROZEN_V4_TEST));
});

void test("historical archive verification is data-only and requires exact reviewed hashes", () => {
  const bytes = Buffer.from("Non-executable isolated integrity fixture\n");
  const descriptor = {
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    integrity: "sha512-" + createHash("sha512").update(bytes).digest("base64"),
  };
  assertHistoricalManagerArchive(bytes, descriptor);
  assert.throws(() => assertHistoricalManagerArchive(bytes, null), /not verified/u);
  assert.throws(
    () => assertHistoricalManagerArchive(Buffer.concat([bytes, Buffer.from("\n")]), descriptor),
    /size drift/u,
  );
  assert.throws(
    () => assertHistoricalManagerArchive(bytes, { ...descriptor, sha256: "0".repeat(64) }),
    /hash drift/u,
  );
  assert.throws(
    () =>
      assertHistoricalManagerArchive(bytes, {
        ...descriptor,
        integrity: "sha512-" + Buffer.alloc(64).toString("base64"),
      }),
    /integrity drift/u,
  );
});

void test("historical metadata archive census is complete and accepts only ordinary package files", () => {
  const names = ["package/package.json", "package/bin/pnpm.mjs"];
  const details = ["- package/package.json", "- package/bin/pnpm.mjs"];
  assertHistoricalArchiveCensus(names, details);
  assert.throws(() =>
    assertHistoricalArchiveCensus([...names, names[0]!], [...details, details[0]!]),
  );
  assert.throws(() => assertHistoricalArchiveCensus(names, details.slice(1)));
  assert.throws(() => assertHistoricalArchiveCensus(["outside-package.json", names[1]!], details));
  assert.throws(() =>
    assertHistoricalArchiveCensus(names, ["l package/package.json", details[1]!]),
  );
});

void test("metadata replay stages retain the original deadline and refuse expiry", () => {
  assert.equal(remainingMetadataBudget(600_000, 1_000), 60_000);
  assert.equal(remainingMetadataBudget(600_000, 599_000), 1_000);
  assert.equal(remainingMetadataBudget(600_000, 1_000, 120_000), 120_000);
  assert.throws(() => remainingMetadataBudget(600_000, 600_000), /budget expired/u);
  assert.throws(() => remainingMetadataBudget(600_000, 600_001), /budget expired/u);
  assert.throws(() => remainingMetadataBudget(600_000, Number.NaN), /clock/u);
  assert.throws(() => remainingMetadataBudget(600_000, -1), /clock/u);
  assert.throws(() => remainingMetadataBudget(600_000, 1_000, 0));
  assert.throws(() => remainingMetadataBudget(600_000, 1_000, 600_001));
});
