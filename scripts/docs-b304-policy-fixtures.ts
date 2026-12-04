import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Ajv2020 } from "ajv/dist/2020.js";
import type { Schema } from "ajv/dist/2020.js";
import {
  B304_POLICY_AUTHORITY_PATH as AUTHORITY,
  B304_POLICY_PROOF_PATHS,
  B304_POLICY_VERIFIER_PATH as VERIFIER,
  b304PolicyDecisionText,
  createB304PolicyTransitionOwner,
} from "./docs-b304-policy-transition.ts";
import type {
  PolicyIncidentAdapters,
  PolicyMapping,
  PolicyPrepareInput,
  PolicySlot,
  PolicyStagingPorts,
  PolicyTargetBinding,
} from "./docs-b304-policy-types.ts";

export const CENTRAL = "agent-teams-ai/.github";
export const SOURCE = "57e3f5b91a9a0699b50d3553009b13112e0b1823";
export const COMMON_REGISTRY_SOURCE = "4c83c7027499226cbc4607232c90b64c24f1414b";
export const CONTROLLER = "a9d0b5edc5a98337276a1f213dc8663fdb295beb";
export const RUNNER = "b30455e32cf5d54ade6d8301637701347e4ce57c";
export const POLICY = "governance/docs-protocol-policy-v2.json";
export const REGISTRY = "governance/docs-qualified-cohorts.json";
export const EXCEPTIONS = "governance/docs-protocol-exceptions.json";
export const LEGACY = "scripts/docs-legacy-admission-recovery.mjs";
export const BASE = "a".repeat(40);
export const HEAD = "b".repeat(40);
export const PROOF_REVISION = "c".repeat(40);
export const VERIFIER_REVISION = "d".repeat(40);
export const SYNTHETIC_CONTROLLER = "e".repeat(40);
export const OPERATION = "f".repeat(40);
export const FIXTURES = new URL("./fixtures/docs-b304-policy-transition/", import.meta.url);
const ROOT = new URL("../", import.meta.url);
const gitCache = new Map<string, Buffer>();

