import assert from "node:assert/strict";
import { appendFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  assertCommitIdentity,
  assertCurrentSuccessfulJobs,
  assertLocalSource,
  LEGACY_INPUTS,
  parseCompleteTree,
  readVerifiedDocument,
  targetPullSnapshot,
  type CompleteTree,
  type GitHubReadApi,
  type GitHubStatusApi,
  type ProtectedExecutor,
} from "./runtime-admission-source-successor-v4.ts";
import {
  assertFrozenSourceInputs,
  assertPreviousSourceProtection,
  preflightBootstrap,
  qualifyBootstrap,
} from "./runtime-admission-source-successor-v14.ts";
import {
  array,
  assertCallerWorkflow,
  assertCallerRepair,
  assertInstallerCommitChain,
  assertInstaller,
  assertMainProtection,
  assertSourceLock,
  CORRECTION_PATHS,
  CANARY_REFS,
  CANARY_WORKFLOW,
  CALLER_WORKFLOW,
  checkOrdinarySource,
  gitSHA,
  mapping,
  positive,
  REPOSITORY,
  REPOSITORY_ID,
  requireInstallationBinding,
  SOURCE_CONTEXT,
  SOURCE_REF,
  SOURCE_WORKFLOW,
  type InstallationSnapshot,
} from "./runtime-admission-source-successor-v15.ts";
import {
  EVIDENCE_WORKFLOW,
  EVIDENCE_WORKFLOW_BLOB,
  verifyNativeEvidence,
  type EvidenceWait,
  type NativeEvidenceWitness,
} from "./runtime-admission-source-successor-v15-evidence.ts";
import type { InstallationBinding } from "./runtime-admission-source-successor-v15-target.ts";
const root = `repos/${REPOSITORY}`;
const priorSHA = "72fa7a8af02e9ba7904c912f0bbb457254381002",
  priorRef = "governance/runtime-admission-source-successor-v4";
