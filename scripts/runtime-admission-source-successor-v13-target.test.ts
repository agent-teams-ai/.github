import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import {
  FINITE_PULL,
  INERT_B304_AUTHORITY,
  PRESERVED_HISTORICAL_PATHS,
  REQUIRED_ATOMIC_PATHS,
  assertFiniteTargetBinding,
  requireTargetBinding,
} from "./runtime-admission-source-successor-v13-target.ts";

// Parser fixtures are not a producer observation, a source binding, or a grant.
function parserFixture() {
  return {
    target: {
      ...FINITE_PULL,
      baseSHA: "1".repeat(40),
      headSHA: "2".repeat(40),
      baseTreeSHA: "3".repeat(40),
      headTreeSHA: "4".repeat(40),
      commits: 2,
    },
    tuple: REQUIRED_ATOMIC_PATHS.map((path): [string, string | null, string] =>
      path === INERT_B304_AUTHORITY.path
        ? [path, null, INERT_B304_AUTHORITY.blob]
        : [path, "5".repeat(40), "6".repeat(40)],
    ),
    commits: ["2".repeat(40), "7".repeat(40)],
  };
}

function authorityFixture(bytes: Buffer) {
  const fixture = parserFixture();
  const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
  return {
    blob,
    binding: {
      ...fixture,
      tuple: fixture.tuple.map(([path, before, after]): [string, string | null, string] => [
        path,
        before,
        path === "governance/docs-b304-policy-transition.json" ? blob : after,
      ]),
    },
  };
}

void test("V13 source accepts only the independently observed four-null-slot authority bytes", async () => {
  const bytes = await readFile(
    new URL("../governance/docs-b304-policy-transition.json", import.meta.url),
  );
  const actual: unknown = JSON.parse(bytes.toString("utf8"));
  assert.deepEqual(actual, { schema_version: 1, runtime: null, token: null, ef: null, orch: null });
  const fixture = authorityFixture(bytes);
  assert.equal(fixture.blob, "4549f390eaaae82984223dfc2dd26852fddbf149");
  assert.equal(INERT_B304_AUTHORITY.blob, fixture.blob);
  assert.doesNotThrow(() => assertFiniteTargetBinding(fixture.binding));
});

void test("V13 EF amendment refuses the exact previously admitted two-slot authority", () => {
  const bytes = Buffer.from(
    JSON.stringify({ schema_version: 1, runtime: null, token: null }, null, 2) + "\n",
  );
  const fixture = authorityFixture(bytes);
  assert.equal(fixture.blob, "b70424ec18414180891632d06e0d2eba5893d558");
  assert.throws(
    () => assertFiniteTargetBinding(fixture.binding),
    /exact inert-null policy authority/u,
  );
});

void test("V13 ORCH amendment refuses the exact previously admitted three-slot authority", () => {
  const bytes = Buffer.from(
    JSON.stringify({ schema_version: 1, runtime: null, token: null, ef: null }, null, 2) + "\n",
  );
  const fixture = authorityFixture(bytes);
  assert.equal(fixture.blob, "dfa5462ef91502e22a9e232daef01f171cdbe27c");
  assert.throws(
    () => assertFiniteTargetBinding(fixture.binding),
    /exact inert-null policy authority/u,
  );
});

for (const slot of ["ef", "orch"] as const) {
  void test(`V13 source cannot install active ${slot.toUpperCase()} authority while the other slots remain null`, () => {
    const bytes = Buffer.from(
      JSON.stringify(
        {
          schema_version: 1,
          runtime: null,
          token: null,
          ef: slot === "ef" ? { status: "active" } : null,
          orch: slot === "orch" ? { status: "active" } : null,
        },
        null,
        2,
      ) + "\n",
    );
    const fixture = authorityFixture(bytes);
    assert.notEqual(fixture.blob, "4549f390eaaae82984223dfc2dd26852fddbf149");
    assert.throws(
      () => assertFiniteTargetBinding(fixture.binding),
      /exact inert-null policy authority/u,
    );
  });
}

void test("V13 finite parser accepts a complete schema and refuses an unbound source", () => {
  const fixture = parserFixture();
  assertFiniteTargetBinding(fixture);
  assert.deepEqual(requireTargetBinding(fixture), fixture);
  assert.throws(() => requireTargetBinding(null), /target is unbound/u);
  for (const value of [undefined, [], true, {}, { ...fixture, extension: true }]) {
    assert.throws(() => assertFiniteTargetBinding(value));
  }
});

void test("V13 finite parser admits only the observed same-repository policy PR identity", () => {
  const fixture = parserFixture();
  for (const delta of [
    { repository: "attacker/.github" },
    { repositoryId: 1316243982 },
    { pullRequest: 447 },
    { pullId: 5545541521 },
    { headRef: "fix/another-policy-transition" },
    { headRef: "fix/docs-b304-policy-transition\n" },
    { headRef: "main" },
    { commits: 0 },
    { commits: 251 },
    { commits: 1.5 },
    { extra: true },
  ]) {
    assert.throws(() =>
      assertFiniteTargetBinding({ ...fixture, target: { ...fixture.target, ...delta } }),
    );
  }
});

