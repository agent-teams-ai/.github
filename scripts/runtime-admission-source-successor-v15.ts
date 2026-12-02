import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  checkSourceSuccessor as checkFrozenV4,
  parseCompleteTree,
  targetPullSnapshot,
  type CompleteTree,
  type ProtectionVisibility,
} from "./runtime-admission-source-successor-v4.ts";
import {
  INSTALLATION_BINDING,
  type InstallationBinding,
} from "./runtime-admission-source-successor-v15-target.ts";

export const REPOSITORY = "agent-teams-ai/.github";
export const REPOSITORY_ID = 1316243981;
export const SOURCE_REF =
  "refs/heads/governance/runtime-admission-source-successor-v15-recovery-20261203";
export const SOURCE_WORKFLOW = ".github/workflows/runtime-admission-source-successor-v15.yml";
export const SOURCE_CONTEXT = "runtime-admission-source-successor-v15";
export const PREDECESSOR_CONTEXT = "runtime-admission-source-successor-v4";
export const EVIDENCE_CONTEXT = "trusted-admission-evidence";
export const CALLER_WORKFLOW =
  ".github/workflows/runtime-admission-source-successor-v15-caller.yml";
export const ADR_PATH = "docs/decisions/runtime-admission-source-successor-v15.md";
export const EVIDENCE_PATH =
  "governance/evidence/docs-source-successor/runtime-admission-source-successor-v15-installation.md";
export const INSTALL_PATHS: readonly string[] = Object.freeze([
  CALLER_WORKFLOW,
  ADR_PATH,
  EVIDENCE_PATH,
]);
export const CORRECTION_PATHS: readonly string[] = Object.freeze([
  "scripts/docs-b304-policy-transition.ts",
  "scripts/docs-b304-policy-transition.test.ts",
  "scripts/fixtures/docs-b304-policy-transition/orch-skipped-provider-20261201.json.gz",
  ".github/workflows/docs-admission-evidence.yml",
  "scripts/docs-admission-workflow.test.mjs",
  "scripts/docs-cohort-policy.test.mjs",
]);
export const FIXED_INSTALLER_PATHS: readonly string[] = Object.freeze([
  ADR_PATH,
  EVIDENCE_PATH,
  ...CORRECTION_PATHS,
]);
export const INSTALLER_PATHS: readonly string[] = Object.freeze([
  CALLER_WORKFLOW,
  ...FIXED_INSTALLER_PATHS,
]);
export const SOURCE_INPUTS: readonly string[] = Object.freeze([
  "scripts/runtime-admission-source-successor-v15.ts",
  "scripts/runtime-admission-source-successor-v15-target.ts",
  "scripts/runtime-admission-source-successor-v15-provider.ts",
  "scripts/runtime-admission-source-successor-v15-evidence.ts",
  "scripts/runtime-admission-source-successor-v15.test.ts",
  "tsconfig.runtime-admission-source-successor-v15.json",
  SOURCE_WORKFLOW,
]);
export const CANARY_WORKFLOW = ".github/workflows/runtime-admission-source-v15-canary.yml";
export const CANARY_REFS = Object.freeze([
  "refs/heads/qualification/runtime-admission-positive-v15",
  "refs/heads/qualification/runtime-admission-runtime-negative-v15",
  "refs/heads/qualification/runtime-admission-admission-negative-v15",
]);
export const OWNER = Object.freeze({
  actor_id: 13103045,
  actor_type: "User",
  bypass_mode: "always",
});
const retained = ["check", "trusted-validation", "trusted-admission-authority-evolution-v1"];
type Mapping = Record<string, unknown>;
const isMapping = (value: unknown): value is Mapping =>
  value !== null && typeof value === "object" && !Array.isArray(value);
