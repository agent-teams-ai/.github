import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import test from "node:test";
import { isDeepStrictEqual } from "node:util";
import {
  B304_POLICY_AUTHORITY_PATH as AUTHORITY,
  B304_POLICY_BOUND_TARGET,
  B304_POLICY_PROOF_PATHS,
  createB304PolicyTransitionOwner,
  isB304PolicyTransitionSource,
  prepareB304PolicyTransition,
  readB304SourceCommit,
  readB304SourceFile,
  readCompleteB304CheckRuns,
} from "./docs-b304-policy-transition.ts";
import type { PolicyMapping, PolicyPrepareInput } from "./docs-b304-policy-types.ts";
import {
  BASE,
  HEAD,
  POLICY,
  REGISTRY,
  EXCEPTIONS,
  LEGACY,
  RUNNER,
  COMMON_REGISTRY_SOURCE,
  blob,
  digest,
  encode,
  fixture,
  git,
  invoke,
  object,
  parse,
  rows,
  rowFor,
  string,
  verified,
  executionProof,
  replaceBefore,
  completeRow,
  completeOrchestrator,
  staging,
} from "./docs-b304-policy-fixtures.ts";
import type { Fixture } from "./docs-b304-policy-fixtures.ts";

const admissionEvidence = object(
  await import(new URL("./verify-docs-cohort-evidence.mjs", import.meta.url).href),
);

function editAuthority(f: Fixture, change: (document: PolicyMapping) => void): void {
  const bytes = f.base.get(AUTHORITY);
  assert.ok(bytes);
  const document = parse(bytes);
  change(document);
  f.base.set(AUTHORITY, encode(document));
}
function changedAfter(f: Fixture, change: (document: PolicyMapping) => void): PolicyPrepareInput {
  const document = parse(f.input.proposedPolicyBytes);
  change(document);
  const after = encode(document);
  object(f.record["operation"])["after_policy_blob"] = blob(after);
  f.sync();
  return { ...f.input, proposedPolicyBytes: after };
}
async function rejectAuthority(
  change: (document: PolicyMapping) => void,
  pattern: RegExp,
): Promise<void> {
  const f = fixture();
  editAuthority(f, change);
  await assert.rejects(f.owner.prepare(f.input), pattern);
}

void test("production binding matches the qualified source and refuses supplied targets", async () => {
  const binding = B304_POLICY_BOUND_TARGET;
  assert.ok(binding);
  const registry = parse(git(REGISTRY, COMMON_REGISTRY_SOURCE));
  const cohort = rows(registry["cohorts"])
    .map(object)
    .filter((row) => row["cohort_id"] === "docs-2026-12-03-managed-recovery-v3");
  const qualification = rows(registry["events"])
    .map(object)
    .filter(
      (row) =>
        row["cohort_id"] === "docs-2026-12-03-managed-recovery-v3" && row["state"] === "QUALIFIED",
    );
  assert.deepEqual(cohort, [binding.cohort]);
  assert.deepEqual(qualification, [binding.qualified_event]);
  for (const slot of ["runtime", "token", "ef", "orch", "platform"] as const) {
    const f = fixture(slot);
    await assert.rejects(prepareB304PolicyTransition(f.input), /exact source-defined target/u);
    await assert.rejects(createB304PolicyTransitionOwner(null).prepare(f.input), /UNBOUND/u);
    const archive = staging(f, "archive");
    await assert.rejects(
      createB304PolicyTransitionOwner(null).stage(
        "archive",
        archive.execution,
        archive.state.candidate,
        archive.ports,
      ),
      /UNBOUND/u,
    );
  }
});

void test("absent and exactly inert installed authority mint no recovery closure", async () => {
  const f = fixture();
  f.overrides.set(BASE + ":" + AUTHORITY, null);
  assert.equal(await f.owner.prepare(f.input), undefined);
  f.overrides.delete(BASE + ":" + AUTHORITY);
  f.setAuthority({
    schema_version: 1,
    runtime: null,
    token: null,
    ef: null,
    orch: null,
    platform: null,
  });
  assert.equal(await f.owner.prepare(f.input), undefined);
  assert.equal(await prepareB304PolicyTransition(f.input), undefined);
  assert.equal(
    f.state.calls.some((name) => name === "checks" || name === "decision"),
    false,
  );
});

void test("closed authority rejects unknown fields, slots, schemas, states and duplicate JSON keys", async () => {
  for (const change of [
    (value: PolicyMapping) => {
      value["schema_version"] = 2;
    },
    (value: PolicyMapping) => {
      value["orchestrator"] = null;
    },
    (value: PolicyMapping) => {
      delete value["token"];
    },
    (value: PolicyMapping) => {
      object(value["runtime"])["state"] = "approved";
    },
    (value: PolicyMapping) => {
      object(value["runtime"])["unlimited"] = true;
    },
  ]) {
    await rejectAuthority(change, /closed|schema|state/u);
  }
  const f = fixture();
  f.base.set(
    AUTHORITY,
    Buffer.from('{"schema_version":1,"runtime":null,"runtime":null,"token":null,"ef":null}'),
  );
  await assert.rejects(f.owner.prepare(f.input), /duplicate/u);
  f.base.set(AUTHORITY, Buffer.from([0xff, 0xfe]));
  await assert.rejects(f.owner.prepare(f.input));
  f.base.set(AUTHORITY, Buffer.alloc(1024 * 1024 + 1, 32));
  await assert.rejects(f.owner.prepare(f.input), /bounded JSON/u);
});

void test("authorization time is lower-inclusive, upper-exclusive and bounded to seven days", async () => {
  const f = fixture();
  assert.ok(await f.owner.prepare({ ...f.input, asOf: string(f.record["valid_from"]) }));
  await assert.rejects(
    f.owner.prepare({ ...f.input, asOf: "2026-11-28T20:59:59Z" }),
    /inactive|expired/u,
  );
  await assert.rejects(
    f.owner.prepare({ ...f.input, asOf: string(f.record["expires_at"]) }),
    /inactive|expired/u,
  );
  await rejectAuthority((value) => {
    object(value["runtime"])["expires_at"] = "2026-12-06T21:00:00Z";
  }, /seven-day/u);
  await rejectAuthority((value) => {
    object(value["runtime"])["valid_from"] = "2026-11-28T21:00:00.000Z";
  }, /UTC/u);
});

void test("selection is bound to its exact Central repository, operation PR and one-file execution", async () => {
  const f = fixture();
  for (const execution of [
    { ...f.execution, changed_files: [POLICY, REGISTRY] },
    { ...f.execution, changed_files: [AUTHORITY] },
    { ...f.execution, pull_number: f.execution.pull_number + 1 },
    { ...f.execution, pull_id: f.execution.pull_id + 1 },
    { ...f.execution, head_ref: "another-operation" },
    { ...f.execution, controller: { ...f.execution.controller, repository_id: 1 } },
    { ...f.execution, execution_base: HEAD },
    { ...f.execution, base: HEAD },
  ]) {
    await assert.rejects(
      f.owner.prepare({ ...f.input, execution }),
      /execution|identity|base|controller|Central/u,
    );
  }
});

void test("all before-input bytes and the unchanged legacy owner are independently bound", async () => {
  for (const path of [POLICY, REGISTRY, EXCEPTIONS, LEGACY]) {
    const f = fixture();
    const before = f.base.get(path);
    assert.ok(before);
    f.base.set(path, Buffer.concat([before, Buffer.from(" ")]));
    await assert.rejects(f.owner.prepare(f.input), /base|blob|owner/u);
  }
  const f = fixture();
  await assert.rejects(
    f.owner.prepare({
      ...f.input,
      proposedPolicyBytes: Buffer.concat([f.input.proposedPolicyBytes, Buffer.from(" ")]),
    }),
    /proposed policy blob/u,
  );
});

void test("the closed operation changes only desired selection and leaves observed evidence untouched", async () => {
  const f = fixture();
  assert.ok(await f.owner.prepare(f.input));
  const before = rowFor(parse(f.input.basePolicyBytes), f.id);
  const after = rowFor(parse(f.input.proposedPolicyBytes), f.id);
  assert.deepEqual(
    Object.keys(after)
      .filter((key) => JSON.stringify(after[key]) !== JSON.stringify(before[key]))
      .toSorted(),
    [
      "cohort_binding_status",
      "desired_cohort_generation",
      "desired_cohort_id",
      "v3_qualification_coordinates",
    ],
  );
  for (const field of [
    "observed_cohort_id",
    "observed_cohort_generation",
    "observed_cohort_record_digest",
    "observed_cohort_event_digest",
    "observed_default_branch_evidence",
  ]) {
    assert.deepEqual(after[field], before[field]);
  }
});

for (const field of [
  "observed_cohort_generation",
  "observed_cohort_id",
  "qualification",
] as const) {
  void test("selection refuses collateral observed/qualification mutation: " + field, async () => {
    const f = fixture();
    const input = changedAfter(f, (document) => {
      rowFor(document, f.id)[field] = field === "observed_cohort_generation" ? 3 : "forged";
    });
    await assert.rejects(f.owner.prepare(input), /four-field|unchanged/u);
  });
}

void test("selection refuses another row, policy header or repository inventory change", async () => {
  for (const change of [
    (document: PolicyMapping) => {
      rowFor(document, 1348461381)["protocol_required"] = false;
    },
    (document: PolicyMapping) => {
      document["schema_version"] = 999;
    },
    (document: PolicyMapping) => {
      rows(document["repositories"]).pop();
    },
  ]) {
    const f = fixture();
    await assert.rejects(f.owner.prepare(changedAfter(f, change)), /unchanged/u);
  }
});

void test("closed routing covers only pending generation3 selections from exact Runtime/Token/EF stable31 sources", () => {
  for (const slot of ["runtime", "token", "ef"] as const) {
    const f = fixture(slot);
    assert.equal(isB304PolicyTransitionSource(f.entry, f.head), true);
    assert.equal(
      isB304PolicyTransitionSource(f.entry, HEAD),
      true,
      "routing never hardcodes one historical source head",
    );
    for (const entry of [
      rowFor(parse(f.input.basePolicyBytes), f.id),
      { ...f.entry, desired_cohort_generation: 2 },
      { ...f.entry, cohort_binding_status: "bound" },
      { ...f.entry, repository_id: 1310245598 },
      { ...f.entry, repository: "agent-teams-ai/foreign" },
      { ...f.entry, observed_cohort_generation: 3 },
      { ...f.entry, observed_cohort_id: "another-cohort" },
      { ...f.entry, reusable_workflow_revision: "f".repeat(40) },
    ]) {
      assert.equal(isB304PolicyTransitionSource(entry, f.head), false);
    }
    assert.equal(isB304PolicyTransitionSource(f.entry, "0".repeat(40)), false);
    assert.equal(isB304PolicyTransitionSource(f.entry, RUNNER.slice(1)), false);
  }
});

