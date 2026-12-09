import assert from "node:assert/strict";
import { appendFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  assertCommitIdentity,
  assertCurrentSuccessfulJobs,
  assertLocalSource,
  readVerifiedDocument,
  targetPullSnapshot,
  type CompleteTree,
  type GitHubReadApi,
  type GitHubStatusApi,
  type ProtectedExecutor,
} from "./runtime-admission-source-successor-v4.ts";
import {
  mapping,
  array,
  treeData,
  inputData,
  blobData,
  gitSHA,
  positive,
  authorizingPullSnapshot,
  assertPreservedSourceInputs,
  assertMainProtection,
  REPOSITORY,
  SOURCE_REF,
  SOURCE_WORKFLOW,
  SOURCE_CONTEXT,
  CALLER_WORKFLOW,
  CANARY_WORKFLOW,
  checkOrdinarySource,
} from "./runtime-admission-source-successor-v25.ts";
import {
  assertCallerWorkflow,
  assertCallerAddition,
  assertInstallerCommitChain,
  assertInstallerPrefix,
  assertInstaller,
  assertNativeWorkflowImage,
  assertFiniteOwnerImage,
  requireInstallationBinding,
  assertInstallerSourceImages,
  assertPreinstallControl,
  type InstallationSnapshot,
} from "./runtime-admission-source-successor-v25-installation.ts";
import {
  preflightBootstrap,
  qualifyBootstrap,
} from "./runtime-admission-source-successor-v25-bootstrap.ts";
import {
  EVIDENCE_WORKFLOW,
  verifyNativeEvidence,
  type EvidenceWait,
  type NativeEvidenceWitness,
} from "./runtime-admission-source-successor-v18-evidence.ts";
import { createProvider } from "./runtime-admission-source-successor-v25-transport.ts";
import {
  executionFromEnvironment,
  sourceSnapshot,
  owner,
  repoIdentity,
  pages,
  tree,
  type Execution,
} from "./runtime-admission-source-successor-v25-execution.ts";
import type { InstallationBinding } from "./runtime-admission-source-successor-v25-target.ts";
export { createProvider, executionFromEnvironment };
import { checkOrdinarySource as checkFrozenSource24 } from "./runtime-admission-source-successor-v24.ts";
import {
  assertReviewedLockInstaller,
  assertAdmissionMigration,
  MIGRATION_TARGET,
  INSTALLER_PREFIX,
  LOCK_PATH,
  WORKSPACE_PATH,
  TARGET,
} from "./runtime-admission-source-successor-v25-target.ts";
const root = "repos/" + REPOSITORY;
export interface CollectedSource {
  readonly execution: Execution & { readonly sourceTreeSHA: string };
  readonly sourceTree: CompleteTree;
  readonly evidence: Readonly<Record<string, unknown>>;
  readonly installer: InstallationSnapshot;
  readonly baseManifest: Buffer;
  readonly baseLock: Buffer;
  readonly binding: InstallationBinding;
  readonly semanticAuthority: unknown;
  readonly observations: {
    readonly initialPRUpdatedAt: unknown;
    readonly latestPRUpdatedAt: unknown;
  };
  readonly recheck: () => Promise<void>;
}
interface LiveCapture {
  readonly first: { pull: unknown; repository: unknown; branch: unknown; authority: unknown };
  readonly snapshot: string;
  readonly readLive: () => Promise<string>;
  readonly latest: () => unknown;
}
async function collectLive(
  api: GitHubReadApi,
  execution: Execution,
  binding: InstallationBinding,
): Promise<LiveCapture> {
  let first:
    | { pull: unknown; repository: unknown; branch: unknown; authority: unknown }
    | undefined;
  let latestPRUpdatedAt: unknown;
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
    } else if (execution.mode === "migration") {
      owner(pull.user);
      assert.ok(
        pull.number === MIGRATION_TARGET.pullRequest &&
          pull.id === MIGRATION_TARGET.pullId &&
          pull.draft === false &&
          head.ref === MIGRATION_TARGET.headRef &&
          base.sha === MIGRATION_TARGET.baseSHA &&
          head.sha === MIGRATION_TARGET.headSHA,
        "Live migration PR differs from the exact reviewed admission migration",
      );
    }
    const [commits, pulls] = await Promise.all([
      pages(api, `${root}/pulls/${execution.pullRequest}/commits`),
      pages(api, `${root}/pulls?state=open&base=main`),
    ]);
    const commitIdentity = assertCommitIdentity(pull, commits, pulls);
    if (
      execution.mode === "push" ||
      (execution.mode === "reusable" && execution.pullRequest === binding.pullRequest)
    ) {
      assertInstallerCommitChain(
        commits,
        execution.targetBaseSHA,
        execution.targetHeadSHA,
        binding,
      );
    }
    latestPRUpdatedAt = pull.updated_at;
    first ??= {
      pull: pullRaw,
      repository: repositoryRaw,
      branch: branchRaw,
      authority: { main, identity, commitIdentity },
    };
    return JSON.stringify({
      pull: authorizingPullSnapshot(pull),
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
  const snapshot = await readLive();
  assert.ok(first);
  return { first, snapshot, readLive, latest: () => latestPRUpdatedAt };
}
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
  assertPreservedSourceInputs(sourceTree);
  assertInstallerSourceImages(sourceTree, binding);
  const initialSource = await sourceSnapshot(api, execution);
  const liveCapture = await collectLive(api, execution, binding),
    first = liveCapture.first,
    initialLive = liveCapture.snapshot;
  const [base, head, files] = await Promise.all([
    tree(api, execution.targetBaseSHA),
    tree(api, execution.targetHeadSHA),
    pages(api, root + "/pulls/" + execution.pullRequest + "/files"),
  ]);
  const installerMode =
    execution.pullRequest === binding.pullRequest &&
    (execution.mode === "push" || execution.mode === "reusable");
  const [productBase, baseComparison] = installerMode
    ? await Promise.all([
        tree(api, binding.baseSHA),
        api.get(root + "/compare/" + binding.baseSHA + "..." + execution.targetBaseSHA),
      ])
    : [base, undefined];
  assert.equal(files.length, mapping(first.pull).changed_files);
  assertNativeWorkflowImage(base);
  assertNativeWorkflowImage(productBase);
  assertNativeWorkflowImage(sourceTree);
  assertFiniteOwnerImage(base);
  assertFiniteOwnerImage(productBase);
  assertFiniteOwnerImage(sourceTree);
  // The native publisher and finite transition owner are unchanged Source22 images.
  await Promise.all([
    readVerifiedDocument(api, sourceTree, execution.sourceSHA, EVIDENCE_WORKFLOW),
    readVerifiedDocument(api, base, execution.targetBaseSHA, EVIDENCE_WORKFLOW),
    readVerifiedDocument(
      api,
      base,
      execution.targetBaseSHA,
      "scripts/docs-b304-policy-transition.ts",
    ),
    readVerifiedDocument(
      api,
      sourceTree,
      execution.sourceSHA,
      "scripts/docs-b304-policy-transition.ts",
    ),
  ]);
  const callerPath = execution.mode === "canary" ? CANARY_WORKFLOW : CALLER_WORKFLOW,
    callerTree = execution.mode === "reusable" ? base : head;
  const [caller, baseManifest, baseLock, headManifest, headLock] = await Promise.all([
    execution.mode === "migration"
      ? Promise.resolve(null)
      : readVerifiedDocument(api, callerTree, callerTree.revision!, callerPath),
    readVerifiedDocument(api, base, execution.targetBaseSHA, "package.json"),
    readVerifiedDocument(api, base, execution.targetBaseSHA, "pnpm-lock.yaml"),
    readVerifiedDocument(api, head, execution.targetHeadSHA, "package.json"),
    readVerifiedDocument(api, head, execution.targetHeadSHA, "pnpm-lock.yaml"),
  ]);
  if (caller !== null) {
    assertCallerWorkflow(caller.bytes, execution.sourceSHA, execution.mode === "canary");
  }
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
    installationData: caller === null ? {} : { [callerPath]: blobData(caller.bytes, caller.blob) },
    live,
  };
  const installer: InstallationSnapshot = {
    pull: first.pull,
    repository: first.repository,
    defaultBranch: first.branch,
    base: productBase,
    head,
    files,
    callerBytes: caller?.bytes ?? Buffer.alloc(0),
    ...(installerMode
      ? {
          baseAdvance: {
            baseSHA: binding.baseSHA,
            headSHA: execution.targetBaseSHA,
            comparison: baseComparison,
            head: base,
          },
        }
      : {}),
  };
  if (installerMode) {
    assert.ok(caller !== null, "Reviewed installer requires the authenticated caller workflow");
    assertInstaller(installer, execution.sourceSHA, binding);
    const mechanism = await tree(api, binding.mechanismCommitSHA);
    assertInstallerPrefix(productBase, mechanism, binding);
    const [before, after, workspaceBefore, workspaceAfter, commits] = await Promise.all([
      readVerifiedDocument(api, productBase, binding.baseSHA, LOCK_PATH),
      readVerifiedDocument(api, mechanism, binding.mechanismCommitSHA, LOCK_PATH),
      readVerifiedDocument(api, productBase, binding.baseSHA, WORKSPACE_PATH),
      readVerifiedDocument(api, mechanism, binding.mechanismCommitSHA, WORKSPACE_PATH),
      pages(api, root + "/pulls/" + execution.pullRequest + "/commits"),
    ]);
    const finalSHA = assertInstallerCommitChain(
      commits,
      execution.targetBaseSHA,
      execution.targetHeadSHA,
      binding,
    );
    const final = finalSHA === execution.targetHeadSHA ? head : await tree(api, finalSHA);
    assertCallerAddition(mechanism, final, execution.sourceSHA, binding);
    const history = commits.slice(0, INSTALLER_PREFIX.length + 1).map((value) => {
      const row = mapping(value);
      return {
        sha: gitSHA(row.sha),
        parents: array(row.parents).map((parent) => gitSHA(mapping(parent).sha)),
      };
    });
    assertReviewedLockInstaller({
      baseRevision: TARGET.baseSHA,
      productRevision: TARGET.productSHA,
      baseTree: treeData(productBase),
      productTree: treeData(mechanism),
      prefix: history.slice(0, binding.prefix.length),
      beforeBytes: before.bytes,
      afterBytes: after.bytes,
      workspaceBeforeBytes: workspaceBefore.bytes,
      workspaceAfterBytes: workspaceAfter.bytes,
      finalRevision: finalSHA,
      finalTreeSHA: final.sha,
      finalTree: treeData(final),
      commits: history,
      sourceSHA: execution.sourceSHA,
      callerBytes: caller.bytes,
    });
  }
  const recheck = async (): Promise<void> => {
    assert.equal(
      await sourceSnapshot(api, execution),
      initialSource,
      "Source/run protection changed",
    );
    assert.equal(await liveCapture.readLive(), initialLive, "Target/main/identity changed");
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
    semanticAuthority: { source: JSON.parse(initialSource) as unknown, current: first.authority },
    observations: {
      initialPRUpdatedAt: mapping(first.pull).updated_at,
      get latestPRUpdatedAt() {
        return liveCapture.latest();
      },
    },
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
  let result: string;
  const pull = mapping(bound.installer.pull),
    head = mapping(pull.head),
    base = mapping(pull.base);
  const target = {
    pullRequest: positive(pull.number),
    pullId: positive(pull.id),
    baseSHA: gitSHA(base.sha),
    headSHA: gitSHA(head.sha),
    headRef: String(head.ref),
  };
  let native: NativeEvidenceWitness;
  if (
    bound.execution.pullRequest === bound.binding.pullRequest &&
    (bound.execution.mode === "push" || bound.execution.mode === "reusable")
  ) {
    assertInstaller(bound.installer, bound.execution.sourceSHA, bound.binding);
    native = await verifyNativeEvidence(api, target, wait);
    result = "exact-reviewed-installer-with-original-native-evidence";
  } else if (bound.execution.pullRequest === MIGRATION_TARGET.pullRequest) {
    assertAdmissionMigration({
      pull: bound.installer.pull,
      baseTree: treeData(bound.installer.base),
      headTree: treeData(bound.installer.head),
      files: bound.installer.files,
    });
    native = await verifyNativeEvidence(api, target, wait);
    result = "exact-reviewed-admission-bootstrap-migration";
  } else {
    const preinstall =
      bound.execution.mode === "canary" && bound.execution.targetBaseSHA === bound.binding.baseSHA;
    if (preinstall) {
      assertPreinstallControl(bound.execution, bound.installer);
    }
    const ordinary = preinstall ? checkFrozenSource24 : checkOrdinarySource;
    const owners = await Promise.allSettled([
      ordinary(bound.evidence, bound.baseManifest, bound.baseLock, bound.execution.sourceSHA),
      verifyNativeEvidence(api, target, wait),
    ] as const);
    if (owners[0].status !== "fulfilled" || owners[1].status !== "fulfilled") {
      const failed = owners.flatMap((ownerResult, index) =>
        ownerResult.status === "rejected"
          ? [
              {
                owner: index === 0 ? "runtime-v24" : "native-evidence",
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
    await native.recheck();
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
          native: native.snapshot,
        }),
      ),
    )
    .digest("hex");
  return { result, digest, recheck };
}
async function assertBoundCurrentJobs(api: GitHubReadApi, bound: CollectedSource): Promise<void> {
  const executor: ProtectedExecutor =
    bound.execution.mode === "migration"
      ? { ...bound.execution, mode: "push", event: "push" }
      : bound.execution;
  await assertCurrentSuccessfulJobs(api, executor);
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
      description: `Protected runtime source successor v26: ${state}`,
    });
  try {
    await status("pending");
    assert.match(expectedDigest, /^[0-9a-f]{64}$/u, "Missing actual source-job semantic digest");
    const bound = await collectSource(api, execution, binding);
    await assertLocalSource(bound.sourceTree);
    await assertBoundCurrentJobs(api, bound);
    const decision = await verifySourceDecision(api, bound);
    assert.equal(
      decision.digest,
      expectedDigest,
      "Publisher differs from actual source-job decision",
    );
    await decision.recheck();
    await assertBoundCurrentJobs(api, bound);
    await status("success");
    const after = await verifySourceDecision(api, bound);
    assert.equal(after.digest, expectedDigest, "Decision changed after publication");
    await after.recheck();
    await assertBoundCurrentJobs(api, bound);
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
    assertPreservedSourceInputs(await preflightBootstrap(sourceSHA));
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
          pullObservation: bound.observations,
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