export function mapping(value: unknown): Mapping {
  assert.ok(isMapping(value));
  return value;
}
export function array(value: unknown): unknown[] {
  assert.ok(Array.isArray(value));
  return value;
}
export function gitSHA(value: unknown): string {
  assert.ok(typeof value === "string" && /^(?!0{40}$)[0-9a-f]{40}$/u.test(value));
  return value;
}
export function positive(value: unknown): number {
  assert.ok(Number.isSafeInteger(value) && Number(value) > 0);
  return Number(value);
}
export const blobSHA = (bytes: Buffer): string =>
  createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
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
      [...retained, SOURCE_CONTEXT],
      [...retained, EVIDENCE_CONTEXT, SOURCE_CONTEXT],
    ];
  assert.ok(
    allowed.some((value) => JSON.stringify(sorted(value)) === JSON.stringify(actual)),
    "Only the complete V4/evidence/V15 exchange is admitted",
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

/** Proposal only: add, finite two-owner bridge, restore, then permanent V4 retirement. */
export function planProtectionTransition(
  mainRaw: unknown,
  identityRaw: unknown,
  phase: "add" | "bridge" | "restore" | "retire" | "remove",
) {
  assertMainProtection(mainRaw, identityRaw);
  assert.ok(["add", "bridge", "restore", "retire", "remove"].includes(phase));
  const main = structuredClone(mapping(mainRaw)),
    identity = structuredClone(mapping(identityRaw));
  const parameters = mapping(
      array(main.rules)
        .map(mapping)
        .find((rule) => rule.type === "required_status_checks")!.parameters,
    ),
    checks = array(parameters.required_status_checks).map(mapping);
  const has = (context: string) => checks.some((check) => check.context === context);
  const previous = has(PREDECESSOR_CONTEXT),
    evidence = has(EVIDENCE_CONTEXT),
    next = has(SOURCE_CONTEXT);
  if (phase === "add") {
    assert.ok(previous && evidence && !next);
    checks.push({ context: SOURCE_CONTEXT, integration_id: 15368 });
  } else if (phase === "restore") {
    assert.ok(next && !previous);
    checks.push({ context: PREDECESSOR_CONTEXT, integration_id: 15368 });
    if (!evidence) {
      checks.push({ context: EVIDENCE_CONTEXT, integration_id: 15368 });
    }
  } else {
    assert.ok(previous && evidence && next, "Both retained owners must remain before retirement");
  }
  parameters.required_status_checks = checks.filter((check) =>
    phase === "bridge"
      ? ![PREDECESSOR_CONTEXT, EVIDENCE_CONTEXT].includes(String(check.context))
      : phase === "retire"
        ? check.context !== PREDECESSOR_CONTEXT
        : phase === "remove"
          ? check.context !== SOURCE_CONTEXT
          : true,
  );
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
  assert.equal(locks.length, 1, "Exactly one dedicated immutable V15 lock is required");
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
export function requireInstallationBinding(
  binding: InstallationBinding | null = INSTALLATION_BINDING,
): InstallationBinding {
  assert.ok(
    binding !== null,
    "No actual reviewed installer is bound; source publication is forbidden",
  );
  positive(binding.pullRequest);
  positive(binding.pullId);
  gitSHA(binding.baseSHA);
  gitSHA(binding.firstCommitSHA);
  gitSHA(binding.retainedCallerCommitSHA);
  gitSHA(binding.retainedCallerSourceSHA);
  assert.notEqual(binding.baseSHA, binding.firstCommitSHA);
  assert.ok(/^fix\/runtime-admission-owner-main-v15-[a-z0-9-]+$/u.test(binding.headRef));
  assert.deepEqual(
    sorted(binding.changes.map((change) => change.path)),
    sorted(FIXED_INSTALLER_PATHS),
    "Only the exact reviewed installer surfaces are permitted",
  );
  for (const change of binding.changes) {
    gitSHA(change.after.blob);
    positive(change.after.size);
    const added = [
      ADR_PATH,
      EVIDENCE_PATH,
      "scripts/fixtures/docs-b304-policy-transition/orch-skipped-provider-20261201.json.gz",
    ].includes(change.path);
    if (added) {
      assert.equal(change.before, null);
    } else {
      assert.ok(change.before !== null);
      gitSHA(change.before.blob);
      positive(change.before.size);
      assert.notEqual(change.before.blob, change.after.blob);
    }
  }
  return binding;
}
export function callerWorkflowBytes(sourceSHA: string, canary = false): Buffer {
  const permissions = {
    actions: "read",
    contents: "read",
    "pull-requests": "read",
    statuses: "write",
  };
  const value = {
    name: canary
      ? "Runtime and Admission Source Canary V15"
      : "Trusted Runtime and Admission Source Successor V15",
    on: canary
      ? { push: { branches: CANARY_REFS.map((ref) => ref.slice("refs/heads/".length)) } }
      : { pull_request_target: { types: ["opened", "synchronize", "reopened", "edited"] } },
    permissions,
    jobs: {
      source: { uses: `${REPOSITORY}/${SOURCE_WORKFLOW}@${gitSHA(sourceSHA)}`, permissions },
    },
  };
  return Buffer.from(JSON.stringify(value, null, 2) + "\n");
}
export function assertCallerWorkflow(bytes: Buffer, sourceSHA: string, canary = false): void {
  assert.ok(
    bytes.equals(callerWorkflowBytes(sourceSHA, canary)),
    "Caller must be the exact inputless source-generated image",
  );
}
export interface InstallationSnapshot {
  readonly pull: unknown;
  readonly repository: unknown;
  readonly defaultBranch: unknown;
  readonly base: CompleteTree;
  readonly head: CompleteTree;
  readonly files: readonly unknown[];
  readonly callerBytes: Buffer;
}
const sameEntry = (left: unknown, right: unknown): boolean => {
  if (left === undefined || right === undefined) {
    return left === right;
  }
  return ["path", "mode", "type", "sha"].every((key) => mapping(left)[key] === mapping(right)[key]);
};
/** The retained immutable installer may advance only its canonical caller pin. */
export function assertInstallerCommitChain(
  commits: readonly unknown[],
  baseSHA: string,
  headSHA: string,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): void {
  const binding = requireInstallationBinding(input);
  assert.equal(commits.length, 3);
  assert.equal(baseSHA, binding.baseSHA);
  assert.equal(mapping(commits[0]).sha, binding.firstCommitSHA);
  assert.equal(mapping(commits[1]).sha, binding.retainedCallerCommitSHA);
  let parent = baseSHA;
  for (const value of commits) {
    const commit = mapping(value),
      parents = array(commit.parents).map(mapping);
    assert.equal(parents.length, 1);
    assert.equal(parents[0]!.sha, parent);
    parent = gitSHA(commit.sha);
  }
  assert.equal(parent, headSHA);
}

export function assertCallerRepair(
  retainedTree: CompleteTree,
  head: CompleteTree,
  retainedBytes: Buffer,
  sourceSHA: string,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): void {
  const binding = requireInstallationBinding(input);
  assert.equal(retainedTree.revision, binding.retainedCallerCommitSHA);
  assertCallerWorkflow(retainedBytes, binding.retainedCallerSourceSHA);
  assert.equal(retainedTree.entries.get(CALLER_WORKFLOW)?.sha, blobSHA(retainedBytes));
  assert.equal(head.entries.get(CALLER_WORKFLOW)?.sha, blobSHA(callerWorkflowBytes(sourceSHA)));
  for (const path of new Set([...retainedTree.entries.keys(), ...head.entries.keys()])) {
    const before = retainedTree.entries.get(path),
      after = head.entries.get(path);
    if (before?.type === "tree" || after?.type === "tree") {
      assert.equal(before?.type, after?.type, "Caller repair replaces a directory");
    } else if (path !== CALLER_WORKFLOW) {
      assert.ok(sameEntry(before, after), `Caller repair changes another leaf: ${path}`);
    }
  }
}
/** Exact reviewed fixed blobs plus a canonical caller generated from actual source S. */
export function assertInstaller(
  snapshot: InstallationSnapshot,
  sourceSHA: string,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): string {
  const binding = requireInstallationBinding(input),
    pull = mapping(snapshot.pull),
    baseRef = mapping(pull.base),
    headRef = mapping(pull.head);
  targetPullSnapshot(pull, false);
  const actor = mapping(pull.user);
  assert.ok(actor.type === "User" && actor.login === "777genius" && actor.id === 13103045);
  assert.equal(pull.draft, false);
  assert.equal(pull.number, binding.pullRequest);
  assert.equal(pull.id, binding.pullId);
  assert.equal(headRef.ref, binding.headRef);
  assert.equal(pull.commits, 3);
  assert.equal(pull.changed_files, INSTALLER_PATHS.length);
  assert.equal(baseRef.sha, binding.baseSHA);
  const repository = mapping(snapshot.repository),
    branch = mapping(snapshot.defaultBranch);
  assert.ok(
    repository.id === REPOSITORY_ID &&
      repository.full_name === REPOSITORY &&
      repository.default_branch === "main" &&
      repository.fork === false &&
      repository.archived === false &&
      repository.disabled === false,
  );
  assert.ok(
    branch.name === "main" &&
      branch.protected === true &&
      mapping(branch.commit).sha === baseRef.sha,
    "Installer must use current protected main",
  );
  assert.equal(snapshot.base.revision, baseRef.sha);
  assert.equal(snapshot.head.revision, headRef.sha);
  assertCallerWorkflow(snapshot.callerBytes, sourceSHA);
  assert.equal(snapshot.files.length, INSTALLER_PATHS.length);
  const files = snapshot.files.map(mapping);
  assert.deepEqual(sorted(files.map((file) => String(file.filename))), sorted(INSTALLER_PATHS));
  const changed: string[] = [];
  for (const path of new Set([...snapshot.base.entries.keys(), ...snapshot.head.entries.keys()])) {
    const before = snapshot.base.entries.get(path),
      after = snapshot.head.entries.get(path);
    assert.ok(
      !before || !after || (before.type === "tree") === (after.type === "tree"),
      "Installer replaces a directory",
    );
    if (before?.type !== "tree" && after?.type !== "tree" && !sameEntry(before, after)) {
      changed.push(path);
    }
  }
  assert.deepEqual(
    sorted(changed),
    sorted(INSTALLER_PATHS),
    "Installer has an undeclared Git leaf",
  );
  const images = [
    ...binding.changes,
    {
      path: CALLER_WORKFLOW,
      before: null,
      after: { blob: blobSHA(snapshot.callerBytes), size: snapshot.callerBytes.length },
    },
  ];
  for (const image of images) {
    const file = files.find((value) => value.filename === image.path)!,
      before = snapshot.base.entries.get(image.path),
      after = snapshot.head.entries.get(image.path);
    if (image.before === null) {
      assert.equal(before, undefined);
    } else {
      assert.ok(
        before?.type === "blob" &&
          before.mode === "100644" &&
          before.sha === image.before.blob &&
          before.size === image.before.size,
        `Installer preimage drift: ${image.path}`,
      );
    }
    assert.ok(
      after?.type === "blob" &&
        after.mode === "100644" &&
        after.sha === image.after.blob &&
        after.size === image.after.size,
      `Installer image drift: ${image.path}`,
    );
    assert.ok(
      file.status === (image.before === null ? "added" : "modified") &&
        file.previous_filename === undefined &&
        file.sha === image.after.blob,
      `Installer API census drift: ${image.path}`,
    );
  }
  return gitSHA(headRef.sha);
}
/** Keep frozen V4 ordinary semantics; pass exactly the original actual evidence. */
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
      `Ordinary PR changes V15 authority: ${path}`,
    );
  }
  return checkFrozenV4(raw, baseManifest, baseLock, sourceSHA);
}
