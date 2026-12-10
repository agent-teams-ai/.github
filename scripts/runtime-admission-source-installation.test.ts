import assert from "node:assert/strict";
import { test } from "node:test";
import { leaf, rawTree, verified } from "./runtime-admission-source-successor-v24-test-fixtures.ts";
import {
  CALLER_PATH,
  callerWorkflowBytes,
} from "./runtime-admission-source-successor-v25-target.ts";
import {
  assertQualifiedSourceInstallation,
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
