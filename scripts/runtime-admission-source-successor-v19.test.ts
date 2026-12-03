import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { parseCompleteTree, type GitEntry } from "./runtime-admission-source-successor-v4.ts";
import {
  ADR_PATH,
  EVIDENCE_PATH,
  REPOSITORY,
  REPOSITORY_ID,
  OWNER,
  SOURCE_CONTEXT,
  PREDECESSOR_CONTEXT,
  EVIDENCE_CONTEXT,
  SOURCE_REF,
  SOURCE_WORKFLOW,
  CALLER_WORKFLOW,
  SOURCE_INPUTS,
  FIXED_INSTALLER_PATHS,
  INSTALLER_PATHS,
  FROZEN_PREDECESSOR_IMAGES,
  FROZEN_V18_SHA,
  SOURCE_COVERAGE_PATHS,
  mapping,
  array,
  blobSHA,
  requireInstallationBinding,
  callerWorkflowBytes,
  assertCallerWorkflow,
  assertInstaller,
  assertInstallerCommitChain,
  assertCallerAddition,
  assertMainProtection,
  planProtectionTransition,
  assertSourceLock,
  assertInstallerSourceImages,
  assertPreservedV18Protection,
  assertPreservedSourceInputs,
  assertBootstrapInputs,
  assertPackageManagerVersion,
  authorizingPullSnapshot,
  checkOrdinarySource,
  type InstallationSnapshot,
} from "./runtime-admission-source-successor-v19.ts";
import {
  executionFromEnvironment,
  createProvider,
  collectSource,
  verifySourceDecision,
  type Execution,
} from "./runtime-admission-source-successor-v19-provider.ts";
import { BOOTSTRAP_INPUTS } from "./runtime-admission-source-successor-v14.ts";
const binding = requireInstallationBinding();
// These synthetic future coordinates are test fixtures only, never production bindings.
const sourceSHA = "a".repeat(40),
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
const root = fileURLToPath(new URL("../", import.meta.url));
const git = (...args: string[]): Buffer =>
  execFileSync("git", args, { cwd: root, maxBuffer: 16 * 1024 * 1024 });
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
const withoutStatus = (value: unknown) =>
  array(mapping(value).rules)
    .map(mapping)
    .filter((rule) => rule.type !== "required_status_checks");

