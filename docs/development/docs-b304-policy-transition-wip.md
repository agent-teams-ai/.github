# Finite b304 policy transition: WIP design and recovery checkpoint

Status: **incomplete, unvalidated, target UNBOUND**. This branch preserves work
while the execution environment is unavailable. It does not activate a grant,
select a cohort, qualify a consumer, change a required check or change protection.

Base: `57e3f5b91a9a0699b50d3553009b13112e0b1823`;
tree: `586d97334afc6bdd7854f14ce08089f6a71851c1`.

This document reconstructs the accepted design and current work status from the
retained review record. It is not a byte-identical copy of the original local
plan. The following source checkpoint is intended, unvalidated source recovered
from tool-result readings; two Session interface opening lines were reconstructed
from author intent where consecutive readings left a boundary gap.

## Purpose and scope

The immutable `b30455e32cf5d54ade6d8301637701347e4ce57c` Docs runner
rejects a complete Central policy containing generation 3 qualification
coordinates before it can validate an admitted generation 2 consumer.
The current reviewed schema accepts that policy. This is a source parser
incompatibility. Native and security failures remain separate real failures.

The finite owner may cover only:

| Slot | Repository | Repository ID |
| --- | --- | --- |
| Runtime | `agent-teams-ai/agent-runtime` | `1314129620` |
| Token | `agent-teams-ai/agent-teams-token` | `1348461381` |

It may permit only the exact selection of one source-bound, genuinely published
and QUALIFIED generation 3 cohort from `docs-2026-10-03-stable31`. Runtime must
finish ordinary adoption and observation before Token selection. No canary,
qualification, observation, native or semantic success is produced by the
incident owner. Its only source result is `recovery_pending` with both semantics
and qualification `unverified`.

The production target constant remains `null`. No CLI argument, environment
variable, candidate JSON, PR body or wildcard may supply the production target.
A later reviewed source change must bind the complete immutable cohort record
and its exact QUALIFIED event. Those fields are not yet known and are not invented
in this checkpoint.

## Accepted semantic contract

A closed authority document contains `schema_version: 1` and exactly two slots,
`runtime` and `token`, initially null. Each slot is single use:
null to active to revoked; at most one slot may be active. The active interval
is bounded to at most seven days, with actual monotonic clock checks.

A record binds all of the following:

- Exact Central repository identity, operation PR number and numeric ID,
  head ref, actual current base/head execution and exact one-file policy diff.
- Exact before/after policy Git blobs, current qualified registry and exceptions
  blobs, and the complete target record and QUALIFIED event.
- Exact source repository ID/name, current default-branch head and tree, and
  immutable b304 runner.
- Installed immutable proof and verifier coordinates: revision, fixed path and
  Git blob. Their revisions must be actual ancestors of the current Central base.
- An exact owner decision comment on that operation PR, exact actor ID/login,
  canonical decision body digest, and fresh independent admin permission.

Only these four fields may change on one admitted, active consumer row:

| Field | Before | After |
| --- | --- | --- |
| `cohort_binding_status` | `bound` | `rollout_pending` |
| `desired_cohort_id` | stable31 | exact source-bound target |
| `desired_cohort_generation` | `2` | `3` |
| `v3_qualification_coordinates` | exact generation 2 tuple | exact generation 3 tuple |

The exact generation 2 tuple is profile 3, cohort 2, managed state 2,
receipt 3, execution envelope 1, evidence class
`cohort-v2-supporting-canary`. The exact generation 3 tuple is profile 4,
cohort 3, managed state 3, receipt 1, execution envelope 1, evidence class
`cohort-v3-supporting-canary`. No unrelated row or header may change.

Token activation additionally requires Runtime's slot to be revoked and
Runtime's actual policy row to be bound, desired and observed generation 3,
with the same target cohort, record digest and QUALIFIED event digest.
Revocation alone is insufficient.

The full ordinary schema, lifecycle, append-only registry, current scope,
admission history, wave and controller owners remain in force. Current
Orchestrator desired intent is not changed by this work. Disposable official
consumer preparation after a real target is qualified can precede live policy
selection; it does not bypass the ordinary wave requirement for that selection.

## Source proof and parser boundary

Retain the complete source check census, exact current source head/tree,
unchanged admitted caller/integration/managed-state preimages, actual original
run and current attempt, all original attempt jobs and complete failed-job logs.
Provider observations must be re-read rather than trusted because they appear
in candidate JSON.

Each execution binds its original Central controller snapshot, complete before
policy and registry bytes, and exact b304 schemas:

- Policy schema blob: `d45b368c2967f6347236b978971c6c0545f60b10`.
- Registry schema blob: `99ead31926964965e9061d5f3097f1beef1c31e8`.

Run the unchanged schema reproduction helper against those exact inputs, retain
the complete actual Ajv error arrays, and match the entire canonical policy
rejection text in the original authorize log exactly once. The log must also
bind source head, controller snapshot and b304 workflow revision. A registry
schema diagnostic is not represented as a step that actually ran after an
earlier policy rejection.