// These controlled historical adapters isolate the real admission dispatch.
// The one synthetic current failure is not a replacement for the complete
// retained census used by the actual finite owner through f.adapters below.
function admissionRoute(
  f: Fixture,
  entry: PolicyMapping,
  verify: (row: unknown, head: string) => Promise<unknown>,
) {
  const historical = object(entry["observed_default_branch_evidence"]);
  const state = { legacyCalls: 0 };
  const check = {
    id: historical["check_run_id"],
    head_sha: historical["revision"],
    name: historical["required_context"],
    app: { id: historical["integration_id"] },
    status: "completed",
    conclusion: "success",
    html_url: historical["check_run_url"],
  };
  const adapters = {
    asOf: f.state.now,
    getRepository: async (repository: string) => {
      assert.equal(repository, f.repository);
      return { id: f.id, full_name: repository, default_branch: "main" };
    },
    isCommitAncestor: async () => true,
    getDefaultBranchHead: async () => f.head,
    getCheckRuns: async (_repository: string, revision: string) => {
      if (revision === historical["revision"]) {
        return [structuredClone(check)];
      }
      assert.equal(revision, f.head);
      return [
        {
          ...check,
          id: 900090,
          head_sha: f.head,
          conclusion: "failure",
          html_url: "https://github.com/" + f.repository + "/actions/runs/900091/job/900090",
        },
      ];
    },
    getWorkflowRun: async (_repository: string, id: number) => {
      assert.equal(id, historical["workflow_run_id"]);
      return {
        id,
        workflow_id: historical["workflow_id"],
        head_sha: historical["revision"],
        head_branch: "main",
        event: "push",
        conclusion: "success",
        path: historical["caller_workflow_path"],
        repository: { id: f.id, full_name: f.repository },
      };
    },
    readRepositoryFile: async (_repository: string, path: string, revision: string) => {
      assert.equal(revision, historical["revision"]);
      const bytes = f.sourceFiles.get(path);
      assert.ok(bytes);
      return Buffer.from(bytes);
    },
    recovery: {
      execution: { changed_files: [POLICY] },
      getCapability: async () => {
        state.legacyCalls += 1;
        throw new Error("Controlled original legacy authority entry");
      },
    },
    b304PolicyRecovery: { verify },
  };
  return {
    state,
    run: () =>
      invoke(
        admissionEvidence,
        "verifyDocsAdmissionEvidence",
        { repositories: [entry] },
        f.registry,
        parse(git(REGISTRY.replace(".json", ".schema.json"))),
        adapters,
      ),
  };
}

void test("actual admission dispatch preserves the original legacy route for same-generation bound rows", async () => {
  for (const slot of ["runtime", "token", "ef"] as const) {
    const f = fixture(slot);
    const before = rowFor(parse(f.input.basePolicyBytes), f.id);
    assert.equal(before["desired_cohort_generation"], 2);
    assert.equal(before["cohort_binding_status"], "bound");
    let policyCalls = 0;
    const route = admissionRoute(f, before, async () => {
      policyCalls += 1;
      throw new Error("Same-generation row was shadowed by finite transition owner");
    });
    await assert.rejects(route.run(), /Controlled original legacy authority entry/u);
    assert.equal(policyCalls, 0);
    assert.equal(route.state.legacyCalls, 1);
  }
});

for (const phase of ["initial", "final"] as const) {
  void test(
    "actual generation3 admission refusal has no legacy fallback at " + phase + " verification",
    async () => {
      const f = fixture();
      const capability = await f.owner.prepare(f.input);
      assert.ok(capability);
      let policyCalls = 0;
      if (phase === "initial") {
        f.state.permission = "write";
      }
      const route = admissionRoute(f, f.entry, async (entry, head) => {
        policyCalls += 1;
        const pending = await capability.verify(entry, head, f.adapters);
        f.state.permission = "write";
        return pending;
      });
      await assert.rejects(route.run(), /permission|admin/u);
      assert.equal(policyCalls, phase === "initial" ? 1 : 2);
      assert.equal(route.state.legacyCalls, 0);
    },
  );
}

void test("Token cannot proceed merely because Runtime has no active authorization", async () => {
  const f = fixture("token");
  await assert.rejects(f.owner.prepare(f.input), /revoked Runtime/u);
  const runtime = fixture();
  runtime.record["state"] = "revoked";
  f.authority["runtime"] = runtime.record;
  f.sync();
  await assert.rejects(f.owner.prepare(f.input), /completed Runtime|Runtime rollout/u);
});

async function refusal(change: (f: Fixture) => void, pattern?: RegExp): Promise<void> {
  const f = fixture();
  change(f);
  f.sync();
  if (pattern === undefined) {
    await assert.rejects(verified(f));
  } else {
    await assert.rejects(verified(f), pattern);
  }
}
function allProofExecutions(f: Fixture): PolicyMapping[] {
  return Object.values(object(f.proof["executions"]))
    .filter((value) => value !== null)
    .map(object);
}
function syncLogBindings(f: Fixture): void {
  for (const execution of allProofExecutions(f)) {
    for (const log of rows(execution["logs"]).map(object)) {
      const bytes = f.logs.get(Number(log["job_id"]));
      assert.ok(bytes);
      log["bytes"] = bytes.length;
      log["digest"] = digest(bytes);
    }
  }
}
function completedRuntimeForToken(): Fixture {
  const f = fixture("token"),
    runtime = fixture();
  runtime.record["state"] = "revoked";
  f.authority["runtime"] = runtime.record;
  const before = parse(f.input.basePolicyBytes);
  completeRow(rowFor(before, 1314129620), f.binding);
  replaceBefore(f, encode(before));
  return f;
}

void test("retained Runtime proof covers the full58 census and both original push/Nightly attempts", async () => {
  const f = fixture();
  assert.equal(f.native.checks.length, 58);
  assert.equal(f.native.jobs.length, 4);
  assert.equal(f.native.nightly?.jobs.length, 28);
  assert.equal(f.native.run["id"], 46083506664);
  assert.equal(f.native.nightly?.run["id"], 46128053311);
  assert.equal(f.native.nightly?.run["event"], "schedule");
  assert.equal(f.logs.size, 6);
  const { capability, pending } = await verified(f);
  assert.equal(pending.status, "recovery_pending");
  assert.equal(pending.semantics, "unverified");
  assert.equal(pending.qualification, "unverified");
  assert.equal(Object.isFrozen(pending), true);
  assert.equal(await capability.verify(f.entry, f.head, f.adapters), pending);
  assert.equal(
    f.native.nightly?.jobs.filter((row) => string(row["name"]).startsWith("docs-protocol / "))
      .length,
    4,
  );
  assert.equal(f.native.nightly?.jobs.filter((row) => row["conclusion"] === "skipped").length, 2);
});

void test("a missing Nightly proof cannot authorize the unchanged actual Runtime census", async () => {
  await refusal((f) => {
    object(f.proof["executions"])["runtime_nightly"] = null;
  }, /coverage|covered|execution|Nightly|nightly/u);
});

void test("unknown execution slots and a Token Nightly grant are refused", async () => {
  await refusal((f) => {
    object(f.proof["executions"])["another_run"] = executionProof(f);
  }, /closed/u);
  const token = fixture("token"),
    runtime = fixture();
  object(token.proof["executions"])["runtime_nightly"] = executionProof(runtime, "runtime_nightly");
  token.sync();
  const value = staging(token, "archive");
  await assert.rejects(value.run(), /Nightly proof belongs only to Runtime/u);
});

void test("a third failed authorize cannot hide behind a missing aggregate check", async () => {
  await refusal((f) => {
    const original = f.native.checks.find((row) => row["id"] === 140787676980);
    assert.ok(original);
    const extra = {
      ...structuredClone(original),
      id: 900000000001,
      html_url:
        "https://github.com/agent-teams-ai/agent-runtime/actions/runs/900000001/job/900000000001",
    };
    f.native.checks.push(extra);
    f.proof["checks"] = structuredClone(f.native.checks);
  }, /coverage|covered|execution|Docs/u);
});

void test("a compact four-job substitute is not a complete original Nightly attempt", async () => {
  await refusal((f) => {
    const execution = executionProof(f, "runtime_nightly");
    execution["jobs"] = rows(execution["jobs"]).filter((row) =>
      string(object(row)["name"]).startsWith("docs-protocol / "),
    );
  }, /complete|jobs/u);
});

void test("unchanged failure helper rejects extra Docs roles and independent setup failures", async () => {
  await refusal((f) => {
    assert.ok(f.native.nightly);
    const extra = {
      ...structuredClone(f.native.nightly.jobs[0]),
      id: 900000000002,
      name: "docs-protocol / unproved-role",
    };
    f.native.nightly.jobs.push(extra);
    executionProof(f, "runtime_nightly")["jobs"] = structuredClone(f.native.nightly.jobs);
  }, /role|job|Docs/u);
  await refusal((f) => {
    const authorize = f.native.jobs.find((row) => row["id"] === 140787676980);
    assert.ok(authorize);
    object(rows(authorize["steps"])[0])["conclusion"] = "failure";
    executionProof(f)["jobs"] = structuredClone(f.native.jobs);
  }, /failing|failure|setup/u);
});

void test("retained Token native failure remains failed in the synthetic serial-completion unit fixture", async () => {
  const f = completedRuntimeForToken();
  const nativeCheck = f.native.checks.find((row) => row["id"] === 140787697242);
  assert.ok(nativeCheck);
  assert.equal(nativeCheck["name"], "foundation-and-typescript");
  assert.equal(nativeCheck["conclusion"], "failure");
  const { pending } = await verified(f);
  assert.equal(nativeCheck["conclusion"], "failure");
  assert.equal(pending.qualification, "unverified");
  assert.equal(Reflect.has(pending, "native_qualified"), false);
});

for (const field of ["head_sha", "head_branch", "event", "path", "run_attempt"] as const) {
  void test("actual normal-run identity cannot drift: " + field, async () => {
    await refusal((f) => {
      f.native.run[field] = field === "run_attempt" ? 2 : "forged";
    }, /source|run|projection|attempt/u);
  });
}

void test("proof head, tree, managed preimages and caller identity are exact", async () => {
  await refusal((f) => {
    object(f.proof["source"])["source_head"] = HEAD;
  }, /proof|source/u);
  await refusal((f) => {
    object(f.record["incident"])["source_tree"] = HEAD;
  }, /proof|tree|source/u);
  await refusal((f) => {
    object(rows(f.proof["source_files"])[0])["blob"] = HEAD;
  }, /blob|caller/u);
  await refusal((f) => {
    object(executionProof(f, "runtime_nightly")["caller"])["blob"] = HEAD;
  }, /fixed supported Nightly wrapper/u);
  await refusal((f) => {
    f.state.ancestor = false;
  }, /ancestor/u);
  await refusal((f) => {
    f.state.sourceHead = HEAD;
  }, /source head/u);
});