const imageEntry = (
  path: string,
  image: { readonly blob: string; readonly size: number },
): GitEntry => ({
  path,
  type: "blob",
  mode: "100644",
  sha: image.blob,
  size: image.size,
});
const pull = () => ({
  id: binding.pullId,
  number: binding.pullRequest,
  state: "open",
  merged: false,
  draft: false,
  changed_files: INSTALLER_PATHS.length,
  commits: 4,
  updated_at: "2026-12-03T02:30:00Z",
  user: actor,
  base: { sha: binding.baseSHA, ref: "main", repo: repository },
  head: { sha: headSHA, ref: binding.headRef, repo: repository },
});
function fixture(): InstallationSnapshot {
  const bytes = callerWorkflowBytes(sourceSHA);
  return {
    pull: pull(),
    repository,
    defaultBranch: { name: "main", protected: true, commit: { sha: binding.baseSHA } },
    base: verified(
      rawTree([
        ...binding.changes.flatMap((image) =>
          image.before === null ? [] : [imageEntry(image.path, image.before)],
        ),
        leaf("README.md", Buffer.from("Unchanged fixture leaf\n")),
      ]),
      binding.baseSHA,
    ),
    head: verified(
      rawTree([
        ...binding.changes.map((image) => imageEntry(image.path, image.after)),
        leaf(CALLER_WORKFLOW, bytes),
        leaf("README.md", Buffer.from("Unchanged fixture leaf\n")),
      ]),
      headSHA,
    ),
    files: [
      ...binding.changes.map((image) => ({
        filename: image.path,
        status: image.before === null ? "added" : "modified",
        sha: image.after.blob,
      })),
      { filename: CALLER_WORKFLOW, status: "added", sha: blobSHA(bytes) },
    ],
    callerBytes: bytes,
  };
}
void test("binding has exactly the actual PR524 three-commit prefix and twelve fixed images", () => {
  assert.equal(binding.pullRequest, 524);
  assert.equal(binding.pullId, 5618603663);
  assert.equal(binding.baseSHA, "9d52bdf646d3c36d96c19b605928bf5f55154fff");
  assert.equal(binding.firstCommitSHA, "1a31e620c4f6135c931c159193a6a4097bffc7ea");
  assert.equal(binding.correctionCommitSHA, "bcc09f73b4f3af0b5f60fe0ed7a5ba2feae4e3db");
  assert.equal(binding.integrationCorrectionCommitSHA, "948d9bc83886dc68f40f51ab312119f786e1b992");
  assert.equal(FIXED_INSTALLER_PATHS.length, 12);
  assert.equal(INSTALLER_PATHS.length, 13);
  assert.deepEqual(
    binding.changes
      .filter((image) => image.before === null)
      .map((image) => image.path)
      .toSorted(),
    [ADR_PATH, EVIDENCE_PATH].toSorted(),
  );
  assert.throws(() => requireInstallationBinding(null));
  assert.throws(() => requireInstallationBinding({ ...binding, pullId: 5615774243 }));
  assert.throws(() =>
    requireInstallationBinding({ ...binding, changes: binding.changes.slice(1) }),
  );
});
void test("installer accepts fixed complete images and rejects target, image, hidden leaf and caller drift", () => {
  const value = fixture();
  assert.equal(assertInstaller(value, sourceSHA), headSHA);
  for (const update of [
    { id: 5615774243 },
    { number: 519 },
    { draft: true },
    { commits: 2 },
    { changed_files: 14 },
    { user: { ...actor, id: 1 } },
    { head: { ...mapping(mapping(value.pull).head), ref: "foreign" } },
  ]) {
    assert.throws(() =>
      assertInstaller({ ...value, pull: { ...mapping(value.pull), ...update } }, sourceSHA),
    );
  }
  for (const image of binding.changes) {
    const entries = [...value.head.entries.values()].map((entry) =>
      entry.path === image.path ? leaf(image.path, Buffer.from("Unreviewed image\n")) : entry,
    );
    assert.throws(
      () => assertInstaller({ ...value, head: verified(rawTree(entries), headSHA) }, sourceSHA),
      image.path,
    );
  }
  const extra = verified(
    rawTree([...value.head.entries.values(), leaf("hidden.ts", Buffer.from("extra"))]),
    headSHA,
  );
  assert.throws(
    () => assertInstaller({ ...value, head: extra }, sourceSHA),
    /undeclared Git leaf/u,
  );
  assert.throws(() =>
    assertInstaller(
      { ...value, callerBytes: Buffer.concat([value.callerBytes, Buffer.from(" ")]) },
      sourceSHA,
    ),
  );
});
void test("final chain retains C1/C2/C3 in order and fourth commit changes only caller", () => {
  const commits = [
    { sha: binding.firstCommitSHA, parents: [{ sha: binding.baseSHA }] },
    { sha: binding.correctionCommitSHA, parents: [{ sha: binding.firstCommitSHA }] },
    {
      sha: binding.integrationCorrectionCommitSHA,
      parents: [{ sha: binding.correctionCommitSHA }],
    },
    { sha: headSHA, parents: [{ sha: binding.integrationCorrectionCommitSHA }] },
  ];
  assertInstallerCommitChain(commits, binding.baseSHA, headSHA);
  assert.throws(() => assertInstallerCommitChain(commits.slice(1), binding.baseSHA, headSHA));
  const wrong = structuredClone(commits);
  wrong[3]!.parents[0]!.sha = binding.firstCommitSHA;
  assert.throws(() => assertInstallerCommitChain(wrong, binding.baseSHA, headSHA));
  const value = fixture(),
    prefix = verified(
      rawTree([...value.head.entries.values()].filter((entry) => entry.path !== CALLER_WORKFLOW)),
      binding.integrationCorrectionCommitSHA,
    );
  assertCallerAddition(prefix, value.head, sourceSHA);
  const changed = verified(
    rawTree(
      [...value.head.entries.values()].map((entry) =>
        entry.path === "README.md" ? leaf("README.md", Buffer.from("Changed")) : entry,
      ),
    ),
    headSHA,
  );
  assert.throws(() => assertCallerAddition(prefix, changed, sourceSHA), /another leaf/u);
});
void test("equivalent-owner protection follows add6 bridge4 restore6 retire5 and preserves review/identity", () => {
  const original = protections();
  assertMainProtection(original.main, original.identity);
  let state = planProtectionTransition(original.main, original.identity, "add");
  assert.equal(contexts(state.main).length, 6);
  assert.throws(() => planProtectionTransition(original.main, original.identity, "bridge"));
  state = planProtectionTransition(state.main, state.identity, "bridge");
  assert.equal(contexts(state.main).length, 4);
  assert.ok(!contexts(state.main).includes(PREDECESSOR_CONTEXT));
  assert.ok(!contexts(state.main).includes(EVIDENCE_CONTEXT));
  assert.ok(contexts(state.main).includes(SOURCE_CONTEXT));
  assert.throws(() => planProtectionTransition(state.main, state.identity, "retire"));
  state = planProtectionTransition(state.main, state.identity, "restore");
  assert.equal(contexts(state.main).length, 6);
  state = planProtectionTransition(state.main, state.identity, "retire");
  assert.equal(contexts(state.main).length, 5);
  assert.ok(contexts(state.main).includes(EVIDENCE_CONTEXT));
  assert.ok(!contexts(state.main).includes(PREDECESSOR_CONTEXT));
  assert.deepEqual(state.identity, original.identity);
  assert.deepEqual(withoutStatus(state.main), withoutStatus(original.main));
  const damaged = structuredClone(original.main);
  damaged.rules.push({ type: "update" });
  assert.throws(() => assertMainProtection(damaged, original.identity));
});
void test("V19 needs its own dedicated no-bypass lock while exact V18 lock is independently retained", () => {
  const lock = {
    id: 123,
    source: REPOSITORY,
    source_type: "Repository",
    target: "branch",
    enforcement: "active",
    conditions: { ref_name: { include: [SOURCE_REF], exclude: [] } },
    bypass_actors: [],
    current_user_can_bypass: "never",
    rules: [{ type: "deletion" }, { type: "non_fast_forward" }, { type: "update" }],
  };
  const prior = {
    ...lock,
    id: 28615143,
    conditions: {
      ref_name: {
        include: ["refs/heads/governance/runtime-admission-source-successor-v18"],
        exclude: [],
      },
    },
  };
  assert.equal(assertSourceLock([prior, lock]), 123);
  assert.equal(assertPreservedV18Protection([prior, lock]), 28615143);
  assert.throws(() => assertSourceLock([prior]));
  assert.throws(() => assertSourceLock([lock, lock]));
  assert.throws(() => assertSourceLock([{ ...lock, bypass_actors: [OWNER] }]));
  assert.throws(() => assertPreservedV18Protection([{ ...prior, id: 123 }]));
});
void test("bootstrap retains exact manager and all seven unchanged base controls", () => {
  assertPackageManagerVersion("11.28.10");
  for (const version of ["11.18.0", "11.24.0", "12.0.0", "11.28.10\n"]) {
    assert.throws(() => assertPackageManagerVersion(version));
  }
  const inputs = new Map(
    BOOTSTRAP_INPUTS.map((path) => [path, git("show", binding.baseSHA + ":" + path)]),
  );
  const entries = [...inputs].map(([path, bytes]) => leaf(path, bytes));
  assertBootstrapInputs(verified(rawTree(entries), sourceSHA), inputs);
  for (const path of BOOTSTRAP_INPUTS) {
    const altered = entries.map((entry) =>
      entry.path === path ? leaf(path, Buffer.from("Changed")) : entry,
    );
    assert.throws(() => assertBootstrapInputs(verified(rawTree(altered), sourceSHA), inputs));
  }
  assert.throws(() =>
    assertBootstrapInputs(
      verified(rawTree([...entries, leaf(".pnpmfile.cjs", Buffer.from("hook"))]), sourceSHA),
      inputs,
    ),
  );
});
void test("frozen V18/V15/V4 and physical driver bytes remain actual source-owned objects", () => {
  for (const [path, blob] of FROZEN_PREDECESSOR_IMAGES) {
    assert.equal(blobSHA(git("show", FROZEN_V18_SHA + ":" + path)), blob);
  }
  const listing = git("ls-tree", "-r", "-t", "-l", "-z", FROZEN_V18_SHA)
    .toString()
    .split("\0")
    .filter(Boolean)
    .map((line) => {
      const [metadata, path] = line.split("\t"),
        [mode, type, sha, size] = metadata!.trim().split(/\s+/u);
      return {
        path: path!,
        mode: mode!,
        type: type!,
        sha: sha!,
        ...(size === "-" ? {} : { size: Number(size) }),
      };
    });
  const sha = git("rev-parse", FROZEN_V18_SHA + "^{tree}")
    .toString()
    .trim();
  const tree = parseCompleteTree({ sha, truncated: false, tree: listing }, sha);
  assertPreservedSourceInputs(tree);
  const missing = { ...tree, entries: new Map(tree.entries) };
  missing.entries.delete("scripts/runtime-admission-source-successor-v18-evidence.ts");
  assert.throws(() => assertPreservedSourceInputs(missing));
});
void test("source-only coverage is a closed metadata inventory and ordinary PRs cannot change V19 code", async () => {
  assert.deepEqual(SOURCE_COVERAGE_PATHS, [
    "docs/engineering-quality-profile.json",
    "scripts/check-quality-scope.mjs",
    "scripts/check-quality-scope.test.mjs",
    "tsconfig.tooling.json",
    "toolchain.config.json",
  ]);
  const path = "scripts/runtime-admission-source-successor-v19.ts",
    before = rawTree([leaf(path, Buffer.from("Before"))]),
    after = rawTree([leaf(path, Buffer.from("After"))]);
  await assert.rejects(
    checkOrdinarySource(
      { baseTree: before, headTree: after },
      Buffer.from("{}"),
      Buffer.from(""),
      sourceSHA,
    ),
    /changes V19 authority/u,
  );
});
void test("PR linked identity projection ignores only updated_at observations", () => {
  const before = pull();
  assert.equal(
    authorizingPullSnapshot(before),
    authorizingPullSnapshot({ ...before, updated_at: "2026-12-03T02:31:00Z" }),
  );
  assert.notEqual(
    authorizingPullSnapshot(before),
    authorizingPullSnapshot({ ...before, commits: 5 }),
  );
});
void test("V19 caller pins the actual supplied source and remains inputless and namespace-specific", () => {
  const bytes = callerWorkflowBytes(sourceSHA);
  assertCallerWorkflow(bytes, sourceSHA);
  assert.throws(() => assertCallerWorkflow(bytes, headSHA));
  const workflow = mapping(JSON.parse(bytes.toString()) as unknown);
  assert.equal(
    mapping(mapping(workflow.jobs).source).uses,
    `${REPOSITORY}/${SOURCE_WORKFLOW}@${sourceSHA}`,
  );
  assert.equal(mapping(mapping(workflow.jobs).source).with, undefined);
});
void test("V19 provider refuses a foreign source identity and publishes only its own context", async () => {
  await assert.rejects(
    executionFromEnvironment(
      {
        get: async () => {
          throw Error("unexpected IO");
        },
      },
      { GITHUB_REPOSITORY: "foreign" },
      { repository },
    ),
    assert.AssertionError,
  );
  const requests: { url: string; init: RequestInit }[] = [];
  const api = createProvider("synthetic-test-token", {
    fetch: async (url, init) => {
      requests.push({ url, init });
      return Response.json({ accepted: true });
    },
    now: () => 0,
    sleep: async () => {
      throw Error("No wait expected");
    },
    report: () => null,
  });
  await api.postStatus(headSHA, {
    context: SOURCE_CONTEXT,
    state: "pending",
    description: "test",
    target_url: "https://example.invalid/test",
  });
  assert.equal(requests.length, 1);
  const statusBody = requests[0]!.init.body;
  assert.ok(typeof statusBody === "string");
  assert.equal(mapping(JSON.parse(statusBody) as unknown).context, SOURCE_CONTEXT);
  assert.throws(() =>
    api.postStatus(headSHA, {
      context: PREDECESSOR_CONTEXT,
      state: "pending",
      description: "test",
      target_url: "https://example.invalid/test",
    }),
  );
});
void test("V19 workflows retain exact bootstrap order, original suite and preparation runtime lanes", async () => {
  const workflow = mapping(
    parseYaml(await readFile(new URL("../" + SOURCE_WORKFLOW, import.meta.url), "utf8")) as unknown,
  );
  for (const job of Object.values(mapping(workflow.jobs)).map(mapping)) {
    const steps = array(job.steps).map(mapping);
    const preflight = steps.findIndex(
      (step) =>
        step.run === "node scripts/runtime-admission-source-successor-v19-provider.ts preflight",
    );
    const setup = steps.findIndex((step) => String(step.uses).startsWith("pnpm/action-setup@"));
    const bootstrap = steps.findIndex(
      (step) =>
        step.run === "node scripts/runtime-admission-source-successor-v19-provider.ts bootstrap",
    );
    const install = steps.findIndex((step) => String(step.run).startsWith("pnpm install"));
    assert.ok(preflight >= 0 && setup > preflight && bootstrap > setup && install > bootstrap);
  }
  const preparation = mapping(
    parseYaml(
      await readFile(
        new URL(
          "../.github/workflows/runtime-admission-source-successor-v19-full-preparation.yml",
          import.meta.url,
        ),
        "utf8",
      ),
    ) as unknown,
  );
  assert.deepEqual(preparation.permissions, { contents: "read" });
  const job = mapping(mapping(preparation.jobs).native);
  assert.deepEqual(mapping(mapping(job.strategy).matrix)["node-version"], ["26.11.1", "24.21.0"]);
  assert.ok(
    array(job.steps)
      .map(mapping)
      .some((step) => step.run === "pnpm check"),
  );
  const config = mapping(
    JSON.parse(
      await readFile(new URL("../tsconfig.tooling.json", import.meta.url), "utf8"),
    ) as unknown,
  );
  for (const sourcePath of SOURCE_INPUTS.filter((candidate) => candidate.endsWith(".ts"))) {
    assert.ok(array(config.include).includes(sourcePath));
  }
});

