import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import {
  mapping,
  array,
  planProtectionTransition,
  blobSHA,
  SOURCE_INPUTS,
  SOURCE_CONTEXT,
  PREDECESSOR_CONTEXT,
  MECHANISM_PATHS,
  SOURCE_REF,
  SOURCE_WORKFLOW,
  CALLER_WORKFLOW,
  CANARY_WORKFLOW,
  CANARY_REFS,
  REPOSITORY,
  FROZEN_V18_SHA,
  FROZEN_V19_SHA,
  FROZEN_V20_SHA,
  FROZEN_V21_SHA,
  FROZEN_V22_SHA,
  FROZEN_V23_SHA,
} from "./runtime-admission-source-successor-v24.ts";
import {
  createProvider,
  collectSource,
  verifySourceDecision,
  executionFromEnvironment,
} from "./runtime-admission-source-successor-v24-provider.ts";
import type { Execution } from "./runtime-admission-source-successor-v24-execution.ts";
import {
  binding,
  sourceSHA,
  headSHA,
  git,
  actualTree,
  fixture,
  rawTree,
  leaf,
  verified,
  protections,
  actor,
  repository,
  history,
  nativeFixture,
  instantWait,
  pull,
  statusParameters,
} from "./runtime-admission-source-successor-v24-test-fixtures.ts";
import { SOURCE_COVERAGE_IMAGES } from "./runtime-admission-source-successor-v24-target.ts";
async function providerTrees() {
  const base = actualTree(binding.baseSHA),
    mechanism = actualTree(binding.mechanismCommitSHA),
    value = fixture(),
    head = value.head,
    caller = value.callerBytes;
  const retained = actualTree(FROZEN_V23_SHA),
    sourceLeaves = new Map(retained.entries);
  for (const path of MECHANISM_PATHS) {
    const entry = mechanism.entries.get(path);
    assert.ok(entry);
    sourceLeaves.set(path, entry);
  }
  for (const path of [...SOURCE_INPUTS, ...SOURCE_COVERAGE_IMAGES.map((row) => row.path)]) {
    sourceLeaves.set(path, leaf(path, await readFile(new URL("../" + path, import.meta.url))));
  }
  const source = verified(rawTree([...sourceLeaves.values()]), sourceSHA);
  const byRevision = new Map([base, mechanism, head, source].map((tree) => [tree.revision, tree]));
  const byTree = new Map([...byRevision.values()].map((tree) => [tree.sha, tree]));
  const blobs = new Map<string, Buffer>();
  for (const rev of [binding.baseSHA, binding.mechanismCommitSHA]) {
    for (const path of [
      "package.json",
      "pnpm-lock.yaml",
      ".github/workflows/docs-admission-evidence.yml",
      "scripts/docs-b304-policy-transition.ts",
    ]) {
      const bytes = git("show", rev + ":" + path);
      blobs.set(blobSHA(bytes), bytes);
    }
  }
  blobs.set(blobSHA(caller), caller);
  return { base, mechanism, value, head, source, byRevision, byTree, blobs };
}
function sourceLocks() {
  const previous = new Map([
    [SOURCE_REF.slice(11), sourceSHA],
    ["governance/runtime-admission-source-successor-v23", FROZEN_V23_SHA],
    ["governance/runtime-admission-source-successor-v22", FROZEN_V22_SHA],
    ["governance/runtime-admission-source-successor-v21", FROZEN_V21_SHA],
    ["governance/runtime-admission-source-successor-v20", FROZEN_V20_SHA],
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
    id: [123, 28827352, 28748051, 28710150, 28680033, 28647908, 28615143, 28593616, 28123607][
      index
    ]!,
    source: REPOSITORY,
    source_type: "Repository",
    target: "branch",
    enforcement: "active",
    conditions: { ref_name: { include: ["refs/heads/" + name], exclude: [] } },
    bypass_actors: [],
    current_user_can_bypass: "never",
    rules: [{ type: "deletion" }, { type: "non_fast_forward" }, { type: "update" }],
  }));
  return { previous, locks };
}
void test("provider binds the exact reviewed product prefix, original native evidence and every frozen source", async () => {
  const { base, value, byRevision, byTree, blobs } = await providerTrees();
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
    pullRequest: binding.pullRequest,
    targetBaseSHA: binding.baseSHA,
    targetHeadSHA: headSHA,
  };
  const { previous, locks } = sourceLocks();
  const native = nativeFixture({
    pullRequest: binding.pullRequest,
    pullId: binding.pullId,
    baseSHA: binding.baseSHA,
    headSHA,
    headRef: binding.headRef,
  });
  const protection = protections(),
    main = { ...protection.main, current_user_can_bypass: "never" },
    identity = { ...protection.identity, current_user_can_bypass: "never" };
  let frozenV19Drift = false,
    frozenV21Drift = false,
    frozenV22Drift = false,
    frozenV23Drift = false,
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
              prefixDrift && revision === binding.mechanismCommitSHA
                ? base.sha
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
        return {
          ...mapping(value.defaultBranch),
          commit: { sha: mainDrift ? headSHA : binding.baseSHA },
        };
      }
      if (route.startsWith("branches/")) {
        const name = decodeURIComponent(route.slice(9));
        return {
          name,
          protected: true,
          commit: {
            sha:
              (frozenV19Drift && name.endsWith("-v19")) ||
              (frozenV21Drift && name.endsWith("-v21")) ||
              (frozenV22Drift && name.endsWith("-v22")) ||
              (frozenV23Drift && name.endsWith("-v23"))
                ? headSHA
                : previous.get(name),
          },
        };
      }
      if (route.startsWith("actions/runs?") || route.startsWith("actions/runs/1000")) {
        return native.api.get(path);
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
      if (route === "pulls/" + binding.pullRequest) {
        return value.pull;
      }
      if (route.startsWith("pulls/" + binding.pullRequest + "/commits?")) {
        return history();
      }
      if (route.startsWith("pulls/" + binding.pullRequest + "/files?")) {
        return value.files;
      }
      if (route.startsWith("pulls?")) {
        return [value.pull];
      }
      throw Error("Unexpected route: " + route);
    },
  };
  const bound = await collectSource(api, execution),
    decision = await verifySourceDecision(api, bound, instantWait);
  assert.equal(decision.result, "exact-reviewed-installer-with-original-native-evidence");
  native.run.conclusion = "failure";
  native.job.conclusion = "failure";
  await assert.rejects(verifySourceDecision(api, bound, instantWait));
  native.run.conclusion = "success";
  native.job.conclusion = "success";
  mapping(value.pull).updated_at = "2026-12-04T00:00:00Z";
  await bound.recheck();
  mapping(mapping(value.pull).head).sha = "c".repeat(40);
  await assert.rejects(bound.recheck());
  mapping(mapping(value.pull).head).sha = headSHA;
  frozenV19Drift = true;
  await assert.rejects(bound.recheck(), /Frozen V19 source changed/u);
  frozenV19Drift = false;
  frozenV21Drift = true;
  await assert.rejects(bound.recheck(), /Frozen Source21 source changed/u);
  frozenV21Drift = false;
  frozenV22Drift = true;
  await assert.rejects(bound.recheck(), /Frozen Source22 source changed/u);
  frozenV22Drift = false;
  frozenV23Drift = true;
  await assert.rejects(bound.recheck(), /Frozen Source23 source changed/u);
  frozenV23Drift = false;
  mainDrift = true;
  await assert.rejects(bound.recheck(), /Current protected main moved/u);
  mainDrift = false;
  blobDrift = true;
  await assert.rejects(collectSource(api, execution), /Git blob content\/length mismatch/u);
  blobDrift = false;
  prefixDrift = true;
  await assert.rejects(
    collectSource(api, execution),
    /strictEqual|Expected values|mechanism|equal/u,
  );
  prefixDrift = false;

  // A real installed-base provider scenario exercises the permanent profile.
  // Only the new provider owns live protection; the frozen V23 semantic owner
  // receives the authenticated ordinary evidence without a rewritten profile.
  const installed = value.head;
  const ordinaryHeadSHA = "c".repeat(40);
  const ordinaryPath = "README.md";
  const ordinaryBytes = Buffer.from("Ordinary PR after the qualified policy installation\n");
  const ordinaryLeaf = leaf(ordinaryPath, ordinaryBytes);
  const ordinaryTree = verified(
    rawTree(
      [...installed.entries.values()]
        .filter((entry) => entry.path !== ordinaryPath)
        .concat(ordinaryLeaf),
    ),
    ordinaryHeadSHA,
  );
  byRevision.set(ordinaryHeadSHA, ordinaryTree);
  byTree.set(ordinaryTree.sha, ordinaryTree);
  const ordinaryPull = {
    ...pull(),
    id: 6000000001,
    number: 600,
    commits: 1,
    changed_files: 1,
    base: { sha: headSHA, ref: "main", repo: repository },
    head: { sha: ordinaryHeadSHA, ref: "test/ordinary-after-v24", repo: repository },
  };
  const ordinaryExecution: Execution = {
    ...execution,
    mode: "reusable",
    event: "pull_request_target",
    pullRequest: ordinaryPull.number,
    targetBaseSHA: headSHA,
    targetHeadSHA: ordinaryHeadSHA,
    callerWorkflowSHA: headSHA,
    callerWorkflowRef: `${REPOSITORY}/${CALLER_WORKFLOW}@refs/heads/main`,
  };
  const ordinaryCommit = {
    ...history().at(-1)!,
    sha: ordinaryHeadSHA,
    parents: [{ sha: headSHA }],
  };
  const ordinaryNative = nativeFixture({
    pullRequest: ordinaryPull.number,
    pullId: ordinaryPull.id,
    baseSHA: headSHA,
    headSHA: ordinaryHeadSHA,
    headRef: ordinaryPull.head.ref,
  });
  const joint = planProtectionTransition(protection.main, protection.identity, "add");
  const final = planProtectionTransition(joint.main, joint.identity, "finalize");
  mapping(main).rules = final.main.rules;
  const ordinaryApi = {
    get: async (path: string): Promise<unknown> => {
      const route = path.replace(`repos/${REPOSITORY}/`, "");
      if (route === "branches/main") {
        return { name: "main", protected: true, commit: { sha: headSHA } };
      }
      if (route === "pulls/" + ordinaryPull.number) {
        return ordinaryPull;
      }
      if (route.startsWith("pulls/" + ordinaryPull.number + "/commits?")) {
        return [ordinaryCommit];
      }
      if (route.startsWith("pulls/" + ordinaryPull.number + "/files?")) {
        return [{ filename: ordinaryPath, status: "modified", sha: ordinaryLeaf.sha }];
      }
      if (route.startsWith("pulls?")) {
        return [ordinaryPull];
      }
      if (route.startsWith("actions/runs?") || route.startsWith("actions/runs/1000")) {
        return ordinaryNative.api.get(path);
      }
      if (route.startsWith("actions/runs/")) {
        return {
          id: ordinaryExecution.runId,
          run_attempt: 1,
          event: "pull_request_target",
          path: CALLER_WORKFLOW,
          head_sha: ordinaryHeadSHA,
          head_branch: ordinaryPull.head.ref,
          repository,
          actor,
          referenced_workflows: [
            { path: `${REPOSITORY}/${SOURCE_WORKFLOW}@${sourceSHA}`, sha: sourceSHA },
          ],
        };
      }
      return api.get(path);
    },
  };
  const ordinaryBound = await collectSource(ordinaryApi, ordinaryExecution);
  const originalEvidence = structuredClone(ordinaryBound.evidence);
  const ordinaryDecision = await verifySourceDecision(ordinaryApi, ordinaryBound, instantWait);
  assert.notEqual(
    ordinaryDecision.result,
    "exact-reviewed-installer-with-original-native-evidence",
  );
  await ordinaryDecision.recheck();
  assert.deepEqual(ordinaryBound.evidence, originalEvidence);
  const validFinalProfile = structuredClone(main);
  for (const mutate of [
    () => {
      const parameters = statusParameters(main);
      parameters.required_status_checks = array(parameters.required_status_checks)
        .map(mapping)
        .filter((check) => check.context !== SOURCE_CONTEXT);
    },
    () => {
      const parameters = statusParameters(main);
      parameters.required_status_checks = array(parameters.required_status_checks)
        .map(mapping)
        .filter((check) => check.context !== "trusted-admission-evidence");
    },
    () => {
      const checks = array(statusParameters(main).required_status_checks).map(mapping);
      checks.find((check) => check.context === SOURCE_CONTEXT)!.integration_id = 1;
    },
    () => {
      mapping(main).bypass_actors = [];
    },
  ]) {
    mutate();
    await assert.rejects(collectSource(ordinaryApi, ordinaryExecution));
    Object.assign(main, structuredClone(validFinalProfile));
  }
});
void test("Source24 transport publishes only its own context and retains bounded queued GET/never-retried POST", async () => {
  const requests: { url: string; init: RequestInit }[] = [];
  let now = 0,
    limited = true;
  const api = createProvider("unit-token", {
    fetch: async (url, init) => {
      requests.push({ url, init });
      if (limited) {
        limited = false;
        return new Response(null, { status: 429, headers: { "retry-after": "1" } });
      }
      return Response.json({ ok: true });
    },
    now: () => now,
    sleep: async (milliseconds) => {
      now += milliseconds;
    },
    report: () => null,
  });
  await Promise.all([
    api.get("repos/" + REPOSITORY),
    api.get("repos/" + REPOSITORY + "/branches/main"),
  ]);
  assert.equal(requests.length, 3);
  assert.equal(now, 1000);
  await api.postStatus(headSHA, {
    context: SOURCE_CONTEXT,
    state: "pending",
    description: "unit",
    target_url: "https://example.invalid",
  });
  assert.equal(requests.length, 4);
  const body = requests.at(-1)!.init.body;
  assert.ok(typeof body === "string");
  assert.equal(mapping(JSON.parse(body) as unknown).context, SOURCE_CONTEXT);
  assert.throws(() =>
    api.postStatus(headSHA, {
      context: PREDECESSOR_CONTEXT,
      state: "success",
      description: "unit",
      target_url: "https://example.invalid",
    }),
  );
  assert.throws(() => api.get("repos/foreign/repository"));
  let posts = 0;
  const refused = createProvider("unit-token", {
    fetch: async () => {
      posts += 1;
      return new Response(null, { status: 429, headers: { "retry-after": "1" } });
    },
    now: () => 0,
    sleep: async () => assert.fail("POST must never wait/retry"),
    report: () => null,
  });
  await assert.rejects(
    refused.postStatus(headSHA, {
      context: SOURCE_CONTEXT,
      state: "pending",
      description: "unit",
      target_url: "https://example.invalid",
    }),
    /POST is never retried/u,
  );
  await assert.rejects(refused.get("repos/" + REPOSITORY), /POST is never retried/u);
  assert.equal(posts, 1);
});
void test("ordinary preparation runs only for its exact non-authorizing source ref", async () => {
  const path = "../.github/workflows/runtime-admission-source-successor-v24-full-preparation.yml";
  const workflow = mapping(
    parseYaml(await readFile(new URL(path, import.meta.url), "utf8")) as unknown,
  );
  assert.deepEqual(workflow.on, {
    push: { branches: ["prep/runtime-admission-source-v24-ordinary-20261205"] },
  });
});

