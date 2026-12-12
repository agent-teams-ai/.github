import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import YAML from "yaml";
import {
  recoveryBlob,
  prepareAdmissionRecovery,
  POLICY_PATH,
  EXCEPTIONS_PATH,
  RECOVERY_AUTHORITY_PATH,
} from "./docs-legacy-admission-recovery.mjs";
import { PLATFORM_RECOVERY_AUTHORITY_PATH } from "./docs-platform-admission-recovery.mjs";
import {
  legacyRecoveryExecution,
  verifyAdmissionController,
} from "./verify-docs-admission-change.mjs";

const INVENTORY_PATH = "governance/organization-repository-inventory.json";
const REGISTRATION_PATH = "governance/repository-registration-supplements.json";
const B304_AUTHORITY_PATH = "governance/docs-b304-registry-recovery.json";
const B304_PROOF_PATH = "governance/evidence/docs-b304-registry-recovery/runtime-20261126.json";
const MANAGED_RUNTIME_PATH = "scripts/docs-managed-runtime-policy.ts";
const B304_POLICY_AUTHORITY_PATH = "governance/docs-b304-policy-transition.json";
const B304_POLICY_OWNER_PATH = "scripts/docs-b304-policy-transition.ts";
const B304_POLICY_TYPES_PATH = "scripts/docs-b304-policy-types.ts";

const workflow = await readFile(
  new URL("../.github/workflows/docs-admission-evidence.yml", import.meta.url),
  "utf8",
);
const block = workflow
  .split("          script: |\n")[1]
  .split("      - uses: actions/checkout@")[0];
const source = block
  .split("\n")
  .map((line) => line.slice(12))
  .join("\n");
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const execute = new AsyncFunction("context", "github", "core", "require", "process", source);

function gitTree(files) {
  const root = new Map();
  const entries = [];
  for (const [filePath, content] of Object.entries(files)) {
    const parts = filePath.split("/");
    let parent = root;
    for (const name of parts.slice(0, -1)) {
      if (!parent.has(name)) parent.set(name, new Map());
      parent = parent.get(name);
    }
    parent.set(parts.at(-1), Buffer.from(content));
  }
  function directory(node, prefix) {
    const children = [];
    for (const [name, value] of node) {
      const filePath = prefix ? `${prefix}/${name}` : name;
      const entry =
        value instanceof Map
          ? { path: filePath, type: "tree", mode: "040000", sha: directory(value, filePath) }
          : {
              path: filePath,
              type: "blob",
              mode: "100644",
              sha: recoveryBlob(value),
              size: value.length,
            };
      entries.push(entry);
      children.push({ ...entry, name });
    }
    children.sort((a, b) =>
      Buffer.compare(
        Buffer.from(a.name + (a.type === "tree" ? "/" : "")),
        Buffer.from(b.name + (b.type === "tree" ? "/" : "")),
      ),
    );
    const bytes = Buffer.concat(
      children.flatMap((entry) => [
        Buffer.from(`${entry.mode.replace(/^0/u, "")} ${entry.name}\0`),
        Buffer.from(entry.sha, "hex"),
      ]),
    );
    return createHash("sha1").update(`tree ${bytes.length}\0`).update(bytes).digest("hex");
  }
  return { sha: directory(root, ""), tree: entries, truncated: false };
}