void test("source carries every fixed C1/C2/C3 image with no metadata-shaped exemption", async () => {
  const entries = binding.changes.map((image) => imageEntry(image.path, image.after));
  assertInstallerSourceImages(verified(rawTree(entries), sourceSHA));
  for (const image of binding.changes) {
    const bytes = await readFile(new URL("../" + image.path, import.meta.url));
    assert.equal(blobSHA(bytes), image.after.blob, image.path);
    const missing = entries.filter((entry) => entry.path !== image.path);
    assert.throws(
      () => assertInstallerSourceImages(verified(rawTree(missing), sourceSHA)),
      image.path,
    );
  }
});

void test("V19 provider binds exact source refs, locks, blobs, installer chain and final authority rereads", async () => {
  const value = fixture(),
    blobs = new Map<string, Buffer>();
  const remember = (bytes: Buffer): GitEntry => {
    blobs.set(blobSHA(bytes), bytes);
    return leaf("unused", bytes);
  };
  const basic = [
    "package.json",
    "pnpm-lock.yaml",
    ".github/workflows/docs-admission-evidence.yml",
  ].map((path) => {
    const bytes = git("show", binding.baseSHA + ":" + path);
    remember(bytes);
    return leaf(path, bytes);
  });
  remember(value.callerBytes);
  const base = rawTree([...value.base.entries.values(), ...basic]),
    head = rawTree([...value.head.entries.values(), ...basic]),
    prefix = rawTree(head.tree.filter((entry) => entry.path !== CALLER_WORKFLOW));
  const sourceEntries = FROZEN_PREDECESSOR_IMAGES.map(([path]) =>
    leaf(path, git("show", FROZEN_V18_SHA + ":" + path)),
  );
  // Bring the full preserved owner closure into the fixture; new fixed source images override only their own paths.
  const original = git("ls-tree", "-r", "-l", "-z", FROZEN_V18_SHA)
    .toString()
    .split("\0")
    .filter(Boolean)
    .map((line) => {
      const [metadata, path] = line.split("\t"),
        [mode, type, sha, size] = metadata!.trim().split(/\s+/u);
      return { path: path!, mode: mode!, type: type!, sha: sha!, size: Number(size) };
    });
  const source = rawTree([
    ...original.filter((entry) => !binding.changes.some((image) => image.path === entry.path)),
    ...sourceEntries,
    ...binding.changes.map((image) => imageEntry(image.path, image.after)),
  ]);
  const trees = new Map([
      [source.sha, source],
      [base.sha, base],
      [head.sha, head],
      [prefix.sha, prefix],
    ]),
    revisions = new Map([
      [sourceSHA, source.sha],
      [binding.baseSHA, base.sha],
      [headSHA, head.sha],
      [binding.integrationCorrectionCommitSHA, prefix.sha],
    ]);
  const execution: Execution = {
    repository: REPOSITORY,
    sourceRef: SOURCE_REF,
    sourceSHA,
    workflowPath: SOURCE_WORKFLOW,
    runId: 12345,
    runAttempt: 1,
    callerWorkflowSHA: sourceSHA,
    callerWorkflowRef: `${REPOSITORY}/${SOURCE_WORKFLOW}@${SOURCE_REF}`,
    mode: "push",
    event: "push",
    pullRequest: 524,
    targetBaseSHA: binding.baseSHA,
    targetHeadSHA: headSHA,
  };
  const previous = new Map([
    [SOURCE_REF.slice("refs/heads/".length), sourceSHA],
    ["governance/runtime-admission-source-successor-v18", FROZEN_V18_SHA],
    [
      "governance/runtime-admission-source-successor-v15",
      "7a9a6797f9dbb33a313e4e6b9d4558bf376655b3",
    ],
    [
      "governance/runtime-admission-source-successor-v4",
      "72fa7a8af02e9ba7904c912f0bbb457254381002",
    ],
  ]);
  const locks = [...previous.keys()].map((name, index) => ({
    id: [123, 28615143, 28593616, 28123607][index]!,
    source: REPOSITORY,
    source_type: "Repository",
    target: "branch",
    enforcement: "active",
    conditions: { ref_name: { include: ["refs/heads/" + name], exclude: [] } },
    bypass_actors: [],
    current_user_can_bypass: "never",
    rules: [{ type: "deletion" }, { type: "non_fast_forward" }, { type: "update" }],
  }));
  const protection = protections();
  const main = { ...protection.main, current_user_can_bypass: "never" },
    identity = { ...protection.identity, current_user_can_bypass: "never" };
  const person = { name: "iliya", email: "iliyazelenkog@gmail.com", date: "2026-12-03T02:22:31Z" };
  const commits = [
    binding.firstCommitSHA,
    binding.correctionCommitSHA,
    binding.integrationCorrectionCommitSHA,
    headSHA,
  ].map((sha, index) => ({
    sha,
    parents: [
      {
        sha:
          index === 0
            ? binding.baseSHA
            : [
                binding.firstCommitSHA,
                binding.correctionCommitSHA,
                binding.integrationCorrectionCommitSHA,
              ][index - 1]!,
      },
    ],
    author: actor,
    committer: actor,
    commit: { author: person, committer: person },
  }));
  let frozenV18Drift = false,
    blobDrift = false;
  const api = {
    get: (path: string): Promise<unknown> => {
      const route = path.replace(`repos/${REPOSITORY}/`, "");
      if (path === `repos/${REPOSITORY}`) {
        return Promise.resolve(repository);
      }
      if (route.startsWith("git/commits/")) {
        return Promise.resolve({
          sha: route.slice(12),
          tree: { sha: revisions.get(route.slice(12)) },
        });
      }
      if (route.startsWith("git/trees/")) {
        return Promise.resolve(trees.get(route.slice(10).split("?")[0]!));
      }
      if (route.startsWith("git/blobs/")) {
        const sha = route.slice(10),
          bytes = blobs.get(sha)!;
        return Promise.resolve({
          sha,
          size: bytes.length,
          encoding: "base64",
          content: (blobDrift ? Buffer.from("wrong bytes") : bytes).toString("base64"),
        });
      }
      if (route === "branches/main") {
        return Promise.resolve(value.defaultBranch);
      }
      if (route.startsWith("branches/")) {
        const name = decodeURIComponent(route.slice(9));
        return Promise.resolve({
          name,
          protected: true,
          commit: { sha: frozenV18Drift && name.endsWith("-v18") ? headSHA : previous.get(name) },
        });
      }
      if (route.startsWith("actions/runs/")) {
        return Promise.resolve({
          id: execution.runId,
          run_attempt: 1,
          event: "push",
          path: SOURCE_WORKFLOW,
          head_sha: sourceSHA,
          head_branch: SOURCE_REF.slice(11),
          actor,
          repository,
        });
      }
      if (route.startsWith("rulesets?")) {
        return Promise.resolve(locks.map((lock) => ({ id: lock.id })));
      }
      if (route.startsWith("rulesets/")) {
        const id = Number(route.slice(9));
        return Promise.resolve(
          id === main.id
            ? main
            : id === identity.id
              ? identity
              : locks.find((lock) => lock.id === id),
        );
      }
      if (route === "pulls/524") {
        return Promise.resolve(value.pull);
      }
      if (route.startsWith("pulls/524/commits?")) {
        return Promise.resolve(commits);
      }
      if (route.startsWith("pulls/524/files?")) {
        return Promise.resolve(value.files);
      }
      if (route.startsWith("pulls?")) {
        return Promise.resolve([value.pull]);
      }
      return Promise.reject(new Error("Unexpected fixture route: " + route));
    },
  };
  const bound = await collectSource(api, execution);
  assert.equal((await verifySourceDecision(api, bound)).result, "exact-reviewed-installer");
  frozenV18Drift = true;
  await assert.rejects(bound.recheck(), /Frozen V18 source changed/u);
  frozenV18Drift = false;
  blobDrift = true;
  await assert.rejects(collectSource(api, execution), /Git blob content\/length mismatch/u);
});
