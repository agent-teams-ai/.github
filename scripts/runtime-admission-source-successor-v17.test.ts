import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmod, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { parse, stringify } from "yaml";
import { checkDocsSourceSuccessor } from "./check-docs-source-successor-v1.mts";
import {
  ADR_PATH,
  CURRENT_RUNTIME_INPUTS,
  FROZEN_SOURCE_IMAGES,
  PREDECESSOR_CONTEXTS,
  FINITE_PRESERVED_ADMISSION_AUTHORITY,
  assertBootstrapConfiguration,
  assertBootstrapEnvironment,
  bootstrapGlobalConfigPath,
  BOOTSTRAP_INPUTS,
  preflightBootstrap,
  qualifyBootstrap,
  assertCanaryWorkflow,
  assertFiniteSourceGrant,
  canaryWorkflowBytes,
  assertCommitIdentity,
  assertCallerWorkflow,
  assertCurrentSuccessfulJobs,
  assertMainProtection,
  assertTargetBinding,
  assertPreviousSourceProtection,
  OWNER_MAIN_BYPASS,
  assertSourceTuple,
  assertFrozenSourceInputs,
  assertStagingProtection,
  CALLER_WORKFLOW,
  CANARY_REFS,
  CANARY_WORKFLOW,
  canaryWorkflowDefinition,
  PREVIOUS_SOURCE_REF,
  PREVIOUS_SOURCE_SHA,
  PREVIOUS_SOURCE_INPUTS,
  callerWorkflowDefinition,
  EVIDENCE_PATH,
  checkSourceSuccessor as checkCompositeSource,
  collectSourceEvidence,
  createGitHubReadApi,
  executorFromEnvironment,
  HOSTED_PROTECTION_OBSERVATION,
  parseCompleteTree,
  publishSourceSuccessor,
  planProtectionTransition,
  resolveExecutionTarget,
  SOURCE_CONTEXT,
  SOURCE_REF,
  SOURCE_WORKFLOW,
  TARGET,
  TARGET_TUPLE,
  TARGET_COMMIT_PARENTS,
  targetPullSnapshot,
} from "./runtime-admission-source-successor-v17.ts";
import type {
  GitHubReadApi,
  GitHubStatusApi,
  ProtectedExecutor,
  SourceVerificationContext,
} from "./runtime-admission-source-successor-v17.ts";
import {
  assertTargetCommitParents,
  REQUIRED_ATOMIC_PATHS,
} from "./runtime-admission-source-successor-v17-target.ts";
import { requireTargetBinding as requirePredecessorBinding } from "./runtime-admission-source-successor-v16-target.ts";
import {
  OrdinarySourceOwnersRefused,
  checkOrdinarySourceOwners,
  type AdmissionV1Snapshot,
} from "./runtime-admission-source-successor-v7-owners.ts";
const FINITE_ADDED_EVIDENCE_PATH = "docs/development/docs-b304-policy-transition-wip.md";

const git = (...args: string[]): Buffer =>
  execFileSync("git", args, {
    cwd: new URL("../", import.meta.url),
    maxBuffer: 16 * 1024 * 1024,
  });
type Entry = { path: string; mode: string; type: string; sha: string; size?: number };
type RawTree = { sha: string; truncated: boolean; tree: Entry[] };
type Changed = { filename: string; status: string; sha: string; previous_filename?: string };
type Blob = { sha: string; size: number; encoding: string; content: string };
const hash = (kind: string, bytes: Buffer): string =>
  createHash("sha1").update(`${kind} ${bytes.length}\0`).update(bytes).digest("hex");
function treeAt(revision: string): RawTree {
  return {
    sha: git("rev-parse", `${revision}^{tree}`).toString().trim(),
    truncated: false,
    tree: git("ls-tree", "-r", "-t", "-l", revision)
      .toString()
      .trimEnd()
      .split("\n")
      .map((line) => {
        const [metadata, path] = line.split("\t");
        assert.ok(metadata && path);
        const [mode, type, sha, size] = metadata.trim().split(/\s+/u);
        assert.ok(mode && type && sha);
        return { path, mode, type, sha, ...(size === "-" ? {} : { size: Number(size) }) };
      }),
  };
}
function filesBetween(base: string, head: string): Changed[] {
  const lines = git("diff", "--raw", "--no-abbrev", "--no-renames", base, head)
    .toString()
    .trimEnd();
  return lines === ""
    ? []
    : lines.split("\n").map((line) => {
        const [metadata, filename] = line.split("\t");
        assert.ok(metadata && filename);
        const [, , before, after, status] = metadata.split(" ");
        assert.ok(before && after);
        assert.ok(status === "M" || status === "A" || status === "D");
        return {
          filename,
          status: status === "A" ? "added" : status === "D" ? "removed" : "modified",
          sha: status === "D" ? before : after,
        };
      });
}
function encoded(bytes: Buffer): Blob {
  return {
    sha: hash("blob", bytes),
    size: bytes.length,
    encoding: "base64",
    content: bytes.toString("base64"),
  };
}
const isMapping = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const mapping = (value: unknown): Record<string, unknown> => {
  assert.ok(isMapping(value));
  return value;
};
const arrayValues = (value: unknown): unknown[] => {
  assert.ok(Array.isArray(value));
  return value;
};
const records = (value: unknown): Record<string, unknown>[] => arrayValues(value).map(mapping);
/** Controlled provider fixture only. Production receives the collector's raw snapshot. */
function ownerSnapshot(raw: unknown): AdmissionV1Snapshot {
  const evidence = mapping(raw),
    canary = isMapping(evidence.installationData) && CANARY_WORKFLOW in evidence.installationData;
  return {
    pull: {
      ...pull(),
      number: evidence.pullRequest,
      id: evidence.pullRequest === TARGET.pullRequest ? TARGET.pullId : 77,
      changed_files: evidence.changedFiles,
      commits: canary ? 2 : evidence.pullRequest === TARGET.pullRequest ? TARGET.commits : 1,
      head: {
        sha: evidence.headSHA,
        ref: canary ? CANARY_REFS[0]!.slice("refs/heads/".length) : TARGET.headRef,
        repo: { ...repository, full_name: evidence.headRepository },
      },
      base: { sha: evidence.baseSHA, ref: evidence.baseRef, repo: repository },
    },
    files: evidence.files,
    repository: { ...repository, default_branch: evidence.defaultBranch },
    defaultBranch: { name: "main", protected: true, commit: { sha: evidence.baseSHA } },
  };
}

/** Synthetic execution coordinates only; production receives the genuine collector executor. */
function verificationContext(
  raw: unknown,
  definingSource = sourceSHA,
  admissionSnapshot = ownerSnapshot(raw),
): SourceVerificationContext {
  const evidence = mapping(raw),
    canary = isMapping(evidence.installationData) && CANARY_WORKFLOW in evidence.installationData,
    finite = evidence.pullRequest === TARGET.pullRequest;
  const executor: ProtectedExecutor = {
    repository: TARGET.repository,
    sourceRef: SOURCE_REF,
    sourceSHA: definingSource,
    sourceTreeSHA: "d".repeat(40),
    workflowPath: SOURCE_WORKFLOW,
    runId: 100,
    runAttempt: 2,
    mode: canary ? "canary" : finite ? "push" : "reusable",
    event: canary || finite ? "push" : "pull_request_target",
    pullRequest: Number(evidence.pullRequest),
    targetBaseSHA: String(evidence.baseSHA),
    targetHeadSHA: String(evidence.headSHA),
    callerWorkflowSHA: canary
      ? String(evidence.headSHA)
      : finite
        ? definingSource
        : String(evidence.baseSHA),
    callerWorkflowRef: canary
      ? `${TARGET.repository}/${CANARY_WORKFLOW}@${CANARY_REFS[0]}`
      : finite
        ? `${TARGET.repository}/${SOURCE_WORKFLOW}@${SOURCE_REF}`
        : `${TARGET.repository}/${CALLER_WORKFLOW}@refs/heads/main`,
  };
  return { executor, admissionSnapshot };
}
function checkSourceSuccessor(
  evidence: unknown,
  manifest: Buffer,
  lock: Buffer,
  definingSource: string,
): Promise<string> {
  return checkCompositeSource(
    evidence,
    manifest,
    lock,
    definingSource,
    verificationContext(evidence, definingSource),
  );
}
function runtimeOwnerRefusal(expected: RegExp): (error: unknown) => true {
  return (error) => {
    assert.ok(error instanceof OrdinarySourceOwnersRefused);
    assert.deepEqual(error.owners, ["runtime-v4"]);
    assert.ok(error.cause instanceof AggregateError);
    assert.equal(error.cause.errors.length, 1);
    const cause: unknown = error.cause.errors[0];
    assert.ok(cause instanceof Error);
    assert.match(cause.message, expected);
    return true;
  };
}
function preservedSourceRefusal(expected: RegExp): (error: unknown) => true {
  return (error) => {
    if (error instanceof OrdinarySourceOwnersRefused) {
      return runtimeOwnerRefusal(expected)(error);
    }
    assert.ok(error instanceof Error);
    assert.match(error.message, expected);
    return true;
  };
}
const fixtureLeafName = (entry: Entry): string => entry.path.split("/").at(-1)!;

const sourceSHA = "a".repeat(40);
// Ordinary/dependency and permanent-caller fixtures use the actual final integration baseline.
const ordinaryBaseline = TARGET.headSHA;
const legacyInputs = [
  "scripts/check-docs-source-successor-v1.mts",
  "scripts/check-docs-source-successor-v1.test.mts",
  ".github/workflows/docs-source-successor-v1.yml",
  "docs/decisions/0009-bounded-docs-source-successor.md",
  "tsconfig.docs-source-successor.json",
];
const qualityHelpers = [
  "toolchain.config.json",
  "tsconfig.json",
  "scripts/quality-process.ts",
  "scripts/quality-process.test.ts",
  "scripts/run-governance-tests.ts",
  "scripts/run-governance-tests.test.ts",
];
const inputEvidence = (tree: RawTree): Record<string, Entry | null> =>
  Object.fromEntries(
    legacyInputs.map((path) => [path, tree.tree.find((entry) => entry.path === path) ?? null]),
  );
