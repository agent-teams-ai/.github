import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstat, readFile } from "node:fs/promises";
import { basename, isAbsolute, join } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";

import {
  assertExactReviewedBinding,
  assertTargetCommitParents,
  requireTargetBinding,
  type BoundFiniteTarget,
} from "./runtime-admission-source-successor-v17-target.ts";
import type { AdmissionV1Snapshot } from "./runtime-admission-source-successor-v7-owners.ts";

// Bind the exact ordinary current-main merge of the same reviewed PR501 images.
// Frozen V16/V14 bindings and all historical owner inputs remain byte-exact.
// Fails closed at module evaluation if no actual exact finite target is bound.
const finiteBinding = requireTargetBinding();
export const TARGET = finiteBinding.target;
export const TARGET_TUPLE = finiteBinding.tuple;
export const TARGET_COMMITS = finiteBinding.commits;
export const TARGET_COMMIT_PARENTS = finiteBinding.commitParents;
export const FINITE_TARGET_PATHS: readonly string[] = Object.freeze(
  TARGET_TUPLE.map(([path]) => path),
);

export const SOURCE_REF = "refs/heads/governance/runtime-admission-source-successor-v17";
export const SOURCE_WORKFLOW = ".github/workflows/runtime-admission-source-successor-v17.yml";
export const SOURCE_CONTEXT = "runtime-admission-source-successor-v17";
export const CALLER_WORKFLOW =
  ".github/workflows/runtime-admission-source-successor-v17-caller.yml";
export const ADR_PATH = "docs/decisions/runtime-admission-source-successor-v17.md";
export const EVIDENCE_PATH =
  "governance/evidence/docs-source-successor/runtime-admission-source-successor-v17-installation.md";
export const PREVIOUS_INSTALL_PATHS = Object.freeze([
  ".github/workflows/runtime-admission-source-successor-v4-caller.yml",
  "docs/decisions/0018-bounded-runtime-admission-source-successor-v4.md",
  "governance/evidence/docs-source-successor/runtime-admission-source-successor-v4-installation.md",
  ".github/workflows/runtime-admission-source-successor-v2-caller.yml",
  "docs/decisions/0016-bounded-runtime-admission-source-successor-v2.md",
  "governance/evidence/docs-source-successor/runtime-admission-source-successor-v2-installation.md",
  ".github/workflows/docs-quality-source-successor-v3-caller.yml",
  "docs/decisions/0013-bounded-quality-source-successor-v3.md",
  "governance/evidence/docs-source-successor/quality-source-successor-v3-installation.md",
  ".github/workflows/docs-quality-source-successor-v2-caller.yml",
  "docs/decisions/0012-bounded-quality-source-successor-v2.md",
  "governance/evidence/docs-source-successor/quality-source-successor-v2-installation.md",
]);
export const PREVIOUS_SOURCE_REF = "refs/heads/governance/runtime-admission-source-successor-v4";
export const PREVIOUS_SOURCE_SHA = "72fa7a8af02e9ba7904c912f0bbb457254381002";
export const PREVIOUS_SOURCE_INPUTS = Object.freeze([
  "scripts/runtime-admission-source-successor-v4.ts",
  "scripts/runtime-admission-source-successor-v4.test.ts",
  ".github/workflows/runtime-admission-source-successor-v4.yml",
  "tsconfig.runtime-admission-source-successor-v4.json",
  "scripts/runtime-admission-source-successor-v2.ts",
  "scripts/runtime-admission-source-successor-v2.test.ts",
  ".github/workflows/runtime-admission-source-successor-v2.yml",
  "tsconfig.runtime-admission-source-successor-v2.json",
  "scripts/docs-quality-source-successor-v3.ts",
  "scripts/docs-quality-source-successor-v3.test.ts",
  "scripts/docs-quality-source-successor-v3-target.ts",
  ".github/workflows/docs-quality-source-successor-v3.yml",
  "tsconfig.docs-quality-source-successor-v3.json",
  "scripts/docs-quality-source-successor-v2.ts",
  "scripts/docs-quality-source-successor-v2.test.ts",
  ".github/workflows/docs-quality-source-successor-v2.yml",
  "tsconfig.docs-quality-source-successor-v2.json",
]);
export const CANARY_WORKFLOW = ".github/workflows/runtime-admission-source-v17-canary.yml";
// This third required owner is retained byte-exact; its full data verifier is not reimplemented.
export const ADMISSION_EVIDENCE_WORKFLOW = ".github/workflows/docs-admission-evidence.yml";
export const ADMISSION_EVIDENCE_WORKFLOW_BLOB = "aa6570aa02f19c34085f2e05dc2934514fe9ebd5";
// Reviewed inert seed from e810 preparation. Its historical text is not current source authority.
export const POSITIVE_CANARY_README = Object.freeze({
  before: "167c92a0287c9b75465406773055061747124060",
  beforeBytes: 8890,
  after: "8fab0ed05920ea95432379c3055236f40c51f252",
  afterBytes: 9178,
});
export const CANARY_REFS = Object.freeze([
  "refs/heads/qualification/runtime-admission-positive-v17",
  "refs/heads/qualification/runtime-admission-runtime-negative-v17",
  "refs/heads/qualification/runtime-admission-admission-negative-v17",
]);
export const INSTALL_PATHS = Object.freeze([CALLER_WORKFLOW, ADR_PATH, EVIDENCE_PATH]);
export const LEGACY_INPUTS = Object.freeze([
  "scripts/check-docs-source-successor-v1.mts",
  "scripts/check-docs-source-successor-v1.test.mts",
  ".github/workflows/docs-source-successor-v1.yml",
  "docs/decisions/0009-bounded-docs-source-successor.md",
  "tsconfig.docs-source-successor.json",
]);
export const QUALITY_INPUTS = Object.freeze([
  "toolchain.config.json",
  "tsconfig.json",
  "scripts/quality-process.ts",
  "scripts/quality-process.test.ts",
  "scripts/run-governance-tests.ts",
  "scripts/run-governance-tests.test.ts",
]);
export const ADMISSION_INPUTS = Object.freeze([
  "governance/repository-registration-supplements.schema.json",
  "scripts/governance-schema.ts",
  "scripts/repository-registration.ts",
  "scripts/repository-bootstrap-observation.ts",
  "scripts/check-repository-admission.ts",
  "scripts/observe-org-repository-inventory.mjs",
  ".github/workflows/organization-inventory-drift.yml",
  "scripts/fixtures/commit-author-identity-caller.yml",
  ".github/workflows/repository-admission-check.yml",
  "scripts/compiler-floor.ts",
  "scripts/validate-renovate.ts",
  "scripts/validate-renovate-abi.probe.ts",
  ".github/workflows/node24-compatibility.yml",
]);
const ownerId = 13103045;
export const FROZEN_SOURCE_IMAGES = Object.freeze([
  [
    ".github/workflows/docs-admission-authority-evolution-v1.yml",
    "8437f647e1ea0ea2f4778427cb09446b837c8af7",
  ],
  [".github/workflows/docs-source-successor-v1.yml", "6805fa96bc0401ca18a3a4f2c8f4d1d77a9ee672"],
  [
    ".github/workflows/runtime-admission-source-successor-v2.yml",
    "b2654f77458cd1d0cbeb308baed6a4bb2aae4898",
  ],
  [
    ".github/workflows/runtime-admission-source-successor-v4.yml",
    "d14ab3a29080212bb1fd8ef74b5ae02407e30250",
  ],
  ["scripts/check-docs-source-successor-v1.mts", "36cb752a50b8a0d7f83c813ed17cec775cdd79bb"],
  ["scripts/check-docs-source-successor-v1.test.mts", "281032ebb0afecd5bb425f7f4018c99b20ee6635"],
  ["scripts/check-docs-verifier-authority.mts", "55c462acdc808bff8b032dce9819de48a02e5e3b"],
  ["scripts/check-docs-verifier-authority.test.mts", "c34697abc079e0a161fb3872a8a9acb07e951ded"],
  [
    "scripts/docs-admission-authority-evolution-v1.test.mjs",
    "3ba881a3c1fbaf10c798f7870e06c84e3ce1d326",
  ],
  ["scripts/docs-quality-source-successor-v2.ts", "767e4c4b530fdfad8356e299709be08f3237fdb0"],
  [
    "scripts/docs-quality-source-successor-v3-target.ts",
    "f0b15b0ec460171a7b9a7b39d005cd897888634e",
  ],
  ["scripts/docs-quality-source-successor-v3.ts", "bd0072b49306a78069be10bbe34bacff5ac457cc"],
  [
    "scripts/runtime-admission-source-successor-v2.test.ts",
    "f01ef4c5e88b5213637a1c2cf835f3c99ecac73d",
  ],
  ["scripts/runtime-admission-source-successor-v2.ts", "989db73819975b12d672fe9da994748dcba6c8be"],
  [
    "scripts/runtime-admission-source-successor-v4.test.ts",
    "41947395c12cffa9282fe24e36928cd491f48f90",
  ],
  ["scripts/runtime-admission-source-successor-v4.ts", "ef337dd70d45e6ca645050d5a5a31b12f1fa3658"],
  ["tsconfig.docs-source-successor.json", "ecf8d54bde8cd0bc1e5bb030963cf2bd8fde0602"],
  [
    "tsconfig.runtime-admission-source-successor-v2.json",
    "43a64e9d461a5b260dd42f38ebc6d961c6d526bc",
  ],
  [
    "tsconfig.runtime-admission-source-successor-v4.json",
    "8e065e35afb67c3001a67c60b18c1fd055bbdf37",
  ],
  [
    "scripts/runtime-admission-source-successor-v7-owners.ts",
    "7c65fffe8975b7578e54ed7043c3b9b3d6c02764",
  ],
  [
    "scripts/runtime-admission-source-successor-v7-owners.test.ts",
    "397bfe4a2a2d5921dec1d493bc740784d95b4028",
  ],
  [
    "scripts/runtime-admission-source-successor-v7-target.ts",
    "7407fedacc5187359947e630608259f75db91a00",
  ],
] as const);
export const SOURCE_INPUTS = Object.freeze([
  "scripts/runtime-admission-source-successor-v17.ts",
  "scripts/runtime-admission-source-successor-v17.test.ts",
  "scripts/runtime-admission-source-successor-v17-target.ts",
  "scripts/runtime-admission-source-successor-v16-target.ts",
  "scripts/runtime-admission-source-successor-v14-target.ts",
  "scripts/runtime-admission-source-successor-v7-owners.ts",
  "scripts/runtime-admission-source-successor-v7-owners.test.ts",
  "scripts/runtime-admission-source-successor-v7-target.ts",
  "scripts/runtime-admission-source-successor-v14-target.test.ts",
  SOURCE_WORKFLOW,
  "tsconfig.runtime-admission-source-successor-v17.json",
]);
// The retained evidence helper and workflow stay with frozen V4, including its
// exact historical allowances. Only these new helpers have no retained owner.
export const CURRENT_RUNTIME_INPUTS = Object.freeze([
  "scripts/docs-b304-registry-incident.ts",
  "scripts/docs-b304-recovery-staging.ts",
  "scripts/docs-b304-policy-transition.ts",
  "scripts/docs-b304-policy-types.ts",
]);
export const HISTORICAL_DATA_INPUTS = Object.freeze([
  "governance/organization-repository-inventory.json",
  "governance/executable-spec-qualification.json",
  "governance/code-security-defaults.json",
  "governance/actions-policy.json",
  "governance/docs-protocol-policy-v2.json",
  "governance/docs-qualified-cohorts.json",
  "governance/docs-protocol-exceptions.json",
  "governance/commit-author-identity.json",
  "governance/docs-b304-registry-recovery.json",
  "governance/evidence/docs-b304-registry-recovery/runtime-20261126.json",
  "scripts/docs-b304-registry-incident.ts",
  "scripts/docs-b304-recovery-staging.ts",
  "scripts/docs-legacy-admission-recovery.mjs",
]);
export const FINITE_PRESERVED_ADMISSION_AUTHORITY: readonly string[] = Object.freeze([
  ".github/workflows/docs-admission-authority-evolution-v1.yml",
  "scripts/docs-admission-authority-evolution-v1.test.mjs",
]);

