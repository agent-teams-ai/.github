import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  parseCompleteTree,
  targetPullSnapshot,
  type CompleteTree,
  type ProtectionVisibility,
} from "./runtime-admission-source-successor-v4.ts";
import {
  assertSourceLock as assertFrozenV19Lock,
  checkOrdinarySource as checkFrozenV19,
  assertPreservedSourceInputs as assertFrozenV19Inputs,
  assertPreservedV15Protection,
  assertPreservedV18Protection,
  mapping,
  array,
  gitSHA,
  positive,
  blobSHA,
} from "./runtime-admission-source-successor-v19.ts";
export { assertPreservedV15Protection, assertPreservedV18Protection };
import {
  assertBootstrapConfiguration,
  assertBootstrapEnvironment,
  assertLocalSource,
  BOOTSTRAP_INPUTS,
  PREVIOUS_SOURCE_SHA,
  TARGET as PREVIOUS_TARGET,
} from "./runtime-admission-source-successor-v14.ts";
import {
  INSTALLATION_BINDING,
  type InstallationBinding,
} from "./runtime-admission-source-successor-v20-target.ts";

export const REPOSITORY = "agent-teams-ai/.github";
export const REPOSITORY_ID = 1316243981;
export const SOURCE_REF = "refs/heads/governance/runtime-admission-source-successor-v20";
export const SOURCE_WORKFLOW = ".github/workflows/runtime-admission-source-successor-v20.yml";
export const SOURCE_CONTEXT = "runtime-admission-source-successor-v20";
export const PREDECESSOR_CONTEXT = "runtime-admission-source-successor-v19";
export const EVIDENCE_CONTEXT = "trusted-admission-evidence";
export const CALLER_WORKFLOW =
  ".github/workflows/runtime-admission-source-successor-v20-caller.yml";
export const ADR_PATH = "docs/decisions/runtime-admission-source-successor-v20.md";
export const EVIDENCE_PATH =
  "governance/evidence/docs-source-successor/runtime-admission-source-successor-v20-installation.md";