void test("proof cannot remove a census entry or replace the trusted App identity", async () => {
  await refusal((f) => {
    rows(f.proof["checks"]).pop();
  }, /census/u);
  await refusal((f) => {
    const aggregate = f.native.checks.find((row) => row["id"] === 140789161737);
    assert.ok(aggregate);
    object(aggregate["app"])["id"] = 1;
    f.proof["checks"] = structuredClone(f.native.checks);
  }, /App|app|coverage|covered|check|Docs/u);
});

void test("a Bot comment or revoked admin permission cannot act as the semantic owner decision", async () => {
  await refusal((f) => {
    f.adapters.getDecisionComment = async () => ({
      ...f.comment,
      user: { ...object(f.comment["user"]), type: "Bot" },
    });
  }, /owner decision identity/u);
  await refusal((f) => {
    f.state.permission = "write";
  }, /admin permission/u);
});

void test("complete Ajv arrays reject extra, missing or forged errors", async () => {
  for (const change of [
    (errors: unknown[]) => {
      errors.pop();
    },
    (errors: unknown[]) => {
      errors.push(structuredClone(errors[0]));
    },
    (errors: unknown[]) => {
      object(errors[0])["message"] = "approved";
    },
  ]) {
    await refusal((f) => {
      change(rows(object(executionProof(f)["parser_errors"])["policy"]));
    }, /replay|errors/u);
  }
});

void test("source policy replay is tied to the complete operation before-policy", async () => {
  await refusal((f) => {
    const inputs = object(executionProof(f)["central_inputs"]);
    object(inputs["policy"])["blob"] = HEAD;
  }, /coordinate|bytes/u);
  await refusal((f) => {
    const inputs = object(executionProof(f)["central_inputs"]);
    object(inputs["policy_schema"])["revision"] = HEAD;
  }, /immutable|parser/u);
});

void test("original full logs reject truncation, duplicate markers and other primitive errors", async () => {
  await refusal((f) => {
    const log = rows(executionProof(f)["logs"])
      .map(object)
      .find((row) => row["role"] === "trusted-authorize");
    assert.ok(log);
    log["bytes"] = Number(log["bytes"]) - 1;
  }, /original.*log|complete.*log/u);
  for (const suffix of [
    "\nCONTROLLER_SNAPSHOT_SHA: a9d0b5edc5a98337276a1f213dc8663fdb295beb\n",
    "\nDOCS_GATE_OTHER_REJECTED: synthetic unrelated failure\n",
  ]) {
    await refusal((f) => {
      const bytes = f.logs.get(140787676980);
      assert.ok(bytes);
      f.logs.set(140787676980, Buffer.concat([bytes, Buffer.from(suffix)]));
      syncLogBindings(f);
    }, /unique log|unrelated primitive/u);
  }
});

void test("the canonical first policy rejection must occupy the entire original log line", async () => {
  for (const kind of ["suffix", "truncated-message", "wrong-prefix"] as const) {
    await refusal((f) => {
      const bytes = f.logs.get(140787676980);
      assert.ok(bytes);
      const lines = bytes.toString("utf8").split("\n");
      const index = lines.findIndex((line) => line.includes("DOCS_GATE_POLICY_REJECTED:"));
      assert.ok(index >= 0);
      const original = lines[index];
      assert.ok(original);
      if (kind === "suffix") {
        lines[index] = original + " unexpected additional rejection details";
      }
      if (kind === "truncated-message") {
        lines[index] = original.slice(0, -12);
      }
      if (kind === "wrong-prefix") {
        lines[index] = "untrusted-prefix " + original;
      }
      f.logs.set(140787676980, Buffer.from(lines.join("\n")));
      syncLogBindings(f);
    }, /exact.*rejection|rejection.*line|policy rejection/u);
  }
});

void test("actual schema supports a separately labeled synthetic observed3 failure family", async () => {
  const f = fixture();
  completeOrchestrator(f);
  const errors = rows(object(executionProof(f)["parser_errors"])["policy"]);
  assert.equal(errors.length, 9);
  assert.deepEqual(
    errors
      .map(object)
      .filter((row) => string(row["instancePath"]).endsWith("/observed_cohort_generation"))
      .map((row) => string(row["keyword"]))
      .toSorted(),
    ["const", "oneOf", "type"],
  );
  const { pending } = await verified(f);
  assert.equal(pending.qualification, "unverified");
});

void test("Token requires the exact revoked Runtime target and completed observed binding", async () => {
  const f = completedRuntimeForToken();
  const { pending } = await verified(f);
  assert.equal(pending.repository_id, 1348461381);
  assert.equal(f.native.checks.length, 25);
  assert.equal(object(f.proof["executions"])["runtime_nightly"], null);
  for (const field of ["observed_cohort_record_digest", "observed_cohort_event_digest"]) {
    const changed = parse(f.input.basePolicyBytes);
    rowFor(changed, 1314129620)[field] = "sha256:" + "0".repeat(64);
    replaceBefore(f, encode(changed));
    await assert.rejects(f.owner.prepare(f.input), /Runtime observed/u);
  }
});

void test("finalization consumes a private pending identity and preserves every unrelated report row", async () => {
  const f = fixture(),
    { capability, pending } = await verified(f);
  assert.equal(await capability.verify(f.entry, f.head, f.adapters), pending);
  const unrelated = {
    repository_id: 1316243988,
    recovery_family: "legacy",
    semantics: "unverified",
  };
  const failure = { repository_id: 7, reason: "unrelated failure" };
  const report = {
    recovery_pending: [pending, unrelated],
    failures: [failure],
    historical_verified: [{ repository_id: 8 }],
  };
  const before = structuredClone(report);
  const result = await capability.finalize(report, f.execution);
  assert.deepEqual(report, before);
  assert.deepEqual(result.legacyView["recovery_pending"], [unrelated]);
  assert.equal(rows(result.legacyView["failures"])[0], failure);
  assert.equal(rows(result.evidence["recovery_pending"])[0], pending);
  await assert.rejects(capability.finalize(report, f.execution), /consumed/u);
  await assert.rejects(capability.verify(f.entry, f.head, f.adapters), /finalizing/u);
});

void test("too few passes and copied pending objects reject and consume finalization", async () => {
  const f = fixture(),
    first = await verified(f);
  await assert.rejects(
    first.capability.finalize({ recovery_pending: [first.pending] }, f.execution),
    /two verified/u,
  );
  await assert.rejects(first.capability.verify(f.entry, f.head, f.adapters), /finalizing/u);
  const second = await verified(f);
  await second.capability.verify(f.entry, f.head, f.adapters);
  await assert.rejects(
    second.capability.finalize(
      { recovery_pending: [structuredClone(second.pending)] },
      f.execution,
    ),
    /private pending/u,
  );
  await assert.rejects(
    second.capability.finalize({ recovery_pending: [second.pending] }, f.execution),
    /consumed/u,
  );
});

for (const kind of [
  "source-head",
  "normal-run-attempt",
  "check-census",
  "permission",
  "expiry",
  "backdated-clock",
  "controller-base",
] as const) {
  void test("final asynchronous authorization recheck refuses drift: " + kind, async () => {
    const f = fixture(),
      { capability, pending } = await verified(f);
    await capability.verify(f.entry, f.head, f.adapters);
    f.state.during = async (event) => {
      if (event !== "permission") {
        return;
      }
      if (kind === "source-head") {
        f.state.sourceHead = HEAD;
      }
      if (kind === "normal-run-attempt") {
        f.native.run["run_attempt"] = 2;
      }
      if (kind === "check-census") {
        f.native.checks.pop();
      }
      if (kind === "permission") {
        f.state.permission = "write";
      }
      if (kind === "expiry") {
        f.state.now = string(f.record["expires_at"]);
      }
      if (kind === "backdated-clock") {
        f.state.now = "2026-11-28T21:59:59Z";
      }
      if (kind === "controller-base") {
        f.state.centralHead = HEAD;
      }
    };
    await assert.rejects(capability.finalize({ recovery_pending: [pending] }, f.execution));
    await assert.rejects(
      capability.finalize({ recovery_pending: [pending] }, f.execution),
      /consumed/u,
    );
  });
}

void test("only one finalizer can consume a closure while asynchronous checks are pending", async () => {
  const f = fixture(),
    { capability, pending } = await verified(f);
  await capability.verify(f.entry, f.head, f.adapters);
  const entered = Promise.withResolvers<void>(),
    released = Promise.withResolvers<void>();
  f.state.during = async (event) => {
    if (event === "controller") {
      entered.resolve();
      await released.promise;
    }
  };
  const first = capability.finalize({ recovery_pending: [pending] }, f.execution);
  await entered.promise;
  await assert.rejects(
    capability.finalize({ recovery_pending: [pending] }, f.execution),
    /consumed/u,
  );
  await assert.rejects(capability.verify(f.entry, f.head, f.adapters), /finalizing/u);
  released.resolve();
  const result = await first;
  assert.equal(rows(result.evidence["recovery_pending"])[0], pending);
});

void test("complete check reader follows bounded explicit pages without losing count provenance", async () => {
  const calls: string[] = [];
  const checks = Array.from({ length: 101 }, (_, index) => ({ id: index + 1 }));
  const result = await readCompleteB304CheckRuns(
    "agent-teams-ai/agent-runtime",
    HEAD,
    async (path) => {
      calls.push(path);
      return {
        total_count: 101,
        check_runs: calls.length === 1 ? checks.slice(0, 100) : checks.slice(100),
      };
    },
  );
  assert.deepEqual(result, checks);
  assert.deepEqual(
    calls,
    [1, 2].map(
      (page) =>
        "repos/agent-teams-ai/agent-runtime/commits/" +
        HEAD +
        "/check-runs?per_page=100&filter=all&page=" +
        page,
    ),
  );
});

void test("complete check reader rejects truncation, count drift, duplicate IDs and malformed pages", async () => {
  const hundred = Array.from({ length: 100 }, (_, index) => ({ id: index + 1 }));
  const cases: unknown[][] = [
    [{ total_count: 101, check_runs: hundred.slice(1) }],
    [
      { total_count: 101, check_runs: hundred },
      { total_count: 102, check_runs: [{ id: 101 }] },
    ],
    [
      { total_count: 101, check_runs: hundred },
      { total_count: 101, check_runs: [{ id: 1 }] },
    ],
    [
      { total_count: 101, check_runs: hundred },
      { total_count: 101, check_runs: [] },
    ],
    [{ total_count: 1, check_runs: [{ id: 1 }, { id: 2 }] }],
    [{ total_count: 0, check_runs: [] }],
    [{ total_count: 3201, check_runs: hundred }],
    [{ total_count: 1, check_runs: [{ id: 0 }] }],
    [{ total_count: 1, check_runs: "not an array" }],
    [{}],
  ];
  for (const pages of cases) {
    let calls = 0;
    await assert.rejects(
      readCompleteB304CheckRuns("agent-teams-ai/agent-runtime", HEAD, async () => pages[calls++]),
    );
    assert.ok(calls <= 2, "malformed pages stop without continuing a fabricated census");
  }
});