void test("GitHub event selection cannot turn an ordinary PR or foreign branch into a preinstall canary", async () => {
  const reference = CANARY_REFS[0]!;
  const actualPull = pull();
  actualPull.head.ref = reference.slice("refs/heads/".length);
  const api = {
    get: async (path: string): Promise<unknown> =>
      path.includes("pulls?") ? [actualPull] : actualPull,
  };
  const event = { repository, ref: reference, after: headSHA, deleted: false };
  const environment = {
    GITHUB_REPOSITORY: REPOSITORY,
    SOURCE_WORKFLOW_REPOSITORY: REPOSITORY,
    SOURCE_WORKFLOW_PATH: SOURCE_WORKFLOW,
    SOURCE_WORKFLOW_SHA: sourceSHA,
    SOURCE_WORKFLOW_REF: `${REPOSITORY}/${SOURCE_WORKFLOW}@${sourceSHA}`,
    GITHUB_WORKFLOW_SHA: headSHA,
    GITHUB_WORKFLOW_REF: `${REPOSITORY}/${CANARY_WORKFLOW}@${reference}`,
    GITHUB_RUN_ID: "12345",
    GITHUB_RUN_ATTEMPT: "1",
    GITHUB_EVENT_NAME: "push",
    GITHUB_REF: reference,
    GITHUB_SHA: headSHA,
  };
  const canary = await executionFromEnvironment(api, environment, event);
  assert.equal(canary.mode, "canary");
  assert.equal(canary.targetBaseSHA, binding.baseSHA);
  assert.equal(canary.targetHeadSHA, headSHA);
  for (const change of [
    { GITHUB_EVENT_NAME: "pull_request_target" },
    { GITHUB_WORKFLOW_SHA: sourceSHA },
    { SOURCE_WORKFLOW_REF: `${REPOSITORY}/${SOURCE_WORKFLOW}@refs/heads/main` },
    { GITHUB_WORKFLOW_REF: `${REPOSITORY}/${CALLER_WORKFLOW}@${reference}` },
  ]) {
    await assert.rejects(executionFromEnvironment(api, { ...environment, ...change }, event));
  }
  await assert.rejects(
    executionFromEnvironment(
      api,
      { ...environment, GITHUB_REF: "refs/heads/unrelated" },
      { ...event, ref: "refs/heads/unrelated" },
    ),
  );
  const ordinary = await executionFromEnvironment(
    api,
    {
      ...environment,
      GITHUB_EVENT_NAME: "pull_request_target",
      GITHUB_REF: "refs/heads/main",
      GITHUB_SHA: binding.baseSHA,
      GITHUB_WORKFLOW_SHA: binding.baseSHA,
      GITHUB_WORKFLOW_REF: `${REPOSITORY}/${CALLER_WORKFLOW}@refs/heads/main`,
    },
    { ...event, pull_request: actualPull, mode: "canary" },
  );
  assert.equal(ordinary.mode, "reusable");
  assert.equal(ordinary.event, "pull_request_target");
  actualPull.draft = true;
  await assert.rejects(executionFromEnvironment(api, environment, event));
});