/** Incomplete source-owned target bindings cannot collect evidence or publish a status. */
export function assertTargetBinding(
  binding: unknown = finiteBinding,
): asserts binding is BoundFiniteTarget {
  assertExactReviewedBinding(binding);
}

export interface SourceTarget {
  readonly repository: string;
  readonly repositoryId: number;
  readonly pullRequest: number;
  readonly pullId: number;
  readonly headRef: string;
  readonly baseSHA: string;
  readonly headSHA: string;
  readonly baseTreeSHA: string;
  readonly headTreeSHA: string;
}
export interface ProtectedExecutor {
  readonly repository: string;
  readonly sourceRef: string;
  readonly sourceSHA: string;
  readonly sourceTreeSHA: string;
  readonly workflowPath: string;
  readonly runId: number;
  readonly runAttempt: number;
  readonly event: "push" | "pull_request_target";
  readonly mode: "push" | "reusable" | "canary";
  readonly callerWorkflowRef: string;
  readonly callerWorkflowSHA: string;
  readonly pullRequest: number;
  readonly targetBaseSHA: string;
  readonly targetHeadSHA: string;
}
export interface CanaryExecutor extends Omit<
  ProtectedExecutor,
  "sourceTreeSHA" | "mode" | "pullRequest" | "targetBaseSHA"
> {
  readonly mode: "canary";
}
export type ExecutorInput = Omit<ProtectedExecutor, "sourceTreeSHA"> | CanaryExecutor;
export interface VerifiedDocument {
  readonly revision: string;
  readonly blob: string;
  readonly bytes: Buffer;
}
export type SourceDocuments = ReadonlyMap<string, VerifiedDocument>;
export interface GitHubReadApi {
  get(path: string): Promise<unknown>;
}
export interface GitHubStatusApi extends GitHubReadApi {
  postStatus(
    head: string,
    value: Readonly<{
      context: string;
      state: "pending" | "success" | "failure";
      target_url: string;
      description: string;
    }>,
  ): Promise<unknown>;
}
export interface GitEntry {
  readonly path: string;
  readonly mode: string;
  readonly type: string;
  readonly sha: string;
  readonly size?: number;
}
export interface CompleteTree {
  readonly sha: string;
  readonly revision?: string;
  readonly entries: ReadonlyMap<string, GitEntry>;
}
export type ProtectionVisibility = "public_read" | "owner_full";
export const HOSTED_PROTECTION_OBSERVATION = Object.freeze({
  mode: "public_read",
  privateBypass: "not_attested",
  ownerFullReadRequiredForCutover: true,
} as const);

const repositoryRoot = "repos/agent-teams-ai/.github";
const oid = /^(?!0{40}$)[0-9a-f]{40}$/u;
const isMapping = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const object = (value: unknown): Record<string, unknown> => {
  assert.ok(isMapping(value), "Expected a mapping");
  return value;
};
const array = (value: unknown): unknown[] => {
  assert.ok(Array.isArray(value), "Expected an array");
  return value;
};
const positive = (value: unknown): number => {
  assert.ok(Number.isSafeInteger(value) && Number(value) > 0, "Expected a positive safe integer");
  return Number(value);
};
const sha = (value: unknown): string => {
  assert.ok(typeof value === "string" && oid.test(value), "Invalid Git identity");
  return value;
};
const pathValid = (value: unknown): value is string => {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 4096 ||
    value.includes("\\")
  ) {
    return false;
  }
  for (const character of value) {
    const code = character.codePointAt(0)!;
    if (code <= 31 || code === 127) {
      return false;
    }
  }
  return (
    Buffer.from(value).toString("utf8") === value &&
    value.split("/").every((part) => part !== "" && part !== "." && part !== "..")
  );
};
const gitHash = (kind: "blob" | "tree", bytes: Buffer): string =>
  createHash("sha1").update(`${kind} ${bytes.length}\0`).update(bytes).digest("hex");
const sameEntry = (left: GitEntry | undefined, right: GitEntry | undefined): boolean =>
  left === undefined
    ? right === undefined
    : right !== undefined &&
      left.path === right.path &&
      left.type === right.type &&
      left.mode === right.mode &&
      left.sha === right.sha;

const gitEntryName = (entry: GitEntry): string => entry.path.split("/").at(-1)!;

/** Rehash every directory, not only the API's declared root, to reject omissions. */
export function parseCompleteTree(raw: unknown, expectedSHA: string): CompleteTree {
  const data = object(raw);
  assert.equal(data.sha, sha(expectedSHA), "Unbound Git tree");
  assert.equal(data.truncated, false, "Truncated Git tree");
  const rawEntries = array(data.tree);
  assert.ok(rawEntries.length > 0 && rawEntries.length <= 20_000, "Invalid Git tree size");
  const entries = new Map<string, GitEntry>();
  for (const value of rawEntries) {
    const entry = object(value);
    assert.ok(pathValid(entry.path) && !entries.has(entry.path), "Invalid or duplicate Git path");
    const hash = sha(entry.sha);
    assert.ok(
      (entry.type === "tree" && entry.mode === "040000" && entry.size === undefined) ||
        (entry.type === "commit" && entry.mode === "160000" && entry.size === undefined) ||
        (entry.type === "blob" &&
          ["100644", "100755", "120000"].includes(String(entry.mode)) &&
          Number.isSafeInteger(entry.size) &&
          Number(entry.size) >= 0),
      "Invalid Git type, mode or size",
    );
    const normalized: GitEntry = {
      path: entry.path,
      type: entry.type,
      mode: String(entry.mode),
      sha: hash,
      ...(entry.size === undefined ? {} : { size: Number(entry.size) }),
    };
    entries.set(entry.path, normalized);
  }
  const children = new Map<string, GitEntry[]>([["", []]]);
  for (const entry of entries.values()) {
    if (entry.type === "tree") {
      children.set(entry.path, []);
    }
  }
  for (const entry of entries.values()) {
    const parent = entry.path.includes("/") ? entry.path.slice(0, entry.path.lastIndexOf("/")) : "";
    const siblings = children.get(parent);
    assert.ok(siblings, "Missing Git tree parent");
    siblings.push(entry);
  }
  for (const [path, direct] of children) {
    const sortKey = (entry: GitEntry): Buffer =>
      Buffer.from(gitEntryName(entry) + (entry.type === "tree" ? "/" : ""));
    direct.sort((left, right) => Buffer.compare(sortKey(left), sortKey(right)));
    const bytes = Buffer.concat(
      direct.flatMap((entry) => [
        Buffer.from(`${entry.mode.replace(/^0/u, "")} ${gitEntryName(entry)}\0`),
        Buffer.from(entry.sha, "hex"),
      ]),
    );
    assert.equal(
      gitHash("tree", bytes),
      path === "" ? expectedSHA : entries.get(path)!.sha,
      "Git tree metadata hash mismatch",
    );
  }
  return { sha: expectedSHA, entries };
}

export function assertSourceTuple(
  base: CompleteTree,
  head: CompleteTree,
  pages: readonly (readonly unknown[])[],
): void {
  assertTargetBinding();
  assert.equal(base.sha, TARGET.baseTreeSHA, "Runtime/admission source base tree drift");
  assert.equal(head.sha, TARGET.headTreeSHA, "Runtime/admission source head tree drift");
  assert.ok(
    pages.length >= 1 &&
      pages.length <= 32 &&
      pages.every(
        (page, index) =>
          page.length <= 100 &&
          (index === pages.length - 1 ? page.length < 100 : page.length === 100),
      ),
    "Incomplete file pagination",
  );
  const files = pages.flat();
  assert.equal(files.length, TARGET_TUPLE.length, "Incomplete quality source file count");
  const observed = new Set<string>();
  for (const raw of files) {
    const file = object(raw);
    assert.ok(
      pathValid(file.filename) && !observed.has(file.filename),
      "Duplicate or invalid changed file",
    );
    observed.add(file.filename);
    const tuple = TARGET_TUPLE.find(([path]) => path === file.filename);
    assert.ok(tuple, "Unreviewed quality source file");
    const [path, before, after] = tuple;
    assert.equal(file.previous_filename, undefined, "Rename or copy metadata is forbidden");
    assert.equal(
      file.status,
      before === null ? "added" : "modified",
      "Wrong quality source file status",
    );
    assert.equal(file.sha, after, "Changed-file blob drift");
    const oldEntry = base.entries.get(path),
      newEntry = head.entries.get(path);
    assert.ok(
      before === null
        ? oldEntry === undefined
        : oldEntry?.mode === "100644" && oldEntry.type === "blob" && oldEntry.sha === before,
      `Quality source old regular blob mismatch: ${path}`,
    );
    assert.ok(
      newEntry?.mode === "100644" && newEntry.type === "blob" && newEntry.sha === after,
      `Quality source new regular blob mismatch: ${path}`,
    );
  }
  const changed = [...new Set([...base.entries.keys(), ...head.entries.keys()])].filter((path) => {
    const before = base.entries.get(path),
      after = head.entries.get(path);
    return !sameEntry(before, after) && before?.type !== "tree" && after?.type !== "tree";
  });
  assert.deepEqual(
    changed.toSorted(),
    [...observed].toSorted(),
    "Hidden or omitted quality source leaf",
  );
}

async function arrayPages(api: GitHubReadApi, endpoint: string): Promise<unknown[][]> {
  const pages: unknown[][] = [];
  for (let page = 1; page <= 32; page += 1) {
    const values = array(
      await api.get(`${endpoint}${endpoint.includes("?") ? "&" : "?"}per_page=100&page=${page}`),
    );
    assert.ok(values.length <= 100, "Oversized API page");
    pages.push(values);
    if (values.length < 100) {
      return pages;
    }
  }
  throw new Error("API pagination exceeded its finite bound");
}
async function readTree(api: GitHubReadApi, revision: string): Promise<CompleteTree> {
  const commit = object(await api.get(`${repositoryRoot}/git/commits/${sha(revision)}`));
  assert.equal(commit.sha, revision, "Unbound Git commit");
  const treeSHA = sha(object(commit.tree).sha);
  return {
    ...parseCompleteTree(
      await api.get(`${repositoryRoot}/git/trees/${treeSHA}?recursive=1`),
      treeSHA,
    ),
    revision,
  };
}
export async function readVerifiedDocument(
  api: GitHubReadApi,
  tree: CompleteTree,
  revision: string,
  path: string,
): Promise<VerifiedDocument> {
  const entry = tree.entries.get(path);
  assert.ok(
    entry?.type === "blob" &&
      entry.mode === "100644" &&
      entry.size !== undefined &&
      entry.size <= 8 * 1024 * 1024,
    `Required document is not a bounded regular blob: ${path}`,
  );
  const blob = object(await api.get(`${repositoryRoot}/git/blobs/${entry.sha}`));
  assert.ok(
    blob.sha === entry.sha &&
      blob.encoding === "base64" &&
      typeof blob.content === "string" &&
      blob.size === entry.size &&
      blob.content.length <= 12 * 1024 * 1024 &&
      /^[A-Za-z0-9+/=\r\n]*$/u.test(blob.content),
    "Unbound Git blob response",
  );
  const encoded = blob.content.replace(/[\r\n]/gu, ""),
    bytes = Buffer.from(encoded, "base64");
  assert.ok(
    bytes.toString("base64") === encoded &&
      bytes.length === entry.size &&
      gitHash("blob", bytes) === entry.sha,
    "Git blob content/length mismatch",
  );
  return { revision, blob: entry.sha, bytes };
}