void test("complete check reader has no foreign repository or ambiguous revision route", async () => {
  let calls = 0;
  const read = async () => {
    calls += 1;
    return { total_count: 1, check_runs: [{ id: 1 }] };
  };
  for (const [repo, revision] of [
    ["agent-teams-ai/foreign", HEAD],
    ["agent-teams-ai/agent-runtime", "main"],
    ["agent-teams-ai/agent-runtime", "0".repeat(40)],
  ] as const) {
    await assert.rejects(readCompleteB304CheckRuns(repo, revision, read));
  }
  assert.equal(calls, 0);
});

function sourceReaderFixture(repository = "agent-teams-ai/agent-runtime") {
  const path = ".github/workflows/docs-protocol.yml";
  const bytes = Buffer.from("synthetic immutable source bytes\n");
  const expectedBlob = blob(bytes);
  const prefix = "repos/" + repository;
  const commit: PolicyMapping = { sha: HEAD, tree: { sha: BASE } };
  const entry: PolicyMapping = { path, mode: "100644", type: "blob", sha: expectedBlob };
  const tree: PolicyMapping = { sha: BASE, truncated: false, tree: [entry] };
  const raw: PolicyMapping = {
    encoding: "base64",
    sha: expectedBlob,
    content: bytes.toString("base64"),
    size: bytes.length,
  };
  const calls: string[] = [];
  const responses = new Map<string, PolicyMapping>([
    [prefix + "/git/commits/" + HEAD, commit],
    [prefix + "/git/trees/" + BASE + "?recursive=1", tree],
    [prefix + "/git/blobs/" + expectedBlob, raw],
  ]);
  const read = async (endpoint: string): Promise<unknown> => {
    calls.push(endpoint);
    assert.ok(responses.has(endpoint), "source reader must stay on the bound Git endpoints");
    return responses.get(endpoint);
  };
  return { repository, path, bytes, commit, entry, tree, raw, calls, responses, read };
}

void test("production source reader binds a regular Git blob to the exact commit and complete tree", async () => {
  const f = sourceReaderFixture();
  assert.deepEqual(await readB304SourceFile(f.repository, f.path, HEAD, f.read), f.bytes);
  assert.deepEqual(f.calls, [...f.responses.keys()]);
});

void test("production source reader rejects commit, tree, mode, duplicate and blob-byte drift", async () => {
  const changes: ((f: ReturnType<typeof sourceReaderFixture>) => void)[] = [
    (f) => {
      f.commit["sha"] = BASE;
    },
    (f) => {
      object(f.commit["tree"])["sha"] = "0".repeat(40);
    },
    (f) => {
      f.tree["sha"] = HEAD;
    },
    (f) => {
      f.tree["truncated"] = true;
    },
    (f) => {
      f.tree["tree"] = [];
    },
    (f) => {
      f.tree["tree"] = [f.entry, structuredClone(f.entry)];
    },
    (f) => {
      f.entry["mode"] = "120000";
    },
    (f) => {
      f.entry["type"] = "tree";
    },
    (f) => {
      f.raw["sha"] = HEAD;
    },
    (f) => {
      f.raw["encoding"] = "utf-8";
    },
    (f) => {
      f.raw["size"] = f.bytes.length + 1;
    },
    (f) => {
      f.raw["content"] = Buffer.from("changed source\n").toString("base64");
    },
  ];
  for (const change of changes) {
    const f = sourceReaderFixture();
    change(f);
    await assert.rejects(readB304SourceFile(f.repository, f.path, HEAD, f.read));
    assert.ok(f.calls.length <= 3);
  }
});

void test("production source reader refuses foreign repositories, ambiguous refs and unauthorized paths before IO", async () => {
  const f = sourceReaderFixture();
  await assert.rejects(readB304SourceCommit("foreign/repository", HEAD, f.read));
  await assert.rejects(readB304SourceCommit(f.repository, "main", f.read));
  await assert.rejects(readB304SourceFile(f.repository, "package.json", HEAD, f.read));
  await assert.rejects(
    readB304SourceFile(
      "agent-teams-ai/agent-teams-token",
      ".github/workflows/ci-nightly.yml",
      HEAD,
      f.read,
    ),
  );
  assert.equal(f.calls.length, 0);
});

void test("inert archive preserves the whole original two-execution proof and creates no grant", async () => {
  const f = fixture(),
    value = staging(f, "archive");
  const before = new Map(value.state.originalBase);
  const result = await value.run();
  assert.equal(result["semantics"], "unverified");
  assert.equal(result["qualification"], "unverified");
  assert.deepEqual(value.state.originalBase, before);
  assert.equal(parse(value.state.originalBase.get(AUTHORITY) ?? Buffer.alloc(0))["runtime"], null);
});

void test("staging accepts an independent Runtime target and preserves pending Orchestrator policy", async () => {
  const f = fixture(),
    value = staging(f);
  const orchestrator = rowFor(parse(f.input.basePolicyBytes), 1310245598);
  assert.equal(orchestrator["cohort_binding_status"], "rollout_pending");
  assert.notEqual(orchestrator["desired_cohort_id"], f.entry["desired_cohort_id"]);
  const result = await value.run();
  assert.equal(object(result["verification"])["classification"], "authorization_staged");
  assert.equal(result["qualification"], "unverified");
  assert.deepEqual(value.state.stagedHead.get(POLICY), f.input.basePolicyBytes);
  const operationPolicy = value.state.operationFiles.get(POLICY);
  assert.ok(operationPolicy);
  assert.deepEqual(rowFor(parse(operationPolicy), 1310245598), orchestrator);
});

void test("synthetic completed Orchestrator permits only the separate exact Runtime selection operation", async () => {
  const f = fixture();
  completeOrchestrator(f);
  const value = staging(f);
  const result = await value.run();
  assert.equal(result["qualification"], "unverified");
  assert.equal(value.state.operationPull.head.sha, "f".repeat(40));
  assert.notEqual(value.state.operationPull.number, value.execution.pull_number);
});

void test("archive and activation refuse collateral full-tree, operation-tree and mode changes", async () => {
  const archive = staging(fixture(), "archive");
  archive.state.stagedHead.set("scripts/collateral.ts", Buffer.from("export {};\n"));
  await assert.rejects(archive.run(), /tree|changed|one|file/u);
  const f = fixture();
  completeOrchestrator(f);
  const activation = staging(f);
  activation.state.operationFiles.set("scripts/collateral.ts", Buffer.from("export {};\n"));
  await assert.rejects(activation.run(), /tree|changed|one|file/u);
  const mode = staging(fixture(), "archive");
  mode.state.mutateTree = (revision, bytes) =>
    revision === HEAD
      ? Buffer.from(bytes.toString("utf8").replace("100644 blob", "120000 blob"))
      : bytes;
  await assert.rejects(mode.run(), /mode|regular|tree|file/u);
});

void test("staging cannot authorize itself or drift to another operation identity/head/base", async () => {
  for (const change of [
    (value: ReturnType<typeof staging>) => {
      value.state.operationPull.number = value.execution.pull_number;
    },
    (value: ReturnType<typeof staging>) => {
      value.state.operationPull.base.sha = HEAD;
    },
    (value: ReturnType<typeof staging>) => {
      value.state.operationPull.head.sha = HEAD;
    },
    (value: ReturnType<typeof staging>) => {
      value.state.operationPull.head.ref = "foreign";
    },
    (value: ReturnType<typeof staging>) => {
      value.state.operationPull.id += 1;
    },
  ]) {
    const f = fixture();
    completeOrchestrator(f);
    const value = staging(f);
    change(value);
    await assert.rejects(value.run());
  }
});

void test("restrictive revocation remains possible after source advance and expiry without replaying old proof", async () => {
  const f = fixture(),
    value = staging(f);
  value.state.originalBase.set(AUTHORITY, encode(f.authority));
  const revoked = structuredClone(f.authority);
  object(revoked["runtime"])["state"] = "revoked";
  value.state.candidate = encode(revoked);
  value.state.stagedHead.set(AUTHORITY, value.state.candidate);
  f.state.sourceHead = HEAD;
  f.state.now = "2026-12-01T22:00:00Z";
  f.adapters.getCheckRuns = async () => {
    throw new Error("Restrictive revoke must not replay consumer evidence");
  };
  const result = await createB304PolicyTransitionOwner(null).stage(
    "stage",
    value.execution,
    value.state.candidate,
    value.ports,
  );
  assert.equal(result["qualification"], "unverified");
  assert.equal(
    f.state.calls.some((name) => name.startsWith("run:") || name.startsWith("log:")),
    false,
  );
});

void test("revoked slots cannot be cleared, reused or reactivated and active grants cannot be renewed", async () => {
  for (const kind of ["clear", "reactivate", "renew"] as const) {
    const f = fixture(),
      value = staging(f);
    const before = structuredClone(f.authority),
      after = structuredClone(f.authority);
    if (kind !== "renew") {
      object(before["runtime"])["state"] = "revoked";
    }
    if (kind === "clear") {
      after["runtime"] = null;
    }
    if (kind === "renew") {
      object(after["runtime"])["expires_at"] = "2026-11-30T21:00:00Z";
    }
    value.state.originalBase.set(AUTHORITY, encode(before));
    value.state.candidate = encode(after);
    value.state.stagedHead.set(AUTHORITY, value.state.candidate);
    await assert.rejects(value.run(), /slot|revok|single-use/u);
  }
});

void test("the common binding keeps the genuine five-member policy3.3 qualification", () => {
  assert.equal(
    B304_POLICY_BOUND_TARGET.cohort["record_digest"],
    "sha256:dfcfdfb372460ef30c42a817eb7a3b16a0d0e7fcb13084744dbb839663d07c72",
  );
  assert.equal(
    B304_POLICY_BOUND_TARGET.qualified_event["event_digest"],
    "sha256:2a75dde946ddb535814b92f71ae046965c773d05193a68b74418d1963d5ca77f",
  );
  assert.deepEqual(
    rows(B304_POLICY_BOUND_TARGET.cohort["canary_repositories"])
      .map(object)
      .map((member) => Number(member["repository_id"]))
      .toSorted((left, right) => left - right),
    [1310245598, 1314129620, 1319378484, 1333298097, 1348461381],
  );
  const wrongMembership = structuredClone(B304_POLICY_BOUND_TARGET);
  rows(wrongMembership.cohort["canary_repositories"]).pop();
  assert.throws(() => createB304PolicyTransitionOwner(wrongMembership), /canary/u);
});

