import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import {
  LEGACY_INPUTS,
  parseCompleteTree,
  type GitEntry,
  type GitHubReadApi,
  type GitHubStatusApi,
} from "./runtime-admission-source-successor-v4.ts";
import {
  ADR_PATH,
  EVIDENCE_PATH,
  array,
  mapping,
  assertMainProtection,
  assertCallerRepair,
  assertInstallerCommitChain,
  assertSourceLock,
  planProtectionTransition,
  OWNER,
  PREDECESSOR_CONTEXT,
  EVIDENCE_CONTEXT,
  SOURCE_CONTEXT,
  SOURCE_INPUTS,
  SOURCE_REF,
  SOURCE_WORKFLOW,
  REPOSITORY,
  REPOSITORY_ID,
  requireInstallationBinding,
  FIXED_INSTALLER_PATHS,
  INSTALLER_PATHS,
  CALLER_WORKFLOW,
  CANARY_WORKFLOW,
  CANARY_REFS,
  callerWorkflowBytes,
  assertCallerWorkflow,
  assertInstaller,
  blobSHA,
  checkOrdinarySource,
  type InstallationSnapshot,
} from "./runtime-admission-source-successor-v15.ts";
import {
  executionFromEnvironment,
  createProvider,
  collectSource,
  publishSource,
  verifySourceDecision,
  type CollectedSource,
  type Execution,
} from "./runtime-admission-source-successor-v15-provider.ts";
import {
  verifyNativeEvidence,
  NativeEvidenceRefused,
  EVIDENCE_WORKFLOW,
  EVIDENCE_WORKFLOW_BLOB,
  type EvidenceTarget,
  type EvidenceWait,
} from "./runtime-admission-source-successor-v15-evidence.ts";
import type { InstallationBinding } from "./runtime-admission-source-successor-v15-target.ts";
// Isolated fixtures; never hosted qualification, real provider records or status evidence.
const sourceSHA = "a".repeat(40),
  baseSHA = "b".repeat(40),
  headSHA = "c".repeat(40);
