import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCompleteTree, type CompleteTree } from "./runtime-admission-source-successor-v4.ts";
import {
  assertLocalSource,
  assertBootstrapEnvironment,
  assertBootstrapConfiguration,
  BOOTSTRAP_INPUTS,
  PREVIOUS_SOURCE_SHA,
  TARGET as PREVIOUS_TARGET,
} from "./runtime-admission-source-successor-v14.ts";
import {
  INSTALLATION_BINDING,
  type InstallationBinding,
} from "./runtime-admission-source-successor-v25-target.ts";
import { requireInstallationBinding } from "./runtime-admission-source-successor-v25-installation.ts";
import {
  assertPreservedSourceInputs,
  assertPackageManagerVersion,
  gitSHA,
  blobSHA,
  FROZEN_V18_SHA,
  FROZEN_V19_SHA,
  FROZEN_V20_SHA,
  FROZEN_V21_SHA,
  FROZEN_V22_SHA,
  FROZEN_V23_SHA,
  FROZEN_V24_SHA,
  PREPARATION_PREDECESSOR_SHA,
} from "./runtime-admission-source-successor-v25.ts";
/** Exact parent closure keeps the reviewed product prefix reachable under immutable S. */
export function assertSourceAncestry(
  values: readonly string[],
  sourceSHA: string,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): void {
  const binding = requireInstallationBinding(input);
  assert.deepEqual(
    values,
    [gitSHA(sourceSHA), FROZEN_V24_SHA, binding.mechanismCommitSHA],
    "Source26 must preserve exact ordered Source24 and reviewed product D parents",
  );
}
/** Source bootstrap retains all reviewed base inputs, including the isolated lock preimage. */
export function assertBootstrapInputs(
  tree: CompleteTree,
  baseInputs: ReadonlyMap<string, Buffer>,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): void {
  const binding = requireInstallationBinding(input);
  assert.deepEqual([...baseInputs.keys()].toSorted(), [...BOOTSTRAP_INPUTS].toSorted());
  for (const path of BOOTSTRAP_INPUTS) {
    const before = baseInputs.get(path)!;
    const change = binding.changes.find((image) => image.path === path);
    const entry = tree.entries.get(path);
    assert.ok(
      entry?.mode === "100644" && entry.type === "blob",
      "Bootstrap input must be a regular blob: " + path,
    );
    const expected = { blob: blobSHA(before), size: before.length };
    if (change !== undefined) {
      assert.ok(
        path === "tools/renovate-validation/pnpm-lock.yaml",
        "Only the exact isolated product lock may differ in D; source keeps its preimage",
      );
      assert.deepEqual(
        change.before,
        { blob: blobSHA(before), size: before.length },
        "Bootstrap preimage differs from current installer base: " + path,
      );
    }
    assert.equal(entry.sha, expected.blob, "Bootstrap image differs from reviewed source: " + path);
    assert.equal(entry.size, expected.size, "Bootstrap image size changed: " + path);
  }
  assert.ok(
    [...tree.entries.keys()].every(
      (path) => ![".pnpmfile.cjs", ".pnpmfile.mjs"].includes(basename(path)),
    ),
    "Tracked pnpm hook files are forbidden before bootstrap",
  );
}