void test("synthetic EF recovery uses its own source target while both other authority slots stay null", async () => {
  const f = fixture("ef");
  assert.equal(f.providerEvidence, "synthetic-token-to-ef-unit-fixture");
  assert.equal(f.authority["runtime"], null);
  assert.equal(f.authority["token"], null);
  assert.equal(object(f.proof["executions"])["runtime_nightly"], null);
  const nativeBefore = structuredClone(f.native.checks);
  assert.ok(
    nativeBefore.some(
      (row) =>
        row["conclusion"] === "failure" && !string(row["name"]).startsWith("docs-protocol / "),
    ),
  );
  const capability = await f.owner.prepare(f.input);
  assert.ok(capability);
  const pending = await capability.verify(f.entry, f.head, f.adapters);
  assert.equal(pending.repository_id, 1333298097);
  assert.equal(pending.semantics, "unverified");
  assert.equal(pending.qualification, "unverified");
  assert.equal(Object.isFrozen(pending), true);
  assert.equal(await capability.verify(f.entry, f.head, f.adapters), pending);
  const failure = { repository_id: 1333298097, reason: "synthetic unrelated review failure" };
  const report = { recovery_pending: [pending], failures: [failure] };
  const result = await capability.finalize(report, f.execution);
  assert.equal(report.recovery_pending[0], pending);
  assert.equal(rows(result.legacyView["failures"])[0], failure);
  assert.deepEqual(f.native.checks, nativeBefore);
  assert.deepEqual(rows(f.proof["checks"]), nativeBefore);
  await assert.rejects(capability.finalize(report, f.execution), /consumed/u);
});

void test("a shared target never permits authority to cross its closed source slot", async () => {
  for (const slot of ["runtime", "token", "ef", "orch", "platform"] as const) {
    const f = fixture(slot);
    editAuthority(f, (document) => {
      document[slot === "runtime" ? "token" : "runtime"] = document[slot];
      document[slot] = null;
    });
    await assert.rejects(f.owner.prepare(f.input), /fixed authority slot/u);
  }
});

void test("EF refuses extra canaries and head-supplied replacements for its source-bound target", async () => {
  for (const kind of ["extra-canary", "different-record"] as const) {
    const f = fixture("ef");
    editAuthority(f, (document) => {
      const binding = object(object(object(document["ef"])["operation"])["target"]);
      const cohort = object(binding["cohort"]);
      if (kind === "extra-canary") {
        rows(cohort["canary_repositories"]).push({
          repository: "agent-teams-ai/agent-runtime",
          repository_id: 1314129620,
        });
      } else {
        cohort["record_digest"] = "sha256:" + "1".repeat(64);
      }
    });
    await assert.rejects(f.owner.prepare(f.input), /canary|source-defined target/u);
  }
});

void test("the EF authority is closed, single-active and cannot occupy another repository slot", async () => {
  for (const change of [
    (document: PolicyMapping) => {
      delete document["ef"];
    },
    (document: PolicyMapping) => {
      document["fourth"] = null;
    },
    (document: PolicyMapping) => {
      document["runtime"] = document["ef"];
      document["ef"] = null;
    },
    (document: PolicyMapping) => {
      object(object(document["ef"])["operation"])["repository_id"] = 1310245599;
    },
  ]) {
    const f = fixture("ef");
    editAuthority(f, change);
    await assert.rejects(f.owner.prepare(f.input), /closed|slot|covered/u);
  }
  for (const slot of ["runtime", "token"] as const) {
    const f = fixture("ef");
    editAuthority(f, (document) => {
      document[slot] = fixture(slot).record;
    });
    await assert.rejects(f.owner.prepare(f.input), /one active slot/u);
  }
});

void test("synthetic EF still permits only its exact four-field desired selection", async () => {
  const f = fixture("ef");
  const before = rowFor(parse(f.input.basePolicyBytes), f.id);
  assert.deepEqual(f.entry, {
    ...before,
    cohort_binding_status: "rollout_pending",
    desired_cohort_id: "docs-2026-12-03-managed-recovery-v3",
    desired_cohort_generation: 3,
    v3_qualification_coordinates: {
      profile_schema_version: 4,
      cohort_schema_version: 3,
      managed_state_schema_version: 3,
      receipt_schema_version: 1,
      execution_envelope_schema_version: 1,
      evidence_class: "cohort-v3-supporting-canary",
    },
  });
  for (const field of ["observed_cohort_id", "observed_cohort_record_digest", "qualification"]) {
    const changed = fixture("ef");
    const input = changedAfter(changed, (document) => {
      rowFor(document, changed.id)[field] = "forged";
    });
    await assert.rejects(changed.owner.prepare(input), /four-field selection/u);
  }
});

void test("synthetic EF archive has one exact proof path, no Nightly slot and no grant", async () => {
  const f = fixture("ef");
  const value = staging(f, "archive");
  assert.deepEqual(value.execution.changed_files, [B304_POLICY_PROOF_PATHS.ef]);
  const result = await value.run();
  assert.equal(result["capability_created"], false);
  assert.equal(result["qualification"], "unverified");
  assert.deepEqual(parse(value.state.originalBase.get(AUTHORITY) ?? Buffer.alloc(0)), {
    schema_version: 1,
    runtime: null,
    token: null,
    ef: null,
    orch: null,
    platform: null,
  });
  await assert.rejects(
    f.owner.stage(
      "archive",
      {
        ...value.execution,
        changed_files: [B304_POLICY_PROOF_PATHS.runtime],
      },
      value.state.candidate,
      value.ports,
    ),
    /one-file/u,
  );
  const nightly = fixture("ef");
  object(nightly.proof["executions"])["runtime_nightly"] = executionProof(
    fixture(),
    "runtime_nightly",
  );
  nightly.sync();
  await assert.rejects(staging(nightly, "archive").run(), /Nightly proof belongs only to Runtime/u);
});

void test("synthetic EF retains every check and refuses an uncovered second Docs execution", async () => {
  const missing = fixture("ef");
  rows(missing.proof["checks"]).pop();
  missing.sync();
  await assert.rejects(verified(missing), /census/u);
  const additional = fixture("ef");
  const original = additional.native.checks.find(
    (row) => row["name"] === "docs-protocol / trusted-authorize",
  );
  assert.ok(original);
  additional.native.checks.push({
    ...structuredClone(original),
    id: 900000000003,
    html_url:
      "https://github.com/agent-teams-ai/extension-foundation/actions/runs/900000003/job/900000000003",
  });
  additional.proof["checks"] = structuredClone(additional.native.checks);
  additional.sync();
  await assert.rejects(verified(additional), /covered|execution/u);
});

void test("EF read-only adapters accept only its fixed repository and existing managed paths", async () => {
  const f = sourceReaderFixture("agent-teams-ai/extension-foundation");
  assert.deepEqual(await readB304SourceFile(f.repository, f.path, HEAD, f.read), f.bytes);
  assert.deepEqual(f.calls, [...f.responses.keys()]);
  const calls: string[] = [];
  assert.deepEqual(
    await readCompleteB304CheckRuns(f.repository, HEAD, async (path) => {
      calls.push(path);
      return { total_count: 1, check_runs: [{ id: 1 }] };
    }),
    [{ id: 1 }],
  );
  assert.deepEqual(calls, [
    "repos/agent-teams-ai/extension-foundation/commits/" +
      HEAD +
      "/check-runs?per_page=100&filter=all&page=1",
  ]);
  const prior = f.calls.length;
  await assert.rejects(
    readB304SourceFile(f.repository, ".github/workflows/ci-nightly.yml", HEAD, f.read),
  );
  await assert.rejects(readB304SourceCommit("agent-teams-ai/foreign", HEAD, f.read));
  assert.equal(f.calls.length, prior);
});

void test("EF staging accepts independent pending targets and completed Orchestrator", async () => {
  const pending = fixture("ef");
  const pendingResult = await staging(pending).run();
  assert.equal(object(pendingResult["verification"])["classification"], "authorization_staged");
  assert.equal(pendingResult["qualification"], "unverified");
  const completed = fixture("ef");
  completeOrchestrator(completed);
  const value = staging(completed);
  const result = await value.run();
  assert.equal(object(result["verification"])["classification"], "authorization_staged");
  assert.equal(result["qualification"], "unverified");
  assert.equal(completed.authority["runtime"], null);
  assert.equal(completed.authority["token"], null);
});

void test("synthetic EF revocation does not require a Runtime/Token target or fresh source proof", async () => {
  const f = fixture("ef");
  const value = staging(f);
  value.state.originalBase.set(AUTHORITY, encode(f.authority));
  const revoked = structuredClone(f.authority);
  object(revoked["ef"])["state"] = "revoked";
  value.state.candidate = encode(revoked);
  value.state.stagedHead.set(AUTHORITY, value.state.candidate);
  f.state.sourceHead = HEAD;
  f.state.now = "2026-12-01T22:00:00Z";
  f.adapters.getCheckRuns = async () => {
    throw new Error("Restrictive EF revoke must not replay evidence");
  };
  const result = await createB304PolicyTransitionOwner(null).stage(
    "stage",
    value.execution,
    value.state.candidate,
    value.ports,
  );
  assert.equal(object(result["verification"])["classification"], "authorization_revoked");
  assert.equal(result["capability_created"], false);
  assert.equal(
    f.state.calls.some((name) => name.startsWith("run:") || name.startsWith("log:")),
    false,
  );
});

void test("the EF slot cannot be cleared, reused, reactivated or renewed", async () => {
  for (const kind of ["clear", "reactivate", "renew"] as const) {
    const f = fixture("ef");
    const value = staging(f);
    const before = structuredClone(f.authority);
    const after = structuredClone(f.authority);
    if (kind !== "renew") {
      object(before["ef"])["state"] = "revoked";
    }
    if (kind === "clear") {
      after["ef"] = null;
    }
    if (kind === "renew") {
      object(after["ef"])["expires_at"] = "2026-12-01T22:50:00Z";
    }
    value.state.originalBase.set(AUTHORITY, encode(before));
    value.state.candidate = encode(after);
    value.state.stagedHead.set(AUTHORITY, value.state.candidate);
    await assert.rejects(value.run(), /slot|revok|single-use/u);
  }
});

void test("the common target is genuine merged data and absent from the historical14a base", () => {
  const registry = parse(git(REGISTRY, COMMON_REGISTRY_SOURCE));
  const cohort = rows(registry["cohorts"])
    .map(object)
    .find((row) => row["cohort_id"] === "docs-2026-12-03-managed-recovery-v3");
  const event = rows(registry["events"])
    .map(object)
    .find((row) => row["cohort_id"] === cohort?.["cohort_id"] && row["state"] === "QUALIFIED");
  assert.deepEqual(B304_POLICY_BOUND_TARGET, { cohort, qualified_event: event });
  assert.equal(
    rows(parse(git(REGISTRY, "14a30449f4dc9736fd680b62aa3ea86567cc10e5"))["cohorts"])
      .map(object)
      .some((row) => row["cohort_id"] === cohort?.["cohort_id"]),
    false,
  );
  assert.doesNotThrow(() => createB304PolicyTransitionOwner(B304_POLICY_BOUND_TARGET));
});

