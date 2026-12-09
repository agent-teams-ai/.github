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
  ORDINARY_AUTHORITY_PATHS,
  CANARY_WORKFLOW,
  SOURCE_REF,
} from "./runtime-admission-source-successor-v25.ts";
import {
  INSTALLATION_BINDING,
  INSTALLATION_BASE,
  INSTALLATION_CHANGES,
  INSTALLER_PREFIX,
  LOCK_PATH,
  TARGET,
  type InstallationBinding,
  SOURCE_COVERAGE_IMAGES,
  PREINSTALL_CONTROLS,
  MIGRATION_TARGET,
  callerWorkflowBytes as reviewedCallerWorkflowBytes,
} from "./runtime-admission-source-successor-v25-target.ts";
import {
  assertNativeWorkflowImage as assertFrozenNativeWorkflow,
  assertFiniteOwnerImage as assertFrozenFiniteOwner,
} from "./runtime-admission-source-successor-v23-installation.ts";
import type { Execution } from "./runtime-admission-source-successor-v25-execution.ts";
const sorted = (values: readonly string[]) => [...values].toSorted();
export function requireInstallationBinding(
  input: InstallationBinding | null = INSTALLATION_BINDING,
): InstallationBinding {
  assert.ok(input !== null, "Source26 installation binding is required");
  assert.deepEqual(
    input,
    INSTALLATION_BINDING,
    "Only the actual complete reviewed Source26 installer prefix is admitted",
  );
  positive(input.pullRequest);
  positive(input.pullId);
  assert.equal(input.baseSHA, INSTALLATION_BASE.commit);
  assert.equal(input.baseTreeSHA, INSTALLATION_BASE.tree);
  assert.deepEqual(input.changes, INSTALLATION_CHANGES);
  assert.deepEqual(
    input.changes.map((row) => row.path).toSorted(),
    [...MECHANISM_PATHS].toSorted(),
  );
  assert.equal(input.changes.length, 1);
  assert.ok(input.prefix.length > 0);
  assert.equal(input.prefix.length, TARGET.prefix.length);
  assert.equal(input.prefix.at(-1)!.sha, input.mechanismCommitSHA);
  assert.equal(new Set(input.prefix.map((row) => row.sha)).size, input.prefix.length);
  assert.equal(new Set(input.changes.map((row) => row.path)).size, input.changes.length);
  for (const image of input.changes) {
    if (image.before !== null) {
      gitSHA(image.before.blob);
      positive(image.before.size);
    }
    gitSHA(image.after.blob);
    positive(image.after.size);
    assert.notEqual(image.before?.blob, image.after.blob);
  }
  return input;
}
export function assertInstallerCommitChain(
  commits: readonly unknown[],
  baseSHA: string,
  headSHA: string,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): string {
  const binding = requireInstallationBinding(input);
  const currentBase = gitSHA(baseSHA);
  const advanced = currentBase !== binding.baseSHA;
  assert.equal(
    commits.length,
    INSTALLER_PREFIX.length + (advanced ? 2 : 1),
    "Retain the published prefix and one caller repin; advanced main requires one merge update",
  );
  for (let index = 0; index < INSTALLER_PREFIX.length; index += 1) {
    const actual = mapping(commits[index]),
      expected = INSTALLER_PREFIX[index]!;
    assert.equal(actual.sha, expected.sha, "Reviewed installer history changed");
    assert.deepEqual(
      array(actual.parents).map((value) => mapping(value).sha),
      expected.parents,
    );
  }
  const final = mapping(commits[INSTALLER_PREFIX.length]);
  const finalSHA = gitSHA(final.sha);
  assert.ok(!INSTALLER_PREFIX.some((row) => row.sha === finalSHA));
  assert.deepEqual(
    array(final.parents).map((value) => mapping(value).sha),
    [INSTALLER_PREFIX.at(-1)!.sha],
  );
  const last = mapping(commits.at(-1));
  assert.equal(last.sha, gitSHA(headSHA));
  if (advanced) {
    assert.notEqual(last.sha, finalSHA);
    assert.deepEqual(
      array(last.parents).map((value) => mapping(value).sha),
      [finalSHA, currentBase],
      "Installer merge update must join the reviewed F and exact current main",
    );
  }
  return finalSHA;
}
export function assertInstallerPrefix(
  base: CompleteTree,
  mechanism: CompleteTree,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): void {
  const binding = requireInstallationBinding(input);
  assert.equal(base.revision, binding.baseSHA);
  assert.equal(base.sha, binding.baseTreeSHA);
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
      if (expected === null) {
        assert.equal(entry, undefined);
      } else {
        assert.ok(
          entry?.mode === "100644" &&
            entry.type === "blob" &&
            entry.sha === expected.blob &&
            entry.size === expected.size,
        );
      }
    }
  }
}
/** Native publisher and finite transition owner stay exactly at the installed Source22 images. */
export function assertNativeWorkflowImage(tree: CompleteTree): "after" {
  assert.equal(assertFrozenNativeWorkflow(tree), "after");
  return "after";
}
export function assertFiniteOwnerImage(tree: CompleteTree): "after" {
  assert.equal(assertFrozenFiniteOwner(tree), "after");
  return "after";
}
export function callerWorkflowBytes(sourceSHA: string, canary = false): Buffer {
  if (!canary) {
    return reviewedCallerWorkflowBytes(sourceSHA);
  }
  const permissions = {
    actions: "read",
    contents: "read",
    "pull-requests": "read",
    statuses: "write",
  };
  const value = {
    name: "Runtime and Admission Source Canary V26",
    on: { push: { branches: CANARY_REFS.map((ref) => ref.slice("refs/heads/".length)) } },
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
export interface MainAdvanceProof {
  readonly baseSHA: string;
  readonly headSHA: string;
  readonly comparison: unknown;
  readonly head: CompleteTree;
}
export interface InstallationSnapshot {
  readonly pull: unknown;
  readonly repository: unknown;
  readonly defaultBranch: unknown;
  readonly base: CompleteTree;
  readonly head: CompleteTree;
  readonly files: readonly unknown[];
  readonly callerBytes: Buffer;
  readonly baseAdvance?: MainAdvanceProof;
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
  input: InstallationBinding | null = INSTALLATION_BINDING,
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
  input: InstallationBinding | null = INSTALLATION_BINDING,
): string {
  const binding = requireInstallationBinding(input),
    pull = mapping(snapshot.pull),
    baseRef = mapping(pull.base),
    headRef = mapping(pull.head),
    repository = mapping(snapshot.repository),
    branch = mapping(snapshot.defaultBranch),
    advance = snapshot.baseAdvance,
    comparison = mapping(advance?.comparison);
  targetPullSnapshot(pull, false);
  const actor = mapping(pull.user);
  assert.ok(actor.type === "User" && actor.login === "777genius" && actor.id === 13103045);
  assert.equal(pull.draft, false);
  assert.equal(pull.number, binding.pullRequest);
  assert.equal(pull.id, binding.pullId);
  assert.equal(headRef.ref, binding.headRef);
  assert.equal(pull.commits, INSTALLER_PREFIX.length + (baseRef.sha === binding.baseSHA ? 1 : 2));
  assert.equal(snapshot.base.revision, binding.baseSHA);
  assert.equal(snapshot.base.sha, binding.baseTreeSHA);
  assert.equal(snapshot.head.revision, headRef.sha);
  assertCallerWorkflow(snapshot.callerBytes, sourceSHA);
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
  assert.ok(advance, "Installer requires an explicit protected-main advance proof");
  assert.equal(advance.baseSHA, binding.baseSHA);
  assert.equal(advance.headSHA, baseRef.sha);
  assert.equal(advance.head.revision, baseRef.sha);
  assert.equal(comparison.base_commit && mapping(comparison.base_commit).sha, binding.baseSHA);
  assert.equal(
    comparison.merge_base_commit && mapping(comparison.merge_base_commit).sha,
    binding.baseSHA,
  );
  assert.equal(comparison.behind_by, 0);
  const mainHasCaller = advance.head.entries.has(CALLER_WORKFLOW);
  const migrationPaths = MIGRATION_TARGET.files.map((file) => file.path);
  const mainChanged: string[] = [];
  for (const path of new Set([...snapshot.base.entries.keys(), ...advance.head.entries.keys()])) {
    const before = snapshot.base.entries.get(path),
      after = advance.head.entries.get(path);
    if (before?.type !== "tree" && after?.type !== "tree" && !sameEntry(before, after)) {
      mainChanged.push(path);
    }
  }
  const changedMain = sorted(mainChanged);
  const hasMigration = migrationPaths.every((path) => changedMain.includes(path));
  const hasAnyMigration = migrationPaths.some((path) => changedMain.includes(path));
  assert.equal(
    hasAnyMigration,
    hasMigration,
    "The protected migration must be complete; partial navigation migration is refused",
  );
  if (hasMigration) {
    assert.equal(MIGRATION_TARGET.baseSHA, binding.baseSHA);
    assert.equal(MIGRATION_TARGET.baseTreeSHA, binding.baseTreeSHA);
    for (const file of MIGRATION_TARGET.files) {
      const before = snapshot.base.entries.get(file.path),
        after = advance.head.entries.get(file.path);
      assert.equal(before?.sha ?? null, file.before, "Migration preimage changed: " + file.path);
      if (file.after === null) {
        assert.equal(
          after,
          undefined,
          "Migration must remove the exact retired file: " + file.path,
        );
      } else {
        assert.ok(
          after?.type === "blob" && after.mode === "100644" && after.sha === file.after,
          "Migration image changed: " + file.path,
        );
      }
    }
  }
  const expectedAdvancePaths = sorted([
    ...(hasMigration ? migrationPaths : []),
    ...(mainHasCaller ? [CALLER_WORKFLOW] : []),
  ]);
  if (baseRef.sha === binding.baseSHA) {
    assert.equal(hasMigration, false);
    assert.equal(mainHasCaller, false);
    assert.equal(comparison.status, "identical");
    assert.equal(comparison.ahead_by, 0);
    assert.deepEqual(array(comparison.files), []);
  } else {
    assert.ok(
      expectedAdvancePaths.length > 0,
      "Protected main advanced without a reviewed migration or caller",
    );
    assert.equal(comparison.status, "ahead");
    assert.equal(comparison.ahead_by, (hasMigration ? 1 : 0) + (mainHasCaller ? 1 : 0));
    assert.deepEqual(
      sorted(array(comparison.files).map((value) => String(mapping(value).filename))),
      expectedAdvancePaths,
      "Main comparison differs from the exact migration and caller paths",
    );
  }
  assert.deepEqual(
    changedMain,
    expectedAdvancePaths,
    "Current main may advance only by the exact V24-to-V26 migration and canonical caller",
  );
  const comparisonFiles = comparison.files === undefined ? [] : array(comparison.files);
  assert.deepEqual(
    sorted(comparisonFiles.map((value) => String(mapping(value).filename))),
    expectedAdvancePaths,
  );
  const comparisonCommits = comparison.commits === undefined ? [] : array(comparison.commits);
  if (baseRef.sha === binding.baseSHA) {
    assert.deepEqual(comparisonCommits, []);
  } else {
    assert.equal(comparisonCommits.length, comparison.ahead_by);
    assert.equal(mapping(comparisonCommits.at(-1)).sha, baseRef.sha);
  }
  const mainCaller = advance.head.entries.get(CALLER_WORKFLOW);
  if (mainHasCaller) {
    assert.deepEqual(mainCaller, {
      path: CALLER_WORKFLOW,
      mode: "100644",
      type: "blob",
      sha: blobSHA(snapshot.callerBytes),
      size: snapshot.callerBytes.length,
    });
  } else {
    assert.equal(mainCaller, undefined);
  }
  assert.equal(snapshot.base.entries.has(CALLER_WORKFLOW), false);
  assert.deepEqual(snapshot.head.entries.get(CALLER_WORKFLOW), {
    path: CALLER_WORKFLOW,
    mode: "100644",
    type: "blob",
    sha: blobSHA(snapshot.callerBytes),
    size: snapshot.callerBytes.length,
  });
  assert.deepEqual(snapshot.head.entries.get(LOCK_PATH), {
    path: LOCK_PATH,
    mode: "100644",
    type: "blob",
    ...TARGET.after,
  });
  const expectedPRFiles = mainHasCaller ? [LOCK_PATH] : [LOCK_PATH, CALLER_WORKFLOW];
  const changed: string[] = [];
  for (const path of new Set([...advance.head.entries.keys(), ...snapshot.head.entries.keys()])) {
    const before = advance.head.entries.get(path),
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
    sorted(expectedPRFiles),
    "Live installer must preserve current main and contain only the reviewed installer delta",
  );
  const files = snapshot.files.map(mapping);
  assert.equal(pull.changed_files, files.length);
  assert.deepEqual(
    sorted(files.map((file) => String(file.filename))),
    sorted(expectedPRFiles),
    "Pull request file census must reflect the exact current-main caller state",
  );
  const lockFile = files.find((file) => file.filename === LOCK_PATH);
  assert.ok(
    lockFile &&
      lockFile.status === "modified" &&
      lockFile.previous_filename === undefined &&
      lockFile.sha === TARGET.after.sha,
    "Exact reviewed lockfile API image changed",
  );
  const callerFile = files.find((file) => file.filename === CALLER_WORKFLOW);
  if (mainHasCaller) {
    assert.equal(callerFile, undefined);
  } else {
    assert.ok(
      callerFile &&
        callerFile.status === "added" &&
        callerFile.previous_filename === undefined &&
        callerFile.sha === blobSHA(snapshot.callerBytes),
      "Canonical caller must be the only additional installer image before its main installation",
    );
  }
  return gitSHA(headRef.sha);
}
/** Product and source-only coverage images are separately fixed; neither expands the installer delta. */
export function assertInstallerSourceImages(
  tree: CompleteTree,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): void {
  const binding = requireInstallationBinding(input);
  assert.deepEqual(
    SOURCE_COVERAGE_IMAGES.map((row) => row.path).toSorted(),
    [
      "docs/engineering-quality-profile.json",
      "scripts/check-quality-scope.mjs",
      "scripts/check-quality-scope.test.mjs",
      "scripts/read-docs-portable-authority-r322.test.mjs",
      "toolchain.config.json",
      "tsconfig.tooling.json",
    ].toSorted(),
  );
  // Source execution keeps the frozen verified lock; F separately qualifies the new product lock.
  const images = [
    ...binding.changes.map((image) => {
      assert.ok(image.before);
      return { path: image.path, ...image.before };
    }),
    ...SOURCE_COVERAGE_IMAGES,
  ];
  assert.equal(new Set(images.map((image) => image.path)).size, images.length);
  for (const image of images) {
    const entry = tree.entries.get(image.path);
    assert.ok(
      entry?.mode === "100644" &&
        entry.type === "blob" &&
        entry.sha === image.blob &&
        entry.size === image.size,
      `Installer or source-only coverage image differs from qualified source: ${image.path}`,
    );
  }
}

/** Render a finite control mutation; this is not ordinary authoring permission. */
export function preinstallControlBytes(reference: string, before: Buffer): Buffer {
  const control = PREINSTALL_CONTROLS.find((row) => row.ref === reference);
  assert.ok(control, "Unknown preinstall control");
  assert.equal(blobSHA(before), control.before.blob);
  assert.equal(before.length, control.before.size);
  const after = Buffer.concat([before, Buffer.from(control.suffix)]);
  assert.equal(blobSHA(after), control.after.blob);
  assert.equal(after.length, control.after.size);
  return after;
}
/** Called only after authenticated source/run, real owner PR, complete trees and canonical caller proof. */
export function assertPreinstallControl(
  execution: Execution,
  snapshot: InstallationSnapshot,
): void {
  const binding = requireInstallationBinding();
  assert.equal(execution.mode, "canary");
  assert.equal(execution.event, "push");
  assert.equal(execution.repository, REPOSITORY);
  assert.equal(execution.sourceRef, SOURCE_REF);
  assert.equal(execution.workflowPath, SOURCE_WORKFLOW);
  assert.equal(execution.targetBaseSHA, binding.baseSHA);
  assert.equal(snapshot.base.revision, binding.baseSHA);
  assert.equal(snapshot.base.sha, binding.baseTreeSHA);
  assert.equal(snapshot.head.revision, execution.targetHeadSHA);
  assert.equal(execution.callerWorkflowSHA, execution.targetHeadSHA);
  const control = PREINSTALL_CONTROLS.find(
    (row) => execution.callerWorkflowRef === `${REPOSITORY}/${CANARY_WORKFLOW}@${row.ref}`,
  );
  assert.ok(control, "Preinstall exception requires an exact generated canary");
  assert.deepEqual(
    PREINSTALL_CONTROLS.map((row) => row.ref),
    [...CANARY_REFS],
  );
  assertCallerWorkflow(snapshot.callerBytes, execution.sourceSHA, true);
  const images = [
    control,
    {
      path: CANARY_WORKFLOW,
      before: null,
      after: { blob: blobSHA(snapshot.callerBytes), size: snapshot.callerBytes.length },
    },
  ];
  for (const path of ORDINARY_AUTHORITY_PATHS) {
    const before = snapshot.base.entries.get(path),
      after = snapshot.head.entries.get(path);
    assert.ok(
      before?.mode === "100644" &&
        before.type === "blob" &&
        after?.mode === "100644" &&
        after.type === "blob" &&
        sameEntry(before, after),
      "Preinstall control must preserve installed Source22 authority: " + path,
    );
  }
  for (const image of images) {
    const before = snapshot.base.entries.get(image.path),
      after = snapshot.head.entries.get(image.path);
    if (image.before === null) {
      assert.equal(before, undefined);
    } else {
      assert.ok(
        before?.mode === "100644" &&
          before.type === "blob" &&
          before.sha === image.before.blob &&
          before.size === image.before.size,
      );
    }
    assert.ok(
      after?.mode === "100644" &&
        after.type === "blob" &&
        after.sha === image.after.blob &&
        after.size === image.after.size,
    );
  }
  const changed: string[] = [];
  for (const path of new Set([...snapshot.base.entries.keys(), ...snapshot.head.entries.keys()])) {
    const before = snapshot.base.entries.get(path),
      after = snapshot.head.entries.get(path);
    assert.ok(
      !before || !after || (before.type === "tree") === (after.type === "tree"),
      "Control replaces a directory",
    );
    if (before?.type !== "tree" && after?.type !== "tree" && !sameEntry(before, after)) {
      changed.push(path);
    }
  }
  assert.deepEqual(
    changed.toSorted(),
    images.map((row) => row.path).toSorted((left, right) => left.localeCompare(right)),
    "Preinstall control contains another Git leaf",
  );
  const files = snapshot.files.map(mapping);
  assert.equal(files.length, images.length);
  assert.deepEqual(
    sorted(files.map((row) => String(row.filename))),
    images.map((row) => row.path).toSorted((left, right) => left.localeCompare(right)),
  );
  for (const image of images) {
    const file = files.find((row) => row.filename === image.path)!;
    assert.equal(file.sha, image.after.blob);
    assert.equal(file.status, image.before === null ? "added" : "modified");
    assert.equal(file.previous_filename, undefined);
  }
}
