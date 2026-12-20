import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  actualTree,
  git,
  leaf,
  rawTree,
  verified,
} from "./runtime-admission-source-successor-v24-test-fixtures.ts";
import {
  CALLER_PATH,
  callerWorkflowBytes,
  TARGET,
} from "./runtime-admission-source-successor-v25-target.ts";
import { checkOrdinarySource, treeData } from "./runtime-admission-source-successor-v25.ts";
import {
  assertQualifiedSourceInstallation,
  assertQualifiedSourceReleaseInstallation,
  assertRegistrationSourceImages,
  assertRegistrationExecutableImages,
  SOURCE_INSTALLATION_PATHS,
  type QualifiedSourceInstallation,
} from "./runtime-admission-source-installation.ts";
import type { CompleteTree, GitEntry } from "./runtime-admission-source-successor-v4.ts";

const sourceSHA = "e".repeat(40),
  baseSHA = "a".repeat(40),
  headSHA = "b".repeat(40);
const oldCaller = callerWorkflowBytes("d".repeat(40)),
  callerBytes = callerWorkflowBytes(sourceSHA);
const retained = leaf("scripts/compiler-floor.ts", Buffer.from("retained authority\n"));
const image = (path: string, value: string) => leaf(path, Buffer.from(value));
const tree = (entries: readonly GitEntry[], revision: string) =>
  verified(rawTree(entries), revision);
function fixture(withProducts = true) {
  const original = SOURCE_INSTALLATION_PATHS.slice(0, -1).map((path) =>
    image(path, "before " + path),
  );
  const qualified = SOURCE_INSTALLATION_PATHS.map((path) => image(path, "qualified " + path));
  const base = tree([retained, ...original, leaf(CALLER_PATH, oldCaller)], baseSHA);
  const head = tree(
    [retained, ...(withProducts ? qualified : original), leaf(CALLER_PATH, callerBytes)],
    headSHA,
  );
  const files = [...head.entries.values()]
    .filter((entry) => entry.type === "blob" && entry.sha !== base.entries.get(entry.path)?.sha)
    .map((entry) => ({
      filename: entry.path,
      status: base.entries.has(entry.path) ? "modified" : "added",
      sha: entry.sha,
    }));
  return {
    source: tree([retained, ...qualified, leaf(CALLER_PATH, oldCaller)], sourceSHA),
    base,
    head,
    files,
    callerBytes,
  };
}
function replace(value: CompleteTree, entry: GitEntry): CompleteTree {
  return tree(
    [...value.entries.values()]
      .filter((old) => old.type !== "tree" && old.path !== entry.path)
      .concat(entry),
    value.revision!,
  );
}
function listed(
  input: QualifiedSourceInstallation,
  head: CompleteTree,
): QualifiedSourceInstallation {
  const files = [...head.entries.values()]
    .filter(
      (entry) => entry.type === "blob" && entry.sha !== input.base.entries.get(entry.path)?.sha,
    )
    .map((entry) => ({
      filename: entry.path,
      status: input.base.entries.has(entry.path) ? "modified" : "added",
      sha: entry.sha,
    }));
  return { ...input, head, files };
}