void test("the five-slot inert authority is closed and prior authority shapes cannot activate anything", async () => {
  const f = fixture("orch");
  f.setAuthority({
    schema_version: 1,
    runtime: null,
    token: null,
    ef: null,
    orch: null,
    platform: null,
  });
  assert.equal(await prepareB304PolicyTransition(f.input), undefined);
  assert.equal(
    f.state.calls.some((name) => name === "checks" || name === "decision"),
    false,
  );
  for (const value of [
    { schema_version: 1, runtime: null, token: null, ef: null },
    {
      schema_version: 1,
      runtime: null,
      token: null,
      ef: null,
      orch: null,
      platform: null,
      arbitrary: null,
    },
  ]) {
    f.setAuthority(value);
    await assert.rejects(prepareB304PolicyTransition(f.input), /closed/u);
  }
});

void test("synthetic ORCH recovery retargets only the real pending-v3 desired field and preserves all observations", async () => {
  const f = fixture("orch");
  assert.equal(f.providerEvidence, "synthetic-token-to-orch-unit-fixture");
  const before = rowFor(parse(f.input.basePolicyBytes), f.id);
  assert.deepEqual(
    before,
    rowFor(parse(git(POLICY, "14a30449f4dc9736fd680b62aa3ea86567cc10e5")), f.id),
  );
  assert.equal(before["desired_cohort_id"], "docs-2026-11-27-orchestrator-v3");
  assert.equal(before["desired_cohort_generation"], 3);
  assert.equal(before["cohort_binding_status"], "rollout_pending");
  assert.deepEqual(f.entry, {
    ...before,
    desired_cohort_id: "docs-2026-12-03-managed-recovery-v3",
  });
  assert.deepEqual(
    Object.entries(before)
      .filter(([key]) => !isDeepStrictEqual(before[key], f.entry[key]))
      .map(([key]) => key),
    ["desired_cohort_id"],
  );
  for (const slot of ["runtime", "token", "ef"] as const) {
    assert.equal(f.authority[slot], null);
  }
  const checks = structuredClone(f.native.checks);
  const capability = await f.owner.prepare(f.input);
  assert.ok(capability);
  const pending = await capability.verify(f.entry, f.head, f.adapters);
  assert.equal(pending.repository_id, 1310245598);
  assert.equal(await capability.verify(f.entry, f.head, f.adapters), pending);
  assert.equal(pending.semantics, "unverified");
  assert.equal(pending.qualification, "unverified");
  const unrelated = { repository_id: 1310245598, reason: "synthetic independent native failure" };
  const report = { recovery_pending: [pending], failures: [unrelated] };
  const result = await capability.finalize(report, f.execution);
  assert.equal(rows(result.legacyView["failures"])[0], unrelated);
  assert.deepEqual(f.native.checks, checks);
  assert.deepEqual(rows(f.proof["checks"]), checks);
  await assert.rejects(capability.finalize(report, f.execution), /consumed/u);
});

void test("ORCH refuses the wrong pending source, observed generation, caller or coordinates", async () => {
  for (const [field, value, pattern] of [
    ["desired_cohort_id", "docs-2026-11-27-orchestrator-v4", /desired v3/u],
    ["desired_cohort_id", "docs-2026-10-03-stable31", /desired v3/u],
    ["desired_cohort_generation", 2, /generation3/u],
    ["cohort_binding_status", "bound", /remains pending/u],
    ["observed_cohort_id", "docs-2026-11-27-orchestrator-v3", /source generation\/runner/u],
    ["observed_cohort_generation", 3, /source generation\/runner/u],
    [
      "reusable_workflow_revision",
      "8d8f541470be450ec850f31599749b30197bcf37",
      /source generation\/runner/u,
    ],
    ["v3_qualification_coordinates", { profile_schema_version: 3 }, /before coordinates/u],
  ] as const) {
    const f = fixture("orch"),
      before = parse(f.input.basePolicyBytes);
    rowFor(before, f.id)[field] = value;
    replaceBefore(f, encode(before));
    await assert.rejects(f.owner.prepare(f.input), pattern);
  }
});

void test("ORCH rejects every second field, unrelated row, policy header and inventory change", async () => {
  for (const change of [
    (document: PolicyMapping) => {
      rowFor(document, 1310245598)["observed_cohort_id"] = "docs-2026-11-29-orchestrator-v6";
    },
    (document: PolicyMapping) => {
      rowFor(document, 1310245598)["observed_cohort_record_digest"] = "sha256:" + "1".repeat(64);
    },
    (document: PolicyMapping) => {
      rowFor(document, 1310245598)["observed_default_branch_evidence"] = {};
    },
    (document: PolicyMapping) => {
      rowFor(document, 1310245598)["desired_cohort_generation"] = 2;
    },
    (document: PolicyMapping) => {
      rowFor(document, 1310245598)["cohort_binding_status"] = "bound";
    },
    (document: PolicyMapping) => {
      rowFor(document, 1310245598)["v3_qualification_coordinates"] = {};
    },
    (document: PolicyMapping) => {
      rowFor(document, 1333298097)["protocol_required"] = false;
    },
    (document: PolicyMapping) => {
      document["schema_version"] = 99;
    },
    (document: PolicyMapping) => {
      rows(document["repositories"]).pop();
    },
  ]) {
    const f = fixture("orch");
    await assert.rejects(f.owner.prepare(changedAfter(f, change)), /one-field ORCH|unchanged/u);
  }
});

void test("ORCH target is source-bound and cannot be replaced by v4, another canary or head data", async () => {
  for (const kind of ["v4", "digest", "extra-canary"] as const) {
    const f = fixture("orch");
    editAuthority(f, (document) => {
      const binding = object(object(object(document["orch"])["operation"])["target"]);
      const cohort = object(binding["cohort"]);
      if (kind === "v4") {
        cohort["cohort_id"] = "docs-2026-11-27-orchestrator-v4";
        object(binding["qualified_event"])["cohort_id"] = cohort["cohort_id"];
      } else if (kind === "digest") {
        cohort["record_digest"] = "sha256:" + "1".repeat(64);
      } else {
        rows(cohort["canary_repositories"]).push({
          repository: "agent-teams-ai/extension-foundation",
          repository_id: 1333298097,
        });
      }
    });
    await assert.rejects(f.owner.prepare(f.input), /source-defined target|canary/u);
  }
});

function registryInput(f: Fixture, registryBytes: Buffer): void {
  f.base.set(REGISTRY, registryBytes);
  f.input = { ...f.input, registryBytes };
  object(f.record["operation"])["registry_blob"] = blob(registryBytes);
  f.sync();
}

void test("ORCH selection requires the genuine qualified target in the exact base registry", async () => {
  for (const kind of ["absent", "unqualified", "changed-event", "changed-record"] as const) {
    const f = fixture("orch");
    const registry =
      kind === "absent"
        ? parse(git(REGISTRY, "14a30449f4dc9736fd680b62aa3ea86567cc10e5"))
        : structuredClone(f.registry);
    const event = rows(registry["events"])
      .map(object)
      .find((value) => value["event_digest"] === f.binding.qualified_event["event_digest"]);
    if (kind === "unqualified") {
      registry["events"] = rows(registry["events"]).filter((value) => value !== event);
    } else if (kind === "changed-event") {
      assert.ok(event);
      event["effective_at"] = "2026-11-29T03:00:00Z";
    } else if (kind === "changed-record") {
      const cohort = rows(registry["cohorts"])
        .map(object)
        .find((value) => value["cohort_id"] === f.binding.cohort["cohort_id"]);
      assert.ok(cohort);
      cohort["channel"] = "head-supplied";
    }
    registryInput(f, encode(registry));
    await assert.rejects(
      f.owner.prepare(f.input),
      /complete target record|complete qualification event/u,
    );
  }
  const headOnly = fixture("orch");
  headOnly.base.set(REGISTRY, git(REGISTRY, "14a30449f4dc9736fd680b62aa3ea86567cc10e5"));
  await assert.rejects(headOnly.owner.prepare(headOnly.input), /exact complete base/u);
  const absent = fixture("orch");
  registryInput(absent, git(REGISTRY, "14a30449f4dc9736fd680b62aa3ea86567cc10e5"));
  await assert.rejects(staging(absent, "archive").run(), /complete target record/u);
  await assert.rejects(staging(absent).run(), /staged rollout lacks an explicit migration edge/u);
});

void test("synthetic ORCH archive and activation preserve one pending wave without completing observation", async () => {
  const f = fixture("orch");
  const archive = staging(f, "archive");
  assert.deepEqual(archive.execution.changed_files, [B304_POLICY_PROOF_PATHS.orch]);
  const archived = await archive.run();
  assert.equal(archived["capability_created"], false);
  assert.equal(archived["qualification"], "unverified");
  const activation = staging(f);
  const staged = await activation.run();
  assert.equal(object(staged["verification"])["classification"], "authorization_staged");
  assert.equal(staged["capability_created"], false);
  assert.equal(f.entry["observed_cohort_id"], "docs-2026-10-03-stable31");
  assert.equal(f.entry["observed_cohort_generation"], 2);
  assert.equal(f.entry["cohort_binding_status"], "rollout_pending");
  assert.deepEqual(parse(activation.state.originalBase.get(AUTHORITY) ?? Buffer.alloc(0)), {
    schema_version: 1,
    runtime: null,
    token: null,
    ef: null,
    orch: null,
    platform: null,
  });
});

void test("ORCH cannot share active authority or borrow another slot or proof path", async () => {
  for (const slot of ["runtime", "token", "ef"] as const) {
    const f = fixture("orch");
    editAuthority(f, (document) => {
      document[slot] = fixture(slot).record;
    });
    await assert.rejects(f.owner.prepare(f.input), /one active slot/u);
  }
  const wrongSlot = fixture("orch");
  editAuthority(wrongSlot, (document) => {
    document["ef"] = document["orch"];
    document["orch"] = null;
  });
  await assert.rejects(wrongSlot.owner.prepare(wrongSlot.input), /fixed authority slot/u);
  const wrongPath = fixture("orch");
  object(wrongPath.record["proof"])["path"] = B304_POLICY_PROOF_PATHS.ef;
  assert.throws(wrongPath.sync, /fixed proof\/verifier path/u);
  const nightly = fixture("orch");
  object(nightly.proof["executions"])["runtime_nightly"] = executionProof(
    fixture(),
    "runtime_nightly",
  );
  nightly.sync();
  await assert.rejects(staging(nightly, "archive").run(), /Nightly proof belongs only to Runtime/u);
});