function legacyFixture(baseRevision: string, headRevision: string, pullRequest = 77) {
  const baseTree = treeAt(baseRevision),
    headTree = treeAt(headRevision),
    files = filesBetween(baseRevision, headRevision);
  const baseManifest = git("show", `${baseRevision}:package.json`),
    baseLock = git("show", `${baseRevision}:pnpm-lock.yaml`);
  const envelope = {
    repository: TARGET.repository,
    pullRequest,
    base: "5abed741aff64506d0e9f87f76541a4e93af7e4a",
    reviewTarget: "96cb95a89ca4a133fbb626133eb3ac6289938ff7",
    baseSHA: baseRevision,
    headSHA: headRevision,
    sourceSHA: headRevision,
    baseRef: "main",
    defaultBranch: "main",
    headRepository: TARGET.repository,
    paginationComplete: true,
    changedFiles: files.length,
    files,
    baseTree,
    headTree,
    baseInputs: inputEvidence(baseTree),
    headInputs: inputEvidence(headTree),
    headData: Object.fromEntries(
      ["package.json", "pnpm-lock.yaml"].map((path) => [
        path,
        encoded(git("show", `${headRevision}:${path}`)),
      ]),
    ),
    live: {
      state: "open",
      pullRequest,
      repository: TARGET.repository,
      baseSHA: baseRevision,
      headSHA: headRevision,
      sourceSHA: headRevision,
      baseRef: "main",
      defaultBranch: "main",
      headRepository: TARGET.repository,
      changedFiles: files.length,
    },
  };
  return { envelope, baseManifest, baseLock };
}
type LegacyFixture = ReturnType<typeof legacyFixture>;
/** Setup only: synthetic leaf changes receive complete trees, independently checked by Git below. */
function rehashTree(tree: RawTree): void {
  const directories = new Set([
    "",
    ...tree.tree.filter((entry) => entry.type === "tree").map((entry) => entry.path),
  ]);
  for (const entry of tree.tree) {
    let parent = entry.path.includes("/") ? entry.path.slice(0, entry.path.lastIndexOf("/")) : "";
    while (parent !== "") {
      if (!directories.has(parent)) {
        directories.add(parent);
        tree.tree.push({ path: parent, type: "tree", mode: "040000", sha: "b".repeat(40) });
      }
      parent = parent.includes("/") ? parent.slice(0, parent.lastIndexOf("/")) : "";
    }
  }
  for (const directory of [...directories].toSorted(
    (left, right) => right.split("/").length - left.split("/").length || right.length - left.length,
  )) {
    const direct = tree.tree.filter(
      (entry) =>
        (entry.path.includes("/") ? entry.path.slice(0, entry.path.lastIndexOf("/")) : "") ===
        directory,
    );
    direct.sort((left, right) =>
      Buffer.compare(
        Buffer.from(fixtureLeafName(left) + (left.type === "tree" ? "/" : "")),
        Buffer.from(fixtureLeafName(right) + (right.type === "tree" ? "/" : "")),
      ),
    );
    const bytes = Buffer.concat(
      direct.flatMap((entry) => [
        Buffer.from(`${entry.mode.replace(/^0/u, "")} ${fixtureLeafName(entry)}\0`),
        Buffer.from(entry.sha, "hex"),
      ]),
    );
    const sha = hash("tree", bytes);
    if (directory === "") {
      tree.sha = sha;
    } else {
      tree.tree.find((entry) => entry.path === directory)!.sha = sha;
    }
  }
}
function change(f: LegacyFixture, path: string, bytes: Buffer): void {
  const sha = hash("blob", bytes),
    before = f.envelope.baseTree.tree.find((entry) => entry.path === path);
  const next = { path, type: "blob", mode: "100644", sha, size: bytes.length };
  const old = f.envelope.headTree.tree.find((entry) => entry.path === path);
  if (old) {
    Object.assign(old, next);
  } else {
    f.envelope.headTree.tree.push(next);
  }
  f.envelope.files = f.envelope.files.filter((file) => file.filename !== path);
  f.envelope.files.push({ filename: path, status: before ? "modified" : "added", sha });
  f.envelope.headSHA = "b".repeat(40);
  f.envelope.sourceSHA = f.envelope.headSHA;
  Object.assign(f.envelope.live, {
    headSHA: f.envelope.headSHA,
    sourceSHA: f.envelope.headSHA,
    changedFiles: f.envelope.files.length,
  });
  f.envelope.changedFiles = f.envelope.files.length;
  if (["package.json", "pnpm-lock.yaml"].includes(path)) {
    f.envelope.headData[path] = encoded(bytes);
  }
  rehashTree(f.envelope.headTree);
  f.envelope.headInputs = inputEvidence(f.envelope.headTree);
}
function ordinaryFixture(): LegacyFixture {
  const f = legacyFixture(ordinaryBaseline, ordinaryBaseline);
  change(f, "README.md", Buffer.from("Independent ordinary source gate TEST\n"));
  return f;
}
function dependencyFixture(): LegacyFixture {
  const f = legacyFixture(ordinaryBaseline, ordinaryBaseline);
  const manifest = mapping(JSON.parse(f.baseManifest.toString()));
  const lock = mapping(parse(f.baseLock.toString()));
  mapping(manifest.devDependencies)["source-v2-test-only"] = "1.2.3";
  mapping(mapping(mapping(lock.importers)["."]).devDependencies)["source-v2-test-only"] = {
    specifier: "1.2.3",
    version: "1.2.3",
  };
  mapping(lock.packages)["source-v2-test-only@1.2.3"] = {
    resolution: { integrity: `sha512-${Buffer.alloc(64, 7).toString("base64")}` },
  };
  mapping(lock.snapshots)["source-v2-test-only@1.2.3"] = {};
  change(f, "package.json", Buffer.from(JSON.stringify(manifest)));
  change(f, "pnpm-lock.yaml", Buffer.from(stringify(lock)));
  return f;
}
const repository: { id: number; full_name: string } = {
  id: TARGET.repositoryId,
  full_name: TARGET.repository,
};
function pull() {
  return {
    number: TARGET.pullRequest,
    id: TARGET.pullId,
    state: "open",
    merged: false,
    draft: false,
    user: { id: 13103045, type: "User", login: "777genius" },
    changed_files: TARGET_TUPLE.length,
    commits: TARGET.commits,
    updated_at: "2026-10-20T00:00:00Z",
    base: { repo: repository, sha: TARGET.baseSHA, ref: "main" },
    head: { repo: repository, sha: TARGET.headSHA, ref: TARGET.headRef },
  };
}
function stagingLock() {
  return {
    id: 1,
    source: TARGET.repository,
    source_type: "Repository",
    target: "branch",
    enforcement: "active",
    conditions: { ref_name: { include: [SOURCE_REF], exclude: [] } },
    bypass_actors: [] as unknown[],
    current_user_can_bypass: "never",
    rules: [{ type: "update" }, { type: "deletion" }, { type: "non_fast_forward" }],
  };
}
const contexts = [
  "check",
  "trusted-admission-evidence",
  "trusted-admission-authority-evolution-v1",
  "trusted-validation",
  "runtime-admission-source-successor-v4",
];
function statusRule(names: readonly string[]) {
  return {
    type: "required_status_checks",
    parameters: {
      strict_required_status_checks_policy: true,
      do_not_enforce_on_create: false,
      required_status_checks: names.map((context) => ({ context, integration_id: 15368 })),
    },
  };
}
function protection(hosted = false) {
  const common = {
    source: TARGET.repository,
    source_type: "Repository",
    target: "branch",
    enforcement: "active",
    conditions: { ref_name: { exclude: [], include: ["~DEFAULT_BRANCH"] } },
    bypass_actors: [{ actor_id: 13103045, actor_type: "User", bypass_mode: "always" }] as unknown[],
    current_user_can_bypass: hosted ? "never" : "always",
  };
  return {
    main: {
      ...common,
      id: 19979783,
      conditions: { ref_name: { exclude: [], include: ["~DEFAULT_BRANCH", "refs/heads/main"] } },
      rules: [
        { type: "deletion" },
        { type: "non_fast_forward" },
        { type: "required_linear_history" },
        statusRule(contexts),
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
    identity: { ...common, id: 24363205, rules: [statusRule(["commit-author-identity"])] },
  };
}
const pushEnvironment = (): NodeJS.ProcessEnv => ({
  GITHUB_RUN_ID: "100",
  GITHUB_RUN_ATTEMPT: "2",
  GITHUB_REPOSITORY: TARGET.repository,
  GITHUB_SHA: sourceSHA,
  GITHUB_EVENT_NAME: "push",
  GITHUB_REF: SOURCE_REF,
  GITHUB_WORKFLOW_REF: `${TARGET.repository}/${SOURCE_WORKFLOW}@${SOURCE_REF}`,
  GITHUB_WORKFLOW_SHA: sourceSHA,
  SOURCE_WORKFLOW_SHA: sourceSHA,
  SOURCE_WORKFLOW_REF: `${TARGET.repository}/${SOURCE_WORKFLOW}@${SOURCE_REF}`,
  SOURCE_WORKFLOW_REPOSITORY: TARGET.repository,
  SOURCE_WORKFLOW_PATH: SOURCE_WORKFLOW,
});

function installationFixture(): LegacyFixture & { installationData: Record<string, Blob> } {
  const f = legacyFixture(ordinaryBaseline, ordinaryBaseline);
  const bytes = Buffer.from(stringify(callerWorkflowDefinition(sourceSHA)));
  change(f, CALLER_WORKFLOW, bytes);
  change(f, ADR_PATH, Buffer.from("# Independently reviewed v2 installation decision TEST\n"));
  change(f, EVIDENCE_PATH, Buffer.from("# Qualification evidence coordinates TEST\n"));
  const installationData = { [CALLER_WORKFLOW]: encoded(bytes) };
  return { ...f, installationData };
}

function positiveCanaryReadme(): Buffer {
  return Buffer.concat([
    git("show", `${TARGET.baseSHA}:README.md`),
    Buffer.from(
      "\n## Runtime and admission V13 accepting canary\n\n" +
        "Disposable source qualification for Central PR491 at `e810f9123708e3687ad85d5d579c49eac3725099`.\n" +
        "Both retained owners must admit the ordinary documentation and canonical wrapper changes.\n" +
        "This branch is evidence only and will not be merged.\n",
    ),
  ]);
}

function collectorFixture(
  reusable = false,
  changedProtectedPath?: string,
  canary = false,
): {
  api: GitHubReadApi;
  env: NodeJS.ProcessEnv;
  event: { pull_request: ReturnType<typeof pull> } | undefined;
  state: {
    pull: ReturnType<typeof pull>;
    branch: string;
    source: string;
    sourceProtected: boolean;
    lock: ReturnType<typeof stagingLock>;
    previousSource: string;
    previousProtected: boolean;
    previousLock: ReturnType<typeof stagingLock>;
    main: ReturnType<typeof protection>["main"];
    identity: ReturnType<typeof protection>["identity"];
    runAttempt: number;
    fork: boolean;
    files: Changed[];
    commits: unknown[];
    openPulls: unknown[] | undefined;
    canaryBytes: Buffer;
    corruptBlob: boolean;
    referencedSHA: string;
  };
} {
  const sourceTree = treeAt("HEAD"),
    live = pull();
  let baseTree = treeAt(TARGET.baseSHA),
    headTree = treeAt(TARGET.headSHA);
  let files = filesBetween(TARGET.baseSHA, TARGET.headSHA);
  const extraBlobs = new Map<string, Buffer>();
  if (reusable) {
    const f = canary
      ? {
          ...legacyFixture(TARGET.baseSHA, TARGET.baseSHA),
          installationData: {
            [CALLER_WORKFLOW]: encoded(Buffer.from(stringify(callerWorkflowDefinition(sourceSHA)))),
          },
        }
      : installationFixture();
    baseTree = structuredClone(f.envelope.headTree);
    f.envelope.baseTree = baseTree;
    f.envelope.baseInputs = inputEvidence(baseTree);
    f.envelope.files = [];
    change(
      f,
      "README.md",
      canary ? positiveCanaryReadme() : Buffer.from("Real reusable ordinary source TEST\n"),
    );
    if (changedProtectedPath) {
      change(
        f,
        changedProtectedPath,
        Buffer.from("Unreviewed protected reusable source edit TEST\n"),
      );
    }
    if (canary) {
      const bytes = canonicalCanaryFixture();
      change(f, CANARY_WORKFLOW, bytes);
      extraBlobs.set(hash("blob", bytes), bytes);
    }
    headTree = f.envelope.headTree;
    files = f.envelope.files;
    Object.assign(live, {
      number: 77,
      id: 77,
      changed_files: files.length,
      commits: canary ? 2 : 1,
      base: { ...live.base, sha: canary ? TARGET.baseSHA : "c".repeat(40) },
      head: { ...live.head, sha: "b".repeat(40) },
    });
    const caller = Buffer.from(f.installationData[CALLER_WORKFLOW]!.content, "base64");
    extraBlobs.set(hash("blob", caller), caller);
    if (canary) {
      const ref =
        changedProtectedPath === "governance/commit-author-identity.json"
          ? CANARY_REFS[1]
          : changedProtectedPath === "scripts/verify-docs-admission-change.mjs"
            ? CANARY_REFS[2]
            : CANARY_REFS[0];
      live.head.ref = ref!.slice("refs/heads/".length);
    }
  }
  const state = {
    pull: live,
    branch: live.base.sha,
    source: sourceSHA,
    sourceProtected: true,
    lock: stagingLock(),
    main: protection(true).main,
    identity: protection(true).identity,
    runAttempt: 2,
    fork: false,
    files,
    commits: [] as unknown[],
    openPulls: undefined as unknown[] | undefined,
    canaryBytes: canonicalCanaryFixture(),
    previousSource: PREVIOUS_SOURCE_SHA as string,
    previousProtected: true,
    previousLock: {
      ...stagingLock(),
      id: 28123607,
      conditions: { ref_name: { include: [PREVIOUS_SOURCE_REF], exclude: [] } },
    },
    corruptBlob: false,
    referencedSHA: sourceSHA,
  };
  const env: NodeJS.ProcessEnv = reusable
    ? {
        ...pushEnvironment(),
        GITHUB_EVENT_NAME: "pull_request_target",
        GITHUB_REF: "refs/heads/main",
        GITHUB_SHA: live.base.sha,
        GITHUB_WORKFLOW_SHA: live.base.sha,
        GITHUB_WORKFLOW_REF: `${TARGET.repository}/${CALLER_WORKFLOW}@refs/heads/main`,
        SOURCE_WORKFLOW_REF: `${TARGET.repository}/${SOURCE_WORKFLOW}@${sourceSHA}`,
      }
    : pushEnvironment();
  const commits = git("rev-list", "--reverse", `${TARGET.baseSHA}..${TARGET.headSHA}`)
    .toString()
    .trim()
    .split("\n")
    .map((revision) => {
      const [name, email, committerName, committerEmail] = git(
        "show",
        "-s",
        "--format=%an%x00%ae%x00%cn%x00%ce",
        revision,
      )
        .toString()
        .trimEnd()
        .split("\0");
      const actor = { id: 13103045, type: "User", login: "777genius" };
      return {
        sha: revision,
        parents: git("show", "--no-patch", "--format=%P", revision)
          .toString()
          .trim()
          .split(" ")
          .map((sha) => ({ sha })),
        author: actor,
        committer: actor,
        commit: {
          author: { name, email },
          committer: { name: committerName, email: committerEmail },
        },
      };
    });
  state.commits = canary
    ? [
        { ...commits[0]!, sha: "e".repeat(40) },
        { ...commits[0]!, sha: live.head.sha },
      ]
    : reusable
      ? [{ ...commits[0]!, sha: live.head.sha }]
      : commits;
  if (canary) {
    Object.assign(env, {
      GITHUB_EVENT_NAME: "push",
      GITHUB_REF: `refs/heads/${live.head.ref}`,
      GITHUB_SHA: live.head.sha,
      GITHUB_WORKFLOW_SHA: live.head.sha,
      GITHUB_WORKFLOW_REF: `${TARGET.repository}/${CANARY_WORKFLOW}@refs/heads/${live.head.ref}`,
    });
  }
  const api: GitHubReadApi = {
    get: async (request) => {
      const path = request.replace(/^repos\/agent-teams-ai\/\.github/u, "");
      if (path === "") {
        return {
          ...repository,
          default_branch: "main",
          archived: false,
          disabled: false,
          fork: state.fork,
        };
      }
      if (path === `/pulls/${state.pull.number}`) {
        return structuredClone(state.pull);
      }
      if (path === "/branches/main") {
        return { name: "main", protected: true, commit: { sha: state.branch } };
      }
      if (
        path === `/branches/${encodeURIComponent(PREVIOUS_SOURCE_REF.slice("refs/heads/".length))}`
      ) {
        return {
          name: PREVIOUS_SOURCE_REF.slice("refs/heads/".length),
          protected: state.previousProtected,
          commit: { sha: state.previousSource },
        };
      }
      if (path.startsWith("/branches/governance%2F")) {
        return {
          name: SOURCE_REF.slice("refs/heads/".length),
          protected: state.sourceProtected,
          commit: { sha: state.source },
        };
      }
      if (path === "/actions/runs/100/attempts/2") {
        return {
          id: 100,
          run_attempt: state.runAttempt,
          event: canary ? "push" : reusable ? "pull_request_target" : "push",
          path: canary ? CANARY_WORKFLOW : reusable ? CALLER_WORKFLOW : SOURCE_WORKFLOW,
          head_sha: reusable ? state.pull.head.sha : sourceSHA,
          referenced_workflows: [
            {
              path: `${TARGET.repository}/${SOURCE_WORKFLOW}@${sourceSHA}`,
              sha: state.referencedSHA,
            },
          ],
          head_branch: canary ? state.pull.head.ref : SOURCE_REF.slice("refs/heads/".length),
          repository,
          actor: { id: 13103045, type: "User", login: "777genius" },
        };
      }
      if (path.startsWith("/rulesets?")) {
        return [{ id: state.lock.id }, { id: state.previousLock.id }];
      }
      if (path === `/rulesets/${state.previousLock.id}`) {
        return structuredClone(state.previousLock);
      }
      if (path === "/rulesets/1") {
        return structuredClone(state.lock);
      }
      if (path === "/rulesets/19979783") {
        return structuredClone(state.main);
      }
      if (path === "/rulesets/24363205") {
        return structuredClone(state.identity);
      }
      if (path.startsWith(`/pulls/${state.pull.number}/files?`)) {
        return state.files;
      }
      if (path.startsWith("/pulls?state=open&base=main")) {
        return state.openPulls ?? [structuredClone(state.pull)];
      }
      if (path.startsWith(`/pulls/${state.pull.number}/commits?`)) {
        return structuredClone(state.commits);
      }
      if (path.startsWith("/compare/")) {
        return {
          status: "ahead",
          behind_by: 0,
          ahead_by: TARGET.commits,
          total_commits: TARGET.commits,
          base_commit: { sha: TARGET.baseSHA },
          merge_base_commit: { sha: TARGET.baseSHA },
        };
      }
      if (path.startsWith("/git/commits/")) {
        const revision = path.slice("/git/commits/".length);
        return {
          sha: revision,
          tree: {
            sha:
              revision === sourceSHA
                ? sourceTree.sha
                : revision === state.pull.head.sha
                  ? headTree.sha
                  : baseTree.sha,
          },
        };
      }
      if (path === `/git/trees/${baseTree.sha}?recursive=1`) {
        return baseTree;
      }
      if (path === `/git/trees/${headTree.sha}?recursive=1`) {
        return headTree;
      }
      if (path === `/git/trees/${sourceTree.sha}?recursive=1`) {
        return sourceTree;
      }
      if (path.startsWith("/git/blobs/")) {
        const blob = path.slice("/git/blobs/".length),
          bytes = extraBlobs.get(blob) ?? git("cat-file", "blob", blob),
          result = encoded(bytes);
        if (state.corruptBlob) {
          result.content = Buffer.alloc(bytes.length).toString("base64");
        }
        return result;
      }
      throw new Error(`Unexpected test-only API read: ${request}`);
    },
  };
  return { api, env, event: reusable ? { pull_request: structuredClone(live) } : undefined, state };
}

void test("finite integration tuple binds the complete reviewed atomic source delta", () => {
  const base = treeAt(TARGET.baseSHA),
    head = treeAt(TARGET.headSHA),
    files = filesBetween(TARGET.baseSHA, TARGET.headSHA);
  assert.equal(files.length, TARGET_TUPLE.length);
  assert.equal(base.sha, TARGET.baseTreeSHA);
  assert.equal(head.sha, TARGET.headTreeSHA);
  assertSourceTuple(parseCompleteTree(base, base.sha), parseCompleteTree(head, head.sha), [files]);
  for (const path of legacyInputs) {
    assert.equal(
      base.tree.find((entry) => entry.path === path)?.sha,
      head.tree.find((entry) => entry.path === path)?.sha,
      `Frozen v1 input changed: ${path}`,
    );
  }
});

void test("complete-tree proof rejects truncation, omission, duplicate entries and mode substitutions", () => {
  const original = treeAt(TARGET.baseSHA);
  for (const mutate of [
    (value: RawTree) => {
      value.truncated = true;
    },
    (value: RawTree) => {
      value.tree.pop();
    },
    (value: RawTree) => {
      value.tree.push({ ...value.tree[0]! });
    },
    (value: RawTree) => {
      value.tree.find((entry) => entry.type === "blob")!.mode = "120000";
    },
  ]) {
    const value = structuredClone(original);
    mutate(value);
    assert.throws(() => parseCompleteTree(value, original.sha));
  }
});

void test("finite transition rejects extra, missing, duplicate, renamed and wrong-blob metadata", () => {
  const rawBase = treeAt(TARGET.baseSHA),
    rawHead = treeAt(TARGET.headSHA);
  const base = parseCompleteTree(rawBase, rawBase.sha),
    head = parseCompleteTree(rawHead, rawHead.sha);
  const files = filesBetween(TARGET.baseSHA, TARGET.headSHA);
  for (const invalid of [
    files.slice(1),
    [...files, { filename: "README.md", status: "modified", sha: "c".repeat(40) }],
    [files[1]!, ...files.slice(1)],
    [{ ...files[0]!, previous_filename: "other.md" }, ...files.slice(1)],
    [{ ...files[0]!, sha: "e".repeat(40) }, ...files.slice(1)],
  ]) {
    assert.throws(() => assertSourceTuple(base, head, [invalid]));
  }
});

void test("finite-only source refuses ordinary success while retaining authentic target-base checks", async () => {
  const f = ordinaryFixture();
  assert.equal(checkDocsSourceSuccessor(f.envelope, f.baseManifest, f.baseLock), "noop");
  await assert.rejects(
    checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA),
    /Finite-only successor refuses/u,
  );
  await assert.rejects(
    checkSourceSuccessor(
      f.envelope,
      Buffer.concat([f.baseManifest, Buffer.from("\n")]),
      f.baseLock,
      sourceSHA,
    ),
    /base|checkout|blob/u,
  );
});

void test("finite-only source refuses a dependency update that the unchanged frozen checker admits", async () => {
  const f = dependencyFixture();
  assert.equal(checkDocsSourceSuccessor(f.envelope, f.baseManifest, f.baseLock), "ordinary");
  await assert.rejects(
    checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA),
    /Finite-only successor refuses/u,
  );
  const next = mapping(
    JSON.parse(Buffer.from(f.envelope.headData["package.json"]!.content, "base64").toString()),
  );
  mapping(next.devDependencies).ajv = "8.21.0";
  change(f, "package.json", Buffer.from(JSON.stringify(next)));
  assert.throws(() => checkDocsSourceSuccessor(f.envelope, f.baseManifest, f.baseLock));
  await assert.rejects(checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA));
});

void test("historical frozen results do not authorize the new finite-only source", async () => {
  for (const [base, head, expected] of [
    [
      "fff9d72e5b6f7022348d3a51ff54b1237ae68e1c",
      "9cc720c30a3cb1501426c9a27f2f837692c7f2d0",
      "ordinary",
    ],
    [
      "9cc720c30a3cb1501426c9a27f2f837692c7f2d0",
      "fff9d72e5b6f7022348d3a51ff54b1237ae68e1c",
      "ordinary",
    ],
    [
      "de0cbe6b327fa3ec2d41a75ab30b4a839a6f247f",
      "64e4f5a1eb337bfaea8a7ca44d15696b83b0eff8",
      "noop",
    ],
    [
      "265dca86ddb48c14e7d94e0b5ca698776e3dd743",
      "3094afecfe4ed810a9106ca2e7c1ee6908442748",
      "ordinary",
    ],
  ]) {
    assert.ok(base && head && expected);
    const f = legacyFixture(base, head);
    assert.equal(checkDocsSourceSuccessor(f.envelope, f.baseManifest, f.baseLock), expected);
    await assert.rejects(
      checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA),
      /Finite-only successor refuses/u,
    );
  }
});

void test("the historical seven-file route remains frozen but gains no new finite-only grant", async () => {
  const f = legacyFixture(
    "5abed741aff64506d0e9f87f76541a4e93af7e4a",
    "5abed741aff64506d0e9f87f76541a4e93af7e4a",
    363,
  );
  for (const path of [
    ".github/workflows/docs-protocol-check.yml",
    "scripts/check-community-files.mjs",
    "scripts/check-community-files.test.mjs",
    "scripts/docs-admission-change.test.mjs",
    "scripts/verify-docs-cohort-v2-receipt.mjs",
    "scripts/verify-docs-consumer-gate.mjs",
    "scripts/verify-docs-consumer-gate.test.mjs",
  ]) {
    change(f, path, git("show", `3a203362c25c5ebbe6e44b745ba3f8a5eecbaad0:${path}`));
  }
  assert.equal(checkDocsSourceSuccessor(f.envelope, f.baseManifest, f.baseLock), "special");
  await assert.rejects(
    checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA),
    /Finite-only successor refuses/u,
  );
  change(
    f,
    "scripts/verify-docs-consumer-gate.mjs",
    Buffer.from("Unreviewed special route source TEST\n"),
  );
  assert.throws(() => checkDocsSourceSuccessor(f.envelope, f.baseManifest, f.baseLock));
  await assert.rejects(checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA));
});

void test("frozen Cohort-only 33 and 3000 results cannot bypass finite-only grants", async () => {
  for (const [count, cohort] of [
    [33, true],
    [3000, true],
    [33, false],
  ] as const) {
    const f = legacyFixture(ordinaryBaseline, ordinaryBaseline),
      bytes = Buffer.from("{}\n"),
      sha = hash("blob", bytes);
    const prefix = cohort ? "governance/evidence/docs-cohorts" : "docs";
    for (let index = 0; index < count; index++) {
      const path = `${prefix}/source-v2-boundary-test-${index}.json`;
      f.envelope.headTree.tree.push({
        path,
        type: "blob",
        mode: "100644",
        sha,
        size: bytes.length,
      });
      f.envelope.files.push({ filename: path, status: "added", sha });
    }
    f.envelope.headSHA = "b".repeat(40);
    f.envelope.sourceSHA = f.envelope.headSHA;
    f.envelope.changedFiles = count;
    Object.assign(f.envelope.live, {
      headSHA: f.envelope.headSHA,
      sourceSHA: f.envelope.headSHA,
      changedFiles: count,
    });
    rehashTree(f.envelope.headTree);
    if (cohort) {
      assert.equal(checkDocsSourceSuccessor(f.envelope, f.baseManifest, f.baseLock), "noop");
      await assert.rejects(
        checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA),
        /Finite-only successor refuses/u,
      );
    } else {
      assert.throws(
        () => checkDocsSourceSuccessor(f.envelope, f.baseManifest, f.baseLock),
        /1\.\.32/u,
      );
      await assert.rejects(
        checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA),
        runtimeOwnerRefusal(/1\.\.32/u),
      );
    }
  }
});

void test("new quality helper closure is protected even where frozen v1 permits an ordinary edit", async () => {
  for (const path of qualityHelpers) {
    const f = legacyFixture(ordinaryBaseline, ordinaryBaseline);
    change(f, path, Buffer.from("// Independent extraction-closure negative TEST\n"));
    assert.equal(checkDocsSourceSuccessor(f.envelope, f.baseManifest, f.baseLock), "noop");
    await assert.rejects(
      checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA),
      preservedSourceRefusal(/protected|quality|helper/iu),
    );
  }
});

const retainedRuntimeInputs = new Set([
  "scripts/verify-docs-cohort-evidence.mjs",
  ".github/workflows/docs-admission-evidence.yml",
]);
const absentRuntimeInputs = [
  "scripts/docs-b304-policy-transition.ts",
  "scripts/docs-b304-policy-types.ts",
];
const installedCriticalInputs = [
  "scripts/docs-b304-registry-incident.ts",
  "scripts/docs-b304-recovery-staging.ts",
  "scripts/verify-docs-cohort-evidence.mjs",
  ".github/workflows/docs-admission-evidence.yml",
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
];

