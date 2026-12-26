import assert from "node:assert/strict";
import test from "node:test";

import { DocsDataPolicyError, parsePnpmLockStrict } from "./docs-data-parsers.ts";
import {
  DOCS_COHORT_V3_RETAINED_RUNTIME,
  docsCohortV3Runtime,
  docsQualificationNodeVersion,
  docsQualificationPnpmVersion,
} from "./docs-managed-runtime-policy.ts";

const identity = (version: unknown) => ({
  id: "agent-teams.docs-protocol-current-policy",
  version,
  digest: `sha256:${"a".repeat(64)}`,
});

await test("keeps historical, patched and offline semantic policies as separate exact runtime tuples", () => {
  assert.deepEqual(docsCohortV3Runtime(identity("3.0.0")), {
    selectedLane: "node-26-managed-qualified",
    node: ">=26.0.0 <27",
    pnpm: ">=11.17.0 <12",
    qualificationRuntime: {
      nodeVersion: "26.11.1",
      pnpmVersion: "11.20.0",
      platform: "linux",
      architecture: "x64",
    },
  });
  assert.deepEqual(docsCohortV3Runtime(identity("3.1.0")), {
    selectedLane: "node-26-managed-qualified",
    node: ">=26.12.1 <27",
    pnpm: ">=11.17.0 <12",
    qualificationRuntime: {
      nodeVersion: "26.12.1",
      pnpmVersion: "11.20.0",
      platform: "linux",
      architecture: "x64",
    },
  });
  assert.equal(docsCohortV3Runtime(identity("3.0.0")), DOCS_COHORT_V3_RETAINED_RUNTIME);
  assert.deepEqual(docsCohortV3Runtime(identity("3.2.0")), {
    selectedLane: "node-26-managed-qualified",
    node: ">=26.12.1 <27",
    pnpm: ">=11.17.0 <12",
    qualificationRuntime: {
      nodeVersion: "26.12.1",
      pnpmVersion: "11.24.0",
      platform: "linux",
      architecture: "x64",
    },
  });
  assert.deepEqual(docsCohortV3Runtime(identity("3.3.0")), {
    selectedLane: "node-26-managed-qualified",
    node: ">=26.12.1 <27",
    pnpm: ">=11.17.0 <12",
    qualificationRuntime: {
      nodeVersion: "26.12.1",
      pnpmVersion: "11.28.10",
      platform: "linux",
      architecture: "x64",
    },
  });
  assert.deepEqual(docsCohortV3Runtime(identity("3.4.0")), {
    selectedLane: "node-26-managed-qualified",
    node: ">=26.15.1 <27",
    pnpm: ">=11.17.0 <13",
    qualificationRuntime: {
      nodeVersion: "26.15.1",
      pnpmVersion: "12.31.0",
      platform: "linux",
      architecture: "x64",
    },
  });
  for (const version of ["3.0.0", "3.1.0", "3.2.0", "3.3.0", "3.4.0"]) {
    const runtime = docsCohortV3Runtime(identity(version));
    assert.equal(Object.isFrozen(runtime), true);
    assert.equal(Object.isFrozen(runtime.qualificationRuntime), true);
    assert.equal(Reflect.set(runtime.qualificationRuntime, "nodeVersion", "26.99.0"), false);
    assert.equal(Reflect.set(runtime.qualificationRuntime, "pnpmVersion", "11.99.0"), false);
  }
});

await test("rejects unknown policy identities without a permissive version or runtime fallback", () => {
  for (const value of [
    null,
    [],
    {},
    identity("3.0.1"),
    identity("3.1.1"),
    identity("3.2.1"),
    identity("3.3.1"),
    identity("3.4.1"),
    identity("^3.3.0"),
    identity("4.0.0"),
    identity(3.1),
    identity("^3.1.0"),
    identity("^3.2.0"),
    { ...identity("3.1.0"), id: "foreign" },
    { ...identity("3.1.0"), digest: `sha256:${"0".repeat(64)}` },
    { ...identity("3.1.0"), nodeVersion: "26.12.1" },
    { ...identity("3.2.0"), pnpmVersion: "11.24.0" },
  ]) {
    assert.throws(() => docsCohortV3Runtime(value), /policy identity/u);
  }
});

await test("workflow runtime selection is closed over the authorized selected policy", () => {
  for (const profile of ["none", "legacy", "cohort-v2"]) {
    assert.equal(docsQualificationNodeVersion(profile), "24.21.0");
    assert.equal(
      docsQualificationPnpmVersion(profile),
      profile === "cohort-v2" ? "11.20.0" : "11.18.0",
    );
    assert.throws(
      () => docsQualificationNodeVersion(profile, identity("3.1.0")),
      /Historical qualification/u,
    );
    assert.throws(
      () => docsQualificationPnpmVersion(profile, identity("3.2.0")),
      /Historical qualification/u,
    );
  }
  assert.equal(docsQualificationNodeVersion("cohort-v3", identity("3.0.0")), "26.11.1");
  assert.equal(docsQualificationNodeVersion("cohort-v3", identity("3.1.0")), "26.12.1");
  assert.equal(docsQualificationNodeVersion("cohort-v3", identity("3.2.0")), "26.12.1");
  assert.equal(docsQualificationPnpmVersion("cohort-v3", identity("3.0.0")), "11.20.0");
  assert.equal(docsQualificationPnpmVersion("cohort-v3", identity("3.1.0")), "11.20.0");
  assert.equal(docsQualificationPnpmVersion("cohort-v3", identity("3.2.0")), "11.24.0");
  assert.equal(docsQualificationNodeVersion("cohort-v3", identity("3.3.0")), "26.12.1");
  assert.equal(docsQualificationPnpmVersion("cohort-v3", identity("3.3.0")), "11.28.10");
  for (const profile of [undefined, "cohort-v4", "26.12.1", "${{ inputs.node }}"]) {
    assert.throws(
      () => docsQualificationNodeVersion(profile, identity("3.1.0")),
      /no admitted Node runtime/u,
    );
  }
  assert.throws(() => docsQualificationNodeVersion("cohort-v3"), /policy identity/u);
  for (const profile of [undefined, "cohort-v4", "11.24.0", "${{ inputs.pnpm }}"]) {
    assert.throws(
      () => docsQualificationPnpmVersion(profile, identity("3.2.0")),
      /no admitted pnpm runtime/u,
    );
  }
  assert.throws(() => docsQualificationPnpmVersion("cohort-v3"), /policy identity/u);
  assert.throws(
    () => docsQualificationPnpmVersion("cohort-v3", identity("3.2.1")),
    /policy identity/u,
  );
});

