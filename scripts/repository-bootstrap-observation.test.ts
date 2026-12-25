import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  ENGINEERING_QUALITY_STANDARD,
  LIVE_UPDATE_FIRST_ROUTE,
} from "./check-repository-admission.ts";
import { validateSchema } from "./governance-schema.ts";
import {
  auditRepositoryBootstrapConfigurations,
  loadRemoteBootstrapSource,
} from "./repository-bootstrap-observation.ts";
import type { BootstrapRepository } from "./repository-bootstrap-observation.ts";
import { requiredRepositoryBootstrapIds } from "./repository-registration.ts";
import type { RegistrationScope } from "./repository-registration.ts";

const current: BootstrapRepository = {
  full_name: "agent-teams-ai/current",
  id: 1,
  created_at: "2026-08-01T00:00:00Z",
  archived: false,
  default_branch: "main",
  fork: false,
};
const validAgentInstructions =
  "Read " +
  ENGINEERING_QUALITY_STANDARD +
  " before planning or implementation.\n" +
  "Read " +
  LIVE_UPDATE_FIRST_ROUTE +
  " before planning or implementation.\n";
const loadJson = async (path: string): Promise<unknown> =>
  JSON.parse(await readFile(path, "utf8")) as unknown;
const absentFiles = new Map<string, string>();
absentFiles.set("AGENTS.md", validAgentInstructions);
const missingSource = async () => ({
  read: async (path: string) => absentFiles.get(path),
  workflows: async () => [],
});

void test("live bootstrap backstop detects a wholly absent caller without migrating older repositories", async () => {
  const files = new Map<string, string>();
  files.set("AGENTS.md", validAgentInstructions);
  const source = { read: async (path: string) => files.get(path), workflows: async () => [] };
  const results = await auditRepositoryBootstrapConfigurations(
    [
      current,
      { ...current, id: 2, full_name: "agent-teams-ai/new", created_at: "2026-10-22T01:00:00Z" },
    ],
    async () => source,
  );
  assert.equal(results.length, 1);
  const observed = results[0];
  assert.ok(observed);
  assert.equal(observed.repository, "agent-teams-ai/new");
  assert.equal(observed.status, "unsupported_stack_pending");
  assert.ok(
    observed.issues.some(
      (issue) =>
        issue.path === ".github/workflows/repository-admission.yml" &&
        issue.message.includes("missing"),
    ),
  );
  assert.ok(observed.issues.some((issue) => issue.path === "foundation.config.yaml"));
  assert.match(
    observed.guide,
    /\.github\/blob\/main\/docs\/repository-admission\.md#new-repository-bootstrap$/u,
  );
});

void test("older explicit bootstrap opt-in remains mandatory when its caller disappears", async () => {
  const results = await auditRepositoryBootstrapConfigurations([current], async () => ({
    read: async (path) => (path === "package.json" ? '{"repositoryAdmission":1}' : undefined),
    workflows: async () => [],
  }));
  assert.equal(results.length, 1);
  assert.equal(results[0]?.status, "unsupported_stack_pending");
});

