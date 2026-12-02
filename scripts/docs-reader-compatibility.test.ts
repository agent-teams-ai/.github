import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

import {
  verifyDocsReaderCompatibility,
  type DocsReaderCompatibilityInputs,
  type DocsReaderSchemaAdapters,
} from "./docs-reader-compatibility.ts";

const CENTRAL = "agent-teams-ai/.github";
const POLICY = "governance/docs-protocol-policy-v2.json";
const REGISTRY = "governance/docs-qualified-cohorts.json";
const POLICY_SCHEMA = "governance/docs-protocol-policy-v2.schema.json";
const REGISTRY_SCHEMA = "governance/docs-qualified-cohorts.schema.json";
const MAIN = "5a6f97e4caac1bf16ef6360298ed0047be10ece5";
const HISTORY = "d17901e6975fdb4388b1f75cad901e7f448aebbe";
const B304 = "b30455e32cf5d54ade6d8301637701347e4ce57c";
const PREDECESSOR = "757122cb08ed15aba6c9eef1b1f655b77d1ac54b";
const RUNTIME_V3 = "1abb3d62e359b93920360b664bbcc43975954ca1";
const CURRENT_READER = "3312954a5cb94624917bb59810ffa4731ea5bfa6";
const STABLE38 = "dd3a8a7df424f89e0e2eaf41ff86d7f10f9875d3";
const OLD = "1".repeat(40);
const NEW = "2".repeat(40);
const FIXTURES = fileURLToPath(new URL("./fixtures/docs-reader-compatibility/", import.meta.url));
type Mapping = Record<string, unknown>;

function isMapping(entry: unknown): entry is Mapping {
  return entry !== null && typeof entry === "object" && !Array.isArray(entry);
}

function mapping(value: unknown): Mapping {
  assert.ok(isMapping(value));
  return value;
}

function objects(value: unknown): Mapping[] {
  assert.ok(Array.isArray(value));
  return value.map((entry: unknown) => mapping(entry));
}

function string(value: unknown): string {
  assert.ok(typeof value === "string");
  return value;
}

function parse(bytes: Buffer): unknown {
  const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  return value;
}

function blobHash(bytes: Buffer): string {
  return createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
}

interface RetainedFixture {
  revision: string;
  tree: string;
  path: string;
  blob: string;
  bytes: Buffer;
}

const manifest = mapping(parse(readFileSync(join(FIXTURES, "manifest.json"))));
assert.equal(manifest["repository"], CENTRAL);
assert.equal(manifest["source_data_only"], true);
const retained = new Map<string, RetainedFixture>();
for (const entry of objects(manifest["files"])) {
  const file = string(entry["file"]);
  assert.equal(basename(file), file);
  const revision = string(entry["revision"]);
  const path = string(entry["path"]);
  const bytes = gunzipSync(readFileSync(join(FIXTURES, file)), {
    maxOutputLength: 8 * 1024 * 1024,
  });
  assert.equal(bytes.length, entry["bytes"]);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), entry["sha256"]);
  assert.equal(blobHash(bytes), entry["git_blob"]);
  const key = `${revision}:${path}`;
  assert.ok(!retained.has(key));
  retained.set(key, {
    revision,
    tree: string(entry["tree"]),
    path,
    blob: string(entry["git_blob"]),
    bytes,
  });
}

function fixture(revision: string, path: string): RetainedFixture {
  const result = retained.get(`${revision}:${path}`);
  assert.ok(result, `Missing retained fixture ${revision}:${path}`);
  return result;
}

function document(revision: string, path: string): unknown {
  return parse(fixture(revision, path).bytes);
}

interface SchemaFile {
  path: string;
  blob: string;
  bytes: Buffer;
}
interface ReaderImage {
  revision: string;
  tree: string;
  schemas: { policy: SchemaFile; registry: SchemaFile };
}

function retainedReader(revision: string): ReaderImage {
  const policy = fixture(revision, POLICY_SCHEMA);
  const registry = fixture(revision, REGISTRY_SCHEMA);
  assert.equal(policy.tree, registry.tree);
  return { revision, tree: policy.tree, schemas: { policy, registry } };
}

function schemaFile(path: string, bytes: Buffer): SchemaFile {
  return { path, bytes, blob: blobHash(bytes) };
}

