import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import {
  parseCompleteTree,
  LEGACY_INPUTS,
  type GitEntry,
} from "./runtime-admission-source-successor-v4.ts";
import {
  REPOSITORY,
  REPOSITORY_ID,
  OWNER,
  SOURCE_CONTEXT,
  PREDECESSOR_CONTEXT,
  EVIDENCE_CONTEXT,
  SOURCE_REF,
  SOURCE_WORKFLOW,
  CALLER_WORKFLOW,
  CANARY_WORKFLOW,
  SOURCE_INPUTS,
  FIXED_INSTALLER_PATHS,
  INSTALLER_PATHS,
  FROZEN_PREDECESSOR_IMAGES,
  FROZEN_V18_SHA,
  FROZEN_V19_SHA,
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
  assertPreservedV19Protection,
  assertInstallerPrefix,
  assertNativeWorkflowImage,
  assertPreservedSourceInputs,
  assertBootstrapInputs,
  assertPackageManagerVersion,
  authorizingPullSnapshot,
  checkOrdinarySource,
  type InstallationSnapshot,
} from "./runtime-admission-source-successor-v20.ts";
import {
  executionFromEnvironment,
  createProvider,
  collectSource,
  verifySourceDecision,
  type Execution,
  type CollectedSource,
} from "./runtime-admission-source-successor-v20-provider.ts";
import { BOOTSTRAP_INPUTS } from "./runtime-admission-source-successor-v14.ts";
import { FROZEN_PREDECESSOR_IMAGES as FROZEN_V18_DRIVER_IMAGES } from "./runtime-admission-source-successor-v19.ts";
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
  commits: 6,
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