void test("centrally registered full-FMS scope remains mandatory after both consumer opt-in signals disappear", async () => {
  const [schema, inventorySchema, docsSchema, value] = await Promise.all([
    loadJson("governance/repository-registration-supplements.schema.json"),
    loadJson("governance/organization-repository-inventory.schema.json"),
    loadJson("governance/docs-protocol-policy-v2.schema.json"),
    loadJson("governance/repository-registration-supplements.json"),
  ]);
  const registrations = validateSchema<RegistrationScope>(value, schema, "Registrations", [
    inventorySchema,
    docsSchema,
  ]);
  const pending = registrations.repositories.find(
    (record) => record.inventory.repository === "agent-teams-ai/payments-sdk",
  );
  const retained = registrations.retained_requirements?.find(
    (record) => record.repository === "agent-teams-ai/payments-sdk",
  );
  assert.ok(pending || retained, "the canonical registration scope retains Payments");
  const paymentId = pending?.inventory.id ?? retained?.repository_id;
  assert.ok(paymentId);
  // Frozen pre-cutoff metadata exercises the inherited obligation even after a
  // legitimate later deletion. This fixture is not evidence of live membership.
  const repository = {
    ...current,
    full_name: "agent-teams-ai/payments-sdk",
    id: paymentId,
    created_at: "2026-10-19T19:00:14Z",
  };
  assert.deepEqual(
    await auditRepositoryBootstrapConfigurations([repository], missingSource),
    [],
    "creation before the generic cutoff does not implicitly migrate an older repository",
  );
  const afterHandoff: RegistrationScope = {
    ...registrations,
    repositories: [],
    retained_requirements: [
      ...(registrations.retained_requirements ?? []),
      ...registrations.repositories.map((record) => ({
        repository: record.inventory.repository,
        repository_id: record.inventory.id,
        owner_reference: record.owner_reference,
        source_change: record.source_change,
        feature_module_standard: record.feature_module_standard,
      })),
    ],
  };
  for (const scope of [registrations, afterHandoff]) {
    const results = await auditRepositoryBootstrapConfigurations(
      [repository, current],
      missingSource,
      requiredRepositoryBootstrapIds(scope),
    );
    assert.equal(results.length, 1, "an unrelated older census row remains navigation-only");
    const observed = results[0];
    assert.ok(observed);
    assert.equal(observed.repository_id, paymentId);
    assert.equal(observed.status, "unsupported_stack_pending");
    assert.ok(
      observed.issues.some(
        (issue) =>
          issue.path === ".github/workflows/repository-admission.yml" &&
          issue.message.includes("missing"),
      ),
    );
    assert.ok(observed.issues.some((issue) => issue.path === "foundation.config.yaml"));
  }
});

void test("active repositories need local agent navigation before full bootstrap", async () => {
  const older = { ...current, created_at: "2026-01-01T00:00:00Z" };
  const files = new Map<string, string>();
  files.set("AGENTS.md", validAgentInstructions);
  const source = {
    read: async (path: string) => files.get(path),
    workflows: async () => [],
  };
  assert.deepEqual(
    await auditRepositoryBootstrapConfigurations([older], async () => source),
    [],
    "an older repository with valid local entrypoints is not forced through a full architecture retrofit",
  );

  const central = { ...older, full_name: "agent-teams-ai/.github" };
  files.set(
    "AGENTS.md",
    "Read docs/engineering-quality-standard.md#live-update-first-start-here before planning.\n",
  );
  assert.deepEqual(
    await auditRepositoryBootstrapConfigurations([central], async () => source),
    [],
    "the central policy repository may use its relative local standard link",
  );
  files.set("AGENTS.md", "No central standard link.\n");
  const noCentralRoute = await auditRepositoryBootstrapConfigurations([older], async () => source);
  assert.ok(noCentralRoute[0]?.issues.some((issue) => issue.path === "AGENTS.md"));
  files.set("AGENTS.md", "Read " + ENGINEERING_QUALITY_STANDARD + " before planning.\n");
  const noLiveRoute = await auditRepositoryBootstrapConfigurations([older], async () => source);
  assert.ok(
    noLiveRoute[0]?.issues.some(
      (issue) => issue.path === "AGENTS.md" && issue.message.includes("live-update-first"),
    ),
    "older active repositories must keep the live-update-first route visible",
  );
  files.set("AGENTS.md", validAgentInstructions);
  files.set("CLAUDE.md", "Standalone Claude-only instructions.\n");
  const standaloneClaude = await auditRepositoryBootstrapConfigurations(
    [older],
    async () => source,
  );
  assert.ok(standaloneClaude[0]?.issues.some((issue) => issue.path === "CLAUDE.md"));
  files.delete("CLAUDE.md");
  assert.deepEqual(
    await auditRepositoryBootstrapConfigurations([older], async () => source),
    [],
    "modern Claude Code uses AGENTS.md directly when no CLAUDE.md is present",
  );

  files.delete("AGENTS.md");
  const missing = await auditRepositoryBootstrapConfigurations([older], async () => source);
  assert.equal(missing.length, 1);
  assert.equal(missing[0]?.status, "incomplete");
  assert.ok(missing[0]?.issues.some((issue) => issue.path === "AGENTS.md"));

  files.set("AGENTS.md", validAgentInstructions);
  files.set(".github/copilot-instructions.md", "Competing standalone instructions.\n");
  const copilot = await auditRepositoryBootstrapConfigurations([older], async () => source);
  assert.ok(copilot[0]?.issues.some((issue) => issue.path === ".github/copilot-instructions.md"));
});

