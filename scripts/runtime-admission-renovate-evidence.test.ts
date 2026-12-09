import assert from "node:assert/strict";
import { test } from "node:test";
import { leaf, rawTree } from "./runtime-admission-source-successor-v24-test-fixtures.ts";
import { REPOSITORY, REPOSITORY_ID } from "./runtime-admission-source-successor-v18.ts";
import {
  NativeEvidenceRefused,
  type EvidenceWait,
} from "./runtime-admission-source-successor-v18-evidence.ts";
import {
  verifyRenovateEvidence,
  type RenovateEvidenceTarget,
} from "./runtime-admission-renovate-evidence.ts";
import type { GitHubReadApi } from "./runtime-admission-source-successor-v4.ts";

const target: RenovateEvidenceTarget = {
  pullRequest: 590,
  pullId: 590000,
  headRef: "fix/renovate-dependencies",
  baseSHA: "b".repeat(40),
  headSHA: "c".repeat(40),
  qualifiedSourceSHA: "a".repeat(40),
};
const repo = { id: REPOSITORY_ID, full_name: REPOSITORY };
const root = `repos/${REPOSITORY}`;
const instant: EvidenceWait = {
  budgetMs: 0,
  intervalMs: 1,
  now: () => 0,
  delay: async () => {
    throw new Error("Unexpected wait");
  },
};
const definitions = [
  {
    id: 323058653,
    path: ".github/workflows/ci.yml",
    job: "check",
    install: ["Run pnpm install --frozen-lockfile"],
  },
  {
    id: 395218595,
    path: ".github/workflows/node24-compatibility.yml",
    job: "Node.js 24 compatibility",
    install: ["Prove selected Node runtime", "Install the frozen compatible toolchain"],
  },
];

function fixture(mainOnly = true) {
  const blobs = new Map<string, Buffer>();
  const files = definitions.map((definition) => {
    const bytes = Buffer.from(
      JSON.stringify({
        name: definition.job,
        on: { pull_request: mainOnly ? { branches: ["main"] } : {} },
      }),
    );
    const entry = leaf(definition.path, bytes);
    blobs.set(entry.sha, bytes);
    return entry;
  });
  const trees = new Map(
    [target.baseSHA, target.headSHA, target.qualifiedSourceSHA].map((revision) => [
      revision,
      rawTree(files),
    ]),
  );
  const pull = {
    id: target.pullId,
    number: target.pullRequest,
    state: "open",
    draft: false,
    merged: false,
    base: { sha: target.baseSHA, ref: "main", repo: { ...repo } },
    head: { sha: target.headSHA, ref: target.headRef, repo: { ...repo } },
  };
  const main = { name: "main", protected: true, commit: { sha: target.baseSHA } };
  const comparison = {
    status: "ahead",
    behind_by: 0,
    base_commit: { sha: target.baseSHA },
    merge_base_commit: { sha: target.baseSHA },
  };
  const groups = definitions.map((definition, index) => {
    // These empty pull_requests arrays match actual runs 48419534494/48419534405.
    const run = {
      id: index + 10,
      run_attempt: 1,
      workflow_id: definition.id,
      path: definition.path,
      event: "pull_request",
      head_sha: target.headSHA,
      head_branch: target.headRef,
      repository: { ...repo },
      head_repository: { ...repo },
      pull_requests: [] as unknown[],
      status: "completed",
      conclusion: "success" as string | null,
    };
    const names = [
      ...definition.install,
      "Install the isolated Node 24 Renovate tool without lifecycle scripts",
      "Build the allowed native validator dependency with managed Node 24",
      "Run pnpm check",
    ];
    const job = {
      id: index + 100,
      run_id: run.id,
      run_attempt: 1,
      head_sha: target.headSHA,
      name: definition.job,
      status: "completed",
      conclusion: "success",
      steps: names.map((name, number) => ({
        number: number + 1,
        name,
        status: "completed",
        conclusion: "success",
      })),
    };
    return {
      workflow: definition.id,
      runs: [run],
      job,
      jobTotal: 1,
      censusExtra: 0,
      attemptOverride: undefined as typeof run | undefined,
    };
  });
  const api: GitHubReadApi = {
    get: async (path) => {
      const result = (): unknown => {
        if (path === `${root}/pulls/${target.pullRequest}`) {
          return pull;
        }
        if (path === `${root}/branches/main`) {
          return main;
        }
        if (path === `${root}/compare/${target.baseSHA}...${target.headSHA}`) {
          return comparison;
        }
        const commit = path.match(/\/git\/commits\/([a-f0-9]{40})$/u);
        if (commit) {
          const image = trees.get(commit[1]!);
          assert.ok(image);
          return { sha: commit[1], tree: { sha: image.sha } };
        }
        const tree = path.match(/\/git\/trees\/([a-f0-9]{40})\?recursive=true$/u);
        if (tree) {
          const image = [...trees.values()].find((value) => value.sha === tree[1]);
          assert.ok(image);
          return image;
        }
        const blob = path.match(/\/git\/blobs\/([a-f0-9]{40})$/u);
        if (blob) {
          const bytes = blobs.get(blob[1]!);
          assert.ok(bytes);
          return {
            sha: blob[1],
            encoding: "base64",
            size: bytes.length,
            content: bytes.toString("base64"),
          };
        }
        const census = path.match(
          /\/actions\/workflows\/(\d+)\/runs\?event=pull_request&head_sha=([a-f0-9]{40})&per_page=100&page=1$/u,
        );
        if (census) {
          assert.equal(census[2], target.headSHA);
          const group = groups.find((value) => value.workflow === Number(census[1]));
          assert.ok(group);
          return { total_count: group.runs.length + group.censusExtra, workflow_runs: group.runs };
        }
        const run = path.match(
          /\/actions\/runs\/(\d+)(?:\/attempts\/(\d+))?(\/jobs\?per_page=100&page=1)?$/u,
        );
        if (run) {
          const group = groups.find((value) => value.runs.some((row) => row.id === Number(run[1])));
          assert.ok(group);
          const row = group.runs.find((value) => value.id === Number(run[1]))!;
          if (run[3]) {
            return { total_count: group.jobTotal, jobs: [group.job] };
          }
          return run[2] ? (group.attemptOverride ?? row) : row;
        }
        throw new Error(`Unexpected native CI endpoint: ${path}`);
      };
      return structuredClone(result());
    },
  };
  return { api, pull, main, comparison, groups, blobs, trees, files };
}
const verify = (value: ReturnType<typeof fixture>) =>
  verifyRenovateEvidence(value.api, target, instant);