void test("installs a qualified source and its exact bounded product images without a PR tuple", () => {
  const input = fixture();
  assert.deepEqual(
    input.files.map((file) => file.filename).toSorted(),
    [
      CALLER_PATH,
      "scripts/check-repository-admission.ts",
      "scripts/check-repository-admission.test.ts",
      "docs/repository-admission.md",
    ].toSorted(),
  );
  assertQualifiedSourceInstallation(input, sourceSHA);
  assertQualifiedSourceInstallation(
    {
      ...input,
      source: { ...input.source, revision: "f".repeat(40) },
      head: replace(input.head, leaf(CALLER_PATH, callerWorkflowBytes("f".repeat(40)))),
      callerBytes: callerWorkflowBytes("f".repeat(40)),
      files: input.files.map((raw) => {
        const row = raw;
        return row.filename === CALLER_PATH
          ? { ...row, sha: leaf(CALLER_PATH, callerWorkflowBytes("f".repeat(40))).sha }
          : row;
      }),
    },
    "f".repeat(40),
  );
});
void test("allows a caller-only release and rejects an unchanged caller", () => {
  const input = fixture(false);
  assertQualifiedSourceInstallation(input, sourceSHA);
  assert.throws(
    () => assertQualifiedSourceInstallation({ ...input, base: input.head, files: [] }, sourceSHA),
    /must change its caller/u,
  );
});
void test("rejects unqualified allowed bytes and a matching-source change outside the bounded paths", () => {
  const input = fixture();
  const mismatched = replace(
    input.head,
    image("scripts/check-repository-admission.ts", "unqualified admission checker"),
  );
  assert.throws(
    () => assertQualifiedSourceInstallation(listed(input, mismatched), sourceSHA),
    /qualified source/u,
  );
  for (const path of [
    "scripts/compiler-floor.ts",
    ".github/workflows/ci.yml",
    ".github/workflows/node24-compatibility.yml",
    "AGENTS.md",
    "docs/ci-cd-practices.md",
    "docs/engineering-quality-standard.md",
    "docs/plans/ci-delivery-simplicity-20261210.md",
    "scripts/repository-bootstrap-observation.ts",
    "scripts/repository-bootstrap-observation.test.ts",
  ]) {
    const extra = image(path, "another authority");
    const changed = {
      ...listed(input, replace(input.head, extra)),
      source: replace(input.source, extra),
    };
    assert.throws(
      () => assertQualifiedSourceInstallation(changed, sourceSHA),
      /unadmitted path/u,
      path,
    );
  }
});
void test("rejects a wrong source pin, caller permissions and bytes not bound to head", () => {
  const input = fixture(false);
  assert.throws(() => assertQualifiedSourceInstallation(input, "c".repeat(40)), /canonical/u);
  const modifiedCaller = Buffer.from(
    callerBytes.toString().replace('"statuses": "write"', '"statuses": "read"'),
  );
  assert.throws(
    () =>
      assertQualifiedSourceInstallation(
        {
          ...listed(input, replace(input.head, leaf(CALLER_PATH, modifiedCaller))),
          callerBytes: modifiedCaller,
        },
        sourceSHA,
      ),
    /canonical/u,
  );
  assert.throws(
    () =>
      assertQualifiedSourceInstallation(
        { ...input, head: replace(input.head, leaf(CALLER_PATH, oldCaller)) },
        sourceSHA,
      ),
    /head Git blob/u,
  );
});
void test("rejects omitted, duplicate, stale and renamed file observations", () => {
  const input = fixture();
  const files = input.files;
  for (const changed of [
    files.slice(1),
    files.map((row, index) => (index === 1 ? files[0]! : row)),
    files.map((row, index) => (index === 0 ? { ...row, sha: "c".repeat(40) } : row)),
    files.map((row, index) =>
      index === 0 ? { ...row, status: "renamed", previous_filename: "old-name" } : row,
    ),
  ]) {
    assert.throws(() => assertQualifiedSourceInstallation({ ...input, files: changed }, sourceSHA));
  }
});
void test("rejects executable/symlink images and incomplete or substituted trees", () => {
  const input = fixture();
  for (const mode of ["100755", "120000"]) {
    const changed = replace(input.head, { ...input.head.entries.get(CALLER_PATH)!, mode });
    assert.throws(
      () => assertQualifiedSourceInstallation({ ...input, head: changed }, sourceSHA),
      /regular blobs/u,
    );
  }
  for (const side of ["source", "base", "head"] as const) {
    const entries = new Map(input[side].entries);
    entries.delete("scripts/compiler-floor.ts");
    assert.throws(
      () =>
        assertQualifiedSourceInstallation(
          { ...input, [side]: { ...input[side], entries } },
          sourceSHA,
        ),
      /Git tree/u,
    );
  }
  assert.throws(
    () =>
      assertQualifiedSourceInstallation(
        { ...input, source: { ...input.source, revision: "c".repeat(40) } },
        sourceSHA,
      ),
    /source revision/u,
  );
});