The finite allowed policy error family is derived from the actual complete
before policy: the generation 3 desired-generation constant and five changed
qualification-coordinate constants, plus the exact observed-generation
const/type/oneOf errors for rows whose observed generation is 3. The complete
Ajv replay still binds schema paths, params, messages, ordering and multiplicity.
The observed-generation additions are exactly the unique const/type/oneOf
errors at `/repositories/<row>/observed_cohort_generation` for actual value 3;
all other paths and error families are refused. The unchanged execution-envelope
coordinate 1 creates no exception. It is not a broad error-string exemption.

The archived failed-run policy must equal the real operation's complete before
policy. The run's original registry must be an unchanged ancestor prefix of the
current registry. Old six-error captures cannot authorize a later policy after
Orchestrator or Runtime becomes observed generation 3. Fresh actual execution
proof is mandatory then.

### Bounded two-execution refinement under review

The retained Runtime census contains two decisive failed executions at
`9655a4d5ccd97f1dee823fe7bc1660f72a58648c`:

| Slot | Run/attempt | Event/path | Complete jobs |
| --- | --- | --- | --- |
| Dedicated push | `46083506664/1` | push / `.github/workflows/docs-protocol.yml` | 4 Docs jobs |
| Runtime Nightly | `46128053311/1` | schedule / `.github/workflows/ci-nightly.yml` | 28 jobs |

Nightly includes four Docs jobs, 23 successful native jobs and an intentionally
skipped native `runtime / foundation / pr` job. The unchanged
`verifyLegacyFailureJobs` helper requires exactly four Docs jobs. First verify
and retain the complete 28-job census, then partition the exact four named Docs
roles under the fixed caller namespace for that unchanged helper. Never drop
the other jobs or infer all-native success from a subset.

Current Nightly wrapper blob:
`ea7fa6a3534a54755f76a627d9361e9bfb1400d9`. Its `jobs.docs-protocol.uses`
pins the immutable b304 reusable workflow. Bind the actual caller bytes at the
actual source head in addition to the existing three managed preimages.

The proposed proof shape has closed `executions` fields `dedicated_push` and
`runtime_nightly`, not a general array. The push slot is mandatory; the Nightly
slot must be null for Token. Runtime must supply it when its complete census
contains that execution. At most two slots, no third or unknown decisive
execution, and no uncovered check are permitted. Discover executions from all four
exact `docs-protocol /` role names, including failed `trusted-authorize` without
an aggregate. A wrong app, malformed identity or unmatched Docs role is rejected.
Each slot has independent
original controller inputs, run, current attempt, complete jobs, exact parser
arrays and three full failed-role log digests. Current Token has one dedicated
push, `46083512955/1`, at `42c88484f5d97335c0ebac0624d3f53583768d93`.

Run IDs, source heads and future parser arrays are evidence, not permanently
hardcoded acceptance values. Closed path/event and supported caller rules remain
finite. The current partial source has the older one-execution representation
and correctly refuses the two-execution Runtime census. The direction and these bounded freshness/census amendments have received root
and independent critique approval. They remain a design checkpoint, not
implemented or qualified evidence.

## Reuse and private closure

Reuse the unchanged owner at `scripts/docs-legacy-admission-recovery.mjs`,
blob `e35fa1a316a447d10a8f5c2b8734eff474863f85`, for canonical Git blob and
content digests, qualified target projection, exact four-job failure validation
and real Ajv schema reproduction.

Extract the existing ordinary admission read-only adapters literally into an
exported factory. Preserve aliases, override cleanup and errors. Add only a
narrow complete-census adapter and exact source-commit reader. Do not copy or
replace the frozen kernel, introduce a new authority registry or generalize the
recovery framework.

The prepared recovery is a private closure minted only after exact base checks.
It returns the identical frozen pending object on both verification passes.
Finalization consumes the closure before awaiting or validating; any failed
finalization stays consumed. Verification or finalization after finalizing is
rejected. Require two equal full source/owner observations and final controller,
authority, owner, clock and source checks after asynchronous reads.

The original report retains the identical pending object and all unrelated
failures. A filtered view exists only for the legacy reconciliation owner. It
must not be substituted for the original report or converted to success.

Known finalization correction still pending in the recovered source: re-read
the consumer default head, full current check census and every accepted run's
normal endpoint projection after the last mutable owner/controller reads.
A source advance or a current run-attempt change must reject even if a rerun has
not yet created a new check. This also closes the failed-authorize/no-aggregate
gap in the complete census.

## Planned source changes and limits

Production ownership:

- `scripts/docs-b304-policy-types.ts`: strict TypeScript contract.
- `scripts/docs-b304-policy-transition.ts`: one finite responsibility; cohesive
  private helper files may be used if actual strict function/file limits require.