const INTEGRITY = `sha512-${"A".repeat(86)}==`;

/** The document pnpm 12 writes for itself, with one executable; text edits produce refusals. */
function leadingDocument(from = "", to = ""): string {
  const source = `---
lockfileVersion: '9.0'
importers:
  .:
    configDependencies: {}
    packageManagerDependencies:
      pnpm:
        specifier: 12.31.0
        version: 12.31.0
packages:
  '@pnpm/exe.linux-x64@12.31.0':
    resolution: {integrity: ${INTEGRITY}}
    cpu: [x64]
    os: [linux]
    libc: [glibc]
  pnpm@12.31.0:
    resolution: {integrity: ${INTEGRITY}}
    engines: {node: '>=18'}
    hasBin: true
snapshots:
  '@pnpm/exe.linux-x64@12.31.0':
    optional: true
  pnpm@12.31.0:
    optionalDependencies:
      '@pnpm/exe.linux-x64': 12.31.0
---
`;
  assert.ok(source.includes(from));
  return source.replace(from, to);
}

const REFUSED_LEADING_DOCUMENTS = [
  ["configDependencies: {}", "configDependencies: { policy: 1.0.0 }"],
  [`{integrity: ${INTEGRITY}}`, `{integrity: ${INTEGRITY}, tarball: https://example.test/p.tgz}`],
  [`{integrity: ${INTEGRITY}}`, "{directory: ../pnpm, type: directory}"],
  [`{integrity: ${INTEGRITY}}`, "{type: git, repo: https://example.test/p.git, commit: abc}"],
  [`{integrity: ${INTEGRITY}}`, "{integrity: sha1-AAAA}"],
  [`{integrity: ${INTEGRITY}}`, "{}"],
  ["    hasBin: true", "    hasBin: true\n    dependencies: { left-pad: 1.3.0 }"],
  ["snapshots:", "  left-pad@1.3.0:\n    resolution: {integrity: sha512-x}\nsnapshots:"],
  ["snapshots:", "snapshots:\n  left-pad@1.3.0: {}"],
  ["    optional: true", "    dependencies: { left-pad: 1.3.0 }"],
  ["'@pnpm/exe.linux-x64': 12.31.0", "left-pad: 1.3.0"],
  ["'@pnpm/exe.linux-x64': 12.31.0", "'@pnpm/exe.linux-x64': npm:left-pad@1.3.0"],
  ["specifier: 12.31.0", "specifier: ^12.31.0"],
  ["        version: 12.31.0", "        version: 12.30.0"],
  ["lockfileVersion: '9.0'", "lockfileVersion: '9.0'\noverrides: {}"],
] as const;

const read = (source: string, packageManager: unknown = "pnpm@12.31.0") =>
  parsePnpmLockStrict(source, "lock", 8192, packageManager);

await test("reads a pnpm 12 lock and refuses a leading document beyond the selected pnpm", () => {
  const project = "lockfileVersion: '9.0'\nimporters:\n  .: {}\n";
  const selected = { lockfileVersion: "9.0", importers: { ".": {} } };
  assert.deepEqual(read(project), selected);
  assert.deepEqual(read(project, "pnpm@11.28.10"), selected);
  assert.deepEqual(read(leadingDocument() + project), selected);
  assert.deepEqual(
    read(leadingDocument() + project, `pnpm@12.31.0+sha512.${"a".repeat(128)}`),
    selected,
  );
  for (const [from, to] of REFUSED_LEADING_DOCUMENTS) {
    assert.throws(() => read(leadingDocument(from, to) + project), DocsDataPolicyError, to);
  }
  for (const manager of ["pnpm@12.32.0", "pnpm@11.28.10", "pnpm@^12.31.0", undefined]) {
    assert.throws(() => read(leadingDocument() + project, manager ?? null), DocsDataPolicyError);
  }
  for (const refused of [
    leadingDocument().replaceAll("12.31.0", "11.29.1") + project,
    leadingDocument() + project + "---\n" + project,
    project + "---\n" + project,
    "importers: &a {}\npackages: *a\n",
  ]) {
    assert.throws(() => read(refused), DocsDataPolicyError);
  }
  assert.throws(() => parsePnpmLockStrict(project, "lock", 8, "pnpm@12.31.0"), /safety bound/u);
});