// Independent reviewed product images; neither fixture nor expectation reads the guard's list.
const reviewedDocsImages = [
  {
    path: "scripts/docs-portable-consumer.ts",
    before: { sha: "eda885252b63838b4e7e0554676ad6bd66b5adc2", size: 44958 },
    after: { sha: "1db89d75c33e68d0f7dcdb2550121870524e9c4f", size: 45083 },
  },
  {
    path: "scripts/docs-portable-consumer.test.ts",
    before: { sha: "bc5c632cdf83b15335afc53929df7034a5b15a7f", size: 26712 },
    after: { sha: "cabc65dc915288d1be8fe119144160270ed8d56e", size: 29061 },
  },
] as const;
function docsProducerFixture(): QualifiedSourceInstallation {
  const original = fixture(false);
  const withDocs = (value: CompleteTree, side: "before" | "after") =>
    tree(
      [
        ...[...value.entries.values()].filter((entry) => entry.type !== "tree"),
        ...reviewedDocsImages.map((row): GitEntry => ({
          path: row.path,
          mode: "100644",
          type: "blob",
          ...row[side],
        })),
      ],
      value.revision!,
    );
  const input = {
    ...original,
    base: withDocs(original.base, "before"),
    head: withDocs(original.head, "after"),
    source: withDocs(original.source, "after"),
  };
  return listed(input, input.head);
}
void test("source release installs only the exact reviewed Docs pair and retains the old closed installer", () => {
  const input = docsProducerFixture();
  assertQualifiedSourceReleaseInstallation(input, sourceSHA);
  assertQualifiedSourceReleaseInstallation(fixture(), sourceSHA);
  assertQualifiedSourceReleaseInstallation(fixture(false), sourceSHA);
  assert.throws(() => assertQualifiedSourceInstallation(input, sourceSHA), /unadmitted path/u);
  assert.deepEqual(
    input.files
      .map((raw) => {
        assert.ok(
          raw !== null &&
            typeof raw === "object" &&
            "filename" in raw &&
            typeof raw.filename === "string",
        );
        return raw.filename;
      })
      .toSorted(),
    [
      CALLER_PATH,
      "scripts/docs-portable-consumer.ts",
      "scripts/docs-portable-consumer.test.ts",
    ].toSorted(),
  );
  for (const row of reviewedDocsImages) {
    const actual = leaf(
      row.path,
      git("show", "25d9a66ea499a6fb20d85de3dc18c5a7b2d5db50:" + row.path),
    );
    assert.deepEqual(actual, { path: row.path, mode: "100644", type: "blob", ...row.after });
  }
});
void test("Docs source release rejects partial, stale and different qualified producer images", () => {
  for (const { path } of reviewedDocsImages) {
    const input = docsProducerFixture();
    const old = input.base.entries.get(path)!;
    assert.throws(
      () =>
        assertQualifiedSourceReleaseInstallation(
          listed(input, replace(input.head, old)),
          sourceSHA,
        ),
      /fixed reviewed image/u,
    );
    assert.throws(
      () =>
        assertQualifiedSourceReleaseInstallation(
          { ...input, base: replace(input.base, image(path, "different base")) },
          sourceSHA,
        ),
      /fixed reviewed image/u,
    );
    const unreviewed = image(path, "different bytes even on qualified source");
    assert.throws(
      () =>
        assertQualifiedSourceReleaseInstallation(
          {
            ...listed(input, replace(input.head, unreviewed)),
            source: replace(input.source, unreviewed),
          },
          sourceSHA,
        ),
      /fixed reviewed image/u,
    );
    for (const mode of ["100755", "120000"]) {
      const changed = { ...input.head.entries.get(path)!, mode };
      assert.throws(
        () =>
          assertQualifiedSourceReleaseInstallation(
            listed(input, replace(input.head, changed)),
            sourceSHA,
          ),
        /regular blobs/u,
      );
    }
  }
});
void test("Docs source release rejects every extra authority path and incomplete installer observation", () => {
  const input = docsProducerFixture();
  for (const path of [
    ...SOURCE_INSTALLATION_PATHS,
    "scripts/runtime-admission-source-installation.ts",
    "scripts/runtime-admission-source-successor-v25-provider.ts",
    "scripts/compiler-floor.ts",
    ".github/workflows/ci.yml",
    ".github/workflows/runtime-admission-source-successor-v26.yml",
    "AGENTS.md",
  ]) {
    const extra = image(path, "unreviewed extra installation");
    const changed = {
      ...listed(input, replace(input.head, extra)),
      source: replace(input.source, extra),
    };
    assert.throws(
      () => assertQualifiedSourceReleaseInstallation(changed, sourceSHA),
      /unadmitted path/u,
      path,
    );
  }
  assert.throws(
    () =>
      assertQualifiedSourceReleaseInstallation(
        { ...input, files: input.files.slice(1) },
        sourceSHA,
      ),
    /Incomplete/u,
  );
  assert.throws(
    () => assertQualifiedSourceReleaseInstallation(input, "c".repeat(40)),
    /canonical/u,
  );
  assert.throws(
    () =>
      assertQualifiedSourceReleaseInstallation(
        { ...input, source: { ...input.source, revision: "c".repeat(40) } },
        sourceSHA,
      ),
    /source revision/u,
  );
});

void test("ordinary requests still reject the exact reviewed Docs producer change", async () => {
  const base = actualTree(TARGET.baseSHA);
  const path = "scripts/docs-portable-consumer.ts";
  const head = replace(
    { ...base, revision: headSHA },
    leaf(path, readFileSync(new URL("../" + path, import.meta.url))),
  );
  await assert.rejects(
    checkOrdinarySource(
      {
        baseTree: treeData(base),
        headTree: treeData(head),
        files: [{ filename: path, status: "modified", sha: head.entries.get(path)!.sha }],
      },
      git("show", TARGET.baseSHA + ":package.json"),
      git("show", TARGET.baseSHA + ":pnpm-lock.yaml"),
      sourceSHA,
    ),
    /Ordinary PR changes imported authority: scripts\/docs-portable-consumer\.ts/u,
  );
});