void test("real empty PR associations require canonical main-only images and support the current rerun attempt", async () => {
  const value = fixture();
  value.groups[0]!.runs[0]!.run_attempt = 2;
  value.groups[0]!.job.run_attempt = 2;
  const witness = await verify(value);
  assert.match(witness.snapshot, /323058653/u);
  assert.match(witness.snapshot, /395218595/u);
  await witness.recheck();
  value.groups[0]!.runs[0]!.pull_requests = [
    {
      ...value.pull,
      base: { ...value.pull.base, repo: { id: REPOSITORY_ID } },
      head: { ...value.pull.head, repo: { id: REPOSITORY_ID } },
    },
  ];
  await verify(value);
});

void test("empty associations cannot establish a prior target base without main-only workflow proof", async () => {
  await assert.rejects(verify(fixture(false)), /main exclusively/u);
});

void test("workflow images must be exact regular Git blobs from the qualified source", async () => {
  const changed = fixture(),
    regular = changed.files[0]!;
  changed.trees.set(target.headSHA, rawTree([{ ...regular, mode: "100755" }, changed.files[1]!]));
  await assert.rejects(verify(changed), /workflow image changed/u);
  const corrupt = fixture();
  const first = corrupt.files[0]!;
  corrupt.blobs.set(first.sha, Buffer.alloc(first.size!, 120));
  await assert.rejects(verify(corrupt), /Git blob content/u);
});

void test("lookalike workflow, foreign issuer repository, stale head and wrong event cannot supply CI evidence", async () => {
  const changes: Array<(value: ReturnType<typeof fixture>) => void> = [
    (value) => {
      value.groups[0]!.runs[0]!.workflow_id += 1;
    },
    (value) => {
      value.groups[0]!.runs[0]!.path = ".github/workflows/fake.yml";
    },
    (value) => {
      value.groups[0]!.runs[0]!.repository.id += 1;
    },
    (value) => {
      value.groups[0]!.runs[0]!.head_repository.full_name = "other/repo";
    },
    (value) => {
      value.groups[0]!.runs[0]!.head_sha = "d".repeat(40);
    },
    (value) => {
      value.groups[0]!.runs[0]!.event = "push";
    },
  ];
  for (const change of changes) {
    const value = fixture();
    change(value);
    await assert.rejects(verify(value));
  }
});