async function fixture(mutate = () => {}) {
  const identity = { id: 1316243981, full_name: "agent-teams-ai/.github" };
  const pull = {
    id: 55,
    number: 88,
    state: "open",
    merged: false,
    changed_files: 1,
    commits: 1,
    updated_at: "2026-09-08T12:00:00Z",
    base: { repo: identity, sha: "a".repeat(40), ref: "main" },
    head: { repo: identity, sha: "b".repeat(40), ref: "synthetic-selection" },
  };
  const context = {
    eventName: "pull_request_target",
    sha: pull.base.sha,
    ref: "refs/heads/main",
    runId: 3117,
    repo: { owner: "agent-teams-ai", repo: ".github" },
    payload: { pull_request: pull },
  };
  const state = {
    context,
    files: [
      {
        filename: POLICY_PATH,
        status: "modified",
        sha: recoveryBlob(Buffer.from(`synthetic:${POLICY_PATH}`)),
      },
    ],
    live: structuredClone(pull),
    branch: pull.base.sha,
    contentShaWrong: false,
    contentCalls: 0,
    headFiles: {
      [POLICY_PATH]: `synthetic:${POLICY_PATH}`,
      [EXCEPTIONS_PATH]: `synthetic:${EXCEPTIONS_PATH}`,
      [INVENTORY_PATH]: `synthetic:${INVENTORY_PATH}`,
      [REGISTRATION_PATH]: `synthetic:${REGISTRATION_PATH}`,
      [B304_AUTHORITY_PATH]: '{"schema_version":1,"authorization":null}',
      [B304_POLICY_AUTHORITY_PATH]:
        '{"schema_version":1,"runtime":null,"token":null,"ef":null,"orch":null,"platform":null}',
      "README.md": "unchanged",
    },
    mutateTree: () => {},
    comparisonStatus: "ahead",
    afterMaterialize: () => {},
    controller: { ...identity, default_branch: "main", archived: false, disabled: false },
  };
  const oldTree = gitTree({ ...state.headFiles, [POLICY_PATH]: "prior-policy" });
  mutate(state);
  const newTree = gitTree(state.headFiles);
  state.mutateTree(newTree);
  const writes = new Map();
  const outputs = new Map();
  const failures = [];
  const github = {
    paginate: async () => state.files,
    rest: {
      pulls: { listFiles: () => {}, get: async () => ({ data: state.live }) },
      git: {
        getCommit: async ({ commit_sha }) => ({
          data: {
            sha: commit_sha,
            tree: { sha: commit_sha === pull.base.sha ? oldTree.sha : newTree.sha },
          },
        }),
        getTree: async ({ tree_sha }) => ({ data: tree_sha === oldTree.sha ? oldTree : newTree }),
        getBlob: async ({ file_sha }) => {
          const matches = Object.entries(state.headFiles).filter(
            ([, value]) => recoveryBlob(Buffer.from(value)) === file_sha,
          );
          assert.equal(matches.length, 1);
          const [filePath] = matches[0];
          assert.ok(
            [
              POLICY_PATH,
              EXCEPTIONS_PATH,
              INVENTORY_PATH,
              REGISTRATION_PATH,
              B304_AUTHORITY_PATH,
              B304_PROOF_PATH,
              B304_POLICY_AUTHORITY_PATH,
              "governance/evidence/docs-b304-policy-transition/runtime.json",
              "governance/evidence/docs-b304-policy-transition/token.json",
              "governance/evidence/docs-b304-policy-transition/ef.json",
              "governance/evidence/docs-b304-policy-transition/orch.json",
              "governance/evidence/docs-b304-policy-transition/platform.json",
            ].includes(filePath),
          );
          state.contentCalls++;
          const content = Buffer.from(state.headFiles[filePath]);
          if (state.contentCalls === 2) state.afterMaterialize();
          return {
            data: {
              encoding: state.blobEncoding ?? "base64",
              content: content.toString("base64"),
              size: state.blobSizeWrong ? content.length + 1 : content.length,
              sha: state.contentShaWrong ? "f".repeat(40) : recoveryBlob(content),
            },
          };
        },
      },
      repos: {
        compareCommits: async () => ({
          data: {
            status: state.comparisonStatus,
            base_commit: { sha: pull.base.sha },
            merge_base_commit: { sha: pull.base.sha },
            behind_by: 0,
            ahead_by: 1,
            total_commits: 1,
          },
        }),
        get: async () => ({ data: state.controller }),
        getBranch: async () => ({ data: { commit: { sha: state.branch } } }),
        getContent: async () => {
          throw new Error("Use authenticated Git blob, not Contents API");
        },
      },
    },
  };
  const requireMock = (name) => {
    if (name === "node:path") return path;
    if (name === "node:crypto") return { createHash };
    assert.equal(name, "node:fs/promises");
    return {
      writeFile: async (filename, content, options) => {
        assert.equal(options.flag, "wx");
        assert.equal(writes.has(filename), false);
        writes.set(filename, content);
      },
    };
  };
  try {
    await execute(
      context,
      github,
      {
        setFailed: (message) => failures.push(message),
        setOutput: (key, value) => outputs.set(key, value),
      },
      requireMock,
      { env: { RUNNER_TEMP: "/synthetic-runner", GITHUB_RUN_ATTEMPT: state.runAttempt ?? "1" } },
    );
  } catch (error) {
    failures.push(error.message);
  }
  return { ...state, writes, outputs, failures };
}

test("materializes only exact data and binds live central/base/head execution", async () => {
  const result = await fixture();
  assert.deepEqual(result.failures, []);
  assert.equal(result.outputs.get("mode"), "admission");
  assert.equal(result.writes.size, 4);
  assert.ok(result.outputs.get("inventory-path"));
  const execution = JSON.parse(result.writes.get(result.outputs.get("execution-path")));
  assert.deepEqual(execution.changed_files, [POLICY_PATH]);
  assert.equal(execution.execution_base, "a".repeat(40));
  assert.equal(execution.head, "b".repeat(40));
  assert.equal(execution.pull_number, 88);
  assert.equal(execution.pull_id, 55);
  assert.equal(execution.head_ref, "synthetic-selection");
  assert.equal(execution.run_id, 3117);
  assert.equal(execution.run_attempt, 1);
});