// Independent product freeze dace630b; expectations do not read the installer table.
const reviewedRegistrationImages = [
  {
    path: ".github/workflows/docs-admission-evidence.yml",
    before: { sha: "c1bc083343cbd5985187e0f6df3d094cd10d4534", size: 23532 },
    after: { sha: "73b3dfbc08e7c24187eadad7d2cf795444ff9929", size: 28555 },
  },
  {
    path: "docs/repository-registration.md",
    before: { sha: "67bb3620625b84693314f699b5cb656303187867", size: 10220 },
    after: { sha: "fcd31055e9cb6a544890436329b0f5f0ac6250c1", size: 16762 },
  },
  {
    path: "governance/repository-registration-supplements.schema.json",
    before: { sha: "d29d3df1f1cc63fc715ba58ae4859b7a16faf6a7", size: 7779 },
    after: { sha: "17b4478ba00a92e35ba606c146c9262690e0d762", size: 7779 },
  },
  {
    path: "scripts/docs-admission-change.test.mjs",
    before: { sha: "9e1bebaa97293c7a14b34ee936a645e8da7b2eb3", size: 109826 },
    after: { sha: "21aed3b9578e2c8f7d64bd0f151bfc93a720b9cc", size: 120960 },
  },
  {
    path: "scripts/docs-admission-workflow.test.mjs",
    before: { sha: "0a725d2d7baff6f19673c186203c89f857da9637", size: 29057 },
    after: { sha: "12bcf372a163f67cf4d2c3f258d4e3921868802b", size: 36772 },
  },
  {
    path: "scripts/repository-registration.test.ts",
    before: { sha: "b3cd8f7b79d0f8ef0a1a3d80c057211d61dedf03", size: 20736 },
    after: { sha: "6148280f6615a9b7d41e3c0f9920a48d856f7d4d", size: 38023 },
  },
  {
    path: "scripts/repository-registration.ts",
    before: { sha: "2775cebb687f51654c0b02c26bee35a6904bf8d2", size: 13616 },
    after: { sha: "e580aca04627738fee09050f1310a2dd5c285440", size: 33767 },
  },
] as const;
function registrationFixture(): QualifiedSourceInstallation {
  const original = fixture(false);
  const withRegistration = (value: CompleteTree, side: "before" | "after") =>
    tree(
      [
        ...[...value.entries.values()].filter((entry) => entry.type !== "tree"),
        ...reviewedRegistrationImages.map((row): GitEntry => ({
          path: row.path,
          mode: "100644",
          type: "blob",
          ...row[side],
        })),
      ],
      value.revision!,
    );
  const input = {
    ...original,
    base: withRegistration(original.base, "before"),
    head: withRegistration(original.head, "after"),
    source: withRegistration(original.source, "after"),
  };
  return listed(input, input.head);
}
const reviewedHandoffImages = [
  {
    path: "docs/repository-admission.md",
    before: { sha: "cbf759ea8f75292029627a82ffc0fb8e500fa829", size: 63323 },
    after: { sha: "b5933ae3f6acaf678f70e93210944812caed2a8d", size: 64114 },
  },
  {
    path: "docs/repository-registration.md",
    before: { sha: "fcd31055e9cb6a544890436329b0f5f0ac6250c1", size: 16762 },
    after: { sha: "d949c3b9a419d83ab4ce8dbcfdd6601c98cd7cb4", size: 18023 },
  },
  {
    path: "scripts/governance-policy.mjs",
    before: { sha: "6a9c2eb52e1c60a5b70ec9a1c34af10e0f854442", size: 48920 },
    after: { sha: "1caf9e3454f5a2bf3a560e4d315c06a5a1a6b6e5", size: 50253 },
  },
  {
    path: "scripts/governance-policy.test.mjs",
    before: { sha: "187e3f9ea1849c90f5af34ea4de14c2aa047a902", size: 60507 },
    after: { sha: "de7a05f90641d01ea4dd201e26f83ae6b8ecb9c7", size: 64069 },
  },
  {
    path: "scripts/observe-org-repository-inventory.mjs",
    before: { sha: "e690144f94f4fa2ea6b4410960bfecb0fba2136f", size: 8674 },
    after: { sha: "c6cc8b572bc455c1695c82c2e0bae335d9a73e6f", size: 9048 },
  },
  {
    path: "scripts/observe-org-repository-inventory.test.mjs",
    before: { sha: "0fb9dc24ea950c1ccece9501a8ed2ddc8398686a", size: 2100 },
    after: { sha: "6ca2137fb4e19380fd75fd9f897fd39802189b5c", size: 3250 },
  },
  {
    path: "scripts/repository-registration.test.ts",
    before: { sha: "6148280f6615a9b7d41e3c0f9920a48d856f7d4d", size: 38023 },
    after: { sha: "ded823c3617fe8ab21e00805f454e231f2943296", size: 43142 },
  },
  {
    path: "scripts/repository-registration.ts",
    before: { sha: "e580aca04627738fee09050f1310a2dd5c285440", size: 33767 },
    after: { sha: "eb16dc30d59e6b25fa66611f9c3b769303f6ded7", size: 36975 },
  },
] as const;
function handoffFixture(): QualifiedSourceInstallation {
  const original = registrationFixture();
  const withHandoff = (value: CompleteTree, side: "before" | "after") =>
    tree(
      [
        ...[...value.entries.values()].filter(
          (entry) =>
            entry.type !== "tree" && !reviewedHandoffImages.some((row) => row.path === entry.path),
        ),
        ...reviewedHandoffImages.map((row): GitEntry => ({
          path: row.path,
          mode: "100644",
          type: "blob",
          ...row[side],
        })),
      ],
      value.revision!,
    );
  const base = replace(withHandoff(original.head, "before"), leaf(CALLER_PATH, oldCaller));
  const head = withHandoff(original.head, "after");
  return listed(
    {
      source: withHandoff(original.source, "after"),
      base,
      head,
      files: [],
      callerBytes,
    },
    head,
  );
}
// Independent product freeze; expectations do not read the installer table.
const reviewedAdmissionCorrectionImages = [
  {
    path: "docs/repository-registration.md",
    before: { sha: "d949c3b9a419d83ab4ce8dbcfdd6601c98cd7cb4", size: 18023 },
    after: { sha: "9def123acbadfe5e0204240ad98c1fe9bc0e505d", size: 19043 },
  },
  {
    path: "governance/docs-protocol-policy-v2.schema.json",
    before: { sha: "b5423e69812a42db5b509a04456fafc1cf04c18f", size: 20970 },
    after: { sha: "d7765ff01d5c574347cb940cd3a529453072e38c", size: 21235 },
  },
  {
    path: "governance/repository-registration-supplements.schema.json",
    before: { sha: "17b4478ba00a92e35ba606c146c9262690e0d762", size: 7779 },
    after: { sha: "e8eb0d90e1c10d67956138038a10d767965ef5d1", size: 8715 },
  },
  {
    path: "scripts/docs-admission-change.test.mjs",
    before: { sha: "21aed3b9578e2c8f7d64bd0f151bfc93a720b9cc", size: 120960 },
    after: { sha: "9fde6bc566457143da65f8c24da02c5d30dd34c9", size: 121360 },
  },
  {
    path: "scripts/docs-admission-recovery.test.mjs",
    before: { sha: "67db20cd94d290c5e0f880acf4a7ac889710661c", size: 23758 },
    after: { sha: "269d83e8c241985436428262b550e7226d25c689", size: 28538 },
  },
  {
    path: "scripts/docs-portable-consumer.test.ts",
    before: { sha: "cabc65dc915288d1be8fe119144160270ed8d56e", size: 29061 },
    after: { sha: "21105b2ba36ba1bb699c1c1d7382a4a00d3a4a98", size: 30519 },
  },
  {
    path: "scripts/docs-portable-consumer.ts",
    before: { sha: "1db89d75c33e68d0f7dcdb2550121870524e9c4f", size: 45083 },
    after: { sha: "8d64b3228949ac1349920be4bb6d50a6c80a5fe5", size: 46494 },
  },
  {
    path: "scripts/governance-policy.test.mjs",
    before: { sha: "de7a05f90641d01ea4dd201e26f83ae6b8ecb9c7", size: 64069 },
    after: { sha: "d48fb22a3b6719f5e63cbf560de15a66749ce086", size: 67479 },
  },
  {
    path: "scripts/observe-org-repository-inventory.mjs",
    before: { sha: "c6cc8b572bc455c1695c82c2e0bae335d9a73e6f", size: 9048 },
    after: { sha: "99b598c46b5ffbcccc1310a45609fbfed7039e17", size: 9055 },
  },
  {
    path: "scripts/repository-bootstrap-observation.test.ts",
    before: { sha: "37c88d9dfcca382c9ebdc878b55229f223449d1a", size: 13164 },
    after: { sha: "1af2e4458e258b6cf99005cfe63ea76775109d67", size: 14243 },
  },
  {
    path: "scripts/repository-registration.test.ts",
    before: { sha: "ded823c3617fe8ab21e00805f454e231f2943296", size: 43142 },
    after: { sha: "0649245ed0b74beecd80d1394efaf73c763db6e4", size: 49543 },
  },
  {
    path: "scripts/repository-registration.ts",
    before: { sha: "eb16dc30d59e6b25fa66611f9c3b769303f6ded7", size: 36975 },
    after: { sha: "bacb55fa85ac0f4d21c2ebfd4af7719c660010b7", size: 40426 },
  },
  {
    path: "scripts/verify-docs-cohort-evidence.mjs",
    before: { sha: "35a38e0e0fee26de3339a764a5cfffd2d368305c", size: 82348 },
    after: { sha: "73f30f99b67afd50e27a7bde7b575fa691ec3502", size: 82684 },
  },
  {
    path: "scripts/verify-docs-consumer-gate.mjs",
    before: { sha: "a3d9742e2e0bfb7c126c9227ecb6a214f4e5e30d", size: 100105 },
    after: { sha: "b4cb22561d0651873f282d4a1148f84e214eda7f", size: 100409 },
  },
  {
    path: "scripts/verify-docs-consumer-gate.test.mjs",
    before: { sha: "cb1cf70e8276534f033beaeb6d6a31ad80d7d99b", size: 153744 },
    after: { sha: "a4855cf5bdc30bf28ec1cc13c0a65316f67f896b", size: 160263 },
  },
] as const;
function correctionFixture(): QualifiedSourceInstallation {
  const previous = handoffFixture();
  const withCorrection = (value: CompleteTree, side: "before" | "after") =>
    tree(
      [
        ...[...value.entries.values()].filter(
          (entry) =>
            entry.type !== "tree" &&
            !reviewedAdmissionCorrectionImages.some((row) => row.path === entry.path),
        ),
        ...reviewedAdmissionCorrectionImages.map((row): GitEntry => ({
          path: row.path,
          mode: "100644",
          type: "blob",
          ...row[side],
        })),
      ],
      value.revision!,
    );
  const base = replace(withCorrection(previous.head, "before"), leaf(CALLER_PATH, oldCaller));
  const head = withCorrection(previous.head, "after");
  return listed(
    {
      source: withCorrection(previous.source, "after"),
      base,
      head,
      files: [],
      callerBytes,
    },
    head,
  );
}
// Independent product freeze; expectations do not read the installer table.
const reviewedRenameImages = [
  {
    path: "scripts/repository-registration.test.ts",
    before: { sha: "0649245ed0b74beecd80d1394efaf73c763db6e4", size: 49543 },
    after: { sha: "1f8a24f01127270724514b5e3ff49d43143a13c1", size: 53762 },
  },
  {
    path: "scripts/repository-registration.ts",
    before: { sha: "bacb55fa85ac0f4d21c2ebfd4af7719c660010b7", size: 40426 },
    after: { sha: "4d177c4c73f14e9ca6f6bd0bb282a29731ad8211", size: 42628 },
  },
] as const;
// The installed admission correction on main is the exact rename base.
const installedAdmissionRevision = "892b51f09f8370c14ac7cc08a73d3c4959d1432b";
function renameFixture(): QualifiedSourceInstallation {
  const previous = correctionFixture();
  const withRename = (value: CompleteTree, side: "before" | "after") =>
    tree(
      [
        ...[...value.entries.values()].filter(
          (entry) =>
            entry.type !== "tree" && !reviewedRenameImages.some((row) => row.path === entry.path),
        ),
        ...reviewedRenameImages.map((row): GitEntry => ({
          path: row.path,
          mode: "100644",
          type: "blob",
          ...row[side],
        })),
      ],
      value.revision!,
    );
  const base = replace(withRename(previous.head, "before"), leaf(CALLER_PATH, oldCaller));
  const head = withRename(previous.head, "after");
  return listed(
    {
      source: withRename(previous.source, "after"),
      base,
      head,
      files: [],
      callerBytes,
    },
    head,
  );
}
void test("installed admission correction stays frozen and is retired as a release", () => {
  assert.throws(
    () => assertQualifiedSourceReleaseInstallation(correctionFixture(), sourceSHA),
    /retired/u,
  );
  for (const row of reviewedAdmissionCorrectionImages) {
    for (const [revision, side] of [
      ["5c885d4d4c17a6d2155844a5cbdf22a75fa7a2a3", "before"],
      [installedAdmissionRevision, "after"],
    ] as const) {
      assert.deepEqual(leaf(row.path, git("show", revision + ":" + row.path)), {
        path: row.path,
        mode: "100644",
        type: "blob",
        ...row[side],
      });
    }
  }
});
// Independent product freeze; expectations do not read the installer table.
const reviewedDocsRenameImages = [
  {
    path: "scripts/docs-admission-recovery.test.mjs",
    before: { sha: "269d83e8c241985436428262b550e7226d25c689", size: 28538 },
    after: { sha: "9cad41bcf4ef1a9cf28b2a0a74e24bb82a601574", size: 30463 },
  },
  {
    path: "scripts/verify-docs-cohort-evidence.mjs",
    before: { sha: "73f30f99b67afd50e27a7bde7b575fa691ec3502", size: 82684 },
    after: { sha: "44a674ac80078a187a99a002b6146546329821c5", size: 83764 },
  },
] as const;
// The installed registration rename on main is the exact Docs rename base.
const installedRenameRevision = "8bb3223c674679e1f700200f1619971b4caac396";
function docsRenameFixture(): QualifiedSourceInstallation {
  const previous = renameFixture();
  const withDocsRename = (value: CompleteTree, side: "before" | "after") =>
    tree(
      [
        ...[...value.entries.values()].filter(
          (entry) =>
            entry.type !== "tree" &&
            !reviewedDocsRenameImages.some((row) => row.path === entry.path),
        ),
        ...reviewedDocsRenameImages.map((row): GitEntry => ({
          path: row.path,
          mode: "100644",
          type: "blob",
          ...row[side],
        })),
      ],
      value.revision!,
    );
  const base = replace(withDocsRename(previous.head, "before"), leaf(CALLER_PATH, oldCaller));
  const head = withDocsRename(previous.head, "after");
  return listed(
    {
      source: withDocsRename(previous.source, "after"),
      base,
      head,
      files: [],
      callerBytes,
    },
    head,
  );
}
void test("installed registration rename stays frozen and is retired as a release", () => {
  assert.throws(
    () => assertQualifiedSourceReleaseInstallation(renameFixture(), sourceSHA),
    /retired/u,
  );
  for (const row of reviewedRenameImages) {
    for (const [revision, side] of [
      [installedAdmissionRevision, "before"],
      [installedRenameRevision, "after"],
    ] as const) {
      assert.deepEqual(leaf(row.path, git("show", revision + ":" + row.path)), {
        path: row.path,
        mode: "100644",
        type: "blob",
        ...row[side],
      });
    }
  }
});
void test("Docs rename installs the whole frozen two-image tuple and canonical caller", () => {
  const input = docsRenameFixture();
  assertQualifiedSourceReleaseInstallation(input, sourceSHA);
  assertRegistrationSourceImages(input.source);
  assert.equal(assertRegistrationExecutableImages(input.base), "rename");
  assert.equal(assertRegistrationExecutableImages(input.head), "docs-rename");
  assert.equal(input.files.length, 3);
  assert.throws(() => assertQualifiedSourceInstallation(input, sourceSHA), /unadmitted path/u);
  for (const row of reviewedDocsRenameImages) {
    const actual = leaf(row.path, readFileSync(new URL("../" + row.path, import.meta.url)));
    assert.deepEqual(actual, { path: row.path, mode: "100644", type: "blob", ...row.after });
    assert.deepEqual(leaf(row.path, git("show", installedRenameRevision + ":" + row.path)), {
      path: row.path,
      mode: "100644",
      type: "blob",
      ...row.before,
    });
  }
});
void test("Docs rename rejects every omitted, substituted or stale reviewed image", () => {
  for (const { path } of reviewedDocsRenameImages) {
    const input = docsRenameFixture();
    assert.throws(() =>
      assertQualifiedSourceReleaseInstallation(
        listed(input, replace(input.head, input.base.entries.get(path)!)),
        sourceSHA,
      ),
    );
    assert.throws(() =>
      assertQualifiedSourceReleaseInstallation(
        { ...input, base: replace(input.base, image(path, "different before bytes")) },
        sourceSHA,
      ),
    );
    const changed = image(path, "unreviewed bytes even on the qualified source");
    assert.throws(() =>
      assertQualifiedSourceReleaseInstallation(
        { ...listed(input, replace(input.head, changed)), source: replace(input.source, changed) },
        sourceSHA,
      ),
    );
    assert.throws(() => assertRegistrationSourceImages(replace(input.source, changed)));
    for (const side of ["base", "head", "source"] as const) {
      const entry = input[side].entries.get(path)!;
      for (const replacement of [
        { ...entry, mode: "100755" },
        { ...entry, mode: "120000" },
        { ...entry, size: entry.size! + 1 },
      ]) {
        assert.throws(() =>
          assertQualifiedSourceReleaseInstallation(
            { ...input, [side]: replace(input[side], replacement) },
            sourceSHA,
          ),
        );
      }
    }
  }
});
void test("Docs rename rejects mixed installers and every extra authority or live-data leaf", () => {
  const input = docsRenameFixture();
  for (const path of [
    ...SOURCE_INSTALLATION_PATHS,
    ...reviewedDocsImages.map((row) => row.path),
    ...reviewedAdmissionCorrectionImages.map((row) => row.path),
    ...reviewedRenameImages.map((row) => row.path),
    "scripts/verify-docs-admission-change.mjs",
    "scripts/runtime-admission-source-installation.ts",
    ".github/workflows/runtime-admission-source-successor-v26.yml",
    "governance/organization-repository-inventory.json",
    "governance/docs-protocol-policy-v2.json",
    "governance/repository-registration-supplements.json",
    "governance/executable-spec-qualification.json",
    "governance/docs-qualified-cohorts.json",
    "package.json",
    "pnpm-lock.yaml",
    ".unlisted-authority",
  ].filter((candidate) => !reviewedDocsRenameImages.some((row) => row.path === candidate))) {
    const extra = image(path, "unreviewed extra image");
    assert.throws(
      () =>
        assertQualifiedSourceReleaseInstallation(
          { ...listed(input, replace(input.head, extra)), source: replace(input.source, extra) },
          sourceSHA,
        ),
      /unadmitted path/u,
      path,
    );
  }
  assert.throws(() =>
    assertQualifiedSourceReleaseInstallation({ ...input, files: input.files.slice(1) }, sourceSHA),
  );
  assert.throws(() => assertQualifiedSourceReleaseInstallation(input, "f".repeat(40)));
  assert.throws(() =>
    assertQualifiedSourceReleaseInstallation(
      { ...input, source: { ...input.source, revision: "f".repeat(40) } },
      sourceSHA,
    ),
  );
  for (const side of ["base", "head", "source"] as const) {
    const entries = new Map(input[side].entries);
    entries.delete("scripts/compiler-floor.ts");
    assert.throws(
      () =>
        assertQualifiedSourceReleaseInstallation(
          { ...input, [side]: { ...input[side], entries } },
          sourceSHA,
        ),
      /Git tree/u,
    );
  }
  const first = input.files[0];
  assert.ok(first !== null && typeof first === "object");
  assert.throws(() =>
    assertQualifiedSourceReleaseInstallation(
      {
        ...input,
        files: [{ ...first, status: "renamed", previous_filename: "old" }, ...input.files.slice(1)],
      },
      sourceSHA,
    ),
  );
});
void test("Docs rename executable states reject partial owners but retain documentation freedom", () => {
  const input = docsRenameFixture();
  for (const path of [
    "governance/docs-protocol-policy-v2.schema.json",
    "governance/repository-registration-supplements.schema.json",
    "scripts/docs-portable-consumer.ts",
    "scripts/observe-org-repository-inventory.mjs",
    "scripts/verify-docs-cohort-evidence.mjs",
    "scripts/verify-docs-consumer-gate.mjs",
  ]) {
    for (const state of [input.base, input.head]) {
      assert.throws(() =>
        assertRegistrationExecutableImages(replace(state, image(path, "partial owner"))),
      );
    }
  }
  const owner = "scripts/verify-docs-cohort-evidence.mjs";
  assert.equal(
    assertRegistrationExecutableImages(replace(input.head, input.base.entries.get(owner)!)),
    "rename",
  );
  assert.equal(
    assertRegistrationExecutableImages(replace(input.base, input.head.entries.get(owner)!)),
    "docs-rename",
  );
  assert.throws(() =>
    assertRegistrationExecutableImages(
      replace(input.head, image("scripts/repository-registration.ts", "partial owner")),
    ),
  );
  const documented = replace(
    input.head,
    image("docs/repository-registration.md", "ordinary documentation update"),
  );
  assert.equal(assertRegistrationExecutableImages(documented), "docs-rename");
  assert.throws(() => assertRegistrationSourceImages(documented));
  // The new defining release remains separate from both retained installer lanes.
  assertQualifiedSourceReleaseInstallation(fixture(), sourceSHA);
  assertQualifiedSourceReleaseInstallation(fixture(false), sourceSHA);
  assertQualifiedSourceReleaseInstallation(docsProducerFixture(), sourceSHA);
});

void test("Docs rename refuses retired r11/r12/r14/r16 releases and partial installations", () => {
  assert.throws(() => assertQualifiedSourceReleaseInstallation(registrationFixture(), sourceSHA));
  assert.throws(() => assertQualifiedSourceReleaseInstallation(handoffFixture(), sourceSHA));
  assert.throws(() => assertQualifiedSourceReleaseInstallation(correctionFixture(), sourceSHA));
  assert.throws(() => assertQualifiedSourceReleaseInstallation(renameFixture(), sourceSHA));
  const input = docsRenameFixture();
  for (const { path } of reviewedDocsRenameImages) {
    const head = replace(
      replace(input.base, leaf(CALLER_PATH, callerBytes)),
      input.head.entries.get(path)!,
    );
    assert.throws(() => assertQualifiedSourceReleaseInstallation(listed(input, head), sourceSHA));
  }
  for (const path of [
    ".github/workflows/docs-admission-evidence.yml",
    "governance/repository-registration-supplements.schema.json",
  ]) {
    assert.throws(() =>
      assertRegistrationExecutableImages(
        replace(input.head, image(path, "changed retained owner")),
      ),
    );
  }
});