/** Builtin-only exact source, ancestry, ambient-hook and installer-input proof. */
export async function preflightBootstrap(
  sourceSHA: string,
  root = new URL("../", import.meta.url),
  environment: NodeJS.ProcessEnv = process.env,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): Promise<CompleteTree> {
  const binding = requireInstallationBinding(input);
  await assertBootstrapEnvironment(root, environment);
  const directory = fileURLToPath(root);
  const git = (...args: string[]): Buffer =>
    execFileSync("git", args, {
      cwd: directory,
      env: environment,
      timeout: 20_000,
      maxBuffer: 16 * 1024 * 1024,
    });
  assert.equal(
    git("rev-parse", "HEAD").toString().trim(),
    gitSHA(sourceSHA),
    "Bootstrap checkout is not the protected source",
  );
  let reviewedMerge = gitSHA(sourceSHA);
  let ancestryQualified = false;
  for (let depth = 0; depth < 16; depth += 1) {
    const parents = git("rev-list", "--parents", "-n", "1", reviewedMerge)
      .toString()
      .trim()
      .split(/\s+/u);
    assert.equal(parents[0], reviewedMerge);
    if (parents.length === 3) {
      assertSourceAncestry(parents, reviewedMerge, binding);
      ancestryQualified = true;
      break;
    }
    assert.equal(
      parents.length,
      2,
      "Source26 refinements must remain a linear chain over the exact two-parent source root",
    );
    reviewedMerge = gitSHA(parents[1]!);
  }
  assert.ok(ancestryQualified, "Source26 must retain its exact V24/product merge root");
  git("merge-base", "--is-ancestor", reviewedMerge, sourceSHA);
  const rawEntries = git("ls-tree", "-r", "-t", "-l", "-z", sourceSHA)
    .toString()
    .split("\0")
    .filter(Boolean)
    .map((line) => {
      const separator = line.indexOf("\t");
      assert.ok(separator > 0);
      const [mode, type, hash, size] = line.slice(0, separator).trim().split(/\s+/u);
      assert.ok(mode && type && hash && size);
      return {
        path: line.slice(separator + 1),
        mode,
        type,
        sha: hash,
        ...(size === "-" ? {} : { size: Number(size) }),
      };
    });
  const treeSHA = git("rev-parse", sourceSHA + "^{tree}")
    .toString()
    .trim();
  const tree = {
    ...parseCompleteTree({ sha: treeSHA, truncated: false, tree: rawEntries }, treeSHA),
    revision: sourceSHA,
  };
  assertPreservedSourceInputs(tree);
  for (const ancestor of [
    PREVIOUS_SOURCE_SHA,
    PREVIOUS_TARGET.headSHA,
    PREPARATION_PREDECESSOR_SHA,
    FROZEN_V18_SHA,
    FROZEN_V19_SHA,
    FROZEN_V20_SHA,
    FROZEN_V21_SHA,
    FROZEN_V22_SHA,
    FROZEN_V23_SHA,
    FROZEN_V24_SHA,
  ]) {
    git("merge-base", "--is-ancestor", ancestor, sourceSHA);
  }
  await assertLocalSource(tree, root);
  assertBootstrapInputs(
    tree,
    new Map(BOOTSTRAP_INPUTS.map((path) => [path, git("show", binding.baseSHA + ":" + path)])),
    binding,
  );
  return tree;
}

/** Real patched metadata reads only, after unchanged ambient and physical guards. */
export async function qualifyBootstrap(
  sourceSHA: string,
  root = new URL("../", import.meta.url),
  environment: NodeJS.ProcessEnv = process.env,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): Promise<void> {
  const tree = await preflightBootstrap(sourceSHA, root, environment, input);
  const directory = fileURLToPath(root);
  const read = (args: string[], cwd: string): string =>
    execFileSync("pnpm", args, {
      cwd,
      env: environment,
      encoding: "utf8",
      timeout: 20_000,
      maxBuffer: 64 * 1024,
    }).trim();
  assertPackageManagerVersion(read(["--version"], directory));
  for (const child of [".", "tools/renovate-validation"]) {
    const settings: Record<string, unknown> = {};
    for (const key of [
      "pnpmfile",
      "global-pnpmfile",
      "configDependencies",
      "engineStrict",
      "strictPeerDependencies",
      "verifyDepsBeforeRun",
    ]) {
      const value = read(
        [
          "--config.ignore-pnpmfile=true",
          "--config.ignore-scripts=true",
          "--config.frozen-lockfile=true",
          "--config.offline=true",
          "config",
          "get",
          key,
          "--json",
        ],
        join(directory, child),
      );
      settings[key] =
        value === "" || value === "undefined" ? undefined : (JSON.parse(value) as unknown);
    }
    assertBootstrapConfiguration(settings);
  }
  await assertLocalSource(tree, root);
  await assertBootstrapEnvironment(root, environment);
}