for (const withDocumentation of [false, true]) {
  test(`pending registration${withDocumentation ? " plus documentation" : ""} cannot disappear through no-op`, async () => {
    const result = await fixture((state) => {
      state.headFiles[POLICY_PATH] = "prior-policy";
      state.headFiles[REGISTRATION_PATH] = "updated pending observation";
      state.files = [
        {
          filename: REGISTRATION_PATH,
          status: "modified",
          sha: recoveryBlob(Buffer.from(state.headFiles[REGISTRATION_PATH])),
        },
      ];
      if (withDocumentation) {
        state.headFiles["docs/registration-notes.md"] = "dated pending navigation";
        state.files.push({
          filename: "docs/registration-notes.md",
          status: "added",
          sha: recoveryBlob(Buffer.from(state.headFiles["docs/registration-notes.md"])),
        });
      }
      state.context.payload.pull_request.changed_files = state.files.length;
      state.live.changed_files = state.files.length;
    });
    assert.deepEqual(result.failures, []);
    assert.equal(result.outputs.get("mode"), "pending-registration");
    assert.equal(result.contentCalls, 4);
    assert.equal(result.writes.size, 5);
    assert.equal(
      result.writes.get(result.outputs.get("registrations-path")).toString(),
      "updated pending observation",
    );
  });
}

test("atomic handoff materializes four exact documents while only three authority files change", async () => {
  const proof = "governance/evidence/docs-admission/registration-handoff.md";
  const result = await fixture((state) => {
    state.headFiles[INVENTORY_PATH] = "new complete inventory";
    state.headFiles[REGISTRATION_PATH] = "remaining pending rows";
    state.headFiles[proof] = "inert synthetic review notes";
    state.files = [POLICY_PATH, INVENTORY_PATH, REGISTRATION_PATH, proof].map((filename) => ({
      filename,
      status: filename === proof ? "added" : "modified",
      sha: recoveryBlob(Buffer.from(state.headFiles[filename])),
    }));
    state.context.payload.pull_request.changed_files = state.files.length;
    state.live.changed_files = state.files.length;
  });
  assert.deepEqual(result.failures, []);
  assert.equal(result.outputs.get("mode"), "registration-handoff");
  assert.equal(result.contentCalls, 4);
  assert.equal(result.writes.size, 5);
  assert.equal(result.writes.has(proof), false);
  assert.deepEqual(
    JSON.parse(result.writes.get(result.outputs.get("execution-path"))).changed_files,
    [POLICY_PATH, INVENTORY_PATH, REGISTRATION_PATH, proof].sort(),
  );
});

for (const [label, files] of [
  ["deletion", [{ filename: REGISTRATION_PATH, status: "removed" }]],
  [
    "rename away",
    [{ filename: "docs/moved.json", previous_filename: REGISTRATION_PATH, status: "renamed" }],
  ],
  [
    "rename into",
    [{ filename: REGISTRATION_PATH, previous_filename: "docs/moved.json", status: "renamed" }],
  ],
  ["addition", [{ filename: REGISTRATION_PATH, status: "added" }]],
  [
    "missing inventory",
    [REGISTRATION_PATH, POLICY_PATH].map((filename) => ({ filename, status: "modified" })),
  ],
  [
    "missing policy",
    [REGISTRATION_PATH, INVENTORY_PATH].map((filename) => ({ filename, status: "modified" })),
  ],
  [
    "exceptions mix",
    [REGISTRATION_PATH, EXCEPTIONS_PATH].map((filename) => ({ filename, status: "modified" })),
  ],
  [
    "ledger mix",
    [REGISTRATION_PATH, "governance/executable-spec-qualification.json"].map((filename) => ({
      filename,
      status: "modified",
    })),
  ],
  [
    "source mix",
    [REGISTRATION_PATH, "scripts/repository-registration.ts"].map((filename) => ({
      filename,
      status: "modified",
    })),
  ],
  [
    "deleted accompanying docs",
    [
      { filename: REGISTRATION_PATH, status: "modified" },
      { filename: "docs/notes.md", status: "removed" },
    ],
  ],
  [
    "modified evidence",
    [
      ...[REGISTRATION_PATH, INVENTORY_PATH, POLICY_PATH].map((filename) => ({
        filename,
        status: "modified",
      })),
      { filename: "governance/evidence/docs-admission/previous.md", status: "modified" },
    ],
  ],
]) {
  test(`registration materializer rejects ${label} before any no-op or credentialed mode`, async () => {
    const result = await fixture((state) => {
      state.files = files;
      state.context.payload.pull_request.changed_files = files.length;
    });
    assert.ok(result.failures.length, label);
    assert.equal(result.outputs.has("mode"), false);
    assert.equal(result.contentCalls, 0);
    assert.equal(result.writes.size, 0);
  });
}

