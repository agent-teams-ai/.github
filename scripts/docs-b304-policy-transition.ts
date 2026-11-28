import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { lstat, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual, promisify } from "node:util";
import { parseDocument } from "yaml";
import type {
  PolicyAuthorization, PolicyAuthority, PolicyCoordinate, PolicyExecution,
  PolicyIncidentAdapters, PolicyMapping, PolicyOwner, PolicyPending,
  PolicyPrepareInput, PolicyProof, PolicyRecovery, PolicySlot,
  PolicyStagingPorts, PolicyTargetBinding,
} from "./docs-b304-policy-types.ts";

export const B304_POLICY_AUTHORITY_PATH = "governance/docs-b304-policy-transition.json";
export const B304_POLICY_PROOF_PATHS = Object.freeze({
  runtime: "governance/evidence/docs-b304-policy-transition/runtime.json",
  token: "governance/evidence/docs-b304-policy-transition/token.json",
});
export const B304_POLICY_VERIFIER_PATH = "scripts/docs-b304-policy-transition.ts";
// Binding is a reviewed source change after real publication/qualification.
// No production entrypoint accepts a target from head data, CLI or environment.
export const B304_POLICY_BOUND_TARGET: PolicyTargetBinding | null = null;

const CENTRAL = "agent-teams-ai/.github";
const CONTROLLER = Object.freeze({ repository: CENTRAL, repository_id: 1316243981 });
const RUNNER = "b30455e32cf5d54ade6d8301637701347e4ce57c";
const SOURCE_COHORT = "docs-2026-10-03-stable31";
const POLICY = "governance/docs-protocol-policy-v2.json";
const REGISTRY = "governance/docs-qualified-cohorts.json";
const EXCEPTIONS = "governance/docs-protocol-exceptions.json";
const LEGACY = "scripts/docs-legacy-admission-recovery.mjs";
const LEGACY_BLOB = "e35fa1a316a447d10a8f5c2b8734eff474863f85";
const MAX_BYTES = 1024 * 1024;
const SHA = /^(?!0{40}$)[0-9a-f]{40}$/u;
const DIGEST = /^sha256:[0-9a-f]{64}$/u;
const SOURCES = Object.freeze({
  runtime: { repository: "agent-teams-ai/agent-runtime", repository_id: 1314129620 },
  token: { repository: "agent-teams-ai/agent-teams-token", repository_id: 1348461381 },
});
const SOURCE_FILES = Object.freeze([
  ".github/workflows/docs-protocol.yml",
  "architecture/foundation/docs-consumer-integration.json",
  "architecture/foundation/docs-protocol-managed-state.json",
]);
const BEFORE_COORDINATES = Object.freeze({ profile_schema_version: 3, cohort_schema_version: 2,
  managed_state_schema_version: 2, receipt_schema_version: 3,
  execution_envelope_schema_version: 1, evidence_class: "cohort-v2-supporting-canary" });
const AFTER_COORDINATES = Object.freeze({ profile_schema_version: 4, cohort_schema_version: 3,
  managed_state_schema_version: 3, receipt_schema_version: 1,
  execution_envelope_schema_version: 1, evidence_class: "cohort-v3-supporting-canary" });
const execute = promisify(execFile);
const legacyOwner: unknown = await import(new URL("./docs-legacy-admission-recovery.mjs", import.meta.url).href);