function assertBypassObservation(
  rule: Record<string, unknown>,
  visibility: ProtectionVisibility,
): void {
  assert.ok(
    visibility === "public_read" || visibility === "owner_full",
    "Unknown protection observation mode",
  );
  // GitHub withholds bypass_actors from callers without ruleset write access.
  // Its absence is not an empty-list attestation. The owner must read it separately.
  if (visibility === "owner_full" || Object.hasOwn(rule, "bypass_actors")) {
    assert.deepEqual(
      rule.bypass_actors,
      [],
      "Protection rule permits bypass or private bypass evidence is missing",
    );
  }
  if (visibility === "owner_full" || Object.hasOwn(rule, "current_user_can_bypass")) {
    assert.equal(
      rule.current_user_can_bypass,
      "never",
      "Execution can bypass protection or caller evidence is missing",
    );
  }
}
export const OWNER_MAIN_BYPASS = Object.freeze({
  actor_id: 13103045,
  actor_type: "User",
  bypass_mode: "always",
} as const);

function assertMainBypassObservation(
  rule: Record<string, unknown>,
  visibility: ProtectionVisibility,
): void {
  assert.ok(
    visibility === "public_read" || visibility === "owner_full",
    "Unknown protection observation mode",
  );
  if (visibility === "owner_full" || Object.hasOwn(rule, "bypass_actors")) {
    assert.deepEqual(
      rule.bypass_actors,
      [OWNER_MAIN_BYPASS],
      "Main bypass must retain the exact sole owner grant",
    );
  }
  if (visibility === "owner_full" || Object.hasOwn(rule, "current_user_can_bypass")) {
    // These are response enum values, not configured bypass_mode values.
    // Owner-full is the authenticated owner's cutover readback; Actions must
    // remain a non-bypass observer even if a private actor list is disclosed.
    assert.equal(
      rule.current_user_can_bypass,
      visibility === "owner_full" ? "always" : "never",
      "Unexpected observed reader bypass or missing private observation",
    );
  }
}

function assertSourceLock(
  rulesets: readonly unknown[],
  refName: string,
  visibility: ProtectionVisibility,
): number {
  const matches = rulesets.map(object).filter((rule) => {
    if (rule.target !== "branch" || rule.enforcement !== "active") {
      return false;
    }
    const ref = object(object(rule.conditions).ref_name);
    return (
      JSON.stringify(ref.include) === JSON.stringify([refName]) &&
      JSON.stringify(ref.exclude) === "[]"
    );
  });
  assert.equal(matches.length, 1, "Exactly one dedicated active staging lock is required");
  const lock = matches[0]!;
  assert.equal(lock.source, TARGET.repository, "Staging lock must be repository-owned");
  assert.equal(lock.source_type, "Repository", "Staging lock ownership drift");
  assertBypassObservation(lock, visibility);
  const rules = array(lock.rules).map(object);
  assert.deepEqual(
    rules
      .map((rule) => rule.type)
      .toSorted((left, right) =>
        String(left) < String(right) ? -1 : String(left) > String(right) ? 1 : 0,
      ),
    ["deletion", "non_fast_forward", "update"],
    "Incomplete staging source lock",
  );
  for (const rule of rules) {
    if (rule.type === "update") {
      // GitHub normalizes the explicit false parameter to a bare update rule.
      // Both documented forms forbid updates; the repository must also be non-fork.
      if (Object.hasOwn(rule, "parameters")) {
        assert.deepEqual(
          Object.keys(rule).toSorted(),
          ["parameters", "type"],
          "Unknown update lock fields",
        );
        assert.deepEqual(
          rule.parameters,
          { update_allows_fetch_and_merge: false },
          "Staging lock permits updates by fetch-and-merge",
        );
      } else {
        assert.deepEqual(Object.keys(rule), ["type"], "Unknown update lock fields");
      }
    } else {
      assert.deepEqual(Object.keys(rule), ["type"], "Unknown staging lock parameters");
    }
  }
  return positive(lock.id);
}
export function assertStagingProtection(
  rulesets: readonly unknown[],
  visibility: ProtectionVisibility = "owner_full",
): number {
  return assertSourceLock(rulesets, SOURCE_REF, visibility);
}
export function assertPreviousSourceProtection(
  rulesets: readonly unknown[],
  visibility: ProtectionVisibility = "owner_full",
): number {
  const id = assertSourceLock(rulesets, PREVIOUS_SOURCE_REF, visibility);
  assert.equal(id, 28123607, "Frozen runtime v4 source lock identity drift");
  return id;
}
export const PREDECESSOR_CONTEXTS: readonly string[] = Object.freeze([
  "runtime-admission-source-successor-v4",
  "trusted-admission-authority-evolution-v1",
  "trusted-admission-evidence",
]);
const nativeContexts = [
  "check",
  "trusted-admission-evidence",
  "trusted-admission-authority-evolution-v1",
  "trusted-validation",
  "runtime-admission-source-successor-v4",
];
export function assertMainProtection(
  mainRaw: unknown,
  identityRaw: unknown,
  visibility: ProtectionVisibility = "owner_full",
): void {
  const main = object(mainRaw),
    identity = object(identityRaw);
  for (const [rule, expectedId] of [
    [main, 19979783],
    [identity, 24363205],
  ] as const) {
    assert.ok(
      rule.source === TARGET.repository &&
        rule.source_type === "Repository" &&
        rule.id === expectedId &&
        rule.enforcement === "active" &&
        rule.target === "branch",
      "Required main rule identity drift",
    );
    assert.deepEqual(
      object(rule.conditions).ref_name,
      {
        exclude: [],
        include:
          expectedId === 19979783 ? ["~DEFAULT_BRANCH", "refs/heads/main"] : ["~DEFAULT_BRANCH"],
      },
      "Required main scope drift",
    );
    assertMainBypassObservation(rule, visibility);
  }
  const mainRules = array(main.rules).map(object),
    identityRules = array(identity.rules).map(object);
  assert.deepEqual(
    mainRules
      .map((rule) => rule.type)
      .toSorted((left, right) =>
        String(left) < String(right) ? -1 : String(left) > String(right) ? 1 : 0,
      ),
    [
      "deletion",
      "non_fast_forward",
      "pull_request",
      "required_linear_history",
      "required_status_checks",
    ],
    "Main protection rule set drift",
  );
  assert.deepEqual(
    identityRules.map((rule) => rule.type),
    ["required_status_checks"],
    "Identity protection rule set drift",
  );
  const contexts = (rules: Record<string, unknown>[]): string[] => {
    const matches = rules.filter((rule) => rule.type === "required_status_checks");
    assert.equal(matches.length, 1);
    const parameters = object(matches[0]!.parameters);
    assert.equal(
      parameters.strict_required_status_checks_policy,
      true,
      "Strict checks must remain enabled",
    );
    assert.equal(parameters.do_not_enforce_on_create, false, "Creation check enforcement drift");
    const checks = array(parameters.required_status_checks).map(object);
    assert.ok(
      checks.every((check) => typeof check.context === "string" && check.integration_id === 15368),
      "Required check App drift",
    );
    assert.equal(
      new Set(checks.map((check) => check.context)).size,
      checks.length,
      "Duplicate required context",
    );
    return checks.map((check) => String(check.context)).toSorted();
  };
  const observed = contexts(mainRules);
  const bridge = nativeContexts.filter((name) => !PREDECESSOR_CONTEXTS.includes(name));
  const admittedSets = [
    nativeContexts,
    [...nativeContexts, SOURCE_CONTEXT],
    [...bridge, SOURCE_CONTEXT],
  ].map((names) => names.toSorted());
  assert.ok(
    admittedSets.some((names) => JSON.stringify(names) === JSON.stringify(observed)),
    "Unapproved main required-context transition",
  );
  assert.deepEqual(
    contexts(identityRules),
    ["commit-author-identity"],
    "Identity requirement must remain unchanged",
  );
  const pullRule = object(mainRules.find((rule) => rule.type === "pull_request")!.parameters);
  assert.deepEqual(
    pullRule,
    {
      required_approving_review_count: 1,
      dismiss_stale_reviews_on_push: true,
      required_reviewers: [
        {
          minimum_approvals: 1,
          file_patterns: ["*", "**/*"],
          reviewer: { id: 20957627, type: "Team" },
        },
      ],
      require_code_owner_review: false,
      dismissal_restriction: {
        enabled: true,
        allowed_actors: [{ id: 13103045, type: "User" }],
      },
      require_last_push_approval: false,
      required_review_thread_resolution: true,
      require_extra_approval_for_unattributed_changes: true,
      allowed_merge_methods: ["squash"],
    },
    "Main PR protections changed",
  );
}

/** Pure proposals. Restore all three predecessors before removing the temporary
 * finite-only successor. No route admits a partial exchange or an unprotected interval. */
export function planProtectionTransition(
  mainRaw: unknown,
  identityRaw: unknown,
  phase: "add" | "retire" | "restore" | "remove",
) {
  assert.ok(["add", "retire", "restore", "remove"].includes(phase), "Unknown cutover phase");
  assertMainProtection(mainRaw, identityRaw, "owner_full");
  const main = structuredClone(object(mainRaw)),
    identity = structuredClone(object(identityRaw));
  const status = array(main.rules)
    .map(object)
    .find((rule) => rule.type === "required_status_checks")!;
  const parameters = object(status.parameters),
    checks = array(parameters.required_status_checks).map(object);
  const hasPredecessors = PREDECESSOR_CONTEXTS.every((context) =>
    checks.some((check) => check.context === context),
  );
  const noPredecessors = PREDECESSOR_CONTEXTS.every((context) =>
    checks.every((check) => check.context !== context),
  );
  const hasSuccessor = checks.some((check) => check.context === SOURCE_CONTEXT);
  if (phase === "add") {
    assert.ok(
      hasPredecessors && !hasSuccessor,
      "Add requires all three predecessors without the successor",
    );
    checks.push({ context: SOURCE_CONTEXT, integration_id: 15368 });
  } else if (phase === "restore") {
    assert.ok(hasSuccessor && noPredecessors, "Restore requires the successor-only state");
    for (const context of PREDECESSOR_CONTEXTS) {
      checks.push({ context, integration_id: 15368 });
    }
  } else {
    assert.ok(
      hasPredecessors && hasSuccessor,
      "Retirement requires all three owners AND the successor",
    );
  }
  parameters.required_status_checks = checks.filter((check) =>
    phase === "retire"
      ? !PREDECESSOR_CONTEXTS.includes(String(check.context))
      : phase === "remove"
        ? check.context !== SOURCE_CONTEXT
        : true,
  );
  assertMainProtection(main, identity, "owner_full");
  return { phase, installation: "proposal-only-not-hosted-proof", main, identity };
}

/** Source preparation must retain both owners' complete immutable closure. */
export function assertFrozenSourceInputs(tree: CompleteTree): void {
  for (const [path, blob] of FROZEN_SOURCE_IMAGES) {
    const entry = tree.entries.get(path);
    assert.ok(
      entry?.type === "blob" && entry.mode === "100644" && entry.sha === blob,
      "Frozen source owner input changed or missing: " + path,
    );
  }
}