function isMapping(value: unknown): value is PolicyMapping {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
export function object(value: unknown): PolicyMapping {
  assert.ok(isMapping(value));
  return value;
}
export function rows(value: unknown): unknown[] {
  assert.ok(Array.isArray(value));
  return value;
}
export function string(value: unknown): string {
  assert.ok(typeof value === "string");
  return value;
}
export function integer(value: unknown): number {
  assert.ok(typeof value === "number" && Number.isSafeInteger(value));
  return value;
}
export function encode(value: unknown): Buffer {
  return Buffer.from(JSON.stringify(value, null, 2) + "\n");
}
export function parse(bytes: Buffer): PolicyMapping {
  return object(JSON.parse(bytes.toString("utf8")) as unknown);
}
export function blob(bytes: Buffer): string {
  return createHash("sha1")
    .update("blob " + bytes.length + "\0")
    .update(bytes)
    .digest("hex");
}
export function digest(bytes: Buffer): string {
  return "sha256:" + createHash("sha256").update(bytes).digest("hex");
}
export function git(path: string, revision = SOURCE): Buffer {
  const key = revision + ":" + path;
  let bytes = gitCache.get(key);
  if (bytes === undefined) {
    bytes = execFileSync("git", ["show", key], { cwd: ROOT, maxBuffer: 8 * 1024 * 1024 });
    gitCache.set(key, bytes);
  }
  return Buffer.from(bytes);
}
export function retained(name: string): Buffer {
  const manifest = parse(readFileSync(new URL("capture-manifest.json", FIXTURES)));
  const entry = rows(manifest["files"])
    .map(object)
    .find((row) => row["path"] === name);
  assert.ok(entry);
  const compressed = readFileSync(new URL(name, FIXTURES));
  assert.equal(digest(compressed), "sha256:" + string(entry["gzip_sha256"]));
  const bytes = gunzipSync(compressed);
  assert.equal(bytes.length, entry["bytes"]);
  assert.equal(digest(bytes), "sha256:" + string(entry["sha256"]));
  return bytes;
}
const cohortOwner = object(await import(new URL("./docs-cohort-policy.mjs", import.meta.url).href));
export async function invoke(
  owner: PolicyMapping,
  name: string,
  ...args: unknown[]
): Promise<unknown> {
  const callable = owner[name];
  assert.ok(typeof callable === "function");
  const result: unknown = await Reflect.apply(callable, undefined, args);
  return result;
}
function cohortHash(name: string, value: unknown): string {
  const callable = cohortOwner[name];
  assert.ok(typeof callable === "function");
  const result: unknown = Reflect.apply(callable, undefined, [value]);
  return string(result);
}
function schema(value: unknown): Schema {
  return typeof value === "boolean" ? value : object(value);
}
const validators = new Map<string, ReturnType<Ajv2020["compile"]>>();
export function parserErrors(value: unknown, name: "policy" | "registry"): unknown[] {
  let validate = validators.get(name);
  if (validate === undefined) {
    const path = name === "policy" ? POLICY : REGISTRY;
    validate = new Ajv2020({ allErrors: true, strict: true }).compile(
      schema(parse(git(path.replace(".json", ".schema.json"), RUNNER))),
    );
    validators.set(name, validate);
  }
  const result: unknown = validate(value);
  assert.equal(typeof result, "boolean", "Frozen fixture schemas must validate synchronously");
  return structuredClone(validate.errors ?? []);
}
export function parserMessage(errors: unknown[]): string {
  return (
    "DOCS_GATE_POLICY_REJECTED: Central Docs policy schema validation failed: " +
    errors
      .map((error) => {
        const row = object(error);
        return string(row["instancePath"]) + " " + string(row["message"]);
      })
      .join("; ")
  );
}

// Authority, target and Central operation values below are explicitly synthetic.
// The common ID is structural test input, not the real Dec3 record/event or qualification.
// Nov28 timestamps deliberately retain compatibility with genuine historical provider captures.
// The original provider captures are independent immutable test inputs.
function syntheticTarget(registry: PolicyMapping): PolicyTargetBinding {
  const original = rows(registry["cohorts"])
    .map(object)
    .find((row) => row["cohort_id"] === "docs-2026-11-28-stable36");
  assert.ok(original);
  const publication = rows(registry["events"])
    .map(object)
    .find(
      (row) =>
        row["cohort_id"] === original["cohort_id"] && row["state"] === "PUBLISHED_UNQUALIFIED",
    );
  assert.ok(publication);
  const cohort = structuredClone(original);
  cohort["cohort_id"] = "docs-2026-12-03-managed-recovery-v3";
  cohort["canary_repositories"] = [
    { repository: "agent-teams-ai/agent-runtime", repository_id: 1314129620 },
    { repository: "agent-teams-ai/agent-teams-token", repository_id: 1348461381 },
    { repository: "agent-teams-ai/extension-foundation", repository_id: 1333298097 },
    { repository: "agent-teams-ai/agent-teams-orchestrator", repository_id: 1310245598 },
    { repository: "agent-teams-ai/agent-teams-platform", repository_id: 1319378484 },
  ];
  cohort["evidence_references"] = [
    "governance/evidence/docs-cohorts/synthetic-common-five-unit-only/qualification.json",
  ];
  cohort["candidate_digest"] = digest(Buffer.from("synthetic candidate, not a published package"));
  cohort["record_digest"] = cohortHash("cohortRecordDigest", cohort);
  rows(registry["cohorts"]).push(cohort);
  let qualified: PolicyMapping | undefined;
  for (const state of ["PUBLISHED_UNQUALIFIED", "VERIFIED", "QUALIFIED"]) {
    const events = rows(registry["events"]),
      previous = object(events.at(-1));
    const event = {
      sequence: integer(previous["sequence"]) + 1,
      cohort_id: cohort["cohort_id"],
      state,
      effective_at:
        state === "PUBLISHED_UNQUALIFIED"
          ? string(publication["effective_at"])
          : "2026-11-28T21:00:00Z",
      support_until: null,
      evidence_references: cohort["evidence_references"],
      canary_evidence: [],
      previous_event_digest: previous["event_digest"],
      event_digest: "",
    };
    event.event_digest = cohortHash("cohortEventDigest", event);
    events.push(event);
    qualified = event;
  }
  assert.ok(qualified);
  return { cohort, qualified_event: qualified };
}
export const AFTER_COORDINATES = {
  profile_schema_version: 4,
  cohort_schema_version: 3,
  managed_state_schema_version: 3,
  receipt_schema_version: 1,
  execution_envelope_schema_version: 1,
  evidence_class: "cohort-v3-supporting-canary",
};
export function rowFor(policy: PolicyMapping, id: number): PolicyMapping {
  const result = rows(policy["repositories"])
    .map(object)
    .find((row) => row["repository_id"] === id);
  assert.ok(result);
  return result;
}
function selected(before: Buffer, id: number, binding: PolicyTargetBinding): Buffer {
  const after = parse(before);
  Object.assign(
    rowFor(after, id),
    id === 1310245598
      ? { desired_cohort_id: binding.cohort["cohort_id"] }
      : {
          desired_cohort_id: binding.cohort["cohort_id"],
          desired_cohort_generation: 3,
          cohort_binding_status: "rollout_pending",
          v3_qualification_coordinates: AFTER_COORDINATES,
        },
  );
  return encode(after);
}
export function leaves(files: Map<string, Buffer>): Buffer {
  const directories = new Set<string>();
  for (const path of files.keys()) {
    const parts = path.split("/");
    for (let size = 1; size < parts.length; size++) {
      directories.add(parts.slice(0, size).join("/"));
    }
  }
  return Buffer.from(
    [
      ...[...directories]
        .toSorted()
        .map((path) => "040000 tree " + blob(Buffer.from(path)) + "\t" + path + "\0"),
      ...[...files]
        .toSorted(([a], [b]) => a.localeCompare(b))
        .map(([path, bytes]) => "100644 blob " + blob(bytes) + "\t" + path + "\0"),
    ].join(""),
  );
}

// These EF/ORCH unit inputs are deliberately synthetic transformations of the
// retained Token capture. They are not consumer provider evidence or an
// operational incident proof. Original capture and log bytes remain immutable.
function syntheticConsumerValue(
  value: unknown,
  originalHead: string,
  slot: "ef" | "orch" | "platform",
): unknown {
  const repository =
    slot === "ef"
      ? "agent-teams-ai/extension-foundation"
      : slot === "orch"
        ? "agent-teams-ai/agent-teams-orchestrator"
        : "agent-teams-ai/agent-teams-platform";
  const id = slot === "ef" ? 1333298097 : slot === "orch" ? 1310245598 : 1319378484;
  const head = (slot === "ef" ? "6" : slot === "orch" ? "8" : "5").repeat(40);
  if (typeof value === "string") {
    return value
      .replaceAll("agent-teams-ai/agent-teams-token", repository)
      .replaceAll("1348461381", String(id))
      .replaceAll(originalHead, head);
  }
  if (typeof value === "number") {
    return value === 1348461381 ? id : value;
  }
  if (Array.isArray(value)) {
    return value.map((entry: unknown) => syntheticConsumerValue(entry, originalHead, slot));
  }
  if (isMapping(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        key,
        syntheticConsumerValue(entry, originalHead, slot),
      ]),
    );
  }
  return value;
}

