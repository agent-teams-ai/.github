import assert from "node:assert/strict";
import { targetPullSnapshot, type CompleteTree } from "./runtime-admission-source-successor-v4.ts";
import {
  mapping,
  array,
  gitSHA,
  positive,
  blobSHA,
  REPOSITORY,
  REPOSITORY_ID,
  SOURCE_WORKFLOW,
  CALLER_WORKFLOW,
  CANARY_REFS,
  MECHANISM_PATHS,
  INSTALLER_PATHS,
} from "./runtime-admission-source-successor-v21.ts";
import {
  INSTALLATION_BINDING,
  type InstallationBinding,
  type InstallationChange,
} from "./runtime-admission-source-successor-v21-target.ts";
const sorted = (values: readonly string[]) => [...values].toSorted();
export function requireInstallationBinding(
  input: InstallationBinding = INSTALLATION_BINDING,
): InstallationBinding {
  assert.deepEqual(input, INSTALLATION_BINDING, "Only actual PR540/D prefix is admitted");
  assert.equal(input.pullRequest, 540);
  assert.equal(input.pullId, 5634806035);
  assert.deepEqual(
    input.changes.map((row) => row.path).toSorted(),
    [...MECHANISM_PATHS].toSorted(),
  );
  assert.equal(input.changes.length, 4);
  for (const image of input.changes) {
    gitSHA(image.before.blob);
    gitSHA(image.after.blob);
    positive(image.before.size);
    positive(image.after.size);
    assert.notEqual(image.before.blob, image.after.blob);
  }
  return input;
}
export function assertInstallerCommitChain(
  commits: readonly unknown[],
  baseSHA: string,
  headSHA: string,
  input: InstallationBinding = INSTALLATION_BINDING,
): void {
  const binding = requireInstallationBinding(input);
  assert.equal(baseSHA, binding.baseSHA);
  assert.equal(commits.length, 2, "New installer is exactly D then caller-only F");
  const first = mapping(commits[0]),
    last = mapping(commits[1]);
  assert.equal(first.sha, binding.mechanismCommitSHA);
  assert.equal(last.sha, gitSHA(headSHA));
  assert.deepEqual(
    array(first.parents).map((value) => mapping(value).sha),
    [baseSHA],
  );
  assert.deepEqual(
    array(last.parents).map((value) => mapping(value).sha),
    [binding.mechanismCommitSHA],
  );
}
export function assertInstallerPrefix(
  base: CompleteTree,
  mechanism: CompleteTree,
  input: InstallationBinding = INSTALLATION_BINDING,
): void {
  const binding = requireInstallationBinding(input);
  assert.equal(base.revision, binding.baseSHA);
  assert.equal(mechanism.revision, binding.mechanismCommitSHA);
  assert.equal(mechanism.sha, binding.mechanismTreeSHA);
  const changed = [...new Set([...base.entries.keys(), ...mechanism.entries.keys()])].filter(
    (path) =>
      base.entries.get(path)?.type !== "tree" &&
      mechanism.entries.get(path)?.type !== "tree" &&
      !sameEntry(base.entries.get(path), mechanism.entries.get(path)),
  );
  assert.deepEqual(changed.toSorted(), [...MECHANISM_PATHS].toSorted());
  for (const image of binding.changes) {
    for (const [tree, side] of [
      [base, "before"],
      [mechanism, "after"],
    ] as const) {
      const entry = tree.entries.get(image.path),
        expected = image[side];
      assert.ok(
        entry?.mode === "100644" &&
          entry.type === "blob" &&
          entry.sha === expected.blob &&
          entry.size === expected.size,
      );
    }
  }
}
export function assertNativeWorkflowImage(
  tree: CompleteTree,
  input: InstallationBinding = INSTALLATION_BINDING,
): "before" | "after" {
  const binding = requireInstallationBinding(input),
    image = binding.changes.find(
      (row) => row.path === ".github/workflows/docs-admission-evidence.yml",
    )!;
  assert.equal(image.before.blob, "5cf5fc72b1fd9568bf371215566b4c73f046822d");
  assert.equal(image.after.blob, "c1bc083343cbd5985187e0f6df3d094cd10d4534");
  return imageSide(tree, image);
}
export function assertFiniteOwnerImage(
  tree: CompleteTree,
  input: InstallationBinding = INSTALLATION_BINDING,
): "before" | "after" {
  const binding = requireInstallationBinding(input),
    image = binding.changes.find((row) => row.path === "scripts/docs-b304-policy-transition.ts")!;
  assert.equal(image.before.blob, "26d4b1889dacec7031ea42d9977488d72429816a");
  assert.equal(image.after.blob, "82cb539d9c4c465486e16d27535cccb6efe80074");
  return imageSide(tree, image);
}
function imageSide(tree: CompleteTree, image: InstallationChange): "before" | "after" {
  const entry = tree.entries.get(image.path);
  for (const side of ["before", "after"] as const) {
    const expected = image[side];
    if (
      entry?.mode === "100644" &&
      entry.type === "blob" &&
      entry.sha === expected.blob &&
      entry.size === expected.size
    ) {
      return side;
    }
  }
  throw new Error("Executable outside exact Source21 before/after images: " + image.path);
}
export function callerWorkflowBytes(sourceSHA: string, canary = false): Buffer {
  const permissions = {
    actions: "read",
    contents: "read",
    "pull-requests": "read",
    statuses: "write",
  };
  const value = {
    name: canary
      ? "Runtime and Admission Source Canary V21"
      : "Trusted Runtime and Admission Source Successor V21",
    on: canary
      ? { push: { branches: CANARY_REFS.map((ref) => ref.slice("refs/heads/".length)) } }
      : { pull_request_target: { types: ["opened", "synchronize", "reopened", "edited"] } },
    permissions,
    jobs: {
      source: { uses: `${REPOSITORY}/${SOURCE_WORKFLOW}@${gitSHA(sourceSHA)}`, permissions },
    },
  };
  return Buffer.from(JSON.stringify(value, null, 2) + "\n");
}
export function assertCallerWorkflow(bytes: Buffer, sourceSHA: string, canary = false): void {
  assert.ok(
    bytes.equals(callerWorkflowBytes(sourceSHA, canary)),
    "Caller must be the exact inputless source-generated image",
  );
}
export interface InstallationSnapshot {
  readonly pull: unknown;
  readonly repository: unknown;
  readonly defaultBranch: unknown;
  readonly base: CompleteTree;
  readonly head: CompleteTree;
  readonly files: readonly unknown[];
  readonly callerBytes: Buffer;
}
export const sameEntry = (left: unknown, right: unknown): boolean => {
  if (left === undefined || right === undefined) {
    return left === right;
  }
  return ["path", "mode", "type", "sha"].every((key) => mapping(left)[key] === mapping(right)[key]);
};
export function assertCallerAddition(
  prefix: CompleteTree,
  head: CompleteTree,
  sourceSHA: string,
  input: InstallationBinding = INSTALLATION_BINDING,
): void {
  const binding = requireInstallationBinding(input);
  assert.equal(prefix.revision, binding.mechanismCommitSHA);
  assert.equal(prefix.entries.has(CALLER_WORKFLOW), false);
  assert.equal(head.entries.get(CALLER_WORKFLOW)?.sha, blobSHA(callerWorkflowBytes(sourceSHA)));
  for (const path of new Set([...prefix.entries.keys(), ...head.entries.keys()])) {
    const before = prefix.entries.get(path),
      after = head.entries.get(path);
    if (before?.type === "tree" || after?.type === "tree") {
      assert.equal(before?.type, after?.type, "Caller addition replaces a directory");
    } else if (path !== CALLER_WORKFLOW) {
      assert.ok(sameEntry(before, after), `Caller addition changes another leaf: ${path}`);
    }
  }
}
/** Exact reviewed fixed blobs plus a canonical caller generated from actual source S. */
export function assertInstaller(
  snapshot: InstallationSnapshot,
  sourceSHA: string,
  input: InstallationBinding = INSTALLATION_BINDING,
): string {
  const binding = requireInstallationBinding(input),
    pull = mapping(snapshot.pull),
    baseRef = mapping(pull.base),
    headRef = mapping(pull.head);
  targetPullSnapshot(pull, false);
  const actor = mapping(pull.user);
  assert.ok(actor.type === "User" && actor.login === "777genius" && actor.id === 13103045);
  assert.equal(pull.draft, false);
  assert.equal(pull.number, binding.pullRequest);
  assert.equal(pull.id, binding.pullId);
  assert.equal(headRef.ref, binding.headRef);
  assert.equal(pull.commits, 2);
  assert.equal(pull.changed_files, INSTALLER_PATHS.length);
  assert.equal(baseRef.sha, binding.baseSHA);
  const repository = mapping(snapshot.repository),
    branch = mapping(snapshot.defaultBranch);
  assert.ok(
    repository.id === REPOSITORY_ID &&
      repository.full_name === REPOSITORY &&
      repository.default_branch === "main" &&
      repository.fork === false &&
      repository.archived === false &&
      repository.disabled === false,
  );
  assert.ok(
    branch.name === "main" &&
      branch.protected === true &&
      mapping(branch.commit).sha === baseRef.sha,
    "Installer must use current protected main",
  );
  assert.equal(snapshot.base.revision, baseRef.sha);
  assert.equal(snapshot.head.revision, headRef.sha);
  assertCallerWorkflow(snapshot.callerBytes, sourceSHA);
  assert.equal(snapshot.files.length, INSTALLER_PATHS.length);
  const files = snapshot.files.map(mapping);
  assert.deepEqual(sorted(files.map((file) => String(file.filename))), sorted(INSTALLER_PATHS));
  const changed: string[] = [];
  for (const path of new Set([...snapshot.base.entries.keys(), ...snapshot.head.entries.keys()])) {
    const before = snapshot.base.entries.get(path),
      after = snapshot.head.entries.get(path);
    assert.ok(
      !before || !after || (before.type === "tree") === (after.type === "tree"),
      "Installer replaces a directory",
    );
    if (before?.type !== "tree" && after?.type !== "tree" && !sameEntry(before, after)) {
      changed.push(path);
    }
  }
  assert.deepEqual(
    sorted(changed),
    sorted(INSTALLER_PATHS),
    "Installer has an undeclared Git leaf",
  );
  const images = [
    ...binding.changes,
    {
      path: CALLER_WORKFLOW,
      before: null,
      after: { blob: blobSHA(snapshot.callerBytes), size: snapshot.callerBytes.length },
    },
  ];
  for (const image of images) {
    const file = files.find((value) => value.filename === image.path)!,
      before = snapshot.base.entries.get(image.path),
      after = snapshot.head.entries.get(image.path);
    if (image.before === null) {
      assert.equal(before, undefined);
    } else {
      assert.ok(
        before?.type === "blob" &&
          before.mode === "100644" &&
          before.sha === image.before.blob &&
          before.size === image.before.size,
        `Installer preimage drift: ${image.path}`,
      );
    }
    assert.ok(
      after?.type === "blob" &&
        after.mode === "100644" &&
        after.sha === image.after.blob &&
        after.size === image.after.size,
      `Installer image drift: ${image.path}`,
    );
    assert.ok(
      file.status === (image.before === null ? "added" : "modified") &&
        file.previous_filename === undefined &&
        file.sha === image.after.blob,
      `Installer API census drift: ${image.path}`,
    );
  }
  return gitSHA(headRef.sha);
}
/** All four fixed installer images are exact; coverage metadata is source-only, never an exemption. */
export function assertInstallerSourceImages(
  tree: CompleteTree,
  input: InstallationBinding = INSTALLATION_BINDING,
): void {
  const binding = requireInstallationBinding(input);
  for (const image of binding.changes) {
    const entry = tree.entries.get(image.path);
    assert.ok(
      entry?.mode === "100644" &&
        entry.type === "blob" &&
        entry.sha === image.after.blob &&
        entry.size === image.after.size,
      `Installer image differs from qualified source: ${image.path}`,
    );
  }
}