/** Check actual checkout bytes, including all tracked resolution/configuration inputs. */
export async function assertLocalSource(
  tree: CompleteTree,
  root = new URL("../", import.meta.url),
): Promise<void> {
  const directory = fileURLToPath(root);
  const git = (...args: string[]): string =>
    execFileSync("git", args, {
      cwd: directory,
      encoding: "utf8",
      timeout: 20_000,
      maxBuffer: 8 * 1024 * 1024,
    }).trim();
  assert.equal(
    git("rev-parse", "HEAD"),
    sha(tree.revision),
    "Local checkout commit is not the actual protected source event",
  );
  assert.equal(
    git("rev-parse", "HEAD^{tree}"),
    tree.sha,
    "Local checkout tree is not the protected source tree",
  );
  assert.equal(
    git("status", "--porcelain=v1", "--untracked-files=all"),
    "",
    "Modified or untracked staging source",
  );
  for (const entry of tree.entries.values()) {
    const localPath = join(directory, ...entry.path.split("/")),
      info = await lstat(localPath);
    assert.ok(!info.isSymbolicLink(), `Symlinked checkout input: ${entry.path}`);
    if (entry.type === "tree") {
      assert.ok(info.isDirectory(), "Checkout source directory type drift");
      continue;
    }
    assert.equal(entry.mode, "100644", "Staged execution permits only regular source blobs");
    assert.ok(info.isFile(), "Checkout source input is not regular");
    const bytes = await readFile(localPath);
    assert.equal(gitHash("blob", bytes), entry.sha, `Checkout source blob drift: ${entry.path}`);
  }
}

export const BOOTSTRAP_INPUTS = Object.freeze([
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  ".npmrc",
  "tools/renovate-validation/package.json",
  "tools/renovate-validation/pnpm-lock.yaml",
  "tools/renovate-validation/pnpm-workspace.yaml",
]);
const bootstrapDirectories = [".", "tools/renovate-validation"];
const hookSettings = ["pnpmfile", "global-pnpmfile", "configDependencies"];

async function assertAbsent(path: string, label: string): Promise<void> {
  try {
    await lstat(path);
  } catch (error) {
    if (object(error).code === "ENOENT") {
      return;
    }
    throw error;
  }
  assert.fail(label);
}

export const bootstrapGlobalConfigPath = (environment: NodeJS.ProcessEnv): string =>
  join(environment.XDG_CONFIG_HOME || join(homedir(), ".config"), "pnpm", "config.yaml");

/** No pnpm process may start before ambient executable configuration is excluded. */
export async function assertBootstrapEnvironment(
  root: URL,
  environment: NodeJS.ProcessEnv,
): Promise<void> {
  assert.equal(process.platform, "linux", "Source bootstrap is qualified only on its Linux runner");
  assert.ok(
    !Object.keys(environment).some((key) => /^(?:pnpm|npm)_config_/iu.test(key)),
    "Ambient package-manager configuration overrides are forbidden before bootstrap",
  );
  // pnpm11.18 dirs.js: Linux uses XDG_CONFIG_HOME/pnpm or ~/.config/pnpm.
  // System/user npmrc sources supply registry/auth settings, not executable YAML settings.
  const globalConfig = bootstrapGlobalConfigPath(environment);
  assert.ok(isAbsolute(globalConfig), "Bootstrap global pnpm configuration path must be absolute");
  await assertAbsent(
    globalConfig,
    "Ambient global pnpm YAML configuration is forbidden before bootstrap",
  );
  for (const directory of bootstrapDirectories) {
    for (const name of [".pnpmfile.cjs", ".pnpmfile.mjs"]) {
      await assertAbsent(
        join(fileURLToPath(root), directory, name),
        "Local pnpm hook files or symlinks are forbidden before bootstrap",
      );
    }
  }
}

export function assertBootstrapConfiguration(raw: unknown): void {
  const settings = object(raw);
  for (const key of hookSettings) {
    assert.equal(settings[key], undefined, `Executable pnpm setting is forbidden: ${key}`);
  }
  assert.equal(settings.engineStrict, true, "Bootstrap engine enforcement changed");
  assert.equal(settings.strictPeerDependencies, true, "Bootstrap peer enforcement changed");
  assert.equal(settings.verifyDepsBeforeRun, "error", "Bootstrap dependency verification changed");
}

/** Builtin-only source proof; no pnpm process may run before this on each fresh runner. */
export async function preflightBootstrap(
  sourceSHA: string,
  root = new URL("../", import.meta.url),
  environment: NodeJS.ProcessEnv = process.env,
): Promise<CompleteTree> {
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
    sha(sourceSHA),
    "Bootstrap checkout is not the protected source",
  );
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
  const treeSHA = git("rev-parse", `${sourceSHA}^{tree}`).toString().trim();
  const tree = {
    ...parseCompleteTree({ sha: treeSHA, truncated: false, tree: rawEntries }, treeSHA),
    revision: sourceSHA,
  };
  assertFrozenSourceInputs(tree);
  for (const ancestor of [PREVIOUS_SOURCE_SHA, TARGET.headSHA]) {
    git("merge-base", "--is-ancestor", ancestor, sourceSHA);
  }
  for (const commit of TARGET_COMMIT_PARENTS) {
    const parents = git("show", "--no-patch", "--format=%P", commit.sha)
      .toString()
      .trim()
      .split(" ");
    assert.deepEqual(
      parents,
      commit.parents,
      "Local finite commit parents differ from the reviewed census",
    );
  }
  await assertLocalSource(tree, root);
  for (const path of BOOTSTRAP_INPUTS) {
    const entry = tree.entries.get(path);
    assert.ok(
      entry?.mode === "100644" && entry.type === "blob",
      `Bootstrap input must be a regular blob: ${path}`,
    );
    const reviewed = git("show", `${TARGET.headSHA}:${path}`);
    assert.equal(
      entry.sha,
      gitHash("blob", reviewed),
      `Bootstrap install control differs from reviewed H: ${path}`,
    );
  }
  assert.ok(
    [...tree.entries.keys()].every(
      (path) => ![".pnpmfile.cjs", ".pnpmfile.mjs"].includes(basename(path)),
    ),
    "Tracked pnpm hook files are forbidden before bootstrap",
  );
  return tree;
}