import {
  FULL_CHECK_PREFIX,
  FROZEN_V19_TEST,
  partitionSource20Tests,
  assertFullCheckRecipe,
  assertFrozenV19DependencyControl,
} from "./runtime-admission-source-successor-v20-tests.ts";
function actualTree(revision: string) {
  const entries = git("ls-tree", "-r", "-t", "-l", "-z", revision)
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
  const sha = git("rev-parse", revision + "^{tree}")
    .toString()
    .trim();
  return { ...parseCompleteTree({ sha, truncated: false, tree: entries }, sha), revision };
}
const person = (name = "iliya") => ({
  name,
  email: "iliyazelenkog@gmail.com",
  date: "2026-12-03T16:00:00Z",
});
function history() {
  return [
    { sha: binding.historicalCommitSHA, parents: [{ sha: binding.historicalParentSHA }] },
    {
      sha: binding.integrationCommitSHA,
      parents: [{ sha: binding.historicalCommitSHA }, { sha: binding.baseSHA }],
    },
    { sha: binding.productCommitSHA, parents: [{ sha: binding.integrationCommitSHA }] },
    { sha: binding.proposalCommitSHA, parents: [{ sha: binding.productCommitSHA }] },
    { sha: binding.correctionCommitSHA, parents: [{ sha: binding.proposalCommitSHA }] },
    { sha: headSHA, parents: [{ sha: binding.correctionCommitSHA }] },
  ].map((commit, index) => ({
    ...commit,
    author: actor,
    committer: actor,
    commit: {
      author: person(index === 0 ? "Илия" : "iliya"),
      committer: person(index === 0 ? "Илия" : "iliya"),
    },
  }));
}
void test("actual PR498 binding has eleven complete fixed images and no future caller head", async () => {
  assert.equal(binding.pullRequest, 498);
  assert.equal(binding.pullId, 5556584658);
  assert.equal(FIXED_INSTALLER_PATHS.length, 11);
  assert.equal(INSTALLER_PATHS.length, 12);
  assert.equal(binding.proposalCommitSHA, "3fa667f970e99e3edf173a3f8881bf2a0d70fcfb");
  assert.equal(binding.correctionCommitSHA, "42f421747387d12e9ad1c4758ee5d5dfbda9cb30");
  assert.throws(() => requireInstallationBinding(null));
  assert.throws(() => requireInstallationBinding({ ...binding, pullRequest: 524 }));
  for (const image of binding.changes) {
    assert.equal(
      blobSHA(git("show", binding.correctionCommitSHA + ":" + image.path)),
      image.after.blob,
    );
    assert.equal(
      blobSHA(await readFile(new URL("../" + image.path, import.meta.url))),
      image.after.blob,
    );
  }
});
void test("installer rejects changed target, fixed image, hidden leaf and caller bytes", () => {
  const value = fixture();
  assert.equal(assertInstaller(value, sourceSHA), headSHA);
  for (const update of [
    { number: 524 },
    { id: 5618603663 },
    { draft: true },
    { commits: 4 },
    { changed_files: 13 },
  ]) {
    assert.throws(() =>
      assertInstaller({ ...value, pull: { ...mapping(value.pull), ...update } }, sourceSHA),
    );
  }
  for (const image of binding.changes) {
    const changed = verified(
      rawTree(
        [...value.head.entries.values()].map((entry) =>
          entry.path === image.path ? leaf(image.path, Buffer.from("drift")) : entry,
        ),
      ),
      headSHA,
    );
    assert.throws(() => assertInstaller({ ...value, head: changed }, sourceSHA));
  }
  assert.throws(
    () =>
      assertInstaller(
        {
          ...value,
          head: verified(
            rawTree([...value.head.entries.values(), leaf("extra.ts", Buffer.from("extra"))]),
            headSHA,
          ),
        },
        sourceSHA,
      ),
    /undeclared Git leaf/u,
  );
  assert.throws(() =>
    assertInstaller(
      { ...value, callerBytes: Buffer.concat([value.callerBytes, Buffer.from(" ")]) },
      sourceSHA,
    ),
  );
});
void test("complete real H/I/D/P/R/F history preserves ordered two-parent merge and raw identities", () => {
  assertInstallerCommitChain(history(), binding.baseSHA, headSHA);
  const mutations = [
    (rows: ReturnType<typeof history>) => {
      rows[1]!.parents.reverse();
    },
    (rows: ReturnType<typeof history>) => {
      rows[0]!.parents = [{ sha: binding.baseSHA }];
    },
    (rows: ReturnType<typeof history>) => {
      rows[2]!.commit.author.name = "Илия";
    },
    (rows: ReturnType<typeof history>) => {
      rows[0]!.commit.committer.name = "iliya";
    },
    (rows: ReturnType<typeof history>) => {
      rows[4]!.parents = [{ sha: binding.productCommitSHA }];
    },
    (rows: ReturnType<typeof history>) => {
      rows[1]!.committer = { ...actor, id: 1 };
    },
  ];
  for (const change of mutations) {
    const rows = history();
    change(rows);
    assert.throws(() => assertInstallerCommitChain(rows, binding.baseSHA, headSHA));
  }
  assert.throws(() => assertInstallerCommitChain(history().slice(1), binding.baseSHA, headSHA));
  assert.throws(() =>
    assertInstallerCommitChain([...history(), history()[4]!], binding.baseSHA, headSHA),
  );
  const reordered = history();
  [reordered[2], reordered[3]] = [reordered[3]!, reordered[2]!];
  assert.throws(() => assertInstallerCommitChain(reordered, binding.baseSHA, headSHA));
});
void test("real neutral integration and exact D/P/R trees are fixed; final F is caller-only child R", () => {
  const base = actualTree(binding.baseSHA),
    integration = actualTree(binding.integrationCommitSHA),
    product = actualTree(binding.productCommitSHA),
    proposal = actualTree(binding.proposalCommitSHA),
    correction = actualTree(binding.correctionCommitSHA);
  assertInstallerPrefix(base, integration, product, proposal, correction);
  assert.throws(() =>
    assertInstallerPrefix(
      base,
      { ...integration, sha: product.sha },
      product,
      proposal,
      correction,
    ),
  );
  assert.throws(() =>
    assertInstallerPrefix(
      base,
      integration,
      { ...product, sha: proposal.sha },
      proposal,
      correction,
    ),
  );
  assert.throws(() =>
    assertInstallerPrefix(base, integration, product, proposal, {
      ...correction,
      sha: proposal.sha,
    }),
  );
  const head = verified(
    rawTree([
      ...correction.entries.values(),
      leaf(CALLER_WORKFLOW, callerWorkflowBytes(sourceSHA)),
    ]),
    headSHA,
  );
  assertCallerAddition(correction, head, sourceSHA);
  assert.throws(() => assertCallerAddition(proposal, head, sourceSHA));
  const altered = verified(
    rawTree([...head.entries.values(), leaf("hidden", Buffer.from("extra"))]),
    headSHA,
  );
  assert.throws(() => assertCallerAddition(correction, altered, sourceSHA), /another leaf/u);
});
void test("native image authentication admits exactly before-M and after-D with sizes and modes", () => {
  assert.equal(assertNativeWorkflowImage(actualTree(binding.baseSHA)), "before");
  const after = actualTree(binding.proposalCommitSHA);
  assert.equal(assertNativeWorkflowImage(after), "after");
  for (const changes of [{ sha: "f".repeat(40) }, { mode: "100755" }, { size: 1 }]) {
    const bad = { ...after, entries: new Map(after.entries) };
    const old = bad.entries.get(".github/workflows/docs-admission-evidence.yml")!;
    bad.entries.set(old.path, { ...old, ...changes });
    assert.throws(() => assertNativeWorkflowImage(bad));
  }
});
void test("only initial5 joint6 bridge4 final5 are valid and final update never restores V19", () => {
  const original = protections();
  assertMainProtection(original.main, original.identity);
  let state = planProtectionTransition(original.main, original.identity, "add");
  assert.equal(contexts(state.main).length, 6);
  state = planProtectionTransition(state.main, state.identity, "bridge");
  assert.equal(contexts(state.main).length, 4);
  assert.throws(() => planProtectionTransition(state.main, state.identity, "add"));
  state = planProtectionTransition(state.main, state.identity, "finalize");
  assert.equal(contexts(state.main).length, 5);
  assert.ok(!contexts(state.main).includes(PREDECESSOR_CONTEXT));
  assert.ok(contexts(state.main).includes(EVIDENCE_CONTEXT));
  assert.deepEqual(state.identity, original.identity);
  assert.deepEqual(withoutStatus(state.main), withoutStatus(original.main));
  const missing = structuredClone(original.main);
  mapping(statusParameters(missing)).required_status_checks = [];
  assert.throws(() => assertMainProtection(missing, original.identity));
});
void test("dedicated S20 lock and preserved V19/V18 identities remain distinct", () => {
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
  const old = {
    ...lock,
    id: 28647908,
    conditions: {
      ref_name: {
        include: ["refs/heads/governance/runtime-admission-source-successor-v19"],
        exclude: [],
      },
    },
  };
  assert.equal(assertSourceLock([lock, old]), 123);
  assert.equal(assertPreservedV19Protection([lock, old]), 28647908);
  assert.throws(() => assertSourceLock([old]));
  assert.throws(() => assertSourceLock([{ ...lock, bypass_actors: [OWNER] }]));
  assert.throws(() => assertSourceLock([lock, lock]));
});
void test("frozen V19 and older bytes remain exact while actual source carries every exact R prefix image", async () => {
  const source = actualTree(FROZEN_V19_SHA),
    entries = new Map(source.entries);
  for (const [path, blob] of FROZEN_PREDECESSOR_IMAGES) {
    const bytes = await readFile(new URL("../" + path, import.meta.url));
    assert.equal(blobSHA(bytes), blob);
    entries.set(path, leaf(path, bytes));
  }
  assertPreservedSourceInputs(verified(rawTree([...entries.values()]), sourceSHA));
  const images: GitEntry[] = [];
  for (const image of binding.changes) {
    const bytes = await readFile(new URL("../" + image.path, import.meta.url));
    assert.equal(blobSHA(bytes), image.after.blob);
    images.push(leaf(image.path, bytes));
  }
  assertInstallerSourceImages(verified(rawTree(images), sourceSHA));
  assert.throws(() => assertInstallerSourceImages(verified(rawTree(images.slice(1)), sourceSHA)));
});
void test("bootstrap controls, exact current manager and hook exclusions remain effective", () => {
  assertPackageManagerVersion("11.28.10");
  assert.throws(() => assertPackageManagerVersion("11.20.0"));
  const inputs = new Map(
    BOOTSTRAP_INPUTS.map((path) => [path, git("show", binding.baseSHA + ":" + path)]),
  );
  const entries = [...inputs].map(([path, bytes]) => leaf(path, bytes));
  assertBootstrapInputs(verified(rawTree(entries), sourceSHA), inputs);
  assert.throws(() =>
    assertBootstrapInputs(
      verified(rawTree([...entries, leaf(".pnpmfile.cjs", Buffer.from("hook"))]), sourceSHA),
      inputs,
    ),
  );
});
void test("ordinary heads cannot change S20 authority and PR observations do not rewrite identity", async () => {
  const path = SOURCE_INPUTS[0]!,
    base = rawTree([leaf(path, Buffer.from("before"))]),
    head = rawTree([leaf(path, Buffer.from("after"))]);
  await assert.rejects(
    checkOrdinarySource(
      { baseTree: base, headTree: head },
      Buffer.from("{}"),
      Buffer.from(""),
      sourceSHA,
    ),
    /changes V20 authority/u,
  );
  assert.equal(
    authorizingPullSnapshot(pull()),
    authorizingPullSnapshot({ ...pull(), updated_at: "2026-12-04T00:00:00Z" }),
  );
  assert.notEqual(
    authorizingPullSnapshot(pull()),
    authorizingPullSnapshot({ ...pull(), commits: 4 }),
  );
});
void test("canonical caller is inputless and source-specific; provider publishes only S20", async () => {
  const bytes = callerWorkflowBytes(sourceSHA);
  assertCallerWorkflow(bytes, sourceSHA);
  assert.throws(() => assertCallerWorkflow(bytes, headSHA));
  const workflow = mapping(JSON.parse(bytes.toString()) as unknown);
  assert.equal(mapping(mapping(workflow.jobs).source).with, undefined);
  const requests: RequestInit[] = [];
  const api = createProvider("fixture-token", {
    fetch: async (_url, init) => {
      requests.push(init);
      return Response.json({ ok: true });
    },
    now: () => 0,
    sleep: async () => {
      throw Error("unexpected wait");
    },
    report: () => null,
  });
  await api.postStatus(headSHA, {
    context: SOURCE_CONTEXT,
    state: "pending",
    description: "test",
    target_url: "https://example.invalid",
  });
  assert.equal(requests.length, 1);
  assert.throws(() =>
    api.postStatus(headSHA, {
      context: PREDECESSOR_CONTEXT,
      state: "success",
      description: "test",
      target_url: "https://example.invalid",
    }),
  );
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
  );
});
void test("full S20 route preserves exact gate prefix and complete before/after test roster", async () => {
  const manifest: unknown = JSON.parse(
    await readFile(new URL("../package.json", import.meta.url), "utf8"),
  );
  assertFullCheckRecipe(manifest);
  assert.equal(FULL_CHECK_PREFIX.length, 10);
  const modified = structuredClone(mapping(manifest));
  mapping(modified.scripts).check = "pnpm quality:lint";
  assert.throws(() => assertFullCheckRecipe(modified));
  const files = [
    "scripts/check-docs-source-successor-v1.test.mts",
    "scripts/runtime-admission-source-successor-v14.test.ts",
    "scripts/runtime-admission-source-successor-v4.test.ts",
    FROZEN_V19_TEST,
    "scripts/runtime-admission-source-successor-v20.test.ts",
    "tools/feature-module-standard/check.test.mjs",
  ];
  const { before, after } = partitionSource20Tests(files);
  assert.ok(before.current.includes(FROZEN_V19_TEST));
  assert.deepEqual(after.frozenV19, [FROZEN_V19_TEST]);
  assert.ok(!after.current.includes(FROZEN_V19_TEST));
  assert.equal(
    after.current.length +
      after.historical.length +
      after.frozenV4.length +
      after.frozenV14.length +
      after.frozenV19.length,
    files.length,
  );
  assert.throws(() => partitionSource20Tests(files.slice(1)));
  for (const path of BOOTSTRAP_INPUTS) {
    const exact = git("show", FROZEN_V19_SHA + ":" + path);
    assertFrozenV19DependencyControl(path, exact, exact);
    assert.throws(() =>
      assertFrozenV19DependencyControl(path, Buffer.concat([exact, Buffer.from("drift")]), exact),
    );
  }
});
void test("callee and preparation keep full source-owned route and hook-free runtime order", async () => {
  const workflow = mapping(
    parseYaml(await readFile(new URL("../" + SOURCE_WORKFLOW, import.meta.url), "utf8")) as unknown,
  );
  for (const job of Object.values(mapping(workflow.jobs)).map(mapping)) {
    const steps = array(job.steps).map(mapping),
      preflight = steps.findIndex(
        (step) =>
          step.run === "node scripts/runtime-admission-source-successor-v20-provider.ts preflight",
      ),
      setup = steps.findIndex((step) => String(step.uses).startsWith("pnpm/action-setup@")),
      bootstrap = steps.findIndex(
        (step) =>
          step.run === "node scripts/runtime-admission-source-successor-v20-provider.ts bootstrap",
      ),
      install = steps.findIndex((step) => String(step.run).startsWith("pnpm install"));
    assert.ok(preflight >= 0 && setup > preflight && bootstrap > setup && install > bootstrap);
    const nodeSteps = steps.filter((step) => String(step.uses).startsWith("actions/setup-node@"));
    assert.equal(nodeSteps.length, 1);
    assert.equal(mapping(nodeSteps[0]!.with)["node-version"], "26.11.1");
    assert.equal(mapping(steps[setup]!.with).version, "11.28.10");
  }
  const preparation = mapping(
      parseYaml(
        await readFile(
          new URL(
            "../.github/workflows/runtime-admission-source-successor-v20-full-preparation.yml",
            import.meta.url,
          ),
          "utf8",
        ),
      ) as unknown,
    ),
    job = mapping(mapping(preparation.jobs).native);
  assert.deepEqual(mapping(mapping(job.strategy).matrix)["node-version"], ["26.11.1", "24.21.0"]);
  assert.ok(
    array(job.steps)
      .map(mapping)
      .some((step) => step.run === "node scripts/runtime-admission-source-successor-v20-tests.ts"),
  );
});
void test("provider authenticates H/I/D/P/R, both native blobs and original refs/locks without native-success relabeling", async () => {
  const base = actualTree(binding.baseSHA),
    integration = actualTree(binding.integrationCommitSHA),
    product = actualTree(binding.productCommitSHA),
    proposal = actualTree(binding.proposalCommitSHA),
    correction = actualTree(binding.correctionCommitSHA);
  const caller = callerWorkflowBytes(sourceSHA),
    head = verified(
      rawTree([...correction.entries.values(), leaf(CALLER_WORKFLOW, caller)]),
      headSHA,
    );
  const retained = actualTree(FROZEN_V19_SHA),
    sourceLeaves = new Map([...retained.entries, ...correction.entries]);
  for (const [path] of FROZEN_V18_DRIVER_IMAGES) {
    sourceLeaves.set(path, leaf(path, git("show", FROZEN_V19_SHA + ":" + path)));
  }
  for (const path of SOURCE_INPUTS) {
    const bytes = await readFile(new URL("../" + path, import.meta.url));
    sourceLeaves.set(path, leaf(path, bytes));
  }
  const source = verified(rawTree([...sourceLeaves.values()]), sourceSHA);
  const byRevision = new Map(
    [base, integration, product, proposal, correction, head, source].map((tree) => [
      tree.revision,
      tree,
    ]),
  );
  const byTree = new Map([...byRevision.values()].map((tree) => [tree.sha, tree]));
  const blobs = new Map<string, Buffer>();
  for (const rev of [binding.baseSHA, binding.correctionCommitSHA]) {
    for (const path of [
      "package.json",
      "pnpm-lock.yaml",
      ".github/workflows/docs-admission-evidence.yml",
    ]) {
      const bytes = git("show", rev + ":" + path);
      blobs.set(blobSHA(bytes), bytes);
    }
  }
  blobs.set(blobSHA(caller), caller);
  const value = {
    pull: pull(),
    repository,
    defaultBranch: { name: "main", protected: true, commit: { sha: binding.baseSHA } },
    base,
    head,
    files: [
      ...binding.changes.map((image) => ({
        filename: image.path,
        status: image.before === null ? "added" : "modified",
        sha: image.after.blob,
      })),
      { filename: CALLER_WORKFLOW, status: "added", sha: blobSHA(caller) },
    ],
    callerBytes: caller,
  };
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
    pullRequest: 498,
    targetBaseSHA: binding.baseSHA,
    targetHeadSHA: headSHA,
  };
  const previous = new Map([
    [SOURCE_REF.slice(11), sourceSHA],
    ["governance/runtime-admission-source-successor-v19", FROZEN_V19_SHA],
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
    id: [123, 28647908, 28615143, 28593616, 28123607][index]!,
    source: REPOSITORY,
    source_type: "Repository",
    target: "branch",
    enforcement: "active",
    conditions: { ref_name: { include: ["refs/heads/" + name], exclude: [] } },
    bypass_actors: [],
    current_user_can_bypass: "never",
    rules: [{ type: "deletion" }, { type: "non_fast_forward" }, { type: "update" }],
  }));
  const protection = protections(),
    main = { ...protection.main, current_user_can_bypass: "never" },
    identity = { ...protection.identity, current_user_can_bypass: "never" };
  let frozenV19Drift = false,
    blobDrift = false,
    mainDrift = false,
    prefixDrift = false;
  const api = {
    get: async (path: string): Promise<unknown> => {
      const route = path.replace(`repos/${REPOSITORY}/`, "");
      if (path === `repos/${REPOSITORY}`) {
        return repository;
      }
      if (route.startsWith("git/commits/")) {
        const revision = route.slice(12);
        return {
          sha: revision,
          tree: {
            sha:
              prefixDrift && revision === binding.integrationCommitSHA
                ? product.sha
                : byRevision.get(revision)?.sha,
          },
        };
      }
      if (route.startsWith("git/trees/")) {
        const tree = byTree.get(route.slice(10).split("?")[0]!);
        assert.ok(tree);
        return { sha: tree.sha, truncated: false, tree: [...tree.entries.values()] };
      }
      if (route.startsWith("git/blobs/")) {
        const sha = route.slice(10),
          bytes = blobs.get(sha);
        assert.ok(bytes);
        return {
          sha,
          size: bytes.length,
          encoding: "base64",
          content: (blobDrift ? Buffer.from("drift") : bytes).toString("base64"),
        };
      }
      if (route === "branches/main") {
        return { ...value.defaultBranch, commit: { sha: mainDrift ? headSHA : binding.baseSHA } };
      }
      if (route.startsWith("branches/")) {
        const name = decodeURIComponent(route.slice(9));
        return {
          name,
          protected: true,
          commit: { sha: frozenV19Drift && name.endsWith("-v19") ? headSHA : previous.get(name) },
        };
      }
      if (route.startsWith("actions/runs/")) {
        return {
          id: execution.runId,
          run_attempt: 1,
          event: "push",
          path: SOURCE_WORKFLOW,
          head_sha: sourceSHA,
          head_branch: SOURCE_REF.slice(11),
          actor,
          repository,
        };
      }
      if (route.startsWith("rulesets?")) {
        return locks.map((lock) => ({ id: lock.id }));
      }
      if (route.startsWith("rulesets/")) {
        const id = Number(route.slice(9));
        return id === main.id
          ? main
          : id === identity.id
            ? identity
            : locks.find((lock) => lock.id === id);
      }
      if (route === "pulls/498") {
        return value.pull;
      }
      if (route.startsWith("pulls/498/commits?")) {
        return history();
      }
      if (route.startsWith("pulls/498/files?")) {
        return value.files;
      }
      if (route.startsWith("pulls?")) {
        return [value.pull];
      }
      throw Error("Unexpected route: " + route);
    },
  };
  const bound = await collectSource(api, execution),
    decision = await verifySourceDecision(api, bound);
  assert.equal(decision.result, "exact-reviewed-installer-native-not-claimed");
  frozenV19Drift = true;
  await assert.rejects(bound.recheck(), /Frozen V19 source changed/u);
  frozenV19Drift = false;
  mainDrift = true;
  await assert.rejects(bound.recheck(), /Current protected main moved/u);
  mainDrift = false;
  blobDrift = true;
  await assert.rejects(collectSource(api, execution), /Git blob content\/length mismatch/u);
  blobDrift = false;
  prefixDrift = true;
  await assert.rejects(collectSource(api, execution), /tree-neutral/u);
});

