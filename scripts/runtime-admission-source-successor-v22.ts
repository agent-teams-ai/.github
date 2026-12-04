import assert from "node:assert/strict";
import {
  parseCompleteTree,
  LEGACY_INPUTS,
  type CompleteTree,
  type ProtectionVisibility,
} from "./runtime-admission-source-successor-v4.ts";
import {
  assertSourceLock as assertFrozenV21Lock,
  checkOrdinarySource as checkFrozenV21,
  assertPreservedSourceInputs as assertFrozenV21Inputs,
  mapping,
  array,
  gitSHA,
  positive,
} from "./runtime-admission-source-successor-v21.ts";
export {
  mapping,
  array,
  gitSHA,
  positive,
  blobSHA,
  authorizingPullSnapshot,
  assertPreservedV15Protection,
  assertPreservedV18Protection,
  assertPreservedV19Protection,
  FROZEN_V18_SHA,
  FROZEN_V19_SHA,
  FROZEN_V20_SHA,
  assertPreservedSource20Protection,
  PREPARATION_PREDECESSOR_SHA,
} from "./runtime-admission-source-successor-v21.ts";
import { INSTALLATION_BINDING } from "./runtime-admission-source-successor-v22-target.ts";
export const REPOSITORY = "agent-teams-ai/.github";
export const REPOSITORY_ID = 1316243981;
export const SOURCE_REF = "refs/heads/governance/runtime-admission-source-successor-v22";
export const SOURCE_WORKFLOW = ".github/workflows/runtime-admission-source-successor-v22.yml";
export const SOURCE_CONTEXT = "runtime-admission-source-successor-v22";
export const PREDECESSOR_CONTEXT = "runtime-admission-source-successor-v21";
export const EVIDENCE_CONTEXT = "trusted-admission-evidence";
export const CALLER_WORKFLOW =
  ".github/workflows/runtime-admission-source-successor-v22-caller.yml";