/** Scoped metadata proof after pinned package-manager setup, before either installation. */
export async function qualifyBootstrap(
  sourceSHA: string,
  root = new URL("../", import.meta.url),
  environment: NodeJS.ProcessEnv = process.env,
): Promise<void> {
  const tree = await preflightBootstrap(sourceSHA, root, environment);
  const directory = fileURLToPath(root);
  const read = (args: string[], cwd: string): string =>
    execFileSync("pnpm", args, {
      cwd,
      env: environment,
      encoding: "utf8",
      timeout: 20_000,
      maxBuffer: 64 * 1024,
    }).trim();
  assert.equal(read(["--version"], directory), "11.18.0", "Bootstrap requires exact pnpm11.18.0");
  // H's reviewed controls have no configDependencies. Global YAML and config overrides
  // were rejected before pnpm; these reads cannot load or resolve an ambient plugin.
  for (const child of bootstrapDirectories) {
    const settings: Record<string, unknown> = {};
    for (const key of [
      ...hookSettings,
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

function repoIdentity(raw: unknown): Record<string, unknown> {
  const repo = object(raw);
  assert.ok(
    repo.id === TARGET.repositoryId && repo.full_name === TARGET.repository,
    "Repository identity drift",
  );
  return repo;
}

const human = (raw: unknown): boolean => {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return false;
  }
  const account = object(raw);
  return (
    account.type === "User" &&
    typeof account.login === "string" &&
    account.login.length > 0 &&
    !/\[bot\]|^(github|web-flow)$/iu.test(account.login)
  );
};
const personMetadata = (raw: unknown): Record<string, unknown> => {
  const person = object(raw);
  assert.ok(
    typeof person.name === "string" &&
      person.name.trim().length > 0 &&
      typeof person.email === "string" &&
      person.email.includes("@"),
    "Missing Git author metadata",
  );
  return person;
};
/** Source-owned implementation of the reviewed exact owner-name-alias policy; raw strings never grant owner authority. */
export function assertCommitIdentity(
  pullRaw: unknown,
  commitValues: readonly unknown[],
  openPullValues: readonly unknown[],
): string {
  const pull = object(pullRaw),
    headSHA = sha(object(pull.head).sha);
  assert.ok(human(pull.user), "Bot/GitHub PR authors are forbidden");
  assert.ok(
    Number.isSafeInteger(pull.commits) && Number(pull.commits) >= 1 && Number(pull.commits) <= 250,
    "Complete commit evidence requires 1..250 PR commits",
  );
  const commits = commitValues.map(object);
  assert.ok(
    commits.length === pull.commits &&
      new Set(commits.map((commit) => sha(commit.sha))).size === commits.length &&
      commits.at(-1)!.sha === headSHA,
    "Incomplete or mismatched current-head commit evidence",
  );
  for (const commit of commits) {
    const author = personMetadata(object(commit.commit).author);
    assert.ok(
      !/\[bot\]|^(github|web-flow)$/iu.test(String(author.name).trim()) &&
        !/\[bot\]|^noreply@github\.com$/iu.test(String(author.email).trim()) &&
        (commit.author === null || human(commit.author)),
      "Bot/GitHub commit AUTHOR is forbidden",
    );
    assert.ok(
      !/^(?:codex|openai(?: codex)?)$/iu.test(String(author.name).trim()) &&
        !/^(?:codex|openai)@(?:openai\.com|users\.noreply\.github\.com)$/iu.test(
          String(author.email).trim(),
        ),
      "Codex/OpenAI source AUTHOR is forbidden",
    );
    const ownerClaim = (role: "author" | "committer"): boolean => {
      const account = commit[role] === null ? undefined : object(commit[role]),
        person = object(object(commit.commit)[role]);
      const name = typeof person.name === "string" ? person.name.trim().toLowerCase() : undefined;
      return (
        (typeof account?.login === "string" && account.login.toLowerCase() === "777genius") ||
        name === "777genius" ||
        (typeof person.email === "string" &&
          person.email.trim().toLowerCase() === "iliyazelenkog@gmail.com") ||
        (account === undefined && ["iliya", "илия"].includes(String(name)))
      );
    };
    if ((["author", "committer"] as const).some(ownerClaim)) {
      for (const role of ["author", "committer"] as const) {
        const account = object(commit[role]),
          person = personMetadata(object(commit.commit)[role]);
        assert.ok(
          account.type === "User" && account.login === "777genius" && account.id === ownerId,
          "Owner source requires actual User/777genius author AND committer associations",
        );
        assert.ok(
          ["iliya", "Илия"].includes(String(person.name)) &&
            person.email === "iliyazelenkog@gmail.com",
          "Owner source requires exact iliya/Илия and owner email in BOTH roles",
        );
        assert.ok(
          !/[\p{Cc}\p{Zl}\p{Zp}]/u.test(String(person.name)) &&
            /^[^\s@]+@[^\s@]+$/u.test(person.email) &&
            !/\[bot\]|^(github|web-flow|codex|openai(?: codex)?)$/iu.test(
              String(person.name).trim(),
            ) &&
            !/\[bot\]|^noreply@github\.com$|^(?:codex|openai)@(?:openai\.com|users\.noreply\.github\.com)$/iu.test(
              person.email,
            ),
          "Owner source requires valid non-Bot/non-Codex raw metadata in BOTH roles",
        );
      }
    }
  }
  const matching = openPullValues.map(object).filter((value) => object(value.head).sha === headSHA);
  assert.ok(
    matching.some((value) => value.number === pull.number) &&
      matching.every((value) => human(value.user)),
    "Conflicting Bot/GitHub PR author on the same head",
  );
  return JSON.stringify({
    commits,
    sameHead: matching
      .map((value) => [value.number, value.id, value.user, object(value.head).sha])
      .toSorted((left, right) => Number(left[0]) - Number(right[0])),
  });
}

export function targetPullSnapshot(raw: unknown, exact = true): string {
  const pull = object(raw),
    base = object(pull.base),
    head = object(pull.head);
  repoIdentity(base.repo);
  repoIdentity(head.repo);
  assert.ok(
    pull.state === "open" &&
      pull.merged === false &&
      typeof pull.draft === "boolean" &&
      base.ref === "main" &&
      typeof head.ref === "string" &&
      head.ref.length > 0 &&
      Number.isSafeInteger(pull.changed_files) &&
      Number(pull.changed_files) >= 1 &&
      Number(pull.changed_files) <= 3000,
    "Invalid live source PR metadata",
  );
  positive(pull.number);
  positive(pull.id);
  sha(base.sha);
  sha(head.sha);
  if (exact) {
    const actor = object(pull.user);
    assert.ok(
      pull.number === TARGET.pullRequest &&
        pull.id === TARGET.pullId &&
        !pull.draft &&
        base.sha === TARGET.baseSHA &&
        head.sha === TARGET.headSHA &&
        head.ref === TARGET.headRef &&
        pull.changed_files === TARGET_TUPLE.length &&
        pull.commits === TARGET.commits &&
        actor.type === "User" &&
        actor.login === "777genius" &&
        actor.id === ownerId,
      "Live exact runtime/admission tuple drift",
    );
  }
  return JSON.stringify([
    pull.id,
    pull.number,
    pull.state,
    pull.merged,
    pull.draft,
    base.sha,
    head.sha,
    base.ref,
    head.ref,
    pull.changed_files,
    pull.commits,
    pull.user,
    pull.updated_at,
  ]);
}

export function executorFromEnvironment(
  environment: NodeJS.ProcessEnv = process.env,
  event?: unknown,
): ExecutorInput {
  assertTargetBinding();
  const runId = Number(environment.GITHUB_RUN_ID),
    runAttempt = Number(environment.GITHUB_RUN_ATTEMPT);
  assert.ok(
    /^[1-9][0-9]*$/u.test(environment.GITHUB_RUN_ID ?? "") &&
      /^[1-9][0-9]*$/u.test(environment.GITHUB_RUN_ATTEMPT ?? ""),
    "Invalid real run coordinates",
  );
  positive(runId);
  positive(runAttempt);
  assert.equal(environment.GITHUB_REPOSITORY, TARGET.repository, "Wrong execution repository");
  assert.equal(
    environment.SOURCE_WORKFLOW_REPOSITORY,
    TARGET.repository,
    "Wrong called source repository",
  );
  assert.equal(
    environment.SOURCE_WORKFLOW_PATH,
    SOURCE_WORKFLOW,
    "Wrong called source workflow path",
  );
  const sourceSHA = sha(environment.SOURCE_WORKFLOW_SHA),
    callerWorkflowSHA = sha(environment.GITHUB_WORKFLOW_SHA);
  const common = {
    repository: TARGET.repository,
    sourceRef: SOURCE_REF,
    sourceSHA,
    workflowPath: SOURCE_WORKFLOW,
    runId,
    runAttempt,
    callerWorkflowRef: String(environment.GITHUB_WORKFLOW_REF),
    callerWorkflowSHA,
  };
  if (environment.GITHUB_EVENT_NAME === "push") {
    if (CANARY_REFS.includes(String(environment.GITHUB_REF))) {
      const ref = String(environment.GITHUB_REF),
        headSHA = sha(environment.GITHUB_SHA),
        payload = object(event);
      assert.equal(payload.ref, ref, "Canary payload ref differs from actual event");
      assert.equal(payload.after, headSHA, "Canary payload head differs from actual event");
      assert.equal(payload.deleted, false, "Deleted canary source");
      repoIdentity(payload.repository);
      assert.equal(callerWorkflowSHA, headSHA, "Canary defining caller is not event-head owned");
      assert.equal(
        environment.SOURCE_WORKFLOW_REF,
        `${TARGET.repository}/${SOURCE_WORKFLOW}@${sourceSHA}`,
        "Canary must pin immutable source",
      );
      assert.equal(
        environment.GITHUB_WORKFLOW_REF,
        `${TARGET.repository}/${CANARY_WORKFLOW}@${ref}`,
        "Wrong canary caller",
      );
      return { ...common, mode: "canary", event: "push", targetHeadSHA: headSHA };
    }
    assert.equal(environment.GITHUB_REF, SOURCE_REF, "Wrong staging push ref");
    assert.equal(environment.GITHUB_SHA, sourceSHA, "Push source and genuine event SHA differ");
    assert.equal(callerWorkflowSHA, sourceSHA, "Push defining workflow SHA differs");
    assert.equal(
      environment.SOURCE_WORKFLOW_REF,
      `${TARGET.repository}/${SOURCE_WORKFLOW}@${SOURCE_REF}`,
      "Wrong push defining workflow ref",
    );
    assert.equal(
      environment.GITHUB_WORKFLOW_REF,
      environment.SOURCE_WORKFLOW_REF,
      "Push workflow provenance differs",
    );
    return {
      ...common,
      mode: "push",
      event: "push",
      pullRequest: TARGET.pullRequest,
      targetBaseSHA: TARGET.baseSHA,
      targetHeadSHA: TARGET.headSHA,
    };
  }
  // Parsing binds a refusal status to the genuine event head; it grants no execution.
  // Keep publication able to revoke stale success before the collector rejects this mode.
  assert.equal(
    environment.GITHUB_EVENT_NAME,
    "pull_request_target",
    "Unsupported source successor event",
  );
  assert.equal(
    environment.SOURCE_WORKFLOW_REF,
    `${TARGET.repository}/${SOURCE_WORKFLOW}@${sourceSHA}`,
    "Reusable workflow must use an immutable source SHA",
  );
  assert.equal(
    environment.GITHUB_WORKFLOW_REF,
    `${TARGET.repository}/${CALLER_WORKFLOW}@refs/heads/main`,
    "Wrong protected main caller",
  );
  assert.equal(environment.GITHUB_REF, "refs/heads/main", "Caller is not protected main");
  const pull = object(object(event).pull_request);
  targetPullSnapshot(pull, false);
  const baseSHA = sha(object(pull.base).sha),
    headSHA = sha(object(pull.head).sha);
  assert.equal(environment.GITHUB_SHA, baseSHA, "Caller event is not the actual target base");
  assert.equal(callerWorkflowSHA, baseSHA, "Main caller workflow is not target-base owned");
  return {
    ...common,
    mode: "reusable",
    event: "pull_request_target",
    pullRequest: positive(pull.number),
    targetBaseSHA: baseSHA,
    targetHeadSHA: headSHA,
  };
}

export function callerWorkflowDefinition(sourceSHA: string): object {
  const permissions = {
    actions: "read",
    contents: "read",
    "pull-requests": "read",
    statuses: "write",
  };
  return {
    name: "Trusted Runtime and Admission Source Successor V17",
    on: { pull_request_target: { types: ["opened", "synchronize", "reopened", "edited"] } },
    permissions,
    jobs: {
      source: { uses: `${TARGET.repository}/${SOURCE_WORKFLOW}@${sha(sourceSHA)}`, permissions },
    },
  };
}

export function canaryWorkflowDefinition(sourceSHA: string): object {
  const permissions = {
    actions: "read",
    contents: "read",
    "pull-requests": "read",
    statuses: "write",
  };
  return {
    name: "Runtime and Admission Source Canary V17",
    on: { push: { branches: CANARY_REFS.map((ref) => ref.slice("refs/heads/".length)) } },
    permissions,
    jobs: {
      source: { uses: `${TARGET.repository}/${SOURCE_WORKFLOW}@${sha(sourceSHA)}`, permissions },
    },
  };
}
/** Exact source-derived wrapper bytes, usable by the dependency-free publisher. */
export function canaryWorkflowBytes(sourceSHA: string): Buffer {
  const branches = CANARY_REFS.map((ref) => `      - ${ref.slice("refs/heads/".length)}`);
  return Buffer.from(
    `name: Runtime and Admission Source Canary V17
on:
  push:
    branches:
${branches.join("\n")}
permissions:
  actions: read
  contents: read
  pull-requests: read
  statuses: write
jobs:
  source:
    uses: ${TARGET.repository}/${SOURCE_WORKFLOW}@${sha(sourceSHA)}
    permissions:
      actions: read
      contents: read
      pull-requests: read
      statuses: write
`,
  );
}

export async function assertCanaryWorkflow(bytes: Buffer, sourceSHA: string): Promise<void> {
  const { parse } = await import("yaml");
  assert.deepEqual(
    parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)),
    canaryWorkflowDefinition(sourceSHA),
    "Canary caller differs from canonical inputless immutable source contract",
  );
}

/** Resolve only a genuine canary push; neither inputs nor branch names can select a protected exception. */
export async function resolveExecutionTarget(
  api: GitHubReadApi,
  input: ExecutorInput,
): Promise<Omit<ProtectedExecutor, "sourceTreeSHA">> {
  if (input.mode !== "canary") {
    return input;
  }
  const prefix = `${TARGET.repository}/${CANARY_WORKFLOW}@`,
    ref = input.callerWorkflowRef.slice(prefix.length);
  assert.ok(
    input.callerWorkflowRef.startsWith(prefix) &&
      CANARY_REFS.includes(ref) &&
      input.callerWorkflowSHA === input.targetHeadSHA,
    "Unbound canary caller target",
  );
  const values = (await arrayPages(api, `${repositoryRoot}/pulls?state=open&base=main`))
    .flat()
    .map(object);
  const matches = values.filter(
    (value) =>
      object(value.head).sha === input.targetHeadSHA &&
      object(value.head).ref === ref.slice("refs/heads/".length) &&
      object(object(value.head).repo).full_name === TARGET.repository,
  );
  assert.equal(
    matches.length,
    1,
    "Canary must identify exactly one current open PR for its actual push head/ref",
  );
  const pull = object(await api.get(`${repositoryRoot}/pulls/${positive(matches[0]!.number)}`));
  targetPullSnapshot(pull, false);
  assert.ok(
    object(pull.head).sha === input.targetHeadSHA &&
      object(pull.head).ref === ref.slice("refs/heads/".length) &&
      pull.draft === false &&
      object(pull.user).id === ownerId &&
      object(pull.user).login === "777genius",
    "Live canary target drift",
  );
  return {
    ...input,
    pullRequest: positive(pull.number),
    targetBaseSHA: sha(object(pull.base).sha),
  };
}

export async function assertCallerWorkflow(bytes: Buffer, sourceSHA: string): Promise<void> {
  const { parse } = await import("yaml");
  assert.deepEqual(
    parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)),
    callerWorkflowDefinition(sourceSHA),
    "Main caller does not pin the exact reviewed source/runtime contract",
  );
}

function assertFiles(
  base: CompleteTree,
  head: CompleteTree,
  pages: readonly (readonly unknown[])[],
  count: number,
): unknown[] {
  assert.ok(
    pages.length >= 1 &&
      pages.length <= 32 &&
      pages.every(
        (page, index) =>
          page.length <= 100 &&
          (index === pages.length - 1 ? page.length < 100 : page.length === 100),
      ),
    "Incomplete file pagination",
  );
  const files = pages.flat(),
    seen = new Set<string>(),
    declared = new Set<string>();
  assert.equal(files.length, count, "Changed file count drift");
  for (const raw of files) {
    const file = object(raw);
    assert.ok(
      pathValid(file.filename) && !seen.has(file.filename),
      "Invalid or duplicate changed file",
    );
    seen.add(file.filename);
    declared.add(file.filename);
    sha(file.sha);
    assert.ok(
      ["added", "modified", "removed", "renamed", "copied", "changed"].includes(
        String(file.status),
      ),
      "Unknown file status",
    );
    assert.ok(
      file.previous_filename === undefined || pathValid(file.previous_filename),
      "Invalid rename origin",
    );
    if (file.status === "renamed") {
      assert.ok(
        pathValid(file.previous_filename) && base.entries.has(file.previous_filename),
        "Missing rename origin",
      );
      declared.add(file.previous_filename);
    }
    const selected = (file.status === "removed" ? base : head).entries.get(file.filename);
    assert.ok(
      selected && selected.type !== "tree" && selected.sha === file.sha,
      "Changed file is not bound to its complete Git tree",
    );
    if (file.status === "added") {
      assert.equal(base.entries.get(file.filename), undefined, "Added file already exists");
    }
    if (file.status === "removed") {
      assert.equal(head.entries.get(file.filename), undefined, "Removed file still exists");
    }
  }
  const changed = [...new Set([...base.entries.keys(), ...head.entries.keys()])].filter((path) => {
    const before = base.entries.get(path),
      after = head.entries.get(path);
    assert.ok(
      !before || !after || (before.type === "tree") === (after.type === "tree"),
      "Ancestor directory replacement",
    );
    return !sameEntry(before, after) && before?.type !== "tree" && after?.type !== "tree";
  });
  assert.deepEqual(
    changed.toSorted(),
    [...declared].toSorted(),
    "Hidden or spurious changed Git leaf",
  );
  return files;
}

