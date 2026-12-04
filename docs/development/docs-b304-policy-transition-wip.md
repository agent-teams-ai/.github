# Finite b304 policy transition: design and delivery checkpoint

Status: **local common-five rebind candidate; S20 source delivery and fleet repair pending**.

The current candidate uses the one genuine QUALIFIED
`docs-2026-12-03-managed-recovery-v3` record/event on actual Central main
`4c83c7027499226cbc4607232c90b64c24f1414b` (PR #535), shared by exactly Runtime,
Token, EF, ORCH and Platform. Record digest is
`sha256:dfcfdfb372460ef30c42a817eb7a3b16a0d0e7fcb13084744dbb839663d07c72`;
QUALIFIED event digest is
`sha256:2a75dde946ddb535814b92f71ae046965c773d05193a68b74418d1963d5ca77f`.
All five authority slots remain null. ORCH's original pending-v3 source guard
and one-field retarget are retained; the other four slots keep stable31 selection.
One-active-slot, Runtime-before-Token, freshness, native evidence and the wave
and ordinary consumer gates remain mandatory. Source S20 is not yet qualified
or installed, and actual fleet selection/observation remains pending.

The earlier two-/three-/four-slot designs, stable37 and ORCH v5/v6 target
sections below are historical checkpoints, superseded by the current common
binding. Their recorded source preparations and Dec1 provider evidence retain
their original identities and timestamps; none is re-labelled as common-cohort
source qualification, selection or consumer adoption.

## Historical design and delivery checkpoints

The unbound implementation at `b6222fe7edd972354d97d2d4be291ef0dd007112`
passed its hosted native and Node 24 suites. This integration preserves that
owner, staging, IO and controller/workflow implementation and binds the
complete qualified targets described below. The final binding and integration
still require their own native gates, independent review and finite source
delivery. All four candidate authority slots remain null; this source change does
not activate a grant, select a cohort or establish consumer success.

Original implementation base: `57e3f5b91a9a0699b50d3553009b13112e0b1823`;
tree: `586d97334afc6bdd7854f14ce08089f6a71851c1`.
Binding integration base: `14a30449f4dc9736fd680b62aa3ea86567cc10e5`;
tree: `a07e51c4568f0c3fce7801cce9cc2801c2d1225e`.

This document retains the accepted design and recovery history. It is not a
byte-identical copy of the original local plan. The earlier unbound checkpoint
was reconstructed after an execution-environment outage, including two Session
interface opening lines from retained author intent. Its later validation does
not substitute for the final bound-source checks.

## Purpose and scope

The immutable `b30455e32cf5d54ade6d8301637701347e4ce57c` Docs runner
rejects a complete Central policy containing generation 3 qualification
coordinates before it can validate an admitted generation 2 consumer.
The current reviewed schema accepts that policy. This is a source parser
incompatibility. Native and security failures remain separate real failures.

The finite owner may cover only:

| Slot    | Repository                         | Repository ID |
| ------- | ---------------------------------- | ------------- |
| Runtime | `agent-teams-ai/agent-runtime`     | `1314129620`  |
| Token   | `agent-teams-ai/agent-teams-token` | `1348461381`  |

It may permit only the exact selection of one source-bound, genuinely published
and QUALIFIED generation 3 cohort from `docs-2026-10-03-stable31`. Runtime must
finish ordinary adoption and observation before Token selection. No canary,
qualification, observation, native or semantic success is produced by the
incident owner. Its only source result is `recovery_pending` with both semantics
and qualification `unverified`.

The production target is the complete immutable record
`docs-2026-11-29-runtime-token-v3` and its exact QUALIFIED event from
[Central PR #489](https://github.com/agent-teams-ai/.github/pull/489), copied from
registry blob `66601bb84c13ceedac731123ded4acd17e665924` at the protected
integration base above. The record digest is
`sha256:624908f348b5a8f543e748e9368407a2ef4958a5b74daf78b8a8b6b6899b9d9f`;
the QUALIFIED event digest is
`sha256:0953ffa4645af716eb8a5cecc0309c8115c73eb9518701ae4f9e3c1e94228059`.
The actual full B validation was
[run 46216110412, attempt 1](https://github.com/agent-teams-ai/.github/actions/runs/46216110412/attempts/1)
at `7e97f6606e3db72b93cd5d68f99cbc1f1f0dfef9`. This is cohort
qualification, not consumer execution or a source-delivery grant.

No CLI argument, environment variable, candidate JSON, PR body or wildcard may
supply the production target. The production owner retains its private copy of
the source-defined record/event pair. Its regression case compares the complete
pair against that immutable qualified registry, rejects the synthetic head
target and retains the explicit null-owner refusal.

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

| Field                          | Before                   | After                     |
| ------------------------------ | ------------------------ | ------------------------- |
| `cohort_binding_status`        | `bound`                  | `rollout_pending`         |
| `desired_cohort_id`            | stable31                 | exact source-bound target |
| `desired_cohort_generation`    | `2`                      | `3`                       |
| `v3_qualification_coordinates` | exact generation 2 tuple | exact generation 3 tuple  |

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

### Reviewed bounded two-execution contract

The retained Runtime census contains two decisive failed executions at
`9655a4d5ccd97f1dee823fe7bc1660f72a58648c`:

| Slot            | Run/attempt     | Event/path                                    | Complete jobs |
| --------------- | --------------- | --------------------------------------------- | ------------- |
| Dedicated push  | `46083506664/1` | push / `.github/workflows/docs-protocol.yml`  | 4 Docs jobs   |
| Runtime Nightly | `46128053311/1` | schedule / `.github/workflows/ci-nightly.yml` | 28 jobs       |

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
finite. The first recovered source commit had the older one-execution representation
and correctly refused the two-execution Runtime census. The current source
implements the reviewed two-slot representation. The direction and these bounded freshness/census amendments have received root
and independent critique approval. The implementation remains a candidate;
those approvals do not establish hosted source or consumer qualification.

Operational readiness is time-sensitive: the exact retained Nightly wrapper
has cron `17 1 * * *` UTC. Another scheduled execution on the unchanged Runtime
source head creates a third distinct Docs execution, which the current closed
two-slot owner must reject. Before final target binding, source qualification
and archive publication, capture a fresh complete check census, each current
run/attempt and the whole current before policy. If that census contains a
third execution, a bounded amendment covering the actual observed census must
receive independent review before qualification. Do not discard an older run,
turn the slots into a hidden unbounded list, reuse old parser inputs or waive an
uncovered check. This source candidate retains the limit of two.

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

The current implementation applies the finalization correction identified
during independent review: re-read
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

The previously validated unbound checkpoint had these physical source sizes
after the required owner formatter:

| Owned responsibility                          | Physical lines |
| --------------------------------------------- | -------------: |
| Constants and primitive decoders              |            204 |
| Authority, selection and source-bound session |            420 |
| Full execution/source/parser proof            |            594 |
| Private recovery lifetime                     |            110 |
| Exact archive, activation and revocation      |            458 |
| Production IO and CLI                         |            184 |
| Typed contract                                |            161 |
| Main focused tests                            |          1,097 |
| Fixture builder                               |            799 |

At that checkpoint the owner totaled 1,970 lines plus 161 contract lines;
tests and their fixture builder totaled 1,896 lines. The final binding adds the
complete immutable target data and its production-boundary regression case. These counts include normal formatting and blank
lines. The existing-owner hook deltas, metadata and 16 immutable compressed
provider captures are separate. The ordinary adapter's original 4,049-character
literal, including alias and override cleanup, was mechanically moved into an
exported factory; it is inherited IO, not a second implementation.

The initial 660-955 production / 650-1,000 test estimate, followed by an
80-130 / 140-210 two-slot allowance, understated the delivered physical size.
The main source was 1,082 lines before canonical formatting. The additional
burden is explicit original-run/attempt coverage for two executions, exact
full-line parser proof, current run-attempt freshness, complete-tree staging and
regular Git-blob IO. The later finite source-delivery adapter remains separate,
originally estimated at 200-400 production / 180-350 test lines; it has not been
silently added to this owner. No line-count target is used to justify compressed
formatting or weakened checks.

The production file has one finite policy responsibility. Its sections reuse
one parser/coordinate owner, one source-proof pipeline and one staged-selection
validator. Frozen legacy job/schema/digest/target helpers remain authoritative.
Independent preliminary review found no reason to introduce another framework;
one repeated pure authority-shape validation of at most two records was noted
as nonblocking. The immutable source packet still needs independent final
review; this observation is not final source approval.

The production Git source readers accept a read-only test port with the same
default GitHub adapter. Focused tests execute their actual commit/tree/blob
validation, including symlink, duplicate path, truncated tree, size/hash drift,
and unauthorized repository/ref/path refusals before IO. The normal admission
dispatch tests also retain the original bound-generation-2 legacy route and
refuse generation-3 failure at both verification passes without falling back.

Current owner-facing ratings (1-10, higher complexity means more burden):
function fit 8, quality 7, reliability 7, scope fit 9, complexity 7; confidence 7.
The complete census, exact immutable inputs and fail-closed lifecycle support
reliability. Sequential provider observations, API availability and the larger
review surface remain costs. Actual strict typecheck passed with 32 selected
entries. The continued candidate adds actual admission-dispatch coverage and
three direct source-reader boundary cases; their focused results and the complete
Node 24/26 runs are recorded separately against the final source bytes. The
ordinary native gates and final source review remain distinct requirements. These ratings estimate the bounded design; they do not assert
consumer adoption, source qualification or end-to-end success.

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

| Artifact                             | SHA-256                                                            |
| ------------------------------------ | ------------------------------------------------------------------ |
| Original design plan                 | `7e6022231afa877d569e77cebbc06babef885f77c41ade9b074e223c2509bd1d` |
| Original selection design JSON       | `716409c34ffe4dccfd87f64df2f40dd317bd51ad71776935eb856498bcf23094` |
| Round 1 semantic refinement Markdown | `3bf6e7785a23e8106789d56052a1252dbf23d7c65326e45c7bd8793148680943` |
| Round 1 semantic refinement JSON     | `22e691bc8499d2eaf4add4a4247fd600d1eda9edd8a8ba8b513181cc9c8d4924` |
| Round 2 reuse design                 | `f528cdaaf00e5a2ea8368885a8c8ca7e4026a3b2cefdb5787980b82cfdea8d86` |
| Independent Round 2 review           | `5bf0867a4c71cb9a8ab09ee77e437381bab593ba50efef5b75cd6602364bed97` |

These identify the retained reviews; they are not digests of this reconstructed
document. Round 1 approved the bounded semantic/authority contract. Round 2
approved narrow reuse subject to the stated closure, IO, freshness and serial
guards. Neither approval substitutes for implementation review.

## Work remaining at this checkpoint

Run the ordinary native and Node 24 gates and independent review on the final
bound integration. The complete targets are now source-defined; all four candidate
authority slots remain null. There are no active grants or archived operational
proof files in this source change.

Qualify the exact finite composite source successor, install its immutable
source controls, perform the positive and two rejecting canaries, and follow
the restoration sequence above. Live selection still requires the ordinary
wave gate and fresh per-execution proof of the exact before policy. Do not
merge another Central change during disposable consumer lifecycle cycles that
bind the current protected-main authority. A later main advance requires a
fresh truthful binding and run; it cannot be ignored.

Source delivery, actual Runtime and Token upgrade/rollback/repeat, ordinary
consumer CI, and observed policy advancement remain separate obligations.
Neither cohort qualification nor this source binding establishes end-to-end
consumer completion.

## EF candidate amendment (2026-11-29)

This amendment adds only the literal `ef` slot for
`agent-teams-ai/extension-foundation` (`1333298097`) to the same finite owner.
The closed authority becomes exactly `schema_version`, `runtime`, `token`
and `ef`; all three slots are initially null. The existing single-use
null-to-active-to-revoked lifecycle and at-most-one-active rule cover all three.
Any fourth repository or slot remains outside this contract.

`B304_POLICY_BOUND_TARGET` retains the complete Runtime/Token target qualified
and delivered by #489 and bound in `a279690c`; its record/event and package
identities are unchanged by this amendment.
`B304_POLICY_EF_BOUND_TARGET` separately embeds the complete immutable
`docs-2026-11-28-stable36` record and its actual QUALIFIED event:

- Record: `sha256:d9bdd022e9f4b6c79aeb013d268c9e1f94fabfcd479f4dea8bd2d0d2b2f0829b`.
- QUALIFIED event: `sha256:8af7562e928b0ea7d08a1fdcc996d5bedd94f9d56bb092db3ce88b5e7559d92e`.

The EF target is an inline source constant in the existing strict owner.
The production factory retains its existing Runtime/Token target argument and
takes no EF target, repository map, callback, environment or CLI override.
A source binding does not install authority, admit EF, prove consumer semantics
or qualify an adoption. Existing source records and actual provider evidence
remain separately verified.

The Runtime-to-Token serial guard is unchanged. EF does not wait for that
separate sequence, but the shared authority rejects another active slot and
ordinary governance still enforces the current rollout wave. In particular,
this amendment does not close or waive the pending Orchestrator rollout,
replace its selected target, or authorize a second incompatible pending wave.

EF supports exactly the dedicated `push` Docs execution; its
`runtime_nightly` slot must be null. The complete current source head/tree,
check census, original run/attempt, jobs, caller and managed preimages, parser
replay and full failed-role logs remain mandatory. The one EF archive path is
`governance/evidence/docs-b304-policy-transition/ef.json`; only a new regular
proof file may use that mode. Modification, rename, an alternative filename or
mixing the proof with policy selection is rejected by the existing materializer
before candidate bytes are read. The unchanged trusted-base controller verifies
the inert candidate bytes; workflow routing is not source or grant admission.

The retained Runtime/Token captures and the two-execution limit above remain
historical evidence with their existing freshness requirements. No old capture
is relabeled as EF evidence or as proof of the later complete before policy.
At the EF integration checkpoint the authority contained three null slots.
No operational proof was published by that amendment; the later ORCH section
below adds one further inert slot.

The same four TypeScript owner/contract/fixture/test paths remain selected:
32 strict entries and 54 maintained lint files. The workflow host and its
localized existing JavaScript fixture are described in the
[quality route](../engineering-quality.md#finite-b304-policy-selection-candidate).
Focused checks, independent review and full native qualification must bind the
combined amended source. Earlier successful runs on `b6222fe7` remain results
for those earlier bytes. The earlier EF-only candidate `c717dc1b` passed the complete native
preparation on Node 24.21.0 and 26.11.1 in original run `46215883280/1`: each
lane passed 5,996 current and 9 frozen tests without failures, skips or
cancellations. Those results do not qualify this later combined binding.
Its own focused and full native results remain pending at this source checkpoint. The protected composite source transition,
immutable controls, canaries, ordinary merge and predecessor restoration remain
the separate delivery route above.

## ORCH pending-retarget amendment (2026-11-29; superseded v5 proposal)

**Historical only:** the v5 record/event, digests and desired target described in this section were superseded by the actually QUALIFIED `docs-2026-11-29-orchestrator-v6` binding. The v6 checkpoint below is also historical and is now superseded by the common-five binding at the top of this document. This section preserves the prior reasoning, not an executable selection or current authorization. All four authority slots remain null pending the separately qualified V14 source transition and wave/consumer admission.

The fourth and final literal slot is `orch`, repository
`agent-teams-ai/agent-teams-orchestrator` (`1310245598`). The existing Runtime,
Token and EF four-field stable31 selection grammar is unchanged. ORCH has one
separate grammar: its admitted, active consumer row must already be
`rollout_pending`, with desired `docs-2026-11-27-orchestrator-v3`, desired
generation 3, the exact profile4/cohort3/state3/receipt1/envelope1 coordinates,
and observed stable31 generation 2 served by the immutable b304 controller.
The sole permitted policy change is `desired_cohort_id` to
`docs-2026-11-29-orchestrator-v5`. The complete observed record, packages,
caller, evidence, status, generations, coordinates, other rows, header and
inventory remain unchanged. This is not observation closure or cancellation.

The same finite owner embeds the complete original v5 record and QUALIFIED
event from PR #490 candidate B `17445989afc7f4a9908916a9a2416802311bc8f1`:

- Record: `sha256:c60691e6290f3c381625f6e21e0ad7b6e7250c381f57817067b6c3057381f7fe`.
- QUALIFIED event: `sha256:df84273d4017f164fca329a480564ee5744a05d6d2c2963a3965e4bcc434ab04`.
- Managed closure: `sha256:9f6614c8e0402b400053af5cb46c422ff237962994b6bcadc58021367d2a806a`.

This static binding is inert while the exact record and event are absent from
the live operation base. The unchanged complete-registry predicate is required
for archive, activation and selection. A qualified candidate or head-supplied
registry cannot substitute for that base. The factory accepts no ORCH target,
repository list, callback, environment or CLI override.

The route addresses an observed cycle. ORCH's current default-branch b304 job
rejects the generation3 pending row before consumer code. Changing only its
caller pin fails the stable31 workflow-authority contract. The earlier v3
controller `997f24396598f93cf1b03bb26436a5ec7686ddef` also computes a different
runtime-closure digest for the actual generated M7957 source because its
receipt verifier uses locale ordering; the qualified v5 controller
`8d8f541470be450ec850f31599749b30197bcf37` uses the accepted ordinal repair.
The ordinary admission route requires current consumer evidence and the
selected cohort's explicit upgrade edge, so it does not grant this pending
retarget automatically. These source diagnostics are not hosted consumer
success or a new policy grant.

Only `governance/evidence/docs-b304-policy-transition/orch.json` is routed as a
new regular ORCH archive. Its dedicated push must retain the exact source
head/tree, unchanged admitted managed preimages, full check census, original
run/attempt/jobs and complete parser-rejection logs. ORCH has no Runtime Nightly
proof slot. Archive creation, one-time activation, exact operation PR/base and
source bindings, a verified current owner/admin decision, seven-day maximum,
final live rereads, failure retention and restrictive revocation use the
existing kernel unchanged. At most one of the four slots may be active.

Runtime must still complete observation before Token. ORCH remains one pending
wave until its real v5 adoption, ordinary default-branch Docs/native success and
ordinary observed closure. EF retains the same ordinary pending-wave gate;
adding ORCH does not waive it. Code installation contains all four null slots
and no operational archive. Real source delivery, registry acceptance, proof,
authorization, consumer adoption and observed closure are separate steps.

The ORCH unit fixture is explicitly a synthetic transformation of the retained
Token capture, paired with the genuine source-bound v5 record/event and exact
pending ORCH policy row. It is not ORCH provider evidence; retained capture
bytes remain immutable. Tests cover the one-field positive, all-four-null
installation, rejected old three-slot shape, wrong before state and observed
identity, extra-field and unrelated changes, wrong/unqualified/base-absent
targets, exact archive/source bindings, serial and single-active limits,
expiration, one-time use and current-head drift. The same four TypeScript
entries and localized existing workflow fixture remain within the existing
strict, stock lint, format and owning test routes. Prior e2a native successes
(5,996 current plus 9 frozen tests per Node lane) do not qualify these new bytes.

## Isolated current target preparation (2026-11-29 UTC)

**Historical v6 checkpoint, superseded by the common-five candidate above.**

This source-only continuation derives the retained 35-path PR #486 candidate at
`9fe56c877016fa797c1979173d89c21ff4895fad` onto observed Central main
`b83d72c9bf53226700e40af6a167672602390c7c`. The original PR branch and
its publisher ownership remain unchanged. The current policy 3.2 source support
and all existing cohort records/events are preserved. The only source target
changes are the complete genuine EF stable37 and Orchestrator v6 bindings;
Runtime/Token bindings and historical fixture evidence remain unchanged.

EF uses the exact `docs-2026-11-29-stable37` record and QUALIFIED event already
delivered through Central #495 at b83d72c9. Orchestrator uses
`docs-2026-11-29-orchestrator-v6` from actual PR #497 B
`67e39ebaef7711f46782975fe043c7087b459d36`; its original A1 trusted run is
`46319249200/1`. A published B proposal is not protected-main delivery. The
existing validator still requires the complete genuine target record/event in
the actual live operation base before any selection.

The separate EF and Orchestrator unit fixtures use their exact registry source
revisions and explicitly synthetic clocks after the corresponding real
qualification events. Historical Runtime/Token fixture sources, clocks, raw
provider captures and source-bound target remain unchanged. All four authority
slots in `governance/docs-b304-policy-transition.json` remain null.

Protected source delivery requires a new finite V14 derived from the corrected
immutable cc2c22a6 source, retaining its independent finite-only source grant.
Its exact new PR/head/base/tree, source publication, source lock and original
qualification runs are not established by this source-only preparation. The
retained V13 lock/ref and PR #486 are not repointed. Actual source delivery,
proof archival, finite authorization, pending selection and consumer A/B/C
remain separate steps of the existing route. Earlier counts and executions
above are retained historical evidence, not execution results for this tuple.
