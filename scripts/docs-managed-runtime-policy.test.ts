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

const leading = (configured = "{}", locator = "'@pnpm/exe.linux-x64@12.31.0'", extra = "") =>
  `---\nlockfileVersion: '9.0'\nimporters:\n  .:\n    configDependencies: ${configured}\n    packageManagerDependencies:\n      pnpm: {specifier: 12.31.0, version: 12.31.0}\npackages:\n  pnpm@12.31.0: {}\n  ${locator}: {}\n${extra}---\n`;
const read = (source: string) => parsePnpmLockStrict(source, "lock", 8192);

await test("reads a pnpm 12 lock and refuses a leading document beyond pnpm itself", () => {
  const project = "lockfileVersion: '9.0'\nimporters:\n  .: {}\n";
  const selected = { lockfileVersion: "9.0", importers: { ".": {} } };
  assert.deepEqual(read(project), selected);
  assert.deepEqual(read(leading() + project), selected);
  for (const refused of [
    leading("{ policy: 1.0.0 }") + project,
    leading("{}", "left-pad@1.3.0") + project,
    leading("{}", undefined, "overrides: {}\n") + project,
    project + "---\n" + project,
    leading() + project + "---\n" + project,
    "importers: &a {}\npackages: *a\n",
  ]) {
    assert.throws(() => read(refused), DocsDataPolicyError);
  }
  assert.throws(() => parsePnpmLockStrict(project, "lock", 8), /safety bound/u);
});