function assertPreserved(
  base: CompleteTree,
  head: CompleteTree,
  paths: readonly string[],
  allowAbsent = false,
): void {
  for (const path of paths) {
    const before = base.entries.get(path),
      after = head.entries.get(path);
    if (allowAbsent && before === undefined && after === undefined) {
      continue;
    }
    assert.ok(
      before?.type === "blob" &&
        before.mode === "100644" &&
        after?.type === "blob" &&
        after.mode === "100644" &&
        sameEntry(before, after),
      `Protected v2 input changed or missing: ${path}`,
    );
  }
}

export interface SourceVerificationContext {
  readonly executor: ProtectedExecutor;
  readonly admissionSnapshot: AdmissionV1Snapshot;
}

/** Closed success domain, independent of YAML, legacy execution and installed dependencies.
 * Ordinary success is forbidden before retirement: a prior status survives a rule change. */
export function assertFiniteSourceGrant(
  raw: unknown,
  base: CompleteTree,
  head: CompleteTree,
  sourceSHA: string,
  context: SourceVerificationContext,
): "finite" | "positive-canary" {
  const evidence = object(raw),
    executor = context.executor,
    pull = object(context.admissionSnapshot.pull);
  assert.ok(
    (executor.mode === "push" || executor.mode === "canary") && executor.event === "push",
    "Finite-only successor refuses reusable and ordinary execution",
  );
  assert.ok(
    executor.repository === TARGET.repository &&
      executor.sourceRef === SOURCE_REF &&
      executor.workflowPath === SOURCE_WORKFLOW &&
      executor.sourceSHA === sha(sourceSHA) &&
      evidence.repository === TARGET.repository &&
      executor.pullRequest === evidence.pullRequest &&
      executor.targetBaseSHA === evidence.baseSHA &&
      executor.targetHeadSHA === evidence.headSHA &&
      evidence.sourceSHA === evidence.headSHA,
    "Finite success execution is not bound to the same source and target",
  );
  assert.equal(
    executor.targetBaseSHA,
    TARGET.baseSHA,
    "Finite success requires the exact target base",
  );
  assert.equal(base.sha, TARGET.baseTreeSHA, "Finite success base tree drift");
  targetPullSnapshot(pull, executor.mode === "push");
  const actor = object(pull.user),
    actualBase = object(pull.base),
    actualHead = object(pull.head);
  assert.ok(
    !pull.draft &&
      actor.type === "User" &&
      actor.id === ownerId &&
      actor.login === "777genius" &&
      pull.number === evidence.pullRequest &&
      actualBase.sha === evidence.baseSHA &&
      actualHead.sha === evidence.headSHA &&
      pull.changed_files === evidence.changedFiles,
    "Finite success requires the same Ready owner PR and live target",
  );
  assert.deepEqual(context.admissionSnapshot.files, evidence.files, "Finite success files drift");
  const repository = repoIdentity(context.admissionSnapshot.repository),
    branch = object(context.admissionSnapshot.defaultBranch);
  assert.ok(
    repository.default_branch === "main" &&
      branch.name === "main" &&
      branch.protected === true &&
      object(branch.commit).sha === TARGET.baseSHA,
    "Finite success requires the exact protected default branch",
  );
  // The only permitted third-owner change is the precise PR501 Git image:
  // protected main/canaries retain the original, finite provider HEAD owns the new.
  for (const tree of [base, head]) {
    const entry = tree.entries.get(ADMISSION_EVIDENCE_WORKFLOW);
    const expected =
      executor.mode === "push" && tree === head
        ? "b86459dddde58b4a55d55e329811b09fb8234ee0"
        : ADMISSION_EVIDENCE_WORKFLOW_BLOB;
    assert.ok(
      entry?.type === "blob" && entry.mode === "100644" && entry.sha === expected,
      "The finite third-owner admission-evidence file image differs from PR501",
    );
  }
  const files = array(evidence.files),
    pages = Array.from({ length: Math.floor(files.length / 100) + 1 }, (_, index) =>
      files.slice(index * 100, (index + 1) * 100),
    );
  assertFiles(base, head, pages, Number(evidence.changedFiles));
  if (executor.mode === "push") {
    assert.ok(
      executor.pullRequest === TARGET.pullRequest &&
        executor.targetHeadSHA === TARGET.headSHA &&
        executor.callerWorkflowSHA === sourceSHA &&
        executor.callerWorkflowRef === `${TARGET.repository}/${SOURCE_WORKFLOW}@${SOURCE_REF}`,
      "Finite push cannot grant another target",
    );
    assertSourceTuple(base, head, pages);
    return "finite";
  }
  assert.ok(
    executor.callerWorkflowRef === `${TARGET.repository}/${CANARY_WORKFLOW}@${CANARY_REFS[0]}` &&
      executor.callerWorkflowSHA === executor.targetHeadSHA &&
      actualHead.ref === CANARY_REFS[0]!.slice("refs/heads/".length) &&
      pull.commits === 2 &&
      files.length === 2,
    "Only the exact positive canary can receive a finite success",
  );
  const wrapper = canaryWorkflowBytes(sourceSHA);
  for (const [path, before, beforeBytes, after, afterBytes] of [
    [
      "README.md",
      POSITIVE_CANARY_README.before,
      POSITIVE_CANARY_README.beforeBytes,
      POSITIVE_CANARY_README.after,
      POSITIVE_CANARY_README.afterBytes,
    ],
    [CANARY_WORKFLOW, null, 0, gitHash("blob", wrapper), wrapper.length],
  ] as const) {
    const oldEntry = base.entries.get(path),
      newEntry = head.entries.get(path);
    assert.ok(
      (before === null
        ? oldEntry === undefined
        : oldEntry?.type === "blob" &&
          oldEntry.mode === "100644" &&
          oldEntry.sha === before &&
          oldEntry.size === beforeBytes) &&
        newEntry?.type === "blob" &&
        newEntry.mode === "100644" &&
        newEntry.sha === after &&
        newEntry.size === afterBytes,
      `Positive canary exact inert image drift: ${path}`,
    );
  }
  const data = object(object(evidence.installationData)[CANARY_WORKFLOW]);
  assert.ok(
    data.encoding === "base64" && typeof data.content === "string",
    "Missing authenticated finite canary bytes",
  );
  const bytes = Buffer.from(data.content, "base64");
  assert.ok(
    bytes.toString("base64") === data.content &&
      bytes.equals(wrapper) &&
      data.sha === gitHash("blob", wrapper) &&
      data.size === wrapper.length &&
      head.entries.get(CANARY_WORKFLOW)!.size === wrapper.length,
    "Positive canary wrapper is not the exact executing-source image",
  );
  return "positive-canary";
}

export async function checkSourceSuccessor(
  raw: unknown,
  baseManifest: Buffer,
  baseLock: Buffer,
  sourceSHA: string,
  context: SourceVerificationContext,
): Promise<string> {
  assertTargetBinding();
  sha(sourceSHA);
  const evidence = object(raw),
    rawBase = object(evidence.baseTree),
    rawHead = object(evidence.headTree);
  assert.equal(evidence.repository, TARGET.repository, "Wrong source envelope repository");
  positive(evidence.pullRequest);
  sha(evidence.baseSHA);
  sha(evidence.headSHA);
  assert.equal(evidence.sourceSHA, evidence.headSHA, "Legacy target source must be its live head");
  assert.equal(evidence.baseRef, "main");
  assert.equal(evidence.defaultBranch, "main");
  assert.equal(evidence.headRepository, TARGET.repository);
  assert.equal(evidence.paginationComplete, true);
  const live = object(evidence.live);
  assert.equal(live.state, "open", "Target is not open");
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
    assert.equal(live[key], evidence[key], `Live source envelope drift: ${key}`);
  }
  const base = parseCompleteTree(rawBase, sha(rawBase.sha)),
    head = parseCompleteTree(rawHead, sha(rawHead.sha));
  for (const [path, bytes] of [
    ["package.json", baseManifest],
    ["pnpm-lock.yaml", baseLock],
  ] as const) {
    const entry = base.entries.get(path);
    assert.ok(
      entry?.type === "blob" &&
        entry.mode === "100644" &&
        gitHash("blob", bytes) === entry.sha &&
        entry.size === bytes.length,
      `Actual target-base install bytes are unbound: ${path}`,
    );
  }
  const flat = array(evidence.files);
  const pages = Array.from({ length: Math.floor(flat.length / 100) + 1 }, (_, index) =>
    flat.slice(index * 100, (index + 1) * 100),
  );
  assertFiles(base, head, pages, Number(evidence.changedFiles));
  if (
    evidence.pullRequest === TARGET.pullRequest &&
    evidence.baseSHA === TARGET.baseSHA &&
    evidence.headSHA === TARGET.headSHA
  ) {
    assert.equal(evidence.repository, TARGET.repository);
    assert.equal(evidence.sourceSHA, TARGET.headSHA);
    assert.equal(evidence.paginationComplete, true);
    assertFiniteSourceGrant(evidence, base, head, sourceSHA, context);
    // The exact reviewed tuple installs policy 3.2 source support only.
    // It changes no Cohort, policy-data selection or consumer activation authority.
    assertPreserved(base, head, [
      ...LEGACY_INPUTS,
      ...BOOTSTRAP_INPUTS,
      ...QUALITY_INPUTS.filter((path) => !FINITE_TARGET_PATHS.includes(path)),
      ...ADMISSION_INPUTS.filter((path) => !FINITE_TARGET_PATHS.includes(path)),
      ...FINITE_PRESERVED_ADMISSION_AUTHORITY,
      ...HISTORICAL_DATA_INPUTS,
      "scripts/check-docs-verifier-authority.mts",
      "scripts/check-docs-verifier-authority.test.mts",
      ...PREVIOUS_INSTALL_PATHS,
    ]);
    assertPreserved(
      base,
      head,
      [...PREVIOUS_SOURCE_INPUTS, ...SOURCE_INPUTS, ...INSTALL_PATHS],
      true,
    );
    return "bounded-b304-policy-source-installation";
  }
  if (head.entries.has(CANARY_WORKFLOW)) {
    const data = object(object(evidence.installationData)[CANARY_WORKFLOW]);
    assert.ok(
      data.encoding === "base64" && typeof data.content === "string",
      "Missing authenticated canary bytes",
    );
    const bytes = Buffer.from(data.content, "base64");
    assert.equal(
      gitHash("blob", bytes),
      head.entries.get(CANARY_WORKFLOW)!.sha,
      "Canary caller blob drift",
    );
    await assertCanaryWorkflow(bytes, sourceSHA);
  }
  // Both retained owners evaluate the same actual provider snapshot. This
  // temporary successor adds no permanent caller/ADR/evidence installation route.
  const { checkOrdinarySourceOwners } =
    await import("./runtime-admission-source-successor-v7-owners.ts");
  const result = await checkOrdinarySourceOwners(
    evidence,
    baseManifest,
    baseLock,
    sourceSHA,
    context.admissionSnapshot,
  );
  assertPreserved(
    base,
    head,
    [
      ...QUALITY_INPUTS,
      ...ADMISSION_INPUTS,
      ...CURRENT_RUNTIME_INPUTS,
      ...PREVIOUS_SOURCE_INPUTS,
      ...SOURCE_INPUTS,
      ...FINITE_PRESERVED_ADMISSION_AUTHORITY,
      ...INSTALL_PATHS,
    ],
    true,
  );
  assertFiniteSourceGrant(evidence, base, head, sourceSHA, context);
  return result.runtime;
}