void test("ORCH retains seven-day expiry, revoked-state refusal and the single-use slot", async () => {
  const f = fixture("orch");
  assert.ok(await f.owner.prepare({ ...f.input, asOf: string(f.record["valid_from"]) }));
  await assert.rejects(
    f.owner.prepare({ ...f.input, asOf: string(f.record["expires_at"]) }),
    /inactive\/expired/u,
  );
  editAuthority(f, (document) => {
    object(document["orch"])["expires_at"] = "2026-12-07T22:50:00Z";
  });
  await assert.rejects(f.owner.prepare(f.input), /seven-day/u);
  for (const kind of ["clear", "reactivate", "renew"] as const) {
    const value = staging(fixture("orch"));
    const after = parse(value.state.candidate),
      before = structuredClone(after);
    if (kind !== "renew") {
      object(before["orch"])["state"] = "revoked";
    }
    if (kind === "clear") {
      after["orch"] = null;
    }
    if (kind === "renew") {
      object(after["orch"])["expires_at"] = "2026-12-01T22:50:00Z";
    }
    value.state.originalBase.set(AUTHORITY, encode(before));
    value.state.candidate = encode(after);
    value.state.stagedHead.set(AUTHORITY, value.state.candidate);
    await assert.rejects(value.run(), /slot|revok|single-use/u);
  }
});

void test("ORCH refuses source, archive and current-head changes through finalization", async () => {
  const corrupt = fixture("orch");
  corrupt.overrides.set(
    string(object(corrupt.record["proof"])["revision"]) + ":" + B304_POLICY_PROOF_PATHS.orch,
    Buffer.from("{}\n"),
  );
  await assert.rejects(verified(corrupt), /blob|coordinate/u);
  const source = fixture("orch");
  source.overrides.set(
    source.repository + ":" + source.head + ":.github/workflows/docs-protocol.yml",
    Buffer.from("changed\n"),
  );
  await assert.rejects(verified(source), /source managed blob/u);
  const changed = fixture("orch");
  const { capability, pending } = await verified(changed);
  await capability.verify(changed.entry, changed.head, changed.adapters);
  changed.state.sourceHead = HEAD;
  await assert.rejects(
    capability.finalize({ recovery_pending: [pending], failures: [] }, changed.execution),
    /current source head/u,
  );
});

void test("ORCH read-only adapters admit its exact managed paths but no Nightly or foreign repository", async () => {
  const f = sourceReaderFixture("agent-teams-ai/agent-teams-orchestrator");
  assert.deepEqual(await readB304SourceFile(f.repository, f.path, HEAD, f.read), f.bytes);
  const prior = f.calls.length;
  await assert.rejects(
    readB304SourceFile(f.repository, ".github/workflows/ci-nightly.yml", HEAD, f.read),
  );
  await assert.rejects(readB304SourceCommit("agent-teams-ai/foreign", HEAD, f.read));
  assert.equal(f.calls.length, prior);
});

// Actual provider data; the future Central authority remains a synthetic unit input.
function capturedOrchestrator() {
  const capture = parse(
    gunzipSync(
      readFileSync(
        new URL(
          "./fixtures/docs-b304-policy-transition/orch-skipped-provider-20261201.json.gz",
          import.meta.url,
        ),
      ),
    ),
  );
  const f = fixture("orch"),
    proof = object(capture["proof"]),
    source = object(proof["source"]),
    push = object(object(proof["executions"])["dedicated_push"]);
  Object.assign(f.proof, structuredClone(proof));
  f.native.checks = structuredClone(rows(proof["checks"]).map(object));
  f.native.run = structuredClone(object(push["run"]));
  f.native.attempt = structuredClone(object(push["attempt"]));
  f.native.jobs = structuredClone(rows(push["jobs"]).map(object));
  const provider = new Map<
    number,
    { run: PolicyMapping; attempt: PolicyMapping; jobs: PolicyMapping[] }
  >([[Number(f.native.run["id"]), f.native]]);
  for (const row of rows(capture["nondefault_pushes"]).map(object)) {
    const run = object(row["normal"]),
      jobs = object(row["jobs"]);
    assert.equal(jobs["total_count"], rows(jobs["jobs"]).length);
    provider.set(Number(run["id"]), {
      run: structuredClone(run),
      attempt: structuredClone(object(row["attempt"])),
      jobs: structuredClone(rows(jobs["jobs"]).map(object)),
    });
  }
  f.head = string(source["source_head"]);
  f.state.sourceHead = f.head;
  f.state.now = "2026-12-01T20:00:00Z";
  f.input = { ...f.input, asOf: f.state.now };
  Object.assign(f.record, {
    incident: structuredClone(source),
    valid_from: "2026-12-01T00:00:00Z",
    expires_at: "2026-12-02T00:00:00Z",
  });
  f.sourceFiles.clear();
  f.allSourceFiles.clear();
  for (const file of rows(capture["source_files"]).map(object)) {
    const path = string(file["path"]),
      bytes = Buffer.from(string(file["content"]));
    assert.equal(blob(bytes), file["sha"]);
    const historical = rows(capture["historical_source_files"])
      .map(object)
      .find((entry) => entry["path"] === path);
    assert.ok(historical);
    assert.equal(historical["sha"], file["sha"]);
    assert.equal(historical["content"], file["content"]);
    f.sourceFiles.set(path, bytes);
    f.allSourceFiles.set(path, bytes);
  }
  f.logs.clear();
  for (const row of rows(capture["logs"]).map(object)) {
    f.logs.set(Number(row["job_id"]), Buffer.from(string(row["content"])));
  }
  const observed = async (event: string, id: number) => {
    f.state.calls.push(event + ":" + id);
    await f.state.during(event + ":" + id);
    const value = provider.get(id);
    assert.ok(value);
    return value;
  };
  Object.assign(f.adapters, {
    getWorkflowRun: async (_repo: string, id: number) =>
      structuredClone((await observed("run", id)).run),
    getWorkflowRunAttempt: async (_repo: string, id: number, attempt: number) => {
      const value = await observed("attempt", id);
      assert.equal(attempt, value.attempt["run_attempt"]);
      return structuredClone(value.attempt);
    },
    getWorkflowJobs: async (_repo: string, id: number, attempt: number) => {
      const value = await observed("jobs", id);
      assert.equal(attempt, value.run["run_attempt"]);
      return structuredClone(value.jobs);
    },
    getCommit: async (repository: string, revision: string) => {
      assert.equal(repository, f.repository);
      assert.equal(revision, f.head);
      return { sha: f.head, tree: { sha: source["source_tree"] } };
    },
  });
  f.sync();
  const skipped = provider.get(46464473085);
  assert.ok(skipped);
  return { f, capture, provider, skipped };
}
type CapturedOrchestrator = ReturnType<typeof capturedOrchestrator>;

void test("actual ORCH full384 census retains two non-executing pushes and the one original failure", async () => {
  const { f, capture } = capturedOrchestrator();
  assert.deepEqual(
    rows(capture["check_pages"]).map((page) => object(page)["count"]),
    [100, 100, 100, 84],
  );
  assert.equal(f.native.checks.length, 384);
  const bytes = encode(f.proof);
  assert.equal(bytes.length, 1822825);
  assert.ok(bytes.length > 1024 * 1024 && bytes.length < 2 * 1024 * 1024);
  const original = structuredClone(f.native.checks),
    archived = await staging(f, "archive").run();
  assert.equal(object(archived["verification"])["classification"], "incident_archived");
  assert.equal(archived["capability_created"], false);
  const activated = await staging(f).run();
  assert.equal(object(activated["verification"])["classification"], "authorization_staged");
  assert.equal(activated["capability_created"], false);
  const { capability, pending } = await verified(f);
  assert.equal(pending.semantics, "unverified");
  assert.equal(pending.qualification, "unverified");
  await capability.verify(f.entry, f.head, f.adapters);
  const final = await capability.finalize({ recovery_pending: [pending] }, f.execution);
  assert.equal(rows(final.evidence["recovery_pending"])[0], pending);
  assert.deepEqual(f.native.checks, original);
  assert.deepEqual(rows(f.proof["checks"]), original);
  assert.equal(f.native.run["conclusion"], "failure");
  for (const id of [46464473085, 46467718801]) {
    assert.ok(f.state.calls.filter((event) => event === "run:" + id).length >= 3);
    assert.ok(f.state.calls.includes("attempt:" + id));
    assert.ok(f.state.calls.includes("jobs:" + id));
  }
});