const actor = { id: 13103045, login: "777genius", type: "User" };
const repository = {
  id: REPOSITORY_ID,
  full_name: REPOSITORY,
  default_branch: "main",
  fork: false,
  archived: false,
  disabled: false,
};
const fixed = FIXED_INSTALLER_PATHS.map((path) => ({
  path,
  before: [
    ADR_PATH,
    EVIDENCE_PATH,
    "scripts/fixtures/docs-b304-policy-transition/orch-skipped-provider-20261201.json.gz",
  ].includes(path)
    ? null
    : Buffer.from(`Reviewed before ${path}`),
  after: Buffer.from(`Reviewed after ${path}`),
}));
const binding: InstallationBinding = {
  pullRequest: 999,
  pullId: 123456789,
  headRef: "fix/runtime-admission-owner-main-v15-test",
  baseSHA,
  firstCommitSHA: "d".repeat(40),
  retainedCallerCommitSHA: "e".repeat(40),
  retainedCallerSourceSHA: "f".repeat(40),
  changes: fixed.map((image) => ({
    path: image.path,
    before:
      image.before === null ? null : { blob: blobSHA(image.before), size: image.before.length },
    after: { blob: blobSHA(image.after), size: image.after.length },
  })),
};
const statusRule = (contexts: string[]) => ({
  type: "required_status_checks",
  parameters: {
    required_status_checks: contexts.map((context) => ({ context, integration_id: 15368 })),
    strict_required_status_checks_policy: true,
    do_not_enforce_on_create: false,
  },
});
function protections() {
  const shared = {
    source: REPOSITORY,
    source_type: "Repository",
    target: "branch",
    enforcement: "active",
    bypass_actors: [OWNER],
    current_user_can_bypass: "always",
  };
  return {
    main: {
      ...structuredClone(shared),
      id: 19979783,
      conditions: { ref_name: { include: ["~DEFAULT_BRANCH", "refs/heads/main"], exclude: [] } },
      rules: [
        { type: "deletion" },
        { type: "non_fast_forward" },
        { type: "required_linear_history" },
        statusRule([
          "check",
          "trusted-validation",
          PREDECESSOR_CONTEXT,
          "trusted-admission-authority-evolution-v1",
          EVIDENCE_CONTEXT,
        ]),
        {
          type: "pull_request",
          parameters: {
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
        },
      ],
    },
    identity: {
      ...structuredClone(shared),
      id: 24363205,
      conditions: { ref_name: { include: ["~DEFAULT_BRANCH"], exclude: [] } },
      rules: [statusRule(["commit-author-identity"])],
    },
  };
}
const statusParameters = (raw: unknown) =>
  mapping(
    array(mapping(raw).rules)
      .map(mapping)
      .find((rule) => rule.type === "required_status_checks")!.parameters,
  );
const contexts = (raw: unknown) =>
  array(statusParameters(raw).required_status_checks)
    .map(mapping)
    .map((check) => String(check.context));
await test("exact owner-main policy distinguishes hosted observation from owner power", () => {
  const { main, identity } = protections();
  assertMainProtection(main, identity);
  assertMainProtection(
    { ...main, current_user_can_bypass: "never" },
    { ...identity, current_user_can_bypass: "never" },
    "public_read",
  );
  assert.throws(() => assertMainProtection(main, identity, "public_read"));
  const a = mapping(structuredClone(main)),
    b = mapping(structuredClone(identity));
  for (const value of [a, b]) {
    delete value.bypass_actors;
    delete value.current_user_can_bypass;
  }
  assertMainProtection(a, b, "public_read");
  assert.throws(() => assertMainProtection(a, b));
});
await test("old scope, foreign bypass, superseded update and weakened required controls are refused", () => {
  const cases: ((main: Record<string, unknown>, identity: Record<string, unknown>) => void)[] = [
    (main) => {
      array(main.rules).push({ type: "update" });
    },
    (main) => {
      mapping(mapping(main.conditions).ref_name).include = ["~DEFAULT_BRANCH"];
    },
    (_, identity) => {
      mapping(mapping(identity.conditions).ref_name).include = [
        "~DEFAULT_BRANCH",
        "refs/heads/main",
      ];
    },
    (main) => {
      main.bypass_actors = [{ ...OWNER, bypass_mode: "pull_request" }];
    },
    (main) => {
      main.bypass_actors = [];
    },
    (main) => {
      main.bypass_actors = [OWNER, { ...OWNER, actor_id: 5 }];
    },
    (main) => {
      statusParameters(main).strict_required_status_checks_policy = false;
    },
    (main) => {
      statusParameters(main).do_not_enforce_on_create = true;
    },
    (main) => {
      mapping(array(statusParameters(main).required_status_checks)[0]).integration_id = 2;
    },
    (main) => {
      array(statusParameters(main).required_status_checks).pop();
    },
    (main) => {
      mapping(
        array(main.rules)
          .map(mapping)
          .find((rule) => rule.type === "pull_request")!.parameters,
      ).required_review_thread_resolution = false;
    },
  ];
  for (const mutate of cases) {
    const { main, identity } = protections();
    mutate(main, identity);
    assert.throws(() => assertMainProtection(main, identity));
  }
});
await test("real team approval and owner-restricted review dismissal cannot be weakened or replaced", () => {
  const cases: [string, (parameters: Record<string, unknown>) => void][] = [
    ["zero required approvals", (parameters) => (parameters.required_approving_review_count = 0)],
    ["missing required team", (parameters) => (parameters.required_reviewers = [])],
    [
      "wrong reviewer team",
      (parameters) => {
        mapping(mapping(array(parameters.required_reviewers)[0]).reviewer).id = 20957628;
      },
    ],
    [
      "reviewer is not a team",
      (parameters) => {
        mapping(mapping(array(parameters.required_reviewers)[0]).reviewer).type = "User";
      },
    ],
    [
      "team approval waived",
      (parameters) => {
        mapping(array(parameters.required_reviewers)[0]).minimum_approvals = 0;
      },
    ],
    [
      "team coverage narrowed",
      (parameters) => {
        mapping(array(parameters.required_reviewers)[0]).file_patterns = ["*"];
      },
    ],
    [
      "dismissal restriction disabled",
      (parameters) => {
        mapping(parameters.dismissal_restriction).enabled = false;
      },
    ],
    [
      "foreign dismissal actor",
      (parameters) => {
        mapping(parameters.dismissal_restriction).allowed_actors = [{ id: 5, type: "User" }];
      },
    ],
    [
      "additional dismissal actor",
      (parameters) => {
        array(mapping(parameters.dismissal_restriction).allowed_actors).push({
          id: 5,
          type: "User",
        });
      },
    ],
  ];
  for (const [name, mutate] of cases) {
    const { main, identity } = protections();
    const parameters = mapping(
      array(main.rules)
        .map(mapping)
        .find((rule) => rule.type === "pull_request")!.parameters,
    );
    mutate(parameters);
    assert.throws(() => assertMainProtection(main, identity), name);
  }
  const { main, identity } = protections();
  array(main.rules).push({ type: "update" });
  const previous = mapping(
    array(main.rules)
      .map(mapping)
      .find((rule) => rule.type === "pull_request")!.parameters,
  );
  previous.required_approving_review_count = 0;
  previous.required_reviewers = [];
  previous.dismissal_restriction = { enabled: false, allowed_actors: [] };
  assert.throws(() => assertMainProtection(main, identity), "superseded owner-main profile");
});
await test("add-before-retire preserves authority and identity through finite bridge and restoration", () => {
  const { main, identity } = protections();
  assert.throws(() => planProtectionTransition(main, identity, "bridge"));
  const add = planProtectionTransition(main, identity, "add"),
    bridge = planProtectionTransition(add.main, add.identity, "bridge");
  assert.equal(contexts(add.main).length, 6);
  assert.equal(contexts(bridge.main).length, 4);
  assert.ok(contexts(bridge.main).includes("trusted-admission-authority-evolution-v1"));
  assert.ok(!contexts(bridge.main).includes(EVIDENCE_CONTEXT));
  assert.throws(() => planProtectionTransition(bridge.main, bridge.identity, "retire"));
  const restored = planProtectionTransition(bridge.main, bridge.identity, "restore"),
    retired = planProtectionTransition(restored.main, restored.identity, "retire");
  assert.equal(contexts(restored.main).length, 6);
  assert.equal(contexts(retired.main).length, 5);
  assert.ok(contexts(retired.main).includes(EVIDENCE_CONTEXT));
  const both = planProtectionTransition(retired.main, retired.identity, "restore"),
    removed = planProtectionTransition(both.main, both.identity, "remove");
  assert.deepEqual(new Set(contexts(removed.main)), new Set(contexts(main)));
  assert.deepEqual(removed.identity, identity);
  const omit = (value: unknown) => {
    const copy = structuredClone(mapping(value));
    statusParameters(copy).required_status_checks = [];
    return copy;
  };
  for (const value of [add.main, bridge.main, restored.main, retired.main, removed.main]) {
    assert.deepEqual(omit(value), omit(main));
  }
  assert.equal(contexts(main).length, 5);
});
await test("immutable source lock never inherits owner bypass", () => {
  const lock = {
    id: 123,
    source: REPOSITORY,
    source_type: "Repository",
    target: "branch",
    enforcement: "active",
    conditions: { ref_name: { include: [SOURCE_REF], exclude: [] } },
    bypass_actors: [],
    current_user_can_bypass: "never",
    rules: [
      { type: "update", parameters: { update_allows_fetch_and_merge: false } },
      { type: "deletion" },
      { type: "non_fast_forward" },
    ],
  };
  assert.equal(assertSourceLock([lock]), 123);
  assert.throws(() => assertSourceLock([{ ...lock, bypass_actors: [OWNER] }]));
  assert.throws(() => assertSourceLock([{ ...lock, current_user_can_bypass: "always" }]));
  assert.throws(() => assertSourceLock([lock, lock]));
  assert.throws(() =>
    assertSourceLock([
      {
        ...lock,
        conditions: { ref_name: { include: [SOURCE_REF, "refs/heads/main"], exclude: [] } },
      },
    ]),
  );
});
interface RawTree {
  sha: string;
  truncated: boolean;
  tree: GitEntry[];
}
const gitHash = (type: string, bytes: Buffer) =>
  createHash("sha1").update(`${type} ${bytes.length}\0`).update(bytes).digest("hex");
const entryName = (entry: GitEntry) => entry.path.split("/").at(-1)!;
/** Test fixture builder; every produced tree is checked by the unchanged production parser. */
function rawTree(leaves: readonly GitEntry[]): RawTree {
  const entries = new Map(
      leaves.filter((entry) => entry.type !== "tree").map((entry) => [entry.path, { ...entry }]),
    ),
    directories = new Set([""]);
  for (const entry of entries.values()) {
    let parent = entry.path;
    while (parent.includes("/")) {
      parent = parent.slice(0, parent.lastIndexOf("/"));
      directories.add(parent);
    }
  }
  let rootSHA = "";
  for (const directory of [...directories].toSorted((left, right) => right.length - left.length)) {
    const direct = [...entries.values()].filter(
      (entry) =>
        (entry.path.includes("/") ? entry.path.slice(0, entry.path.lastIndexOf("/")) : "") ===
        directory,
    );
    direct.sort((left, right) =>
      Buffer.compare(
        Buffer.from(entryName(left) + (left.type === "tree" ? "/" : "")),
        Buffer.from(entryName(right) + (right.type === "tree" ? "/" : "")),
      ),
    );
    const sha = gitHash(
      "tree",
      Buffer.concat(
        direct.flatMap((entry) => [
          Buffer.from(`${entry.mode.replace(/^0/u, "")} ${entryName(entry)}\0`),
          Buffer.from(entry.sha, "hex"),
        ]),
      ),
    );
    if (directory === "") {
      rootSHA = sha;
    } else {
      entries.set(directory, { path: directory, sha, mode: "040000", type: "tree" });
    }
  }
  return { sha: rootSHA, truncated: false, tree: [...entries.values()] };
}
const leaf = (path: string, bytes: Buffer): GitEntry => ({
  path,
  type: "blob",
  mode: "100644",
  sha: blobSHA(bytes),
  size: bytes.length,
});
const verified = (raw: RawTree, revision: string) => ({
  ...parseCompleteTree(raw, raw.sha),
  revision,
});
const pull = () => ({
  id: binding.pullId,
  number: binding.pullRequest,
  state: "open",
  merged: false,
  draft: false,
  changed_files: INSTALLER_PATHS.length,
  commits: 3,
  user: actor,
  base: { ref: "main", sha: baseSHA, repo: repository },
  head: { ref: binding.headRef, sha: headSHA, repo: repository },
});
function installerFixture(): InstallationSnapshot {
  const existing = leaf("README.md", Buffer.from("Existing main\n")),
    caller = callerWorkflowBytes(sourceSHA);
  const before = fixed.flatMap((image) =>
      image.before === null ? [] : [leaf(image.path, image.before)],
    ),
    after = [...fixed.map((image) => leaf(image.path, image.after)), leaf(CALLER_WORKFLOW, caller)];
  return {
    pull: pull(),
    repository,
    defaultBranch: { name: "main", protected: true, commit: { sha: baseSHA } },
    base: verified(rawTree([existing, ...before]), baseSHA),
    head: verified(rawTree([existing, ...after]), headSHA),
    files: after.map((entry) => ({
      filename: entry.path,
      status: before.some((value) => value.path === entry.path) ? "modified" : "added",
      sha: entry.sha,
    })),
    callerBytes: caller,
  };
}
await test("recovery preserves both original commits and repairs only the canonical caller", () => {
  const commits = [
    { sha: binding.firstCommitSHA, parents: [{ sha: baseSHA }] },
    { sha: binding.retainedCallerCommitSHA, parents: [{ sha: binding.firstCommitSHA }] },
    { sha: headSHA, parents: [{ sha: binding.retainedCallerCommitSHA }] },
  ];
  assertInstallerCommitChain(commits, baseSHA, headSHA, binding);
  for (const changed of [
    commits.slice(0, 2),
    [...commits, { sha: sourceSHA, parents: [{ sha: headSHA }] }],
    [commits[0], { ...commits[1], sha: sourceSHA }, commits[2]],
    [commits[0], commits[1], { ...commits[2], parents: [{ sha: baseSHA }] }],
    [commits[0], commits[1], { ...commits[2], parents: [{ sha: baseSHA }, { sha: sourceSHA }] }],
  ]) {
    assert.throws(() => assertInstallerCommitChain(changed, baseSHA, headSHA, binding));
  }
  const head = installerFixture().head;
  const oldCaller = callerWorkflowBytes(binding.retainedCallerSourceSHA);
  const retained = verified(
    rawTree(
      [...head.entries.values()].map((entry) =>
        entry.path === CALLER_WORKFLOW ? leaf(CALLER_WORKFLOW, oldCaller) : entry,
      ),
    ),
    binding.retainedCallerCommitSHA,
  );
  assertCallerRepair(retained, head, oldCaller, sourceSHA, binding);
  assert.throws(() =>
    assertCallerRepair({ ...retained, revision: baseSHA }, head, oldCaller, sourceSHA, binding),
  );
  assert.throws(() =>
    assertCallerRepair(retained, head, Buffer.from("unbound caller"), sourceSHA, binding),
  );
  for (const entry of [
    leaf("README.md", Buffer.from("unrelated change")),
    leaf("scripts/hidden.ts", Buffer.from("extra executable")),
    leaf(CALLER_WORKFLOW, Buffer.from("noncanonical caller")),
  ]) {
    const entries = new Map(head.entries);
    entries.set(entry.path, entry);
    assert.throws(() =>
      assertCallerRepair(retained, { ...head, entries }, oldCaller, sourceSHA, binding),
    );
  }
});
await test("unbound preparation cannot execute; the installer permits only all reviewed images", () => {
  assert.throws(() => requireInstallationBinding(null));
  assert.equal(requireInstallationBinding(binding), binding);
  assert.throws(() =>
    requireInstallationBinding({ ...binding, changes: binding.changes.slice(1) }),
  );
  assert.equal(binding.changes.length, 8);
  assert.throws(() =>
    requireInstallationBinding({
      ...binding,
      changes: binding.changes.filter(
        (image) => image.path !== "scripts/docs-cohort-policy.test.mjs",
      ),
    }),
  );
  const fixture = installerFixture();
  assert.equal(fixture.files.length, 9);
  assert.equal(assertInstaller(fixture, sourceSHA, binding), headSHA);
  for (const field of ["draft", "id", "number", "commits"] as const) {
    const wrong = mapping(structuredClone(pull()));
    wrong[field] = field === "draft" ? true : 1;
    assert.throws(() => assertInstaller({ ...fixture, pull: wrong }, sourceSHA, binding));
  }
  assert.throws(() =>
    assertInstaller(
      { ...fixture, defaultBranch: { name: "main", protected: true, commit: { sha: headSHA } } },
      sourceSHA,
      binding,
    ),
  );
  assert.throws(() =>
    assertInstaller(
      {
        ...fixture,
        files: fixture.files.map((value) => ({ ...mapping(value), previous_filename: "old-name" })),
      },
      sourceSHA,
      binding,
    ),
  );
  for (const path of [
    ADR_PATH,
    "scripts/docs-b304-policy-transition.ts",
    ".github/workflows/docs-admission-evidence.yml",
    "scripts/docs-cohort-policy.test.mjs",
  ]) {
    const next = [...fixture.head.entries.values()].map((entry) =>
      entry.path === path ? leaf(path, Buffer.from("unreviewed")) : entry,
    );
    assert.throws(() =>
      assertInstaller({ ...fixture, head: verified(rawTree(next), headSHA) }, sourceSHA, binding),
    );
  }
  const extra = [
    ...fixture.head.entries.values(),
    leaf("scripts/hidden.ts", Buffer.from("unreviewed")),
  ];
  assert.throws(
    () =>
      assertInstaller({ ...fixture, head: verified(rawTree(extra), headSHA) }, sourceSHA, binding),
    /undeclared Git leaf/u,
  );
  const removed = [...fixture.head.entries.values()].filter((entry) => entry.path !== "README.md");
  assert.throws(() =>
    assertInstaller({ ...fixture, head: verified(rawTree(removed), headSHA) }, sourceSHA, binding),
  );
});
await test("caller is exact, inputless and pinned to the real source SHA", () => {
  assertCallerWorkflow(callerWorkflowBytes(sourceSHA), sourceSHA);
  assertCallerWorkflow(callerWorkflowBytes(sourceSHA, true), sourceSHA, true);
  assert.throws(() => assertCallerWorkflow(callerWorkflowBytes(headSHA), sourceSHA));
  const value = mapping(JSON.parse(callerWorkflowBytes(sourceSHA).toString()) as unknown);
  mapping(mapping(value.jobs).source).with = { target: headSHA };
  assert.throws(() =>
    assertCallerWorkflow(Buffer.from(JSON.stringify(value, null, 2) + "\n"), sourceSHA),
  );
});
const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: new URL("../", import.meta.url), maxBuffer: 16 * 1024 * 1024 });
const legacyInputData = (tree: RawTree) =>
  Object.fromEntries(
    LEGACY_INPUTS.map((path) => [path, tree.tree.find((entry) => entry.path === path) ?? null]),
  );