void test("bootstrap remote reader fails closed for truncated trees and inaccessible repository data", async () => {
  const sha = "1".repeat(40),
    commit = { sha, commit: { tree: { sha } } };
  await assert.rejects(
    loadRemoteBootstrapSource(current, async (endpoint) =>
      endpoint.includes("/commits/") ? commit : { sha, truncated: true, tree: [] },
    ),
    /Complete bounded Git tree/u,
  );
  await assert.rejects(
    auditRepositoryBootstrapConfigurations([current], async () => {
      throw new Error("credential scope unavailable");
    }),
    /credential scope/u,
  );
});

void test("the typed remote reader verifies immutable bytes, regular modes and live repository identity", async () => {
  const revision = "1".repeat(40),
    treeSHA = "2".repeat(40),
    bytes = Buffer.from('\uFEFF{"repositoryAdmission":1}');
  const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
  const commit = { sha: revision, commit: { tree: { sha: treeSHA } } };
  let mode = "100644",
    corrupt = false,
    moved = false;
  const request = async (endpoint: string): Promise<unknown> => {
    if (endpoint.includes("/commits/")) {
      return commit;
    }
    if (endpoint.includes("/git/trees/")) {
      return {
        sha: treeSHA,
        truncated: false,
        tree: [{ path: "package.json", type: "blob", mode, size: bytes.length, sha: blob }],
      };
    }
    if (endpoint.includes("/git/blobs/")) {
      return {
        sha: blob,
        encoding: "base64",
        size: bytes.length,
        content: (corrupt ? Buffer.from("invalid") : bytes).toString("base64"),
      };
    }
    return {
      id: moved ? 2 : current.id,
      full_name: current.full_name,
      default_branch: current.default_branch,
    };
  };
  const source = await loadRemoteBootstrapSource(current, request);
  assert.equal(await source.read("package.json"), bytes.toString());
  assert.equal(
    (await auditRepositoryBootstrapConfigurations([current], async () => source)).length,
    1,
    "Preserving raw BOM bytes must retain the existing explicit JSON opt-in behavior",
  );
  await source.recheck?.();
  moved = true;
  await assert.rejects(
    source.recheck?.() ?? Promise.resolve(),
    /identity or default branch moved/u,
  );
  moved = false;
  mode = "120000";
  const symlink = await loadRemoteBootstrapSource(current, request);
  await assert.rejects(symlink.read("package.json"), /bounded regular Git files/u);
  mode = "100644";
  corrupt = true;
  const mismatch = await loadRemoteBootstrapSource(current, request);
  await assert.rejects(mismatch.read("package.json"), /do not match/u);
});

void test("individual registrations join the retained drift API without hiding other drift or claiming a new census", async () => {
  // The retained untyped entrypoint is a runtime boundary. Read its one export
  // as unknown and compare complete results; do not pretend its body is typed.
  const loaded: unknown = await import(
    new URL("./observe-org-repository-inventory.mjs", import.meta.url).href
  );
  assert.ok(loaded !== null && typeof loaded === "object" && "repositoryInventoryDrift" in loaded);
  const drift = loaded.repositoryInventoryDrift;
  assert.ok(typeof drift === "function");
  const inventory = {
    repositories: [
      {
        repository: current.full_name,
        id: current.id,
        created_at: current.created_at,
        archived: false,
        visibility: "public",
        default_branch: "main",
        is_fork: false,
        fork_parent: null,
      },
    ],
  };
  const policy = {
    repositories: [
      { repository: current.full_name, repository_id: current.id, repository_lifecycle: "active" },
    ],
  };
  const registration = {
    inventory: {
      ...inventory.repositories[0],
      repository: "agent-teams-ai/payments-sdk",
      id: 2,
      created_at: "2026-10-19T19:00:14Z",
    },
    docs_protocol: {
      repository: "agent-teams-ai/payments-sdk",
      repository_id: 2,
      repository_lifecycle: "active",
    },
  };
  const scope = { repositories: [registration] },
    live = { ...current, visibility: "public", fork_parent: null };
  const payment = {
    ...live,
    full_name: registration.inventory.repository,
    id: 2,
    created_at: registration.inventory.created_at,
  };
  const invoke = (values: unknown[]): unknown =>
    Reflect.apply(drift, undefined, [values, inventory, policy, scope]);
  assert.deepEqual(invoke([live, payment]), {
    missingFromSnapshot: [],
    absentFromOrganization: [],
    structuralChanges: [],
    missingClassification: [],
  });
  assert.deepEqual(invoke([live]), {
    missingFromSnapshot: [],
    absentFromOrganization: [payment.full_name],
    structuralChanges: [],
    missingClassification: [],
  });
  assert.deepEqual(
    invoke([
      { ...live, visibility: "private" },
      payment,
      { ...payment, id: 3, full_name: "agent-teams-ai/another" },
    ]),
    {
      missingFromSnapshot: ["agent-teams-ai/another"],
      absentFromOrganization: [],
      structuralChanges: [
        {
          repository: live.full_name,
          field: "visibility",
          expected: "public",
          observed: "private",
        },
      ],
      missingClassification: [
        {
          repository: "agent-teams-ai/another",
          repository_id: 3,
          required_status: "pending_classification",
        },
      ],
    },
  );
  assert.equal(
    inventory.repositories.length,
    1,
    "the historical snapshot is never mutated by projection",
  );
});