async function protectedSourceSnapshot(
  api: GitHubReadApi,
  executor: ProtectedExecutor,
): Promise<string> {
  const [branchRaw, previousRaw, runRaw, summaries] = await Promise.all([
    api.get(
      `${repositoryRoot}/branches/${encodeURIComponent(SOURCE_REF.slice("refs/heads/".length))}`,
    ),
    api.get(
      `${repositoryRoot}/branches/${encodeURIComponent(PREVIOUS_SOURCE_REF.slice("refs/heads/".length))}`,
    ),
    api.get(`${repositoryRoot}/actions/runs/${executor.runId}/attempts/${executor.runAttempt}`),
    arrayPages(api, `${repositoryRoot}/rulesets?includes_parents=true`),
  ]);
  const branch = object(branchRaw),
    previous = object(previousRaw),
    run = object(runRaw);
  assert.ok(
    previous.name === PREVIOUS_SOURCE_REF.slice("refs/heads/".length) &&
      previous.protected === true &&
      object(previous.commit).sha === PREVIOUS_SOURCE_SHA,
    "Frozen runtime v4 source ref/protection drift",
  );
  assert.ok(
    branch.name === SOURCE_REF.slice("refs/heads/".length) && branch.protected === true,
    "Staged source is not visibly protected",
  );
  assert.equal(
    object(branch.commit).sha,
    executor.sourceSHA,
    "Locked defining workflow source moved",
  );
  repoIdentity(run.repository);
  assert.ok(
    run.id === executor.runId &&
      run.run_attempt === executor.runAttempt &&
      run.event === executor.event,
    "Current run provenance drift",
  );
  if (executor.mode === "push") {
    assert.ok(
      run.path === SOURCE_WORKFLOW &&
        run.head_sha === executor.sourceSHA &&
        run.head_branch === SOURCE_REF.slice("refs/heads/".length),
      "Genuine source push provenance drift",
    );
    const actor = object(run.actor);
    assert.ok(
      actor.type === "User" && actor.login === "777genius" && actor.id === ownerId,
      "Staged source push must originate with the owner",
    );
  } else {
    assert.ok(
      run.path === (executor.mode === "canary" ? CANARY_WORKFLOW : CALLER_WORKFLOW) &&
        run.head_sha === executor.targetHeadSHA,
      "Reusable target run provenance drift",
    );
    if (executor.mode === "canary") {
      const actor = object(run.actor);
      assert.ok(
        actor.type === "User" &&
          actor.login === "777genius" &&
          actor.id === ownerId &&
          executor.callerWorkflowRef ===
            `${TARGET.repository}/${CANARY_WORKFLOW}@refs/heads/${String(run.head_branch)}`,
        "Canary push actor/ref drift",
      );
    }
    const references = array(run.referenced_workflows).map(object);
    const matches = references.filter(
      (value) =>
        value.path === `${TARGET.repository}/${SOURCE_WORKFLOW}@${executor.sourceSHA}` &&
        value.sha === executor.sourceSHA,
    );
    assert.equal(
      matches.length,
      1,
      "Run does not reference the exact defining reusable workflow source",
    );
  }
  const flat = summaries.flat().map(object);
  assert.equal(
    new Set(flat.map((value) => value.id)).size,
    flat.length,
    "Duplicate ruleset pagination",
  );
  const rules = await Promise.all(
    flat.map((value) => api.get(`${repositoryRoot}/rulesets/${positive(value.id)}`)),
  );
  const lockId = assertStagingProtection(rules, "public_read"),
    previousLockId = assertPreviousSourceProtection(rules, "public_read");
  return JSON.stringify({
    source: object(branch.commit).sha,
    run: [
      run.id,
      run.run_attempt,
      run.event,
      run.path,
      run.head_sha,
      run.head_branch,
      run.referenced_workflows,
      run.actor,
    ],
    lock: rules.find((value) => object(value).id === lockId),
    previous: [previous, rules.find((value) => object(value).id === previousLockId)],
  });
}

export interface SourceEvidence {
  readonly executor: ProtectedExecutor;
  readonly sourceTree: CompleteTree;
  readonly baseTree: CompleteTree;
  readonly headTree: CompleteTree;
  readonly evidence: Readonly<Record<string, unknown>>;
  readonly admissionSnapshot: AdmissionV1Snapshot;
  readonly baseManifest: Buffer;
  readonly baseLock: Buffer;
  readonly recheck: () => Promise<void>;
  readonly protectionObservation: typeof HOSTED_PROTECTION_OBSERVATION;
}

const blobData = (document: VerifiedDocument): object => ({
  sha: document.blob,
  size: document.bytes.length,
  encoding: "base64",
  content: document.bytes.toString("base64"),
});
const treeData = (tree: CompleteTree): object => ({
  sha: tree.sha,
  truncated: false,
  tree: [...tree.entries.values()],
});
const inputData = (tree: CompleteTree): object =>
  Object.fromEntries(
    LEGACY_INPUTS.map((path) => {
      const entry = tree.entries.get(path);
      return [
        path,
        entry === undefined
          ? null
          : { path: entry.path, sha: entry.sha, mode: entry.mode, type: entry.type },
      ];
    }),
  );

export async function collectSourceEvidence(
  api: GitHubReadApi,
  unresolved: ExecutorInput,
): Promise<SourceEvidence> {
  assertTargetBinding();
  const input = await resolveExecutionTarget(api, unresolved);
  assert.ok(
    input.repository === TARGET.repository &&
      input.sourceRef === SOURCE_REF &&
      input.workflowPath === SOURCE_WORKFLOW &&
      ((input.mode === "push" && input.event === "push") ||
        (input.mode === "canary" && input.event === "push")),
    "Finite-only successor refuses reusable or unprotected execution",
  );
  sha(input.sourceSHA);
  sha(input.targetBaseSHA);
  sha(input.targetHeadSHA);
  positive(input.runId);
  positive(input.runAttempt);
  positive(input.pullRequest);
  if (input.mode === "push") {
    assert.ok(
      input.pullRequest === TARGET.pullRequest &&
        input.targetBaseSHA === TARGET.baseSHA &&
        input.targetHeadSHA === TARGET.headSHA &&
        input.callerWorkflowSHA === input.sourceSHA &&
        input.callerWorkflowRef === `${TARGET.repository}/${SOURCE_WORKFLOW}@${SOURCE_REF}`,
      "Push cannot choose another target",
    );
  } else if (input.mode === "canary") {
    assert.ok(
      input.callerWorkflowSHA === input.targetHeadSHA &&
        CANARY_REFS.some(
          (ref) => input.callerWorkflowRef === `${TARGET.repository}/${CANARY_WORKFLOW}@${ref}`,
        ),
      "Unbound canary execution",
    );
  }
  const sourceTree = await readTree(api, input.sourceSHA),
    executor: ProtectedExecutor = { ...input, sourceTreeSHA: sourceTree.sha };
  assertFrozenSourceInputs(sourceTree);
  const sourceSnapshot = await protectedSourceSnapshot(api, executor);
  let firstPull: Record<string, unknown> | undefined;
  let firstRepository: Record<string, unknown> | undefined;
  let firstDefaultBranch: Record<string, unknown> | undefined;
  const readLive = async (): Promise<string> => {
    const [controllerRaw, pullRaw, branchRaw, mainRaw, identityRaw] = await Promise.all([
      api.get(repositoryRoot),
      api.get(`${repositoryRoot}/pulls/${input.pullRequest}`),
      api.get(`${repositoryRoot}/branches/main`),
      api.get(`${repositoryRoot}/rulesets/19979783`),
      api.get(`${repositoryRoot}/rulesets/24363205`),
    ]);
    const controller = repoIdentity(controllerRaw),
      pull = object(pullRaw),
      branch = object(branchRaw);
    assert.ok(
      controller.default_branch === "main" &&
        controller.archived === false &&
        controller.disabled === false &&
        controller.fork === false,
      "Live default repository drift",
    );
    assert.ok(
      branch.name === "main" &&
        branch.protected === true &&
        object(branch.commit).sha === input.targetBaseSHA,
      "Live protected main moved",
    );
    const snapshot = targetPullSnapshot(pull, input.mode === "push");
    assert.ok(
      pull.number === input.pullRequest &&
        object(pull.base).sha === input.targetBaseSHA &&
        object(pull.head).sha === input.targetHeadSHA,
      "Target differs from genuine event",
    );
    assertMainProtection(mainRaw, identityRaw, "public_read");
    assert.equal(
      targetPullSnapshot(
        await api.get(`${repositoryRoot}/pulls/${input.pullRequest}`),
        input.mode === "push",
      ),
      snapshot,
      "Target moved during observation",
    );
    assert.equal(
      object(object(await api.get(`${repositoryRoot}/branches/main`)).commit).sha,
      input.targetBaseSHA,
      "Main moved during observation",
    );
    const [commits, openPulls] = await Promise.all([
      arrayPages(api, `${repositoryRoot}/pulls/${input.pullRequest}/commits`),
      arrayPages(api, `${repositoryRoot}/pulls?state=open&base=main`),
    ]);
    const commitIdentity = assertCommitIdentity(pull, commits.flat(), openPulls.flat());
    if (input.mode === "push") {
      assertTargetCommitParents(commits.flat());
    }
    if (input.mode === "canary") {
      const resolved = await resolveExecutionTarget(api, unresolved);
      assert.ok(
        resolved.pullRequest === input.pullRequest &&
          resolved.targetBaseSHA === input.targetBaseSHA,
        "Canary PR selection changed",
      );
    }
    firstPull ??= pull;
    firstRepository ??= controller;
    firstDefaultBranch ??= branch;
    return JSON.stringify({
      pull: snapshot,
      repository: [
        controller.id,
        controller.full_name,
        controller.default_branch,
        controller.archived,
        controller.disabled,
        controller.fork,
      ],
      defaultBranch: [branch.name, branch.protected, object(branch.commit).sha],
      main: mainRaw,
      identity: identityRaw,
      commitIdentity,
    });
  };
  const snapshot = await readLive(),
    pull = firstPull!;
  const [baseTree, headTree, pages] = await Promise.all([
    readTree(api, input.targetBaseSHA),
    readTree(api, input.targetHeadSHA),
    arrayPages(api, `${repositoryRoot}/pulls/${input.pullRequest}/files`),
  ]);
  const files = assertFiles(baseTree, headTree, pages, Number(pull.changed_files));
  const admissionSnapshot: AdmissionV1Snapshot = Object.freeze({
    pull,
    repository: firstRepository!,
    defaultBranch: firstDefaultBranch!,
    files,
  });
  if (input.mode === "push") {
    assertSourceTuple(baseTree, headTree, pages);
    const [comparisonRaw, commitPages] = await Promise.all([
      api.get(`${repositoryRoot}/compare/${TARGET.baseSHA}...${TARGET.headSHA}`),
      arrayPages(api, `${repositoryRoot}/pulls/${TARGET.pullRequest}/commits`),
    ]);
    const comparison = object(comparisonRaw),
      commits = commitPages.flat().map(object);
    assert.ok(
      comparison.status === "ahead" &&
        comparison.behind_by === 0 &&
        comparison.ahead_by === TARGET.commits &&
        comparison.total_commits === TARGET.commits &&
        object(comparison.base_commit).sha === TARGET.baseSHA &&
        object(comparison.merge_base_commit).sha === TARGET.baseSHA,
      "Finite target is not based on the exact current main",
    );
    assert.ok(
      commits.length === TARGET.commits &&
        new Set(commits.map((value) => sha(value.sha))).size === commits.length &&
        commits.at(-1)!.sha === TARGET.headSHA,
      "Incomplete finite source commits",
    );
    assert.deepEqual(
      commits.map((value) => sha(value.sha)).toSorted(),
      TARGET_COMMITS,
      "Finite source commit identities changed",
    );
    assertTargetCommitParents(commits);
  }
  const [baseManifest, baseLock, headManifest, headLock] = await Promise.all([
    readVerifiedDocument(api, baseTree, input.targetBaseSHA, "package.json"),
    readVerifiedDocument(api, baseTree, input.targetBaseSHA, "pnpm-lock.yaml"),
    readVerifiedDocument(api, headTree, input.targetHeadSHA, "package.json"),
    readVerifiedDocument(api, headTree, input.targetHeadSHA, "pnpm-lock.yaml"),
  ]);
  const installationData: Record<string, unknown> = {};
  if (executor.mode === "canary") {
    installationData[CANARY_WORKFLOW] = blobData(
      await readVerifiedDocument(api, headTree, input.targetHeadSHA, CANARY_WORKFLOW),
    );
  }
  const live = {
    state: "open",
    pullRequest: input.pullRequest,
    repository: TARGET.repository,
    baseSHA: input.targetBaseSHA,
    headSHA: input.targetHeadSHA,
    sourceSHA: input.targetHeadSHA,
    baseRef: "main",
    defaultBranch: "main",
    headRepository: TARGET.repository,
    changedFiles: pull.changed_files,
  };
  const evidence = {
    ...live,
    base: "5abed741aff64506d0e9f87f76541a4e93af7e4a",
    reviewTarget: "96cb95a89ca4a133fbb626133eb3ac6289938ff7",
    files,
    paginationComplete: true,
    baseTree: treeData(baseTree),
    headTree: treeData(headTree),
    baseInputs: inputData(baseTree),
    headInputs: inputData(headTree),
    headData: { "package.json": blobData(headManifest), "pnpm-lock.yaml": blobData(headLock) },
    installationData,
    live,
  };
  const recheck = async (): Promise<void> => {
    assert.equal(
      await protectedSourceSnapshot(api, executor),
      sourceSnapshot,
      "Protected source/run moved during verification",
    );
    assert.equal(
      await readLive(),
      snapshot,
      "Target or main protections changed during verification",
    );
  };
  await recheck();
  return {
    executor,
    sourceTree,
    baseTree,
    headTree,
    evidence,
    admissionSnapshot,
    baseManifest: baseManifest.bytes,
    baseLock: baseLock.bytes,
    recheck,
    protectionObservation: HOSTED_PROTECTION_OBSERVATION,
  };
}