const encoded = (bytes: Buffer) => ({
  sha: blobSHA(bytes),
  size: bytes.length,
  encoding: "base64",
  content: bytes.toString("base64"),
});
function ordinaryFixture(
  path = "README.md",
  bytes = Buffer.from("Ordinary isolated test change\n"),
  withCanary = false,
) {
  const revision = git("rev-parse", "HEAD").toString().trim();
  const leaves = git("ls-tree", "-r", "-l", "-z", revision)
    .toString()
    .split("\0")
    .filter(Boolean)
    .map((line) => {
      const split = line.indexOf("\t"),
        [mode, type, sha, size] = line.slice(0, split).trim().split(/\s+/u);
      assert.ok(mode && type && sha && size);
      return {
        path: line.slice(split + 1),
        mode,
        type,
        sha,
        ...(size === "-" ? {} : { size: Number(size) }),
      };
    });
  const base = rawTree(leaves),
    before = leaves.find((entry) => entry.path === path),
    changed = leaf(path, bytes),
    canary = callerWorkflowBytes(sourceSHA, true),
    additions = withCanary ? [leaf(CANARY_WORKFLOW, canary)] : [],
    head = rawTree([...leaves.filter((entry) => entry.path !== path), changed, ...additions]);
  const baseManifest = git("show", `${revision}:package.json`),
    baseLock = git("show", `${revision}:pnpm-lock.yaml`);
  const live = {
    state: "open",
    pullRequest: binding.pullRequest,
    repository: REPOSITORY,
    baseSHA: revision,
    headSHA,
    sourceSHA: headSHA,
    baseRef: "main",
    defaultBranch: "main",
    headRepository: REPOSITORY,
    changedFiles: 1 + additions.length,
  };
  return {
    baseManifest,
    baseLock,
    base,
    head,
    evidence: {
      ...live,
      base: "5abed741aff64506d0e9f87f76541a4e93af7e4a",
      reviewTarget: "96cb95a89ca4a133fbb626133eb3ac6289938ff7",
      paginationComplete: true,
      files: [
        { filename: path, status: before ? "modified" : "added", sha: changed.sha },
        ...additions.map((entry) => ({ filename: entry.path, status: "added", sha: entry.sha })),
      ],
      baseTree: base,
      headTree: head,
      baseInputs: legacyInputData(base),
      headInputs: legacyInputData(head),
      headData: {
        "package.json": encoded(path === "package.json" ? bytes : baseManifest),
        "pnpm-lock.yaml": encoded(baseLock),
      },
      installationData: withCanary ? { [CANARY_WORKFLOW]: encoded(canary) } : {},
      live,
    },
  };
}
await test("ordinary evaluation really delegates unmodified evidence to frozen V4", async () => {
  const good = ordinaryFixture("README.md", Buffer.from("Canonical canary companion\n"), true),
    original = structuredClone(good.evidence);
  assert.equal(
    typeof (await checkOrdinarySource(good.evidence, good.baseManifest, good.baseLock, sourceSHA)),
    "string",
  );
  assert.deepEqual(good.evidence, original);
  for (const path of [
    "scripts/compiler-floor.ts",
    "scripts/check-repository-admission.ts",
    "scripts/runtime-admission-source-successor-v15-provider.ts",
    CALLER_WORKFLOW,
  ]) {
    const changed = ordinaryFixture(path);
    await assert.rejects(() =>
      checkOrdinarySource(changed.evidence, changed.baseManifest, changed.baseLock, sourceSHA),
    );
  }
  const mismatch = structuredClone(good.evidence);
  mismatch.live.headSHA = baseSHA;
  await assert.rejects(() =>
    checkOrdinarySource(mismatch, good.baseManifest, good.baseLock, sourceSHA),
  );
});
await test("ordinary PRs preserve an installed canonical caller and every present V15 authority image", async () => {
  const fixture = ordinaryFixture(),
    additions = [
      leaf(CALLER_WORKFLOW, callerWorkflowBytes(sourceSHA)),
      leaf(ADR_PATH, Buffer.from("Installed ADR fixture\n")),
      leaf(EVIDENCE_PATH, Buffer.from("Installed evidence fixture\n")),
    ];
  for (const path of SOURCE_INPUTS) {
    additions.push(leaf(path, await readFile(new URL("../" + path, import.meta.url))));
  }
  const replaced = new Set(additions.map((entry) => entry.path));
  const base = rawTree([
    ...fixture.base.tree.filter((entry) => entry.type !== "tree" && !replaced.has(entry.path)),
    ...additions,
  ]);
  const evidence = (head: RawTree, files: unknown[]) => ({
    ...fixture.evidence,
    baseTree: base,
    headTree: head,
    files,
    changedFiles: files.length,
    live: { ...fixture.evidence.live, changedFiles: files.length },
    baseInputs: legacyInputData(base),
    headInputs: legacyInputData(head),
  });
  const readme = leaf("README.md", Buffer.from("Ordinary installed-source fixture\n")),
    ordinary = rawTree([...base.tree.filter((entry) => entry.path !== "README.md"), readme]);
  assert.equal(
    typeof (await checkOrdinarySource(
      evidence(ordinary, [{ filename: "README.md", status: "modified", sha: readme.sha }]),
      fixture.baseManifest,
      fixture.baseLock,
      sourceSHA,
    )),
    "string",
  );

  const caller = base.tree.find((entry) => entry.path === CALLER_WORKFLOW)!;
  const deletion = rawTree(base.tree.filter((entry) => entry.path !== CALLER_WORKFLOW));
  await assert.rejects(
    () =>
      checkOrdinarySource(
        evidence(deletion, [{ filename: CALLER_WORKFLOW, status: "removed", sha: caller.sha }]),
        fixture.baseManifest,
        fixture.baseLock,
        sourceSHA,
      ),
    /Ordinary PR changes V15 authority/u,
  );
  const renamed = { ...caller, path: ".github/workflows/renamed-v15-caller.yml" },
    renameTree = rawTree([...deletion.tree, renamed]);
  await assert.rejects(
    () =>
      checkOrdinarySource(
        evidence(renameTree, [
          {
            filename: renamed.path,
            previous_filename: CALLER_WORKFLOW,
            status: "renamed",
            sha: caller.sha,
          },
        ]),
        fixture.baseManifest,
        fixture.baseLock,
        sourceSHA,
      ),
    /Ordinary PR changes V15 authority/u,
  );
  for (const path of [
    CALLER_WORKFLOW,
    ADR_PATH,
    EVIDENCE_PATH,
    "scripts/runtime-admission-source-successor-v15-provider.ts",
    "scripts/runtime-admission-source-successor-v15-target.ts",
  ]) {
    const changed = leaf(
      path,
      path === CALLER_WORKFLOW
        ? callerWorkflowBytes(headSHA)
        : Buffer.from("Mutated present authority fixture\n"),
    );
    const head = rawTree([...base.tree.filter((entry) => entry.path !== path), changed]);
    await assert.rejects(
      () =>
        checkOrdinarySource(
          evidence(head, [{ filename: path, status: "modified", sha: changed.sha }]),
          fixture.baseManifest,
          fixture.baseLock,
          sourceSHA,
        ),
      /Ordinary PR changes V15 authority/u,
    );
  }
});
function environment(event = "push"): NodeJS.ProcessEnv {
  return {
    GITHUB_REPOSITORY: REPOSITORY,
    SOURCE_WORKFLOW_REPOSITORY: REPOSITORY,
    SOURCE_WORKFLOW_PATH: SOURCE_WORKFLOW,
    SOURCE_WORKFLOW_SHA: sourceSHA,
    SOURCE_WORKFLOW_REF: `${REPOSITORY}/${SOURCE_WORKFLOW}@${SOURCE_REF}`,
    GITHUB_WORKFLOW_SHA: sourceSHA,
    GITHUB_RUN_ID: "100",
    GITHUB_RUN_ATTEMPT: "1",
    GITHUB_WORKFLOW_REF: `${REPOSITORY}/${SOURCE_WORKFLOW}@${SOURCE_REF}`,
    GITHUB_EVENT_NAME: event,
    GITHUB_SHA: sourceSHA,
    GITHUB_REF: SOURCE_REF,
  };
}
const pushEvent = () => ({ repository, deleted: false, ref: SOURCE_REF, after: sourceSHA });
await test("execution resolves only the real bound PR and rejects invented events or caller coordinates", async () => {
  const calls: string[] = [],
    api: GitHubReadApi = {
      get: async (path) => {
        calls.push(path);
        assert.equal(path, `repos/${REPOSITORY}/pulls/${binding.pullRequest}`);
        return pull();
      },
    };
  const actual = await executionFromEnvironment(api, environment(), pushEvent(), binding);
  assert.equal(actual.targetHeadSHA, headSHA);
  assert.equal(actual.targetBaseSHA, baseSHA);
  assert.equal(calls.length, 1);
  await assert.rejects(() =>
    executionFromEnvironment(
      api,
      { ...environment(), GITHUB_REF: "refs/heads/main" },
      pushEvent(),
      binding,
    ),
  );
  await assert.rejects(() =>
    executionFromEnvironment(api, environment("workflow_dispatch"), pushEvent(), binding),
  );
  await assert.rejects(() =>
    executionFromEnvironment(
      { get: async () => ({ ...pull(), id: 1 }) },
      environment(),
      pushEvent(),
      binding,
    ),
  );
  const ordinary = {
    ...environment("pull_request_target"),
    GITHUB_WORKFLOW_SHA: baseSHA,
    GITHUB_WORKFLOW_REF: `${REPOSITORY}/${CALLER_WORKFLOW}@refs/heads/main`,
  };
  assert.equal(
    (await executionFromEnvironment(api, ordinary, { repository, pull_request: pull() }, binding))
      .mode,
    "reusable",
  );
  await assert.rejects(() =>
    executionFromEnvironment(
      api,
      { ...ordinary, GITHUB_WORKFLOW_SHA: headSHA },
      { repository, pull_request: pull() },
      binding,
    ),
  );
  const ref = CANARY_REFS[0]!,
    canary = pull();
  canary.head.ref = ref.slice("refs/heads/".length);
  const env = {
      ...environment(),
      GITHUB_REF: ref,
      GITHUB_SHA: headSHA,
      GITHUB_WORKFLOW_SHA: headSHA,
      GITHUB_WORKFLOW_REF: `${REPOSITORY}/${CANARY_WORKFLOW}@${ref}`,
    },
    event = { ...pushEvent(), ref, after: headSHA };
  assert.equal(
    (
      await executionFromEnvironment(
        { get: async (path) => (path.includes("?state=open") ? [canary] : canary) },
        env,
        event,
        binding,
      )
    ).mode,
    "canary",
  );
  await assert.rejects(() =>
    executionFromEnvironment({ get: async () => [canary, canary] }, env, event, binding),
  );
});
const evidenceTarget: EvidenceTarget = {
  pullRequest: binding.pullRequest,
  pullId: binding.pullId,
  baseSHA,
  headSHA,
  headRef: binding.headRef,
};
function nativeFixture(target: EvidenceTarget = evidenceTarget) {
  const pr = pull();
  pr.base.sha = target.baseSHA;
  pr.head.sha = target.headSHA;
  pr.head.ref = target.headRef;
  const run: Record<string, unknown> = {
    id: 1000,
    workflow_id: 42,
    repository,
    head_repository: repository,
    path: EVIDENCE_WORKFLOW,
    event: "pull_request_target",
    head_sha: target.headSHA,
    head_branch: target.headRef,
    run_attempt: 1,
    pull_requests: [pr],
    created_at: "2026-12-01T00:00:00Z",
    status: "completed",
    conclusion: "success",
  };
  const runs: Record<string, unknown>[] = [run],
    jobs = new Map<number, Record<string, unknown>>();
  const job: Record<string, unknown> = {
    id: 2000,
    run_id: 1000,
    run_attempt: 1,
    head_sha: target.headSHA,
    name: EVIDENCE_CONTEXT,
    status: "completed",
    conclusion: "success",
    steps: [
      {
        number: 1,
        name: "Run actions/github-script@ed597411d8f924073f98dfc5c65a23a2325f34cd",
        status: "completed",
        conclusion: "success",
      },
    ],
  };
  jobs.set(1000, job);
  const calls: string[] = [];
  const api: GitHubReadApi = {
    get: async (path) => {
      calls.push(path);
      if (path.includes("/actions/runs?")) {
        return structuredClone({ total_count: runs.length, workflow_runs: runs });
      }
      const match = /\/actions\/runs\/(\d+)(.*)$/u.exec(path);
      assert.ok(match?.[1]);
      const id = Number(match[1]);
      if (path.includes("/jobs?")) {
        return structuredClone({ total_count: 1, jobs: [jobs.get(id)] });
      }
      return structuredClone(runs.find((value) => value.id === id));
    },
  };
  return { run, runs, job, jobs, calls, api };
}
const instantWait: EvidenceWait = {
  budgetMs: 0,
  intervalMs: 1,
  now: () => 0,
  delay: async () => assert.fail("No real wait in unit fixtures"),
};
await test("native owner requires the actual original run, attempt, job and decisive materialization", async () => {
  const native = nativeFixture(),
    proof = await verifyNativeEvidence(native.api, evidenceTarget, instantWait);
  await proof.recheck();
  assert.match(proof.snapshot, /1000/u);
  assert.ok(native.calls.some((path) => path.endsWith("/attempts/1")));
  for (const mutate of [
    () => {
      native.run.run_attempt = 2;
    },
    () => {
      native.run.head_sha = baseSHA;
    },
    () => {
      mapping(array(native.job.steps)[0]).conclusion = "skipped";
    },
  ]) {
    const oldRun = structuredClone(native.run),
      oldJob = structuredClone(native.job);
    mutate();
    await assert.rejects(proof.recheck);
    Object.assign(native.run, oldRun);
    Object.assign(native.job, oldJob);
  }
});
await test("native queue waits honestly for the same original attempt and times out distinctly", async () => {
  const native = nativeFixture();
  native.run.status = "queued";
  native.run.conclusion = null;
  await assert.rejects(
    () => verifyNativeEvidence(native.api, evidenceTarget, instantWait),
    (error) => error instanceof NativeEvidenceRefused && error.kind === "not-terminal",
  );
  let tick = 0;
  const wait: EvidenceWait = {
    budgetMs: 2,
    intervalMs: 1,
    now: () => tick,
    delay: async () => {
      tick += 1;
      native.run.status = "completed";
      native.run.conclusion = "success";
    },
  };
  await verifyNativeEvidence(native.api, evidenceTarget, wait);
  assert.equal(tick, 1);
  assert.equal(native.run.run_attempt, 1);
});
await test("native run and attempt creation times remain separate endpoint observations", async () => {
  const native = nativeFixture();
  let attemptCreatedAt = "2026-12-01T00:00:01Z";
  const api: GitHubReadApi = {
    get: async (path) => {
      const value = await native.api.get(path);
      return path.endsWith("/attempts/1")
        ? { ...mapping(value), created_at: attemptCreatedAt }
        : value;
    },
  };
  const proof = await verifyNativeEvidence(api, evidenceTarget, instantWait);
  assert.ok(proof.snapshot.includes(String(native.run.created_at)));
  assert.ok(proof.snapshot.includes(attemptCreatedAt));
  await proof.recheck();
  attemptCreatedAt = "2026-12-01T00:00:02Z";
  await assert.rejects(proof.recheck, /changed after evaluation/u);
  attemptCreatedAt = "2026-12-01T00:00:01Z";
  native.run.created_at = "2026-12-01T00:00:03Z";
  await assert.rejects(proof.recheck, /changed after evaluation/u);
  native.run.created_at = "invalid";
  await assert.rejects(proof.recheck);
});
await test("a later native green cannot hide an original semantic refusal", async () => {
  const native = nativeFixture();
  const later = { ...structuredClone(native.run), id: 1001 };
  native.runs.push(later);
  native.jobs.set(1001, { ...structuredClone(native.job), id: 2001, run_id: 1001 });
  native.run.conclusion = "failure";
  native.job.conclusion = "failure";
  mapping(array(native.job.steps)[0]).conclusion = "failure";
  await assert.rejects(
    () => verifyNativeEvidence(native.api, evidenceTarget, instantWait),
    (error) => error instanceof NativeEvidenceRefused && error.kind === "semantic-refusal",
  );
});
await test("native census changes and rerun attempts cannot be normalized into a success", async () => {
  const native = nativeFixture(),
    proof = await verifyNativeEvidence(native.api, evidenceTarget, instantWait);
  native.runs.push({ ...structuredClone(native.run), id: 1001 });
  await assert.rejects(proof.recheck, /census changed/u);
  native.runs.pop();
  native.run.run_attempt = 2;
  await assert.rejects(proof.recheck, /original evidence/u);
});
function ordinaryBound(fixture: ReturnType<typeof ordinaryFixture>): CollectedSource {
  const actualPull = pull();
  actualPull.base.sha = fixture.evidence.baseSHA;
  actualPull.changed_files = 1;
  actualPull.commits = 1;
  const execution: Execution = {
    repository: REPOSITORY,
    sourceRef: SOURCE_REF,
    sourceSHA,
    workflowPath: SOURCE_WORKFLOW,
    runId: 100,
    runAttempt: 1,
    callerWorkflowSHA: fixture.evidence.baseSHA,
    callerWorkflowRef: `${REPOSITORY}/${CALLER_WORKFLOW}@refs/heads/main`,
    mode: "reusable",
    event: "pull_request_target",
    pullRequest: binding.pullRequest,
    targetBaseSHA: fixture.evidence.baseSHA,
    targetHeadSHA: headSHA,
  };
  return {
    execution: { ...execution, sourceTreeSHA: fixture.base.sha },
    sourceTree: verified(fixture.base, sourceSHA),
    evidence: fixture.evidence,
    installer: {
      ...installerFixture(),
      pull: actualPull,
      base: verified(fixture.base, fixture.evidence.baseSHA),
      head: verified(fixture.head, headSHA),
      files: fixture.evidence.files,
    },
    baseManifest: fixture.baseManifest,
    baseLock: fixture.baseLock,
    binding,
    semanticAuthority: { current: protections(), source: sourceSHA },
    recheck: async () => {},
  };
}
await test("ordinary source decision runs both retained owners and binds the exact native snapshot", async () => {
  const fixture = ordinaryFixture(),
    bound = ordinaryBound(fixture),
    target = { ...evidenceTarget, baseSHA: fixture.evidence.baseSHA },
    native = nativeFixture(target);
  const good = await verifySourceDecision(native.api, bound, instantWait);
  assert.match(good.digest, /^[0-9a-f]{64}$/u);
  assert.equal((await verifySourceDecision(native.api, bound, instantWait)).digest, good.digest);
  const different = await verifySourceDecision(
    native.api,
    { ...bound, semanticAuthority: { changed: true } },
    instantWait,
  );
  assert.notEqual(different.digest, good.digest);
  const runtime = ordinaryFixture("scripts/compiler-floor.ts"),
    badBound = ordinaryBound(runtime);
  native.run.conclusion = "failure";
  native.job.conclusion = "failure";
  mapping(array(native.job.steps)[0]).conclusion = "failure";
  await assert.rejects(
    () => verifySourceDecision(native.api, badBound, instantWait),
    /runtime-v4, native-evidence/u,
  );
  await assert.rejects(good.recheck, (error) => error instanceof NativeEvidenceRefused);
});
await test("publisher without a verified source-job semantic digest can publish only failure", async () => {
  const bound = ordinaryBound(ordinaryFixture()),
    states: string[] = [];
  await assert.rejects(() =>
    publishSource(
      {
        get: async () => assert.fail("No target work without a successful source digest"),
        postStatus: async (_head, value) => {
          assert.equal(value.context, SOURCE_CONTEXT);
          states.push(value.state);
          return {};
        },
      },
      bound.execution,
      "",
      binding,
    ),
  );
  assert.deepEqual(states, ["pending", "failure"]);
});