export const CANARY_WORKFLOW = ".github/workflows/runtime-admission-source-v22-canary.yml";
export const CANARY_REFS = Object.freeze([
  "refs/heads/qualification/runtime-admission-positive-v22",
  "refs/heads/qualification/runtime-admission-runtime-negative-v22",
  "refs/heads/qualification/runtime-admission-admission-negative-v22",
]);
export const MECHANISM_PATHS = Object.freeze(
  INSTALLATION_BINDING.changes.map((image) => image.path),
);
/** Imported authority and the ordinary workflow must be present after installation. */
export const ORDINARY_AUTHORITY_PATHS = Object.freeze([
  "scripts/docs-caller-applicability.ts",
  "scripts/docs-data-parsers.ts",
  "scripts/docs-portable-consumer.ts",
  ".github/workflows/docs-protocol-authoring.yml",
]);
export const INSTALL_PATHS = Object.freeze([CALLER_WORKFLOW]);
export const INSTALLER_PATHS = Object.freeze([CALLER_WORKFLOW, ...MECHANISM_PATHS]);
export const SOURCE_INPUTS = Object.freeze([
  "scripts/runtime-admission-source-successor-v22.ts",
  "scripts/runtime-admission-source-successor-v22-target.ts",
  "scripts/runtime-admission-source-successor-v22-installation.ts",
  "scripts/runtime-admission-source-successor-v22-bootstrap.ts",
  "scripts/runtime-admission-source-successor-v22-execution.ts",
  "scripts/runtime-admission-source-successor-v22-provider.ts",
  "scripts/runtime-admission-source-successor-v22-transport.ts",
  "scripts/runtime-admission-source-successor-v22-provider.test.ts",
  "scripts/runtime-admission-source-successor-v22.test.ts",
  "scripts/runtime-admission-source-successor-v22-test-fixtures.ts",
  "tsconfig.runtime-admission-source-successor-v22.json",
  SOURCE_WORKFLOW,
  ".github/workflows/runtime-admission-source-successor-v22-full-preparation.yml",
]);
export const PACKAGE_MANAGER_VERSION = "11.28.10";
export const FROZEN_V21_SHA = "a980f450d6463a22406f6a0989aef4cbb5208fca";
export const FROZEN_PREDECESSOR_IMAGES: readonly (readonly [string, string])[] = Object.freeze([
  ["scripts/runtime-admission-source-successor-v21.ts", "e3b39eed77dc37f6e66fe73bb05786219a52cec5"],
  [
    "scripts/runtime-admission-source-successor-v21-target.ts",
    "eec04afcf97f801041bc0b11618e085af00ecde4",
  ],
  [
    "scripts/runtime-admission-source-successor-v21-installation.ts",
    "230541e0684063191cb74d257252ce8a3ed60832",
  ],
  [
    "scripts/runtime-admission-source-successor-v21-bootstrap.ts",
    "9975037615b07018cedee20fdd145c7fa6dc4a2c",
  ],
  [
    "scripts/runtime-admission-source-successor-v21-execution.ts",
    "f2a64b409f090af5a5c1959dd0259d0bdec41698",
  ],
  [
    "scripts/runtime-admission-source-successor-v21-provider.ts",
    "ee79d560e0f95113815944cfaf01a90caf1fadd5",
  ],
  [
    "scripts/runtime-admission-source-successor-v21-transport.ts",
    "0898c1a1f5a2295bc249e7f1c9c7f41707c33ece",
  ],
  [
    "scripts/runtime-admission-source-successor-v21-provider.test.ts",
    "408d2855f44b39d45a021827c74001946a44c60f",
  ],
  [
    "scripts/runtime-admission-source-successor-v21.test.ts",
    "163fc3a06d91d010240a52bbc2b83bab12994576",
  ],
  [
    "scripts/runtime-admission-source-successor-v21-test-fixtures.ts",
    "a4225139dec2f2aa19adb26a452eb4e3dd87688a",
  ],
  [
    "scripts/runtime-admission-source-successor-v21-tests.ts",
    "356ae05fc0cf2e5da15f9ae0df6244d738167bbc",
  ],
  [
    "tsconfig.runtime-admission-source-successor-v21.json",
    "f4fa1c5fe8a87a4f634bfc261f8fcf862ecb2f7a",
  ],
  [
    ".github/workflows/runtime-admission-source-successor-v21-full-preparation.yml",
    "39aaf0b19cada2c6917dfc3a862b2daa85119493",
  ],
  [
    ".github/workflows/runtime-admission-source-successor-v21.yml",
    "cb13fbda4b08829653b32c267db4340053775c43",
  ],
]);
export const OWNER = Object.freeze({
  actor_id: 13103045,
  actor_type: "User",
  bypass_mode: "always",
});
const retained = ["check", "trusted-validation", "trusted-admission-authority-evolution-v1"];
type Mapping = Record<string, unknown>;
const sorted = (values: readonly string[]) => [...values].toSorted();
/** Exact authorized owner-main profile; real provider inputs are never rewritten. */
export function assertMainProtection(
  mainRaw: unknown,
  identityRaw: unknown,
  visibility: ProtectionVisibility = "owner_full",
): void {
  assert.ok(visibility === "owner_full" || visibility === "public_read");
  const main = mapping(mainRaw),
    identity = mapping(identityRaw);
  for (const [rule, id, include] of [
    [main, 19979783, ["~DEFAULT_BRANCH", "refs/heads/main"]],
    [identity, 24363205, ["~DEFAULT_BRANCH"]],
  ] as const) {
    assert.equal(rule.id, id);
    assert.equal(rule.source, REPOSITORY);
    assert.equal(rule.source_type, "Repository");
    assert.equal(rule.target, "branch");
    assert.equal(rule.enforcement, "active");
    assert.deepEqual(mapping(rule.conditions).ref_name, { include, exclude: [] });
    if (visibility === "owner_full" || Object.hasOwn(rule, "bypass_actors")) {
      assert.deepEqual(rule.bypass_actors, [OWNER]);
    }
    if (visibility === "owner_full" || Object.hasOwn(rule, "current_user_can_bypass")) {
      assert.equal(
        rule.current_user_can_bypass,
        visibility === "owner_full" ? "always" : "never",
        "Hosted verifier must not bypass protection",
      );
    }
  }
  const mainRules = array(main.rules).map(mapping),
    identityRules = array(identity.rules).map(mapping);
  assert.deepEqual(sorted(mainRules.map((rule) => String(rule.type))), [
    "deletion",
    "non_fast_forward",
    "pull_request",
    "required_linear_history",
    "required_status_checks",
  ]);
  for (const type of ["deletion", "non_fast_forward", "required_linear_history"]) {
    assert.deepEqual(
      mainRules.find((rule) => rule.type === type),
      { type },
    );
  }
  assert.deepEqual(
    identityRules.map((rule) => rule.type),
    ["required_status_checks"],
  );
  const contexts = (rules: Mapping[]): string[] => {
    const checks = rules.filter((rule) => rule.type === "required_status_checks");
    assert.equal(checks.length, 1);
    const parameters = mapping(checks[0]!.parameters);
    assert.deepEqual(Object.keys(parameters).toSorted(), [
      "do_not_enforce_on_create",
      "required_status_checks",
      "strict_required_status_checks_policy",
    ]);
    assert.equal(parameters.strict_required_status_checks_policy, true);
    assert.equal(parameters.do_not_enforce_on_create, false);
    const values = array(parameters.required_status_checks).map(mapping);
    for (const check of values) {
      assert.deepEqual(Object.keys(check).toSorted(), ["context", "integration_id"]);
      assert.equal(typeof check.context, "string");
      assert.equal(check.integration_id, 15368);
    }
    assert.equal(new Set(values.map((check) => check.context)).size, values.length);
    return sorted(values.map((check) => String(check.context)));
  };
  const actual = contexts(mainRules),
    allowed = [
      [...retained, PREDECESSOR_CONTEXT, EVIDENCE_CONTEXT],
      [...retained, PREDECESSOR_CONTEXT, EVIDENCE_CONTEXT, SOURCE_CONTEXT],
      [...retained, EVIDENCE_CONTEXT, SOURCE_CONTEXT],
    ];
  assert.ok(
    allowed.some((value) => JSON.stringify(sorted(value)) === JSON.stringify(actual)),
    "Only initial Source21/native5, joint6 or final Source22/native5 are admitted",
  );
  assert.deepEqual(contexts(identityRules), ["commit-author-identity"]);
  assert.deepEqual(mainRules.find((rule) => rule.type === "pull_request")!.parameters, {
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
  });
}

