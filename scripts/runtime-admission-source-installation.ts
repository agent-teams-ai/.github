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
// One complete reviewed registration-owner release. These images are not an
// ordinary source allowance and cannot be combined with another installer.
const REVIEWED_REGISTRATION_IMAGES = [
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
const REGISTRATION_EXECUTABLE_PATHS: readonly string[] = [
  ".github/workflows/docs-admission-evidence.yml",
  "governance/repository-registration-supplements.schema.json",
  "scripts/repository-registration.ts",
];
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

/** The immutable r11 source must qualify every reviewed product image. */
export function assertRegistrationSourceImages(source: CompleteTree): void {
  complete(source);
  for (const { path, after } of REVIEWED_REGISTRATION_IMAGES) {
    assert.deepEqual(
      source.entries.get(path),
      { path, mode: "100644", type: "blob", ...after },
      "Registration source differs from its complete reviewed image tuple: " + path,
    );
  }
}

/** Installed execution remains coherent without freezing ordinary documentation. */
export function assertRegistrationExecutableImages(tree: CompleteTree): "before" | "after" {
  complete(tree);
  const workflow = REVIEWED_REGISTRATION_IMAGES[0];
  const phase = tree.entries.get(workflow.path)?.sha === workflow.before.sha ? "before" : "after";
  for (const image of REVIEWED_REGISTRATION_IMAGES) {
    if (REGISTRATION_EXECUTABLE_PATHS.includes(image.path)) {
      assert.deepEqual(
        tree.entries.get(image.path),
        { path: image.path, mode: "100644", type: "blob", ...image[phase] },
        "Registration executable images must be one complete reviewed state: " + image.path,
      );
    }
  }
  return phase;
}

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
  const registrationChanged = REVIEWED_REGISTRATION_IMAGES.some(
    ({ path }) => !same(input.base.entries.get(path), input.head.entries.get(path)),
  );
  if (registrationChanged) {
    assertInstallation(
      input,
      sourceSHA,
      REVIEWED_REGISTRATION_IMAGES.map(({ path }) => path),
    );
    assertRegistrationSourceImages(input.source);
    for (const { path, before, after } of REVIEWED_REGISTRATION_IMAGES) {
      for (const [tree, expected] of [
        [input.base, before],
        [input.head, after],
      ] as const) {
        assert.deepEqual(
          tree.entries.get(path),
          { path, mode: "100644", type: "blob", ...expected },
          "Registration installation differs from its fixed reviewed image: " + path,
        );
      }
    }
    return;
  }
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