await test("native predecessor is the reviewed post-501 workflow image", () => {
  assert.equal(
    git("rev-parse", "f27d420a5908b9f38d9fad1e42928be532baa588:" + EVIDENCE_WORKFLOW)
      .toString()
      .trim(),
    EVIDENCE_WORKFLOW_BLOB,
  );
});

await test("provider refusal exposes only public rate-limit diagnostics", async (t) => {
  const replacement = t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response("denied", {
        status: 403,
        headers: {
          "x-ratelimit-limit": "1000",
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": "1796169600",
          "retry-after": "60",
          "x-private-data": "must-not-log",
        },
      }),
  );
  await assert.rejects(
    () => createProvider("isolated-unit-token").get(`repos/${REPOSITORY}`),
    (error) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, /HTTP 403/u);
      assert.match(error.message, /"x-ratelimit-remaining":"0"/u);
      assert.match(error.message, /"retry-after":"60"/u);
      assert.doesNotMatch(error.message, /isolated-unit-token|must-not-log|Authorization/u);
      return true;
    },
  );
  replacement.mock.restore();
});

function isPublisherModule(value: unknown): value is { publishSource: typeof publishSource } {
  return (
    value !== null &&
    typeof value === "object" &&
    "publishSource" in value &&
    typeof value.publishSource === "function"
  );
}