function need(condition: unknown, message: string): asserts condition {
  assert.ok(condition, "B304 policy transition: " + message);
}
function mapping(value: unknown): value is PolicyMapping {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function object(value: unknown): PolicyMapping {
  need(mapping(value), "object required");
  return value;
}
function array(value: unknown): unknown[] {
  need(Array.isArray(value), "array required");
  return value;
}
function text(value: unknown): string {
  need(typeof value === "string" && value.length > 0, "nonempty string required");
  return value;
}
function positive(value: unknown): number {
  need(typeof value === "number" && Number.isSafeInteger(value) && value > 0, "positive integer required");
  return value;
}
function sha(value: unknown): string {
  need(typeof value === "string" && SHA.test(value), "exact Git SHA required");
  return value;
}
function equal(actual: unknown, expected: unknown, label: string): void {
  need(isDeepStrictEqual(actual, expected), label);
}
function closed(value: unknown, keys: string): PolicyMapping {
  const result = object(value);
  equal(Object.keys(result).toSorted(), keys.split(" ").toSorted(), "closed fields: " + keys);
  return result;
}
function parse(bytes: Buffer, limit = 8 * MAX_BYTES): unknown {
  need(Buffer.isBuffer(bytes) && bytes.length > 0 && bytes.length <= limit, "bounded JSON bytes");
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  need(parseDocument(source, { uniqueKeys: true }).errors.length === 0, "duplicate/malformed JSON keys");
  const result: unknown = JSON.parse(source);
  return result;
}
function invoke(owner: unknown, name: string, args: unknown[]): unknown {
  const callable = object(owner)[name];
  need(typeof callable === "function", "missing existing owner " + name);
  const result: unknown = Reflect.apply(callable, undefined, args);
  return result;
}
function blob(bytes: Buffer): string {
  return sha(invoke(legacyOwner, "recoveryBlob", [bytes]));
}
function digest(bytes: Buffer): string {
  const result = text(invoke(legacyOwner, "recoveryDigest", [bytes]));
  need(DIGEST.test(result), "canonical digest");
  return result;
}
function time(value: unknown): number {
  const valueText = text(value);
  need(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/u.test(valueText), "exact UTC time");
  const result = Date.parse(valueText);
  need(Number.isFinite(result) && new Date(result).toISOString() === valueText.replace("Z", ".000Z"), "valid UTC time");
  return result;
}
function slotFor(id: unknown): PolicySlot {
  if (id === SOURCES.runtime.repository_id) return "runtime";
  need(id === SOURCES.token.repository_id, "only Runtime and Token are covered");
  return "token";
}
function coordinate(value: unknown): asserts value is PolicyCoordinate {
  const v = closed(value, "revision path blob");
  sha(v["revision"]); sha(v["blob"]);
  const path = text(v["path"]);
  need(/^[a-zA-Z0-9_./-]+$/u.test(path) && path.split("/").every((part) => part && part !== "." && part !== ".."), "canonical coordinate path");
}
function execution(value: unknown, file: string): PolicyExecution {
  const v = closed(value, "controller pull_number pull_id head_ref run_id run_attempt base head execution_base changed_files");
  equal(v["controller"], CONTROLLER, "exact Central identity");
  equal(v["changed_files"], [file], "exact one-file execution");
  for (const key of ["pull_number", "pull_id", "run_id", "run_attempt"]) positive(v[key]);
  text(v["head_ref"]); sha(v["base"]); sha(v["head"]);
  need(v["base"] !== v["head"] && v["execution_base"] === v["base"], "base-owned execution");
  return { controller: CONTROLLER, pull_number: positive(v["pull_number"]), pull_id: positive(v["pull_id"]),
    head_ref: text(v["head_ref"]), run_id: positive(v["run_id"]), run_attempt: positive(v["run_attempt"]),
    base: sha(v["base"]), head: sha(v["head"]), execution_base: sha(v["base"]), changed_files: [file] };
}

function target(value: unknown): asserts value is PolicyTargetBinding {
  const v = closed(value, "cohort qualified_event");
  const cohort = object(v["cohort"]), event = object(v["qualified_event"]);
  need(cohort["cohort_generation"] === 3, "generation3 target required");
  text(cohort["cohort_id"]);
  for (const key of ["record_digest", "candidate_digest"]) need(DIGEST.test(text(cohort[key])), "exact target digest");
  need(event["state"] === "QUALIFIED" && event["cohort_id"] === cohort["cohort_id"] && DIGEST.test(text(event["event_digest"])), "exact QUALIFIED event");
  need(array(cohort["upgrade_from"]).includes(SOURCE_COHORT), "stable31 upgrade edge");
  equal(array(cohort["canary_repositories"]).map(object).toSorted((a, b) => positive(a["repository_id"]) - positive(b["repository_id"])),
    [SOURCES.runtime, SOURCES.token], "exact two canary identities");
}
function authorization(value: unknown): asserts value is PolicyAuthorization {
  const v = closed(value, "id state valid_from expires_at controller pull_number pull_id head_ref operation incident proof verifier_source owner_decision");
  need(/^[a-z0-9][a-z0-9-]{0,79}$/u.test(text(v["id"])), "finite authorization ID");
  need(v["state"] === "active" || v["state"] === "revoked", "closed authorization state");
  const start = time(v["valid_from"]), end = time(v["expires_at"]);
  need(end > start && end - start <= 7 * 86400000, "bounded seven-day validity");
  equal(v["controller"], CONTROLLER, "authority controller");
  positive(v["pull_number"]); positive(v["pull_id"]); text(v["head_ref"]);
  const op = closed(v["operation"], "kind repository_id before_policy_blob after_policy_blob registry_blob exceptions_blob target");
  need(op["kind"] === "selection", "selection only");
  const slot = slotFor(op["repository_id"]);
  for (const key of ["before_policy_blob", "after_policy_blob", "registry_blob", "exceptions_blob"]) sha(op[key]);
  need(op["before_policy_blob"] !== op["after_policy_blob"], "nonempty operation");
  target(op["target"]);
  const incident = closed(v["incident"], "repository repository_id source_head source_tree runner_revision");
  equal({ repository: incident["repository"], repository_id: incident["repository_id"] }, SOURCES[slot], "incident identity");
  sha(incident["source_head"]); sha(incident["source_tree"]);
  need(incident["runner_revision"] === RUNNER, "exact immutable b304 runner");
  coordinate(v["proof"]); coordinate(v["verifier_source"]);
  need(v["proof"].path === B304_POLICY_PROOF_PATHS[slot] && v["verifier_source"].path === B304_POLICY_VERIFIER_PATH, "fixed proof/verifier path");
  const owner = closed(v["owner_decision"], "comment_id actor_id actor_login body_digest");
  positive(owner["comment_id"]); positive(owner["actor_id"]);
  need(/^[A-Za-z0-9-]+$/u.test(text(owner["actor_login"])) && DIGEST.test(text(owner["body_digest"])), "exact owner identity/digest");
}
function authority(bytes: Buffer): PolicyAuthority {
  const value: unknown = parse(bytes, MAX_BYTES);
  const v = closed(value, "schema_version runtime token");
  need(v["schema_version"] === 1, "authority schema");
  let active = 0;
  for (const slot of ["runtime", "token"] as const) {
    const record = v[slot];
    if (record === null) continue;
    authorization(record);
    need(slotFor(record.operation.repository_id) === slot, "fixed authority slot");
    if (record.state === "active") active += 1;
  }
  need(active <= 1, "one active slot only");
  return { schema_version: 1, runtime: v["runtime"] === null ? null : checkedAuthorization(v["runtime"]),
    token: v["token"] === null ? null : checkedAuthorization(v["token"]) };
}
function checkedAuthorization(value: unknown): PolicyAuthorization {
  authorization(value); return value;
}
function activeAt(record: PolicyAuthorization, at: string): void {
  const now = time(at);
  need(record.state === "active" && now >= time(record.valid_from) && now < time(record.expires_at), "inactive/expired authority");
}
function policyRows(bytes: Buffer): PolicyMapping[] {
  return array(object(parse(bytes))["repositories"]).map(object);
}
function sourceRow(bytes: Buffer, id: number): PolicyMapping {
  const rows = policyRows(bytes).filter((row) => row["repository_id"] === id);
  need(rows.length === 1, "unique consumer policy row");
  return object(rows[0]);
}
function serialGuard(document: PolicyAuthority, record: PolicyAuthorization, before: Buffer): void {
  if (slotFor(record.operation.repository_id) === "runtime") {
    need(document.token === null, "Runtime precedes Token");
    return;
  }
  need(document.runtime?.state === "revoked", "Token requires revoked Runtime authorization");
  equal(document.runtime.operation.target, record.operation.target, "same finite target");
  const row = sourceRow(before, SOURCES.runtime.repository_id), binding = record.operation.target;
  need(row["repository"] === SOURCES.runtime.repository && row["cohort_binding_status"] === "bound", "Runtime rollout must be complete");
  for (const field of ["desired_cohort_id", "observed_cohort_id"]) equal(row[field], binding.cohort["cohort_id"], "completed Runtime target");
  need(row["desired_cohort_generation"] === 3 && row["observed_cohort_generation"] === 3, "completed Runtime generation");
  equal(row["observed_cohort_record_digest"], binding.cohort["record_digest"], "Runtime observed record");
  equal(row["observed_cohort_event_digest"], binding.qualified_event["event_digest"], "Runtime observed qualification");
}
function transition(input: PolicyPrepareInput, record: PolicyAuthorization): PolicyMapping {
  const before = object(parse(input.basePolicyBytes)), after = object(parse(input.proposedPolicyBytes));
  equal({ ...before, repositories: null }, { ...after, repositories: null }, "unchanged policy header");
  const oldRows = array(before["repositories"]).map(object), newRows = array(after["repositories"]).map(object);
  need(oldRows.length === newRows.length, "unchanged policy inventory");
  const index = oldRows.findIndex((row) => row["repository_id"] === record.operation.repository_id);
  need(index >= 0, "covered consumer row");
  const prior = object(oldRows[index]), next = object(newRows[index]);
  need(prior["admission_status"] === "admitted" && prior["repository_lifecycle"] === "active" && prior["docs_role"] === "consumer", "admitted active source");
  equal(prior["cohort_binding_status"], "bound", "source is bound");
  equal(prior["desired_cohort_id"], SOURCE_COHORT, "source desired stable31");
  equal(prior["desired_cohort_generation"], 2, "source generation2");
  equal(prior["v3_qualification_coordinates"], BEFORE_COORDINATES, "exact before coordinates");
  const projected = { ...prior, cohort_binding_status: "rollout_pending", desired_cohort_id: record.operation.target.cohort["cohort_id"],
    desired_cohort_generation: 3, v3_qualification_coordinates: AFTER_COORDINATES };
  equal(next, projected, "only exact four-field selection");
  equal(newRows, oldRows.map((row, position) => position === index ? projected : row), "all other rows unchanged");
  return prior;
}
interface Session {
  readonly input: PolicyPrepareInput;
  readonly envelope: PolicyExecution;
  readonly document: PolicyAuthority;
  readonly authorityBytes: Buffer;
  readonly record: PolicyAuthorization;
  readonly prior: PolicyMapping;
}
interface ProofContext {
  readonly session: Session;
  readonly adapters: PolicyIncidentAdapters;
}
async function requiredBase(input: PolicyPrepareInput, path: string): Promise<Buffer> {
  const bytes = await input.readBaseFile(path, execution(input.execution, POLICY).base);
  need(Buffer.isBuffer(bytes), "missing base input " + path);
  return bytes;
}
function verifyTargetRegistry(bytes: Buffer, binding: PolicyTargetBinding): void {
  const registry = object(parse(bytes));
  const cohorts = array(registry["cohorts"]).map(object).filter((row) => row["cohort_id"] === binding.cohort["cohort_id"]);
  const qualified = array(registry["events"]).map(object).filter((row) => row["cohort_id"] === binding.cohort["cohort_id"] && row["state"] === "QUALIFIED");
  equal(cohorts, [binding.cohort], "source-bound complete target record");
  equal(qualified, [binding.qualified_event], "source-bound complete qualification event");
  const projection = object(invoke(legacyOwner, "recoveryTarget", [registry, binding.cohort["cohort_id"]]));
  need(projection["generation"] === 3, "existing qualified-target projection");
}
async function makeSession(input: PolicyPrepareInput, binding: PolicyTargetBinding | null): Promise<Session | undefined> {
  const envelope = execution(input.execution, POLICY);
  const bytes = await input.readBaseFile(B304_POLICY_AUTHORITY_PATH, envelope.base);
  if (bytes === null) return undefined;
  const document = authority(bytes);
  const records = [document.runtime, document.token].filter((record) => record?.state === "active");
  if (records.length === 0) return undefined;
  need(binding !== null, "production target is UNBOUND");
  const record = checkedAuthorization(records[0]);
  activeAt(record, input.asOf);
  equal(record.operation.target, binding, "exact source-defined target");
  equal([record.pull_number, record.pull_id, record.head_ref], [envelope.pull_number, envelope.pull_id, envelope.head_ref], "exact operation PR identity");
  const inputs = [[POLICY, input.basePolicyBytes, record.operation.before_policy_blob],
    [REGISTRY, input.registryBytes, record.operation.registry_blob],
    [EXCEPTIONS, input.exceptionsBytes, record.operation.exceptions_blob]] as const;
  for (const [path, current, expected] of inputs) {
    equal(await requiredBase(input, path), current, "exact complete base " + path);
    equal(blob(current), expected, "bound input blob " + path);
  }
  equal(blob(input.proposedPolicyBytes), record.operation.after_policy_blob, "exact proposed policy blob");
  equal(blob(await requiredBase(input, LEGACY)), LEGACY_BLOB, "unchanged reused legacy owner");
  verifyTargetRegistry(input.registryBytes, binding);
  serialGuard(document, record, input.basePolicyBytes);
  const prior = transition(input, record);
  need(isB304PolicyTransitionSource(prior, record.incident.source_head), "source generation/runner identity");
  return { input, envelope, document, authorityBytes: Buffer.from(bytes), record: structuredClone(record), prior };
}

export function isB304PolicyTransitionSource(entry: unknown, head: string): boolean {
  if (!mapping(entry) || !SHA.test(head)) return false;
  const source = [SOURCES.runtime, SOURCES.token].find((row) => row.repository_id === entry["repository_id"]);
  return source !== undefined && entry["repository"] === source.repository &&
    entry["observed_cohort_id"] === SOURCE_COHORT && entry["observed_cohort_generation"] === 2 &&
    entry["reusable_workflow_revision"] === RUNNER;
}
export function b304PolicyDecisionText(value: unknown): string {
  const r = checkedAuthorization(value);
  return [
    `Authorize finite b304 policy selection ${r.id}`,
    `Controller: ${CENTRAL} (${CONTROLLER.repository_id})`,
    `PR: ${r.pull_number} (${r.pull_id}) ${r.head_ref}`,
    `Policy: ${r.operation.before_policy_blob} -> ${r.operation.after_policy_blob}`,
    `Registry: ${r.operation.registry_blob}; exceptions: ${r.operation.exceptions_blob}`,
    `Target: ${r.operation.target.cohort["cohort_id"]} ${r.operation.target.cohort["record_digest"]} ${r.operation.target.qualified_event["event_digest"]}`,
    `Source: ${r.incident.repository} (${r.incident.repository_id}) ${r.incident.source_head} tree ${r.incident.source_tree}`,
    `Runner: ${RUNNER}`,
    `Proof: ${r.proof.revision}:${r.proof.path}@${r.proof.blob}`,
    `Verifier: ${r.verifier_source.revision}:${r.verifier_source.path}@${r.verifier_source.blob}`,
    `Validity: ${r.valid_from} -> ${r.expires_at}`,
    "Result: recovery_pending; semantics=unverified; qualification=unverified; native/security failures remain failures",
  ].join("\n") + "\n";
}
async function readCoordinate(value: PolicyCoordinate, context: ProofContext): Promise<Buffer> {
  coordinate(value);
  const { session, adapters } = context;
  need(await adapters.isCommitAncestor(CENTRAL, value.revision, session.envelope.base), "coordinate must be installed Central ancestor");
  const bytes = await session.input.readBaseFile(value.path, value.revision);
  need(Buffer.isBuffer(bytes) && blob(bytes) === value.blob, "exact regular coordinate bytes");
  return bytes;
}
async function installedVerifier(context: ProofContext): Promise<void> {
  const expected = await readCoordinate(context.session.record.verifier_source, context);
  equal(await requiredBase(context.session.input, B304_POLICY_VERIFIER_PATH), expected, "installed verifier unchanged");
  equal(blob(await requiredBase(context.session.input, LEGACY)), LEGACY_BLOB, "reused owner unchanged");
}
async function ownerDecision(context: ProofContext): Promise<PolicyMapping> {
  const { record } = context.session, actor = record.owner_decision;
  const comment = object(await context.adapters.getDecisionComment(CENTRAL, actor.comment_id));
  const user = object(comment["user"]), expected = b304PolicyDecisionText(record);
  need(comment["id"] === actor.comment_id && user["id"] === actor.actor_id && user["login"] === actor.actor_login && user["type"] === "User", "real owner decision identity");
  equal(comment["issue_url"], `https://api.github.com/repos/${CENTRAL}/issues/${record.pull_number}`, "decision belongs to operation PR");
  equal(comment["body"], expected, "exact semantic owner decision");
  equal(digest(Buffer.from(expected)), actor.body_digest, "owner decision digest");
  const permission = object(await context.adapters.getCollaboratorPermission(CENTRAL, actor.actor_login));
  const current = object(permission["user"]);
  need(permission["permission"] === "admin" && current["id"] === actor.actor_id && current["login"] === actor.actor_login, "current independent admin permission");
  return { comment, permission };
}
function proof(value: unknown): asserts value is PolicyProof {
  const v = closed(value, "schema_version source central_inputs source_files run attempt jobs checks parser_errors logs");
  need(v["schema_version"] === 1, "proof schema");
  const source = closed(v["source"], "repository repository_id source_head source_tree runner_revision");
  const slot = slotFor(source["repository_id"]);
  equal({ repository: source["repository"], repository_id: source["repository_id"] }, SOURCES[slot], "proof source identity");
  sha(source["source_head"]); sha(source["source_tree"]);
  need(source["runner_revision"] === RUNNER, "proof runner");
  const inputs = closed(v["central_inputs"], "policy registry policy_schema registry_schema");
  for (const input of Object.values(inputs)) coordinate(input);
  const files = array(v["source_files"]).map((file) => closed(file, "path blob"));
  equal(files.map((file) => file["path"]).toSorted(), [...SOURCE_FILES].toSorted(), "exact managed source preimages");
  for (const file of files) sha(file["blob"]);
  object(v["run"]); object(v["attempt"]);
  for (const key of ["jobs", "checks"]) for (const row of array(v[key])) object(row);
  const errors = closed(v["parser_errors"], "policy registry");
  for (const key of ["policy", "registry"]) need(array(errors[key]).length > 0 && array(errors[key]).length <= 3200, "bounded full parser errors");
  const logs = array(v["logs"]).map((log) => closed(log, "role job_id bytes digest"));
  equal(logs.map((log) => log["role"]).toSorted(), ["docs-protocol-check", "trusted-authorize", "trusted-qualification"], "three complete failed-role logs");
  for (const log of logs) {
    positive(log["job_id"]); positive(log["bytes"]);
    need(DIGEST.test(text(log["digest"])), "complete log digest");
  }
}
function unchangedPrefix(historical: unknown, current: unknown): void {
  const old = object(historical), next = object(current);
  for (const key of ["cohorts", "events"]) {
    const prefix = array(old[key]), all = array(next[key]);
    need(prefix.length <= all.length, "historical registry prefix retained");
    equal(all.slice(0, prefix.length), prefix, "historical full registry prefix");
  }
}
function allowedParserErrors(policy: unknown, errors: unknown[]): void {
  const rows = array(object(policy)["repositories"]).map(object);
  const allowed = new Set<string>();
  for (const [index, row] of rows.entries()) {
    if (row["desired_cohort_generation"] === 3) {
      allowed.add(`/repositories/${index}/desired_cohort_generation|const`);
      for (const field of ["profile_schema_version", "cohort_schema_version", "managed_state_schema_version", "receipt_schema_version", "evidence_class"]) {
        allowed.add(`/repositories/${index}/v3_qualification_coordinates/${field}|const`);
      }
    }
    if (row["observed_cohort_generation"] === 3) {
      for (const keyword of ["const", "type", "oneOf"]) allowed.add(`/repositories/${index}/observed_cohort_generation|${keyword}`);
    }
  }
  const observed = errors.map(object).map((error) => `${text(error["instancePath"])}|${text(error["keyword"])}`);
  need(allowed.size > 0 && new Set(observed).size === observed.length, "unique nonempty finite error family");
  equal(observed.toSorted(), [...allowed].toSorted(), "only exact generation schema-delta errors");
}
async function parserEvidence(data: PolicyProof, context: ProofContext): Promise<string> {
  const { central_inputs: inputs } = data;
  equal([inputs.policy.path, inputs.registry.path], [POLICY, REGISTRY], "actual controller input paths");
  need(inputs.policy.revision === inputs.registry.revision, "one real controller snapshot");
  equal(inputs.policy_schema, { revision: RUNNER, path: "governance/docs-protocol-policy-v2.schema.json", blob: "d45b368c2967f6347236b978971c6c0545f60b10" }, "immutable policy parser");
  equal(inputs.registry_schema, { revision: RUNNER, path: "governance/docs-qualified-cohorts.schema.json", blob: "99ead31926964965e9061d5f3097f1beef1c31e8" }, "immutable registry parser");
  const [policyBytes, oldRegistry, policySchema, registrySchema] = await Promise.all([
    readCoordinate(inputs.policy, context), readCoordinate(inputs.registry, context),
    readCoordinate(inputs.policy_schema, context), readCoordinate(inputs.registry_schema, context),
  ]);
  equal(policyBytes, context.session.input.basePolicyBytes, "actual failed-run policy is operation before-policy");
  const currentRegistry = parse(context.session.input.registryBytes), currentPolicy = parse(policyBytes);
  unchangedPrefix(parse(oldRegistry), currentRegistry);
  const reproduced = object(await invoke(legacyOwner, "reproduceLegacyParserErrors", [currentPolicy, currentRegistry,
    { policy: parse(policySchema), registry: parse(registrySchema) }]));
  equal(reproduced, data.parser_errors, "complete actual-schema replay arrays");
  const errors = array(reproduced["policy"]);
  allowedParserErrors(currentPolicy, errors);
  return "DOCS_GATE_POLICY_REJECTED: Central Docs policy schema validation failed: " + errors.map((error) => {
    const v = object(error); return text(v["instancePath"]) + " " + text(v["message"]);
  }).join("; ");
}

function select(value: unknown, keys: string): PolicyMapping {
  const row = object(value);
  return Object.fromEntries(keys.split(" ").map((key) => [key, row[key]]));
}
function projectJobs(value: unknown): PolicyMapping[] {
  return array(value).map((row) => ({
    ...select(row, "id run_id run_attempt head_sha name html_url status conclusion"),
    steps: array(object(row)["steps"]).map((step) => select(step, "name number status conclusion")),
  })).toSorted((left, right) => positive(left["id"]) - positive(right["id"]));
}
function runIdentity(raw: unknown, context: ProofContext): PolicyMapping {
  const run = object(raw), incident = context.session.record.incident;
  const evidence = object(context.session.prior["observed_default_branch_evidence"]);
  positive(run["id"]); positive(run["run_attempt"]); positive(run["workflow_id"]);
  need(run["head_sha"] === incident.source_head && run["head_branch"] === evidence["default_branch"], "actual source run branch/head");
  need(run["event"] === "push" && run["path"] === context.session.prior["caller_workflow_path"], "actual dedicated source push workflow");
  need(run["status"] === "completed" && run["conclusion"] === "failure", "completed source failure");
  for (const key of ["repository", "head_repository"]) {
    const repo = object(run[key]);
    need(repo["id"] === incident.repository_id && repo["full_name"] === incident.repository, "source run repository identity");
  }
  equal(run["html_url"], `https://github.com/${incident.repository}/actions/runs/${run["id"]}`, "source run URL");
  return run;
}
function checkCensus(value: unknown): PolicyMapping[] {
  const rows = array(value).map(object);
  need(rows.length > 0 && rows.length <= 3200 && new Set(rows.map((row) => positive(row["id"]))).size === rows.length, "complete unique bounded check census");
  return rows.toSorted((left, right) => positive(left["id"]) - positive(right["id"]));
}
function decisiveSourceCheck(checks: PolicyMapping[], run: PolicyMapping, jobs: PolicyMapping[], context: ProofContext): void {
  const evidence = object(context.session.prior["observed_default_branch_evidence"]);
  const source = context.session.record.incident;
  const latest = new Map<string, PolicyMapping>();
  for (const row of checks) {
    if (row["head_sha"] !== source.source_head || row["name"] !== evidence["required_context"] ||
      object(row["app"])["id"] !== evidence["integration_id"] || row["conclusion"] === "skipped") continue;
    const url = text(row["html_url"]);
    const id = /\/actions\/runs\/(\d+)\/job\/\d+$/u.exec(url)?.[1];
    need(id !== undefined, "source check execution identity");
    const prior = latest.get(id);
    if (prior === undefined || positive(row["id"]) > positive(prior["id"])) latest.set(id, row);
  }
  need(latest.size === 1, "every decisive Docs source execution must be covered");
  const current = object(latest.get(String(run["id"])));
  const semantic = jobs.find((job) => text(job["name"]).split(" / ").at(-1) === "docs-protocol-check");
  need(semantic !== undefined && current["id"] === semantic["id"] && current["status"] === "completed" && current["conclusion"] === "failure", "latest decisive check is the proved dependency guard");
}
async function sourceEvidence(data: PolicyProof, context: ProofContext): Promise<PolicyMapping> {
  const { incident } = context.session.record, adapters = context.adapters;
  equal(data.source, incident, "exact proof/source record");
  const repo = object(await adapters.getRepository(incident.repository));
  const historical = object(context.session.prior["observed_default_branch_evidence"]);
  need(repo["id"] === incident.repository_id && repo["full_name"] === incident.repository &&
    repo["archived"] === false && repo["disabled"] === false && repo["default_branch"] === historical["default_branch"], "live source repository");
  const branch = text(historical["default_branch"]);
  equal(await adapters.getDefaultBranchHead(incident.repository, branch), incident.source_head, "current source head");
  need(await adapters.isCommitAncestor(incident.repository, sha(historical["revision"]), incident.source_head), "historical admitted ancestor");
  const commit = object(await adapters.getCommit(incident.repository, incident.source_head));
  need(commit["sha"] === incident.source_head && object(commit["tree"])["sha"] === incident.source_tree, "actual source tree");
  for (const file of data.source_files) {
    const current = await adapters.readGitFile(incident.repository, file.path, incident.source_head);
    const prior = await adapters.readGitFile(incident.repository, file.path, sha(historical["revision"]));
    need(Buffer.isBuffer(current) && blob(current) === file.blob, "actual source managed blob");
    equal(current, prior, "unchanged admitted managed preimage");
    if (file.path === SOURCE_FILES[0]) equal(digest(current), historical["caller_workflow_digest"], "actual admitted b304 caller");
  }
  return { repository: repo, source_head: incident.source_head, source_tree: incident.source_tree, files: data.source_files };
}
function authorizeLog(bytes: Buffer, data: PolicyProof, message: string): void {
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  for (const [name, expected] of [
    ["CONTROLLER_SNAPSHOT_SHA", data.central_inputs.policy.revision],
    ["JOB_WORKFLOW_SHA", RUNNER], ["GITHUB_SHA", data.source.source_head],
  ]) {
    const matches = [...source.matchAll(new RegExp(`(?:^|\\n)(?:[0-9T:.Z-]+ )? *${name}: ([^\\r\\n]+)`, "gu"))];
    need(matches.length === 1 && matches[0]?.[1] === expected, "unique log binding " + name);
  }
  need(source.split(message).length === 2 && (source.match(/DOCS_GATE_POLICY_REJECTED:/gu) ?? []).length === 1, "entire exact first policy rejection");
  need(!/DOCS_GATE_(?!POLICY_REJECTED\b)[A-Z_]+/u.test(source), "unrelated primitive Docs error");
}
async function logEvidence(data: PolicyProof, jobs: PolicyMapping[], context: ProofContext): Promise<unknown[]> {
  const message = await parserEvidence(data, context);
  const observations: unknown[] = [];
  for (const log of data.logs) {
    const job = jobs.find((row) => text(row["name"]).split(" / ").at(-1) === log.role);
    need(job !== undefined && job["id"] === log.job_id, "log belongs to exact failed role");
    const bytes = await context.adapters.getJobLog(data.source.repository, log.job_id);
    need(Buffer.isBuffer(bytes) && bytes.length === log.bytes && digest(bytes) === log.digest, "complete original job log");
    if (log.role === "trusted-authorize") authorizeLog(bytes, data, message);
    observations.push({ ...log });
  }
  return observations;
}
async function verifyProof(bytes: Buffer, context: ProofContext): Promise<PolicyMapping> {
  const data: unknown = parse(bytes, MAX_BYTES);
  proof(data);
  const source = await sourceEvidence(data, context), repo = data.source.repository;
  const run = runIdentity(await context.adapters.getWorkflowRun(repo, positive(data.run["id"])), context);
  equal(run, data.run, "original normal-run endpoint projection");
  const attempt = runIdentity(await context.adapters.getWorkflowRunAttempt(repo, positive(run["id"]), positive(run["run_attempt"])), context);
  equal(attempt, data.attempt, "original attempt endpoint projection");
  need(attempt["id"] === run["id"] && attempt["run_attempt"] === run["run_attempt"], "same actual run attempt");
  const jobs = projectJobs(await context.adapters.getWorkflowJobs(repo, positive(run["id"]), positive(run["run_attempt"])));
  equal(jobs, projectJobs(data.jobs), "complete original attempt jobs");
  const parser = jobs.find((job) => text(job["name"]).split(" / ").at(-1) === "trusted-authorize");
  need(parser !== undefined, "unique parser job");
  invoke(legacyOwner, "verifyLegacyFailureJobs", [jobs, { repository: repo, id: run["id"], attempt: run["run_attempt"], head: run["head_sha"] }, parser["id"]]);
  const checks = checkCensus(await context.adapters.getCheckRuns(repo, data.source.source_head));
  equal(checks, checkCensus(data.checks), "entire actual check census");
  decisiveSourceCheck(checks, run, jobs, context);
  const logs = await logEvidence(data, jobs, context);
  equal(await context.adapters.getDefaultBranchHead(repo, text(object(context.session.prior["observed_default_branch_evidence"])["default_branch"])), data.source.source_head, "source stable after evidence");
  return { source, run, attempt, jobs, checks, logs };
}
function pending(record: PolicyAuthorization): PolicyPending {
  return Object.freeze({ status: "recovery_pending", repository_id: record.incident.repository_id,
    source_head: record.incident.source_head, semantics: "unverified", qualification: "unverified",
    incident_id: record.id, recovery_family: "b304-policy-generation-transition" });
}
async function authorityCheckpoint(context: ProofContext): Promise<void> {
  const { session } = context;
  equal(await requiredBase(session.input, B304_POLICY_AUTHORITY_PATH), session.authorityBytes, "stable installed authority");
  equal(await requiredBase(session.input, POLICY), session.input.basePolicyBytes, "stable full before policy");
  serialGuard(session.document, session.record, session.input.basePolicyBytes);
  await installedVerifier(context);
  activeAt(session.record, await context.adapters.currentTime());
}
function recovery(session: Session): PolicyRecovery {
  const expected = pending(session.record);
  let phase: "open" | "finalizing" | "finalized" = "open";
  let verified = 0, lastTime = time(session.input.asOf);
  let fingerprint: PolicyMapping | undefined, acceptedOwner: PolicyMapping | undefined;
  let context: ProofContext | undefined;
  return Object.freeze({
    async verify(entry: unknown, head: string, adapters: PolicyIncidentAdapters) {
      need(phase === "open", "verification after finalizing");
      const current = { session, adapters };
      equal(head, session.record.incident.source_head, "covered current source head");
      equal(entry, sourceRow(session.input.proposedPolicyBytes, session.record.incident.repository_id), "entire allowed proposed row");
      await authorityCheckpoint(current);
      const owner = await ownerDecision(current);
      const evidence = await verifyProof(await readCoordinate(session.record.proof, current), current);
      equal(await ownerDecision(current), owner, "stable owner decision");
      await authorityCheckpoint(current);
      const end = time(await adapters.currentTime());
      need(phase === "open" && end >= lastTime, "finalization race/backdated evidence");
      if (fingerprint !== undefined) equal({ evidence, owner }, fingerprint, "identical final evidence census");
      fingerprint = { evidence, owner }; acceptedOwner = owner; context = current;
      verified += 1; lastTime = end;
      return expected;
    },
    async finalize(report: unknown, supplied: unknown) {
      need(phase === "open", "closure already consumed");
      phase = "finalizing";
      need(verified >= 2 && context !== undefined && acceptedOwner !== undefined, "two verified source passes required");
      equal(execution(supplied, POLICY), session.envelope, "same final execution");
      await session.input.verifyController(session.envelope);
      await authorityCheckpoint(context);
      equal(await ownerDecision(context), acceptedOwner, "final mutable owner authorization");
      await session.input.verifyController(session.envelope);
      const end = await context.adapters.currentTime();
      need(time(end) >= lastTime, "backdated final clock");
      activeAt(session.record, end);
      const original = object(report), rows = array(original["recovery_pending"]);
      const own = rows.filter((row) => object(row)["repository_id"] === expected.repository_id || object(row)["recovery_family"] === expected.recovery_family);
      need(own.length === 1 && own[0] === expected, "identical private pending object required");
      phase = "finalized";
      return { evidence: { authorization_id: session.record.id, execution: session.envelope, recovery_pending: [expected] },
        legacyView: { ...original, recovery_pending: rows.filter((row) => row !== expected) } };
    },
  });
}
