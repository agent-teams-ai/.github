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
  "scripts/check-repository-admission.ts",
  "scripts/check-repository-admission.test.ts",
  "docs/repository-admission.md",
]);
// One reviewed producer-contract successor, not a generic Docs authority route.
// The ordinary imported-authority guard and existing installation paths stay closed.
const REVIEWED_DOCS_PRODUCER_IMAGES = [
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
  assertInstallation(input, sourceSHA, SOURCE_INSTALLATION_PATHS);
}

/** Protected defining-source push only; provider still owns live authority and native proof. */
export function assertQualifiedSourceReleaseInstallation(
  input: QualifiedSourceInstallation,
  sourceSHA: string,
): void {
  const docsChanged = REVIEWED_DOCS_PRODUCER_IMAGES.some(
    ({ path }) => !same(input.base.entries.get(path), input.head.entries.get(path)),
  );
  if (!docsChanged) {
    assertQualifiedSourceInstallation(input, sourceSHA);
    return;
  }
  assertInstallation(
    input,
    sourceSHA,
    REVIEWED_DOCS_PRODUCER_IMAGES.map(({ path }) => path),
  );
  for (const { path, before, after } of REVIEWED_DOCS_PRODUCER_IMAGES) {
    for (const [tree, expected] of [
      [input.base, before],
      [input.head, after],
      [input.source, after],
    ] as const) {
      assert.deepEqual(
        tree.entries.get(path),
        { path, mode: "100644", type: "blob", ...expected },
        "Docs producer installation differs from its fixed reviewed image: " + path,
      );
    }
  }
}

/** Shared complete-tree checks; allowed paths are selected only by the closed entry points above. */
function assertInstallation(
  input: QualifiedSourceInstallation,
  sourceSHA: string,
  allowedPaths: readonly string[],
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
        allowedPaths.includes(path),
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