const fixtureSourceLock = (id: number, ref: string) => ({
  id,
  source: REPOSITORY,
  source_type: "Repository",
  target: "branch",
  enforcement: "active",
  conditions: { ref_name: { include: [ref], exclude: [] } },
  bypass_actors: [],
  current_user_can_bypass: "never",
  rules: [{ type: "update" }, { type: "deletion" }, { type: "non_fast_forward" }],
});

/** A real clean Git checkout exercises assertLocalSource without a production test hook. */
async function publisherFixture(directory: string) {
  const original = fileURLToPath(new URL("../", import.meta.url));
  execFileSync("git", ["clone", "--shared", "--no-checkout", "--quiet", original, directory]);
  const runGit = (...args: string[]) =>
    execFileSync("git", args, {
      cwd: directory,
      maxBuffer: 16 * 1024 * 1024,
    });
  const tracked = git("ls-files", "-z").toString().split("\0").filter(Boolean);
  for (const path of tracked) {
    const destination = join(directory, path);
    await mkdir(join(destination, ".."), { recursive: true });
    await copyFile(join(original, path), destination);
  }
  const commit = (message: string, allowEmpty = false) => {
    runGit("add", "--all");
    runGit(
      "-c",
      "user.name=iliya",
      "-c",
      "user.email=iliyazelenkog@gmail.com",
      "-c",
      "commit.gpgsign=false",
      "commit",
      "--quiet",
      ...(allowEmpty ? ["--allow-empty"] : []),
      "-m",
      message,
    );
    return runGit("rev-parse", "HEAD").toString().trim();
  };
  // Hosted CI already has these exact committed bytes; only this source snapshot may be empty.
  const immutableSHA = commit("Isolated source verification fixture", true);
  const reviewedBase = "f27d420a5908b9f38d9fad1e42928be532baa588";
  runGit("checkout", "--quiet", "--detach", reviewedBase);
  const beforeTree = readTree(reviewedBase);
  for (const path of FIXED_INSTALLER_PATHS) {
    const bytes = [ADR_PATH, EVIDENCE_PATH].includes(path)
      ? Buffer.from(`Isolated installation record for ${path}\n`)
      : await readFile(join(original, path));
    await mkdir(join(directory, path, ".."), { recursive: true });
    await writeFile(join(directory, path), bytes);
  }
  const firstCommitSHA = commit("Isolated exact fixed installer images");
  await writeFile(join(directory, CALLER_WORKFLOW), callerWorkflowBytes(immutableSHA));
  const installedBase = commit("Isolated canonical immutable caller");
  const ordinaryBytes = Buffer.from("Isolated ordinary README and canonical canary\n");
  await writeFile(join(directory, "README.md"), ordinaryBytes);
  await writeFile(join(directory, CANARY_WORKFLOW), callerWorkflowBytes(immutableSHA, true));
  const targetHead = commit("Isolated ordinary qualification head");
  runGit("checkout", "--quiet", "--detach", immutableSHA);
  // Only the declared YAML dependency is shared by this isolated unit checkout.
  await mkdir(join(directory, "node_modules"));
  await symlink(
    join(original, "node_modules", "yaml"),
    join(directory, "node_modules", "yaml"),
    "dir",
  );
  assert.equal(runGit("status", "--porcelain=v1", "--untracked-files=all").toString(), "");

  function readTree(revision: string): RawTree {
    const leaves = runGit("ls-tree", "-r", "-l", "-z", revision)
      .toString()
      .split("\0")
      .filter(Boolean)
      .map((line) => {
        const separator = line.indexOf("\t"),
          [mode, type, sha, size] = line.slice(0, separator).trim().split(/\s+/u);
        assert.ok(mode && type && sha && size);
        return {
          path: line.slice(separator + 1),
          mode,
          type,
          sha,
          ...(size === "-" ? {} : { size: Number(size) }),
        };
      });
    const tree = rawTree(leaves);
    assert.equal(
      tree.sha,
      runGit("rev-parse", revision + "^{tree}")
        .toString()
        .trim(),
    );
    return tree;
  }
  const sourceTree = readTree(immutableSHA),
    base = readTree(installedBase),
    head = readTree(targetHead);
  const actualBinding: InstallationBinding = {
    ...binding,
    baseSHA: reviewedBase,
    firstCommitSHA,
    changes: FIXED_INSTALLER_PATHS.map((path) => {
      const old = beforeTree.tree.find((entry) => entry.path === path),
        installed = base.tree.find((entry) => entry.path === path);
      assert.ok(installed?.type === "blob" && installed.size !== undefined);
      return {
        path,
        before: old === undefined ? null : { blob: old.sha, size: Number(old.size) },
        after: { blob: installed.sha, size: installed.size },
      };
    }),
  };
  const headRef = CANARY_REFS[0]!.slice("refs/heads/".length),
    actualPull = {
      ...pull(),
      changed_files: 2,
      commits: 1,
      base: { ref: "main", sha: installedBase, repo: repository },
      head: { ref: headRef, sha: targetHead, repo: repository },
    };
  const execution: Execution = {
    repository: REPOSITORY,
    sourceRef: SOURCE_REF,
    sourceSHA: immutableSHA,
    workflowPath: SOURCE_WORKFLOW,
    runId: 100,
    runAttempt: 1,
    callerWorkflowSHA: targetHead,
    callerWorkflowRef: `${REPOSITORY}/${CANARY_WORKFLOW}@refs/heads/${headRef}`,
    mode: "canary",
    event: "push",
    pullRequest: binding.pullRequest,
    targetBaseSHA: installedBase,
    targetHeadSHA: targetHead,
  };
  const native = nativeFixture({
    pullRequest: actualPull.number,
    pullId: actualPull.id,
    baseSHA: installedBase,
    headSHA: targetHead,
    headRef,
  });
  native.run.pull_requests = [actualPull];
  // Real edited events may have a bot actor; the independently verified PR/commit author is human.
  native.run.actor = { id: 1234, login: "fixture-bot[bot]", type: "Bot" };
  const sourceRun = {
    id: 100,
    run_attempt: 1,
    event: "push",
    path: CANARY_WORKFLOW,
    head_sha: targetHead,
    head_branch: headRef,
    actor,
    repository,
    referenced_workflows: [
      { path: `${REPOSITORY}/${SOURCE_WORKFLOW}@${immutableSHA}`, sha: immutableSHA },
    ],
  };
  const currentRun = structuredClone(sourceRun),
    mainBranch = {
      name: "main",
      protected: true,
      commit: { sha: installedBase },
    },
    sourceBranch = {
      name: SOURCE_REF.slice("refs/heads/".length),
      protected: true,
      commit: { sha: immutableSHA },
    };
  const { main, identity } = protections();
  main.current_user_can_bypass = identity.current_user_can_bypass = "never";
  const previousRef = "refs/heads/governance/runtime-admission-source-successor-v4";
  const rules = new Map<number, unknown>([
    [main.id, main],
    [identity.id, identity],
    [123, fixtureSourceLock(123, SOURCE_REF)],
    [28123607, fixtureSourceLock(28123607, previousRef)],
  ]);
  const ownJobs = ["qualify", "source"].map((name, index) => ({
    id: 3000 + index,
    run_id: 100,
    run_attempt: 1,
    head_sha: targetHead,
    name,
    status: "completed",
    conclusion: "success",
    steps: [
      {
        name:
          name === "qualify"
            ? "Exercise accepting and rejecting source successor cases"
            : "Verify actual protected source semantics",
        status: "completed",
        conclusion: "success",
      },
      { name: "Set up source fixture", status: "completed", conclusion: "success" },
    ],
  }));
  const trees = new Map([
    [immutableSHA, sourceTree],
    [installedBase, base],
    [targetHead, head],
  ]);
  const files = ["README.md", CANARY_WORKFLOW].map((filename) => ({
    filename,
    status: filename === "README.md" ? "modified" : "added",
    sha: head.tree.find((entry) => entry.path === filename)!.sha,
  }));
  const commitUser = { id: 987, login: "fixture-user", type: "User" },
    commits = [
      {
        sha: targetHead,
        author: commitUser,
        committer: commitUser,
        commit: {
          author: { name: "Fixture User", email: "fixture@example.test" },
          committer: { name: "Fixture User", email: "fixture@example.test" },
        },
        parents: [{ sha: installedBase }],
      },
    ];
  const calls: string[] = [],
    states: string[] = [];
  const hooks: { afterStatus?: (state: string) => void } = {};
  const apiRoot = `repos/${REPOSITORY}`;
  const api: GitHubStatusApi = {
    get: async (path) => {
      calls.push(path);
      const relative = path.slice(apiRoot.length),
        route = relative.split("?")[0]!;
      assert.ok(path === apiRoot || path.startsWith(apiRoot + "/"));
      if (relative === "") {
        return structuredClone(repository);
      }
      if (route === "/branches/main") {
        return structuredClone(mainBranch);
      }
      if (route === "/branches/" + encodeURIComponent(sourceBranch.name)) {
        return structuredClone(sourceBranch);
      }
      if (route === "/branches/" + encodeURIComponent(previousRef.slice("refs/heads/".length))) {
        return {
          name: previousRef.slice("refs/heads/".length),
          protected: true,
          commit: { sha: "72fa7a8af02e9ba7904c912f0bbb457254381002" },
        };
      }
      if (route === "/rulesets") {
        return [...rules.keys()].map((id) => ({ id }));
      }
      if (route.startsWith("/rulesets/")) {
        return structuredClone(rules.get(Number(route.split("/").at(-1))));
      }
      if (route === `/pulls/${actualPull.number}`) {
        return structuredClone(actualPull);
      }
      if (route === `/pulls/${actualPull.number}/commits`) {
        return structuredClone(commits);
      }
      if (route === `/pulls/${actualPull.number}/files`) {
        return structuredClone(files);
      }
      if (route === "/pulls") {
        return structuredClone([actualPull]);
      }
      if (route === "/actions/runs/100/attempts/1") {
        return structuredClone(sourceRun);
      }
      if (route === "/actions/runs/100") {
        return structuredClone(currentRun);
      }
      if (route === "/actions/runs/100/attempts/1/jobs") {
        return structuredClone({ total_count: ownJobs.length, jobs: ownJobs });
      }
      if (route.startsWith("/actions/runs")) {
        return native.api.get(path);
      }
      if (route.startsWith("/git/commits/")) {
        const revision = route.split("/").at(-1)!,
          tree = trees.get(revision);
        assert.ok(tree);
        return { sha: revision, tree: { sha: tree.sha } };
      }
      if (route.startsWith("/git/trees/")) {
        const sha = route.split("/").at(-1)!;
        const tree = [...trees.values()].find((value) => value.sha === sha);
        assert.ok(tree);
        return structuredClone(tree);
      }
      if (route.startsWith("/git/blobs/")) {
        return encoded(runGit("cat-file", "blob", route.split("/").at(-1)!));
      }
      throw new Error("Unexpected isolated provider fixture read: " + path);
    },
    postStatus: async (target, value) => {
      assert.equal(target, targetHead);
      assert.equal(value.context, SOURCE_CONTEXT);
      assert.ok(value.target_url.endsWith("/runs/100/attempts/1"));
      states.push(value.state);
      hooks.afterStatus?.(value.state);
      return {};
    },
  };
  const loaded: unknown = await import(
    pathToFileURL(join(directory, "scripts/runtime-admission-source-successor-v15-provider.ts"))
      .href
  );
  assert.ok(isPublisherModule(loaded));
  return {
    api,
    execution,
    binding: actualBinding,
    publish: loaded.publishSource,
    calls,
    states,
    hooks,
    native,
    ownJobs,
    sourceRun,
    currentRun,
    mainBranch,
    sourceBranch,
    sourceTree,
    base,
    head,
    directory,
  };
}