function adaptersFor(images: readonly ReaderImage[]): {
  adapters: DocsReaderSchemaAdapters;
  calls: string[];
} {
  const calls: string[] = [];
  const byRevision = new Map(images.map((image) => [image.revision, image]));
  function imageAt(revision: string): ReaderImage {
    const image = byRevision.get(revision);
    assert.ok(image, `Unexpected reader request ${revision}`);
    return image;
  }
  const adapters: DocsReaderSchemaAdapters = {
    getGitCommit(repository, revision) {
      assert.equal(repository, CENTRAL);
      calls.push(`commit:${revision}`);
      const image = imageAt(revision);
      return Promise.resolve({ sha: image.revision, tree: { sha: image.tree } });
    },
    getGitTree(repository, tree) {
      assert.equal(repository, CENTRAL);
      calls.push(`tree:${tree}`);
      const image = images.find((entry) => entry.tree === tree);
      assert.ok(image, `Unexpected schema tree ${tree}`);
      return Promise.resolve({
        sha: tree,
        truncated: false,
        tree: Object.values(image.schemas).map((schema) => ({
          path: schema.path,
          mode: "100644",
          type: "blob",
          sha: schema.blob,
        })),
      });
    },
    readGitFile(repository, path, revision) {
      assert.equal(repository, CENTRAL);
      calls.push(`file:${revision}:${path}`);
      const schema = Object.values(imageAt(revision).schemas).find((entry) => entry.path === path);
      return Promise.resolve(schema?.bytes ?? null);
    },
  };
  return { adapters, calls };
}

function currentInputs(): DocsReaderCompatibilityInputs {
  return {
    basePolicy: document(MAIN, POLICY),
    policy: document(MAIN, POLICY),
    baseRegistry: document(MAIN, REGISTRY),
    registry: document(MAIN, REGISTRY),
    policySchema: document(CURRENT_READER, POLICY_SCHEMA),
    registrySchema: document(CURRENT_READER, REGISTRY_SCHEMA),
  };
}

function row(policy: unknown, repository: string): Mapping {
  const result = objects(mapping(policy)["repositories"]).find(
    (entry) => entry["repository"] === repository,
  );
  assert.ok(result, `Missing repository fixture ${repository}`);
  return result;
}

function compatiblePolicyBeforeOrchestratorV3(): unknown {
  const policy = document(MAIN, POLICY);
  const historical = row(document(HISTORY, POLICY), "agent-teams-ai/agent-teams-orchestrator");
  mapping(policy)["repositories"] = objects(mapping(policy)["repositories"]).map((entry) =>
    entry["repository"] === historical["repository"] ? historical : entry,
  );
  return policy;
}

// Hypothetical observed adoption is test data, not consumer or semantic qualification.
function observedAt(policy: unknown, registry: unknown, revision: string): unknown {
  const result = structuredClone(policy);
  const observedCohort = objects(mapping(registry)["cohorts"]).find(
    (entry) => mapping(entry["reusable_workflow"])["revision"] === revision,
  );
  assert.ok(observedCohort, `Missing reader cohort ${revision}`);
  for (const entry of objects(mapping(result)["repositories"])) {
    if (
      entry["repository_lifecycle"] === "active" &&
      entry["docs_role"] === "consumer" &&
      entry["admission_status"] === "admitted"
    ) {
      entry["observed_cohort_id"] = observedCohort["cohort_id"];
      entry["reusable_workflow_revision"] = revision;
    }
  }
  return result;
}

async function rejectsWith(
  inputs: DocsReaderCompatibilityInputs,
  adapters: DocsReaderSchemaAdapters,
  patterns: readonly RegExp[],
): Promise<void> {
  await assert.rejects(verifyDocsReaderCompatibility(inputs, adapters), (error: unknown) => {
    assert.ok(error instanceof Error);
    for (const pattern of patterns) {
      assert.match(error.message, pattern);
    }
    return true;
  });
}

await test("retained source data matches immutable manifests and historical readers", async () => {
  assert.equal(retained.size, 13);
  const { adapters } = adaptersFor([retainedReader(PREDECESSOR), retainedReader(B304)]);
  const report = await verifyDocsReaderCompatibility(
    {
      basePolicy: document(HISTORY, POLICY),
      policy: document(HISTORY, POLICY),
      baseRegistry: document(HISTORY, REGISTRY),
      registry: document(HISTORY, REGISTRY),
      policySchema: document(B304, POLICY_SCHEMA),
      registrySchema: document(B304, REGISTRY_SCHEMA),
    },
    adapters,
  );
  assert.equal(report.verdict, "compatible");
});