void test("post-integration ordinary delegation protects every newly critical runtime input", async () => {
  assert.deepEqual(CURRENT_RUNTIME_INPUTS, [
    "scripts/docs-b304-registry-incident.ts",
    "scripts/docs-b304-recovery-staging.ts",
    "scripts/docs-b304-policy-transition.ts",
    "scripts/docs-b304-policy-types.ts",
  ]);
  assert.equal(installedCriticalInputs.length, 17);
  assert.equal(absentRuntimeInputs.length, 2);
  assert.equal(new Set([...installedCriticalInputs, ...absentRuntimeInputs]).size, 19);
  for (const revision of [TARGET.baseSHA, TARGET.headSHA, "HEAD"]) {
    const actual = treeAt(revision);
    for (const path of installedCriticalInputs) {
      const entry = actual.tree.find((item) => item.path === path);
      assert.ok(entry?.type === "blob" && entry.mode === "100644", revision + ":" + path);
    }
    for (const path of absentRuntimeInputs) {
      const entry = actual.tree.find((item) => item.path === path);
      if (revision === TARGET.baseSHA) {
        assert.equal(entry, undefined, "New B304 helper must not predate PR501: " + path);
      } else {
        const tuple = TARGET_TUPLE.find(([name]) => name === path);
        assert.ok(entry?.type === "blob" && entry.mode === "100644", revision + ":" + path);
        assert.deepEqual(
          tuple,
          [path, null, entry.sha],
          "Only exact finite source image is admitted",
        );
      }
    }
  }
  for (const path of installedCriticalInputs) {
    for (const mutation of ["added", "modified", "removed", "symlink"] as const) {
      const f = legacyFixture(ordinaryBaseline, ordinaryBaseline);
      if (mutation === "added") {
        f.envelope.baseTree.tree = f.envelope.baseTree.tree.filter((entry) => entry.path !== path);
        f.envelope.headTree.tree = f.envelope.headTree.tree.filter((entry) => entry.path !== path);
        rehashTree(f.envelope.baseTree);
        rehashTree(f.envelope.headTree);
      }
      change(f, path, Buffer.from("Independent critical-input negative TEST\n"));
      if (mutation === "removed") {
        const before = f.envelope.baseTree.tree.find((entry) => entry.path === path);
        assert.ok(before);
        f.envelope.headTree.tree = f.envelope.headTree.tree.filter((entry) => entry.path !== path);
        f.envelope.files = [{ filename: path, status: "removed", sha: before.sha }];
      } else if (mutation === "symlink") {
        const entry = f.envelope.headTree.tree.find((item) => item.path === path);
        assert.ok(entry);
        entry.mode = "120000";
      }
      rehashTree(f.envelope.headTree);
      f.envelope.baseInputs = inputEvidence(f.envelope.baseTree);
      f.envelope.headInputs = inputEvidence(f.envelope.headTree);
      await assert.rejects(
        checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA),
        (retainedRuntimeInputs.has(path) ? runtimeOwnerRefusal : preservedSourceRefusal)(
          /protected|regular/iu,
        ),
        `${path}: ${mutation}`,
      );
    }
  }
});

void test("post-integration root dependency admission does not admit nested Renovate installer controls", async () => {
  for (const path of [
    "tools/renovate-validation/package.json",
    "tools/renovate-validation/pnpm-lock.yaml",
    "tools/renovate-validation/pnpm-workspace.yaml",
  ]) {
    const f = ordinaryFixture();
    change(f, path, Buffer.from("Unreviewed nested installer edit TEST\n"));
    await assert.rejects(
      checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA),
      runtimeOwnerRefusal(/install|authority/iu),
    );
  }
});

void test("temporary composite source rejects the complete new three-file permanent installation", async () => {
  const f = installationFixture(),
    envelope = { ...f.envelope, installationData: f.installationData };
  assert.equal(checkDocsSourceSuccessor(envelope, f.baseManifest, f.baseLock), "noop");
  await assert.rejects(
    checkSourceSuccessor(envelope, f.baseManifest, f.baseLock, sourceSHA),
    /Protected.*input/u,
  );
  await assertCallerWorkflow(
    Buffer.from(stringify(callerWorkflowDefinition(sourceSHA))),
    sourceSHA,
  );
  const partial = structuredClone(envelope);
  partial.files.pop();
  partial.changedFiles--;
  await assert.rejects(checkSourceSuccessor(partial, f.baseManifest, f.baseLock, sourceSHA));
});

void test("canonical caller rejects alternate source, extra jobs, inherited secrets and command inputs", async () => {
  const definition = callerWorkflowDefinition(sourceSHA);
  for (const mutate of [
    (value: object) => {
      Object.assign(value, { extra: "TEST" });
    },
    (value: object) => {
      Object.assign(value, {
        jobs: { source: { uses: `${TARGET.repository}/${SOURCE_WORKFLOW}@refs/heads/main` } },
      });
    },
    (value: object) => {
      Object.assign(value, {
        jobs: {
          source: {
            uses: `${TARGET.repository}/${SOURCE_WORKFLOW}@${sourceSHA}`,
            secrets: "inherit",
          },
        },
      });
    },
    (value: object) => {
      Object.assign(value, {
        jobs: {
          source: {
            uses: `${TARGET.repository}/${SOURCE_WORKFLOW}@${sourceSHA}`,
            with: { command: "TEST" },
          },
        },
      });
    },
  ]) {
    const value = structuredClone(definition);
    mutate(value);
    await assert.rejects(assertCallerWorkflow(Buffer.from(stringify(value)), sourceSHA));
  }
  await assert.rejects(
    assertCallerWorkflow(
      Buffer.from(stringify(callerWorkflowDefinition("b".repeat(40)))),
      sourceSHA,
    ),
  );
});

void test("the installed caller, decision and qualification evidence cannot certify their own changes", async () => {
  for (const path of [CALLER_WORKFLOW, ADR_PATH, EVIDENCE_PATH]) {
    const f = installationFixture();
    f.envelope.baseTree = structuredClone(f.envelope.headTree);
    f.envelope.baseInputs = structuredClone(f.envelope.headInputs);
    f.envelope.baseSHA = "c".repeat(40);
    f.envelope.live.baseSHA = f.envelope.baseSHA;
    f.envelope.files = [];
    change(f, path, Buffer.from("unreviewed installed authority edit TEST\n"));
    assert.equal(checkDocsSourceSuccessor(f.envelope, f.baseManifest, f.baseLock), "noop");
    await assert.rejects(
      checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA),
      preservedSourceRefusal(/protected|v2/iu),
    );
  }
});

void test("frozen v1 source, focused test, workflow, decision and compiler inputs remain immutable", async () => {
  for (const path of legacyInputs) {
    const f = legacyFixture(ordinaryBaseline, ordinaryBaseline);
    change(f, path, Buffer.from("frozen-input negative TEST\n"));
    assert.throws(() => checkDocsSourceSuccessor(f.envelope, f.baseManifest, f.baseLock));
    await assert.rejects(checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA));
  }
});

void test("finite source adoption is selected only by the actual complete reviewed tuple", async () => {
  const f = legacyFixture(TARGET.baseSHA, TARGET.headSHA, TARGET.pullRequest);
  assert.equal(
    await checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA),
    "bounded-b304-policy-source-installation",
  );
  const wrongPull = structuredClone(f.envelope);
  wrongPull.pullRequest++;
  wrongPull.live.pullRequest++;
  await assert.rejects(checkSourceSuccessor(wrongPull, f.baseManifest, f.baseLock, sourceSHA));
  const extra = legacyFixture(TARGET.baseSHA, TARGET.headSHA, TARGET.pullRequest);
  change(extra, "README.md", Buffer.from("unreviewed addition TEST\n"));
  await assert.rejects(
    checkSourceSuccessor(extra.envelope, extra.baseManifest, extra.baseLock, sourceSHA),
  );
});

void test("finite policy compatibility admits only the exact integration, never an altered helper", async () => {
  const accepted = legacyFixture(TARGET.baseSHA, TARGET.headSHA, TARGET.pullRequest);
  assert.ok(TARGET_TUPLE.some(([path]) => path === "scripts/docs-b304-policy-transition.ts"));
  assert.ok(TARGET_TUPLE.some(([path]) => path === FINITE_ADDED_EVIDENCE_PATH));
  assert.equal(
    await checkSourceSuccessor(
      accepted.envelope,
      accepted.baseManifest,
      accepted.baseLock,
      sourceSHA,
    ),
    "bounded-b304-policy-source-installation",
  );
  const partial = structuredClone(accepted);
  partial.envelope.files = partial.envelope.files.filter(
    (file) => file.filename !== FINITE_ADDED_EVIDENCE_PATH,
  );
  partial.envelope.changedFiles = partial.envelope.files.length;
  partial.envelope.live.changedFiles = partial.envelope.changedFiles;
  await assert.rejects(
    checkSourceSuccessor(partial.envelope, partial.baseManifest, partial.baseLock, sourceSHA),
  );
  for (const path of qualityHelpers) {
    const changed = legacyFixture(TARGET.baseSHA, TARGET.headSHA, TARGET.pullRequest);
    change(changed, path, Buffer.from("Unreviewed finite quality edit TEST\n"));
    changed.envelope.headSHA = TARGET.headSHA;
    changed.envelope.sourceSHA = TARGET.headSHA;
    changed.envelope.live.headSHA = TARGET.headSHA;
    changed.envelope.live.sourceSHA = TARGET.headSHA;
    const modifiesBoundPath = TARGET_TUPLE.some(([boundPath]) => boundPath === path);
    assert.equal(changed.envelope.changedFiles, TARGET_TUPLE.length + (modifiesBoundPath ? 0 : 1));
    await assert.rejects(
      checkSourceSuccessor(changed.envelope, changed.baseManifest, changed.baseLock, sourceSHA),
      modifiesBoundPath ? /tree drift/u : /Live exact runtime\/admission tuple drift/u,
    );
  }
});

void test("live target binds repository, owner, draft state and exact head/base", () => {
  assert.ok(targetPullSnapshot(pull()));
  for (const mutate of [
    (value: ReturnType<typeof pull>) => {
      value.head.sha = "e".repeat(40);
    },
    (value: ReturnType<typeof pull>) => {
      value.base.sha = "e".repeat(40);
    },
    (value: ReturnType<typeof pull>) => {
      value.user.id = 1;
    },
    (value: ReturnType<typeof pull>) => {
      value.user.type = "Bot";
    },
    (value: ReturnType<typeof pull>) => {
      value.draft = true;
    },
    (value: ReturnType<typeof pull>) => {
      value.head.repo = { id: 1, full_name: "other/repo" };
    },
  ]) {
    const value = structuredClone(pull());
    mutate(value);
    assert.throws(() => targetPullSnapshot(value));
  }
});

void test("assembled source evidence detects live target, source, run, lock and main drift after collection", async () => {
  const f = collectorFixture();
  const bound = await collectSourceEvidence(f.api, executorFromEnvironment(pushEnvironment()));
  assert.deepEqual(bound.baseManifest, git("show", `${TARGET.baseSHA}:package.json`));
  assert.deepEqual(bound.baseLock, git("show", `${TARGET.baseSHA}:pnpm-lock.yaml`));
  assert.deepEqual(bound.protectionObservation, HOSTED_PROTECTION_OBSERVATION);
  assert.equal(
    await checkSourceSuccessor(bound.evidence, bound.baseManifest, bound.baseLock, sourceSHA),
    "bounded-b304-policy-source-installation",
  );
  const stable = structuredClone(f.state);
  for (const mutate of [
    () => {
      f.state.pull.head.sha = "e".repeat(40);
    },
    () => {
      f.state.pull.user.id = 1;
    },
    () => {
      f.state.branch = "e".repeat(40);
    },
    () => {
      f.state.source = "e".repeat(40);
    },
    () => {
      f.state.sourceProtected = false;
    },
    () => {
      f.state.runAttempt = 3;
    },
    () => {
      f.state.lock.enforcement = "disabled";
    },
    () => {
      f.state.main.rules.pop();
    },
    () => {
      f.state.fork = true;
    },
  ]) {
    Object.assign(f.state, structuredClone(stable));
    mutate();
    await assert.rejects(bound.recheck());
  }
  Object.assign(f.state, structuredClone(stable));
  await bound.recheck();
});

void test("collector rejects incomplete file evidence and forged blob bytes rather than deferring to a successful job", async () => {
  const files = collectorFixture();
  files.state.files.pop();
  await assert.rejects(
    collectSourceEvidence(files.api, executorFromEnvironment(pushEnvironment())),
    /file|count/iu,
  );
  const blob = collectorFixture();
  blob.state.corruptBlob = true;
  await assert.rejects(
    collectSourceEvidence(blob.api, executorFromEnvironment(pushEnvironment())),
    /blob|content/iu,
  );
});

void test("collector refuses an authenticated reusable event before provider IO", async () => {
  const f = collectorFixture(true),
    executor = executorFromEnvironment(f.env, f.event);
  assert.equal(executor.mode, "reusable");
  assert.equal(executor.sourceSHA, sourceSHA);
  assert.equal(executor.callerWorkflowSHA, f.state.pull.base.sha);
  let reads = 0;
  await assert.rejects(
    collectSourceEvidence(
      {
        get: async () => {
          reads++;
          throw new Error("Reusable execution must not reach a provider read");
        },
      },
      executor,
    ),
    /Finite-only successor refuses reusable/u,
  );
  assert.equal(reads, 0);
  for (const path of [CALLER_WORKFLOW, ADR_PATH, EVIDENCE_PATH, ...qualityHelpers]) {
    const changed = collectorFixture(true, path);
    await assert.rejects(
      collectSourceEvidence(changed.api, executorFromEnvironment(changed.env, changed.event)),
      /Finite-only successor refuses reusable/u,
    );
  }
});
void test("push execution binds actual called-workflow provenance and a genuine staging attempt", () => {
  assert.equal(executorFromEnvironment(pushEnvironment()).runAttempt, 2);
  for (const [key, value] of [
    ["SOURCE_WORKFLOW_SHA", "0".repeat(40)],
    ["SOURCE_WORKFLOW_REPOSITORY", "other/repo"],
    ["SOURCE_WORKFLOW_PATH", ".github/workflows/other.yml"],
    ["GITHUB_REF", "refs/heads/main"],
    ["GITHUB_RUN_ATTEMPT", "0"],
    ["GITHUB_EVENT_NAME", "pull_request"],
  ]) {
    assert.throws(() => executorFromEnvironment({ ...pushEnvironment(), [key!]: value }));
  }
});

void test("reusable envelope parsing retains genuine refusal coordinates without granting execution", () => {
  const value = pull();
  const env = {
    ...pushEnvironment(),
    GITHUB_EVENT_NAME: "pull_request_target",
    GITHUB_REF: "refs/heads/main",
    GITHUB_SHA: value.base.sha,
    GITHUB_WORKFLOW_SHA: value.base.sha,
    GITHUB_WORKFLOW_REF: `${TARGET.repository}/${CALLER_WORKFLOW}@refs/heads/main`,
    SOURCE_WORKFLOW_REF: `${TARGET.repository}/${SOURCE_WORKFLOW}@${sourceSHA}`,
  };
  const executor = executorFromEnvironment(env, { pull_request: value });
  assert.equal(executor.mode, "reusable");
  assert.equal(executor.sourceSHA, sourceSHA);
  assert.equal(executor.callerWorkflowSHA, value.base.sha);
  assert.equal(executor.targetHeadSHA, value.head.sha);
  assert.notEqual(executor.sourceSHA, executor.callerWorkflowSHA);
  for (const [key, changed] of [
    ["SOURCE_WORKFLOW_REF", `${TARGET.repository}/${SOURCE_WORKFLOW}@refs/heads/main`],
    ["GITHUB_SHA", value.head.sha],
    ["GITHUB_WORKFLOW_SHA", value.head.sha],
    ["GITHUB_WORKFLOW_REF", `${TARGET.repository}/${SOURCE_WORKFLOW}@refs/heads/main`],
  ]) {
    assert.throws(() =>
      executorFromEnvironment({ ...env, [key!]: changed }, { pull_request: value }),
    );
  }
});

void test("staging lock accepts GitHub normalized update or explicit false and rejects weakened variants", () => {
  assert.equal(assertStagingProtection([stagingLock()]), 1);
  const explicit = stagingLock();
  Object.assign(explicit.rules[0]!, { parameters: { update_allows_fetch_and_merge: false } });
  assert.equal(assertStagingProtection([explicit]), 1);
  for (const parameters of [
    null,
    {},
    { update_allows_fetch_and_merge: true },
    { update_allows_fetch_and_merge: false, extra: true },
  ]) {
    const value = stagingLock();
    Object.assign(value.rules[0]!, { parameters });
    assert.throws(() => assertStagingProtection([value]));
  }
  for (const mutate of [
    (value: ReturnType<typeof stagingLock>) => {
      value.enforcement = "disabled";
    },
    (value: ReturnType<typeof stagingLock>) => {
      value.bypass_actors = [{}];
    },
    (value: ReturnType<typeof stagingLock>) => {
      value.current_user_can_bypass = "always";
    },
    (value: ReturnType<typeof stagingLock>) => {
      value.conditions.ref_name.include = ["~ALL"];
    },
  ]) {
    const value = stagingLock();
    mutate(value);
    assert.throws(() => assertStagingProtection([value]));
  }
});

void test("hosted public-read protection never certifies private bypass actors", () => {
  const hidden = Object.fromEntries(
    Object.entries(stagingLock()).filter(
      ([key]) => !["bypass_actors", "current_user_can_bypass"].includes(key),
    ),
  );
  assert.equal(assertStagingProtection([hidden], "public_read"), 1);
  assert.throws(() => assertStagingProtection([hidden], "owner_full"));
  assert.deepEqual(HOSTED_PROTECTION_OBSERVATION, {
    mode: "public_read",
    privateBypass: "not_attested",
    ownerFullReadRequiredForCutover: true,
  });
  assert.throws(() => assertStagingProtection([{ ...hidden, bypass_actors: null }], "public_read"));
});

void test("main cutover exchanges exactly three predecessors and preserves every remaining context", () => {
  const value = protection();
  const required = value.main.rules.find((rule) => rule.type === "required_status_checks")!;
  for (const names of [
    contexts,
    [...contexts, SOURCE_CONTEXT],
    [...contexts.filter((name) => !PREDECESSOR_CONTEXTS.includes(name)), SOURCE_CONTEXT],
  ]) {
    Object.assign(required, statusRule(names));
    assertMainProtection(value.main, value.identity);
  }
  for (const removed of PREDECESSOR_CONTEXTS) {
    Object.assign(
      required,
      statusRule([...contexts.filter((name) => name !== removed), SOURCE_CONTEXT]),
    );
    assert.throws(() => assertMainProtection(value.main, value.identity), /transition/u);
  }
  for (const missing of ["check", "trusted-validation"]) {
    Object.assign(
      required,
      statusRule([
        ...contexts.filter((name) => name !== missing && !PREDECESSOR_CONTEXTS.includes(name)),
        SOURCE_CONTEXT,
      ]),
    );
    assert.throws(() => assertMainProtection(value.main, value.identity));
  }
  Object.assign(required, statusRule(contexts));
  value.identity.rules[0]!.parameters.required_status_checks[0]!.integration_id = 1;
  assert.throws(() => assertMainProtection(value.main, value.identity));
});