/** Proposal only. Native evidence remains required in every phase. */
export function planProtectionTransition(
  mainRaw: unknown,
  identityRaw: unknown,
  phase: "add" | "finalize",
) {
  assertMainProtection(mainRaw, identityRaw);
  assert.ok(["add", "finalize"].includes(phase));
  const main = structuredClone(mapping(mainRaw)),
    identity = structuredClone(mapping(identityRaw));
  const parameters = mapping(
    array(main.rules)
      .map(mapping)
      .find((rule) => rule.type === "required_status_checks")!.parameters,
  );
  const checks = array(parameters.required_status_checks).map(mapping);
  const has = (context: string) => checks.some((check) => check.context === context);
  assert.ok(has(PREDECESSOR_CONTEXT) && has(EVIDENCE_CONTEXT));
  if (phase === "add") {
    assert.ok(!has(SOURCE_CONTEXT));
    checks.push({ context: SOURCE_CONTEXT, integration_id: 15368 });
  } else {
    assert.ok(has(SOURCE_CONTEXT));
  }
  parameters.required_status_checks =
    phase === "finalize" ? checks.filter((check) => check.context !== PREDECESSOR_CONTEXT) : checks;
  assertMainProtection(main, identity);
  return { phase, installation: "proposal-only-not-hosted-proof", main, identity };
}