export function createGitHubReadApi(token: string): GitHubStatusApi {
  assert.ok(token.length > 0, "A job-scoped GitHub token is required");
  const request = async (
    method: "GET" | "POST",
    path: string,
    body?: unknown,
  ): Promise<unknown> => {
    assert.ok(
      path === repositoryRoot || path.startsWith(`${repositoryRoot}/`),
      "Cross-repository core request refused",
    );
    assert.ok(
      !/[\\\r\n#]/u.test(path) && !/(?:^|\/)\.\.(?:\/|$|\?)/u.test(decodeURIComponent(path)),
      "Unsafe GitHub API path",
    );
    const response = await fetch(`https://api.github.com/${path}`, {
      method,
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    assert.ok(response.ok, `GitHub ${method} ${path} failed with HTTP ${response.status}`);
    const text = await response.text();
    assert.ok(Buffer.byteLength(text) <= 16 * 1024 * 1024, "Oversized GitHub API response");
    return JSON.parse(text) as unknown;
  };
  return {
    get: (path) => request("GET", path),
    postStatus: (head, value) => {
      sha(head);
      assert.equal(value.context, SOURCE_CONTEXT, "Legacy or unowned status context refused");
      assert.ok(
        ["pending", "success", "failure"].includes(value.state),
        "Unknown source status state",
      );
      return request("POST", `${repositoryRoot}/statuses/${head}`, value);
    },
  };
}

export async function assertCurrentSuccessfulJobs(
  api: GitHubReadApi,
  executor: ProtectedExecutor,
): Promise<void> {
  const jobs: Record<string, unknown>[] = [];
  let total: number | undefined;
  for (let page = 1; page <= 32; page += 1) {
    const data = object(
      await api.get(
        `${repositoryRoot}/actions/runs/${executor.runId}/attempts/${executor.runAttempt}/jobs?per_page=100&page=${page}`,
      ),
    );
    const values = array(data.jobs).map(object),
      count = positive(data.total_count);
    total ??= count;
    assert.equal(count, total, "Moving job pagination");
    assert.ok(values.length <= 100, "Oversized job page");
    jobs.push(...values);
    if (values.length < 100) {
      break;
    }
    assert.ok(page < 32, "Job pagination exceeded bound");
  }
  assert.ok(
    total === jobs.length && new Set(jobs.map((job) => positive(job.id))).size === jobs.length,
    "Incomplete current-attempt job evidence",
  );
  for (const name of ["qualify", "source"]) {
    const matches = jobs.filter(
      (job) =>
        job.name === name || (typeof job.name === "string" && job.name.endsWith(` / ${name}`)),
    );
    assert.equal(matches.length, 1, `Missing or duplicate ${name} job`);
    const job = matches[0]!;
    assert.ok(
      job.run_id === executor.runId &&
        job.run_attempt === executor.runAttempt &&
        job.head_sha === (executor.mode === "push" ? executor.sourceSHA : executor.targetHeadSHA) &&
        job.status === "completed" &&
        job.conclusion === "success",
      `Current-attempt ${name} did not succeed`,
    );
    const steps = array(job.steps).map(object);
    assert.ok(
      steps.length > 0 &&
        steps.every(
          (step) =>
            step.status === "completed" && ["success", "skipped"].includes(String(step.conclusion)),
        ) &&
        steps.some((step) => step.conclusion === "success"),
      `Incomplete ${name} steps`,
    );
    const requiredName =
      name === "qualify"
        ? "Exercise accepting and rejecting source successor cases"
        : "Verify actual protected source semantics";
    const required = steps.filter((step) => step.name === requiredName);
    assert.ok(
      required.length === 1 &&
        required[0]!.status === "completed" &&
        required[0]!.conclusion === "success",
      `Decisive ${name} step did not actually succeed`,
    );
  }
}

export async function publishSourceSuccessor(
  api: GitHubStatusApi,
  input: ExecutorInput,
): Promise<void> {
  assertTargetBinding();
  // The immutable defining workflow derives this SHA from the genuine event (or exact finite tuple).
  // Revoke stale shared-SHA success even if live PR resolution fails; only granting success requires all authority proofs.
  const headSHA = sha(input.targetHeadSHA);
  positive(input.runId);
  positive(input.runAttempt);
  const status = (state: "pending" | "success" | "failure"): Promise<unknown> =>
    api.postStatus(headSHA, {
      context: SOURCE_CONTEXT,
      state,
      target_url: `https://github.com/${TARGET.repository}/actions/runs/${input.runId}/attempts/${input.runAttempt}`,
      description: `Protected runtime/admission successor v17: ${state}`,
    });
  try {
    await status("pending");
    const executor = await resolveExecutionTarget(api, input);
    const initial = object(
      await api.get(`${repositoryRoot}/pulls/${positive(executor.pullRequest)}`),
    );
    targetPullSnapshot(initial, executor.mode === "push");
    assert.ok(
      object(initial.base).sha === executor.targetBaseSHA && object(initial.head).sha === headSHA,
      "Unsafe status target drift",
    );
    const bound = await collectSourceEvidence(api, executor);
    const assertGrant = (): void => {
      assertFiniteSourceGrant(
        bound.evidence,
        bound.baseTree,
        bound.headTree,
        bound.executor.sourceSHA,
        { executor: bound.executor, admissionSnapshot: bound.admissionSnapshot },
      );
    };
    assertGrant();
    await assertLocalSource(bound.sourceTree);
    await assertCurrentSuccessfulJobs(api, bound.executor);
    await bound.recheck();
    assertGrant();
    await status("success");
    await bound.recheck();
    assertGrant();
  } catch (error) {
    let statusFailure: { error: unknown } | undefined;
    try {
      await status("failure");
    } catch (statusError) {
      statusFailure = { error: statusError };
    }
    if (statusFailure !== undefined) {
      throw new AggregateError(
        [error, statusFailure.error],
        "Source publication failed and its failure status could not be recorded",
        { cause: error },
      );
    }
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  assertTargetBinding();
  const mode = process.argv[2];
  assert.ok(
    process.argv.length === 3 &&
      ["preflight", "bootstrap", "qualify", "source", "publish"].includes(String(mode)),
    "Use preflight, bootstrap, qualify, source or publish",
  );
  if (mode === "preflight" || mode === "bootstrap") {
    assert.equal(
      process.env.SOURCE_WORKFLOW_REPOSITORY,
      TARGET.repository,
      "Bootstrap repository drift",
    );
    assert.equal(
      process.env.SOURCE_WORKFLOW_PATH,
      SOURCE_WORKFLOW,
      "Bootstrap workflow path drift",
    );
    assert.ok(
      process.env.SOURCE_WORKFLOW_REF === `${TARGET.repository}/${SOURCE_WORKFLOW}@${SOURCE_REF}` ||
        process.env.SOURCE_WORKFLOW_REF ===
          `${TARGET.repository}/${SOURCE_WORKFLOW}@${sha(process.env.SOURCE_WORKFLOW_SHA)}`,
      "Bootstrap workflow reference drift",
    );
    if (mode === "preflight") {
      await preflightBootstrap(sha(process.env.SOURCE_WORKFLOW_SHA));
    } else {
      await qualifyBootstrap(sha(process.env.SOURCE_WORKFLOW_SHA));
    }
    console.log(
      mode === "preflight"
        ? "Builtin-only immutable source and ambient hook preflight verified"
        : "Immutable source bootstrap controls and hook-free pnpm configuration verified",
    );
  } else {
    const event = ["pull_request_target", "push"].includes(String(process.env.GITHUB_EVENT_NAME))
      ? (JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH ?? "", "utf8")) as unknown)
      : undefined;
    const executor = executorFromEnvironment(process.env, event),
      api = createGitHubReadApi(process.env.GITHUB_TOKEN ?? "");
    if (mode === "publish") {
      await publishSourceSuccessor(api, executor);
    } else {
      const bound = await collectSourceEvidence(api, executor);
      await assertLocalSource(bound.sourceTree);
      if (mode === "source") {
        const result = await checkSourceSuccessor(
          bound.evidence,
          bound.baseManifest,
          bound.baseLock,
          executor.sourceSHA,
          { executor: bound.executor, admissionSnapshot: bound.admissionSnapshot },
        );
        await bound.recheck();
        console.log(
          JSON.stringify({
            result,
            executor: bound.executor,
            protectionObservation: bound.protectionObservation,
          }),
        );
      } else {
        await bound.recheck();
        console.log(
          JSON.stringify({
            result: "source-qualified-semantics-separate",
            executor: bound.executor,
            protectionObservation: bound.protectionObservation,
          }),
        );
      }
    }
  }
}
