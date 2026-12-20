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
// The reviewed census handoff is a separate complete release from installed r11.
// These exact images do not widen the ordinary or original source installer.
const REVIEWED_REGISTRATION_HANDOFF_IMAGES = [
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
const HANDOFF_EXECUTABLE_PATHS: readonly string[] = [
  "scripts/governance-policy.mjs",
  "scripts/observe-org-repository-inventory.mjs",
  "scripts/repository-registration.ts",
];
interface ReviewedImage {
  readonly path: string;
  readonly before: Readonly<{ sha: string; size: number }>;
  readonly after: Readonly<{ sha: string; size: number }>;
}
// One closed correction of the installed census/admission owners. The fifteen
// images bind the independently reviewed product freeze on the installed r12 base.
const REVIEWED_ADMISSION_CORRECTION_IMAGES: readonly ReviewedImage[] = [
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
];
const ADMISSION_EXECUTABLE_PATHS: readonly string[] = [
  "governance/docs-protocol-policy-v2.schema.json",
  "governance/repository-registration-supplements.schema.json",
  "scripts/docs-portable-consumer.ts",
  "scripts/observe-org-repository-inventory.mjs",
  "scripts/repository-registration.ts",
  "scripts/verify-docs-cohort-evidence.mjs",
  "scripts/verify-docs-consumer-gate.mjs",
];
// One closed rename-by-ID correction of the installed registration owner. The
// pair binds the independently reviewed product freeze on the installed main.
const REVIEWED_REGISTRATION_RENAME_IMAGES: readonly ReviewedImage[] = [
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
];
const RENAME_EXECUTABLE_PATHS: readonly string[] = ["scripts/repository-registration.ts"];
// The matching rename-by-ID correction of the installed Docs admission owner.
const REVIEWED_DOCS_RENAME_IMAGES: readonly ReviewedImage[] = [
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
];
const DOCS_RENAME_EXECUTABLE_PATHS: readonly string[] = ["scripts/verify-docs-cohort-evidence.mjs"];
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

/** The immutable successor qualifies the complete correction and retained inputs. */
export function assertRegistrationSourceImages(source: CompleteTree): void {
  complete(source);
  assert.equal(
    REVIEWED_ADMISSION_CORRECTION_IMAGES.length,
    15,
    "Admission correction requires its complete reviewed product freeze",
  );
  assert.equal(
    REVIEWED_REGISTRATION_RENAME_IMAGES.length,
    2,
    "Registration rename requires its complete reviewed product freeze",
  );
  assert.equal(
    REVIEWED_DOCS_RENAME_IMAGES.length,
    2,
    "Docs rename requires its complete reviewed product freeze",
  );
  const images = new Map(
    [
      ...REVIEWED_REGISTRATION_IMAGES,
      ...REVIEWED_REGISTRATION_HANDOFF_IMAGES,
      ...REVIEWED_ADMISSION_CORRECTION_IMAGES,
      ...REVIEWED_REGISTRATION_RENAME_IMAGES,
      ...REVIEWED_DOCS_RENAME_IMAGES,
    ].map(({ path, after }) => [path, after]),
  );
  for (const [path, after] of images) {
    assert.deepEqual(
      source.entries.get(path),
      { path, mode: "100644", type: "blob", ...after },
      "Registration source differs from its complete reviewed image tuple: " + path,
    );
  }
}

/** Installed execution remains coherent without freezing ordinary documentation. */
export function assertRegistrationExecutableImages(
  tree: CompleteTree,
): "before" | "after" | "handoff" | "admission" | "rename" | "docs-rename" {
  complete(tree);
  const workflow = REVIEWED_REGISTRATION_IMAGES[0];
  const registration = REVIEWED_REGISTRATION_HANDOFF_IMAGES[7];
  const correction = REVIEWED_ADMISSION_CORRECTION_IMAGES.find(
    ({ path }) => path === registration.path,
  );
  const rename = REVIEWED_REGISTRATION_RENAME_IMAGES.find(({ path }) => path === registration.path);
  assert.ok(correction, "Admission correction lacks its reviewed registration owner");
  const docsRename = REVIEWED_DOCS_RENAME_IMAGES.find(({ path }) =>
    DOCS_RENAME_EXECUTABLE_PATHS.includes(path),
  );
  assert.ok(rename, "Registration rename lacks its reviewed registration owner");
  assert.ok(docsRename, "Docs rename lacks its reviewed admission owner");
  const phase =
    tree.entries.get(workflow.path)?.sha === workflow.before.sha
      ? "before"
      : tree.entries.get(docsRename.path)?.sha === docsRename.after.sha
        ? "docs-rename"
        : tree.entries.get(registration.path)?.sha === rename.after.sha
          ? "rename"
          : tree.entries.get(registration.path)?.sha === correction.after.sha
            ? "admission"
            : tree.entries.get(registration.path)?.sha === registration.after.sha
              ? "handoff"
              : "after";
  const installed =
    phase === "handoff" || phase === "admission" || phase === "rename" || phase === "docs-rename";
  const expected = new Map<string, Readonly<{ sha: string; size: number }>>();
  for (const image of REVIEWED_REGISTRATION_IMAGES) {
    if (REGISTRATION_EXECUTABLE_PATHS.includes(image.path)) {
      expected.set(image.path, image[phase === "before" ? "before" : "after"]);
    }
  }
  for (const image of REVIEWED_REGISTRATION_HANDOFF_IMAGES) {
    if (
      HANDOFF_EXECUTABLE_PATHS.includes(image.path) &&
      (image.path !== registration.path || installed)
    ) {
      expected.set(image.path, image[installed ? "after" : "before"]);
    }
  }
  if (installed) {
    for (const image of REVIEWED_ADMISSION_CORRECTION_IMAGES) {
      if (ADMISSION_EXECUTABLE_PATHS.includes(image.path)) {
        expected.set(image.path, image[phase === "handoff" ? "before" : "after"]);
      }
    }
  }
  if (phase === "rename" || phase === "docs-rename") {
    for (const image of REVIEWED_REGISTRATION_RENAME_IMAGES) {
      if (RENAME_EXECUTABLE_PATHS.includes(image.path)) {
        expected.set(image.path, image.after);
      }
    }
  }
  if (phase === "docs-rename") {
    for (const image of REVIEWED_DOCS_RENAME_IMAGES) {
      if (DOCS_RENAME_EXECUTABLE_PATHS.includes(image.path)) {
        expected.set(image.path, image.after);
      }
    }
  }
  for (const [path, image] of expected) {
    assert.deepEqual(
      tree.entries.get(path),
      { path, mode: "100644", type: "blob", ...image },
      "Registration executable images must be one complete reviewed state: " + path,
    );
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
  const docsRenameChanged = REVIEWED_DOCS_RENAME_IMAGES.some(
    ({ path, after }) =>
      !same(input.base.entries.get(path), input.head.entries.get(path)) &&
      input.head.entries.get(path)?.sha === after.sha,
  );
  if (docsRenameChanged) {
    assertInstallation(
      input,
      sourceSHA,
      REVIEWED_DOCS_RENAME_IMAGES.map(({ path }) => path),
    );
    assertRegistrationSourceImages(input.source);
    assert.equal(assertRegistrationExecutableImages(input.base), "rename");
    assert.equal(assertRegistrationExecutableImages(input.head), "docs-rename");
    for (const { path, before, after } of REVIEWED_DOCS_RENAME_IMAGES) {
      for (const [tree, expected] of [
        [input.base, before],
        [input.head, after],
      ] as const) {
        assert.deepEqual(
          tree.entries.get(path),
          { path, mode: "100644", type: "blob", ...expected },
          "Docs rename differs from its fixed reviewed image: " + path,
        );
      }
    }
    return;
  }
  const renameChanged = REVIEWED_REGISTRATION_RENAME_IMAGES.some(
    ({ path, after }) =>
      !same(input.base.entries.get(path), input.head.entries.get(path)) &&
      input.head.entries.get(path)?.sha === after.sha,
  );
  if (renameChanged) {
    assert.fail("The r16 registration rename release is retired in this defining source");
  }
  const correctionChanged = REVIEWED_ADMISSION_CORRECTION_IMAGES.some(
    ({ path, after }) =>
      !same(input.base.entries.get(path), input.head.entries.get(path)) &&
      input.head.entries.get(path)?.sha === after.sha,
  );
  if (correctionChanged) {
    assert.fail("The r14 admission correction release is retired in this defining source");
  }
  const handoffChanged = REVIEWED_REGISTRATION_HANDOFF_IMAGES.some(
    ({ path, after }) =>
      !same(input.base.entries.get(path), input.head.entries.get(path)) &&
      (path !== "docs/repository-admission.md" || input.head.entries.get(path)?.sha === after.sha),
  );
  if (handoffChanged) {
    assert.fail("The original r12 handoff release is retired in this defining source");
  }
  assert.ok(
    REVIEWED_REGISTRATION_IMAGES.every(({ path }) =>
      same(input.base.entries.get(path), input.head.entries.get(path)),
    ),
    "The original r11 registration release is retired in this defining source",
  );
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