void test("remote root lockfiles are bounded by remaining total bytes", async () => {
  const { MAX_FILE_BYTES, MAX_TOTAL_BYTES } = await import("./check-repository-admission.ts");
  const revision = "1".repeat(40),
    treeSHA = "2".repeat(40);
  const bytes = Buffer.alloc(MAX_FILE_BYTES + 1, 97);
  const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
  const tree = ["pnpm-lock.yaml", "bun.lock", "nested/pnpm-lock.yaml", "other"].map((path) => ({
    path,
    type: "blob",
    mode: "100644",
    size: bytes.length,
    sha: blob,
  }));
  let requested = 0;
  const request = async (endpoint: string, maxBuffer?: number): Promise<unknown> => {
    if (endpoint.includes("/commits/")) {
      return { sha: revision, commit: { tree: { sha: treeSHA } } };
    }
    if (endpoint.includes("/git/trees/")) {
      return { sha: treeSHA, truncated: false, tree };
    }
    requested++;
    assert.ok(maxBuffer !== undefined && maxBuffer >= bytes.toString("base64").length);
    return { sha: blob, size: bytes.length, encoding: "base64", content: bytes.toString("base64") };
  };
  const source = await loadRemoteBootstrapSource(current, request);
  for (const path of ["pnpm-lock.yaml", "bun.lock"]) {
    assert.equal((await source.read(path))?.length, bytes.length);
  }
  for (const path of ["nested/pnpm-lock.yaml", "other"]) {
    await assert.rejects(source.read(path), /bounded regular Git files/u);
  }
  assert.equal(requested, 2);
  tree[0]!.size = MAX_TOTAL_BYTES + 1;
  await assert.rejects(
    (await loadRemoteBootstrapSource(current, request)).read("pnpm-lock.yaml"),
    /bounded regular Git files/u,
  );
  tree[0]!.size = MAX_TOTAL_BYTES;
  tree[1]!.size = MAX_TOTAL_BYTES;
  const fullBytes = Buffer.alloc(MAX_TOTAL_BYTES, 97);
  const fullHash = createHash("sha1")
    .update(`blob ${fullBytes.length}\0`)
    .update(fullBytes)
    .digest("hex");
  tree[0]!.sha = fullHash;
  const fullRequest = async (endpoint: string, maxBuffer?: number): Promise<unknown> => {
    if (!endpoint.includes("/git/blobs/")) {
      return request(endpoint, maxBuffer);
    }
    assert.ok(maxBuffer !== undefined && maxBuffer >= fullBytes.toString("base64").length);
    return {
      sha: fullHash,
      size: fullBytes.length,
      encoding: "base64",
      content: fullBytes.toString("base64"),
    };
  };
  const full = await loadRemoteBootstrapSource(current, fullRequest);
  assert.equal((await full.read("pnpm-lock.yaml"))?.length, MAX_TOTAL_BYTES);
  await assert.rejects(full.read("bun.lock"), /bounded regular Git files/u);
});