export type Execution = Omit<ProtectedExecutor, "sourceTreeSHA">;
const owner = (raw: unknown): void => {
  const actor = mapping(raw);
  assert.ok(actor.type === "User" && actor.id === 13103045 && actor.login === "777genius");
};
const repoIdentity = (raw: unknown): void => {
  const repo = mapping(raw);
  assert.ok(
    repo.id === REPOSITORY_ID &&
      repo.full_name === REPOSITORY &&
      repo.default_branch === "main" &&
      repo.fork === false &&
      repo.archived === false &&
      repo.disabled === false,
  );
};
async function pages(api: GitHubReadApi, path: string): Promise<unknown[]> {
  const all: unknown[] = [];
  for (let page = 1; page <= 32; page += 1) {
    const next = array(
      await api.get(`${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`),
    );
    assert.ok(next.length <= 100);
    all.push(...next);
    if (next.length < 100) {
      return all;
    }
  }
  throw new Error("Provider pagination exceeded bound");
}
async function tree(api: GitHubReadApi, revision: string): Promise<CompleteTree> {
  const commit = mapping(await api.get(`${root}/git/commits/${gitSHA(revision)}`));
  assert.equal(commit.sha, revision);
  const sha = gitSHA(mapping(commit.tree).sha);
  return {
    ...parseCompleteTree(await api.get(`${root}/git/trees/${sha}?recursive=true`), sha),
    revision,
  };
}
/** Source push resolves only the bound installer; callers cannot supply a target. */
export async function executionFromEnvironment(
  api: GitHubReadApi,
  env: NodeJS.ProcessEnv,
  eventRaw: unknown,
  provided?: InstallationBinding,
): Promise<Execution> {
  const binding = requireInstallationBinding(provided),
    event = mapping(eventRaw),
    eventRepo = mapping(event.repository);
  assert.ok(eventRepo.id === REPOSITORY_ID && eventRepo.full_name === REPOSITORY);
  assert.equal(env.GITHUB_REPOSITORY, REPOSITORY);
  assert.equal(env.SOURCE_WORKFLOW_REPOSITORY, REPOSITORY);
  assert.equal(env.SOURCE_WORKFLOW_PATH, SOURCE_WORKFLOW);
  const sourceSHA = gitSHA(env.SOURCE_WORKFLOW_SHA),
    callerWorkflowSHA = gitSHA(env.GITHUB_WORKFLOW_SHA);
  assert.ok(
    [
      `${REPOSITORY}/${SOURCE_WORKFLOW}@${SOURCE_REF}`,
      `${REPOSITORY}/${SOURCE_WORKFLOW}@${sourceSHA}`,
    ].includes(String(env.SOURCE_WORKFLOW_REF)),
  );
  assert.ok(
    /^[1-9][0-9]*$/u.test(env.GITHUB_RUN_ID ?? "") &&
      /^[1-9][0-9]*$/u.test(env.GITHUB_RUN_ATTEMPT ?? ""),
  );
  const common = {
    repository: REPOSITORY,
    sourceRef: SOURCE_REF,
    sourceSHA,
    workflowPath: SOURCE_WORKFLOW,
    runId: positive(Number(env.GITHUB_RUN_ID)),
    runAttempt: positive(Number(env.GITHUB_RUN_ATTEMPT)),
    callerWorkflowSHA,
    callerWorkflowRef: String(env.GITHUB_WORKFLOW_REF),
  };
  if (env.GITHUB_EVENT_NAME === "pull_request_target") {
    const pull = mapping(event.pull_request);
    targetPullSnapshot(pull, false);
    assert.equal(common.callerWorkflowRef, `${REPOSITORY}/${CALLER_WORKFLOW}@refs/heads/main`);
    assert.equal(callerWorkflowSHA, mapping(pull.base).sha);
    return {
      ...common,
      mode: "reusable",
      event: "pull_request_target",
      pullRequest: positive(pull.number),
      targetBaseSHA: gitSHA(mapping(pull.base).sha),
      targetHeadSHA: gitSHA(mapping(pull.head).sha),
    };
  }
  assert.equal(env.GITHUB_EVENT_NAME, "push");
  assert.equal(event.deleted, false);
  assert.equal(event.after, env.GITHUB_SHA);
  assert.equal(event.ref, env.GITHUB_REF);
  if (event.ref === SOURCE_REF) {
    assert.equal(event.after, sourceSHA);
    assert.equal(callerWorkflowSHA, sourceSHA);
    assert.equal(common.callerWorkflowRef, `${REPOSITORY}/${SOURCE_WORKFLOW}@${SOURCE_REF}`);
    const pull = mapping(await api.get(`${root}/pulls/${binding.pullRequest}`));
    targetPullSnapshot(pull, false);
    owner(pull.user);
    assert.equal(pull.id, binding.pullId);
    assert.equal(mapping(pull.head).ref, binding.headRef);
    return {
      ...common,
      mode: "push",
      event: "push",
      pullRequest: binding.pullRequest,
      targetBaseSHA: gitSHA(mapping(pull.base).sha),
      targetHeadSHA: gitSHA(mapping(pull.head).sha),
    };
  }
  assert.ok(CANARY_REFS.includes(String(event.ref)));
  assert.equal(common.callerWorkflowRef, `${REPOSITORY}/${CANARY_WORKFLOW}@${String(event.ref)}`);
  assert.equal(callerWorkflowSHA, event.after);
  const matches = (await pages(api, `${root}/pulls?state=open&base=main`))
    .map(mapping)
    .filter(
      (pull) =>
        mapping(pull.head).sha === event.after &&
        mapping(pull.head).ref === String(event.ref).slice("refs/heads/".length) &&
        mapping(mapping(pull.head).repo).full_name === REPOSITORY,
    );
  assert.equal(matches.length, 1, "Canary requires one real current open PR");
  const pull = mapping(await api.get(`${root}/pulls/${positive(matches[0]!.number)}`));
  targetPullSnapshot(pull, false);
  owner(pull.user);
  assert.equal(pull.draft, false);
  assert.equal(mapping(pull.head).sha, event.after);
  return {
    ...common,
    mode: "canary",
    event: "push",
    pullRequest: positive(pull.number),
    targetBaseSHA: gitSHA(mapping(pull.base).sha),
    targetHeadSHA: gitSHA(mapping(pull.head).sha),
  };
}
async function sourceSnapshot(api: GitHubReadApi, execution: Execution): Promise<string> {
  const [branchRaw, previousRaw, runRaw, currentRaw, listed] = await Promise.all([
    api.get(`${root}/branches/${encodeURIComponent(SOURCE_REF.slice("refs/heads/".length))}`),
    api.get(`${root}/branches/${encodeURIComponent(priorRef)}`),
    api.get(`${root}/actions/runs/${execution.runId}/attempts/${execution.runAttempt}`),
    api.get(`${root}/actions/runs/${execution.runId}`),
    pages(api, `${root}/rulesets?includes_parents=true`),
  ]);
  const branch = mapping(branchRaw),
    previous = mapping(previousRaw),
    run = mapping(runRaw),
    current = mapping(currentRaw);
  for (const key of [
    "id",
    "run_attempt",
    "event",
    "path",
    "head_sha",
    "head_branch",
    "referenced_workflows",
    "actor",
  ]) {
    assert.deepEqual(
      current[key],
      run[key],
      "Current source run differs from executing attempt: " + key,
    );
  }
  assert.ok(
    branch.name === SOURCE_REF.slice("refs/heads/".length) &&
      branch.protected === true &&
      mapping(branch.commit).sha === execution.sourceSHA,
    "Defining source is not immutable at executing SHA",
  );
  assert.ok(
    previous.name === priorRef &&
      previous.protected === true &&
      mapping(previous.commit).sha === priorSHA,
    "Frozen V4 source changed",
  );
  const repository = mapping(run.repository);
  assert.ok(repository.id === REPOSITORY_ID && repository.full_name === REPOSITORY);
  assert.ok(
    run.id === execution.runId &&
      run.run_attempt === execution.runAttempt &&
      run.event === execution.event,
  );
  if (execution.mode === "push") {
    owner(run.actor);
    assert.ok(
      run.path === SOURCE_WORKFLOW &&
        run.head_sha === execution.sourceSHA &&
        run.head_branch === SOURCE_REF.slice("refs/heads/".length),
    );
  } else {
    assert.equal(run.path, execution.mode === "canary" ? CANARY_WORKFLOW : CALLER_WORKFLOW);
    assert.equal(run.head_sha, execution.targetHeadSHA);
    if (execution.mode === "canary") {
      owner(run.actor);
      assert.equal(
        execution.callerWorkflowRef,
        `${REPOSITORY}/${CANARY_WORKFLOW}@refs/heads/${String(run.head_branch)}`,
      );
    }
    const references = array(run.referenced_workflows)
      .map(mapping)
      .filter(
        (value) =>
          value.path === `${REPOSITORY}/${SOURCE_WORKFLOW}@${execution.sourceSHA}` &&
          value.sha === execution.sourceSHA,
      );
    assert.equal(references.length, 1, "Run must invoke the actual immutable source once");
  }
  const ids = listed.map((value) => positive(mapping(value).id));
  assert.equal(new Set(ids).size, ids.length);
  const rules = await Promise.all(ids.map((id) => api.get(`${root}/rulesets/${id}`)));
  const lock = assertSourceLock(rules, "public_read"),
    prior = assertPreviousSourceProtection(rules, "public_read");
  return JSON.stringify({
    source: branch,
    previous,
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
    lock: rules.find((value) => mapping(value).id === lock),
    prior: rules.find((value) => mapping(value).id === prior),
  });
}
export interface CollectedSource {
  readonly execution: ProtectedExecutor;
  readonly sourceTree: CompleteTree;
  readonly evidence: Readonly<Record<string, unknown>>;
  readonly installer: InstallationSnapshot;
  readonly baseManifest: Buffer;
  readonly baseLock: Buffer;
  readonly binding: InstallationBinding;
  readonly semanticAuthority: unknown;
  readonly recheck: () => Promise<void>;
}
const treeData = (value: CompleteTree): object => ({
  sha: value.sha,
  truncated: false,
  tree: [...value.entries.values()],
});
const inputData = (value: CompleteTree): object =>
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
const blobData = (bytes: Buffer, sha: string): object => ({
  sha,
  size: bytes.length,
  encoding: "base64",
  content: bytes.toString("base64"),
});
export async function collectSource(
  api: GitHubReadApi,
  execution: Execution,
  provided?: InstallationBinding,
): Promise<CollectedSource> {
  const binding = requireInstallationBinding(provided);
  assert.ok(
    execution.repository === REPOSITORY &&
      execution.sourceRef === SOURCE_REF &&
      execution.workflowPath === SOURCE_WORKFLOW,
  );
  const sourceTree = await tree(api, execution.sourceSHA);
  assertFrozenSourceInputs(sourceTree);
  for (const path of CORRECTION_PATHS) {
    const image = binding.changes.find((change) => change.path === path)!.after,
      entry = sourceTree.entries.get(path);
    assert.ok(
      entry?.mode === "100644" &&
        entry.type === "blob" &&
        entry.sha === image.blob &&
        entry.size === image.size,
      `Correction differs from qualified source: ${path}`,
    );
  }
  const initialSource = await sourceSnapshot(api, execution);
  let first:
    | { pull: unknown; repository: unknown; branch: unknown; authority: unknown }
    | undefined;
  const readLive = async (): Promise<string> => {
    const [pullRaw, repositoryRaw, branchRaw, main, identity] = await Promise.all([
      api.get(`${root}/pulls/${execution.pullRequest}`),
      api.get(root),
      api.get(`${root}/branches/main`),
      api.get(`${root}/rulesets/19979783`),
      api.get(`${root}/rulesets/24363205`),
    ]);
    repoIdentity(repositoryRaw);
    const pull = mapping(pullRaw),
      branch = mapping(branchRaw),
      head = mapping(pull.head),
      base = mapping(pull.base);
    targetPullSnapshot(pull, false);
    assert.ok(
      pull.number === execution.pullRequest &&
        base.sha === execution.targetBaseSHA &&
        head.sha === execution.targetHeadSHA,
    );
    assert.ok(
      branch.name === "main" &&
        branch.protected === true &&
        mapping(branch.commit).sha === execution.targetBaseSHA,
      "Current protected main moved",
    );
    assertMainProtection(main, identity, "public_read");
    if (execution.mode === "push") {
      owner(pull.user);
      assert.ok(
        pull.number === binding.pullRequest &&
          pull.id === binding.pullId &&
          head.ref === binding.headRef &&
          pull.draft === false,
      );
    } else if (execution.mode === "canary") {
      owner(pull.user);
      assert.equal(pull.draft, false);
      assert.equal(
        execution.callerWorkflowRef,
        `${REPOSITORY}/${CANARY_WORKFLOW}@refs/heads/${String(head.ref)}`,
      );
    }
    const [commits, pulls] = await Promise.all([
      pages(api, `${root}/pulls/${execution.pullRequest}/commits`),
      pages(api, `${root}/pulls?state=open&base=main`),
    ]);
    const commitIdentity = assertCommitIdentity(pull, commits, pulls);
    if (execution.mode === "push") {
      assertInstallerCommitChain(
        commits,
        execution.targetBaseSHA,
        execution.targetHeadSHA,
        binding,
      );
    }
    first ??= {
      pull: pullRaw,
      repository: repositoryRaw,
      branch: branchRaw,
      authority: { main, identity, commitIdentity },
    };
    return JSON.stringify({
      // Comment activity changes updated_at without changing source authority.
      pull: targetPullSnapshot({ ...pull, updated_at: undefined }, false),
      repository: [
        mapping(repositoryRaw).id,
        mapping(repositoryRaw).default_branch,
        mapping(repositoryRaw).fork,
        mapping(repositoryRaw).archived,
        mapping(repositoryRaw).disabled,
      ],
      branch: [branch.name, branch.protected, mapping(branch.commit).sha],
      main,
      identity,
      commitIdentity,
    });
  };
  const initialLive = await readLive();
  const [base, head, files] = await Promise.all([
    tree(api, execution.targetBaseSHA),
    tree(api, execution.targetHeadSHA),
    pages(api, `${root}/pulls/${execution.pullRequest}/files`),
  ]);
  assert.equal(files.length, mapping(first!.pull).changed_files);
  const nativeImage = binding.changes.find((change) => change.path === EVIDENCE_WORKFLOW)!;
  assert.equal(nativeImage.before?.blob, EVIDENCE_WORKFLOW_BLOB);
  const native = base.entries.get(EVIDENCE_WORKFLOW);
  assert.ok(
    native?.type === "blob" &&
      native.mode === "100644" &&
      [nativeImage.before.blob, nativeImage.after.blob].includes(native.sha),
    "Native evidence must use the reviewed old or installed workflow",
  );
  const callerPath = execution.mode === "canary" ? CANARY_WORKFLOW : CALLER_WORKFLOW,
    callerTree = execution.mode === "reusable" ? base : head;
  const [caller, baseManifest, baseLock, headManifest, headLock] = await Promise.all([
    readVerifiedDocument(api, callerTree, callerTree.revision!, callerPath),
    readVerifiedDocument(api, base, execution.targetBaseSHA, "package.json"),
    readVerifiedDocument(api, base, execution.targetBaseSHA, "pnpm-lock.yaml"),
    readVerifiedDocument(api, head, execution.targetHeadSHA, "package.json"),
    readVerifiedDocument(api, head, execution.targetHeadSHA, "pnpm-lock.yaml"),
  ]);
  assertCallerWorkflow(caller.bytes, execution.sourceSHA, execution.mode === "canary");
  const live = {
    state: "open",
    pullRequest: execution.pullRequest,
    repository: REPOSITORY,
    baseSHA: execution.targetBaseSHA,
    headSHA: execution.targetHeadSHA,
    sourceSHA: execution.targetHeadSHA,
    baseRef: "main",
    defaultBranch: "main",
    headRepository: REPOSITORY,
    changedFiles: files.length,
  };
  const evidence = {
    ...live,
    // Frozen semantic-owner coordinates are distinct from the genuine live PR coordinates above.
    base: "5abed741aff64506d0e9f87f76541a4e93af7e4a",
    reviewTarget: "96cb95a89ca4a133fbb626133eb3ac6289938ff7",
    files,
    paginationComplete: true,
    baseTree: treeData(base),
    headTree: treeData(head),
    baseInputs: inputData(base),
    headInputs: inputData(head),
    headData: {
      "package.json": blobData(headManifest.bytes, headManifest.blob),
      "pnpm-lock.yaml": blobData(headLock.bytes, headLock.blob),
    },
    installationData: { [callerPath]: blobData(caller.bytes, caller.blob) },
    live,
  };
  const installer: InstallationSnapshot = {
    pull: first!.pull,
    repository: first!.repository,
    defaultBranch: first!.branch,
    base,
    head,
    files,
    callerBytes: caller.bytes,
  };
  if (execution.mode === "push") {
    assertInstaller(installer, execution.sourceSHA, binding);
    const retained = await tree(api, binding.retainedCallerCommitSHA);
    const oldCaller = await readVerifiedDocument(
      api,
      retained,
      binding.retainedCallerCommitSHA,
      CALLER_WORKFLOW,
    );
    assertCallerRepair(retained, head, oldCaller.bytes, execution.sourceSHA, binding);
  }
  const recheck = async (): Promise<void> => {
    assert.equal(
      await sourceSnapshot(api, execution),
      initialSource,
      "Source/run protection changed",
    );
    assert.equal(await readLive(), initialLive, "Target/main/identity changed");
  };
  await recheck();
  return {
    execution: { ...execution, sourceTreeSHA: sourceTree.sha },
    sourceTree,
    evidence,
    installer,
    baseManifest: baseManifest.bytes,
    baseLock: baseLock.bytes,
    binding,
    semanticAuthority: { source: JSON.parse(initialSource) as unknown, current: first!.authority },
    recheck,
  };
}
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonical);
  }
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(mapping(value))
        .toSorted(([left], [right]) => left.localeCompare(right))
        .map(([key, item]) => [key, canonical(item)]),
    );
  }
  return value;
}
export async function verifySourceDecision(
  api: GitHubReadApi,
  bound: CollectedSource,
  wait?: EvidenceWait,
): Promise<{ result: string; digest: string; recheck: () => Promise<void> }> {
  let result: string, native: NativeEvidenceWitness | undefined;
  if (bound.execution.mode === "push") {
    assertInstaller(bound.installer, bound.execution.sourceSHA, bound.binding);
    result = "exact-reviewed-installer";
  } else {
    const pull = mapping(bound.installer.pull),
      head = mapping(pull.head),
      base = mapping(pull.base);
    const owners = await Promise.allSettled([
      checkOrdinarySource(
        bound.evidence,
        bound.baseManifest,
        bound.baseLock,
        bound.execution.sourceSHA,
      ),
      verifyNativeEvidence(
        api,
        {
          pullRequest: positive(pull.number),
          pullId: positive(pull.id),
          baseSHA: gitSHA(base.sha),
          headSHA: gitSHA(head.sha),
          headRef: String(head.ref),
        },
        wait,
      ),
    ] as const);
    if (owners[0].status !== "fulfilled" || owners[1].status !== "fulfilled") {
      const failed = owners.flatMap((ownerResult, index) =>
        ownerResult.status === "rejected"
          ? [
              {
                owner: index === 0 ? "runtime-v4" : "native-evidence",
                cause: ownerResult.reason as unknown,
              },
            ]
          : [],
      );
      throw new AggregateError(
        failed.map((ownerResult) => ownerResult.cause),
        `Retained source owners refused: ${failed.map((ownerResult) => ownerResult.owner).join(", ")}`,
      );
    }
    result = owners[0].value;
    native = owners[1].value;
  }
  const recheck = async (): Promise<void> => {
    await bound.recheck();
    if (native !== undefined) {
      await native.recheck();
    }
  };
  await recheck();
  // Output binding only: the semantic owner received the original evidence unchanged.
  const digest = createHash("sha256")
    .update(
      JSON.stringify(
        canonical({
          result,
          execution: bound.execution,
          authority: bound.semanticAuthority,
          evidence: bound.evidence,
          native: native?.snapshot ?? null,
        }),
      ),
    )
    .digest("hex");
  return { result, digest, recheck };
}
export function createProvider(token: string): GitHubStatusApi {
  assert.ok(token.length > 0, "Job-scoped token required");
  const request = async (
    method: "GET" | "POST",
    path: string,
    body?: unknown,
  ): Promise<unknown> => {
    assert.ok(path === root || path.startsWith(root + "/"));
    const response = await fetch(`https://api.github.com/${path}`, {
      method,
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "agent-teams-runtime-admission-v15",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const limits = [403, 429].includes(response.status)
      ? "; provider limits " +
        JSON.stringify(
          Object.fromEntries(
            ["x-ratelimit-limit", "x-ratelimit-remaining", "x-ratelimit-reset", "retry-after"].map(
              (name) => [name, response.headers.get(name)],
            ),
          ),
        )
      : "";
    assert.ok(response.ok, `Provider ${method} failed: HTTP ${response.status}${limits}`);
    const content = await response.text();
    assert.ok(Buffer.byteLength(content) <= 16 * 1024 * 1024);
    return JSON.parse(content) as unknown;
  };
  return {
    get: (path) => request("GET", path),
    postStatus: (head, value) => {
      gitSHA(head);
      assert.equal(value.context, SOURCE_CONTEXT);
      assert.ok(["pending", "success", "failure"].includes(value.state));
      return request("POST", `${root}/statuses/${head}`, value);
    },
  };
}
export async function publishSource(
  api: GitHubStatusApi,
  execution: Execution,
  expectedDigest: string,
  binding?: InstallationBinding,
): Promise<void> {
  const head = gitSHA(execution.targetHeadSHA);
  const status = (state: "pending" | "success" | "failure") =>
    api.postStatus(head, {
      context: SOURCE_CONTEXT,
      state,
      target_url: `https://github.com/${REPOSITORY}/actions/runs/${positive(execution.runId)}/attempts/${positive(execution.runAttempt)}`,
      description: `Protected runtime source successor v15: ${state}`,
    });
  try {
    await status("pending");
    assert.match(expectedDigest, /^[0-9a-f]{64}$/u, "Missing actual source-job semantic digest");
    const bound = await collectSource(api, execution, binding);
    await assertLocalSource(bound.sourceTree);
    await assertCurrentSuccessfulJobs(api, bound.execution);
    const decision = await verifySourceDecision(api, bound);
    assert.equal(
      decision.digest,
      expectedDigest,
      "Publisher differs from actual source-job decision",
    );
    await decision.recheck();
    await assertCurrentSuccessfulJobs(api, bound.execution);
    await status("success");
    const after = await verifySourceDecision(api, bound);
    assert.equal(after.digest, expectedDigest, "Decision changed after publication");
    await after.recheck();
    await assertCurrentSuccessfulJobs(api, bound.execution);
  } catch (error) {
    try {
      await status("failure");
    } catch (secondary) {
      throw new AggregateError([error, secondary], "Verification and failure publication failed", {
        cause: secondary,
      });
    }
    throw error;
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  assert.ok(
    process.argv.length === 3 &&
      ["preflight", "bootstrap", "qualify", "source", "publish"].includes(String(mode)),
  );
  requireInstallationBinding();
  const sourceSHA = gitSHA(process.env.SOURCE_WORKFLOW_SHA);
  if (mode === "preflight") {
    assertFrozenSourceInputs(await preflightBootstrap(sourceSHA));
  } else if (mode === "bootstrap") {
    await qualifyBootstrap(sourceSHA);
  } else {
    const api = createProvider(process.env.GITHUB_TOKEN ?? "");
    const execution = await executionFromEnvironment(
      api,
      process.env,
      JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH ?? "", "utf8")) as unknown,
    );
    if (mode === "publish") {
      await publishSource(api, execution, process.env.SOURCE_SEMANTIC_DIGEST ?? "");
    } else {
      const bound = await collectSource(api, execution);
      await assertLocalSource(bound.sourceTree);
      const decision = mode === "source" ? await verifySourceDecision(api, bound) : undefined;
      if (decision !== undefined) {
        const output = process.env.GITHUB_OUTPUT;
        assert.ok(
          typeof output === "string" && output.length > 0,
          "Actual source-job output required",
        );
        await decision.recheck();
        await appendFile(output, `semantic-digest=${decision.digest}\n`);
      }
      await bound.recheck();
      console.log(
        JSON.stringify({
          result: decision?.result ?? "source-qualified-semantics-separate",
          execution: bound.execution,
          protectionObservation: {
            mode: "public_read",
            privateBypass: "not_attested",
            ownerFullReadRequiredForCutover: true,
          },
        }),
      );
    }
  }
}