export function fixture(slot: PolicySlot = "runtime") {
  const captureSlot = slot === "runtime" ? "runtime" : "token";
  const retainedCapture = {
    source: parse(retained(captureSlot + "-source-files.json.gz")),
    provider: parse(retained(captureSlot + "-provider.json.gz")),
    jobs: parse(retained(captureSlot + "-jobs.json.gz")),
  };
  const originalHead = string(retainedCapture.source["head"]);
  const inputs =
    slot === "ef" || slot === "orch" || slot === "platform"
      ? object(syntheticConsumerValue(retainedCapture, originalHead, slot))
      : retainedCapture;
  const source = object(inputs["source"]),
    provider = object(inputs["provider"]);
  if (slot === "ef" || slot === "orch" || slot === "platform") {
    source["tree"] = (slot === "ef" ? "7" : "9").repeat(40);
    for (const kind of ["files", "extra_files"]) {
      for (const file of rows(source[kind]).map(object)) {
        file["blob"] = blob(Buffer.from(string(file["content"])));
      }
    }
  }
  const nightlyProvider =
    slot === "runtime" ? parse(retained("runtime-nightly-provider.json.gz")) : null;
  const native = {
    run: object(provider["run"]),
    attempt: object(provider["attempt"]),
    checks: rows(object(provider["checks"])["check_runs"]).map(object),
    jobs: rows(object(inputs["jobs"])["jobs"]).map(object),
    nightly:
      nightlyProvider === null
        ? null
        : {
            run: object(nightlyProvider["run"]),
            attempt: object(nightlyProvider["attempt"]),
            jobs: rows(object(nightlyProvider["jobs"])["jobs"]).map(object),
          },
  };
  const sourceFiles = new Map<string, Buffer>();
  const allSourceFiles = new Map<string, Buffer>();
  for (const kind of ["files", "extra_files"]) {
    for (const raw of rows(source[kind])) {
      const value = object(raw),
        bytes = Buffer.from(string(value["content"]));
      assert.equal(blob(bytes), value["blob"]);
      allSourceFiles.set(string(value["path"]), bytes);
      if (kind === "files") {
        sourceFiles.set(string(value["path"]), bytes);
      }
    }
  }
  const repository = string(source["repository"]),
    head = string(source["head"]);
  const id =
    slot === "runtime"
      ? 1314129620
      : slot === "token"
        ? 1348461381
        : slot === "ef"
          ? 1333298097
          : slot === "orch"
            ? 1310245598
            : 1319378484;
  const registry = parse(git(REGISTRY)),
    binding = syntheticTarget(registry);
  const before = git(POLICY),
    exceptions = git(EXCEPTIONS);
  const verifierBytes = readFileSync(new URL("./docs-b304-policy-transition.ts", import.meta.url));
  const state = {
    now: slot === "orch" || slot === "ef" ? "2026-11-29T23:00:00Z" : "2026-11-28T22:00:00Z",
    sourceHead: head,
    centralHead: BASE,
    ancestor: true,
    controllerReads: 0,
    permission: "admin",
    calls: [] as string[],
    during: async (_event: string): Promise<void> => {},
  };
  const logs = new Map<number, Buffer>();
  const roles = new Map<string, string>([
    ["trusted-authorize", "authorize"],
    ["trusted-qualification", "qualification"],
    ["docs-protocol-check", "aggregate"],
  ]);
  function retainedExecutionProof(
    captured: { run: PolicyMapping; attempt: PolicyMapping; jobs: PolicyMapping[] },
    prefix: string,
  ): PolicyMapping {
    const path = string(captured.run["path"]),
      caller = allSourceFiles.get(path);
    assert.ok(caller);
    const logRows: PolicyMapping[] = [];
    for (const job of captured.jobs) {
      const role = string(job["name"]).startsWith("docs-protocol / ")
        ? string(job["name"]).split(" / ").at(-1)
        : undefined;
      const suffix = role === undefined ? undefined : roles.get(role);
      if (suffix === undefined) {
        continue;
      }
      const capturedBytes = retained(prefix + "-" + suffix + ".log.gz");
      const bytes =
        slot === "ef" || slot === "orch" || slot === "platform"
          ? Buffer.from(
              string(syntheticConsumerValue(capturedBytes.toString("utf8"), originalHead, slot)),
            )
          : capturedBytes;
      const jobId = integer(job["id"]);
      logs.set(jobId, bytes);
      logRows.push({ role, job_id: jobId, bytes: bytes.length, digest: digest(bytes) });
    }
    const coordinate = (file: string, revision: string) => ({
      revision,
      path: file,
      blob: blob(git(file, revision)),
    });
    return {
      caller: { path, blob: blob(caller) },
      central_inputs: {
        policy: coordinate(POLICY, CONTROLLER),
        registry: coordinate(REGISTRY, CONTROLLER),
        policy_schema: coordinate(POLICY.replace(".json", ".schema.json"), RUNNER),
        registry_schema: coordinate(REGISTRY.replace(".json", ".schema.json"), RUNNER),
      },
      run: structuredClone(captured.run),
      attempt: structuredClone(captured.attempt),
      jobs: structuredClone(captured.jobs),
      parser_errors: {
        policy: parserErrors(parse(git(POLICY, CONTROLLER)), "policy"),
        registry: parserErrors(parse(git(REGISTRY, CONTROLLER)), "registry"),
      },
      logs: logRows,
    };
  }
  const incident = {
    repository,
    repository_id: id,
    source_head: head,
    source_tree: string(source["tree"]),
    runner_revision: RUNNER,
  };
  const proof: PolicyMapping = {
    schema_version: 1,
    source: structuredClone(incident),
    source_files: [...sourceFiles].map(([path, bytes]) => ({ path, blob: blob(bytes) })),
    checks: structuredClone(native.checks),
    executions: {
      dedicated_push: retainedExecutionProof(native, captureSlot),
      runtime_nightly:
        native.nightly === null ? null : retainedExecutionProof(native.nightly, "runtime-nightly"),
    },
  };
  const execution = {
    controller: { repository: CENTRAL, repository_id: 1316243981 },
    pull_number: 900001,
    pull_id: 900002,
    head_ref: "synthetic-b304-policy-" + slot,
    run_id: 900003,
    run_attempt: 1,
    base: BASE,
    head: HEAD,
    execution_base: BASE,
    changed_files: [POLICY],
  };
  const record: PolicyMapping = {
    id: "synthetic-b304-policy-" + slot,
    state: "active",
    valid_from: slot === "orch" || slot === "ef" ? "2026-11-29T22:50:00Z" : "2026-11-28T21:00:00Z",
    expires_at: slot === "orch" || slot === "ef" ? "2026-11-30T22:50:00Z" : "2026-11-29T21:00:00Z",
    controller: execution.controller,
    pull_number: execution.pull_number,
    pull_id: execution.pull_id,
    head_ref: execution.head_ref,
    operation: {
      kind: "selection",
      repository_id: id,
      before_policy_blob: blob(before),
      after_policy_blob: blob(selected(before, id, binding)),
      registry_blob: blob(encode(registry)),
      exceptions_blob: blob(exceptions),
      target: binding,
    },
    incident,
    proof: {
      revision: PROOF_REVISION,
      path: B304_POLICY_PROOF_PATHS[slot],
      blob: blob(encode(proof)),
    },
    verifier_source: { revision: VERIFIER_REVISION, path: VERIFIER, blob: blob(verifierBytes) },
    owner_decision: {
      comment_id: 900004,
      actor_id: 900005,
      actor_login: "synthetic-owner",
      body_digest: digest(Buffer.from("not yet synchronized")),
    },
  };
  const authority: PolicyMapping = {
    schema_version: 1,
    runtime: null,
    token: null,
    ef: null,
    orch: null,
    platform: null,
  };
  authority[slot] = record;
  const comment: PolicyMapping = {};
  const overrides = new Map<string, Buffer | null>();
  const base = new Map<string, Buffer>([
    [POLICY, before],
    [REGISTRY, encode(registry)],
    [EXCEPTIONS, exceptions],
    [VERIFIER, verifierBytes],
    [LEGACY, git(LEGACY)],
    ["scripts/unchanged.ts", Buffer.from("export const retained = true;\n")],
  ]);
  const headFiles = new Map(base);
  headFiles.set(POLICY, selected(before, id, binding));
  async function event(name: string): Promise<void> {
    state.calls.push(name);
    await state.during(name);
  }
  const readBaseFile = async (path: string, revision: string): Promise<Buffer | null> => {
    await event("read:" + revision + ":" + path);
    const key = revision + ":" + path;
    if (overrides.has(key)) {
      return overrides.get(key) ?? null;
    }
    if (revision === BASE) {
      if (path === AUTHORITY || path === B304_POLICY_PROOF_PATHS[slot]) {
        return base.get(path) ?? null;
      }
      return base.get(path) ?? git(path);
    }
    if (revision === HEAD || revision === OPERATION) {
      return headFiles.get(path) ?? null;
    }
    if (revision === PROOF_REVISION && path === B304_POLICY_PROOF_PATHS[slot]) {
      return encode(proof);
    }
    if (revision === VERIFIER_REVISION && path === VERIFIER) {
      return Buffer.from(verifierBytes);
    }
    return git(path, revision);
  };
  const input: PolicyPrepareInput = {
    execution,
    readBaseFile,
    verifyController: async (value) => {
      await event("controller");
      state.controllerReads += 1;
      assert.deepEqual(value, execution);
      assert.equal(state.centralHead, BASE);
      return value;
    },
    asOf: state.now,
    basePolicyBytes: before,
    proposedPolicyBytes: selected(before, id, binding),
    registryBytes: encode(registry),
    exceptionsBytes: exceptions,
  };
  function nativeRun(runId: number) {
    if (native.run["id"] === runId) {
      return native;
    }
    assert.ok(native.nightly && native.nightly.run["id"] === runId);
    return native.nightly;
  }
  const adapters: PolicyIncidentAdapters = {
    currentTime: async () => {
      await event("clock");
      return state.now;
    },
    getRepository: async (repo) => {
      await event("repository");
      assert.equal(repo, repository);
      return {
        id,
        full_name: repository,
        default_branch: "main",
        archived: false,
        disabled: false,
      };
    },
    getDefaultBranchHead: async (repo, branch) => {
      await event("head");
      assert.equal(repo, repository);
      assert.equal(branch, "main");
      return state.sourceHead;
    },
    isCommitAncestor: async () => {
      await event("ancestor");
      return state.ancestor;
    },
    getCheckRuns: async () => {
      await event("checks");
      return structuredClone(native.checks);
    },
    getWorkflowRun: async (_repo, run) => {
      await event("run:" + run);
      return structuredClone(nativeRun(run).run);
    },
    getWorkflowRunAttempt: async (_repo, run, attempt) => {
      await event("attempt:" + run);
      assert.equal(attempt, nativeRun(run).attempt["run_attempt"]);
      return structuredClone(nativeRun(run).attempt);
    },
    getWorkflowJobs: async (_repo, run, attempt) => {
      await event("jobs:" + run);
      assert.equal(attempt, nativeRun(run).attempt["run_attempt"]);
      return structuredClone(nativeRun(run).jobs);
    },
    getJobLog: async (_repo, job) => {
      await event("log:" + job);
      const bytes = logs.get(job);
      assert.ok(bytes);
      return Buffer.from(bytes);
    },
    readGitFile: async (repo, path, revision) => {
      await event("file:" + path);
      if (repo === CENTRAL) {
        return readBaseFile(path, revision);
      }
      assert.equal(repo, repository);
      const historical = object(rowFor(parse(before), id)["observed_default_branch_evidence"]);
      assert.ok([state.sourceHead, historical["revision"]].includes(revision));
      const key = repository + ":" + revision + ":" + path;
      if (overrides.has(key)) {
        return overrides.get(key) ?? null;
      }
      return allSourceFiles.get(path) ?? null;
    },
    getDecisionComment: async () => {
      await event("decision");
      return structuredClone(comment);
    },
    getCollaboratorPermission: async () => {
      await event("permission");
      return { permission: state.permission, user: { id: 900005, login: "synthetic-owner" } };
    },
    getCommit: async (repo, revision) => {
      await event("commit");
      assert.equal(repo, repository);
      assert.equal(revision, head);
      return { sha: head, tree: { sha: incident.source_tree } };
    },
  };
  const sync = () => {
    object(record["proof"])["blob"] = blob(encode(proof));
    const body = b304PolicyDecisionText(record);
    object(record["owner_decision"])["body_digest"] = digest(Buffer.from(body));
    Object.assign(comment, {
      id: 900004,
      body,
      issue_url: "https://api.github.com/repos/" + CENTRAL + "/issues/900001",
      user: { id: 900005, login: "synthetic-owner", type: "User" },
    });
    base.set(AUTHORITY, encode(authority));
  };
  sync();
  const owner = createB304PolicyTransitionOwner(binding);
  return {
    slot,
    providerEvidence:
      slot === "ef"
        ? "synthetic-token-to-ef-unit-fixture"
        : slot === "orch"
          ? "synthetic-token-to-orch-unit-fixture"
          : slot === "platform"
            ? "synthetic-token-to-platform-unit-fixture"
            : "retained-provider-capture",
    source,
    sourceFiles,
    allSourceFiles,
    native,
    registry,
    binding,
    logs,
    proof,
    record,
    authority,
    comment,
    execution,
    input,
    adapters,
    state,
    overrides,
    base,
    headFiles,
    sync,
    owner,
    entry: rowFor(parse(input.proposedPolicyBytes), id),
    head,
    repository,
    id,
    setAuthority: (value: unknown) => base.set(AUTHORITY, encode(value)),
  };
}
export type Fixture = ReturnType<typeof fixture>;