void test("main-only transition rejects adding, replacing or removing the continuous identity requirement", () => {
  for (const names of [["commit-author-identity", SOURCE_CONTEXT], [SOURCE_CONTEXT], []]) {
    const value = protection();
    value.identity.rules[0] = statusRule(names);
    assert.throws(() => assertMainProtection(value.main, value.identity), /Identity requirement/u);
    for (const phase of ["add", "retire"] as const) {
      assert.throws(
        () => planProtectionTransition(value.main, value.identity, phase),
        /Identity requirement/u,
      );
    }
  }
});

void test("status transport refuses every legacy context and any unrelated new context", async () => {
  const api = createGitHubReadApi("synthetic-token-never-sent");
  for (const context of [
    ...contexts,
    "commit-author-identity",
    "owner-name-alias-retirement-source-v1",
    "other-new-context",
  ]) {
    await assert.rejects(
      async () =>
        api.postStatus(TARGET.headSHA, {
          context,
          state: "success",
          target_url: "https://example.test",
          description: "TEST",
        }),
      /context|unowned|legacy/iu,
    );
  }
});

void test("a finite push publisher revokes its old success when live target metadata moved", async () => {
  const posts: string[] = [];
  const value = pull();
  value.head.sha = "e".repeat(40);
  const api: GitHubStatusApi = {
    get: async () => value,
    postStatus: async (_head, status) => {
      posts.push(status.state);
      return {};
    },
  };
  await assert.rejects(publishSourceSuccessor(api, executorFromEnvironment(pushEnvironment())));
  assert.deepEqual(posts, ["pending", "failure"]);
});

void test("publisher marks only its own new context pending then failure when source verification fails", async () => {
  const posted: { context: string; state: string; head: string }[] = [];
  const primaryError = new Error("TEST protected source API unavailable");
  const api: GitHubStatusApi = {
    get: async (path) => {
      if (path.endsWith(`/pulls/${TARGET.pullRequest}`)) {
        return pull();
      }
      throw primaryError;
    },
    postStatus: async (head, status) => {
      posted.push({ head, context: status.context, state: status.state });
      return {};
    },
  };
  await assert.rejects(
    publishSourceSuccessor(api, executorFromEnvironment(pushEnvironment())),
    (error: unknown) => {
      assert.equal(error, primaryError);
      return true;
    },
  );
  assert.deepEqual(posted, [
    { head: TARGET.headSHA, context: SOURCE_CONTEXT, state: "pending" },
    { head: TARGET.headSHA, context: SOURCE_CONTEXT, state: "failure" },
  ]);
});

void test("publisher preserves source refusal and failed failure-status write together", async () => {
  const primaryError = new Error("TEST protected source API unavailable");
  const statusError = new Error("TEST failure status unavailable");
  const posted: { context: string; state: string; head: string }[] = [];
  const api: GitHubStatusApi = {
    get: async (path) => {
      if (path.endsWith(`/pulls/${TARGET.pullRequest}`)) {
        return pull();
      }
      throw primaryError;
    },
    postStatus: async (head, status) => {
      posted.push({ head, context: status.context, state: status.state });
      if (status.state === "failure") {
        throw statusError;
      }
      return {};
    },
  };
  await assert.rejects(
    publishSourceSuccessor(api, executorFromEnvironment(pushEnvironment())),
    (error: unknown) => {
      assert.ok(error instanceof AggregateError);
      assert.deepEqual(error.errors, [primaryError, statusError]);
      assert.equal(error.cause, primaryError);
      assert.equal(
        error.message,
        "Source publication failed and its failure status could not be recorded",
      );
      return true;
    },
  );
  assert.deepEqual(posted, [
    { head: TARGET.headSHA, context: SOURCE_CONTEXT, state: "pending" },
    { head: TARGET.headSHA, context: SOURCE_CONTEXT, state: "failure" },
  ]);
});

void test("publisher preserves pending and failure-status write errors without reading source", async () => {
  const primaryError = new Error("TEST pending status unavailable");
  const statusError = new Error("TEST failure status unavailable");
  const posted: { context: string; state: string; head: string }[] = [];
  let sourceReads = 0;
  const api: GitHubStatusApi = {
    get: async () => {
      sourceReads += 1;
      throw new Error("TEST source must not be read after the pending write fails");
    },
    postStatus: async (head, status) => {
      posted.push({ head, context: status.context, state: status.state });
      throw status.state === "pending" ? primaryError : statusError;
    },
  };
  await assert.rejects(
    publishSourceSuccessor(api, executorFromEnvironment(pushEnvironment())),
    (error: unknown) => {
      assert.ok(error instanceof AggregateError);
      assert.deepEqual(error.errors, [primaryError, statusError]);
      assert.equal(error.cause, primaryError);
      return true;
    },
  );
  assert.equal(sourceReads, 0);
  assert.deepEqual(posted, [
    { head: TARGET.headSHA, context: SOURCE_CONTEXT, state: "pending" },
    { head: TARGET.headSHA, context: SOURCE_CONTEXT, state: "failure" },
  ]);
});

void test("publisher job evidence requires current-attempt decisive tests and semantics rather than skipped steps", async () => {
  const input = executorFromEnvironment(pushEnvironment());
  assert.ok("pullRequest" in input);
  const executor = { ...input, sourceTreeSHA: TARGET.baseTreeSHA };
  const jobs = [
    { id: 1, name: "qualify", decisive: "Exercise accepting and rejecting source successor cases" },
    { id: 2, name: "source", decisive: "Verify actual protected source semantics" },
  ].map((job) => ({
    ...job,
    run_id: executor.runId,
    run_attempt: executor.runAttempt,
    head_sha: executor.sourceSHA,
    status: "completed",
    conclusion: "success",
    steps: [
      { name: "Set up job", status: "completed", conclusion: "success" },
      { name: job.decisive, status: "completed", conclusion: "success" },
    ],
  }));
  const api: GitHubReadApi = { get: async () => ({ total_count: jobs.length, jobs }) };
  await assertCurrentSuccessfulJobs(api, executor);
  for (const index of [0, 1]) {
    jobs[index]!.steps[1]!.conclusion = "skipped";
    await assert.rejects(
      assertCurrentSuccessfulJobs(api, executor),
      /decisive|step|semantic|test/iu,
    );
    jobs[index]!.steps[1]!.conclusion = "success";
  }
  jobs[1]!.run_attempt++;
  await assert.rejects(assertCurrentSuccessfulJobs(api, executor), /attempt|succeed/iu);
});

void test("independent Git object oracle checks that complete-tree fixtures are genuine", () => {
  const bytes = git("cat-file", "tree", TARGET.baseTreeSHA);
  assert.equal(hash("tree", bytes), TARGET.baseTreeSHA);
  const fixture = ordinaryFixture();
  const parsed = parseCompleteTree(fixture.envelope.headTree, fixture.envelope.headTree.sha);
  assert.equal(parsed.sha, fixture.envelope.headTree.sha);
});

function identityFixture() {
  const value = pull(),
    account = { type: "User", login: "777genius", id: 13103045 };
  value.commits = 1; // This metadata fixture models one complete current-head commit.
  const commit = {
    sha: value.head.sha,
    author: { ...account } as unknown,
    committer: { ...account } as unknown,
    commit: {
      author: { name: "Илия", email: "iliyazelenkog@gmail.com" },
      committer: { name: "iliya", email: "iliyazelenkog@gmail.com" },
    },
  };
  return { pull: value, commit, open: [value] };
}

void test("source identity accepts all four exact canonical and Cyrillic owner-name combinations", () => {
  for (const author of ["iliya", "Илия"]) {
    for (const committer of ["iliya", "Илия"]) {
      const f = identityFixture();
      f.commit.commit.author.name = author;
      f.commit.commit.committer.name = committer;
      assert.ok(assertCommitIdentity(f.pull, [f.commit], f.open));
    }
  }
});

void test("owner account associations never admit alternate emails or unapproved raw names in either role", () => {
  for (const role of ["author", "committer"] as const) {
    for (const person of [
      { name: "iliya", email: "alternate@example.test" },
      { name: "Илия", email: "13103045+777genius@users.noreply.github.com" },
      { name: "Another human name", email: "iliyazelenkog@gmail.com" },
      { name: "Iliya", email: "iliyazelenkog@gmail.com" },
      { name: "iliya ", email: "iliyazelenkog@gmail.com" },
    ]) {
      const f = identityFixture();
      f.commit.commit[role] = person;
      assert.throws(() => assertCommitIdentity(f.pull, [f.commit], f.open), /exact iliya/u);
    }
  }
});

void test("raw owner claims, mixed roles and forged account IDs cannot replace BOTH owner associations", () => {
  const foreign = { type: "User", login: "external-human", id: 42 };
  for (const role of ["author", "committer"] as const) {
    for (const account of [
      null,
      foreign,
      { type: "Bot", login: "777genius", id: 13103045 },
      { type: "User", login: "777genius", id: 42 },
    ]) {
      const f = identityFixture();
      f.commit[role] = account;
      assert.throws(() => assertCommitIdentity(f.pull, [f.commit], f.open));
    }
  }
  for (const person of [
    { name: "777genius", email: "unassociated@example.test" },
    { name: "Other person", email: "iliyazelenkog@gmail.com" },
    { name: "iliya", email: "unassociated@example.test" },
    { name: "Илия", email: "unassociated@example.test" },
    { name: "ИЛИЯ", email: "unassociated@example.test" },
  ]) {
    const f = identityFixture();
    f.commit.author = null;
    f.commit.commit.author = person;
    f.commit.committer = foreign;
    assert.throws(() => assertCommitIdentity(f.pull, [f.commit], f.open));
  }
});

void test("owner associations do not admit Bot, technical, malformed or Codex metadata in either source role", () => {
  for (const role of ["author", "committer"] as const) {
    for (const person of [
      { name: "GitHub", email: "noreply@github.com" },
      { name: "codex", email: "person@example.test" },
      { name: "OpenAI Codex", email: "person@example.test" },
      { name: "person", email: "openai@openai.com" },
      { name: "person[bot]", email: "person@example.test" },
      { name: "person\nforged", email: "person@example.test" },
      { name: " ", email: "person@example.test" },
      { name: "person", email: "two@@example.test" },
    ]) {
      const f = identityFixture();
      f.commit.commit[role] = person;
      assert.throws(() => assertCommitIdentity(f.pull, [f.commit], f.open));
    }
  }
});

void test("external human attribution and its technical committer retain the existing contributor flow", () => {
  const f = identityFixture();
  f.pull.user = { type: "User", login: "external-human", id: 42 };
  f.commit.author = { type: "User", login: "external-human", id: 42 };
  f.commit.committer = { type: "User", login: "web-flow", id: 19864447 };
  f.commit.commit = {
    author: { name: "External Person", email: "person@example.test" },
    committer: { name: "GitHub", email: "noreply@github.com" },
  };
  assert.ok(assertCommitIdentity(f.pull, [f.commit], f.open));
  f.commit.author = null;
  assert.ok(assertCommitIdentity(f.pull, [f.commit], f.open));
  f.commit.author = { type: "User", login: "external-human", id: 42 };
  f.commit.commit.author.name = "Илия";
  assert.ok(assertCommitIdentity(f.pull, [f.commit], f.open));
});

void test("identity proof rejects incomplete, duplicate, non-current and oversized commit evidence", () => {
  for (const count of [0, 251]) {
    const f = identityFixture();
    f.pull.commits = count;
    assert.throws(() => assertCommitIdentity(f.pull, [f.commit], f.open));
  }
  const f = identityFixture();
  assert.throws(() => assertCommitIdentity(f.pull, [], f.open));
  assert.throws(() => assertCommitIdentity(f.pull, [{ ...f.commit, sha: "e".repeat(40) }], f.open));
  f.pull.commits = 2;
  assert.throws(() => assertCommitIdentity(f.pull, [f.commit, f.commit], f.open));
});

void test("same-head Bot PRs block the shared status even when a genuine owner PR is valid", async () => {
  const f = collectorFixture(),
    bound = await collectSourceEvidence(f.api, executorFromEnvironment(f.env));
  f.state.openPulls = [
    f.state.pull,
    { ...f.state.pull, number: 999, user: { type: "Bot", login: "renovate[bot]", id: 42 } },
  ];
  await assert.rejects(bound.recheck(), /conflicting|Bot|head/iu);
  f.state.openPulls = [];
  await assert.rejects(bound.recheck(), /head/iu);
});

void test("identity associations are reread on the finite target and the exact canary", async () => {
  for (const canary of [false, true]) {
    const f = collectorFixture(canary, undefined, canary),
      input = executorFromEnvironment(f.env, canary ? canaryEvent(f) : f.event),
      bound = await collectSourceEvidence(f.api, input);
    const changed = identityFixture().commit;
    changed.sha = f.state.pull.head.sha;
    changed.committer = { id: 42, type: "User", login: "777genius" };
    f.state.commits = [...f.state.commits.slice(0, -1), changed];
    await assert.rejects(bound.recheck(), /associat|owner|author|identity/iu);
  }
});
const canaryEvent = (f: ReturnType<typeof collectorFixture>): object => ({
  repository,
  ref: f.env.GITHUB_REF,
  after: f.env.GITHUB_SHA,
  deleted: false,
});

void test("canonical canary is an inputless push caller pinned to source and cannot execute target code", async () => {
  await assertCanaryWorkflow(
    Buffer.from(stringify(canaryWorkflowDefinition(sourceSHA))),
    sourceSHA,
  );
  for (const extra of [
    { secrets: "inherit" },
    { with: { target: TARGET.headSHA } },
    { steps: [{ run: "echo unsafe" }] },
  ]) {
    const definition = canaryWorkflowDefinition(sourceSHA);
    Object.assign(definition, {
      jobs: { source: { uses: `${TARGET.repository}/${SOURCE_WORKFLOW}@${sourceSHA}`, ...extra } },
    });
    await assert.rejects(assertCanaryWorkflow(Buffer.from(stringify(definition)), sourceSHA));
  }
  await assert.rejects(
    assertCanaryWorkflow(
      Buffer.from(stringify(canaryWorkflowDefinition("e".repeat(40)))),
      sourceSHA,
    ),
  );
});

void test("genuine canary push derives its unique current target from actual head and branch without changing main", async () => {
  const f = collectorFixture(true, undefined, true),
    input = executorFromEnvironment(f.env, canaryEvent(f));
  assert.equal(input.mode, "canary");
  assert.ok(!("pullRequest" in input));
  const bound = await collectSourceEvidence(f.api, input);
  assert.equal(bound.executor.targetBaseSHA, f.state.pull.base.sha);
  assert.equal(bound.executor.targetHeadSHA, f.env.GITHUB_SHA);
  assert.ok(
    !bound.baseTree.entries.has(CALLER_WORKFLOW),
    "Bootstrap must not require a previously installed main caller",
  );
  assert.equal(
    await checkSourceSuccessor(bound.evidence, bound.baseManifest, bound.baseLock, sourceSHA),
    "noop",
  );
  for (const [key, value] of [
    ["GITHUB_SHA", "e".repeat(40)],
    ["GITHUB_WORKFLOW_SHA", sourceSHA],
    ["GITHUB_REF", "refs/heads/unapproved"],
    ["SOURCE_WORKFLOW_REF", `${TARGET.repository}/${SOURCE_WORKFLOW}@refs/heads/main`],
  ]) {
    assert.throws(() => executorFromEnvironment({ ...f.env, [key!]: value }, canaryEvent(f)));
  }
});

void test("canary cannot choose a missing, duplicate, different-repository or moved PR", async () => {
  const f = collectorFixture(true, undefined, true),
    input = executorFromEnvironment(f.env, canaryEvent(f));
  for (const values of [
    [],
    [f.state.pull, f.state.pull],
    [
      {
        ...f.state.pull,
        head: { ...f.state.pull.head, repo: { id: 42, full_name: "foreign/repo" } },
      },
    ],
  ]) {
    f.state.openPulls = values;
    await assert.rejects(resolveExecutionTarget(f.api, input), /exactly one/iu);
  }
  f.state.openPulls = undefined;
  const resolved = await resolveExecutionTarget(f.api, input);
  f.state.pull.head.ref = "qualification/unapproved";
  await assert.rejects(resolveExecutionTarget(f.api, resolved), /exactly one/iu);
});

void test("protected-input negative canary reaches the real frozen verifier and fails its source semantics", async () => {
  const f = collectorFixture(true, "governance/commit-author-identity.json", true);
  const bound = await collectSourceEvidence(f.api, executorFromEnvironment(f.env, canaryEvent(f)));
  await assert.rejects(
    checkSourceSuccessor(bound.evidence, bound.baseManifest, bound.baseLock, sourceSHA),
    preservedSourceRefusal(/protected|identity|changed/iu),
  );
});

void test("installed immutable runtime v4 branch and lock remain required and are reread", async () => {
  const f = collectorFixture(),
    bound = await collectSourceEvidence(f.api, executorFromEnvironment(f.env));
  f.state.previousSource = "e".repeat(40);
  await assert.rejects(bound.recheck(), /frozen|v2/iu);
  f.state.previousSource = PREVIOUS_SOURCE_SHA;
  f.state.previousProtected = false;
  await assert.rejects(bound.recheck(), /frozen|v2/iu);
  f.state.previousProtected = true;
  f.state.previousLock.rules.pop();
  await assert.rejects(bound.recheck(), /lock/iu);
  for (const path of PREVIOUS_SOURCE_INPUTS) {
    const ordinary = ordinaryFixture();
    change(ordinary, path, Buffer.from("unreviewed predecessor authority edit TEST\n"));
    await assert.rejects(
      checkSourceSuccessor(ordinary.envelope, ordinary.baseManifest, ordinary.baseLock, sourceSHA),
      preservedSourceRefusal(/protected/iu),
    );
  }
});

const withoutStatuses = (rules: readonly unknown[]): unknown[] =>
  rules.filter((rule) => mapping(rule).type !== "required_status_checks");

function canonicalStatusRequirements(value: Record<string, unknown>): Record<string, unknown> {
  const normalized = structuredClone(value);
  const status = records(normalized.rules).find((rule) => rule.type === "required_status_checks");
  assert.ok(status);
  const parameters = mapping(status.parameters);
  parameters.required_status_checks = records(parameters.required_status_checks).toSorted(
    (left, right) =>
      String(left.context) < String(right.context)
        ? -1
        : String(left.context) > String(right.context)
          ? 1
          : 0,
  );
  return normalized;
}

void test("main-only cutover preserves identity and cannot retire the predecessor before additive readback", () => {
  const f = protection(),
    original = structuredClone(f);
  assert.throws(
    () => planProtectionTransition(f.main, f.identity, "retire"),
    /owners AND|bridge/iu,
  );
  const added = planProtectionTransition(f.main, f.identity, "add");
  assert.deepEqual(f, original, "Proposal generator must not mutate observed protections");
  assert.deepEqual(
    added.identity,
    original.identity,
    "Adding the quality successor must preserve the entire identity ruleset",
  );
  const retired = planProtectionTransition(added.main, added.identity, "retire");
  assertMainProtection(retired.main, retired.identity);
  assert.deepEqual(
    retired.identity,
    original.identity,
    "Retiring the quality predecessor must preserve the entire identity ruleset",
  );
  assert.deepEqual(
    withoutStatuses(arrayValues(retired.main.rules)),
    withoutStatuses(original.main.rules),
  );
  assert.deepEqual(retired.main.conditions, original.main.conditions);
  assert.deepEqual(retired.main.bypass_actors, original.main.bypass_actors);
  assert.deepEqual(retired.identity.bypass_actors, original.identity.bypass_actors);
  assert.throws(
    () => planProtectionTransition(added.main, added.identity, "add"),
    /Add requires|already/iu,
  );
  const hidden = structuredClone(f);
  Reflect.deleteProperty(hidden.main, "bypass_actors");
  assert.throws(() => planProtectionTransition(hidden.main, hidden.identity, "add"), /bypass/iu);
});