await test("foreign Orchestrator desired generation breaks the full policy for unchanged Runtime", async () => {
  const inputs = currentInputs();
  inputs.basePolicy = compatiblePolicyBeforeOrchestratorV3();
  assert.deepEqual(
    row(inputs.basePolicy, "agent-teams-ai/agent-runtime"),
    row(inputs.policy, "agent-teams-ai/agent-runtime"),
  );
  await rejectsWith(inputs, adaptersFor([retainedReader(B304)]).adapters, [
    new RegExp(B304),
    /complete policy/u,
    /agent-runtime/u,
  ]);
});

await test("the complete registry independently rejects new generation records under B304", async () => {
  const inputs = currentInputs();
  inputs.policy = compatiblePolicyBeforeOrchestratorV3();
  await rejectsWith(inputs, adaptersFor([retainedReader(B304)]).adapters, [
    new RegExp(B304),
    /complete registry/u,
  ]);
});

await test("stable38 policy 3.2 rejects the qualified Runtime reader and passes the later reader", async () => {
  for (const revision of [RUNTIME_V3, CURRENT_READER]) {
    const inputs = currentInputs();
    inputs.basePolicy = observedAt(inputs.basePolicy, inputs.baseRegistry, revision);
    inputs.policy = observedAt(inputs.policy, inputs.registry, revision);
    inputs.registry = document(STABLE38, REGISTRY);
    const { adapters } = adaptersFor([retainedReader(revision)]);
    if (revision === RUNTIME_V3) {
      await rejectsWith(inputs, adapters, [
        new RegExp(RUNTIME_V3),
        /complete registry/u,
        /cohorts\/53/u,
      ]);
    } else {
      const report = await verifyDocsReaderCompatibility(inputs, adapters);
      assert.equal(report.verdict, "compatible");
      assert.deepEqual(
        report.readers.map((reader) => reader.revision),
        [CURRENT_READER],
      );
    }
  }
});

const CENSUS_POLICY_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["repositories"],
  properties: {
    repositories: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "repository",
          "repository_lifecycle",
          "docs_role",
          "admission_status",
          "cohort_binding_status",
          "observed_cohort_id",
          "reusable_workflow_revision",
        ],
        properties: {
          repository: { type: "string" },
          repository_lifecycle: { enum: ["active", "archived", "deleted"] },
          docs_role: { enum: ["consumer", "none"] },
          admission_status: { enum: ["admitted", "admission_candidate"] },
          cohort_binding_status: { enum: ["bound", "rollout_pending", "bootstrap_pending"] },
          observed_cohort_id: { type: ["string", "null"] },
          reusable_workflow_revision: { type: ["string", "null"] },
          desired_cohort_id: { type: ["string", "null"] },
        },
      },
    },
  },
};
const CENSUS_REGISTRY_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["cohorts"],
  properties: {
    cohorts: {
      type: "array",
      items: {
        type: "object",
        required: ["cohort_id", "reusable_workflow"],
        additionalProperties: false,
        properties: {
          cohort_id: { type: "string" },
          reusable_workflow: {
            type: "object",
            required: ["repository", "repository_id", "path", "revision"],
            additionalProperties: false,
            properties: {
              repository: { type: "string" },
              repository_id: { type: "integer" },
              path: { type: "string" },
              revision: { type: "string" },
            },
          },
        },
      },
    },
  },
};

function consumer(repository: string, revision = OLD): Mapping {
  return {
    repository,
    repository_lifecycle: "active",
    docs_role: "consumer",
    admission_status: "admitted",
    cohort_binding_status: "bound",
    observed_cohort_id: revision === OLD ? "old" : "new",
    reusable_workflow_revision: revision,
    desired_cohort_id: "new",
  };
}

function cohort(id: string, revision: string): Mapping {
  return {
    cohort_id: id,
    reusable_workflow: {
      repository: CENTRAL,
      repository_id: 1316243981,
      path: ".github/workflows/docs-protocol-check.yml",
      revision,
    },
  };
}

function censusInputs(): DocsReaderCompatibilityInputs {
  const policy = {
    repositories: [
      consumer("agent-teams-ai/agent-runtime"),
      consumer("agent-teams-ai/agent-teams-token"),
    ],
  };
  const registry = { cohorts: [cohort("old", OLD), cohort("new", NEW)] };
  return {
    basePolicy: structuredClone(policy),
    policy,
    baseRegistry: structuredClone(registry),
    registry,
    policySchema: CENSUS_POLICY_SCHEMA,
    registrySchema: CENSUS_REGISTRY_SCHEMA,
  };
}