await test("collector and publisher bind the actual clean source, both semantic owners and successful jobs", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "central-v15-publisher-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const fixture = await publisherFixture(directory);
  const bound = await collectSource(fixture.api, fixture.execution, fixture.binding),
    decision = await verifySourceDecision(fixture.api, bound, instantWait);
  await fixture.publish(fixture.api, fixture.execution, decision.digest, fixture.binding);
  assert.deepEqual(fixture.states, ["pending", "success"]);
  assert.equal(bound.sourceTree.sha, fixture.sourceTree.sha);
  assert.ok(
    fixture.calls.filter((path) => path.includes("/runs/100/attempts/1/jobs?")).length >= 3,
  );
  assert.ok(fixture.native.calls.some((path) => path.includes("/runs?")));
  assert.ok(fixture.native.calls.some((path) => path.includes("/runs/1000/attempts/1/jobs?")));

  await t.test("PR comment timestamps do not invalidate unchanged target bindings", async () => {
    const targetPath = `repos/${REPOSITORY}/pulls/${fixture.execution.pullRequest}`,
      target = mapping(await fixture.api.get(targetPath));
    let updatedAt = "2026-12-02T19:25:25Z";
    let changed: Record<string, unknown> = {};
    const api: GitHubReadApi = {
      get: async (path) => {
        const value = await fixture.api.get(path);
        return path === targetPath
          ? { ...mapping(value), updated_at: updatedAt, ...changed }
          : value;
      },
    };
    const collected = await collectSource(api, fixture.execution, fixture.binding);
    updatedAt = "2026-12-02T19:51:59Z";
    await collected.recheck();
    for (const change of [
      { id: Number(target.id) + 1 },
      { state: "closed" },
      { draft: true },
      { base: { ...mapping(target.base), sha: headSHA } },
      { base: { ...mapping(target.base), ref: "different-base" } },
      { head: { ...mapping(target.head), sha: baseSHA } },
      { head: { ...mapping(target.head), ref: "different-head" } },
      { user: { ...actor, id: 987 } },
    ]) {
      changed = change;
      await assert.rejects(collected.recheck);
    }
    changed = {};
    await collected.recheck();
  });

  await t.test("source-job digest mismatch fails before success", async () => {
    fixture.states.length = 0;
    await assert.rejects(
      () => fixture.publish(fixture.api, fixture.execution, "0".repeat(64), fixture.binding),
      /differs from actual source-job decision/u,
    );
    assert.deepEqual(fixture.states, ["pending", "failure"]);
  });
  await t.test("an actually skipped current source step is not a successful proof", async () => {
    fixture.states.length = 0;
    fixture.ownJobs[1]!.steps[0]!.conclusion = "skipped";
    await assert.rejects(
      () => fixture.publish(fixture.api, fixture.execution, decision.digest, fixture.binding),
      /Decisive source step/u,
    );
    assert.deepEqual(fixture.states, ["pending", "failure"]);
    fixture.ownJobs[1]!.steps[0]!.conclusion = "success";
  });
  await t.test(
    "live main or immutable source movement invalidates collected evidence",
    async () => {
      const old = fixture.mainBranch.commit.sha;
      fixture.mainBranch.commit.sha = headSHA;
      await assert.rejects(bound.recheck, /Current protected main moved/u);
      fixture.mainBranch.commit.sha = old;
      fixture.sourceBranch.commit.sha = headSHA;
      await assert.rejects(bound.recheck, /Defining source is not immutable/u);
      fixture.sourceBranch.commit.sha = fixture.execution.sourceSHA;
    },
  );
  await t.test(
    "a newer current source attempt cannot reuse the original successful attempt",
    async () => {
      fixture.currentRun.run_attempt = 2;
      await assert.rejects(bound.recheck, /Current source run differs/u);
      fixture.currentRun.run_attempt = 1;
    },
  );
  await t.test(
    "actual checkout edits are refused by the unchanged local source guard",
    async () => {
      const path = join(directory, "README.md"),
        original = await readFile(path);
      await writeFile(path, "Uncommitted fixture edit\n");
      fixture.states.length = 0;
      await assert.rejects(
        () => fixture.publish(fixture.api, fixture.execution, decision.digest, fixture.binding),
        /Modified or untracked staging source/u,
      );
      assert.deepEqual(fixture.states, ["pending", "failure"]);
      await writeFile(path, original);
    },
  );
  await t.test("native owner drift after success is immediately revoked", async () => {
    fixture.states.length = 0;
    fixture.hooks.afterStatus = (state) => {
      if (state === "success") {
        fixture.native.run.run_attempt = 2;
      }
    };
    await assert.rejects(
      () => fixture.publish(fixture.api, fixture.execution, decision.digest, fixture.binding),
      /native-evidence/u,
    );
    assert.deepEqual(fixture.states, ["pending", "success", "failure"]);
    fixture.native.run.run_attempt = 1;
    delete fixture.hooks.afterStatus;
  });
  await t.test("own source job proof is reread after semantic success", async () => {
    fixture.states.length = 0;
    fixture.hooks.afterStatus = (state) => {
      if (state === "success") {
        fixture.ownJobs[1]!.steps[0]!.conclusion = "skipped";
      }
    };
    await assert.rejects(
      () => fixture.publish(fixture.api, fixture.execution, decision.digest, fixture.binding),
      /Decisive source step/u,
    );
    assert.deepEqual(fixture.states, ["pending", "success", "failure"]);
    fixture.ownJobs[1]!.steps[0]!.conclusion = "success";
    delete fixture.hooks.afterStatus;
  });
});