export function executionProof(
  f: Fixture,
  slot: "dedicated_push" | "runtime_nightly" = "dedicated_push",
): PolicyMapping {
  return object(object(f.proof["executions"])[slot]);
}
export async function verified(f: Fixture) {
  const capability = await f.owner.prepare(f.input);
  assert.ok(capability);
  const pending = await capability.verify(f.entry, f.head, f.adapters);
  return { capability, pending };
}

// Synthetic later policy and matching synthetic log bindings exercise observed3
// replay. Original provider captures and log files are never overwritten.
export function replaceBefore(f: Fixture, before: Buffer): void {
  const after = selected(before, f.id, f.binding);
  f.base.set(POLICY, before);
  f.headFiles.set(POLICY, after);
  f.input = { ...f.input, basePolicyBytes: before, proposedPolicyBytes: after };
  f.entry = rowFor(parse(after), f.id);
  Object.assign(object(f.record["operation"]), {
    before_policy_blob: blob(before),
    after_policy_blob: blob(after),
  });
  for (const raw of Object.values(object(f.proof["executions"]))) {
    if (raw === null) {
      continue;
    }
    const execution = object(raw),
      inputs = object(execution["central_inputs"]);
    const policy = object(inputs["policy"]),
      registry = object(inputs["registry"]);
    const oldRevision = string(policy["revision"]);
    const errors = object(execution["parser_errors"]),
      oldMessage = parserMessage(rows(errors["policy"]));
    errors["policy"] = parserErrors(parse(before), "policy");
    policy["revision"] = SYNTHETIC_CONTROLLER;
    policy["blob"] = blob(before);
    registry["revision"] = SYNTHETIC_CONTROLLER;
    f.overrides.set(SYNTHETIC_CONTROLLER + ":" + POLICY, before);
    f.overrides.set(SYNTHETIC_CONTROLLER + ":" + REGISTRY, git(REGISTRY, CONTROLLER));
    for (const log of rows(execution["logs"]).map(object)) {
      if (log["role"] !== "trusted-authorize") {
        continue;
      }
      const job = integer(log["job_id"]),
        bytes = f.logs.get(job);
      assert.ok(bytes);
      const text = bytes.toString("utf8");
      assert.equal(text.split(oldMessage).length, 2);
      const changed = Buffer.from(
        text
          .replace(oldMessage, parserMessage(rows(errors["policy"])))
          .replace(
            "CONTROLLER_SNAPSHOT_SHA: " + oldRevision,
            "CONTROLLER_SNAPSHOT_SHA: " + SYNTHETIC_CONTROLLER,
          ),
      );
      f.logs.set(job, changed);
      log["bytes"] = changed.length;
      log["digest"] = digest(changed);
    }
  }
  f.sync();
}
export function completeRow(row: PolicyMapping, binding: PolicyTargetBinding): void {
  const versions: PolicyMapping = {};
  for (const [key, name] of [
    ["repository_mutation", "@agent-teams/repository-mutation"],
    ["document_authoring", "@agent-teams/document-authoring"],
    ["docs_protocol", "@agent-teams/docs-protocol"],
    ["docs_protocol_agent_teams", "@agent-teams/docs-protocol-agent-teams"],
    ["engineering_foundation", "@agent-teams/engineering-foundation"],
  ] as const) {
    const pkg = rows(binding.cohort["packages"])
      .map(object)
      .find((entry) => entry["name"] === name);
    assert.ok(pkg);
    versions[key] = pkg["version"];
  }
  Object.assign(row, {
    desired_cohort_id: binding.cohort["cohort_id"],
    observed_cohort_id: binding.cohort["cohort_id"],
    desired_cohort_generation: 3,
    observed_cohort_generation: 3,
    cohort_binding_status: "bound",
    observed_cohort_record_digest: binding.cohort["record_digest"],
    observed_cohort_event_digest: binding.qualified_event["event_digest"],
    exact_cohort_v2_packages: versions,
    exact_package_version: versions["docs_protocol"],
    exact_foundation_version: versions["engineering_foundation"],
    reusable_workflow_revision: object(binding.cohort["reusable_workflow"])["revision"],
    v3_qualification_coordinates: AFTER_COORDINATES,
  });
}
export function completeOrchestrator(f: Fixture): void {
  const before = parse(f.input.basePolicyBytes),
    row = rowFor(before, 1310245598);
  const cohort = rows(f.registry["cohorts"])
    .map(object)
    .find((value) => value["cohort_id"] === row["desired_cohort_id"]);
  const event = rows(f.registry["events"])
    .map(object)
    .find(
      (value) => value["cohort_id"] === row["desired_cohort_id"] && value["state"] === "QUALIFIED",
    );
  assert.ok(cohort && event);
  completeRow(row, { cohort, qualified_event: event });
  replaceBefore(f, encode(before));
}