function censusImage(revision = OLD): ReaderImage {
  const policy = schemaFile(POLICY_SCHEMA, Buffer.from(JSON.stringify(CENSUS_POLICY_SCHEMA)));
  const registry = schemaFile(REGISTRY_SCHEMA, Buffer.from(JSON.stringify(CENSUS_REGISTRY_SCHEMA)));
  return {
    revision,
    tree: createHash("sha1")
      .update(`test schema tree:${policy.blob}${registry.blob}`)
      .digest("hex"),
    schemas: { policy, registry },
  };
}

await test("observed readers are deduplicated and desired readers cannot replace them", async () => {
  const { adapters, calls } = adaptersFor([censusImage()]);
  const report = await verifyDocsReaderCompatibility(censusInputs(), adapters);
  assert.deepEqual(
    report.readers.map((reader) => reader.revision),
    [OLD],
  );
  assert.deepEqual(report.readers[0]?.repositories, [
    "agent-teams-ai/agent-runtime",
    "agent-teams-ai/agent-teams-token",
  ]);
  assert.equal(calls.filter((call) => call.startsWith("commit:")).length, 1);
  assert.equal(calls.filter((call) => call.startsWith("tree:")).length, 1);
  assert.equal(calls.filter((call) => call.startsWith("file:")).length, 2);
});

await test("base readers survive candidate replacement and candidate row removal", async () => {
  for (const candidateRows of [[consumer("agent-teams-ai/agent-runtime", NEW)], []]) {
    const inputs = censusInputs();
    mapping(inputs.policy)["repositories"] = candidateRows;
    const report = await verifyDocsReaderCompatibility(
      inputs,
      adaptersFor([censusImage(), censusImage(NEW)]).adapters,
    );
    assert.deepEqual(
      report.readers.map((reader) => reader.revision),
      candidateRows.length === 0 ? [OLD] : [OLD, NEW],
    );
  }
});

await test("base and candidate bindings use their corresponding registry", async () => {
  const inputs = censusInputs();
  mapping(inputs.baseRegistry)["cohorts"] = [cohort("new", NEW)];
  const { adapters, calls } = adaptersFor([censusImage()]);
  await assert.rejects(verifyDocsReaderCompatibility(inputs, adapters), /unknown observed Cohort/u);
  assert.deepEqual(calls, []);
});

await test("unknown, malformed and missing observed bindings fail before schema reads", async (t) => {
  const cases: ReadonlyArray<readonly [string, (inputs: DocsReaderCompatibilityInputs) => void]> = [
    [
      "missing policy",
      (inputs) => {
        inputs.basePolicy = undefined;
      },
    ],
    [
      "missing registry",
      (inputs) => {
        inputs.registry = undefined;
      },
    ],
    [
      "empty census",
      (inputs) => {
        mapping(inputs.basePolicy)["repositories"] = [];
        mapping(inputs.policy)["repositories"] = [];
      },
    ],
    ...[null, "main", "0".repeat(40)].map(
      (pin): readonly [string, (inputs: DocsReaderCompatibilityInputs) => void] => [
        `invalid pin ${pin}`,
        (inputs) => {
          row(inputs.basePolicy, "agent-teams-ai/agent-runtime")["reusable_workflow_revision"] =
            pin;
        },
      ],
    ),
    [
      "unknown cohort",
      (inputs) => {
        row(inputs.basePolicy, "agent-teams-ai/agent-runtime")["observed_cohort_id"] = "missing";
      },
    ],
    [
      "pin mismatch",
      (inputs) => {
        row(inputs.basePolicy, "agent-teams-ai/agent-runtime")["reusable_workflow_revision"] = NEW;
      },
    ],
    [
      "admitted bootstrap",
      (inputs) => {
        row(inputs.basePolicy, "agent-teams-ai/agent-runtime")["cohort_binding_status"] =
          "bootstrap_pending";
      },
    ],
    ...["repository", "repository_id", "path"].map(
      (field): readonly [string, (inputs: DocsReaderCompatibilityInputs) => void] => [
        `wrong Central ${field}`,
        (inputs) => {
          const old = objects(mapping(inputs.baseRegistry)["cohorts"]).find(
            (entry) => entry["cohort_id"] === "old",
          );
          assert.ok(old);
          mapping(old["reusable_workflow"])[field] = field === "repository_id" ? 1 : "wrong";
        },
      ],
    ),
    [
      "duplicate cohort",
      (inputs) => {
        mapping(inputs.baseRegistry)["cohorts"] = [cohort("old", OLD), cohort("old", OLD)];
      },
    ],
  ];
  for (const [name, mutate] of cases) {
    await t.test(name, async () => {
      const inputs = censusInputs();
      mutate(inputs);
      const { adapters, calls } = adaptersFor([censusImage(), censusImage(NEW)]);
      await assert.rejects(verifyDocsReaderCompatibility(inputs, adapters));
      assert.deepEqual(calls, []);
    });
  }
});