import {
  NativeEvidenceRefused,
  verifyNativeEvidence,
  type EvidenceTarget,
} from "./runtime-admission-source-successor-v18-evidence.ts";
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
  const revision = binding.correctionCommitSHA;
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
function nativeFixture() {
  const target: EvidenceTarget = {
    pullRequest: 498,
    pullId: binding.pullId,
    baseSHA: binding.correctionCommitSHA,
    headSHA,
    headRef: binding.headRef,
  };
  const pr = pull();
  pr.base.sha = target.baseSHA;
  pr.head.sha = target.headSHA;
  pr.head.ref = target.headRef;
  const run: Record<string, unknown> = {
    id: 1000,
    workflow_id: 42,
    repository,
    head_repository: repository,
    path: ".github/workflows/docs-admission-evidence.yml",
    event: "pull_request_target",
    head_sha: target.headSHA,
    head_branch: target.headRef,
    run_attempt: 1,
    pull_requests: [pr],
    created_at: "2026-12-03T16:00:00Z",
    status: "completed",
    conclusion: "success",
  };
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
  let attemptCreatedAt = "2026-12-03T16:00:01Z";
  const api = {
    get: async (path: string): Promise<unknown> => {
      if (path.includes("/actions/runs?")) {
        return structuredClone({ total_count: 1, workflow_runs: [run] });
      }
      if (path.includes("/jobs?")) {
        return structuredClone({ total_count: 1, jobs: [job] });
      }
      return structuredClone(
        path.endsWith("/attempts/1") ? { ...run, created_at: attemptCreatedAt } : run,
      );
    },
  };
  return {
    target,
    run,
    job,
    api,
    moveAttempt: () => {
      attemptCreatedAt = "2026-12-03T16:00:02Z";
    },
  };
}
const instantWait = {
  budgetMs: 0,
  intervalMs: 1,
  now: () => 0,
  delay: async () => assert.fail("No live wait in fixture"),
};
function ordinaryBound(data: ReturnType<typeof ordinaryFixture>): CollectedSource {
  const actualPull = pull();
  actualPull.base.sha = data.evidence.baseSHA;
  actualPull.changed_files = 1;
  actualPull.commits = 1;
  const execution: Execution = {
    repository: REPOSITORY,
    sourceRef: SOURCE_REF,
    sourceSHA,
    workflowPath: SOURCE_WORKFLOW,
    runId: 100,
    runAttempt: 1,
    callerWorkflowSHA: data.evidence.baseSHA,
    callerWorkflowRef: `${REPOSITORY}/${CALLER_WORKFLOW}@refs/heads/main`,
    mode: "reusable",
    event: "pull_request_target",
    pullRequest: 498,
    targetBaseSHA: data.evidence.baseSHA,
    targetHeadSHA: headSHA,
  };
  return {
    execution: { ...execution, sourceTreeSHA: data.base.sha },
    sourceTree: verified(data.base, sourceSHA),
    evidence: data.evidence,
    installer: {
      ...fixture(),
      pull: actualPull,
      base: verified(data.base, data.evidence.baseSHA),
      head: verified(data.head, headSHA),
      files: data.evidence.files,
    },
    baseManifest: data.baseManifest,
    baseLock: data.baseLock,
    binding,
    semanticAuthority: { data: true },
    observations: {
      initialPRUpdatedAt: actualPull.updated_at,
      latestPRUpdatedAt: actualPull.updated_at,
    },
    recheck: async () => {},
  };
}
void test("ordinary S20 positive requires unmodified runtime owner AND genuine native witness; each negative refuses", async () => {
  const native = nativeFixture(),
    good = ordinaryFixture(),
    before = structuredClone(good.evidence);
  assert.equal(
    typeof (await checkOrdinarySource(good.evidence, good.baseManifest, good.baseLock, sourceSHA)),
    "string",
  );
  assert.deepEqual(good.evidence, before);
  const canary = ordinaryFixture(
    "README.md",
    Buffer.from("Canonical S20 canary companion\n"),
    true,
  );
  assert.equal(
    typeof (await checkOrdinarySource(
      canary.evidence,
      canary.baseManifest,
      canary.baseLock,
      sourceSHA,
    )),
    "string",
  );
  const decision = await verifySourceDecision(native.api, ordinaryBound(good), instantWait);
  assert.equal(typeof decision.digest, "string");
  await decision.recheck();
  const runtime = ordinaryFixture(
    "scripts/compiler-floor.ts",
    Buffer.concat([
      git("show", binding.proposalCommitSHA + ":scripts/compiler-floor.ts"),
      Buffer.from("\n// runtime-negative fixture\n"),
    ]),
  );
  await assert.rejects(
    verifySourceDecision(native.api, ordinaryBound(runtime), instantWait),
    /runtime-v19/u,
  );
  native.run.conclusion = "failure";
  native.job.conclusion = "failure";
  mapping(array(native.job.steps)[0]).conclusion = "failure";
  await assert.rejects(
    verifySourceDecision(native.api, ordinaryBound(good), instantWait),
    (error) =>
      error instanceof AggregateError &&
      error.errors.some(
        (cause: unknown) =>
          cause instanceof NativeEvidenceRefused && cause.kind === "semantic-refusal",
      ),
  );
});
void test("native original run and attempt timestamps remain independent bound observations", async () => {
  const native = nativeFixture(),
    proof = await verifyNativeEvidence(native.api, native.target, instantWait);
  assert.ok(proof.snapshot.includes("2026-12-03T16:00:00Z"));
  assert.ok(proof.snapshot.includes("2026-12-03T16:00:01Z"));
  await proof.recheck();
  native.moveAttempt();
  await assert.rejects(proof.recheck);
  native.run.run_attempt = 2;
  await assert.rejects(
    verifyNativeEvidence(native.api, native.target, instantWait),
    /original evidence/u,
  );
});
