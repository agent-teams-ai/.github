// Concrete unit fixtures; synthetic source/head values below are never production bindings.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  parseCompleteTree,
  LEGACY_INPUTS,
  type GitEntry,
} from "./runtime-admission-source-successor-v4.ts";
import {
  mapping,
  array,
  blobSHA,
  REPOSITORY,
  REPOSITORY_ID,
  OWNER,
  PREDECESSOR_CONTEXT,
  EVIDENCE_CONTEXT,
  SOURCE_REF,
  SOURCE_WORKFLOW,
  CALLER_WORKFLOW,
  CANARY_WORKFLOW,
} from "./runtime-admission-source-successor-v24.ts";
import {
  requireInstallationBinding,
  callerWorkflowBytes,
  type InstallationSnapshot,
} from "./runtime-admission-source-successor-v24-installation.ts";
import type { CollectedSource } from "./runtime-admission-source-successor-v24-provider.ts";
import type { Execution } from "./runtime-admission-source-successor-v24-execution.ts";
import type { EvidenceTarget } from "./runtime-admission-source-successor-v18-evidence.ts";
export const binding = requireInstallationBinding();
export const sourceSHA = "a".repeat(40),
  headSHA = "b".repeat(40);
export const actor = { id: 13103045, login: "777genius", type: "User" };
export const repository = {
  id: REPOSITORY_ID,
  full_name: REPOSITORY,
  default_branch: "main",
  fork: false,
  archived: false,
  disabled: false,
};
const root = fileURLToPath(new URL("../", import.meta.url));
export const git = (...args: string[]): Buffer =>
  execFileSync("git", args, { cwd: root, maxBuffer: 16 * 1024 * 1024 });
export const pull = () => ({
  id: binding.pullId,
  number: binding.pullRequest,
  state: "open",
  merged: false,
  draft: false,
  commits: binding.prefix.length + 1,
  changed_files: binding.changes.length + 1,
  updated_at: "2026-12-03T20:00:00Z",
  user: actor,
  base: { sha: binding.baseSHA, ref: "main", repo: repository },
  head: { sha: headSHA, ref: binding.headRef, repo: repository },
});
export function fixture(): InstallationSnapshot {
  const base = actualTree(binding.baseSHA),
    mechanism = actualTree(binding.mechanismCommitSHA),
    caller = callerWorkflowBytes(sourceSHA);
  return {
    pull: pull(),
    repository,
    defaultBranch: { name: "main", protected: true, commit: { sha: binding.baseSHA } },
    base,
    head: verified(
      rawTree([...mechanism.entries.values(), leaf(CALLER_WORKFLOW, caller)]),
      headSHA,
    ),
    callerBytes: caller,
    files: [
      ...binding.changes.map((image) => ({
        filename: image.path,
        status: image.before === null ? "added" : "modified",
        sha: image.after.blob,
      })),
      { filename: CALLER_WORKFLOW, status: "added", sha: blobSHA(caller) },
    ],
  };
}
const statusRule = (contexts: string[]) => ({
  type: "required_status_checks",
  parameters: {
    required_status_checks: contexts.map((context) => ({ context, integration_id: 15368 })),
    strict_required_status_checks_policy: true,
    do_not_enforce_on_create: false,
  },
});
export function protections() {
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
export const statusParameters = (raw: unknown) =>
  mapping(
    array(mapping(raw).rules)
      .map(mapping)
      .find((rule) => rule.type === "required_status_checks")!.parameters,
  );
export const contexts = (raw: unknown) =>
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
export function rawTree(leaves: readonly GitEntry[]): RawTree {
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
export const leaf = (path: string, bytes: Buffer): GitEntry => ({
  path,
  type: "blob",
  mode: "100644",
  sha: blobSHA(bytes),
  size: bytes.length,
});
export const verified = (raw: RawTree, revision: string) => ({
  ...parseCompleteTree(raw, raw.sha),
  revision,
});
export function actualTree(revision: string) {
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
export function ordinaryFixture(
  path = "README.md",
  bytes: Buffer = Buffer.from("Ordinary isolated test change\n"),
  withCanary = false,
  revision = binding.mechanismCommitSHA,
) {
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
export function nativeFixture(
  target: EvidenceTarget = {
    pullRequest: binding.pullRequest,
    pullId: binding.pullId,
    baseSHA: binding.mechanismCommitSHA,
    headSHA,
    headRef: binding.headRef,
  },
) {
  const pr = pull();
  pr.number = target.pullRequest;
  pr.id = target.pullId;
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
export const instantWait = {
  budgetMs: 0,
  intervalMs: 1,
  now: () => 0,
  delay: async () => assert.fail("No live wait in fixture"),
};
export function ordinaryBound(data: ReturnType<typeof ordinaryFixture>): CollectedSource {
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
    pullRequest: binding.pullRequest,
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

/** Synthetic envelope around the real immutable product prefix; not hosted qualification. */
export const history = () => {
  const person = { name: "iliya", email: "iliyazelenkog@gmail.com", date: "2026-12-04T11:00:00Z" };
  return [...binding.prefix, { sha: headSHA, parents: [binding.mechanismCommitSHA] }].map(
    (row) => ({
      sha: row.sha,
      parents: row.parents.map((sha) => ({ sha })),
      author: actor,
      committer: actor,
      commit: { author: person, committer: person },
    }),
  );
};
