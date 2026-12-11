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
    const actual = leaf(row.path, readFileSync(new URL("../" + row.path, import.meta.url)));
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