export function assertSourceLock(
  values: readonly unknown[],
  visibility: ProtectionVisibility = "owner_full",
): number {
  assert.ok(visibility === "owner_full" || visibility === "public_read");
  const locks = values.map(mapping).filter((rule) => {
    if (rule.target !== "branch" || rule.enforcement !== "active") {
      return false;
    }
    const ref = mapping(mapping(rule.conditions).ref_name);
    return (
      JSON.stringify(ref.exclude) === "[]" &&
      JSON.stringify(ref.include) === JSON.stringify([SOURCE_REF])
    );
  });
  assert.equal(locks.length, 1, "Exactly one dedicated immutable V22 lock is required");
  const lock = locks[0]!;
  assert.equal(lock.source, REPOSITORY);
  assert.equal(lock.source_type, "Repository");
  if (visibility === "owner_full" || Object.hasOwn(lock, "bypass_actors")) {
    assert.deepEqual(lock.bypass_actors, [], "Source lock must never inherit owner bypass");
  }
  if (visibility === "owner_full" || Object.hasOwn(lock, "current_user_can_bypass")) {
    assert.equal(lock.current_user_can_bypass, "never");
  }
  const rules = array(lock.rules).map(mapping);
  assert.deepEqual(sorted(rules.map((rule) => String(rule.type))), [
    "deletion",
    "non_fast_forward",
    "update",
  ]);
  for (const rule of rules) {
    if (rule.type === "update" && Object.hasOwn(rule, "parameters")) {
      assert.deepEqual(rule, {
        type: "update",
        parameters: { update_allows_fetch_and_merge: false },
      });
    } else {
      assert.deepEqual(rule, { type: rule.type });
    }
  }
  return positive(lock.id);
}
/** New required authority blobs, followed by frozen Source21 with original evidence unchanged. */
export async function checkOrdinarySource(
  raw: unknown,
  baseManifest: Buffer,
  baseLock: Buffer,
  sourceSHA: string,
): Promise<string> {
  const evidence = mapping(raw),
    rawBase = mapping(evidence.baseTree),
    rawHead = mapping(evidence.headTree);
  const base = parseCompleteTree(rawBase, gitSHA(rawBase.sha)),
    head = parseCompleteTree(rawHead, gitSHA(rawHead.sha));
  for (const path of [...SOURCE_INPUTS, ...INSTALL_PATHS]) {
    assert.deepEqual(
      head.entries.get(path),
      base.entries.get(path),
      `Ordinary PR changes V22 authority: ${path}`,
    );
  }
  for (const path of ORDINARY_AUTHORITY_PATHS) {
    const before = base.entries.get(path),
      after = head.entries.get(path);
    assert.ok(
      before?.type === "blob" && before.mode === "100644",
      "Installed ordinary authority missing or nonregular: " + path,
    );
    assert.ok(
      after?.type === "blob" && after.mode === "100644",
      "Ordinary PR removes or replaces authority: " + path,
    );
    assert.deepEqual(after, before, "Ordinary PR changes imported authority: " + path);
  }
  return checkFrozenV21(raw, baseManifest, baseLock, sourceSHA);
}

export function assertPreservedSource21Protection(
  values: readonly unknown[],
  visibility: ProtectionVisibility = "owner_full",
): number {
  const id = assertFrozenV21Lock(values, visibility);
  assert.equal(id, 28710150, "Frozen Source21 lock identity drift");
  return id;
}
export function assertPreservedSourceInputs(tree: CompleteTree): void {
  assertFrozenV21Inputs(tree);
  for (const [path, sha] of FROZEN_PREDECESSOR_IMAGES) {
    const entry = tree.entries.get(path);
    assert.ok(
      entry?.type === "blob" && entry.mode === "100644" && entry.sha === sha,
      "Preserved Source21 input changed or missing: " + path,
    );
  }
}
export function assertPackageManagerVersion(version: string): void {
  assert.equal(version, PACKAGE_MANAGER_VERSION, "Bootstrap requires exact patched pnpm11.28.10");
}

export const treeData = (value: CompleteTree): object => ({
  sha: value.sha,
  truncated: false,
  tree: [...value.entries.values()],
});
export const inputData = (value: CompleteTree): object =>
  Object.fromEntries(
    LEGACY_INPUTS.map((path) => {
      const entry = value.entries.get(path);
      return [
        path,
        entry === undefined
          ? null
          : { path: entry.path, sha: entry.sha, mode: entry.mode, type: entry.type },
      ];
    }),
  );
export const blobData = (bytes: Buffer, sha: string): object => ({
  sha,
  size: bytes.length,
  encoding: "base64",
  content: bytes.toString("base64"),
});