for (const [label, change] of [
  [
    "default branch",
    ({ skipped }) => {
      skipped.run["head_branch"] = "main";
    },
  ],
  [
    "wrong event",
    ({ skipped }) => {
      skipped.run["event"] = "pull_request";
    },
  ],
  [
    "failed run",
    ({ skipped }) => {
      skipped.run["conclusion"] = "failure";
    },
  ],
  [
    "incomplete run",
    ({ skipped }) => {
      skipped.run["status"] = "in_progress";
    },
  ],
  [
    "new attempt",
    ({ skipped }) => {
      skipped.run["run_attempt"] = 2;
    },
  ],
  [
    "foreign head",
    ({ skipped }) => {
      skipped.run["head_sha"] = HEAD;
    },
  ],
  [
    "foreign repository",
    ({ skipped }) => {
      object(skipped.run["repository"])["id"] = 1;
    },
  ],
  [
    "foreign head repository",
    ({ skipped }) => {
      object(skipped.run["head_repository"])["id"] = 1;
    },
  ],
  [
    "wrong workflow",
    ({ skipped }) => {
      skipped.run["workflow_id"] = 1;
    },
  ],
  [
    "different path",
    ({ skipped }) => {
      skipped.run["path"] = ".github/workflows/ci.yml";
    },
  ],
  [
    "attempt drift",
    ({ skipped }) => {
      skipped.attempt["head_branch"] = "another-branch";
    },
  ],
  [
    "failed attempt",
    ({ skipped }) => {
      skipped.attempt["conclusion"] = "failure";
    },
  ],
  [
    "missing job",
    ({ skipped }) => {
      skipped.jobs.pop();
    },
  ],
  [
    "failed job",
    ({ skipped }) => {
      object(skipped.jobs[0])["conclusion"] = "failure";
    },
  ],
  [
    "duplicate job role",
    ({ skipped }) => {
      object(skipped.jobs[0])["name"] = object(skipped.jobs[1])["name"];
    },
  ],
  [
    "executed step",
    ({ skipped }) => {
      object(skipped.jobs[0])["steps"] = [
        { name: "Executed", number: 1, status: "completed", conclusion: "success" },
      ];
    },
  ],
  [
    "job/check mismatch",
    ({ skipped }) => {
      object(skipped.jobs[0])["id"] = 999999999;
    },
  ],
  [
    "failed check",
    ({ f }) => {
      for (const checks of [f.native.checks, rows(f.proof["checks"]).map(object)]) {
        const row = checks.find((entry) => entry["id"] === 142009274476);
        assert.ok(row);
        row["conclusion"] = "failure";
      }
      f.sync();
    },
  ],
  [
    "missing check role",
    ({ f }) => {
      f.native.checks = f.native.checks.filter((row) => row["id"] !== 142009274476);
      f.proof["checks"] = structuredClone(f.native.checks);
      f.sync();
    },
  ],
  [
    "duplicate check role",
    ({ f }) => {
      const row = f.native.checks.find((value) => value["id"] === 142009274476);
      assert.ok(row);
      row["name"] = "docs-protocol / trusted-structural";
      f.proof["checks"] = structuredClone(f.native.checks);
      f.sync();
    },
  ],
  [
    "prior failed check in same run",
    ({ f }) => {
      const row = f.native.checks.find((value) => value["id"] === 142009274476);
      assert.ok(row);
      f.native.checks.push({
        ...row,
        id: 900000000001,
        conclusion: "failure",
        html_url:
          "https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/46464473085/job/900000000001",
      });
      f.proof["checks"] = structuredClone(f.native.checks);
      f.sync();
    },
  ],
] satisfies readonly [string, (value: CapturedOrchestrator) => void][]) {
  void test("non-executing push refuses " + label, async () => {
    const captured = capturedOrchestrator();
    change(captured);
    await assert.rejects(verified(captured.f), (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.doesNotMatch(error.message, /inactive|expired|proof fields/u);
      assert.match(
        error.message,
        /non-default|non-executing|original checks|attempt|role|jobs|job|push|run/u,
      );
      return true;
    });
  });
}
for (const kind of ["run", "attempt", "jobs", "census", "source-head"] as const) {
  void test("final recheck retains non-executing push " + kind + " evidence", async () => {
    const { f, skipped } = capturedOrchestrator(),
      { capability, pending } = await verified(f);
    await capability.verify(f.entry, f.head, f.adapters);
    f.state.during = async (event) => {
      if (event !== "permission") {
        return;
      }
      if (kind === "run") {
        skipped.run["run_attempt"] = 2;
      }
      if (kind === "attempt") {
        skipped.attempt["head_branch"] = "main";
      }
      if (kind === "jobs") {
        object(skipped.jobs[0])["conclusion"] = "failure";
      }
      if (kind === "census") {
        f.native.checks.push({ ...object(f.native.checks[0]), id: 900000000002 });
      }
      if (kind === "source-head") {
        f.state.sourceHead = HEAD;
      }
    };
    await assert.rejects(capability.finalize({ recovery_pending: [pending] }, f.execution));
  });
}
void test("proof alone has a bounded two-MiB budget while authority remains one MiB", async () => {
  const { f } = capturedOrchestrator(),
    archive = staging(f, "archive"),
    tooLarge = Buffer.concat([Buffer.alloc(2 * 1024 * 1024, 0x20), encode(f.proof)]);
  archive.state.candidate = tooLarge;
  archive.state.stagedHead.set(B304_POLICY_PROOF_PATHS.orch, tooLarge);
  await assert.rejects(archive.run(), /bounded|size|large/u);
  f.base.set(AUTHORITY, Buffer.concat([Buffer.alloc(1024 * 1024, 0x20), encode(f.authority)]));
  await assert.rejects(f.owner.prepare(f.input), /bounded|size|large/u);
});

void test("materialized proof files use two MiB while authority and envelope files retain one MiB", () => {
  const directory = mkdtempSync(join(tmpdir(), "b304-policy-input-bounds-")),
    candidate = join(directory, "candidate.json"),
    envelope = join(directory, "envelope.json"),
    cli = fileURLToPath(new URL("./docs-b304-policy-transition.ts", import.meta.url));
  try {
    for (const [mode, candidateSize, envelopeSize, expected] of [
      [
        "archive",
        1024 * 1024 + 1,
        2,
        /closed fields: schema_version source source_files checks executions/u,
      ],
      ["archive", 2 * 1024 * 1024 + 1, 2, /bounded regular materialized input/u],
      ["stage", 1024 * 1024 + 1, 2, /bounded regular materialized input/u],
      ["archive", 2, 1024 * 1024 + 1, /bounded regular materialized input/u],
    ] as const) {
      writeFileSync(candidate, "{}" + " ".repeat(candidateSize - 2));
      writeFileSync(envelope, "{}" + " ".repeat(envelopeSize - 2));
      const result = spawnSync(process.execPath, [cli], {
        cwd: fileURLToPath(new URL("../", import.meta.url)),
        env: {
          PATH: process.env["PATH"],
          DOCS_B304_POLICY_MODE: mode,
          DOCS_B304_POLICY_CANDIDATE_PATH: candidate,
          DOCS_ADMISSION_EXECUTION_PATH: envelope,
        },
        encoding: "utf8",
        timeout: 15000,
        maxBuffer: 1024 * 1024,
      });
      assert.equal(result.error, undefined);
      assert.equal(result.signal, null);
      assert.equal(result.status, 1);
      assert.match(result.stderr, expected);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

void test("Platform uses the shared five-member target through its own closed authority slot", async () => {
  const f = fixture("platform");
  assert.equal(f.providerEvidence, "synthetic-token-to-platform-unit-fixture");
  assert.equal(isB304PolicyTransitionSource(f.entry, f.head), true);
  assert.equal(
    isB304PolicyTransitionSource({ ...f.entry, repository_id: 1319378485 }, f.head),
    false,
  );
  const before = rowFor(parse(f.input.basePolicyBytes), f.id);
  assert.equal(before["desired_cohort_id"], "docs-2026-10-03-stable31");
  assert.equal(f.entry["desired_cohort_id"], "docs-2026-12-03-managed-recovery-v3");
  assert.equal(f.entry["observed_cohort_id"], before["observed_cohort_id"]);
  const { capability, pending } = await verified(f);
  assert.equal(pending.repository_id, 1319378484);
  assert.equal(pending.qualification, "unverified");
  await capability.verify(f.entry, f.head, f.adapters);
  await capability.finalize({ recovery_pending: [pending], failures: [] }, f.execution);
  const archive = staging(fixture("platform"), "archive");
  assert.equal(
    object((await archive.run())["verification"])["classification"],
    "incident_archived",
  );
  const independent = fixture("platform");
  const independentResult = await staging(independent).run();
  assert.equal(object(independentResult["verification"])["classification"], "authorization_staged");
  assert.equal(independentResult["qualification"], "unverified");
  const completed = fixture("platform");
  completeOrchestrator(completed);
  const activation = staging(completed);
  assert.equal(
    object((await activation.run())["verification"])["classification"],
    "authorization_staged",
  );
  const wrong = fixture("platform");
  editAuthority(wrong, (document) => {
    document["runtime"] = document["platform"];
    document["platform"] = null;
  });
  await assert.rejects(wrong.owner.prepare(wrong.input), /fixed authority slot/u);
  const idle = fixture("platform");
  idle.setAuthority({
    schema_version: 1,
    runtime: null,
    token: null,
    ef: null,
    orch: null,
    platform: null,
  });
  assert.equal(await prepareB304PolicyTransition(idle.input), undefined);
  idle.setAuthority({ schema_version: 1, runtime: null, token: null, ef: null, orch: null });
  await assert.rejects(idle.owner.prepare(idle.input), /closed/u);
});

void test("Platform source reader admits managed files and refuses unsupported Nightly before IO", async () => {
  const f = sourceReaderFixture("agent-teams-ai/agent-teams-platform");
  assert.deepEqual(await readB304SourceFile(f.repository, f.path, HEAD, f.read), f.bytes);
  const prior = f.calls.length;
  await assert.rejects(
    readB304SourceFile(f.repository, ".github/workflows/ci-nightly.yml", HEAD, f.read),
  );
  assert.equal(f.calls.length, prior);
});

void test("metadata-only separate operation changes preserve finite staging authority", async () => {
  const f = fixture();
  completeOrchestrator(f);
  const value = staging(f);
  let reads = 0;
  f.state.during = async (event) => {
    if (event === "staging-controller" && ++reads === 2) {
      value.state.operationPull.updated_at = "2026-11-28T21:31:00Z";
      object(value.state.operationPull)["title"] = "Updated review title";
      object(value.state.operationPull)["body"] = "Updated review description";
    }
  };
  const result = await value.run();
  assert.ok(reads >= 2);
  assert.equal(object(result["verification"])["classification"], "authorization_staged");
  assert.equal(result["capability_created"], false);
  assert.equal(value.state.operationPull.updated_at, "2026-11-28T21:31:00Z");
});
const metadataOperationChanges: ReadonlyArray<readonly [string, (pull: PolicyMapping) => void]> = [
  [
    "id",
    (pull) => {
      pull["id"] = Number(pull["id"]) + 1;
    },
  ],
  [
    "number",
    (pull) => {
      pull["number"] = Number(pull["number"]) + 1;
    },
  ],
  [
    "state",
    (pull) => {
      pull["state"] = "closed";
    },
  ],
  [
    "merged",
    (pull) => {
      pull["merged"] = true;
    },
  ],
  [
    "commits",
    (pull) => {
      pull["commits"] = Number(pull["commits"]) + 1;
    },
  ],
  [
    "changed_files",
    (pull) => {
      pull["changed_files"] = 2;
    },
  ],
  [
    "base_sha",
    (pull) => {
      object(pull["base"])["sha"] = HEAD;
    },
  ],
  [
    "head_sha",
    (pull) => {
      object(pull["head"])["sha"] = HEAD;
    },
  ],
  [
    "base_ref",
    (pull) => {
      object(pull["base"])["ref"] = "other";
    },
  ],
  [
    "head_ref",
    (pull) => {
      object(pull["head"])["ref"] = "other";
    },
  ],
  [
    "base_repository_id",
    (pull) => {
      object(object(pull["base"])["repo"])["id"] = 1;
    },
  ],
  [
    "head_repository_id",
    (pull) => {
      object(object(pull["head"])["repo"])["id"] = 1;
    },
  ],
  [
    "base_repository_name",
    (pull) => {
      object(object(pull["base"])["repo"])["full_name"] = "foreign/central";
    },
  ],
  [
    "head_repository_name",
    (pull) => {
      object(object(pull["head"])["repo"])["full_name"] = "foreign/central";
    },
  ],
];
for (const [field, change] of metadataOperationChanges) {
  void test(
    "metadata-only allowance still rejects separate operation " + field + " drift",
    async () => {
      const f = fixture();
      completeOrchestrator(f);
      const value = staging(f);
      let reads = 0;
      f.state.during = async (event) => {
        if (event === "staging-controller" && ++reads === 2) {
          value.state.operationPull.updated_at = "2026-11-28T21:31:00Z";
          change(object(value.state.operationPull));
        }
      };
      await assert.rejects(value.run(), /policy PR|operation|Central repository/u);
      assert.ok(reads >= 2);
    },
  );
}
