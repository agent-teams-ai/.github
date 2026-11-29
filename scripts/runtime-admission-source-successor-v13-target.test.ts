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
      commits: 1,
    },
    tuple: REQUIRED_ATOMIC_PATHS.map((path): [string, string | null, string] => [
      path,
      path === "docs/decisions/0020-bounded-docs-policy32-pnpm.md" ? null : "5".repeat(40),
      "6".repeat(40),
    ]),
    commits: ["2".repeat(40)],
  };
}

function forbiddenImageFixture(path: string, bytes: Buffer) {
  const fixture = parserFixture();
  const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
  const entry: [string, null, string] = [path, null, blob];
  return {
    blob,
    bindings: [
      { ...fixture, tuple: [...fixture.tuple, entry] },
      { ...fixture, tuple: [entry, ...fixture.tuple.slice(1)] },
    ],
  };
}

void test("V13 source support binds only PR491 and its complete thirteen-path source tuple", () => {
  const actual = requireTargetBinding();
  assert.equal(actual.target.pullRequest, 491);
  assert.equal(actual.target.pullId, 5549335465);
  assert.equal(actual.target.commits, 1);
  assert.equal(actual.tuple.length, 13);
  assert.deepEqual(actual.commits, [actual.target.headSHA]);
  assert.deepEqual(
    actual.tuple.map(([path]) => path).toSorted(),
    [...REQUIRED_ATOMIC_PATHS].toSorted(),
  );
  for (const path of PRESERVED_HISTORICAL_PATHS) {
    assert.ok(!actual.tuple.some(([name]) => name === path));
  }
});

for (const [slots, expectedBlob] of [
  [{ schema_version: 1, runtime: null, token: null }, "b70424ec18414180891632d06e0d2eba5893d558"],
  [
    { schema_version: 1, runtime: null, token: null, ef: null },
    "dfa5462ef91502e22a9e232daef01f171cdbe27c",
  ],
  [
    { schema_version: 1, runtime: null, token: null, ef: null, orch: null },
    "4549f390eaaae82984223dfc2dd26852fddbf149",
  ],
] as const) {
  void test(`V13 source support refuses the historical null authority ${expectedBlob}`, () => {
    const fixture = forbiddenImageFixture(
      "governance/docs-b304-policy-transition.json",
      Buffer.from(JSON.stringify(slots, null, 2) + "\n"),
    );
    assert.equal(fixture.blob, expectedBlob);
    for (const binding of fixture.bindings) {
      assert.throws(() => assertFiniteTargetBinding(binding));
    }
  });
}

for (const slot of ["runtime", "token", "ef", "orch"] as const) {
  void test(`V13 source support cannot install active ${slot.toUpperCase()} authority`, () => {
    const fixture = forbiddenImageFixture(
      "governance/docs-b304-policy-transition.json",
      Buffer.from(
        JSON.stringify(
          {
            schema_version: 1,
            runtime: null,
            token: null,
            ef: null,
            orch: null,
            [slot]: { status: "active" },
          },
          null,
          2,
        ) + "\n",
      ),
    );
    for (const binding of fixture.bindings) {
      assert.throws(() => assertFiniteTargetBinding(binding));
    }
  });
}

for (const path of [
  "governance/docs-qualified-cohorts.json",
  "governance/docs-protocol-policy-v2.json",
  "governance/docs-protocol-exceptions.json",
]) {
  void test(`V13 source support refuses registry or consumer data at ${path}`, () => {
    const fixture = forbiddenImageFixture(path, Buffer.from('{"unreviewedFixture":true}\n'));
    for (const binding of fixture.bindings) {
      assert.throws(() => assertFiniteTargetBinding(binding));
    }
  });
}

void test("V13 source support refuses the previously bound PR486 identity", () => {
  const fixture = parserFixture();
  assert.throws(() =>
    assertFiniteTargetBinding({
      ...fixture,
      target: {
        ...fixture.target,
        pullRequest: 486,
        pullId: 5545541520,
        headRef: "fix/docs-b304-policy-transition",
      },
    }),
  );
});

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
    { pullId: 5549335466 },
    { headRef: "fix/another-policy-transition" },
    { headRef: "wip/docs-policy32-support-20261129\n" },
    { headRef: "main" },
    { commits: 0 },
    { commits: 2 },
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
        tuple: [[path, null, "8".repeat(40)], ...fixture.tuple.slice(1)],
      }),
    );
  }
  const finalPath = REQUIRED_ATOMIC_PATHS.at(-1);
  const duplicate = fixture.tuple[0];
  assert.ok(finalPath && duplicate);
  for (const entry of [
    duplicate,
    [finalPath, "8".repeat(40), "8".repeat(40)],
    [finalPath, "8".repeat(40), null],
    [finalPath, null],
    [finalPath, null, "0".repeat(40)],
  ]) {
    assert.throws(() =>
      assertFiniteTargetBinding({ ...fixture, tuple: [...fixture.tuple.slice(0, -1), entry] }),
    );
  }
});

void test("V13 source support rejects an extra or substituted unreviewed source path", () => {
  const fixture = parserFixture();
  const entry: [string, null, string] = ["docs/unreviewed-support.md", null, "8".repeat(40)];
  for (const tuple of [
    [...fixture.tuple, entry],
    [entry, ...fixture.tuple.slice(1)],
  ]) {
    assert.throws(() => assertFiniteTargetBinding({ ...fixture, tuple }));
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
    const entry: [string, string, string] = [path, "8".repeat(40), "9".repeat(40)];
    for (const tuple of [
      [...fixture.tuple, entry],
      [entry, ...fixture.tuple.slice(1)],
    ]) {
      assert.throws(() => assertFiniteTargetBinding({ ...fixture, tuple }));
    }
  }
});

void test("V13 finite target requires exactly its single head commit in the complete census", () => {
  const fixture = parserFixture();
  for (const commits of [
    [],
    ["7".repeat(40)],
    ["2".repeat(40), "7".repeat(40)],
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
