import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  authorizePortableDocs,
  portableDocsCaller,
  portableRegistryIdentity,
  portablePublicationFromAudit,
  portableReleaseJob,
  verifyPortableArtifact,
  assertPortableInstallLock,
  assertPortableCheckResult,
  PORTABLE_DOCS_PACKAGE,
  portableCallerRevision,
  selectPortableAdmissionExecution,
  verifyPortableAdmissionExecution,
  type PortableArtifactAdapters,
  type PortablePublication,
  PORTABLE_DOCS_WORKFLOW,
  PORTABLE_PRODUCER_ACTION,
} from "./docs-portable-consumer.ts";
import { parseYamlStrict } from "./docs-data-parsers.ts";
import { validateSchema } from "./governance-schema.ts";

const revision = "a".repeat(40);
const blob = "b".repeat(40);
const profile = "architecture/foundation/docs-protocol.yaml";
const integrity = `sha512-${Buffer.alloc(64, 1).toString("base64")}`;
type Mapping = Record<string, unknown>;
type Policy = Mapping & { repositories: Mapping[] };

function isMapping(value: unknown): value is Mapping {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function fixture(version = "0.7.1") {
  const policySchema: unknown = JSON.parse(
    readFileSync(
      new URL("../governance/docs-protocol-policy-v2.schema.json", import.meta.url),
      "utf8",
    ),
  );
  const policyInput: unknown = JSON.parse(
    readFileSync(new URL("../governance/docs-protocol-policy-v2.json", import.meta.url), "utf8"),
  );
  const policy = validateSchema<Policy>(policyInput, policySchema, "Ordinary test registration");
  const files: Record<string, string> = {
    "package.json": JSON.stringify({
      name: "fixture",
      packageManager: "pnpm@11.28.10",
      scripts: { "docs:protocol:check": "docs-protocol check" },
      devDependencies: { [PORTABLE_DOCS_PACKAGE]: version },
    }),
    "pnpm-lock.yaml": JSON.stringify({
      lockfileVersion: "9.0",
      importers: {
        ".": {
          devDependencies: { [PORTABLE_DOCS_PACKAGE]: { specifier: version, version } },
        },
      },
      packages: { [`${PORTABLE_DOCS_PACKAGE}@${version}`]: { resolution: { integrity } } },
      snapshots: { [`${PORTABLE_DOCS_PACKAGE}@${version}`]: {} },
    }),
    [profile]: "schemaVersion: 3\n",
    ".github/workflows/docs-protocol.yml": portableDocsCaller(revision),
  };
  return {
    policy,
    policySchema,
    repository: { id: 1314129620, fullName: "agent-teams-ai/agent-runtime", defaultBranch: "main" },
    callerSha: "c".repeat(40),
    controllerSnapshotSha: "d".repeat(40),
    workflowIdentity: {
      repository: "agent-teams-ai/.github",
      filePath: PORTABLE_DOCS_WORKFLOW,
      sha: revision,
      ref: `agent-teams-ai/.github/${PORTABLE_DOCS_WORKFLOW}@${revision}`,
    },
    calledWorkflowBlobSha: blob,
    controllerSource: {
      repositoryId: 1316243981,
      repository: "agent-teams-ai/.github",
      defaultBranchProtected: true,
      snapshotSha: "d".repeat(40),
      workflowIsAncestor: true,
      workflowBlobSha: blob,
    },
    files,
    tree: fileTree(files),
  };
}

function fileTree(files: Record<string, string>) {
  return Object.entries(files).map(([path, source]) => ({
    path,
    mode: "100644",
    type: "blob",
    sha: createHash("sha1")
      .update(`blob ${Buffer.byteLength(source)}\0`)
      .update(source)
      .digest("hex"),
  }));
}

await test("ordinary validation selects either qualified exact version without changing managed rows", () => {
  for (const version of ["0.6.2", "0.7.1"]) {
    const input = fixture(version);
    const before = JSON.stringify(input.policy);
    const rows = input.policy.repositories;
    rows[1]!.unrelated_future_contract = { version: 99 };
    const result = authorizePortableDocs(input);
    assert.equal(result.coordinate.version, version);
    delete rows[1]!.unrelated_future_contract;
    assert.equal(JSON.stringify(input.policy), before);
    assert.equal(result.qualificationProfile, "portable");
  }
});

await test("ordinary authority rejects forged identity, source and caller bytes", () => {
  const cases: Array<(input: ReturnType<typeof fixture>) => void> = [
    (v) => {
      v.repository.id += 1;
    },
    (v) => {
      v.repository.fullName = "agent-teams-ai/another-repository";
    },
    (v) => {
      v.controllerSource.workflowIsAncestor = false;
    },
    (v) => {
      v.controllerSource.defaultBranchProtected = false;
    },
    (v) => {
      v.controllerSource.workflowBlobSha = "e".repeat(40);
    },
    (v) => {
      v.workflowIdentity.filePath = ".github/workflows/docs-protocol-check.yml";
    },
    (v) => {
      v.files[".github/workflows/docs-protocol.yml"] += "# changed\n";
    },
    (v) => {
      v.tree[0]!.mode = "120000";
    },
    (v) => {
      v.tree.push(v.tree[0]!);
    },
    (v) => {
      v.files[profile] += "extra: value\n";
    },
  ];
  for (const change of cases) {
    const input = fixture();
    change(input);
    assert.throws(() => authorizePortableDocs(input));
  }
});

await test("ordinary package input rejects range, alias, duplicate JSON and mismatched native root", () => {
  for (const [path, source] of [
    [
      "package.json",
      '{"packageManager":"pnpm@11.28.10","devDependencies":{"@agent-teams/docs-protocol":"^0.7.1"}}',
    ],
    ["package.json", '{"name":"first","name":"second"}'],
    ["pnpm-lock.yaml", '{"lockfileVersion":"9.0","importers":{}}'],
  ]) {
    const input = fixture();
    input.files[path!] = source!;
    input.tree = fileTree(input.files);
    assert.throws(() => authorizePortableDocs(input));
  }
});

function metadata() {
  return {
    name: PORTABLE_DOCS_PACKAGE,
    version: "0.7.1",
    engines: { node: ">=26.12.1 <27" },
    dist: {
      integrity,
      attestations: {
        url: "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocs-protocol@0.7.1",
      },
    },
  };
}

await test("portable exact metadata rejects quarantine and cannot use changed SRI/provenance", () => {
  const coordinate = authorizePortableDocs(fixture()).coordinate;
  assert.equal(
    portableRegistryIdentity(metadata(), coordinate),
    portableRegistryIdentity({ ...metadata(), deprecated: "" }, coordinate),
  );
  for (const deprecated of ["withdrawn", null, 0, false, [], {}]) {
    assert.throws(
      () => portableRegistryIdentity({ ...metadata(), deprecated }, coordinate),
      /deprecated/,
    );
  }
  assert.throws(() => portableRegistryIdentity({ ...metadata(), version: "0.7.2" }, coordinate));
  const changed = metadata();
  changed.dist.integrity = `sha512-${Buffer.alloc(64, 2).toString("base64")}`;
  assert.throws(() => portableRegistryIdentity(changed, coordinate), /SRI/);
});

// Independent reviewed producer source inventory; package versions are not frozen.
const producerContractFiles = [
  "architecture/foundation/repository-runtime.json",
  "packages/engineering-foundation/src/capabilities/public-api-compatibility/application/model/public-api.ts",
  "packages/engineering-foundation/src/process-execution/node-runtime-verifier.ts",
  "scripts/npm-package-bootstrap-release-plan.mts",
  "scripts/public-docs-install-e2e.mjs",
  "scripts/public-docs-release-e2e.mjs",
  "scripts/publishable-packages.mjs",
  "scripts/registry-install-policy.mjs",
  "scripts/release-bun-lock.ts",
  "scripts/release-candidate-generated-observation.ts",
  "scripts/release-candidate-host.ts",
  "scripts/release-candidate-observation.ts",
  "scripts/release-candidate-source-facts.ts",
  "scripts/release-publish-registry-version.mjs",
  "scripts/release-publish.mjs",
  "tools/dev.mts",
  "tools/executable-policy.mts",
  "tools/git-environment.ts",
  "tools/pnpm-command.mts",
  "tools/profile-projection.ts",
  "tools/profile-root.mts",
  "tools/profile-source.ts",
  "tools/release-profile.mts",
  "tools/repository-command.mts",
  "tools/repository-oxlint.ts",
  "tools/repository-tool-catalog.ts",
  "tools/runtime-policy.mts",
  "tools/typescript-admission.ts",
];

function producerFixture(
  reconciliation = false,
  profileRoute = false,
  version = "0.7.1",
  profileContract: "baseline" | "runtime" | "windows-projection" = "baseline",
) {
  const coordinate = { ...authorizePortableDocs(fixture()).coordinate, version };
  const packageMetadata = () => {
    const value = metadata();
    value.version = version;
    value.dist.attestations.url = `https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocs-protocol@${version}`;
    return value;
  };
  const statement = {
    subject: [
      {
        name: `${coordinate.name}@${coordinate.version}`,
        digest: { sha512: Buffer.alloc(64, 1).toString("hex") },
      },
    ],
    predicate: {
      buildDefinition: {
        externalParameters: {
          workflow: {
            repository: "https://github.com/agent-teams-ai/engineering-foundation",
            path: ".github/workflows/release.yml",
          },
        },
        resolvedDependencies: [{ digest: { gitCommit: revision } }],
      },
      runDetails: {
        metadata: {
          invocationId:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/123/attempts/1",
        },
      },
    },
  };
  const audit = {
    name: coordinate.name,
    version: coordinate.version,
    registry: "https://registry.npmjs.org/",
    attestationBundles: [
      {
        predicateType: "https://slsa.dev/provenance/v1",
        bundle: {
          dsseEnvelope: { payload: Buffer.from(JSON.stringify(statement)).toString("base64") },
        },
      },
    ],
  };
  const job = {
    id: 456,
    name: "release",
    run_id: 123,
    run_attempt: reconciliation ? 2 : 1,
    head_sha: revision,
    html_url: "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/123/job/456",
    status: "completed",
    conclusion: "success",
    steps: [
      { name: `Run actions/checkout@${blob}`, status: "completed", conclusion: "success" },
      { name: `Run ${PORTABLE_PRODUCER_ACTION}`, status: "completed", conclusion: "success" },
    ],
  };
  const sources: Record<string, string> = {
    "package.json": JSON.stringify({
      scripts: {
        "release:publish":
          "pnpm build && node scripts/release-publish.mjs && pnpm public-docs-release:e2e",
        "public-docs-release:e2e": "node scripts/public-docs-release-e2e.mjs",
      },
    }),
    "packages/docs-protocol/package.json": JSON.stringify({
      name: coordinate.name,
      version: coordinate.version,
    }),
    "packages/docs-protocol-mcp/package.json": JSON.stringify({
      name: "@agent-teams/docs-protocol-mcp",
      version: "0.2.14",
    }),
    "architecture/foundation/open-source-docs-release.json": JSON.stringify({
      schemaVersion: 1,
      registry: "https://registry.npmjs.org/",
      source: {
        repository: "https://github.com/agent-teams-ai/engineering-foundation",
        ref: "refs/heads/main",
        workflow: ".github/workflows/release.yml",
      },
      qualifiedPackageManagers: ["npm", "pnpm"],
      packages: {
        cli: { name: coordinate.name },
        mcp: { name: "@agent-teams/docs-protocol-mcp" },
      },
    }),
    ".github/workflows/release.yml": JSON.stringify({
      jobs: {
        release: {
          steps: [
            { uses: `actions/checkout@${blob}` },
            {
              uses: PORTABLE_PRODUCER_ACTION,
              with: {
                publish: profileRoute
                  ? "node tools/release-profile.mts publish"
                  : "pnpm release:publish",
              },
            },
          ],
        },
      },
    }),
  };
  const verified: PortablePublication[] = [];
  const tree: {
    truncated: boolean;
    tree: Array<{ path: string; mode: string; type: string; sha?: string }>;
  } = {
    truncated: false,
    tree: [
      { path: ".changeset", mode: "040000", type: "tree" },
      { path: ".changeset/README.md", mode: "100644", type: "blob" },
      { path: ".changeset/config.json", mode: "100644", type: "blob" },
      ...producerContractFiles.map((path) => ({ path, mode: "100644", type: "blob", sha: blob })),
    ],
  };
  const baseline = profileRoute
    ? "3b9567633362e31834536c43a430389151481e5b"
    : "3cdb6dae33772e3c8623432c5764da69bea5484a";
  const baselineSources = structuredClone(sources);
  const baselineTree = structuredClone(tree);
  const successorRevision = "ca7daaeefc78c22ab0c67a6b29119c5324ff4c77";
  const successorTree = structuredClone(tree);
  for (const entry of successorTree.tree) {
    if (entry.path === "tools/runtime-policy.mts") {
      entry.sha = "c".repeat(40);
    }
    if (entry.path === "architecture/foundation/repository-runtime.json") {
      entry.sha = "d".repeat(40);
    }
  }
  const projectionRevision = "839ac1be3839717a6068de5cdda58fdad91ca0a9";
  const projectionTree = structuredClone(successorTree);
  const projectionImages: Readonly<Record<string, string>> = {
    "tools/dev.mts": "e".repeat(40),
    "tools/profile-projection.ts": "f".repeat(40),
    "tools/typescript-admission.ts": "1".repeat(40),
  };
  for (const entry of projectionTree.tree) {
    const image = projectionImages[entry.path];
    if (image !== undefined) {
      entry.sha = image;
    }
  }
  if (profileContract === "runtime") {
    tree.tree = structuredClone(successorTree.tree);
  } else if (profileContract === "windows-projection") {
    tree.tree = structuredClone(projectionTree.tree);
  }
  const adapters: PortableArtifactAdapters = {
    npmView: async () => packageMetadata(),
    npmTimes: async () => ({ [version]: "2026-11-29T03:42:09.427Z" }),
    verifySignatures: async () => [audit],
    getWorkflowRun: async () => ({ conclusion: reconciliation ? "failure" : "success" }),
    getLatestWorkflowRun: async () => ({ run_attempt: 2 }),
    getWorkflowAttemptJobs: async () => [job],
    isCommitAncestor: async () => true,
    getRepositoryTree: async (_repository, commit) => {
      assert.ok(
        commit === revision ||
          commit === baseline ||
          (profileRoute && [successorRevision, projectionRevision].includes(commit)),
      );
      return commit === baseline
        ? baselineTree
        : commit === successorRevision
          ? successorTree
          : commit === projectionRevision
            ? projectionTree
            : tree;
    },
    readRepositoryFile: async (_repository, path, commit) => {
      assert.ok(
        commit === revision ||
          commit === baseline ||
          (profileRoute && [successorRevision, projectionRevision].includes(commit)),
      );
      return (commit === revision ? sources : baselineSources)[path]!;
    },
    verifyPackage: async (publication, entry) => {
      assert.equal(entry, audit);
      verified.push(publication);
    },
  };
  return { coordinate, audit, job, sources, verified, adapters, tree };
}

await test("portable evidence retains original provenance and exact successful reconciliation", async () => {
  for (const reconciliation of [false, true]) {
    const f = producerFixture(reconciliation);
    const proof = await verifyPortableArtifact(f.coordinate, f.adapters);
    assert.equal(proof.qualificationAttempt, reconciliation ? 2 : 1);
    assert.equal(proof.publication.provenance.workflow_run_attempt, 1);
    assert.equal(
      proof.publication.provenance.reconciliation?.workflow_run_attempt,
      reconciliation ? 2 : undefined,
    );
    assert.equal(f.verified.length, 1);
    assert.equal(portableReleaseJob(proof.publication, proof.qualificationAttempt, [f.job]), 456);
    assert.equal(
      portablePublicationFromAudit(
        f.coordinate,
        metadata(),
        proof.publication.published_at,
        f.audit,
      ).provenance.workflow_run_attempt,
      1,
    );
  }
});

await test("portable profile publication binds its runner closure while allowing independent artifact versions", async () => {
  for (const version of ["0.7.1", "0.7.2"]) {
    const original = producerFixture(false, true, version);
    await verifyPortableArtifact(original.coordinate, original.adapters);
  }
  const current = producerFixture(false, true, "0.7.2", "runtime");
  await verifyPortableArtifact(current.coordinate, current.adapters);
  const mixed = producerFixture(false, true);
  const mixedEntry = mixed.tree.tree.find((entry) => entry.path === "tools/runtime-policy.mts");
  assert.ok(mixedEntry !== undefined);
  mixedEntry.sha = "c".repeat(40);
  await assert.rejects(
    verifyPortableArtifact(mixed.coordinate, mixed.adapters),
    /one complete reviewed contract/,
  );
  for (const path of [
    "tools/release-profile.mts",
    "tools/repository-command.mts",
    "tools/profile-source.ts",
    "tools/pnpm-command.mts",
    "architecture/foundation/repository-runtime.json",
    "scripts/public-docs-release-e2e.mjs",
    "scripts/public-docs-install-e2e.mjs",
    "scripts/registry-install-policy.mjs",
  ]) {
    const f = producerFixture(false, true);
    const entry = f.tree.tree.find((value) => value.path === path);
    assert.ok(entry !== undefined, "The independent producer fixture must contain the contract.");
    entry.sha = "e".repeat(40);
    await assert.rejects(verifyPortableArtifact(f.coordinate, f.adapters), /Producer invocation/);
  }
  for (const mutate of [
    (f: ReturnType<typeof producerFixture>) => {
      f.tree.tree = f.tree.tree.filter((value) => value.path !== "tools/profile-source.ts");
    },
    (f: ReturnType<typeof producerFixture>) => {
      f.sources["architecture/foundation/open-source-docs-release.json"] = f.sources[
        "architecture/foundation/open-source-docs-release.json"
      ]!.replace('["npm","pnpm"]', "[]");
    },
    (f: ReturnType<typeof producerFixture>) => {
      f.sources[".github/workflows/release.yml"] = f.sources[
        ".github/workflows/release.yml"
      ]!.replace('"jobs":', '"env":{"INPUT_CWD":"other"},"jobs":');
    },
    (f: ReturnType<typeof producerFixture>) => {
      f.sources["package.json"] = f.sources["package.json"]!.replace(
        '"scripts":{',
        '"scripts":{"prerelease:publish":"node mutate-release-source.mjs",',
      );
    },
  ]) {
    const f = producerFixture(false, true);
    mutate(f);
    await assert.rejects(verifyPortableArtifact(f.coordinate, f.adapters));
  }
});

await test("portable profile publication accepts the complete Windows projection successor only", async () => {
  for (const version of ["0.7.3", "0.7.4"]) {
    const f = producerFixture(false, true, version, "windows-projection");
    await verifyPortableArtifact(f.coordinate, f.adapters);
  }
  for (const path of producerContractFiles) {
    const f = producerFixture(false, true, "0.7.3", "windows-projection");
    const entry = f.tree.tree.find((value) => value.path === path);
    assert.ok(entry !== undefined, `The independent fixture must contain ${path}`);
    entry.sha = "9".repeat(40);
    await assert.rejects(
      verifyPortableArtifact(f.coordinate, f.adapters),
      /one complete reviewed contract/,
      `Changed successor contract member must be refused: ${path}`,
    );
  }
  for (const [path, image] of Object.entries({
    "tools/dev.mts": "e".repeat(40),
    "tools/profile-projection.ts": "f".repeat(40),
    "tools/typescript-admission.ts": "1".repeat(40),
  })) {
    for (const contract of ["runtime", "windows-projection"] as const) {
      const f = producerFixture(false, true, "0.7.3", contract);
      const entry = f.tree.tree.find((value) => value.path === path);
      assert.ok(entry !== undefined);
      entry.sha = contract === "runtime" ? image : blob;
      await assert.rejects(
        verifyPortableArtifact(f.coordinate, f.adapters),
        /one complete reviewed contract/,
        `Mixed producer contracts must be refused: ${contract}, ${path}`,
      );
    }
  }
});

await test("portable evidence rejects unexecuted, changed, old or skipped producer qualification", async () => {
  const mutations: Array<(f: ReturnType<typeof producerFixture>) => void> = [
    (f) => {
      f.job.steps[0]!.conclusion = "skipped";
    },
    (f) => {
      f.job.steps[1]!.conclusion = "skipped";
    },
    (f) => {
      f.job.steps = [];
    },
    (f) => {
      f.job.head_sha = "f".repeat(40);
    },
    (f) => {
      f.job.run_attempt = 3;
    },
    (f) => {
      f.adapters.getWorkflowAttemptJobs = async () => [f.job, f.job];
    },
    (f) => {
      f.adapters.isCommitAncestor = async () => false;
    },
    (f) => {
      f.adapters.verifySignatures = async () => [];
    },
    (f) => {
      f.adapters.verifySignatures = async () => [f.audit, f.audit];
    },
    (f) => {
      f.adapters.verifyPackage = async () => {
        throw new Error("real verifier rejected provenance");
      };
    },
    (f) => {
      f.sources["package.json"] =
        '{"scripts":{"release:publish":"node scripts/release-publish.mjs"}}';
    },
    (f) => {
      f.sources["packages/docs-protocol-mcp/package.json"] =
        '{"name":"@agent-teams/docs-protocol-mcp","version":"0.3.0-rc.0"}';
    },
    (f) => {
      f.sources["packages/docs-protocol/package.json"] =
        '{"name":"@agent-teams/docs-protocol","version":"0.7.2"}';
    },
    (f) => {
      f.sources["packages/docs-protocol-mcp/package.json"] =
        '{"name":"@agent-teams/docs-protocol-mcp","version":"0.2.14","private":true}';
    },
    (f) => {
      f.sources["architecture/foundation/open-source-docs-release.json"] = f.sources[
        "architecture/foundation/open-source-docs-release.json"
      ]!.replace("docs-protocol-mcp", "unrelated");
    },
    (f) => {
      f.sources["package.json"] = f.sources["package.json"]!.replace(
        "node scripts/public-docs-release-e2e.mjs",
        "node -e true",
      );
    },
    (f) => {
      f.sources[".github/workflows/release.yml"] = '{"jobs":{"release":{"steps":[]}}}';
    },
    (f) => {
      f.sources[".github/workflows/release.yml"] = f.sources[
        ".github/workflows/release.yml"
      ]!.replace(PORTABLE_PRODUCER_ACTION, `changesets/action@${"e".repeat(40)}`);
    },
    (f) => {
      f.tree.truncated = true;
    },
    (f) => {
      f.tree.tree.push({ path: ".changeset/pending.md", mode: "100644", type: "blob" });
    },
    (f) => {
      f.tree.tree.push({ path: ".changeset/pre.json", mode: "100644", type: "blob" });
    },
    (f) => {
      f.tree.tree.push({ ...f.tree.tree[1]! });
    },
    (f) => {
      f.tree.tree[0]!.type = "blob";
    },
    (f) => {
      f.tree.tree[1]!.mode = "120000";
    },
    (f) => {
      f.tree.tree.shift();
    },
    (f) => {
      f.sources[".github/workflows/release.yml"] = f.sources[
        ".github/workflows/release.yml"
      ]!.replace('"publish":', '"cwd":"other","publish":');
    },
    (f) => {
      f.sources[".github/workflows/release.yml"] = f.sources[
        ".github/workflows/release.yml"
      ]!.replace(
        `"uses":"actions/checkout@${blob}"`,
        `"uses":"actions/checkout@${blob}","with":{"ref":"main"}`,
      );
    },
    (f) => {
      let reads = 0;
      f.adapters.npmView = async () =>
        ++reads === 1 ? metadata() : { ...metadata(), deprecated: "withdrawn" };
    },
  ];
  for (const mutate of mutations) {
    const f = producerFixture();
    mutate(f);
    await assert.rejects(verifyPortableArtifact(f.coordinate, f.adapters));
  }
  const f = producerFixture(true);
  f.adapters.getLatestWorkflowRun = async () => ({ run_attempt: 1 });
  await assert.rejects(verifyPortableArtifact(f.coordinate, f.adapters), /later successful/);
});

await test("ordinary result requires the actual complete released catalog and exact native root", () => {
  const input = fixture();
  const coordinate = authorizePortableDocs(input).coordinate;
  assertPortableInstallLock(input.files["pnpm-lock.yaml"]!, coordinate);
  assert.throws(() =>
    assertPortableInstallLock(input.files["pnpm-lock.yaml"]!, {
      ...coordinate,
      integrity: `sha512-${Buffer.alloc(64, 3).toString("base64")}`,
    }),
  );
  const result = {
    schemaVersion: 2,
    protocol: { id: "agent-teams.docs-protocol", version: 1 },
    command: "docs.check",
    outcome: "success",
    diagnostics: [] as Array<{ severity: string }>,
    result: { kind: "check", valid: true, catalogStatus: "complete", documents: 12 },
  };
  assertPortableCheckResult(result);
  for (const mutate of [
    (v: typeof result) => {
      v.result.catalogStatus = "partial";
    },
    (v: typeof result) => {
      v.result.valid = false;
    },
    (v: typeof result) => {
      v.outcome = "invalid-input";
    },
    (v: typeof result) => {
      v.diagnostics.push({ severity: "error" });
    },
  ]) {
    const changed = structuredClone(result);
    mutate(changed);
    assert.throws(() => assertPortableCheckResult(changed));
  }
});

function observedOrdinaryFixture() {
  const repository = {
    id: 1314129620,
    fullName: "agent-teams-ai/agent-runtime",
    defaultBranch: "main",
  };
  const head = "d".repeat(40);
  const workflowSource = readFileSync(
    new URL(`../${PORTABLE_DOCS_WORKFLOW}`, import.meta.url),
    "utf8",
  );
  const workflow = parseYamlStrict(workflowSource, "tested workflow", 512 * 1024);
  assert.ok(isMapping(workflow) && isMapping(workflow.jobs));
  const jobs = Object.entries(workflow.jobs).map(([role, job], index) => {
    assert.ok(isMapping(job) && Array.isArray(job.steps));
    const names = job.steps.flatMap((step: unknown) => {
      assert.ok(isMapping(step));
      if (step.name === undefined) {
        return [];
      }
      assert.ok(typeof step.name === "string");
      return [step.name];
    });
    return {
      id: 400 + index,
      name: `docs-protocol / ${role}`,
      run_id: 300,
      run_attempt: 1,
      head_sha: head,
      status: "completed",
      conclusion: "success",
      html_url: `https://github.com/${repository.fullName}/actions/runs/300/job/${400 + index}`,
      steps: names.map((name) => ({ name, status: "completed", conclusion: "success" })),
    };
  });
  const semantics = jobs.filter((job) => job.name === "docs-protocol / docs-protocol-check")[0]!;
  return {
    repository,
    revision: head,
    integrationId: 15368,
    workflowId: 200,
    caller: portableDocsCaller(revision),
    check: {
      id: semantics.id,
      name: semantics.name,
      head_sha: head,
      status: "completed",
      conclusion: "success",
      app: { id: 15368 },
      html_url: semantics.html_url,
    },
    run: {
      id: 300,
      run_attempt: 1,
      workflow_id: 200,
      head_sha: head,
      head_branch: "main",
      event: "push",
      path: ".github/workflows/docs-protocol.yml",
      status: "completed",
      conclusion: "success",
      html_url: `https://github.com/${repository.fullName}/actions/runs/300`,
      repository: { id: repository.id, full_name: repository.fullName },
      referenced_workflows: [
        {
          sha: revision,
          path: `agent-teams-ai/.github/${PORTABLE_DOCS_WORKFLOW}@${revision}`,
        },
      ],
    },
    jobs,
    controller: {
      repositoryId: 1316243981,
      repository: "agent-teams-ai/.github",
      protected: true,
      workflowIsAncestor: true,
      calledSource: workflowSource,
      currentSource: workflowSource,
    },
  };
}

await test("ordinary execution selection uses the latest canonical identity without filtering failure", () => {
  const f = observedOrdinaryFixture();
  const older = { check: f.check, run: f.run };
  const latest = {
    check: { ...f.check, id: f.check.id + 1 },
    run: { ...f.run, id: f.run.id + 1, conclusion: "failure" },
  };
  const foreign = {
    check: { ...f.check, id: f.check.id + 2 },
    run: { ...f.run, id: f.run.id + 2, workflow_id: f.workflowId + 1 },
  };
  assert.equal(selectPortableAdmissionExecution(f, [foreign, latest, older]), latest);
});

await test("ordinary execution selection cannot replace any exact canonical push binding", () => {
  const changes: Array<(f: ReturnType<typeof observedOrdinaryFixture>) => void> = [
    (f) => {
      f.run.workflow_id += 1;
    },
    (f) => {
      f.run.path = ".github/workflows/ci.yml";
    },
    (f) => {
      f.run.event = "schedule";
    },
    (f) => {
      f.run.head_sha = "e".repeat(40);
    },
    (f) => {
      f.run.head_branch = "candidate";
    },
    (f) => {
      f.run.repository.id += 1;
    },
    (f) => {
      f.run.repository.full_name = "example/other";
    },
  ];
  for (const change of changes) {
    const f = observedOrdinaryFixture();
    change(f);
    assert.throws(
      () => selectPortableAdmissionExecution(f, [{ check: f.check, run: f.run }]),
      /canonical push execution is absent/u,
    );
  }
});

await test("current observation requires exact ordinary source and all real capability jobs", () => {
  verifyPortableAdmissionExecution(observedOrdinaryFixture());
  const cases: Array<(f: ReturnType<typeof observedOrdinaryFixture>) => void> = [
    (f) => {
      f.caller += "# changed\n";
    },
    (f) => {
      f.controller.protected = false;
    },
    (f) => {
      f.controller.workflowIsAncestor = false;
    },
    (f) => {
      f.controller.currentSource += "# changed\n";
    },
    (f) => {
      f.run.referenced_workflows[0]!.sha = "e".repeat(40);
    },
    (f) => {
      f.run.event = "workflow_dispatch";
    },
    (f) => {
      f.check.app.id = 1;
    },
    (f) => {
      f.jobs.pop();
    },
    (f) => {
      f.jobs.push(f.jobs[0]!);
    },
    (f) => {
      f.jobs[1]!.run_attempt = 2;
    },
    (f) => {
      f.jobs[2]!.steps = f.jobs[2]!.steps.filter(
        (step) => step.name !== "Verify portable native lock and producer qualification",
      );
    },
    (f) => {
      f.jobs[2]!.steps.filter(
        (step) => step.name === "Run released portable Docs validation without credentials",
      )[0]!.conclusion = "skipped";
    },
    (f) => {
      f.jobs[3]!.steps.filter(
        (step) => step.name === "Run repository semantic documentation gate",
      )[0]!.conclusion = "failure";
    },
  ];
  for (const mutate of cases) {
    const f = observedOrdinaryFixture();
    mutate(f);
    assert.throws(() => verifyPortableAdmissionExecution(f));
  }
  assert.equal(
    portableCallerRevision(
      portableDocsCaller(revision).replace(
        PORTABLE_DOCS_WORKFLOW,
        ".github/workflows/docs-protocol-check.yml",
      ),
    ),
    undefined,
  );
});