export function staging(f: Fixture, mode: "archive" | "stage" = "stage") {
  const file = mode === "archive" ? B304_POLICY_PROOF_PATHS[f.slot] : AUTHORITY;
  const candidate = mode === "archive" ? encode(f.proof) : encode(f.authority);
  const originalBase = new Map(f.base),
    stagedHead = new Map(f.base);
  originalBase.set(
    AUTHORITY,
    encode({ schema_version: 1, runtime: null, token: null, ef: null, orch: null, platform: null }),
  );
  stagedHead.set(AUTHORITY, originalBase.get(AUTHORITY) ?? Buffer.alloc(0));
  stagedHead.set(file, candidate);
  const operationFiles = new Map(originalBase);
  operationFiles.set(POLICY, f.input.proposedPolicyBytes);
  const execution = {
    ...f.execution,
    pull_number: 900011,
    pull_id: 900012,
    head_ref: "synthetic-staging",
    changed_files: [file],
  };
  const identity = { id: 1316243981, full_name: CENTRAL };
  const owner = { id: 900005, login: "synthetic-owner", type: "User" };
  const operationPull = {
    id: 900002,
    number: 900001,
    state: "open",
    merged: false,
    commits: 1,
    changed_files: 1,
    updated_at: "2026-11-28T21:30:00Z",
    user: owner,
    base: { repo: identity, ref: "main", sha: BASE },
    head: { repo: identity, ref: f.execution.head_ref, sha: OPERATION },
  };
  const stagingPull = {
    ...structuredClone(operationPull),
    id: 900012,
    number: 900011,
    head: { repo: identity, ref: "synthetic-staging", sha: HEAD },
  };
  const state = {
    originalBase,
    stagedHead,
    candidate,
    operationPull,
    operationFiles,
    stagingPull,
    mutateTree: (_revision: string, bytes: Buffer): Buffer => bytes,
  };
  const ports: PolicyStagingPorts = {
    readBaseFile: async (path, revision) => {
      if (revision === BASE && originalBase.has(path)) {
        return originalBase.get(path) ?? null;
      }
      if (revision === HEAD) {
        return stagedHead.get(path) ?? null;
      }
      if (revision === OPERATION) {
        return operationFiles.get(path) ?? null;
      }
      return f.input.readBaseFile(path, revision);
    },
    readTree: async (revision) => {
      assert.ok([BASE, HEAD, OPERATION].includes(revision));
      return state.mutateTree(
        revision,
        leaves(revision === BASE ? originalBase : revision === HEAD ? stagedHead : operationFiles),
      );
    },
    isAncestor: async () => f.state.ancestor,
    readApi: async (path) => {
      if (path === "repos/" + CENTRAL + "/pulls/900001") {
        return structuredClone(operationPull);
      }
      if (path === "repos/" + CENTRAL + "/pulls/900011") {
        return structuredClone(stagingPull);
      }
      if (path === "repos/" + CENTRAL) {
        return { ...identity, default_branch: "main", archived: false, disabled: false };
      }
      if (path === "repos/" + CENTRAL + "/branches/main") {
        return { commit: { sha: f.state.centralHead } };
      }
      throw new Error("Unexpected staging API read: " + path);
    },
    verifyController: async (value) => {
      f.state.controllerReads += 1;
      await f.state.during("staging-controller");
      assert.deepEqual(value, execution);
      assert.equal(f.state.centralHead, BASE);
      return value;
    },
    incident: f.adapters,
  };
  return {
    state,
    execution,
    ports,
    run: () => f.owner.stage(mode, execution, state.candidate, ports),
  };
}
