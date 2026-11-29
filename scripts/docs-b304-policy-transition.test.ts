import assert from "node:assert/strict";
import test from "node:test";
import {
  B304_POLICY_AUTHORITY_PATH as AUTHORITY,
  B304_POLICY_BOUND_TARGET,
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
  const registry = parse(git(REGISTRY, "14a30449f4dc9736fd680b62aa3ea86567cc10e5"));
  const cohort = rows(registry["cohorts"])
    .map(object)
    .filter((row) => row["cohort_id"] === "docs-2026-11-29-runtime-token-v3");
  const qualification = rows(registry["events"])
    .map(object)
    .filter(
      (row) =>
        row["cohort_id"] === "docs-2026-11-29-runtime-token-v3" && row["state"] === "QUALIFIED",
    );
  assert.deepEqual(cohort, [binding.cohort]);
  assert.deepEqual(qualification, [binding.qualified_event]);
  const f = fixture();
  await assert.rejects(prepareB304PolicyTransition(f.input), /exact source-defined target/u);
  await assert.rejects(createB304PolicyTransitionOwner(null).prepare(f.input), /UNBOUND/u);
});

void test("absent and exactly inert installed authority mint no recovery closure", async () => {
  const f = fixture();
  f.overrides.set(BASE + ":" + AUTHORITY, null);
  assert.equal(await f.owner.prepare(f.input), undefined);
  f.overrides.delete(BASE + ":" + AUTHORITY);
  f.setAuthority({ schema_version: 1, runtime: null, token: null });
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
    Buffer.from('{"schema_version":1,"runtime":null,"runtime":null,"token":null}'),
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

void test("closed routing covers only pending generation3 selections from exact Runtime/Token stable31 sources", () => {
  for (const slot of ["runtime", "token"] as const) {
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
  for (const slot of ["runtime", "token"] as const) {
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
    ["agent-teams-ai/agent-teams-orchestrator", HEAD],
    ["agent-teams-ai/agent-runtime", "main"],
    ["agent-teams-ai/agent-runtime", "0".repeat(40)],
  ] as const) {
    await assert.rejects(readCompleteB304CheckRuns(repo, revision, read));
  }
  assert.equal(calls, 0);
});

function sourceReaderFixture() {
  const repository = "agent-teams-ai/agent-runtime";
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

void test("activation still rejects the existing pending Orchestrator wave", async () => {
  const f = fixture(),
    value = staging(f);
  await assert.rejects(value.run(), /one desired-Cohort wave/u);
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