test("registration checks precede unchanged Docs admission and keep separate credentials and private output custody", () => {
  const steps = YAML.parse(workflow).jobs["trusted-admission-evidence"].steps;
  const registration = steps.find(
    (step) => step.name === "Verify registration transition with trusted base code",
  );
  const admission = steps.find(
    (step) => step.name === "Verify materialized admission data with trusted base code",
  );
  const observer = steps.find((step) => step.id === "census");
  const cleanup = steps.find((step) => step.name === "Remove private census output");
  assert.equal(registration.env.GH_TOKEN, "${{ github.token }}");
  assert.equal(registration.env.DOCS_GOVERNANCE_READ_TOKEN, undefined);
  assert.equal(registration.env.DOCS_REGISTRATION_CENSUS_PATH, "${{ steps.census.outputs.path }}");
  assert.equal(registration.run, "node scripts/repository-registration.ts");
  assert.equal(
    registration.if,
    "steps.materialize.outputs.mode == 'pending-registration' || steps.materialize.outputs.mode == 'registration-handoff'",
  );
  assert.equal(
    admission.if,
    "steps.materialize.outputs.mode == 'admission' || steps.materialize.outputs.mode == 'registration-handoff'",
  );
  assert.equal(admission.run, "node scripts/verify-docs-admission-change.mjs");
  assert.equal(admission.env.GH_TOKEN, "${{ secrets.DOCS_GOVERNANCE_READ_TOKEN || github.token }}");
  assert.equal(
    admission.env.DOCS_GOVERNANCE_READ_TOKEN,
    "${{ secrets.DOCS_GOVERNANCE_READ_TOKEN }}",
  );
  assert.equal(admission.env.DOCS_REGISTRATION_MODE, undefined);
  assert.equal(admission.env.DOCS_ADMISSION_REGISTRATIONS_PATH, undefined);
  assert.equal(admission.env.DOCS_REGISTRATION_CENSUS_PATH, undefined);
  assert.ok(steps.indexOf(observer) < steps.indexOf(registration));
  assert.ok(steps.indexOf(registration) < steps.indexOf(admission));
  assert.equal(
    YAML.parse(workflow).jobs["trusted-admission-evidence"]["continue-on-error"],
    undefined,
  );
  for (const step of [observer, registration, admission]) {
    assert.equal(step["continue-on-error"], undefined);
    assert.doesNotMatch(step.if, /always\(|failure\(|cancelled\(/u);
  }
  assert.deepEqual(observer.env, { GH_TOKEN: "${{ secrets.ORG_INVENTORY_READ_TOKEN }}" });
  assert.equal(observer.if, "steps.materialize.outputs.mode == 'registration-handoff'");
  assert.match(
    observer.run,
    /node scripts\/observe-org-repository-inventory\.mjs >"\$census" 2>"\$diagnostics"/u,
  );
  assert.doesNotMatch(observer.run, /--audit|--observe|set -x|cat /u);
  assert.match(observer.run, /umask 077/u);
  assert.match(observer.run, /exit 1/u);
  assert.equal(cleanup.if, "always() && steps.materialize.outputs.mode == 'registration-handoff'");
  assert.match(cleanup.run, /docs-registration-census\.json/u);
  assert.ok(!steps.some((step) => step.uses?.startsWith("actions/upload-artifact")));
});
test("real materialized execution reaches the closed legacy consumer through the admission projection", async () => {
  const result = await fixture();
  assert.deepEqual(result.failures, []);
  const execution = JSON.parse(result.writes.get(result.outputs.get("execution-path")));
  const repo = execution.controller.repository;
  await verifyAdmissionController(execution, async (endpoint) =>
    endpoint === `repos/${repo}`
      ? result.controller
      : endpoint === `repos/${repo}/pulls/${execution.pull_number}`
        ? result.live
        : { commit: { sha: execution.base } },
  );
  const legacy = legacyRecoveryExecution(execution);
  let authorityReads = 0;
  assert.equal(
    await prepareAdmissionRecovery({
      execution: legacy,
      readBaseFile: async (filePath, revision) => {
        assert.equal(filePath, RECOVERY_AUTHORITY_PATH);
        assert.equal(revision, execution.base);
        authorityReads++;
        return null;
      },
    }),
    null,
  );
  assert.equal(authorityReads, 1);
  assert.deepEqual(
    Object.keys(legacy).toSorted(),
    "controller pull_number base head execution_base changed_files".split(" ").toSorted(),
  );
});
for (const runAttempt of ["", "0", "1.5", "1e0", " 1", "NaN", "9007199254740992"]) {
  test(`materializer rejects invalid GITHUB_RUN_ATTEMPT ${JSON.stringify(runAttempt)}`, async () => {
    const result = await fixture((state) => {
      state.runAttempt = runAttempt;
    });
    assert.match(result.failures.join("\n"), /Invalid trusted GITHUB_RUN_ATTEMPT/u);
    assert.equal(result.writes.size, 0);
  });
}

for (const mutation of [
  (s) => {
    s.files[0] = { filename: RECOVERY_AUTHORITY_PATH, status: "added" };
  },
  (s) => {
    s.files[0] = { filename: RECOVERY_AUTHORITY_PATH, status: "modified" };
  },
  (s) => {
    s.files[0] = {
      filename: "README.md",
      previous_filename: RECOVERY_AUTHORITY_PATH,
      status: "renamed",
    };
  },
  (s) => {
    s.files[0] = { filename: PLATFORM_RECOVERY_AUTHORITY_PATH, status: "added" };
  },
  (s) => {
    s.files[0] = { filename: PLATFORM_RECOVERY_AUTHORITY_PATH, status: "modified" };
  },
  (s) => {
    s.files[0] = { filename: PLATFORM_RECOVERY_AUTHORITY_PATH, status: "removed" };
  },
  (s) => {
    s.files[0] = {
      filename: "README.md",
      previous_filename: PLATFORM_RECOVERY_AUTHORITY_PATH,
      status: "renamed",
    };
  },
  (s) => {
    s.files[0] = {
      filename: "governance/evidence/docs-admission-recovery/incident.json",
      status: "added",
    };
  },
]) {
  test("operative incident authority/proof changes never take the code-only no-op route", async () => {
    const result = await fixture(mutation);
    assert.match(result.failures.join("\n"), /separately trusted exact staging/u);
    assert.equal(result.outputs.has("mode"), false);
    assert.equal(result.contentCalls, 0);
  });
}

const mutations = {
  "head without live-base ancestry": (s) => {
    s.comparisonStatus = "diverged";
  },
  "truncated recursive tree": (s) => {
    s.mutateTree = (tree) => {
      tree.truncated = true;
    };
  },
  "omitted recursive tree entry": (s) => {
    s.mutateTree = (tree) => {
      tree.tree.pop();
    };
  },
  "symlink policy": (s) => {
    s.mutateTree = (tree) => {
      tree.tree.find((e) => e.path === POLICY_PATH).mode = "120000";
    };
  },
  "mode-changed data": (s) => {
    s.mutateTree = (tree) => {
      tree.tree.find((e) => e.path === POLICY_PATH).mode = "100755";
    };
  },
  "extra change hidden from file pages": (s) => {
    s.headFiles["README.md"] = "unreported";
  },
  "extra new file hidden from file pages": (s) => {
    s.headFiles["unrelated/new.txt"] = "unreported";
  },
  "file page lying about blob": (s) => {
    s.files[0].sha = "c".repeat(40);
  },

  "mixed executable authority": (s) => {
    s.files.push({ filename: "scripts/docs-legacy-admission-recovery.mjs", status: "modified" });
    s.context.payload.pull_request.changed_files++;
  },
  "mixed B304 executable authority": (s) => {
    s.files.push({ filename: "scripts/docs-b304-registry-incident.ts", status: "modified" });
    s.context.payload.pull_request.changed_files++;
  },
  "B304 executable-only source change before noop": (s) => {
    s.files = [{ filename: "scripts/docs-b304-recovery-staging.ts", status: "modified" }];
  },
  "B304 executable rename away before noop": (s) => {
    s.files = [
      {
        filename: "scripts/other.ts",
        previous_filename: "scripts/docs-b304-registry-incident.ts",
        status: "renamed",
      },
    ];
  },
  "B304 authority addition without admission data": (s) => {
    s.files = [{ filename: "governance/docs-b304-registry-recovery.json", status: "added" }];
  },
  "B304 proof page without the immutable addition": (s) => {
    s.files = [
      {
        filename: "governance/evidence/docs-b304-registry-recovery/runtime-20261126.json",
        status: "added",
      },
    ];
  },
  "B304 authority rename away without admission data": (s) => {
    s.files = [
      {
        filename: "docs/inert.json",
        previous_filename: "governance/docs-b304-registry-recovery.json",
        status: "renamed",
      },
    ];
  },
  "ORCH finite proof modification": (s) => {
    s.files = [
      { filename: "governance/evidence/docs-b304-policy-transition/orch.json", status: "modified" },
    ];
  },
  "ORCH finite proof rename": (s) => {
    s.files = [
      {
        filename: "governance/evidence/docs-b304-policy-transition/orch.json",
        previous_filename: "docs/old-proof.json",
        status: "renamed",
      },
    ];
  },
  "unrecognized ORCH finite proof path": (s) => {
    s.files = [
      {
        filename: "governance/evidence/docs-b304-policy-transition/orchestrator.json",
        status: "added",
      },
    ];
  },
  "ORCH finite proof mixed with policy selection": (s) => {
    s.files.push({
      filename: "governance/evidence/docs-b304-policy-transition/orch.json",
      status: "added",
    });
    s.context.payload.pull_request.changed_files++;
  },
  "Platform finite proof modification": (s) => {
    s.files = [
      {
        filename: "governance/evidence/docs-b304-policy-transition/platform.json",
        status: "modified",
      },
    ];
  },
  "Platform finite proof rename": (s) => {
    s.files = [
      {
        filename: "governance/evidence/docs-b304-policy-transition/platform.json",
        previous_filename: "docs/old-proof.json",
        status: "renamed",
      },
    ];
  },
  "unrecognized Platform finite proof path": (s) => {
    s.files = [
      {
        filename: "governance/evidence/docs-b304-policy-transition/platform-other.json",
        status: "added",
      },
    ];
  },
  "Platform finite proof mixed with policy selection": (s) => {
    s.files.push({
      filename: "governance/evidence/docs-b304-policy-transition/platform.json",
      status: "added",
    });
    s.context.payload.pull_request.changed_files++;
  },
  "EF finite proof modification": (s) => {
    s.files = [
      { filename: "governance/evidence/docs-b304-policy-transition/ef.json", status: "modified" },
    ];
  },
  "EF finite proof rename": (s) => {
    s.files = [
      {
        filename: "governance/evidence/docs-b304-policy-transition/ef.json",
        previous_filename: "docs/old-proof.json",
        status: "renamed",
      },
    ];
  },
  "unrecognized EF finite proof path": (s) => {
    s.files = [
      {
        filename: "governance/evidence/docs-b304-policy-transition/extension-foundation.json",
        status: "added",
      },
    ];
  },
  "EF finite proof mixed with policy selection": (s) => {
    s.files.push({
      filename: "governance/evidence/docs-b304-policy-transition/ef.json",
      status: "added",
    });
    s.context.payload.pull_request.changed_files++;
  },
  fork: (s) => {
    s.context.payload.pull_request.head.repo = { id: 99, full_name: "fork/central" };
  },
  "stale event head": (s) => {
    s.live.head.sha = "c".repeat(40);
  },
  "wrong central identity": (s) => {
    s.controller.id = 99;
  },
  "wrong execution base": (s) => {
    s.context.sha = s.context.payload.pull_request.head.sha;
  },
  "wrong event": (s) => {
    s.context.eventName = "pull_request";
  },
  "moving default branch": (s) => {
    s.afterMaterialize = () => {
      s.branch = "c".repeat(40);
    };
  },
  "moving PR head": (s) => {
    s.afterMaterialize = () => {
      s.live.head.sha = "c".repeat(40);
    };
  },
  "wrong materialized blob": (s) => {
    s.contentShaWrong = true;
  },
  "incomplete file page": (s) => {
    s.context.payload.pull_request.changed_files = 2;
  },
  "duplicate filenames": (s) => {
    s.files.push(s.files[0]);
    s.context.payload.pull_request.changed_files = 2;
  },
  "renamed policy": (s) => {
    s.files[0].previous_filename = "README.md";
  },
  "deleted policy": (s) => {
    s.files[0].status = "removed";
  },
  "unrelated collateral file": (s) => {
    s.files.push({ filename: "README.md", status: "modified" });
    s.context.payload.pull_request.changed_files = 2;
  },
};
for (const [label, mutate] of Object.entries(mutations)) {
  test(`materializer rejects ${label}`, async () => {
    const result = await fixture(mutate);
    assert.ok(result.failures.length, label);
    assert.equal(result.outputs.has("mode"), false);
    assert.equal(result.writes.size, 0);
  });
}

for (const [label, files] of [
  ["finite policy owner", [{ filename: B304_POLICY_OWNER_PATH, status: "modified" }]],
  ["finite policy types", [{ filename: B304_POLICY_TYPES_PATH, status: "modified" }]],
  [
    "finite policy rename away",
    [
      {
        filename: "scripts/other.ts",
        previous_filename: B304_POLICY_OWNER_PATH,
        status: "renamed",
      },
    ],
  ],
  [
    "finite policy rename into",
    [
      {
        filename: B304_POLICY_TYPES_PATH,
        previous_filename: "scripts/other.ts",
        status: "renamed",
      },
    ],
  ],
  ["modification", [{ filename: MANAGED_RUNTIME_PATH, status: "modified" }]],
  ["addition", [{ filename: MANAGED_RUNTIME_PATH, status: "added" }]],
  ["deletion", [{ filename: MANAGED_RUNTIME_PATH, status: "removed" }]],
  [
    "rename away",
    [{ filename: "scripts/other.ts", previous_filename: MANAGED_RUNTIME_PATH, status: "renamed" }],
  ],
  [
    "rename into",
    [{ filename: MANAGED_RUNTIME_PATH, previous_filename: "scripts/other.ts", status: "renamed" }],
  ],
  [
    "mixed admission data",
    [
      { filename: POLICY_PATH, status: "modified" },
      { filename: MANAGED_RUNTIME_PATH, status: "modified" },
    ],
  ],
]) {
  test(`materializer rejects managed runtime ${label} before no-op or data modes`, async () => {
    const result = await fixture((state) => {
      state.files = files;
      state.context.payload.pull_request.changed_files = files.length;
    });
    assert.deepEqual(result.failures, [
      "Protected Docs executable source changes require a separately qualified source transition before any no-op or data mode.",
    ]);
    assert.equal(result.outputs.has("mode"), false);
    assert.equal(result.writes.size, 0);
    assert.equal(result.contentCalls, 0);
  });
}

test("ordinary code-only no-op is not reported as trusted recovery", async () => {
  const result = await fixture((s) => {
    s.files = [{ filename: "scripts/docs-legacy-admission-recovery.mjs", status: "added" }];
  });
  assert.deepEqual(result.failures, []);
  assert.equal(result.outputs.get("mode"), "noop");
  assert.equal(result.writes.size, 0);
  assert.equal(result.contentCalls, 0);
  assert.match(workflow, /ref: \$\{\{ github.event.pull_request.base.sha \}\}/u);
  assert.match(
    workflow,
    /ref: \$\{\{ github.event.pull_request.base.sha \}\}\n\s+fetch-depth: 0\n\s+persist-credentials: false/u,
  );
  assert.match(workflow, /DOCS_ADMISSION_EXECUTION_PATH:/u);
  assert.match(workflow, /DOCS_ADMISSION_INVENTORY_PATH:/u);
  assert.match(
    workflow,
    /const inventoryPath = "governance\/organization-repository-inventory\.json"/u,
  );
  assert.match(workflow, /allowedData = new Set\(\[policyPath, exceptionsPath, inventoryPath\]\)/u);
});

test("pending source evidence in a policy PR cannot become head-owned authority", async () => {
  const receiptPath = "governance/evidence/docs-admission/platform-stable31-pending-source.json";
  for (const path of [
    receiptPath,
    "scripts/fixtures/platform-stable31-pending-source/packet.json",
  ]) {
    const result = await fixture((state) => {
      state.headFiles[path] = '{"platformPendingSelection":"head callback"}\n';
      state.files.push({
        filename: path,
        status: "added",
        sha: recoveryBlob(Buffer.from(state.headFiles[path])),
      });
      state.context.payload.pull_request.changed_files++;
    });
    assert.ok(result.failures.length);
    assert.equal(result.writes.size, 0);
    assert.equal(result.contentCalls, 0);
  }
});
test("inert pending receipt by itself supplies neither an admission tuple nor executable callback", async () => {
  const result = await fixture((state) => {
    state.files = [
      {
        filename: "governance/evidence/docs-admission/platform-stable31-pending-source.json",
        status: "added",
      },
    ];
  });
  assert.deepEqual(result.failures, []);
  assert.equal(result.outputs.get("mode"), "noop");
  assert.equal(result.writes.size, 0);
  assert.equal(result.contentCalls, 0);
});

for (const [mode, filePath, status, content, verifier] of [
  ["archive", B304_PROOF_PATH, "added", '{"inert":"unverified"}', "docs-b304-recovery-staging.ts"],
  [
    "stage",
    B304_AUTHORITY_PATH,
    "modified",
    '{"schema_version":1,"authorization":{"state":"active"}}',
    "docs-b304-recovery-staging.ts",
  ],
  [
    "b304-policy-archive",
    "governance/evidence/docs-b304-policy-transition/runtime.json",
    "added",
    '{"inert":"runtime-unverified"}',
    "docs-b304-policy-transition.ts",
  ],
  [
    "b304-policy-archive",
    "governance/evidence/docs-b304-policy-transition/token.json",
    "added",
    '{"inert":"token-unverified"}',
    "docs-b304-policy-transition.ts",
  ],
  [
    "b304-policy-archive",
    "governance/evidence/docs-b304-policy-transition/ef.json",
    "added",
    '{"inert":"ef-unverified"}',
    "docs-b304-policy-transition.ts",
  ],
  [
    "b304-policy-archive",
    "governance/evidence/docs-b304-policy-transition/orch.json",
    "added",
    '{"inert":"orch-unverified"}',
    "docs-b304-policy-transition.ts",
  ],
  [
    "b304-policy-archive",
    "governance/evidence/docs-b304-policy-transition/platform.json",
    "added",
    '{"inert":"platform-unverified"}',
    "docs-b304-policy-transition.ts",
  ],
  [
    "b304-policy-stage",
    B304_POLICY_AUTHORITY_PATH,
    "modified",
    '{"schema_version":1,"runtime":{"state":"active"},"token":null,"ef":null,"orch":null,"platform":null}',
    "docs-b304-policy-transition.ts",
  ],
]) {
  test(`materializer routes only the exact B304 ${mode} ${filePath} bytes to base-owned typed verification`, async () => {
    const result = await fixture((state) => {
      state.headFiles[POLICY_PATH] = "prior-policy";
      state.headFiles[filePath] = content;
      state.files = [{ filename: filePath, status, sha: recoveryBlob(Buffer.from(content)) }];
    });
    assert.deepEqual(result.failures, []);
    assert.equal(result.outputs.get("mode"), mode);
    assert.equal(result.writes.size, 2);
    assert.equal(result.outputs.has("policy-path"), false);
    assert.equal(result.writes.get(result.outputs.get("candidate-path")).toString(), content);
    const execution = JSON.parse(result.writes.get(result.outputs.get("execution-path")));
    assert.deepEqual(execution.changed_files, [filePath]);
    assert.equal(execution.base, result.context.payload.pull_request.base.sha);
    assert.ok(workflow.includes("run: node scripts/" + verifier));
    assert.match(workflow, /fetch-depth: 0/u);
  });
}

test("full retained ORCH proof over one MiB materializes from its authenticated Git blob", async () => {
  const { gunzipSync } = await import("node:zlib");
  const capture = JSON.parse(
    gunzipSync(
      await readFile(
        new URL(
          "./fixtures/docs-b304-policy-transition/orch-skipped-provider-20261201.json.gz",
          import.meta.url,
        ),
      ),
    ).toString("utf8"),
  );
  const bytes = Buffer.from(JSON.stringify(capture.proof, null, 2) + "\n");
  assert.equal(bytes.length, 1822825);
  const filePath = "governance/evidence/docs-b304-policy-transition/orch.json";
  const result = await fixture((state) => {
    state.headFiles[POLICY_PATH] = "prior-policy";
    state.headFiles[filePath] = bytes;
    state.files = [{ filename: filePath, status: "added", sha: recoveryBlob(bytes) }];
  });
  assert.deepEqual(result.failures, []);
  assert.equal(result.outputs.get("mode"), "b304-policy-archive");
  assert.deepEqual(result.writes.get(result.outputs.get("candidate-path")), bytes);
});
for (const [label, change] of [
  [
    "wrong blob encoding",
    (state) => {
      state.blobEncoding = "none";
    },
  ],
  [
    "wrong provider blob size",
    (state) => {
      state.blobSizeWrong = true;
    },
  ],
  [
    "wrong tree blob size",
    (state) => {
      state.mutateTree = (tree) => {
        tree.tree.find((entry) => entry.path === POLICY_PATH).size += 1;
      };
    },
  ],
]) {
  test("materializer rejects " + label, async () => {
    const result = await fixture(change);
    assert.ok(result.failures.length > 0);
    assert.equal(result.writes.size, 0);
  });
}

for (const when of ["before", "during"]) {
  test(
    "metadata-only " + when + " materialization preserves exact admission authority",
    async () => {
      const result = await fixture((state) => {
        const edit = () => {
          state.live.updated_at = "2026-09-08T12:01:00Z";
          state.live.title = "Updated review title";
          state.live.body = "Updated review description";
        };
        if (when === "before") edit();
        else state.afterMaterialize = edit;
      });
      assert.deepEqual(result.failures, []);
      assert.equal(result.outputs.get("mode"), "admission");
      assert.equal(result.writes.size, 4);
      assert.equal(result.live.updated_at, "2026-09-08T12:01:00Z");
    },
  );
}
const metadataAuthorityChanges = {
  id: (pull) => {
    pull.id++;
  },
  number: (pull) => {
    pull.number++;
  },
  state: (pull) => {
    pull.state = "closed";
  },
  merged: (pull) => {
    pull.merged = true;
  },
  commits: (pull) => {
    pull.commits++;
  },
  changed_files: (pull) => {
    pull.changed_files++;
  },
  base_sha: (pull) => {
    pull.base.sha = "c".repeat(40);
  },
  head_sha: (pull) => {
    pull.head.sha = "c".repeat(40);
  },
  base_ref: (pull) => {
    pull.base.ref = "other";
  },
  head_ref: (pull) => {
    pull.head.ref = "other";
  },
  base_repository_id: (pull) => {
    pull.base.repo.id++;
  },
  head_repository_id: (pull) => {
    pull.head.repo.id++;
  },
  base_repository_name: (pull) => {
    pull.base.repo.full_name = "foreign/central";
  },
  head_repository_name: (pull) => {
    pull.head.repo.full_name = "foreign/central";
  },
};
for (const [field, change] of Object.entries(metadataAuthorityChanges)) {
  for (const when of ["before", "during"]) {
    test(
      "metadata-only allowance still rejects " + field + " drift " + when + " materialization",
      async () => {
        const result = await fixture((state) => {
          const edit = () => {
            state.live.updated_at = "2026-09-08T12:01:00Z";
            change(state.live);
          };
          if (when === "before") edit();
          else state.afterMaterialize = edit;
        });
        assert.match(result.failures.join("\n"), /Stale admission event\/live PR tuple/u);
        assert.equal(result.outputs.has("execution-path"), false);
        assert.equal(result.writes.size, 0);
      },
    );
  }
}