void test("V13 finite parser requires distinct canonical commit and tree identities", () => {
  const fixture = parserFixture();
  for (const key of ["baseSHA", "headSHA", "baseTreeSHA", "headTreeSHA"]) {
    for (const value of [null, "", "0".repeat(40), "A".repeat(40), "1".repeat(39), 42]) {
      assert.throws(() =>
        assertFiniteTargetBinding({ ...fixture, target: { ...fixture.target, [key]: value } }),
      );
    }
  }
  for (const delta of [
    { headSHA: fixture.target.baseSHA },
    { headTreeSHA: fixture.target.baseTreeSHA },
  ]) {
    assert.throws(() =>
      assertFiniteTargetBinding({ ...fixture, target: { ...fixture.target, ...delta } }),
    );
  }
});

void test("V13 finite tuple requires every policy owner input and only changed canonical paths", () => {
  const fixture = parserFixture();
  for (const missing of REQUIRED_ATOMIC_PATHS) {
    assert.throws(() =>
      assertFiniteTargetBinding({
        ...fixture,
        tuple: fixture.tuple.filter(([path]) => path !== missing),
      }),
    );
  }
  for (const path of ["", "/root", "a//b", "a/../b", "a/./b", "a\\b", "a\nb"]) {
    assert.throws(() =>
      assertFiniteTargetBinding({
        ...fixture,
        tuple: [...fixture.tuple, [path, null, "8".repeat(40)]],
      }),
    );
  }
  for (const entry of [
    fixture.tuple[0],
    ["docs/unchanged.md", "8".repeat(40), "8".repeat(40)],
    ["docs/deleted.md", "8".repeat(40), null],
    ["docs/missing-image.md", null],
    ["docs/unknown-image.md", null, "0".repeat(40)],
  ]) {
    assert.throws(() =>
      assertFiniteTargetBinding({ ...fixture, tuple: [...fixture.tuple, entry] }),
    );
  }
});

void test("V13 source leg can only add the exact null policy authority", () => {
  const fixture = parserFixture();
  for (const entry of [
    [INERT_B304_AUTHORITY.path, "8".repeat(40), INERT_B304_AUTHORITY.blob],
    [INERT_B304_AUTHORITY.path, null, "8".repeat(40)],
  ]) {
    assert.throws(() =>
      assertFiniteTargetBinding({
        ...fixture,
        tuple: fixture.tuple.map((original) =>
          original[0] === INERT_B304_AUTHORITY.path ? entry : original,
        ),
      }),
    );
  }
});

void test("V13 finite target preserves old B304 authority and excludes source controllers", () => {
  const fixture = parserFixture();
  for (const path of [
    ...PRESERVED_HISTORICAL_PATHS,
    "scripts/runtime-admission-source-successor-v13.ts",
    "scripts/runtime-admission-source-successor-v7-owners.ts",
    ".github/workflows/runtime-admission-source-successor-v4-caller.yml",
    "scripts/docs-quality-source-successor-v3.ts",
  ]) {
    assert.throws(() =>
      assertFiniteTargetBinding({
        ...fixture,
        tuple: [...fixture.tuple, [path, "8".repeat(40), "9".repeat(40)]],
      }),
    );
  }
});

void test("V13 finite target requires a complete canonical commit census containing its head", () => {
  const fixture = parserFixture();
  for (const commits of [
    [],
    ["2".repeat(40)],
    ["2".repeat(40), "2".repeat(40)],
    ["2".repeat(40), "0".repeat(40)],
    ["7".repeat(40), "2".repeat(40)],
    ["7".repeat(40), "8".repeat(40)],
  ]) {
    assert.throws(() => assertFiniteTargetBinding({ ...fixture, commits }));
  }
});

void test("an unbound V13 fails every CLI mode before network or publication", async () => {
  const directory = await mkdtemp(join(tmpdir(), "unbound-source-v13-"));
  try {
    const source = await readFile(
      new URL("./runtime-admission-source-successor-v13.ts", import.meta.url),
      "utf8",
    );
    const binding = await readFile(
      new URL("./runtime-admission-source-successor-v13-target.ts", import.meta.url),
      "utf8",
    );
    const unbound = binding.replace(
      /\/\/ BEGIN OBSERVED FINITE TARGET BINDING[\s\S]*?\/\/ END OBSERVED FINITE TARGET BINDING/u,
      "// BEGIN OBSERVED FINITE TARGET BINDING\n" +
        "export const TARGET: BoundFiniteTarget | null = null;\n" +
        "// END OBSERVED FINITE TARGET BINDING",
    );
    const sourcePath = join(directory, "runtime-admission-source-successor-v13.ts");
    await writeFile(sourcePath, source);
    await writeFile(join(directory, "runtime-admission-source-successor-v13-target.ts"), unbound);
    await writeFile(join(directory, "package.json"), '{"type":"module"}\n');
    for (const mode of ["preflight", "bootstrap", "qualify", "source", "publish"]) {
      const output = execFileSync(
        process.execPath,
        [
          "--input-type=module",
          "--eval",
          `globalThis.fetch = () => { throw new Error("FORBIDDEN_NETWORK"); };
          process.argv = [process.execPath, ${JSON.stringify(sourcePath)}, ${JSON.stringify(mode)}];
          try {
            await import(${JSON.stringify(pathToFileURL(sourcePath).href)});
            throw new Error("UNBOUND_SOURCE_ACCEPTED");
          } catch (error) {
            if (!(error instanceof Error) || !error.message.includes("Composite v13 target is unbound")) throw error;
            process.stdout.write("unbound-before-effects:PASS\\n");
          }`,
        ],
        { encoding: "utf8", timeout: 20_000, maxBuffer: 64 * 1024 },
      );
      assert.equal(output, "unbound-before-effects:PASS\n");
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
