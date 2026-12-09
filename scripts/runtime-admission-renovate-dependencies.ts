import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { parseDocument } from "yaml";
import { parseCompleteTree, type CompleteTree } from "./runtime-admission-source-successor-v4.ts";

const directory = "tools/renovate-validation/";
export const RENOVATE_DEPENDENCY_PATHS = Object.freeze([
  directory + "package.json",
  directory + "pnpm-lock.yaml",
  directory + "pnpm-workspace.yaml",
] as const);
const [manifestPath, lockPath, workspacePath] = RENOVATE_DEPENDENCY_PATHS;
const packageName = "(?:@[a-z0-9][a-z0-9._-]*/)?[a-z0-9][a-z0-9._-]*";
const version =
  "(?:0|[1-9][0-9]*)\\.(?:0|[1-9][0-9]*)\\.(?:0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?";
const namePattern = new RegExp("^" + packageName + "$", "u");
const versionPattern = new RegExp("^" + version + "$", "u");
const packagePrefix = new RegExp("^(" + packageName + "@" + version + ")(?=[()]|$)", "u");
const selectorPattern = new RegExp("^" + packageName + "(?:@" + version + ")?$", "u");
type Mapping = Record<string, unknown>;
const mapping = (value: unknown): Mapping => {
  assert.ok(
    value !== null && typeof value === "object" && !Array.isArray(value),
    "Expected a mapping",
  );
  return Object.fromEntries(Object.entries(value));
};
const without = (value: Mapping, keys: readonly string[]): Mapping =>
  Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));
const sha = (value: unknown): string => {
  assert.ok(
    typeof value === "string" && /^(?!0{40}$)[a-f0-9]{40}$/u.test(value),
    "Invalid Git SHA",
  );
  return value;
};

/** Select this explicit policy even for a mixed/renamed diff, which it then rejects. */
export function isRenovateDependencyChange(raw: unknown): boolean {
  const files = mapping(raw).files;
  assert.ok(Array.isArray(files), "Missing changed-file evidence");
  return files.some((file: unknown) => {
    const row = mapping(file);
    return RENOVATE_DEPENDENCY_PATHS.some(
      (path) => path === row.filename || path === row.previous_filename,
    );
  });
}

function boundDocument(
  raw: unknown,
  side: "base" | "head",
  path: string,
  tree: CompleteTree,
): string {
  const images = mapping(mapping(mapping(raw).renovateData)[side]);
  assert.deepEqual(Object.keys(images).toSorted(), [...RENOVATE_DEPENDENCY_PATHS].toSorted());
  const image = mapping(images[path]);
  assert.ok(
    image.encoding === "base64" &&
      typeof image.content === "string" &&
      image.content.length <= 3 * 1024 * 1024,
    "Invalid dependency bytes",
  );
  const bytes = Buffer.from(image.content, "base64");
  assert.ok(
    bytes.length <= 2 * 1024 * 1024 && bytes.toString("base64") === image.content,
    "Invalid dependency encoding",
  );
  const entry = tree.entries.get(path);
  const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
  assert.ok(
    entry?.type === "blob" &&
      entry.mode === "100644" &&
      entry.sha === blob &&
      entry.size === bytes.length,
    "Dependency bytes differ from Git tree: " + path,
  );
  assert.equal(sha(image.sha), blob, "Dependency blob binding differs");
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  assert.ok(Buffer.from(text, "utf8").equals(bytes), "Dependency input is not canonical UTF-8");
  return text;
}

function yaml(text: string): Mapping {
  const document = parseDocument(text, { uniqueKeys: true });
  assert.equal(document.errors.length, 0, "Malformed dependency YAML");
  assert.equal(document.warnings.length, 0, "Unsupported dependency YAML");
  return mapping(document.toJS({ maxAliasCount: 0 }));
}

/** Registry identities with bounded, recursively bound pnpm peer suffixes only. */
function registryKey(text: unknown, packages: Mapping): string {
  assert.ok(typeof text === "string" && text.length <= 4096, "Invalid registry identity");
  const read = (offset: number, depth: number): { base: string; end: number } => {
    assert.ok(depth <= 16, "Excessive peer nesting");
    const match = packagePrefix.exec(text.slice(offset));
    assert.ok(match, "Only exact registry package identities are admitted");
    const base = match[1]!;
    assert.ok(Object.hasOwn(packages, base), "Missing registry package: " + base);
    let end = offset + match[0].length;
    while (text[end] === "(") {
      end = read(end + 1, depth + 1).end;
      assert.equal(text[end], ")", "Invalid peer suffix");
      end += 1;
    }
    return { base, end };
  };
  const result = read(0, 0);
  assert.equal(result.end, text.length, "Non-registry resolution suffix");
  return result.base;
}

