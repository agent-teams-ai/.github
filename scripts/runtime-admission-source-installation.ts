import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  parseCompleteTree,
  type CompleteTree,
  type GitEntry,
} from "./runtime-admission-source-successor-v4.ts";
import {
  CALLER_PATH,
  callerWorkflowBytes,
} from "./runtime-admission-source-successor-v25-target.ts";

export const SOURCE_INSTALLATION_PATHS = Object.freeze([
  ".github/workflows/ci.yml",
  ".github/workflows/node24-compatibility.yml",
  "AGENTS.md",
  "docs/ci-cd-practices.md",
  "docs/engineering-quality-standard.md",
  "docs/plans/ci-delivery-simplicity-20261210.md",
]);
export interface QualifiedSourceInstallation {
  readonly source: CompleteTree;
  readonly base: CompleteTree;
  readonly head: CompleteTree;
  readonly files: readonly unknown[];
  readonly callerBytes: Buffer;
}

function complete(tree: CompleteTree): CompleteTree {
  for (const [path, entry] of tree.entries) {
    assert.equal(path, entry.path, "Source installation tree key differs from its path");
  }
  return parseCompleteTree(
    { sha: tree.sha, truncated: false, tree: [...tree.entries.values()] },
    tree.sha,
  );
}
function regular(entry: GitEntry | undefined): asserts entry is GitEntry {
  assert.ok(
    entry?.type === "blob" && entry.mode === "100644",
    "Source installation requires regular blobs",
  );
}
const same = (left: GitEntry | undefined, right: GitEntry | undefined) =>
  left?.sha === right?.sha &&
  left?.mode === right?.mode &&
  left?.type === right?.type &&
  left?.size === right?.size;

/** Install one already-qualified immutable source; live authority and qualification are provider-owned. */
export function assertQualifiedSourceInstallation(
  input: QualifiedSourceInstallation,
  sourceSHA: string,
): void {
  assert.ok(
    input.callerBytes.equals(callerWorkflowBytes(sourceSHA)),
    "Caller differs from the canonical qualified source caller",
  );
  if (input.source.revision !== undefined) {
    assert.equal(input.source.revision, sourceSHA, "Qualified source revision differs");
  }
  const source = complete(input.source),
    base = complete(input.base),
    head = complete(input.head);
  const oldCaller = base.entries.get(CALLER_PATH),
    newCaller = head.entries.get(CALLER_PATH);
  regular(oldCaller);
  regular(newCaller);
  const callerBlob = createHash("sha1")
    .update(`blob ${input.callerBytes.length}\0`)
    .update(input.callerBytes)
    .digest("hex");
  assert.equal(newCaller.sha, callerBlob, "Caller bytes differ from head Git blob");
  assert.equal(newCaller.size, input.callerBytes.length, "Caller size differs from head Git blob");
  assert.ok(!same(oldCaller, newCaller), "Source installation must change its caller");

  const changed = [...new Set([...base.entries.keys(), ...head.entries.keys()])]
    .filter((path) => {
      const before = base.entries.get(path),
        after = head.entries.get(path);
      if (before?.type === "tree" || after?.type === "tree") {
        assert.ok(
          (before === undefined || before.type === "tree") &&
            (after === undefined || after.type === "tree"),
          "Source installation replaces a directory",
        );
        return false;
      }
      return !same(before, after);
    })
    .toSorted();
  for (const path of changed) {
    const before = base.entries.get(path),
      after = head.entries.get(path);
    if (before !== undefined) {
      regular(before);
    }
    regular(after);
    if (path !== CALLER_PATH) {
      assert.ok(
        SOURCE_INSTALLATION_PATHS.includes(path),
        "Source installation changes an unadmitted path: " + path,
      );
      const qualified = source.entries.get(path);
      regular(qualified);
      assert.ok(
        same(after, qualified),
        "Installed bytes differ from the qualified source: " + path,
      );
    }
  }
  assert.equal(input.files.length, changed.length, "Incomplete source installation file listing");
  const declared = input.files
    .map((raw) => {
      assert.ok(
        raw !== null && typeof raw === "object" && !Array.isArray(raw),
        "Invalid source installation file",
      );
      const file = Object.fromEntries(Object.entries(raw));
      assert.ok(
        typeof file.filename === "string" && changed.includes(file.filename),
        "Unexpected source installation file",
      );
      assert.equal(file.previous_filename, undefined, "Source installation forbids renamed files");
      assert.equal(
        file.status,
        base.entries.has(file.filename) ? "modified" : "added",
        "Source installation file status differs",
      );
      assert.equal(
        file.sha,
        head.entries.get(file.filename)!.sha,
        "Source installation file SHA differs",
      );
      return file.filename;
    })
    .toSorted();
  assert.deepEqual(declared, changed, "Duplicate or omitted source installation file");
}