void test("supplied PR associations must bind the same PR and actual base", async () => {
  const value = fixture();
  value.groups[0]!.runs[0]!.pull_requests = [
    { ...value.pull, base: { ...value.pull.base, sha: "d".repeat(40) } },
  ];
  await assert.rejects(verify(value), /base\/head drift/u);
});

void test("current main, PR head and base ancestry reject stale or future targets", async () => {
  const future = fixture();
  future.comparison.merge_base_commit.sha = "d".repeat(40);
  await assert.rejects(verify(future), /stale or future base/u);
  const main = fixture();
  main.main.commit.sha = "d".repeat(40);
  await assert.rejects(verify(main), /Current protected main/u);
  const head = fixture();
  head.pull.head.sha = "d".repeat(40);
  await assert.rejects(verify(head), /base\/head drift/u);
});

void test("failed, cancelled and skipped current CI never fall back to an older successful run", async () => {
  for (const conclusion of ["failure", "cancelled", "skipped"]) {
    const value = fixture(),
      group = value.groups[0]!;
    group.runs.push({ ...structuredClone(group.runs[0]!), id: 99, conclusion });
    await assert.rejects(verify(value), /Latest native CI run did not succeed/u);
  }
});

void test("frozen install, runtime, native build and complete check steps must actually execute", async () => {
  for (const [index, name] of [
    [0, "Run pnpm install --frozen-lockfile"],
    [1, "Prove selected Node runtime"],
    [1, "Install the frozen compatible toolchain"],
    [0, "Build the allowed native validator dependency with managed Node 24"],
    [1, "Run pnpm check"],
  ] as const) {
    for (const omit of [false, true]) {
      const value = fixture(),
        job = value.groups[index]!.job;
      if (omit) {
        job.steps = job.steps.filter((step) => step.name !== name);
      } else {
        job.steps.find((step) => step.name === name)!.conclusion = "skipped";
      }
      await assert.rejects(verify(value), /Required native CI step did not execute/u);
    }
  }
});

void test("attempt and job evidence must be complete and belong to the current run", async () => {
  const attempt = fixture();
  attempt.groups[0]!.attemptOverride = { ...attempt.groups[0]!.runs[0]!, run_attempt: 2 };
  await assert.rejects(verify(attempt));
  const job = fixture();
  job.groups[1]!.job.run_attempt = 2;
  await assert.rejects(verify(job), /Native CI job did not succeed/u);
  const missing = fixture();
  missing.groups[0]!.jobTotal = 2;
  await assert.rejects(verify(missing), /Incomplete native CI jobs/u);
  const census = fixture();
  census.groups[0]!.censusExtra = 1;
  await assert.rejects(verify(census), /Incomplete native CI run census/u);
});

void test("pending CI waits within its budget and missing CI is not a successful omission", async () => {
  const value = fixture(),
    run = value.groups[0]!.runs[0]!;
  run.status = "in_progress";
  run.conclusion = null;
  let now = 0;
  const wait: EvidenceWait = {
    budgetMs: 5,
    intervalMs: 1,
    now: () => now,
    delay: async (milliseconds) => {
      now += milliseconds;
      run.status = "completed";
      run.conclusion = "success";
    },
  };
  await verifyRenovateEvidence(value.api, target, wait);
  assert.equal(now, 1);
  const missing = fixture();
  missing.groups[1]!.runs = [];
  await assert.rejects(
    verify(missing),
    (error: unknown) => error instanceof NativeEvidenceRefused && error.kind === "not-terminal",
  );
});

void test("witness recheck rejects a newer run, rerun attempt, or PR movement", async () => {
  for (const mutation of ["new-run", "attempt", "head"]) {
    const value = fixture(),
      witness = await verify(value),
      group = value.groups[0]!;
    if (mutation === "new-run") {
      group.runs.push({
        ...structuredClone(group.runs[0]!),
        id: 99,
        status: "queued",
        conclusion: null,
      });
    } else if (mutation === "attempt") {
      group.runs[0]!.run_attempt = 2;
      group.job.run_attempt = 2;
    } else {
      value.pull.head.sha = "d".repeat(40);
    }
    await assert.rejects(witness.recheck());
  }
});