export const INSTALL_PATHS: readonly string[] = Object.freeze([
  CALLER_WORKFLOW,
  ADR_PATH,
  EVIDENCE_PATH,
]);
export const MECHANISM_PATHS: readonly string[] = Object.freeze([
  ".github/workflows/docs-admission-evidence.yml",
  "docs/development/docs-b304-policy-transition-wip.md",
  "docs/engineering-quality.md",
  "governance/docs-b304-policy-transition.json",
  "scripts/docs-admission-workflow.test.mjs",
  "scripts/docs-b304-policy-fixtures.ts",
  "scripts/docs-b304-policy-transition.test.ts",
  "scripts/docs-b304-policy-transition.ts",
  "scripts/docs-b304-policy-types.ts",
]);
// Main retains its source census; preparation additionally covers retained owners and V20.
export const SOURCE_COVERAGE_PATHS: readonly string[] = Object.freeze([
  "docs/engineering-quality-profile.json",
  "scripts/check-quality-scope.mjs",
  "scripts/check-quality-scope.test.mjs",
  "tsconfig.tooling.json",
  "toolchain.config.json",
]);
export const FIXED_INSTALLER_PATHS: readonly string[] = Object.freeze([
  ADR_PATH,
  EVIDENCE_PATH,
  ...MECHANISM_PATHS,
]);
export const INSTALLER_PATHS: readonly string[] = Object.freeze([
  CALLER_WORKFLOW,
  ...FIXED_INSTALLER_PATHS,
]);
export const SOURCE_INPUTS: readonly string[] = Object.freeze([
  "scripts/runtime-admission-source-successor-v20.ts",
  "scripts/runtime-admission-source-successor-v20-target.ts",
  "scripts/runtime-admission-source-successor-v20-provider.ts",
  "scripts/runtime-admission-source-successor-v20.test.ts",
  "scripts/runtime-admission-source-successor-v20-tests.ts",
  "tsconfig.runtime-admission-source-successor-v20.json",
  SOURCE_WORKFLOW,
  ".github/workflows/runtime-admission-source-successor-v20-full-preparation.yml",
]);
export const PACKAGE_MANAGER_VERSION = "11.28.10";
export const PREPARATION_PREDECESSOR_SHA = "7a9a6797f9dbb33a313e4e6b9d4558bf376655b3";
export const FROZEN_V18_SHA = "b572feadb29049e9619d5b83eed30254913da619";
export const FROZEN_V19_SHA = "080fe03af815c387052ae30e8506211966e7f3c3";
export const FROZEN_PREDECESSOR_IMAGES: readonly (readonly [string, string])[] = Object.freeze([
  ["scripts/runtime-admission-source-successor-v19.ts", "83f65d40ff64b3c407a5a62c53607525781d2138"],
  [
    "scripts/runtime-admission-source-successor-v19-target.ts",
    "4e0a68ab7dc4c619bba7d497c9a448888b5f81df",
  ],
  [
    "scripts/runtime-admission-source-successor-v19-provider.ts",
    "e871a76db89c34403d529cb3a1f89de5fc3e3338",
  ],
  [
    "scripts/runtime-admission-source-successor-v19.test.ts",
    "0c6414b38b3ea0187daf3e518d843d0d879d15ad",
  ],
  [
    "tsconfig.runtime-admission-source-successor-v19.json",
    "177421365ef0651d5ffd1a8383777527e548cd9c",
  ],
  [
    ".github/workflows/runtime-admission-source-successor-v19.yml",
    "b233ca237d7e131a38b6652242563360c217191b",
  ],
  [
    ".github/workflows/runtime-admission-source-successor-v19-full-preparation.yml",
    "553ca84fdf8352fa96d92c9c50d08c0f435cee85",
  ],
  [
    ".github/workflows/runtime-admission-source-successor-v19-caller.yml",
    "49064da8eb378b3f2c4b72a53f75e94893e4e6a5",
  ],
  [
    "docs/decisions/runtime-admission-source-successor-v19.md",
    "556815e552fb2fd4feee6b3f2ee9575e7cc6334f",
  ],
  [
    "governance/evidence/docs-source-successor/runtime-admission-source-successor-v19-installation.md",
    "3dbbf46bb6e7040e09f2282f91769872cf662191",
  ],
]);
export const CANARY_WORKFLOW = ".github/workflows/runtime-admission-source-v20-canary.yml";
export const CANARY_REFS = Object.freeze([
  "refs/heads/qualification/runtime-admission-positive-v20",
  "refs/heads/qualification/runtime-admission-runtime-negative-v20",
  "refs/heads/qualification/runtime-admission-admission-negative-v20",
]);
export const OWNER = Object.freeze({
  actor_id: 13103045,
  actor_type: "User",
  bypass_mode: "always",
});
const retained = ["check", "trusted-validation", "trusted-admission-authority-evolution-v1"];
export {
  mapping,
  array,
  gitSHA,
  positive,
  blobSHA,
  authorizingPullSnapshot,
} from "./runtime-admission-source-successor-v18.ts";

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
      [...retained, SOURCE_CONTEXT],
      [...retained, EVIDENCE_CONTEXT, SOURCE_CONTEXT],
    ];
  assert.ok(
    allowed.some((value) => JSON.stringify(sorted(value)) === JSON.stringify(actual)),
    "Only initial V19/native5, joint6, proven S20 bridge4 or final S20/native5 are admitted",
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

/** Proposal only: joint6 -> proven equivalent-owner bridge4 -> atomic native/S20 final5. */
export function planProtectionTransition(
  mainRaw: unknown,
  identityRaw: unknown,
  phase: "add" | "bridge" | "finalize",
) {
  assertMainProtection(mainRaw, identityRaw);
  assert.ok(["add", "bridge", "finalize"].includes(phase));
  const main = structuredClone(mapping(mainRaw)),
    identity = structuredClone(mapping(identityRaw));
  const parameters = mapping(
    array(main.rules)
      .map(mapping)
      .find((rule) => rule.type === "required_status_checks")!.parameters,
  );
  const checks = array(parameters.required_status_checks).map(mapping);
  const has = (context: string) => checks.some((check) => check.context === context);
  if (phase === "add") {
    assert.ok(has(PREDECESSOR_CONTEXT) && has(EVIDENCE_CONTEXT) && !has(SOURCE_CONTEXT));
    checks.push({ context: SOURCE_CONTEXT, integration_id: 15368 });
  } else if (phase === "bridge") {
    assert.ok(has(PREDECESSOR_CONTEXT) && has(EVIDENCE_CONTEXT) && has(SOURCE_CONTEXT));
  } else {
    assert.ok(has(SOURCE_CONTEXT) && !has(PREDECESSOR_CONTEXT) && !has(EVIDENCE_CONTEXT));
    checks.push({ context: EVIDENCE_CONTEXT, integration_id: 15368 });
  }
  parameters.required_status_checks =
    phase === "bridge"
      ? checks.filter(
          (check) => ![PREDECESSOR_CONTEXT, EVIDENCE_CONTEXT].includes(String(check.context)),
        )
      : checks;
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
  assert.equal(locks.length, 1, "Exactly one dedicated immutable V20 lock is required");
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
  assert.ok(binding !== null, "Actual reviewed PR498 prefix required");
  assert.deepEqual(
    binding,
    INSTALLATION_BINDING,
    "Only the exact actual H/I/D/P/R and fixed image binding is admitted",
  );
  assert.deepEqual(
    sorted(binding.changes.map((change) => change.path)),
    sorted(FIXED_INSTALLER_PATHS),
  );
  assert.equal(new Set(binding.changes.map((change) => change.path)).size, 11);
  for (const change of binding.changes) {
    gitSHA(change.after.blob);
    positive(change.after.size);
    if ([ADR_PATH, EVIDENCE_PATH].includes(change.path)) {
      assert.equal(change.before, null);
    } else {
      assert.ok(change.before);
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
      ? "Runtime and Admission Source Canary V20"
      : "Trusted Runtime and Admission Source Successor V20",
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
/** Complete H/I/D/P/R/F history: H keeps its real parent; I has ordered [H,M] parents. */
export function assertInstallerCommitChain(
  commits: readonly unknown[],
  baseSHA: string,
  headSHA: string,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): void {
  const b = requireInstallationBinding(input);
  assert.equal(baseSHA, b.baseSHA);
  assert.equal(commits.length, 6);
  const expected = [
    b.historicalCommitSHA,
    b.integrationCommitSHA,
    b.productCommitSHA,
    b.proposalCommitSHA,
    b.correctionCommitSHA,
    gitSHA(headSHA),
  ];
  const parents = [
    [b.historicalParentSHA],
    [b.historicalCommitSHA, b.baseSHA],
    [b.integrationCommitSHA],
    [b.productCommitSHA],
    [b.proposalCommitSHA],
    [b.correctionCommitSHA],
  ];
  for (const [index, value] of commits.entries()) {
    const commit = mapping(value);
    assert.equal(commit.sha, expected[index]);
    assert.deepEqual(
      array(commit.parents).map((parent) => mapping(parent).sha),
      parents[index],
    );
    for (const role of ["author", "committer"] as const) {
      const person = mapping(mapping(commit.commit)[role]),
        account = mapping(commit[role]);
      assert.equal(person.name, index === 0 ? "Илия" : "iliya");
      assert.equal(person.email, "iliyazelenkog@gmail.com");
      assert.ok(
        account.type === "User" && account.login === "777genius" && account.id === 13103045,
      );
    }
  }
  assert.equal(new Set(expected).size, 6, "Caller must be a new sole child of R");
}
/** Complete real prefix trees; never flatten the neutral merge or waive a leaf. */
export function assertInstallerPrefix(
  base: CompleteTree,
  integration: CompleteTree,
  product: CompleteTree,
  proposal: CompleteTree,
  correction: CompleteTree,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): void {
  const b = requireInstallationBinding(input);
  assert.equal(base.revision, b.baseSHA);
  assert.equal(integration.revision, b.integrationCommitSHA);
  assert.equal(product.revision, b.productCommitSHA);
  assert.equal(proposal.revision, b.proposalCommitSHA);
  assert.equal(correction.revision, b.correctionCommitSHA);
  assert.equal(base.sha, b.integrationTreeSHA);
  assert.equal(
    integration.sha,
    base.sha,
    "Integration merge must be tree-neutral against actual M",
  );
  assert.equal(product.sha, b.productTreeSHA);
  assert.equal(proposal.sha, b.proposalTreeSHA);
  assert.equal(correction.sha, b.correctionTreeSHA);
  const changed = [...new Set([...product.entries.keys(), ...proposal.entries.keys()])].filter(
    (path) =>
      product.entries.get(path)?.type !== "tree" &&
      proposal.entries.get(path)?.type !== "tree" &&
      !sameEntry(product.entries.get(path), proposal.entries.get(path)),
  );
  assert.deepEqual(
    sorted(changed),
    sorted([ADR_PATH, EVIDENCE_PATH]),
    "P adds only its two proposal documents",
  );
  for (const path of [ADR_PATH, EVIDENCE_PATH]) {
    assert.equal(product.entries.has(path), false);
  }
  const corrected = [...new Set([...proposal.entries.keys(), ...correction.entries.keys()])].filter(
    (path) =>
      proposal.entries.get(path)?.type !== "tree" &&
      correction.entries.get(path)?.type !== "tree" &&
      !sameEntry(proposal.entries.get(path), correction.entries.get(path)),
  );
  assert.deepEqual(
    sorted(corrected),
    sorted([ADR_PATH, EVIDENCE_PATH]),
    "R corrects only the two existing proposal documents",
  );
  for (const path of [ADR_PATH, EVIDENCE_PATH]) {
    assert.equal(proposal.entries.get(path)?.type, "blob");
  }
  assertInstallerSourceImages(correction, b);
}
/** The genuine native witness accepts only the exact authenticated pre/post materializer images. */
export function assertNativeWorkflowImage(
  tree: CompleteTree,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): "before" | "after" {
  const b = requireInstallationBinding(input),
    image = b.changes.find(
      (change) => change.path === ".github/workflows/docs-admission-evidence.yml",
    )!;
  assert.ok(image.before);
  const entry = tree.entries.get(image.path);
  assert.ok(entry?.type === "blob" && entry.mode === "100644");
  assert.equal(image.before.blob, "9568447801918447088f33c85bfe79453e49cc3b");
  assert.equal(image.after.blob, "5cf5fc72b1fd9568bf371215566b4c73f046822d");
  for (const side of ["before", "after"] as const) {
    const expected = image[side]!;
    if (entry.sha === expected.blob && entry.size === expected.size) {
      return side;
    }
  }
  throw new Error("Native workflow is outside the exact before-M/after-D images");
}

export function assertCallerAddition(
  prefix: CompleteTree,
  head: CompleteTree,
  sourceSHA: string,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): void {
  const binding = requireInstallationBinding(input);
  assert.equal(prefix.revision, binding.correctionCommitSHA);
  assert.equal(prefix.entries.has(CALLER_WORKFLOW), false);
  assert.equal(head.entries.get(CALLER_WORKFLOW)?.sha, blobSHA(callerWorkflowBytes(sourceSHA)));
  for (const path of new Set([...prefix.entries.keys(), ...head.entries.keys()])) {
    const before = prefix.entries.get(path),
      after = head.entries.get(path);
    if (before?.type === "tree" || after?.type === "tree") {
      assert.equal(before?.type, after?.type, "Caller addition replaces a directory");
    } else if (path !== CALLER_WORKFLOW) {
      assert.ok(sameEntry(before, after), `Caller addition changes another leaf: ${path}`);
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
  assert.equal(pull.commits, 6);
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
/** Retain V19/V18/V15/V4 ordinary semantics with original evidence unchanged. */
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
      `Ordinary PR changes V20 authority: ${path}`,
    );
  }
  return checkFrozenV19(raw, baseManifest, baseLock, sourceSHA);
}

/** V19 remains a distinct immutable owner, never relabelled as V20. */
export function assertPreservedV19Protection(
  rulesets: readonly unknown[],
  visibility: ProtectionVisibility = "owner_full",
): number {
  const id = assertFrozenV19Lock(rulesets, visibility);
  assert.equal(id, 28647908, "Frozen V19 source lock identity drift");
  return id;
}

export function assertPreservedSourceInputs(tree: CompleteTree): void {
  assertFrozenV19Inputs(tree);
  for (const [path, blob] of FROZEN_PREDECESSOR_IMAGES) {
    const entry = tree.entries.get(path);
    assert.ok(
      entry?.type === "blob" && entry.mode === "100644" && entry.sha === blob,
      "Preserved source owner input changed or missing: " + path,
    );
  }
}

export function assertPackageManagerVersion(version: string): void {
  assert.equal(version, PACKAGE_MANAGER_VERSION, "Bootstrap requires exact patched pnpm11.28.10");
}

/** Complete base images and only the two reviewed manager manifests may differ. */
export function assertBootstrapInputs(
  tree: CompleteTree,
  baseInputs: ReadonlyMap<string, Buffer>,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): void {
  const binding = requireInstallationBinding(input);
  assert.deepEqual([...baseInputs.keys()].toSorted(), [...BOOTSTRAP_INPUTS].toSorted());
  for (const path of BOOTSTRAP_INPUTS) {
    const before = baseInputs.get(path)!;
    const change = binding.changes.find((image) => image.path === path);
    const entry = tree.entries.get(path);
    assert.ok(
      entry?.mode === "100644" && entry.type === "blob",
      "Bootstrap input must be a regular blob: " + path,
    );
    const expected =
      change === undefined ? { blob: blobSHA(before), size: before.length } : change.after;
    if (change !== undefined) {
      assert.ok(
        path === "package.json" || path === "tools/renovate-validation/package.json",
        "Only the reviewed manager manifests change bootstrap inputs",
      );
      assert.deepEqual(
        change.before,
        { blob: blobSHA(before), size: before.length },
        "Bootstrap preimage differs from current installer base: " + path,
      );
    }
    assert.equal(entry.sha, expected.blob, "Bootstrap image differs from reviewed source: " + path);
    assert.equal(entry.size, expected.size, "Bootstrap image size changed: " + path);
  }
  assert.ok(
    [...tree.entries.keys()].every(
      (path) => ![".pnpmfile.cjs", ".pnpmfile.mjs"].includes(basename(path)),
    ),
    "Tracked pnpm hook files are forbidden before bootstrap",
  );
}

/** Builtin-only exact source, ancestry, ambient-hook and installer-input proof. */
export async function preflightBootstrap(
  sourceSHA: string,
  root = new URL("../", import.meta.url),
  environment: NodeJS.ProcessEnv = process.env,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): Promise<CompleteTree> {
  const binding = requireInstallationBinding(input);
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
    gitSHA(sourceSHA),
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
  const treeSHA = git("rev-parse", sourceSHA + "^{tree}")
    .toString()
    .trim();
  const tree = {
    ...parseCompleteTree({ sha: treeSHA, truncated: false, tree: rawEntries }, treeSHA),
    revision: sourceSHA,
  };
  assertPreservedSourceInputs(tree);
  for (const ancestor of [
    PREVIOUS_SOURCE_SHA,
    PREVIOUS_TARGET.headSHA,
    PREPARATION_PREDECESSOR_SHA,
    FROZEN_V18_SHA,
    FROZEN_V19_SHA,
    binding.baseSHA,
  ]) {
    git("merge-base", "--is-ancestor", ancestor, sourceSHA);
  }
  await assertLocalSource(tree, root);
  assertBootstrapInputs(
    tree,
    new Map(BOOTSTRAP_INPUTS.map((path) => [path, git("show", binding.baseSHA + ":" + path)])),
    binding,
  );
  return tree;
}

/** Real patched metadata reads only, after unchanged ambient and physical guards. */
export async function qualifyBootstrap(
  sourceSHA: string,
  root = new URL("../", import.meta.url),
  environment: NodeJS.ProcessEnv = process.env,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): Promise<void> {
  const tree = await preflightBootstrap(sourceSHA, root, environment, input);
  const directory = fileURLToPath(root);
  const read = (args: string[], cwd: string): string =>
    execFileSync("pnpm", args, {
      cwd,
      env: environment,
      encoding: "utf8",
      timeout: 20_000,
      maxBuffer: 64 * 1024,
    }).trim();
  assertPackageManagerVersion(read(["--version"], directory));
  for (const child of [".", "tools/renovate-validation"]) {
    const settings: Record<string, unknown> = {};
    for (const key of [
      "pnpmfile",
      "global-pnpmfile",
      "configDependencies",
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

/** All eleven fixed installer images are exact; coverage metadata is source-only, never an exemption. */
export function assertInstallerSourceImages(
  tree: CompleteTree,
  input: InstallationBinding | null = INSTALLATION_BINDING,
): void {
  const binding = requireInstallationBinding(input);
  for (const image of binding.changes) {
    const entry = tree.entries.get(image.path);
    assert.ok(
      entry?.mode === "100644" &&
        entry.type === "blob" &&
        entry.sha === image.after.blob &&
        entry.size === image.after.size,
      `Installer image differs from qualified source: ${image.path}`,
    );
  }
}