function overrides(before: Mapping, after: Mapping, baseLock: Mapping): void {
  const snapshots = mapping(baseLock.snapshots);
  for (const [selector, value] of Object.entries(after)) {
    const parts = selector.split(">");
    assert.ok(
      parts.length <= 2 && parts.every((part) => selectorPattern.test(part)),
      "Unsupported dependency override selector",
    );
    if (value !== "-") {
      assert.ok(
        typeof value === "string" && versionPattern.test(value),
        "Override must select an exact registry version",
      );
      continue;
    }
    if (before[selector] === "-") {
      continue;
    }
    assert.equal(parts.length, 2, "Removal requires a parent dependency selector");
    const parent = parts[0]!,
      child = parts[1]!;
    assert.ok(
      packagePrefix.test(parent) && namePattern.test(child),
      "Removal requires exact parent version and child name",
    );
    const parents = Object.entries(snapshots).filter(
      ([key]) => key === parent || key.startsWith(parent + "("),
    );
    assert.ok(
      parents.length > 0 &&
        parents.every(([, row]) => {
          const entry = mapping(row);
          return (
            Object.hasOwn(mapping(entry.optionalDependencies ?? {}), child) &&
            !Object.hasOwn(mapping(entry.dependencies ?? {}), child)
          );
        }),
      "Only an existing optional dependency may be removed",
    );
  }
}

function dependencyGraph(
  before: Mapping,
  after: Mapping,
  manifest: Mapping,
  workspace: Mapping,
): void {
  assert.deepEqual(
    without(after, ["overrides", "importers", "packages", "snapshots"]),
    without(before, ["overrides", "importers", "packages", "snapshots"]),
    "Lockfile settings changed",
  );
  assert.deepEqual(
    mapping(after.overrides ?? {}),
    mapping(workspace.overrides ?? {}),
    "Workspace/lock overrides differ",
  );
  const oldImporters = mapping(before.importers),
    newImporters = mapping(after.importers);
  assert.deepEqual(Object.keys(oldImporters), ["."], "Only the isolated importer is admitted");
  assert.deepEqual(Object.keys(newImporters), ["."], "Only the isolated importer is admitted");
  const oldRoot = mapping(oldImporters["."]),
    newRoot = mapping(newImporters["."]);
  assert.deepEqual(
    without(newRoot, ["devDependencies"]),
    without(oldRoot, ["devDependencies"]),
    "Importer policy changed",
  );
  const oldDependencies = mapping(oldRoot.devDependencies),
    newDependencies = mapping(newRoot.devDependencies);
  assert.deepEqual(
    without(newDependencies, ["renovate"]),
    without(oldDependencies, ["renovate"]),
    "Managed runtime or another root dependency changed",
  );
  assert.deepEqual(Object.keys(newDependencies).toSorted(), ["node", "renovate"]);
  const node = mapping(newDependencies.node);
  assert.ok(
    typeof node.version === "string" && node.version.startsWith("runtime:"),
    "Missing managed runtime",
  );
  const runtimeKey = "node@" + node.version;
  const oldPackages = mapping(before.packages),
    packages = mapping(after.packages);
  const oldSnapshots = mapping(before.snapshots),
    snapshots = mapping(after.snapshots);
  assert.ok(
    Object.hasOwn(oldPackages, runtimeKey) && Object.hasOwn(oldSnapshots, runtimeKey),
    "Missing trusted runtime image",
  );
  assert.deepEqual(
    packages[runtimeKey],
    oldPackages[runtimeKey],
    "Managed runtime package changed",
  );
  assert.deepEqual(
    snapshots[runtimeKey],
    oldSnapshots[runtimeKey],
    "Managed runtime snapshot changed",
  );
  assert.ok(
    Object.keys(packages).length <= 10000 && Object.keys(snapshots).length <= 20000,
    "Excessive dependency graph",
  );
  for (const [key, raw] of Object.entries(packages)) {
    if (key === runtimeKey) {
      continue;
    }
    assert.equal(registryKey(key, packages), key, "Package record has peer suffix");
    const resolution = mapping(mapping(raw).resolution);
    assert.deepEqual(
      Object.keys(resolution),
      ["integrity"],
      "Only registry integrity resolution is admitted",
    );
    assert.ok(
      typeof resolution.integrity === "string" &&
        /^sha512-[A-Za-z0-9+/]{86}==$/u.test(resolution.integrity),
      "Missing SHA-512 package integrity",
    );
    if (Object.hasOwn(oldPackages, key)) {
      assert.deepEqual(
        resolution,
        mapping(oldPackages[key]).resolution,
        "Existing package integrity changed",
      );
    }
  }
  for (const [key, raw] of Object.entries(snapshots)) {
    if (key === runtimeKey) {
      continue;
    }
    registryKey(key, packages);
    const entry = mapping(raw);
    assert.ok(
      Object.keys(entry).every((name) =>
        ["dependencies", "optionalDependencies", "optional", "transitivePeerDependencies"].includes(
          name,
        ),
      ),
      "Unsupported snapshot policy",
    );
    for (const field of ["dependencies", "optionalDependencies"]) {
      for (const [name, reference] of Object.entries(mapping(entry[field] ?? {}))) {
        assert.ok(
          namePattern.test(name) && typeof reference === "string",
          "Invalid dependency reference",
        );
        // pnpm normalizes npm aliases to an exact registry package@version reference.
        const target = packagePrefix.test(reference) ? reference : `${name}@${reference}`;
        registryKey(target, packages);
        assert.ok(Object.hasOwn(snapshots, target), "Missing dependency snapshot");
      }
    }
  }
  const renovate = mapping(newDependencies.renovate),
    selected = mapping(manifest.devDependencies).renovate;
  assert.deepEqual(Object.keys(renovate).toSorted(), ["specifier", "version"]);
  assert.equal(renovate.specifier, selected, "Manifest/importer version differs");
  assert.equal(
    registryKey("renovate@" + String(renovate.version), packages),
    "renovate@" + String(selected),
  );
  assert.ok(
    Object.hasOwn(snapshots, "renovate@" + String(renovate.version)),
    "Missing Renovate snapshot",
  );
}