const assertNoTargetFetch = (steps: readonly Record<string, unknown>[]): void => {
  for (const step of steps) {
    if (typeof step.run === "string") {
      assert.doesNotMatch(
        step.run,
        /\bgit\s+fetch\b|execFileSync\(\s*["']git["'][\s\S]*?["']fetch["']/u,
        "The immutable source must retain target history rather than fetch an unreferenced target",
      );
    }
  }
};

void test("source history retains the exact policy target without a separate target fetch", async () => {
  git("merge-base", "--is-ancestor", TARGET.headSHA, "HEAD");
  assert.equal(
    git("rev-parse", TARGET.headSHA + "^{tree}")
      .toString()
      .trim(),
    TARGET.headTreeSHA,
  );
  const workflow = mapping(
    parse(await readFile(new URL("../" + SOURCE_WORKFLOW, import.meta.url), "utf8")),
  );
  for (const job of Object.values(mapping(workflow.jobs))) {
    assertNoTargetFetch(records(mapping(job).steps));
  }
  assert.throws(() => assertNoTargetFetch([{ run: "git fetch origin target" }]));
  assert.throws(() =>
    assertNoTargetFetch([{ run: "execFileSync('git', ['fetch', 'origin', 'target'])" }]),
  );
});

void test("the defining workflow runs only source-owned code, frozen installs and unconditional owned publication", async () => {
  const workflow = mapping(
    parse(await readFile(new URL(`../${SOURCE_WORKFLOW}`, import.meta.url), "utf8")),
  );
  const jobs = mapping(workflow.jobs);
  const publish = mapping(jobs.publish),
    qualifySteps = records(mapping(jobs.qualify).steps);

  assert.deepEqual(workflow.on, {
    push: { branches: [SOURCE_REF.slice("refs/heads/".length)] },
    workflow_call: null,
  });
  assert.deepEqual(Object.keys(jobs), ["qualify", "source", "publish"]);
  for (const [jobName, rawJob] of Object.entries(jobs)) {
    const job = mapping(rawJob),
      steps = records(job.steps);
    const checkouts = steps.filter(
      (step) => typeof step.uses === "string" && step.uses.startsWith("actions/checkout@"),
    );
    assert.equal(checkouts.length, 1);
    assert.deepEqual(checkouts[0]!.with, {
      repository: "${{ job.workflow_repository }}",
      ref: "${{ job.workflow_sha }}",
      "fetch-depth": 0,
      "persist-credentials": false,
    });
    assert.ok(
      steps
        .filter((step) => step.uses !== undefined)
        .every((step) => /@[0-9a-f]{40}$/u.test(String(step.uses))),
    );
    for (const setup of steps.filter(
      (step) => typeof step.uses === "string" && step.uses.startsWith("actions/setup-node@"),
    )) {
      assert.equal(
        mapping(setup.with).cache,
        undefined,
        "setup-node caching would execute pnpm before the hook-free proof",
      );
      assert.equal(
        mapping(setup.with)["package-manager-cache"],
        false,
        "Automatic package-manager cache detection must remain disabled",
      );
    }
    for (const setup of steps.filter(
      (step) => typeof step.uses === "string" && step.uses.startsWith("pnpm/action-setup@"),
    )) {
      assert.equal(
        mapping(setup.with).run_install,
        false,
        "Package-manager setup must not install checkout inputs before the proof",
      );
      assert.equal(
        mapping(setup.with).cache,
        false,
        "Package-manager setup must not restore or save its own store cache",
      );
      const setupIndex = steps.indexOf(setup);
      const preflightIndex = steps.findIndex(
        (step) => step.run === "node scripts/runtime-admission-source-successor-v17.ts preflight",
      );
      const metadataIndex = steps.findIndex(
        (step) => step.run === "node scripts/runtime-admission-source-successor-v17.ts bootstrap",
      );
      const nodeIndex = steps.findIndex(
        (step) => typeof step.uses === "string" && step.uses.startsWith("actions/setup-node@"),
      );
      assert.ok(
        nodeIndex >= 0 &&
          preflightIndex > nodeIndex &&
          setupIndex > preflightIndex &&
          metadataIndex > setupIndex,
        "Each runner must select Node26, then prove builtin-only source inputs BEFORE action-setup self-update or scoped pnpm reads",
      );
      assert.ok(
        steps
          .slice(0, preflightIndex)
          .every((step) => !/\bpnpm\s/u.test(typeof step.run === "string" ? step.run : "")),
        "No shell pnpm execution may precede the runner's builtin-only preflight",
      );
    }
    if (jobName !== "publish") {
      assert.ok(
        steps.some(
          (step) =>
            step.run ===
            (jobName === "qualify"
              ? "pnpm install --frozen-lockfile"
              : "pnpm install --frozen-lockfile --ignore-scripts --ignore-pnpmfile"),
        ),
      );
    }
  }
  assert.equal(publish.if, "always()");
  assert.deepEqual(publish.needs, ["qualify", "source"]);
  assert.deepEqual(publish.permissions, {
    actions: "read",
    contents: "read",
    "pull-requests": "read",
    statuses: "write",
  });
  assert.ok(
    qualifySteps.some(
      (step) =>
        step.run ===
        "node scripts/compiler-floor.ts\npnpm exec stack-toolchain compile --project tsconfig.runtime-admission-source-successor-v17.json\n",
    ),
  );
  const bootstrap = qualifySteps.findIndex(
    (step) => step.run === "node scripts/runtime-admission-source-successor-v17.ts bootstrap",
  );
  const rootInstall = qualifySteps.findIndex(
    (step) => step.run === "pnpm install --frozen-lockfile",
  );
  const childInstall = qualifySteps.findIndex(
    (step) =>
      step.run ===
      "pnpm --dir tools/renovate-validation install --frozen-lockfile --ignore-scripts",
  );
  const childBuild = qualifySteps.findIndex(
    (step) => step.run === "pnpm --dir tools/renovate-validation run build:native",
  );
  assert.ok(
    qualifySteps
      .slice(0, bootstrap)
      .every((step) => !/\bpnpm\s/u.test(typeof step.run === "string" ? step.run : "")),
    "No package-manager shell command may run before the hook-free proof",
  );
  assert.ok(
    bootstrap >= 0 &&
      rootInstall > bootstrap &&
      childInstall > rootInstall &&
      childBuild > childInstall,
    "Hook-free source proof must precede both real frozen installs and the managed Node24 native build",
  );
  const full = qualifySteps.findIndex((step) => step.run === "pnpm check");
  const binding = qualifySteps.findIndex(
    (step) => step.run === "node scripts/runtime-admission-source-successor-v17.ts qualify",
  );
  assert.ok(
    full > childBuild && binding > full,
    "Full central quality suite must succeed before live source binding",
  );
});

void test("a Bot cannot replace the finite owner or retain a shared success", async () => {
  const f = collectorFixture(),
    bot = { type: "Bot", login: "renovate[bot]", id: 42 };
  f.state.pull.user = bot;
  const posted: { head: string; context: string; state: string }[] = [];
  const api: GitHubStatusApi = {
    ...f.api,
    postStatus: async (head, value) => {
      posted.push({ head, context: value.context, state: value.state });
      return {};
    },
  };
  await assert.rejects(
    publishSourceSuccessor(api, executorFromEnvironment(f.env)),
    /Live exact runtime\/admission tuple drift/u,
  );
  assert.deepEqual(posted, [
    { head: f.state.pull.head.sha, context: SOURCE_CONTEXT, state: "pending" },
    { head: f.state.pull.head.sha, context: SOURCE_CONTEXT, state: "failure" },
  ]);
});

void test("the full central test route reaches the actual dedicated strict successor compiler and exact census", async () => {
  const project = JSON.parse(
    await readFile(
      new URL("../tsconfig.runtime-admission-source-successor-v17.json", import.meta.url),
      "utf8",
    ),
  ) as unknown;
  const files = [
    "scripts/runtime-admission-source-successor-v17.ts",
    "scripts/runtime-admission-source-successor-v17-target.ts",
    "scripts/runtime-admission-source-successor-v17.test.ts",
    "scripts/runtime-admission-source-successor-v16-target.ts",
    "scripts/runtime-admission-source-successor-v14-target.ts",
    "scripts/runtime-admission-source-successor-v7-owners.ts",
    "scripts/runtime-admission-source-successor-v7-owners.test.ts",
    "scripts/runtime-admission-source-successor-v7-target.ts",
    "scripts/runtime-admission-source-successor-v14-target.test.ts",
    "scripts/runtime-admission-source-successor-v14-provider.ts",
  ];
  assert.deepEqual(project, { extends: "./tsconfig.tooling.json", include: files });
  const owner = createRequire(
    createRequire(new URL("../package.json", import.meta.url)).resolve(
      "stack-toolchain/package.json",
    ),
  );
  const args = [
    join(dirname(owner.resolve("typescript/package.json")), "bin/tsc"),
    "--project",
    "tsconfig.runtime-admission-source-successor-v17.json",
  ];
  const options = {
    cwd: new URL("../", import.meta.url),
    timeout: 30_000,
    maxBuffer: 1024 * 1024,
    encoding: "utf8" as const,
  };
  const effective = mapping(
    JSON.parse(execFileSync(process.execPath, [...args, "--showConfig"], options)),
  );
  const compilerOptions = mapping(effective.compilerOptions);

  assert.deepEqual(
    effective.files,
    files.map((path) => `./${path}`),
  );
  for (const option of [
    "strict",
    "noEmit",
    "noUncheckedIndexedAccess",
    "exactOptionalPropertyTypes",
  ]) {
    assert.equal(compilerOptions[option], true);
  }
  assert.notEqual(compilerOptions.noCheck, true);
  const compiled = execFileSync(process.execPath, [...args, "--listFiles"], options)
    .trim()
    .split("\n");
  assert.deepEqual(
    compiled
      .filter(
        (path) =>
          path.includes("/scripts/runtime-admission-source-successor-v17.") ||
          path.includes("/scripts/runtime-admission-source-successor-v17-target.") ||
          path.includes("/scripts/runtime-admission-source-successor-v16-target.") ||
          path.includes("/scripts/runtime-admission-source-successor-v14-target.") ||
          path.includes("/scripts/runtime-admission-source-successor-v14-provider.") ||
          path.includes("/scripts/runtime-admission-source-successor-v7-owners.") ||
          path.includes("/scripts/runtime-admission-source-successor-v7-target."),
      )
      .map((path) => path.slice(path.indexOf("/scripts/") + 1))
      .toSorted(),
    files.toSorted(),
  );
  assert.ok(
    compiled.some((path) => path.endsWith("/scripts/check-docs-source-successor-v1.mts")),
    "Compile the real frozen dependency too",
  );
});

void test("a missing or closed canary PR cannot leave a previous shared-SHA success green", async () => {
  const f = collectorFixture(true, undefined, true),
    input = executorFromEnvironment(f.env, canaryEvent(f));
  f.state.openPulls = [];
  const posted: { head: string; context: string; state: string }[] = [];
  const api: GitHubStatusApi = {
    ...f.api,
    postStatus: async (head, value) => {
      posted.push({ head, context: value.context, state: value.state });
      return {};
    },
  };
  await assert.rejects(publishSourceSuccessor(api, input), /exactly one/iu);
  assert.deepEqual(posted, [
    { head: input.targetHeadSHA, context: SOURCE_CONTEXT, state: "pending" },
    { head: input.targetHeadSHA, context: SOURCE_CONTEXT, state: "failure" },
  ]);
});

void test("bootstrap configuration rejects every executable hook setting and preserves strict dependency checks", () => {
  const accepted = {
    engineStrict: true,
    strictPeerDependencies: true,
    verifyDepsBeforeRun: "error",
  };
  assertBootstrapConfiguration(accepted);
  for (const key of ["pnpmfile", "global-pnpmfile", "configDependencies"]) {
    for (const value of ["untrusted.cjs", [], {}]) {
      assert.throws(
        () => assertBootstrapConfiguration({ ...accepted, [key]: value }),
        /Executable pnpm setting/u,
      );
    }
  }
  for (const [key, value] of [
    ["engineStrict", false],
    ["strictPeerDependencies", false],
    ["verifyDepsBeforeRun", false],
    ["verifyDepsBeforeRun", "install"],
  ] as const) {
    assert.throws(
      () => assertBootstrapConfiguration({ ...accepted, [key]: value }),
      /enforcement|verification/u,
    );
  }
});

async function bootstrapFixture(t: { after(callback: () => Promise<void>): void }) {
  const directory = await mkdtemp(join(tmpdir(), "runtime-source-bootstrap-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const config = join(directory, "config"),
    bin = join(directory, "bin"),
    marker = join(directory, "pnpm-was-invoked");
  await mkdir(bin);
  await mkdir(config);
  await writeFile(join(bin, "pnpm"), `#!/bin/sh\nprintf invoked > '${marker}'\nexit 91\n`);
  await chmod(join(bin, "pnpm"), 0o755);
  const environment = {
    PATH: `${bin}:${process.env.PATH ?? ""}`,
    HOME: homedir(),
    XDG_CONFIG_HOME: config,
  };
  return { directory, root: pathToFileURL(`${directory}/`), environment, marker };
}

void test("pre-query bootstrap rejects custom/global hooks and config dependencies without starting pnpm", async (t) => {
  const f = await bootstrapFixture(t);
  await assertBootstrapEnvironment(f.root, f.environment);
  for (const key of [
    "pnpm_config_pnpmfile",
    "PNPM_CONFIG_GLOBAL_PNPMFILE",
    "pnpm_config_config_dependencies",
    "NPM_CONFIG_USERCONFIG",
  ]) {
    await assert.rejects(
      preflightBootstrap("a".repeat(40), f.root, { ...f.environment, [key]: "untrusted" }),
      /Ambient package-manager/u,
    );
    await assert.rejects(
      qualifyBootstrap("a".repeat(40), f.root, { ...f.environment, [key]: "untrusted" }),
      /Ambient package-manager/u,
    );
  }
  const global = join(f.directory, "config", "pnpm", "config.yaml");
  await mkdir(join(f.directory, "config", "pnpm"));
  await writeFile(global, "configDependencies:\n  untrusted-config: 1.0.0\n");
  await assert.rejects(
    qualifyBootstrap("a".repeat(40), f.root, f.environment),
    /global pnpm YAML/u,
  );
  await rm(global);
  await symlink(join(f.directory, "missing-global.yaml"), global);
  await assert.rejects(
    qualifyBootstrap("a".repeat(40), f.root, f.environment),
    /global pnpm YAML/u,
  );
  await rm(global);
  for (const directory of [".", "tools/renovate-validation"]) {
    await mkdir(join(f.directory, directory), { recursive: true });
    for (const name of [".pnpmfile.cjs", ".pnpmfile.mjs"]) {
      const hook = join(f.directory, directory, name);
      await writeFile(hook, "throw new Error('Untrusted hook executed');\n");
      await assert.rejects(
        qualifyBootstrap("a".repeat(40), f.root, f.environment),
        /hook files or symlinks/u,
      );
      await rm(hook);
      await symlink(join(f.directory, "missing-hook"), hook);
      await assert.rejects(
        qualifyBootstrap("a".repeat(40), f.root, f.environment),
        /hook files or symlinks/u,
      );
      await rm(hook);
    }
  }
  await assert.rejects(readFile(f.marker), { code: "ENOENT" });
});

void test("pre-query bootstrap binds every root and child install-control blob before starting pnpm", async (t) => {
  const f = await bootstrapFixture(t),
    checkout = join(f.directory, "checkout");
  execFileSync(
    "git",
    ["clone", "--shared", "--no-checkout", new URL("../", import.meta.url).pathname, checkout],
    { stdio: "pipe" },
  );
  const fixtureGit = (...args: string[]): string =>
    execFileSync("git", args, { cwd: checkout, encoding: "utf8", timeout: 20_000 }).trim();
  const preparedSource = git("rev-parse", "HEAD").toString().trim();
  fixtureGit("checkout", "--detach", preparedSource);
  const root = pathToFileURL(`${checkout}/`);
  await qualifyBootstrap(preparedSource, root, { ...f.environment, PATH: process.env.PATH ?? "" });
  await assert.rejects(readFile(f.marker), { code: "ENOENT" });
  for (const path of BOOTSTRAP_INPUTS) {
    const target = join(checkout, path),
      bytes = await readFile(target);
    await writeFile(
      target,
      Buffer.concat([bytes, Buffer.from("\n# unreviewed configDependencies fixture\n")]),
    );
    fixtureGit("add", "--", path);
    fixtureGit(
      "-c",
      "user.name=iliya",
      "-c",
      "user.email=iliyazelenkog@gmail.com",
      "commit",
      "-qm",
      "Untrusted install-control fixture",
    );
    await assert.rejects(
      qualifyBootstrap(fixtureGit("rev-parse", "HEAD"), root, f.environment),
      /install control differs/u,
    );
    fixtureGit("reset", "--hard", preparedSource);
  }
  await assert.rejects(readFile(f.marker), { code: "ENOENT" });
});

void test("bootstrap global configuration resolver matches pinned pnpm for empty and nonempty XDG", () => {
  assert.equal(
    bootstrapGlobalConfigPath({ XDG_CONFIG_HOME: "" }),
    join(homedir(), ".config", "pnpm", "config.yaml"),
  );
  assert.equal(bootstrapGlobalConfigPath({}), join(homedir(), ".config", "pnpm", "config.yaml"));
  assert.equal(
    bootstrapGlobalConfigPath({ XDG_CONFIG_HOME: "/fixed-config" }),
    "/fixed-config/pnpm/config.yaml",
  );
});

void test("pre-query bootstrap rejects relative global configuration paths before starting pnpm", async (t) => {
  const f = await bootstrapFixture(t);
  for (const value of ["relative-config", "../.config"]) {
    const environment = { ...f.environment, XDG_CONFIG_HOME: value };
    await assert.rejects(
      preflightBootstrap("a".repeat(40), f.root, environment),
      /configuration path must be absolute/u,
    );
    await assert.rejects(
      qualifyBootstrap("a".repeat(40), f.root, environment),
      /configuration path must be absolute/u,
    );
  }
  await assert.rejects(readFile(f.marker), { code: "ENOENT" });
});

void test("successor retains both owners' exact complete frozen source closure", async () => {
  const raw = treeAt("HEAD");
  assertFrozenSourceInputs(parseCompleteTree(raw, raw.sha));
  const v7SourceSHA = "5ef0d779e5d207a5f027a85e0ae2fd93ca5d7902";
  const v7Paths = new Set([
    "scripts/runtime-admission-source-successor-v7-owners.ts",
    "scripts/runtime-admission-source-successor-v7-owners.test.ts",
    "scripts/runtime-admission-source-successor-v7-target.ts",
  ]);
  git("merge-base", "--is-ancestor", v7SourceSHA, "HEAD");
  for (const [path, expectedBlob] of FROZEN_SOURCE_IMAGES) {
    const bytes = await readFile(new URL(`../${path}`, import.meta.url));
    assert.equal(hash("blob", bytes), expectedBlob);
    const origin = v7Paths.has(path) ? v7SourceSHA : PREVIOUS_SOURCE_SHA;
    assert.deepEqual(bytes, git("show", `${origin}:${path}`));
    const missing = structuredClone(raw);
    missing.tree = missing.tree.filter((entry) => entry.path !== path);
    rehashTree(missing);
    assert.throws(
      () => assertFrozenSourceInputs(parseCompleteTree(missing, missing.sha)),
      /Frozen source owner/u,
    );
    const altered = structuredClone(raw);
    const entry = altered.tree.find((value) => value.path === path);
    assert.ok(entry);
    entry.mode = "100755";
    rehashTree(altered);
    assert.throws(
      () => assertFrozenSourceInputs(parseCompleteTree(altered, altered.sha)),
      /Frozen source owner/u,
    );
  }
});

void test("retained runtime v4 ordinary results do not widen the finite-only source", async () => {
  const { checkSourceSuccessor: previous } =
    await import("./runtime-admission-source-successor-v4.ts");
  for (const [fixture, expected] of [
    [ordinaryFixture(), "noop"],
    [dependencyFixture(), "ordinary"],
  ] as const) {
    assert.equal(
      await previous(fixture.envelope, fixture.baseManifest, fixture.baseLock, sourceSHA),
      expected,
    );
    await assert.rejects(
      checkSourceSuccessor(fixture.envelope, fixture.baseManifest, fixture.baseLock, sourceSHA),
      /Finite-only successor refuses/u,
    );
  }
});
void test("current runtime v4 predecessor lock and context reject the historical runtime v2 basis", () => {
  const current = protection();
  const status = current.main.rules.find((rule) => rule.type === "required_status_checks");
  assert.ok(
    status &&
      "parameters" in status &&
      status.parameters &&
      "required_status_checks" in status.parameters,
  );
  const checks = status.parameters.required_status_checks;
  assert.ok(Array.isArray(checks));
  const old = checks.find((check) => check.context === "runtime-admission-source-successor-v4");
  assert.ok(old);
  old.context = "runtime-admission-source-successor-v2";
  assert.throws(() => assertMainProtection(current.main, current.identity), /transition/u);
});

void test("finite collection rejects a substituted commit even with complete count and valid owner metadata", async () => {
  assert.equal(collectorFixture().state.commits.length, TARGET.commits);
  for (let index = 0; index < TARGET.commits; index++) {
    const fixture = collectorFixture();
    const expected =
      mapping(fixture.state.commits[index]).sha === TARGET.headSHA
        ? /Incomplete or mismatched current-head commit evidence/u
        : /Finite source complete commit parents changed/u;
    Object.assign(mapping(fixture.state.commits[index]), { sha: "f".repeat(40) });
    await assert.rejects(
      collectSourceEvidence(fixture.api, executorFromEnvironment(fixture.env)),
      expected,
    );
  }
});

void test("unchanged symlinked admission inputs cannot hide in an ordinary baseline", async () => {
  for (const path of installedCriticalInputs) {
    const fixture = ordinaryFixture();
    for (const tree of [fixture.envelope.baseTree, fixture.envelope.headTree]) {
      const entry = tree.tree.find((value) => value.path === path);
      assert.ok(entry);
      entry.mode = "120000";
      rehashTree(tree);
    }
    await assert.rejects(
      checkSourceSuccessor(fixture.envelope, fixture.baseManifest, fixture.baseLock, sourceSHA),
      (retainedRuntimeInputs.has(path) ? runtimeOwnerRefusal : preservedSourceRefusal)(
        /protected|regular/iu,
      ),
    );
  }
});

void test("restoration reinstates all three predecessors before removing temporary v17 requirement", () => {
  const baseline = protection();
  let state = { main: mapping(baseline.main), identity: mapping(baseline.identity) };
  for (const phase of ["add", "retire", "restore", "remove", "add", "retire"] as const) {
    const before = structuredClone(state);
    const next = planProtectionTransition(state.main, state.identity, phase);
    assert.deepEqual(state, before, "Planning cannot mutate live readback");
    assert.deepEqual(next.identity, baseline.identity);
    assert.deepEqual(
      withoutStatuses(arrayValues(next.main.rules)),
      withoutStatuses(baseline.main.rules),
    );
    assert.deepEqual(next.main.conditions, baseline.main.conditions);
    assert.deepEqual(next.main.bypass_actors, baseline.main.bypass_actors);
    const status = records(next.main.rules).find((rule) => rule.type === "required_status_checks");
    assert.ok(status);
    const stageContexts = records(mapping(status.parameters).required_status_checks).map(
      (check) => check.context,
    );
    assert.ok(
      stageContexts.includes(SOURCE_CONTEXT) ||
        stageContexts.includes("runtime-admission-source-successor-v4"),
    );
    if (phase === "remove") {
      assert.ok(
        stageContexts.includes("runtime-admission-source-successor-v4") &&
          !stageContexts.includes(SOURCE_CONTEXT),
      );
    }
    state = next;
  }
  assert.throws(
    () => planProtectionTransition(baseline.main, baseline.identity, "remove"),
    /owners AND|bridge/u,
  );
  assert.throws(
    () => planProtectionTransition(baseline.main, baseline.identity, "restore"),
    /successor-only/u,
  );
});

void test("main-maintainer profile binds the exact live pair and preserves mandatory review", () => {
  assert.deepEqual(OWNER_MAIN_BYPASS, {
    actor_id: 13103045,
    actor_type: "User",
    bypass_mode: "always",
  });
  const value = protection();
  const before = structuredClone(value);
  assertMainProtection(value.main, value.identity, "owner_full");
  assert.deepEqual(value, before);
  const bridge = planProtectionTransition(value.main, value.identity, "add");
  assert.deepEqual(bridge.identity, value.identity);
  assert.deepEqual(bridge.main.bypass_actors, value.main.bypass_actors);
  assert.deepEqual(bridge.main.conditions, value.main.conditions);
  assert.equal(bridge.main.current_user_can_bypass, value.main.current_user_can_bypass);
  assert.deepEqual(
    withoutStatuses(arrayValues(bridge.main.rules)),
    withoutStatuses(value.main.rules),
  );
});

void test("owner-only main profile rejects other users, roles, modes, extra grants and malformed actor lists", () => {
  for (const actors of [
    undefined,
    null,
    {},
    [],
    OWNER_MAIN_BYPASS,
    [{ ...OWNER_MAIN_BYPASS, actor_id: 1 }],
    [{ ...OWNER_MAIN_BYPASS, actor_id: "13103045" }],
    [{ ...OWNER_MAIN_BYPASS, actor_type: "Team" }],
    [{ ...OWNER_MAIN_BYPASS, actor_type: "OrganizationAdmin" }],
    [{ ...OWNER_MAIN_BYPASS, actor_type: "RepositoryRole" }],
    [{ ...OWNER_MAIN_BYPASS, actor_type: "Integration" }],
    [{ ...OWNER_MAIN_BYPASS, bypass_mode: "pull_request" }],
    [{ ...OWNER_MAIN_BYPASS, bypass_mode: "exempt" }],
    [{ actor_id: 13103045, actor_type: "User" }],
    [{ ...OWNER_MAIN_BYPASS, extra: true }],
    [OWNER_MAIN_BYPASS, OWNER_MAIN_BYPASS],
    [OWNER_MAIN_BYPASS, { ...OWNER_MAIN_BYPASS, actor_id: 1 }],
  ]) {
    for (const key of ["main", "identity"] as const) {
      const value = protection();
      Object.assign(value[key], { bypass_actors: actors });
      assert.throws(() => assertMainProtection(value.main, value.identity, "owner_full"));
      Object.assign(value.main, { current_user_can_bypass: "never" });
      Object.assign(value.identity, { current_user_can_bypass: "never" });
      assert.throws(() => assertMainProtection(value.main, value.identity, "public_read"));
    }
  }
});

void test("owner-only main profile is confined to exact Central main rule IDs, source and branch scope", () => {
  for (const key of ["main", "identity"] as const) {
    for (const delta of [
      { id: 1 },
      { source: "agent-teams-ai/agent-runtime" },
      { source_type: "Organization" },
      { target: "tag" },
      { enforcement: "disabled" },
      { conditions: { ref_name: { include: ["~ALL"], exclude: [] } } },
      { conditions: { ref_name: { include: ["~DEFAULT_BRANCH"], exclude: ["refs/heads/main"] } } },
      { rules: [] },
    ]) {
      const value = protection();
      Object.assign(value[key], delta);
      assert.throws(() => assertMainProtection(value.main, value.identity));
    }
  }
});

void test("main-maintainer profile refuses an added main update restriction and mismatched branch scopes", () => {
  for (const update of [
    { type: "update" },
    { type: "update", parameters: { update_allows_fetch_and_merge: false } },
    { type: "update", parameters: { update_allows_fetch_and_merge: true } },
    { type: "update", extra: true },
  ]) {
    const value = protection();
    const rules: unknown[] = value.main.rules.filter((rule) => rule.type !== "update");
    rules.push(update);
    Object.assign(value.main, { rules });
    assert.throws(() => assertMainProtection(value.main, value.identity));
  }
  for (const [key, includes] of [
    ["main", ["~DEFAULT_BRANCH"]],
    ["main", ["refs/heads/main"]],
    ["main", ["~DEFAULT_BRANCH", "refs/heads/main", "refs/heads/release"]],
    ["identity", ["~DEFAULT_BRANCH", "refs/heads/main"]],
    ["identity", ["refs/heads/main"]],
  ] as const) {
    const value = protection();
    Object.assign(value[key], { conditions: { ref_name: { include: includes, exclude: [] } } });
    assert.throws(() => assertMainProtection(value.main, value.identity), /scope/u);
  }
  const value = protection();
  Object.assign(value.identity, { rules: [...value.identity.rules, { type: "update" }] });
  assert.throws(() => assertMainProtection(value.main, value.identity), /Identity protection/u);
});

void test("hosted finite and canary collection rechecks the current owner-only pair", async () => {
  for (const canary of [false, true]) {
    const makeFixture = () => collectorFixture(canary, undefined, canary);
    for (const changeProtection of [
      (state: ReturnType<typeof makeFixture>["state"]) => {
        state.main.rules.push({ type: "update" });
      },
      (state: ReturnType<typeof makeFixture>["state"]) => {
        state.identity.bypass_actors = [];
      },
      (state: ReturnType<typeof makeFixture>["state"]) => {
        state.main.bypass_actors.push({ ...OWNER_MAIN_BYPASS, actor_id: 1 });
      },
      (state: ReturnType<typeof makeFixture>["state"]) => {
        state.identity.current_user_can_bypass = "always";
      },
    ]) {
      const fixture = makeFixture();
      const input = executorFromEnvironment(fixture.env, canary ? canaryEvent(fixture) : undefined);
      const bound = await collectSourceEvidence(fixture.api, input);
      changeProtection(fixture.state);
      await assert.rejects(bound.recheck(), /protection|bypass|reader/iu);
      await assert.rejects(collectSourceEvidence(fixture.api, input));
    }
  }
});

void test("owner-only main profile preserves required issuers, contexts and PR constraints", () => {
  for (const key of ["main", "identity"] as const) {
    for (const delta of [
      { strict_required_status_checks_policy: false },
      { do_not_enforce_on_create: true },
      { required_status_checks: [] },
      { required_status_checks: [{ context: "check", integration_id: 1 }] },
      { required_status_checks: [{ context: "unowned", integration_id: 15368 }] },
    ]) {
      const value = protection();
      const status = value[key].rules.find((rule) => rule.type === "required_status_checks");
      assert.ok(status);
      Object.assign(mapping(status.parameters), delta);
      assert.throws(() => assertMainProtection(value.main, value.identity));
    }
  }
  for (const delta of [
    { required_review_thread_resolution: false },
    { dismiss_stale_reviews_on_push: false },
    { allowed_merge_methods: ["merge"] },
    { require_extra_approval_for_unattributed_changes: false },
    { required_approving_review_count: 0 },
    { required_approving_review_count: 2 },
  ]) {
    const value = protection();
    const pullRule = value.main.rules.find((rule) => rule.type === "pull_request");
    assert.ok(pullRule);
    Object.assign(mapping(pullRule.parameters), delta);
    assert.throws(() => assertMainProtection(value.main, value.identity));
  }
});

void test("main-maintainer profile rejects weakened or rebound team approval and dismissal authority", () => {
  for (const reviewers of [
    [],
    [
      {
        minimum_approvals: 0,
        file_patterns: ["*", "**/*"],
        reviewer: { id: 20957627, type: "Team" },
      },
    ],
    [{ minimum_approvals: 1, file_patterns: ["*", "**/*"], reviewer: { id: 1, type: "Team" } }],
    [
      {
        minimum_approvals: 1,
        file_patterns: ["*", "**/*"],
        reviewer: { id: 20957627, type: "User" },
      },
    ],
    [{ minimum_approvals: 1, file_patterns: ["*"], reviewer: { id: 20957627, type: "Team" } }],
    [{ minimum_approvals: 1, file_patterns: ["**/*"], reviewer: { id: 20957627, type: "Team" } }],
    [
      {
        minimum_approvals: 1,
        file_patterns: ["*", "**/*"],
        reviewer: { id: 20957627, type: "Team" },
        extra: true,
      },
    ],
  ]) {
    const value = protection();
    const pullRule = value.main.rules.find((rule) => rule.type === "pull_request");
    assert.ok(pullRule);
    Object.assign(mapping(pullRule.parameters), { required_reviewers: reviewers });
    assert.throws(() => assertMainProtection(value.main, value.identity), /PR protections/u);
  }
  for (const restriction of [
    { enabled: false, allowed_actors: [] },
    { enabled: true, allowed_actors: [] },
    { enabled: true, allowed_actors: [{ id: 1, type: "User" }] },
    { enabled: true, allowed_actors: [{ id: 13103045, type: "Team" }] },
    {
      enabled: true,
      allowed_actors: [
        { id: 13103045, type: "User" },
        { id: 1, type: "User" },
      ],
    },
  ]) {
    const value = protection();
    const pullRule = value.main.rules.find((rule) => rule.type === "pull_request");
    assert.ok(pullRule);
    Object.assign(mapping(pullRule.parameters), { dismissal_restriction: restriction });
    assert.throws(() => assertMainProtection(value.main, value.identity), /PR protections/u);
  }
});

void test("owner-only main profile uses actual reader enums and never grants hosted Actions bypass", () => {
  for (const current of [
    "pull_requests_only",
    "exempt",
    "pull_request",
    "never",
    undefined,
    null,
  ]) {
    const value = protection();
    Object.assign(value.main, { current_user_can_bypass: current });
    assert.throws(() => assertMainProtection(value.main, value.identity, "owner_full"));
  }
  const publicValue = protection();
  Object.assign(publicValue.main, { current_user_can_bypass: "never" });
  Object.assign(publicValue.identity, { current_user_can_bypass: "never" });
  assertMainProtection(publicValue.main, publicValue.identity, "public_read");
  for (const current of ["always", "exempt", "pull_requests_only", "pull_request", null]) {
    const value = structuredClone(publicValue);
    Object.assign(value.main, { current_user_can_bypass: current });
    assert.throws(() => assertMainProtection(value.main, value.identity, "public_read"));
  }
  const hidden = structuredClone(publicValue);
  for (const rule of [hidden.main, hidden.identity]) {
    Reflect.deleteProperty(rule, "bypass_actors");
    Reflect.deleteProperty(rule, "current_user_can_bypass");
  }
  assertMainProtection(hidden.main, hidden.identity, "public_read");
  assert.throws(() => assertMainProtection(hidden.main, hidden.identity, "owner_full"));
  assert.equal(HOSTED_PROTECTION_OBSERVATION.privateBypass, "not_attested");
  const inconsistent = protection();
  inconsistent.main.current_user_can_bypass = "pull_requests_only";
  assert.throws(() => assertMainProtection(inconsistent.main, inconsistent.identity));
});

void test("owner-only main profile never applies to new or predecessor immutable source locks", () => {
  const prior = {
    ...stagingLock(),
    id: 28123607,
    conditions: { ref_name: { include: [PREVIOUS_SOURCE_REF], exclude: [] } },
  };
  assert.equal(assertPreviousSourceProtection([prior]), 28123607);
  for (const visibility of ["public_read", "owner_full"] as const) {
    for (const current of ["never", "pull_requests_only", "always", "exempt"]) {
      for (const original of [stagingLock(), prior]) {
        const changed = {
          ...structuredClone(original),
          bypass_actors: [structuredClone(OWNER_MAIN_BYPASS)],
          current_user_can_bypass: current,
        };
        const check =
          original.id === prior.id ? assertPreviousSourceProtection : assertStagingProtection;
        assert.throws(() => check([changed], visibility));
      }
    }
  }
});

void test("v17 binding rejects incomplete coordinates, missing policy inputs and active authority", () => {
  const fixture = {
    target: { ...TARGET },
    commitParents: structuredClone(TARGET_COMMIT_PARENTS),
    tuple: TARGET_TUPLE.map(([path, before, after]): [string, string | null, string] => [
      path,
      before,
      after,
    ]),
    commits: git("rev-list", `${TARGET.baseSHA}..${TARGET.headSHA}`)
      .toString()
      .trim()
      .split("\n")
      .toSorted(),
  };
  assert.doesNotThrow(() => assertTargetBinding(fixture));
  for (const delta of [
    { repository: "agent-teams-ai/agent-runtime" },
    { repositoryId: 1 },
    { pullRequest: 0 },
    { pullRequest: 438 },
    { pullId: 0 },
    { commits: 0 },
    { headRef: "" },
    { headRef: "main" },
    { baseSHA: "" },
    { headSHA: "0".repeat(40) },
    { baseTreeSHA: "not-a-tree" },
    { headTreeSHA: "" },
  ]) {
    assert.throws(() =>
      assertTargetBinding({ ...fixture, target: { ...fixture.target, ...delta } }),
    );
  }
  for (const path of REQUIRED_ATOMIC_PATHS) {
    assert.throws(() =>
      assertTargetBinding({ ...fixture, tuple: fixture.tuple.filter(([name]) => name !== path) }),
    );
  }
  for (const path of [
    "governance/docs-b304-policy-transition.json",
    "governance/docs-qualified-cohorts.json",
    "governance/docs-protocol-policy-v2.json",
    "governance/docs-protocol-exceptions.json",
  ]) {
    const entry: [string, null, string] = [path, null, "e".repeat(40)];
    for (const tuple of [
      [...fixture.tuple, entry],
      [entry, ...fixture.tuple.slice(1)],
    ]) {
      assert.throws(() => assertTargetBinding({ ...fixture, tuple }));
    }
  }
  for (const tuple of [fixture.tuple.slice(1), [...fixture.tuple, fixture.tuple[0]!]]) {
    assert.throws(() => assertTargetBinding({ ...fixture, tuple }));
  }
  for (const commits of [[], ["5".repeat(40)], ["2".repeat(40), "2".repeat(40)]]) {
    assert.throws(() => assertTargetBinding({ ...fixture, commits }));
  }
});

void test("v17 unbound typed binding fails during module loading before hosted effects", async () => {
  assertTargetBinding();
  const source = await readFile(
    new URL("./runtime-admission-source-successor-v17.ts", import.meta.url),
    "utf8",
  );
  const binding = await readFile(
    new URL("./runtime-admission-source-successor-v17-target.ts", import.meta.url),
    "utf8",
  );
  const unboundBinding = binding.replace(
    /\/\/ BEGIN OBSERVED FINITE TARGET BINDING[\s\S]*?\/\/ END OBSERVED FINITE TARGET BINDING/u,
    `// BEGIN OBSERVED FINITE TARGET BINDING
export const TARGET: BoundFiniteTarget | null = null;
// END OBSERVED FINITE TARGET BINDING`,
  );
  assert.notEqual(unboundBinding, binding, "The actual typed binding must be present");
  const directory = await mkdtemp(join(tmpdir(), "unbound-source-v17-"));
  try {
    const path = join(directory, "runtime-admission-source-successor-v17.ts");
    await writeFile(path, source);
    await writeFile(
      join(directory, "runtime-admission-source-successor-v17-target.ts"),
      unboundBinding,
    );
    for (const predecessor of [
      "runtime-admission-source-successor-v16-target.ts",
      "runtime-admission-source-successor-v14-target.ts",
    ]) {
      await writeFile(
        join(directory, predecessor),
        await readFile(new URL("./" + predecessor, import.meta.url)),
      );
    }
    await writeFile(join(directory, "package.json"), '{"type":"module"}\n');
    for (const mode of ["preflight", "bootstrap", "qualify", "source", "publish"]) {
      const output = execFileSync(
        process.execPath,
        [
          "--input-type=module",
          "--eval",
          `
        globalThis.fetch = () => { throw new Error("FORBIDDEN_HTTP_EFFECT"); };
        process.argv = [process.execPath, ${JSON.stringify(path)}, ${JSON.stringify(mode)}];
        try {
          await import(${JSON.stringify(pathToFileURL(path).href)});
          throw new Error("UNBOUND_SOURCE_ACCEPTED");
        } catch (error) {
          if (!(error instanceof Error) || !error.message.includes("Composite v17 target is unbound")) throw error;
          process.stdout.write("unbound-before-effects:PASS\\n");
        }
      `,
        ],
        { encoding: "utf8", timeout: 20_000, maxBuffer: 64 * 1024 },
      );
      assert.equal(output, "unbound-before-effects:PASS\n");
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

void test("finite target additions and modifications match every actual base and head Git image", () => {
  const base = treeAt(TARGET.baseSHA);
  const head = treeAt(TARGET.headSHA);
  const files = filesBetween(TARGET.baseSHA, TARGET.headSHA);
  assert.equal(files.length, TARGET_TUPLE.length);
  assert.deepEqual(
    files
      .filter((file) => file.status === "added")
      .map((file) => file.filename)
      .toSorted(),
    TARGET_TUPLE.filter(([, before]) => before === null)
      .map(([path]) => path)
      .toSorted(),
  );
  for (const [path, before, after] of TARGET_TUPLE) {
    assert.equal(base.tree.find((entry) => entry.path === path)?.sha ?? null, before);
    assert.equal(head.tree.find((entry) => entry.path === path)?.sha, after);
  }
  assert.equal(
    base.tree.find((entry) => entry.path === FINITE_ADDED_EVIDENCE_PATH),
    undefined,
  );
  const added = head.tree.find((entry) => entry.path === FINITE_ADDED_EVIDENCE_PATH);
  assert.ok(added && added.type === "blob" && added.mode === "100644");
  assert.deepEqual(
    TARGET_TUPLE.find(([path]) => path === FINITE_ADDED_EVIDENCE_PATH),
    [FINITE_ADDED_EVIDENCE_PATH, null, added.sha],
  );
  for (const mutate of [
    (file: Changed) => {
      file.status = "modified";
    },
    (file: Changed) => {
      file.status = "removed";
    },
    (file: Changed) => {
      file.sha = "e".repeat(40);
    },
    (file: Changed) => {
      file.previous_filename = "unreviewed-evidence.json";
    },
  ]) {
    const changed = structuredClone(files);
    const evidence = changed.find((file) => file.filename === FINITE_ADDED_EVIDENCE_PATH);
    assert.ok(evidence);
    mutate(evidence);
    assert.throws(() =>
      assertSourceTuple(parseCompleteTree(base, base.sha), parseCompleteTree(head, head.sha), [
        changed,
      ]),
    );
  }
  for (const mode of ["100755", "120000", "160000"]) {
    const changed = structuredClone(head);
    const evidence = changed.tree.find((entry) => entry.path === FINITE_ADDED_EVIDENCE_PATH);
    assert.ok(evidence);
    evidence.mode = mode;
    if (mode === "160000") {
      evidence.type = "commit";
    }
    rehashTree(changed);
    assert.throws(() =>
      assertSourceTuple(
        parseCompleteTree(base, base.sha),
        parseCompleteTree(changed, changed.sha),
        [files],
      ),
    );
  }
});

void test("the finite atomic tuple preserves the existing admission V1 workflow and its test", () => {
  assert.deepEqual(FINITE_PRESERVED_ADMISSION_AUTHORITY, [
    ".github/workflows/docs-admission-authority-evolution-v1.yml",
    "scripts/docs-admission-authority-evolution-v1.test.mjs",
  ]);
  const base = treeAt(TARGET.baseSHA);
  const head = treeAt(TARGET.headSHA);
  const changed = filesBetween(TARGET.baseSHA, TARGET.headSHA);
  for (const path of FINITE_PRESERVED_ADMISSION_AUTHORITY) {
    const before = base.tree.find((entry) => entry.path === path);
    const after = head.tree.find((entry) => entry.path === path);
    assert.ok(before && before.type === "blob" && before.mode === "100644");
    assert.deepEqual(after, before);
    assert.deepEqual(
      git("show", `${TARGET.baseSHA}:${path}`),
      git("show", `${TARGET.headSHA}:${path}`),
    );
    assert.ok(!changed.some((file) => file.filename === path || file.previous_filename === path));
  }
});

void test("temporary finite exchange requires complete three-predecessor readback and preserves owner grants", () => {
  const original = protection();
  let current = { main: mapping(original.main), identity: mapping(original.identity) };
  for (const phase of ["add", "retire", "restore", "remove"] as const) {
    const next = planProtectionTransition(current.main, current.identity, phase);
    assert.deepEqual(next.identity, original.identity);
    assert.deepEqual(next.main.bypass_actors, original.main.bypass_actors);
    const status = records(next.main.rules).find((rule) => rule.type === "required_status_checks");
    assert.ok(status);
    const checks = records(mapping(status.parameters).required_status_checks);
    const retained = checks.filter((check) => PREDECESSOR_CONTEXTS.includes(String(check.context)));
    assert.equal(retained.length, phase === "retire" ? 0 : 3);
    for (const only of PREDECESSOR_CONTEXTS) {
      const half = structuredClone(next);
      const altered = records(half.main.rules).find(
        (rule) => rule.type === "required_status_checks",
      );
      assert.ok(altered);
      mapping(altered.parameters).required_status_checks = [
        ...checks.filter(
          (check) =>
            !PREDECESSOR_CONTEXTS.includes(String(check.context)) &&
            check.context !== SOURCE_CONTEXT,
        ),
        { context: only, integration_id: 15368 },
        { context: SOURCE_CONTEXT, integration_id: 15368 },
      ];
      assert.throws(() => assertMainProtection(half.main, half.identity), /transition/u);
    }
    current = next;
  }
  assert.deepEqual(
    canonicalStatusRequirements(current.main),
    canonicalStatusRequirements(mapping(original.main)),
  );
});

void test("collected admission-negative reaches both literal retained source owners", async () => {
  const f = collectorFixture(true, "scripts/verify-docs-admission-change.mjs", true);
  const bound = await collectSourceEvidence(f.api, executorFromEnvironment(f.env, canaryEvent(f)));
  assert.deepEqual(bound.admissionSnapshot.pull, f.state.pull);
  assert.deepEqual(bound.admissionSnapshot.files, f.state.files);
  assert.equal(mapping(bound.admissionSnapshot.repository).id, TARGET.repositoryId);
  assert.equal(mapping(mapping(bound.admissionSnapshot.defaultBranch).commit).sha, f.state.branch);
  await assert.rejects(
    checkCompositeSource(bound.evidence, bound.baseManifest, bound.baseLock, sourceSHA, {
      executor: bound.executor,
      admissionSnapshot: bound.admissionSnapshot,
    }),
    (error: unknown) => {
      assert.ok(error instanceof OrdinarySourceOwnersRefused);
      assert.deepEqual(error.owners, ["runtime-v4", "admission-v1"]);
      assert.ok(error.cause instanceof AggregateError);
      assert.equal(error.cause.errors.length, 2);
      return true;
    },
  );
});

void test("collected runtime-negative preserves its independent V1 noop and refuses V4", async () => {
  const f = collectorFixture(true, "governance/commit-author-identity.json", true);
  const bound = await collectSourceEvidence(f.api, executorFromEnvironment(f.env, canaryEvent(f)));
  await assert.rejects(
    checkCompositeSource(bound.evidence, bound.baseManifest, bound.baseLock, sourceSHA, {
      executor: bound.executor,
      admissionSnapshot: bound.admissionSnapshot,
    }),
    (error: unknown) => {
      assert.ok(error instanceof OrdinarySourceOwnersRefused);
      assert.deepEqual(error.owners, ["runtime-v4"]);
      assert.ok(error.cause instanceof AggregateError);
      assert.equal(error.cause.errors.length, 1);
      return true;
    },
  );
});

void test("ordinary conjunction cannot borrow a benign admission snapshot", async () => {
  const f = ordinaryFixture();
  const raw = ownerSnapshot(f.envelope);
  const mismatch = structuredClone(raw);
  mapping(mismatch.pull).number = Number(mapping(mismatch.pull).number) + 1;
  await assert.rejects(
    checkCompositeSource(
      f.envelope,
      f.baseManifest,
      f.baseLock,
      sourceSHA,
      verificationContext(f.envelope, sourceSHA, mismatch),
    ),
    /different PR identities/u,
  );
  const files = { ...structuredClone(raw), files: [] };
  await assert.rejects(
    checkCompositeSource(
      f.envelope,
      f.baseManifest,
      f.baseLock,
      sourceSHA,
      verificationContext(f.envelope, sourceSHA, files),
    ),
    /different files/u,
  );
});

void test("frozen V4 installation stays unchanged but cannot receive a new finite-only grant", async () => {
  const previous = await import("./runtime-admission-source-successor-v4.ts");
  const f = legacyFixture(previous.TARGET.headSHA, previous.TARGET.headSHA);
  for (const path of previous.INSTALL_PATHS) {
    assert.equal(
      f.envelope.baseTree.tree.find((entry) => entry.path === path),
      undefined,
    );
  }
  const caller = Buffer.from(stringify(previous.callerWorkflowDefinition(sourceSHA)));
  change(f, previous.CALLER_WORKFLOW, caller);
  change(f, previous.ADR_PATH, Buffer.from("# Retained V4 installation fixture\n"));
  change(f, previous.EVIDENCE_PATH, Buffer.from("# Retained V4 evidence fixture\n"));
  const envelope = {
    ...f.envelope,
    installationData: { [previous.CALLER_WORKFLOW]: encoded(caller) },
  };
  const retained = await previous.checkSourceSuccessor(
    envelope,
    f.baseManifest,
    f.baseLock,
    sourceSHA,
  );
  assert.equal(retained, "noop");
  await assert.rejects(
    checkSourceSuccessor(envelope, f.baseManifest, f.baseLock, sourceSHA),
    /Finite-only successor refuses/u,
  );
});

void test("unreviewed B304 helper mutations are refused even when both frozen owners see ordinary data", async () => {
  const previous = await import("./runtime-admission-source-successor-v4.ts");
  for (const [path, expectedStatus] of [
    ["scripts/docs-b304-registry-incident.ts", "modified"],
    ["scripts/docs-b304-recovery-staging.ts", "modified"],
    ["scripts/docs-b304-policy-transition.ts", "modified"],
    ["scripts/docs-b304-policy-types.ts", "modified"],
  ] as const) {
    const f = ordinaryFixture();
    const before = f.envelope.baseTree.tree.find((entry) => entry.path === path);
    assert.ok(
      before?.type === "blob" && before.mode === "100644",
      "PR501 now owns an exact regular B304 helper before this unreviewed mutation: " + path,
    );
    change(f, path, Buffer.from("// Unreviewed maintained runtime helper fixture\n"));
    assert.equal(f.envelope.files.find((entry) => entry.filename === path)?.status, expectedStatus);
    assert.equal(
      await previous.checkSourceSuccessor(f.envelope, f.baseManifest, f.baseLock, sourceSHA),
      "noop",
    );
    await assert.rejects(
      checkCompositeSource(
        f.envelope,
        f.baseManifest,
        f.baseLock,
        sourceSHA,
        verificationContext(f.envelope),
      ),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.ok(!(error instanceof OrdinarySourceOwnersRefused));
        assert.match(error.message, /Protected v2 input changed or missing/u);
        assert.ok(error.message.includes(path));
        return true;
      },
    );
  }
});

void test("finite policy source keeps the actual retired B304 authority and helper bytes", async () => {
  const images = [
    ["governance/docs-b304-registry-recovery.json", "bd4d5714db9fd9919e9396ea1cc335569884d57c"],
    [
      "governance/evidence/docs-b304-registry-recovery/runtime-20261126.json",
      "dba83124c585eb6f31a3da8020f9744606e8f493",
    ],
    ["scripts/docs-b304-registry-incident.ts", "6fe65b2b66a479cd26be7008e19478aefcceee47"],
    ["scripts/docs-b304-recovery-staging.ts", "30610654d586a3574d5cddf01ecaa5d016573b80"],
    ["scripts/docs-legacy-admission-recovery.mjs", "e35fa1a316a447d10a8f5c2b8734eff474863f85"],
  ] as const;
  for (const [path, expected] of images) {
    for (const revision of [TARGET.baseSHA, TARGET.headSHA]) {
      assert.equal(hash("blob", git("show", `${revision}:${path}`)), expected, path);
    }
    const changed = legacyFixture(TARGET.baseSHA, TARGET.headSHA, TARGET.pullRequest);
    change(changed, path, Buffer.from("Unreviewed retired B304 authority change\n"));
    await assert.rejects(
      checkSourceSuccessor(changed.envelope, changed.baseManifest, changed.baseLock, sourceSHA),
    );
  }
});

void test("finite policy source preserves registry and admits only the exact inert 24-file PR501 closure", () => {
  const base = treeAt(TARGET.baseSHA);
  const head = treeAt(TARGET.headSHA);
  const source = treeAt("HEAD");
  for (const path of [
    "governance/docs-qualified-cohorts.json",
    "governance/docs-protocol-policy-v2.json",
    "governance/docs-protocol-exceptions.json",
  ]) {
    const original = base.tree.find((entry) => entry.path === path);
    assert.ok(original && original.type === "blob" && original.mode === "100644");
    assert.deepEqual(
      head.tree.find((entry) => entry.path === path),
      original,
    );
    assert.deepEqual(
      source.tree.find((entry) => entry.path === path),
      original,
    );
    assert.deepEqual(
      git("show", `${TARGET.baseSHA}:${path}`),
      git("show", `${TARGET.headSHA}:${path}`),
    );
  }
  const addedPaths = [
    "docs/development/docs-b304-policy-transition-wip.md",
    "governance/docs-b304-policy-transition.json",
    "scripts/docs-b304-policy-fixtures.ts",
    "scripts/docs-b304-policy-transition.test.ts",
    "scripts/docs-b304-policy-transition.ts",
    "scripts/docs-b304-policy-types.ts",
    "scripts/fixtures/docs-b304-policy-transition/README.md",
    "scripts/fixtures/docs-b304-policy-transition/capture-manifest.json",
    "scripts/fixtures/docs-b304-policy-transition/runtime-aggregate.log.gz",
    "scripts/fixtures/docs-b304-policy-transition/runtime-authorize.log.gz",
    "scripts/fixtures/docs-b304-policy-transition/runtime-jobs.json.gz",
    "scripts/fixtures/docs-b304-policy-transition/runtime-nightly-aggregate.log.gz",
    "scripts/fixtures/docs-b304-policy-transition/runtime-nightly-authorize.log.gz",
    "scripts/fixtures/docs-b304-policy-transition/runtime-nightly-provider.json.gz",
    "scripts/fixtures/docs-b304-policy-transition/runtime-nightly-qualification.log.gz",
    "scripts/fixtures/docs-b304-policy-transition/runtime-provider.json.gz",
    "scripts/fixtures/docs-b304-policy-transition/runtime-qualification.log.gz",
    "scripts/fixtures/docs-b304-policy-transition/runtime-source-files.json.gz",
    "scripts/fixtures/docs-b304-policy-transition/token-aggregate.log.gz",
    "scripts/fixtures/docs-b304-policy-transition/token-authorize.log.gz",
    "scripts/fixtures/docs-b304-policy-transition/token-jobs.json.gz",
    "scripts/fixtures/docs-b304-policy-transition/token-provider.json.gz",
    "scripts/fixtures/docs-b304-policy-transition/token-qualification.log.gz",
    "scripts/fixtures/docs-b304-policy-transition/token-source-files.json.gz",
  ];
  assert.deepEqual(
    addedPaths.toSorted(),
    TARGET_TUPLE.filter(([, before]) => before === null)
      .map(([path]) => path)
      .toSorted(),
    "Exact PR501 24-file addition census must be complete",
  );
  for (const path of addedPaths) {
    assert.equal(
      base.tree.find((entry) => entry.path === path),
      undefined,
      "New finite helper must be absent from protected base: " + path,
    );
    const tuple = TARGET_TUPLE.find(([name]) => name === path);
    assert.ok(tuple && tuple[1] === null, "Only the finite reviewed addition is admitted");
    for (const tree of [head, source]) {
      const entry = tree.tree.find((item) => item.path === path);
      assert.ok(
        entry?.type === "blob" && entry.mode === "100644" && entry.sha === tuple[2],
        "Head/source must retain exact PR501 regular-file image: " + path,
      );
    }
    assert.deepEqual(
      git("show", `${TARGET.headSHA}:${path}`),
      git("show", `HEAD:${path}`),
      "Source adoption must retain exact new data bytes",
    );
  }
  const grant: unknown = JSON.parse(
    git("show", `${TARGET.headSHA}:governance/docs-b304-policy-transition.json`).toString("utf8"),
  );
  assert.deepEqual(
    grant,
    { schema_version: 1, runtime: null, token: null, ef: null, orch: null },
    "The only permitted new policy record is wholly inert",
  );
});

/** Independent V17 caller literal retains the reviewed inputless structure. */
function canonicalCanaryFixture(definingSource = sourceSHA): Buffer {
  return Buffer.from(
    `name: Runtime and Admission Source Canary V17
on:
  push:
    branches:
      - qualification/runtime-admission-positive-v17
      - qualification/runtime-admission-runtime-negative-v17
      - qualification/runtime-admission-admission-negative-v17
permissions:
  actions: read
  contents: read
  pull-requests: read
  statuses: write
jobs:
  source:
    uses: agent-teams-ai/.github/.github/workflows/runtime-admission-source-successor-v17.yml@${definingSource}
    permissions:
      actions: read
      contents: read
      pull-requests: read
      statuses: write
`,
  );
}

/** Independent fixture: the historical README seed is fixed.
 * Only the wrapper uses the actual sourceSHA. */
function exactPositiveFixture() {
  const fixture = legacyFixture(TARGET.baseSHA, TARGET.baseSHA);
  change(fixture, "README.md", positiveCanaryReadme());
  const wrapper = canonicalCanaryFixture();
  change(fixture, CANARY_WORKFLOW, wrapper);
  return {
    ...fixture,
    envelope: {
      ...fixture.envelope,
      installationData: { [CANARY_WORKFLOW]: encoded(wrapper) },
    },
  };
}
type PositiveFixture = ReturnType<typeof exactPositiveFixture>;

function fixtureGrant(
  fixture: LegacyFixture,
  context = verificationContext(fixture.envelope),
): "finite" | "positive-canary" {
  const { baseTree, headTree } = fixture.envelope;
  return assertFiniteSourceGrant(
    fixture.envelope,
    parseCompleteTree(baseTree, baseTree.sha),
    parseCompleteTree(headTree, headTree.sha),
    sourceSHA,
    context,
  );
}

void test("closed grant admits only the exact finite tuple and independently bound inert carrier", async () => {
  assert.deepEqual(PREDECESSOR_CONTEXTS, [
    "runtime-admission-source-successor-v4",
    "trusted-admission-authority-evolution-v1",
    "trusted-admission-evidence",
  ]);
  assert.equal(FROZEN_SOURCE_IMAGES.length, 22);
  const finite = legacyFixture(TARGET.baseSHA, TARGET.headSHA, TARGET.pullRequest);
  assert.equal(fixtureGrant(finite), "finite");
  const positive = exactPositiveFixture();
  assert.equal(positiveCanaryReadme().length, 9178);
  assert.equal(hash("blob", positiveCanaryReadme()), "8fab0ed05920ea95432379c3055236f40c51f252");
  const fixedSourceFixture = canaryWorkflowBytes(sourceSHA);
  assert.equal(fixedSourceFixture.length, 592);
  assert.equal(hash("blob", fixedSourceFixture), "44682e68af53eb652d41dea37f95f9ad057e7473");
  assert.deepEqual(fixedSourceFixture, canonicalCanaryFixture());
  assert.equal(fixtureGrant(positive), "positive-canary");
  assert.equal(
    await checkSourceSuccessor(
      positive.envelope,
      positive.baseManifest,
      positive.baseLock,
      sourceSHA,
    ),
    "noop",
  );
});

void test("even exact finite and carrier bytes cannot grant a reusable or mismatched event", async () => {
  for (const fixture of [
    legacyFixture(TARGET.baseSHA, TARGET.headSHA, TARGET.pullRequest),
    exactPositiveFixture(),
  ]) {
    const context = verificationContext(fixture.envelope);
    for (const executor of [
      { ...context.executor, mode: "reusable", event: "pull_request_target" } as const,
      { ...context.executor, event: "pull_request_target" } as const,
    ]) {
      const refused = { ...context, executor };
      assert.throws(() => fixtureGrant(fixture, refused), /Finite-only successor refuses/u);
      await assert.rejects(
        checkCompositeSource(
          fixture.envelope,
          fixture.baseManifest,
          fixture.baseLock,
          sourceSHA,
          refused,
        ),
        /Finite-only successor refuses/u,
      );
    }
  }
});

void test("positive grant rejects partial, substituted, executable and noncanonical carrier images", () => {
  const cases: readonly [string, (fixture: PositiveFixture) => void, RegExp][] = [
    [
      "README bytes",
      (fixture) => change(fixture, "README.md", Buffer.from("Unreviewed README\n")),
      /exact inert image drift/u,
    ],
    [
      "comment-only wrapper",
      (fixture) => {
        const bytes = Buffer.concat([canaryWorkflowBytes(sourceSHA), Buffer.from("# extra\n")]);
        change(fixture, CANARY_WORKFLOW, bytes);
        fixture.envelope.installationData[CANARY_WORKFLOW] = encoded(bytes);
      },
      /exact inert image drift/u,
    ],
    [
      "semantically equal aliased wrapper",
      (fixture) => {
        const bytes = Buffer.from(stringify(canaryWorkflowDefinition(sourceSHA)));
        assert.equal(bytes.length, 511);
        assert.deepEqual(parse(bytes.toString()), parse(canonicalCanaryFixture().toString()));
        assert.notDeepEqual(bytes, canonicalCanaryFixture());
        change(fixture, CANARY_WORKFLOW, bytes);
        fixture.envelope.installationData[CANARY_WORKFLOW] = encoded(bytes);
      },
      /exact inert image drift/u,
    ],
    [
      "another source pin",
      (fixture) => {
        const bytes = canaryWorkflowBytes("f".repeat(40));
        change(fixture, CANARY_WORKFLOW, bytes);
        fixture.envelope.installationData[CANARY_WORKFLOW] = encoded(bytes);
      },
      /exact inert image drift/u,
    ],
    [
      "extra file",
      (fixture) => change(fixture, "docs/unreviewed-carrier.md", Buffer.from("extra\n")),
      /Only the exact positive canary/u,
    ],
    [
      "missing README change",
      (fixture) => {
        const before = fixture.envelope.baseTree.tree.find((entry) => entry.path === "README.md")!;
        Object.assign(
          fixture.envelope.headTree.tree.find((entry) => entry.path === "README.md")!,
          before,
        );
        fixture.envelope.files = fixture.envelope.files.filter(
          (file) => file.filename !== "README.md",
        );
        fixture.envelope.changedFiles = 1;
        fixture.envelope.live.changedFiles = 1;
        rehashTree(fixture.envelope.headTree);
      },
      /Only the exact positive canary/u,
    ],
    [
      "README mode",
      (fixture) => {
        fixture.envelope.headTree.tree.find((entry) => entry.path === "README.md")!.mode = "100755";
        rehashTree(fixture.envelope.headTree);
      },
      /mode|regular|exact inert image/iu,
    ],
    [
      "README size",
      (fixture) => {
        fixture.envelope.headTree.tree.find((entry) => entry.path === "README.md")!.size = 9179;
      },
      /exact inert image drift/u,
    ],
    [
      "wrapper retained bytes",
      (fixture) => {
        const data = fixture.envelope.installationData[CANARY_WORKFLOW];
        assert.ok(data);
        data.content = Buffer.from("different\n").toString("base64");
      },
      /exact executing-source image/u,
    ],
    [
      "wrapper metadata",
      (fixture) => {
        const data = fixture.envelope.installationData[CANARY_WORKFLOW];
        assert.ok(data);
        data.size++;
      },
      /exact executing-source image/u,
    ],
  ];
  for (const [name, mutate, expected] of cases) {
    const fixture = exactPositiveFixture();
    mutate(fixture);
    assert.throws(() => fixtureGrant(fixture), expected, name);
  }
});

void test("positive carrier cannot transfer to another base, source, ref, actor or incomplete history", () => {
  const changes: readonly [string, (context: SourceVerificationContext) => void, RegExp][] = [
    [
      "future base",
      (context) => {
        Object.assign(context.executor, { targetBaseSHA: "c".repeat(40) });
      },
      /same source and target/u,
    ],
    [
      "different executing source",
      (context) => {
        Object.assign(context.executor, { sourceSHA: "f".repeat(40) });
      },
      /same source and target/u,
    ],
    [
      "negative ref",
      (context) => {
        Object.assign(context.executor, {
          callerWorkflowRef: TARGET.repository + "/" + CANARY_WORKFLOW + "@" + CANARY_REFS[1],
        });
      },
      /Only the exact positive canary/u,
    ],
    [
      "negative PR ref",
      (context) => {
        mapping(mapping(context.admissionSnapshot.pull).head).ref = CANARY_REFS[2]!.slice(
          "refs/heads/".length,
        );
      },
      /Only the exact positive canary/u,
    ],
    [
      "Draft PR",
      (context) => {
        mapping(context.admissionSnapshot.pull).draft = true;
      },
      /same Ready owner PR/u,
    ],
    [
      "other owner",
      (context) => {
        mapping(mapping(context.admissionSnapshot.pull).user).id = 42;
      },
      /same Ready owner PR/u,
    ],
    [
      "one-commit carrier",
      (context) => {
        mapping(context.admissionSnapshot.pull).commits = 1;
      },
      /Only the exact positive canary/u,
    ],
    [
      "different snapshot files",
      (context) => {
        Object.assign(context.admissionSnapshot, { files: [] });
      },
      /files drift/u,
    ],
  ];
  for (const [name, mutate, expected] of changes) {
    const fixture = exactPositiveFixture(),
      context = verificationContext(fixture.envelope);
    mutate(context);
    assert.throws(() => fixtureGrant(fixture, context), expected, name);
  }
  const future = exactPositiveFixture();
  future.envelope.baseSHA = "c".repeat(40);
  future.envelope.live.baseSHA = future.envelope.baseSHA;
  assert.throws(() => fixtureGrant(future), /exact target base/u);
  const alteredBase = exactPositiveFixture();
  alteredBase.envelope.baseTree.tree.find((entry) => entry.path === "README.md")!.mode = "100755";
  rehashTree(alteredBase.envelope.baseTree);
  assert.throws(() => fixtureGrant(alteredBase), /base tree drift/u);
});

void test("a two-file hybrid cannot replace the inert README with admission data", async () => {
  const fixture = exactPositiveFixture();
  const before = fixture.envelope.baseTree.tree.find((entry) => entry.path === "README.md")!;
  Object.assign(
    fixture.envelope.headTree.tree.find((entry) => entry.path === "README.md")!,
    before,
  );
  fixture.envelope.files = fixture.envelope.files.filter((file) => file.filename !== "README.md");
  change(fixture, "governance/evidence/docs-cohorts/unreviewed-carrier.json", Buffer.from("{}\n"));
  assert.equal(fixture.envelope.files.length, 2);
  const retained = await checkOrdinarySourceOwners(
    fixture.envelope,
    fixture.baseManifest,
    fixture.baseLock,
    sourceSHA,
    ownerSnapshot(fixture.envelope),
  );
  assert.deepEqual(retained, { runtime: "noop", admission: "noop" });
  assert.throws(() => fixtureGrant(fixture), /exact inert image drift/u);
  await assert.rejects(
    checkSourceSuccessor(fixture.envelope, fixture.baseManifest, fixture.baseLock, sourceSHA),
    /exact inert image drift/u,
  );
});

void test("the third owner's protected executable cannot hide behind both frozen owners' noop", async () => {
  const fixture = exactPositiveFixture();
  change(
    fixture,
    "scripts/docs-managed-runtime-policy.ts",
    Buffer.from("// Unreviewed protected policy source\n"),
  );
  const retained = await checkOrdinarySourceOwners(
    fixture.envelope,
    fixture.baseManifest,
    fixture.baseLock,
    sourceSHA,
    ownerSnapshot(fixture.envelope),
  );
  assert.deepEqual(retained, { runtime: "noop", admission: "noop" });
  assert.throws(() => fixtureGrant(fixture), /Only the exact positive canary/u);
  await assert.rejects(
    checkSourceSuccessor(fixture.envelope, fixture.baseManifest, fixture.baseLock, sourceSHA),
    /Only the exact positive canary/u,
  );
});

function successfulJobPage(head: string): object {
  return {
    total_count: 2,
    jobs: ["qualify", "source"].map((name, index) => ({
      id: index + 1000,
      run_id: 100,
      run_attempt: 2,
      head_sha: head,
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
      ],
    })),
  };
}

void test("publisher refuses an ordinary data carrier in every protection phase before reading green jobs", async () => {
  const baseline = protection();
  let current = { main: mapping(baseline.main), identity: mapping(baseline.identity) };
  for (const phase of ["baseline", "add", "retire", "restore", "remove"] as const) {
    if (phase !== "baseline") {
      current = planProtectionTransition(current.main, current.identity, phase);
    }
    const fixture = collectorFixture(
      true,
      "governance/evidence/docs-cohorts/unreviewed-carrier.json",
      true,
    );
    Object.assign(fixture.state.main, structuredClone(current.main), {
      current_user_can_bypass: "never",
    });
    Object.assign(fixture.state.identity, structuredClone(current.identity), {
      current_user_can_bypass: "never",
    });
    const input = executorFromEnvironment(fixture.env, canaryEvent(fixture));
    let jobReads = 0;
    const posted = ["preexisting-success"];
    const api: GitHubStatusApi = {
      get: async (request) => {
        if (request.includes("/jobs?")) {
          jobReads++;
          return successfulJobPage(fixture.state.pull.head.sha);
        }
        return fixture.api.get(request);
      },
      postStatus: async (_head, value) => {
        assert.equal(value.context, SOURCE_CONTEXT);
        posted.push(value.state);
        return {};
      },
    };
    await assert.rejects(
      publishSourceSuccessor(api, input),
      /Only the exact positive canary/u,
      phase,
    );
    assert.equal(jobReads, 0, phase);
    assert.deepEqual(posted, ["preexisting-success", "pending", "failure"], phase);
  }
});

void test("publisher revokes authenticated reusable success before collector refusal", async () => {
  const fixture = collectorFixture(true),
    input = executorFromEnvironment(fixture.env, fixture.event);
  assert.equal(input.mode, "reusable");
  let jobReads = 0;
  const posted = ["preexisting-success"];
  const api: GitHubStatusApi = {
    get: async (request) => {
      if (request.includes("/jobs?")) {
        jobReads++;
        return successfulJobPage(fixture.state.pull.head.sha);
      }
      return fixture.api.get(request);
    },
    postStatus: async (head, value) => {
      assert.equal(head, fixture.state.pull.head.sha);
      assert.equal(value.context, SOURCE_CONTEXT);
      posted.push(value.state);
      return {};
    },
  };
  await assert.rejects(
    publishSourceSuccessor(api, input),
    /Finite-only successor refuses reusable/u,
  );
  assert.equal(jobReads, 0);
  assert.deepEqual(posted, ["preexisting-success", "pending", "failure"]);
});

void test("an admitted carrier remains tied to live target and source on final rereads", async () => {
  const fixture = collectorFixture(true, undefined, true),
    input = executorFromEnvironment(fixture.env, canaryEvent(fixture)),
    bound = await collectSourceEvidence(fixture.api, input);
  const grant = (): "finite" | "positive-canary" =>
    assertFiniteSourceGrant(bound.evidence, bound.baseTree, bound.headTree, sourceSHA, {
      executor: bound.executor,
      admissionSnapshot: bound.admissionSnapshot,
    });
  assert.equal(grant(), "positive-canary");
  await bound.recheck();
  assert.equal(grant(), "positive-canary");
  fixture.state.pull.head.ref = CANARY_REFS[1]!.slice("refs/heads/".length);
  await assert.rejects(bound.recheck(), /exactly one|drift|selection|changed/iu);
  fixture.state.pull.head.ref = CANARY_REFS[0]!.slice("refs/heads/".length);
  fixture.state.source = "f".repeat(40);
  await assert.rejects(bound.recheck(), /source|moved/iu);
});

void test("current-main binding preserves the exact historical target and its complete merge ancestry", () => {
  const predecessor = requirePredecessorBinding();
  assert.equal(predecessor.target.headSHA, "77bdf8a39a80c1b090e3f3bfaf82efc0fe58f4db");
  assert.equal(predecessor.target.commits, 2);
  assert.equal(TARGET.commits, 3);
  assert.deepEqual(TARGET_TUPLE, predecessor.tuple);
  assert.throws(() => assertTargetBinding(predecessor), /complete commit\/parent census/u);
  assert.equal(TARGET_COMMIT_PARENTS.length, TARGET.commits);
  for (const commit of TARGET_COMMIT_PARENTS) {
    const actual = git("show", "--no-patch", "--format=%P", commit.sha)
      .toString()
      .trim()
      .split(" ");
    assert.deepEqual(actual, commit.parents);
  }
  const currentMerge = TARGET_COMMIT_PARENTS.find((commit) => commit.sha === TARGET.headSHA);
  assert.ok(currentMerge);
  assert.deepEqual(currentMerge.parents, [predecessor.target.headSHA, TARGET.baseSHA]);
  assert.deepEqual(
    TARGET_COMMIT_PARENTS.filter((commit) => commit.sha !== TARGET.headSHA),
    predecessor.commitParents,
  );
});

void test("complete finite parent census rejects dropped, added, reordered and rebound merge edges", () => {
  const rows = TARGET_COMMIT_PARENTS.map((entry) => ({
    sha: entry.sha,
    parents: entry.parents.map((sha) => ({ sha })),
  }));
  assert.doesNotThrow(() => assertTargetCommitParents(rows));
  assert.doesNotThrow(() => assertTargetCommitParents(rows.toReversed()));
  const original = rows.find((entry) => entry.sha === "f27d420a5908b9f38d9fad1e42928be532baa588");
  assert.ok(original);
  assert.equal(original.parents.length, 1);
  const reboundOriginal = rows.map((entry) =>
    entry.sha === original.sha ? { ...entry, parents: [{ sha: TARGET.baseSHA }] } : entry,
  );
  assert.throws(() => assertTargetCommitParents(reboundOriginal), /finite|parent/iu);
  const merges = rows.filter((entry) => entry.parents.length === 2);
  assert.equal(merges.length, 2);
  for (const merge of merges) {
    const retained = rows.filter((entry) => entry.sha !== merge.sha);
    for (const values of [
      [],
      [merge],
      [...rows, retained[0]!],
      [{ ...merge, parents: merge.parents.slice(1) }, ...retained],
      [{ ...merge, parents: merge.parents.toReversed() }, ...retained],
      [{ ...merge, parents: [...merge.parents, { sha: "a".repeat(40) }] }, ...retained],
      [{ ...merge, parents: [{ sha: "a".repeat(40) }, merge.parents[1]] }, ...retained],
      [{ ...merge, parents: undefined }, ...retained],
      [merge, { ...retained[0]!, parents: [{ sha: TARGET.baseSHA }] }, ...retained.slice(1)],
      [{ ...merge, sha: "a".repeat(40) }, ...retained],
    ]) {
      assert.throws(() => assertTargetCommitParents(values), /finite|parent/iu);
    }
  }
});

void test("current-base merge preserves accepted architecture guidance and only the 35 reviewed changes", () => {
  const predecessor = requirePredecessorBinding();
  const carried = filesBetween(predecessor.target.headSHA, TARGET.headSHA);
  assert.deepEqual(
    carried.map((file) => file.filename),
    ["docs/architecture/ecosystem-vision.md"],
  );
  for (const { filename, sha } of carried) {
    assert.equal(git("rev-parse", `${TARGET.baseSHA}:${filename}`).toString().trim(), sha);
  }
  assert.equal(filesBetween(TARGET.baseSHA, TARGET.headSHA).length, 35);
  assert.equal(
    git("rev-list", "--count", `${TARGET.headSHA}..${TARGET.baseSHA}`).toString().trim(),
    "0",
  );
});

void test("live parent drift fails publication without leaving a successful finite status", async () => {
  const f = collectorFixture();
  const merge = mapping(f.state.commits.at(-1));
  merge.parents = arrayValues(merge.parents).toReversed();
  const posted: { head: string; state: string }[] = [];
  const api: GitHubStatusApi = {
    ...f.api,
    postStatus: async (head, value) => {
      posted.push({ head, state: value.state });
      return {};
    },
  };
  await assert.rejects(
    publishSourceSuccessor(api, executorFromEnvironment(f.env)),
    /Finite source complete commit parents changed/u,
  );
  assert.deepEqual(posted, [
    { head: TARGET.headSHA, state: "pending" },
    { head: TARGET.headSHA, state: "failure" },
  ]);
});
