import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { stringify } from "yaml";
import { leaf, rawTree } from "./runtime-admission-source-successor-v24-test-fixtures.ts";
import { checkOrdinarySource } from "./runtime-admission-source-successor-v25.ts";
import {
  assertRenovateDependencyChange,
  isRenovateDependencyChange,
  RENOVATE_DEPENDENCY_PATHS,
} from "./runtime-admission-renovate-dependencies.ts";

type Mapping = Record<string, unknown>;
type Documents = { manifest: Mapping; workspace: Mapping; lock: Mapping };
function isMapping(value: unknown): value is Mapping {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
const m = (value: unknown): Mapping => {
  assert.ok(isMapping(value));
  return value;
};
const [manifestPath, lockPath, workspacePath] = RENOVATE_DEPENDENCY_PATHS;
const integrity = (label: string) =>
  "sha512-" + createHash("sha512").update(label).digest("base64");
const runtimeKey = "node@runtime:24.21.0";
const packageRecord = (label: string) => ({ resolution: { integrity: integrity(label) } });
function documents(): Documents {
  return {
    manifest: {
      name: "central-renovate-validation",
      private: true,
      scripts: {
        "build:native": "pnpm rebuild re2",
        validate: "node ../../scripts/validate-renovate.ts",
      },
      devDependencies: { renovate: "44.24.2" },
      devEngines: { runtime: { name: "node", version: "24.21.0", onFail: "download" } },
      engines: { node: ">=24.18.0 <25" },
      packageManager: "pnpm@11.28.10",
    },
    workspace: { packages: ["."], engineStrict: true, allowBuilds: { re2: true }, overrides: {} },
    lock: {
      lockfileVersion: "9.0",
      settings: { autoInstallPeers: true, excludeLinksFromLockfile: false },
      overrides: {},
      importers: {
        ".": {
          devDependencies: {
            node: { specifier: "runtime:24.21.0", version: "runtime:24.21.0" },
            renovate: { specifier: "44.24.2", version: "44.24.2" },
          },
        },
      },
      packages: {
        [runtimeKey]: {
          resolution: { type: "variations", variants: [] },
          version: "24.21.0",
          hasBin: true,
        },
        "renovate@44.24.2": packageRecord("renovate44"),
        "fixture-dependency@1.0.0": packageRecord("dependency1"),
        "optional-log-helper@1.0.0": packageRecord("optional1"),
      },
      snapshots: {
        [runtimeKey]: {},
        "renovate@44.24.2": {
          dependencies: { "fixture-dependency": "1.0.0" },
          optionalDependencies: { "optional-log-helper": "1.0.0" },
        },
        "fixture-dependency@1.0.0": {},
        "optional-log-helper@1.0.0": {},
      },
    },
  };
}
const filesOf = (value: Documents): Record<string, Buffer> => ({
  [manifestPath]: Buffer.from(JSON.stringify(value.manifest)),
  [lockPath]: Buffer.from(stringify(value.lock)),
  [workspacePath]: Buffer.from(stringify(value.workspace)),
  "scripts/check-docs-verifier-authority.mts": Buffer.from("unchanged trusted authority\n"),
});
const tree = (files: Record<string, Buffer>) =>
  rawTree(Object.entries(files).map(([path, bytes]) => leaf(path, bytes)));
const images = (files: Record<string, Buffer>) =>
  Object.fromEntries(
    RENOVATE_DEPENDENCY_PATHS.map((path) => {
      const bytes = files[path]!;
      return [
        path,
        { sha: leaf(path, bytes).sha, encoding: "base64", content: bytes.toString("base64") },
      ];
    }),
  );
function evidence(baseFiles: Record<string, Buffer>, headFiles: Record<string, Buffer>) {
  const files = Object.entries(headFiles)
    .filter(([path, bytes]) => !bytes.equals(baseFiles[path] ?? Buffer.alloc(0)))
    .map(([filename, bytes]) => ({ filename, status: "modified", sha: leaf(filename, bytes).sha }));
  const live = {
    state: "open",
    repository: "agent-teams-ai/.github",
    pullRequest: 10001,
    baseSHA: "a".repeat(40),
    headSHA: "b".repeat(40),
    sourceSHA: "b".repeat(40),
    baseRef: "main",
    defaultBranch: "main",
    headRepository: "agent-teams-ai/.github",
    changedFiles: files.length,
  };
  return {
    ...live,
    live,
    paginationComplete: true,
    files,
    baseTree: tree(baseFiles),
    headTree: tree(headFiles),
    renovateData: { base: images(baseFiles), head: images(headFiles) },
  };
}
function fixture(change: (head: Documents) => void = () => {}) {
  const base = documents(),
    head = structuredClone(base);
  change(head);
  const before = filesOf(base),
    after = filesOf(head);
  // A harmless byte change also exercises the same dependency-only route.
  after[lockPath] = Buffer.concat([after[lockPath]!, Buffer.from("\n")]);
  return { before, after, value: evidence(before, after) };
}
function transitiveUpdate(head: Documents) {
  const packages = m(head.lock.packages),
    snapshots = m(head.lock.snapshots);
  packages["fixture-dependency@1.0.1"] = packageRecord("dependency1.0.1");
  delete packages["fixture-dependency@1.0.0"];
  snapshots["fixture-dependency@1.0.1"] = {};
  delete snapshots["fixture-dependency@1.0.0"];
  m(m(snapshots["renovate@44.24.2"]).dependencies)["fixture-dependency"] = "1.0.1";
  head.workspace.overrides = { "fixture-dependency@1.0.0": "1.0.1" };
  head.lock.overrides = structuredClone(head.workspace.overrides);
}

void test("a future PR admits a registry dependency update without a per-PR target or evidence rewrite", async () => {
  const { value } = fixture(transitiveUpdate),
    original = structuredClone(value);
  assert.equal(isRenovateDependencyChange(value), true);
  assert.equal(assertRenovateDependencyChange(value), "renovate-dependencies");
  assert.equal(
    await checkOrdinarySource(value, Buffer.from("{}"), Buffer.from("{}"), "c".repeat(40)),
    "renovate-dependencies",
  );
  assert.deepEqual(value, original);
});
void test("the actual maintained Renovate graph and managed runtime are structurally accepted", () => {
  const before = Object.fromEntries(
    RENOVATE_DEPENDENCY_PATHS.map((path) => [
      path,
      readFileSync(new URL("../" + path, import.meta.url)),
    ]),
  );
  const after = { ...before, [lockPath]: Buffer.concat([before[lockPath]!, Buffer.from("\n")]) };
  assert.equal(assertRenovateDependencyChange(evidence(before, after)), "renovate-dependencies");
});
void test("an exact Renovate release update preserves the same scripts and runtime", () => {
  const { value } = fixture((head) => {
    m(head.manifest.devDependencies).renovate = "44.24.3";
    m(m(m(head.lock.importers)["."]).devDependencies).renovate = {
      specifier: "44.24.3",
      version: "44.24.3",
    };
    const packages = m(head.lock.packages),
      snapshots = m(head.lock.snapshots);
    packages["renovate@44.24.3"] = packageRecord("renovate44.24.3");
    delete packages["renovate@44.24.2"];
    snapshots["renovate@44.24.3"] = snapshots["renovate@44.24.2"];
    delete snapshots["renovate@44.24.2"];
  });
  assert.equal(assertRenovateDependencyChange(value), "renovate-dependencies");
});
void test("removing a selected optional edge is allowed, removing a required edge is rejected", () => {
  const remove = (name: string) =>
    fixture((head) => {
      head.workspace.overrides = { ["renovate@44.24.2>" + name]: "-" };
      head.lock.overrides = structuredClone(head.workspace.overrides);
      const packageSnapshot = m(m(head.lock.snapshots)["renovate@44.24.2"]);
      delete m(packageSnapshot.optionalDependencies)[name];
    }).value;
  assert.equal(
    assertRenovateDependencyChange(remove("optional-log-helper")),
    "renovate-dependencies",
  );
  assert.throws(
    () => assertRenovateDependencyChange(remove("fixture-dependency")),
    /optional dependency/u,
  );
});
void test("preserves an already reviewed optional-edge removal after its old node is absent", () => {
  const base = documents();
  base.workspace.overrides = { "bunyan@1.8.15>mv": "-" };
  base.lock.overrides = structuredClone(base.workspace.overrides);
  const before = filesOf(base),
    after = { ...before, [lockPath]: Buffer.concat([before[lockPath]!, Buffer.from("\n")]) };
  assert.equal(assertRenovateDependencyChange(evidence(before, after)), "renovate-dependencies");
});

for (const [label, change] of [
  [
    "manifest command",
    (head: Documents) => {
      m(head.manifest.scripts).validate = "different command";
    },
  ],
  [
    "runtime pin",
    (head: Documents) => {
      m(m(head.manifest.devEngines).runtime).version = "26.11.1";
    },
  ],
  [
    "build allowlist",
    (head: Documents) => {
      head.workspace.allowBuilds = { re2: true, unknown: true };
    },
  ],
  [
    "pnpm hook",
    (head: Documents) => {
      head.workspace.pnpmfile = "./hook.cjs";
    },
  ],
  [
    "registry setting",
    (head: Documents) => {
      head.workspace.registry = "https://invalid.example/";
    },
  ],
  [
    "non-exact release",
    (head: Documents) => {
      m(head.manifest.devDependencies).renovate = "^44.24.2";
    },
  ],
  [
    "override URL",
    (head: Documents) => {
      head.workspace.overrides = { "fixture-dependency": "https://invalid.example/package.tgz" };
    },
  ],
  [
    "additional importer",
    (head: Documents) => {
      m(head.lock.importers).other = {};
    },
  ],
  [
    "managed runtime resolution",
    (head: Documents) => {
      m(m(head.lock.packages)[runtimeKey]).version = "26.11.1";
    },
  ],
  [
    "retained integrity",
    (head: Documents) => {
      m(head.lock.packages)["renovate@44.24.2"] = packageRecord("other bytes");
    },
  ],
  [
    "direct tarball",
    (head: Documents) => {
      m(m(head.lock.packages)["fixture-dependency@1.0.0"]).resolution = {
        tarball: "https://invalid.example/package.tgz",
        integrity: integrity("x"),
      };
    },
  ],
  [
    "local dependency",
    (head: Documents) => {
      m(m(m(head.lock.snapshots)["renovate@44.24.2"]).dependencies)["fixture-dependency"] =
        "file:../local";
    },
  ],
  [
    "missing snapshot",
    (head: Documents) => {
      delete m(head.lock.snapshots)["fixture-dependency@1.0.0"];
    },
  ],
] as const) {
  void test("rejects changed " + label, () => {
    assert.throws(() => assertRenovateDependencyChange(fixture(change).value));
  });
}

void test("rejects another protected leaf, including one omitted from the file listing", () => {
  const f = fixture(transitiveUpdate);
  f.after["scripts/check-docs-verifier-authority.mts"] = Buffer.from("changed authority\n");
  const mixed = evidence(f.before, f.after);
  assert.throws(() => assertRenovateDependencyChange(mixed), /another Git leaf/u);
  mixed.files = mixed.files.filter(
    (file) => file.filename !== "scripts/check-docs-verifier-authority.mts",
  );
  assert.throws(() => assertRenovateDependencyChange(mixed), /another Git leaf/u);
});
void test("rejects stale evidence, substituted bytes, omitted data, duplicates and renames", () => {
  const f = fixture(transitiveUpdate);
  const variants = [
    () => {
      const v = structuredClone(f.value);
      v.live.headSHA = "d".repeat(40);
      return v;
    },
    () => {
      const v = structuredClone(f.value);
      v.renovateData.head[lockPath]!.content = Buffer.from("{}").toString("base64");
      return v;
    },
    () => {
      const v = structuredClone(f.value);
      delete v.renovateData.head[workspacePath];
      return v;
    },
    () => {
      const v = structuredClone(f.value);
      v.files.push(v.files[0]!);
      return v;
    },
    () => {
      const v = structuredClone(f.value);
      v.files[0]!.status = "renamed";
      return v;
    },
  ];
  for (const variant of variants) {
    assert.throws(() => assertRenovateDependencyChange(variant()));
  }
});
void test("ordinary unrelated changes do not select the new route", () => {
  assert.equal(isRenovateDependencyChange({ files: [{ filename: "README.md" }] }), false);
});