- Existing admission controller/cohort owners: narrow initial/final callback
  hooks and literal shared IO extraction only.
- Existing admission evidence workflow: exact one-file archive/stage modes,
  base-owned execution, existing materialization and source protection.
- Inert two-null-slot authority; strict tooling, formatter/lint inventory and
  focused documentation.

Test ownership is independent: `scripts/docs-b304-policy-transition.test.ts`,
`scripts/docs-b304-policy-fixtures.ts` and
`scripts/fixtures/docs-b304-policy-transition/**`. Real provider captures remain
immutable and labeled. Synthetic future operations and target bindings are
explicitly synthetic and do not claim hosted qualification.

Approved planning estimate, before actual final diff measurement: 660-955 new
production lines and 650-1000 test lines for the incident owner/hooks, about 150
literally moved IO lines; a later finite source-delivery adapter was estimated
separately at 200-400 production and 180-350 test lines. The two-slot refinement
is provisionally estimated at another 80-130 production and 140-210 test lines.
These are estimates, not a quota or permission to duplicate the old kernel.

Complexity: 3/5, primarily asynchronous evidence and authority freshness.
Design confidence: 4/5 after two independent rounds, with the two-slot
refinement approved subject to the explicit freshness and complete-census
amendments above. Implementation confidence: 1/5 until the
incomplete source is completed, run under the required toolchain and
independently reviewed. Reliability must be established by meaningful adverse
tests and ordinary gates; it is not established by this checkpoint.

Review questions:

1. Does every actual decisive source execution have one exact proof, with no
   dropped census entry, replayed policy, fabricated attempt or native waiver?
2. Can any asynchronous owner/base/source change, duplicate call, substituted
   pending object or failed finalization yield an executable recovery result?

## Delivery and failure closure

The earlier accepted composite source route runs both ordinary source owners
against one complete snapshot with `Promise.allSettled`, retaining both refusals.
A future finite source successor must qualify its actual canonical source,
source evidence and publish check; pass one positive and two owner-specific
negative canaries; and preserve unrelated required contexts.

After a genuine immutable source lock, add the successor check beside both
predecessors. Demonstrate required negative rejection at the exact canary head.
Only then exchange the two predecessor checks for the successor, deliver by
ordinary merge, and verify actual-main native success. Restore both predecessor
contexts before removing the temporary successor. Never use a bypass.

If delivery fails or a protection write outcome is uncertain, re-read the full
actual protection state. If only the successor remains, restore both
predecessors without waiting for main success, verify restoration, then remove
the successor. Unknown or partial state requires observation and reconciliation,
not a blind PUT. Do not unlock, replace or delete an immutable source ref.
Any source rollback is an ordinary reviewed PR.

The historical V7 accepted source is
`5ef0d779e5d207a5f027a85e0ae2fd93ca5d7902`; this checkpoint does not reactivate
its expired grant. Current Central #447 delivery and predecessor restoration
were independently observed. Existing main bypass fields are not asserted
absent and are not used by this work. The active Orchestrator wave still gates
live selection.

## Retained review identifiers

The accepted local review artifacts had these SHA-256 identities:

| Artifact | SHA-256 |
| --- | --- |
| Original design plan | `7e6022231afa877d569e77cebbc06babef885f77c41ade9b074e223c2509bd1d` |
| Original selection design JSON | `716409c34ffe4dccfd87f64df2f40dd317bd51ad71776935eb856498bcf23094` |
| Round 1 semantic refinement Markdown | `3bf6e7785a23e8106789d56052a1252dbf23d7c65326e45c7bd8793148680943` |
| Round 1 semantic refinement JSON | `22e691bc8499d2eaf4add4a4247fd600d1eda9edd8a8ba8b513181cc9c8d4924` |
| Round 2 reuse design | `f528cdaaf00e5a2ea8368885a8c8ca7e4026a3b2cefdb5787980b82cfdea8d86` |
| Independent Round 2 review | `5bf0867a4c71cb9a8ab09ee77e437381bab593ba50efef5b75cd6602364bed97` |

These identify the retained reviews; they are not digests of this reconstructed
document. Round 1 approved the bounded semantic/authority contract. Round 2
approved narrow reuse subject to the stated closure, IO, freshness and serial
guards. Neither approval substitutes for implementation review.

## Work remaining at this checkpoint

Complete proof/session separation for a real archive envelope, staging,
factory/CLI/readers, all narrow hooks and inventories. Apply the reviewed bounded
two-slot proof contract and final source/census freshness correction. Complete
positive and adverse fixtures without relabeling synthetic evidence. Reconcile
against a real Git checkout, run required strict/native gates when an execution
environment is available, and obtain independent final source review.

Then wait for the actual compatible producer release and new QUALIFIED cohort
before binding any target. No executable cohort transition, consumer adoption,
hosted qualification or end-to-end success is claimed by this branch.