/** A bounded product dependency policy. Native current-head qualification remains the provider's responsibility. */
export function assertRenovateDependencyChange(raw: unknown): "renovate-dependencies" {
  const evidence = mapping(raw),
    live = mapping(evidence.live);
  assert.equal(evidence.repository, "agent-teams-ai/.github");
  assert.ok(
    Number.isSafeInteger(evidence.pullRequest) && Number(evidence.pullRequest) > 0,
    "Invalid dependency PR identity",
  );
  assert.equal(evidence.paginationComplete, true);
  assert.equal(evidence.sourceSHA, sha(evidence.headSHA));
  sha(evidence.baseSHA);
  assert.equal(evidence.baseRef, "main");
  assert.equal(evidence.defaultBranch, "main");
  assert.equal(evidence.headRepository, evidence.repository);
  assert.equal(live.state, "open");
  for (const key of [
    "pullRequest",
    "repository",
    "baseSHA",
    "headSHA",
    "sourceSHA",
    "baseRef",
    "defaultBranch",
    "headRepository",
    "changedFiles",
  ]) {
    assert.deepEqual(live[key], evidence[key], "Live dependency target drift");
  }
  const baseRaw = mapping(evidence.baseTree),
    headRaw = mapping(evidence.headTree);
  const base = parseCompleteTree(baseRaw, sha(baseRaw.sha)),
    head = parseCompleteTree(headRaw, sha(headRaw.sha));
  const changed = [...new Set([...base.entries.keys(), ...head.entries.keys()])]
    .filter((path) => {
      const before = base.entries.get(path),
        after = head.entries.get(path);
      if (before?.type === "tree" && after?.type === "tree") {
        return false;
      }
      return (
        before?.sha !== after?.sha ||
        before?.type !== after?.type ||
        before?.mode !== after?.mode ||
        before?.size !== after?.size
      );
    })
    .toSorted();
  assert.ok(
    changed.length > 0 && changed.every((path) => RENOVATE_DEPENDENCY_PATHS.includes(path)),
    "Dependency route changes another Git leaf",
  );
  assert.ok(Array.isArray(evidence.files));
  assert.equal(evidence.changedFiles, changed.length);
  assert.deepEqual(
    evidence.files
      .map((rawFile: unknown) => {
        const file = mapping(rawFile);
        assert.equal(file.status, "modified", "Dependency route permits existing files only");
        assert.equal(file.previous_filename, undefined, "Dependency route forbids renames");
        assert.equal(
          file.sha,
          head.entries.get(String(file.filename))?.sha,
          "Changed-file blob differs",
        );
        return String(file.filename);
      })
      .toSorted(),
    changed,
    "Incomplete dependency diff",
  );
  assert.ok(evidence.renovateData, "Complete base/head Renovate dependency data required");
  const manifests = [base, head].map((tree, index) =>
    mapping(JSON.parse(boundDocument(evidence, index === 0 ? "base" : "head", manifestPath, tree))),
  );
  const locks = [base, head].map((tree, index) =>
    yaml(boundDocument(evidence, index === 0 ? "base" : "head", lockPath, tree)),
  );
  const workspaces = [base, head].map((tree, index) =>
    yaml(boundDocument(evidence, index === 0 ? "base" : "head", workspacePath, tree)),
  );
  assert.deepEqual(
    without(manifests[1]!, ["devDependencies"]),
    without(manifests[0]!, ["devDependencies"]),
    "Manifest scripts/runtime/install policy changed",
  );
  for (const manifest of manifests) {
    const dependencies = mapping(manifest.devDependencies);
    assert.deepEqual(
      Object.keys(dependencies),
      ["renovate"],
      "Only the existing Renovate dependency is admitted",
    );
    assert.ok(
      typeof dependencies.renovate === "string" && versionPattern.test(dependencies.renovate),
      "Renovate requires an exact registry version",
    );
  }
  assert.deepEqual(
    without(workspaces[1]!, ["overrides"]),
    without(workspaces[0]!, ["overrides"]),
    "Workspace hooks/runtime/build policy changed",
  );
  overrides(
    mapping(workspaces[0]!.overrides ?? {}),
    mapping(workspaces[1]!.overrides ?? {}),
    locks[0]!,
  );
  dependencyGraph(locks[0]!, locks[1]!, manifests[1]!, workspaces[1]!);
  return "renovate-dependencies";
}