type AdapterMutation = (adapters: DocsReaderSchemaAdapters) => DocsReaderSchemaAdapters;

await test("immutable schema metadata and missing content fail closed", async (t) => {
  const image = censusImage();
  await verifyDocsReaderCompatibility(censusInputs(), adaptersFor([image]).adapters);
  const cases: ReadonlyArray<readonly [string, AdapterMutation]> = [
    [
      "wrong commit",
      (base) => ({
        ...base,
        getGitCommit: () => Promise.resolve({ sha: NEW, tree: { sha: image.tree } }),
      }),
    ],
    [
      "malformed commit tree",
      (base) => ({
        ...base,
        getGitCommit: () => Promise.resolve({ sha: OLD, tree: { sha: "main" } }),
      }),
    ],
    [
      "wrong returned tree",
      (base) => ({
        ...base,
        getGitTree: async (repository, tree) => ({
          ...mapping(await base.getGitTree(repository, tree)),
          sha: NEW,
        }),
      }),
    ],
    [
      "truncated tree",
      (base) => ({
        ...base,
        getGitTree: async (repository, tree) => ({
          ...mapping(await base.getGitTree(repository, tree)),
          truncated: true,
        }),
      }),
    ],
    [
      "missing schema",
      (base) => ({
        ...base,
        getGitTree: async (repository, tree) => ({
          ...mapping(await base.getGitTree(repository, tree)),
          tree: [],
        }),
      }),
    ],
    [
      "duplicate schema",
      (base) => ({
        ...base,
        getGitTree: async (repository, tree) => {
          const result = mapping(await base.getGitTree(repository, tree));
          const entries = objects(result["tree"]);
          const first = entries[0];
          assert.ok(first);
          return { ...result, tree: [...entries, first] };
        },
      }),
    ],
    ...["120000", "160000"].map((mode): readonly [string, AdapterMutation] => [
      `nonordinary mode ${mode}`,
      (base) => ({
        ...base,
        getGitTree: async (repository, tree) => {
          const result = mapping(await base.getGitTree(repository, tree));
          return {
            ...result,
            tree: objects(result["tree"]).map((entry) => ({
              ...entry,
              mode,
              type: mode === "160000" ? "commit" : "blob",
            })),
          };
        },
      }),
    ]),
    ["missing content", (base) => ({ ...base, readGitFile: () => Promise.resolve(null) })],
    [
      "content hash mismatch",
      (base) => ({ ...base, readGitFile: () => Promise.resolve(Buffer.from("{}")) }),
    ],
  ];
  for (const [name, mutate] of cases) {
    await t.test(name, async () => {
      const { adapters } = adaptersFor([image]);
      await assert.rejects(verifyDocsReaderCompatibility(censusInputs(), mutate(adapters)));
    });
  }
});

await test("schema bytes stay bounded, strict UTF-8, JSON and synchronous local Ajv", async (t) => {
  const cases: ReadonlyArray<readonly [string, Buffer]> = [
    ["oversize", Buffer.alloc(1024 * 1024 + 1, " ")],
    ["invalid UTF-8", Buffer.from([0xc3, 0x28])],
    ["invalid JSON", Buffer.from("{")],
    ["asynchronous schema", Buffer.from(JSON.stringify({ $async: true, type: "object" }))],
    [
      "remote reference",
      Buffer.from(JSON.stringify({ $ref: "https://example.invalid/schema.json" })),
    ],
  ];
  for (const [name, bytes] of cases) {
    await t.test(name, async () => {
      const image = censusImage();
      image.schemas.policy = schemaFile(POLICY_SCHEMA, bytes);
      await assert.rejects(
        verifyDocsReaderCompatibility(censusInputs(), adaptersFor([image]).adapters),
      );
    });
  }
});
