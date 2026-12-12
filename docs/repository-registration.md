# Registering an individually observed repository

The organization distinguishes a complete dated inventory, historical
qualification, a current individual registration and demonstrated conformance.
They are different claims. A newly discovered repository must not disappear
while maintainers wait for another complete inventory observation, and one
repository API response must not be presented as a new complete census.

The [registration supplement](../governance/repository-registration-supplements.json)
is the single authority for individually observed **pending** registrations that
have not yet entered the complete historical authorities, and the full-FMS
obligations retained when those registrations enter the complete inventory. Its
[strict schema](../governance/repository-registration-supplements.schema.json)
permits pending registrations only for active, organization-owned original repositories, an explicit owner,
dated repository metadata, immutable source observations, mandatory full FMS and
unqualified/pending axes. It has no positive qualification or exemption mode.

The canonical reader is `loadRepositoryRegistrationScope` in
[`scripts/repository-registration.ts`](../scripts/repository-registration.ts).
The retained `scripts/governance-policy.mjs` entrypoint binds its existing
historical semantic validators through narrow callbacks and re-exports the
same API. The typed reader and the legacy validators share one strict
[`schema validator`](../scripts/governance-schema.ts).
`pnpm governance:validate` and the existing live inventory observer use that same
reader. It validates the unchanged historical authorities first, rejects
identity collisions and stale basis revisions, then reconciles the pending
inventory and Docs identities together. The live observer compares the union
against its independent organization observation. It still requires the
dedicated credential, complete-private-visibility assertion and stable two-pass
pagination; an individual registration does not satisfy any of those gates.

## Historical authorities stay historical

The complete
[inventory](../governance/organization-repository-inventory.json), dated
[executable-specification ledger](../governance/executable-spec-qualification.json)
and [Docs policy](../governance/docs-protocol-policy-v2.json) retain their existing
observation coordinates and counts. A supplement binds their exact revisions;
it does not mutate their dates, refresh unrelated repository metadata or imply
that all private repositories are visible. The frozen stable3 policy and
published FMS versions remain byte-immutable.

The combined registration view is a reconciliation input, not another complete
inventory document. Existing historical qualification, exceptions, Docs Cohort
lifecycle and hosted admission verification remain owned by their existing
authorities. A pending row cannot silently grant an admitted consumer, a
qualified executable specification, remote enforcement or an SDK exemption.

Current membership uses `projectCurrentRepositoryInventory` after this union.
It omits only an exact ID-and-name match to an explicitly deleted current Docs
policy row. The raw historical inventory, ledger, security evidence and pending
registration records are preserved. This bounded retirement path requires
provider deletion evidence under [repository admission](repository-admission.md#inventory-and-drift);
it is not a complete census or a pending-registration handoff. The live observer
continues to reject a still-present retired identity and unregistered same-name recreation.

## Payments registration and current limits

The supplement records `agent-teams-ai/payments-sdk` under owner
[777genius](https://github.com/777genius). Its dated API observation identifies
the repository independently of its name, and its source coordinates point to
the observed draft of [Payments PR #10](https://github.com/agent-teams-ai/payments-sdk/pull/10).
The JSON record is authoritative for exact IDs, timestamps, revisions, artifact
blobs and axis values; this guide does not maintain a second matrix.

The observed draft source is a reconstruction checkpoint. Newer local test runs
must not be attributed to that earlier published head. The record accepts no
implementation or deployment qualification coordinates and asserts no hosted
check or required-check enforcement. Updating its source observation later
still does not qualify that source. The earlier lost working copy and its old
results are not the reconstructed candidate's evidence.

Full FMS adoption applies to all Payments production modules, including the SDK,
provider integration, PostgreSQL custody and optional Get Modular integration.
The live inventory audit selects this validated pending or retained requirement by repository ID
even if Payments removes both its admission caller and package opt-in marker.
The repository owns its profile, semantic architecture decision and positive
and negative conformance gates. A passing configuration check alone is
`configured_not_qualified`; it cannot replace those gates or their review.

Docs Protocol applicability is separately pending explicit onboarding. The
existing `pending_classification` representation uses an unbound, non-consumer
qualification shape; that shape does **not** decide that Docs are inapplicable.
The SDK role does not grant an exemption. Conversely, a full FMS adoption does
not invent a Docs model, select packages or authorize a tooling downgrade.

Before adopting Docs, reconcile the consumer's Foundation/quality requirements
with an eligible exact centrally qualified Cohort. Do not independently install
a Docs package from an npm tag, mix incompatible pins or downgrade the adopted
quality tooling just to match an older Cohort. If no eligible Cohort supports
the required graph, qualify that graph through the existing producer process
and keep consumer admission pending in the meantime.

## Completing the registration

The owner completes each axis with evidence from the actual final source:

1. **Source and FMS:** record the final reviewed immutable consumer revision,
   exact profile/decision/gate artifact blobs and complete same-revision native
   CI. Include full FMS rejection fixtures, source coverage, suppression
   governance and strict compiler coverage. Preserve independently owned module
   boundaries and accepted architectural authority.
2. **Executable specification:** assess the real repository-owned contracts and
   models, their versions, positive and negative fixtures, deterministic gates
   and runtime binding. Historical ledger maturity requires reviewed source
   coordinates and the matching owner approval evidence. Implementation and
   deployment acceptance remain separate: accepted revision, evidence entries
   and coordinate checksum must come from their actual accepted proof. A local
   partial suite, draft PR or merged code is insufficient.
3. **Runtime and package qualification:** bind packed NodeNext/Bundler consumers,
   provider contracts, real PostgreSQL durability and queue scenarios to the
   same final source. Record the scope and limitations of those observations;
   do not turn an adapter test into a whole-product or deployment claim.
4. **Docs:** make the explicit applicability decision. If adopting, follow
   [repository admission](repository-admission.md) with an eligible exact Cohort,
   managed profile/integration/qualification contract, distinct caller/evidence
   paths, immutable central workflow pin and the actual semantic gate. A
   bootstrap candidate may name desired coordinates only. Admission requires
   the actual successful default-branch workflow/check identity, caller digest,
   immutable revision and evidence fields required by the existing policy.
5. **Remote enforcement:** observe the actual ruleset, required context and GitHub
   integration independently. Store its dated API evidence. Caller installation
   and a successful run do not prove that a required check blocks merging.
6. **Current inventory handoff:** after a complete authenticated organization
   census is available, publish its reviewed inventory and move the exact pending
   Docs classifications from the supplement into the Docs policy. Modify the
   inventory, Docs policy and supplement together. The historical executable
   ledger stays byte-unchanged: its native reader covers identities created by
   its dated snapshot, and permits newer identities with explicit Docs
   classification evidence outside that ledger. A new historical qualification
   or a previously unknown identity within the ledger's dated scope needs its
   existing owner process separately. Identity overlap is rejected. This handoff
   grants no positive qualification, consumer admission or remote enforcement.
   Live repositories that never had a pending registration enter with the
   canonical unbound `pending_classification` row; archived ones use the same
   row as an archived tombstone. An active row absent from the census becomes a
   deleted tombstone with its provider deletion evidence.
   Future positive registration states require a separately reviewed proof
   contract; changing a pending status string cannot grant qualification.

## Pending transitions and complete inventory handoff

The trusted materializer checks every change touching the supplement, including
both sides of a rename, before choosing a no-op. A supplement must remain a
regular modified file at its canonical path. Ordinary pending additions and
forward source/metadata observations keep the inventory, Docs policy and
historical ledger unchanged. They may accompany added or modified Markdown
navigation under `docs/`. A refresh retains the same repository ID and name,
never backdates its observation, and still passes every pending-only schema and
native reader constraint. This mode uses the ordinary central job token for
controller reads; it receives no delegated inventory or Docs credential.

Removing a pending row or rebinding its basis requires one atomic data change:

- `governance/organization-repository-inventory.json`;
- `governance/docs-protocol-policy-v2.json`;
- `governance/repository-registration-supplements.json`.

Only new inert evidence under the existing Docs admission evidence path may
accompany those three modified files. Existing evidence, exceptions, ledger,
source, schemas, dependencies, workflows and Cohort authority cannot change in
that data operation. The materializer preserves complete immutable tree/blob
verification, the live central identity and exact base/head binding, and executes
only code and dependencies from the trusted base.

The typed registration owner reads the actual immutable beforeimages, validates
both proposed and base views through the existing inventory, ledger, Docs and
registration validators, and checks the transition. Every removed pending
identity must enter the new inventory with the same ID, name and creation date.
Its exact pending Docs classification moves with it. The supplement retains only
its repository identity, owner, original immutable source observation and full-FMS
requirement in `retained_requirements`. Existing retained entries remain exact;
only the projection of moved pending registrations may be appended. A pending
refresh cannot add, edit or remove retained requirements. These entries are
historical obligations, not current inventory metadata or positive conformance:
their original draft/pending qualification values stay unchanged. A later
legitimate deletion keeps the requirement bound to its exact Docs tombstone.

The live bootstrap audit selects the union of pending and retained repository
IDs even if consumer callers and opt-in markers disappear. Inventory and Docs
projections and counts ignore retained requirements, so handoff cannot count an
identity twice or enroll unrelated census discoveries into full FMS. Existing Docs rows and
protocol/admission settings stay unchanged except the actual census coordinates,
counts and the deletion retirement below. Remaining pending observations cannot
be rewritten during handoff.
They retain the original reader's date and collision requirements.

A census identity unknown to the base inventory, Docs policy and supplement
enters with exactly one canonical row: organization-owned, unbound,
`pending_classification`, `pending_onboarding` evidence from its observed
default-branch revision, and provenance/lifecycle copied from the census (an
archived repository becomes an archived tombstone). Only that revision, its
evidence paths and rationale come from the proposal. A known ID cannot be
renamed, and a tombstone or still-pending ID cannot re-enter this way. An
active row whose ID is absent from the complete census can change only its
lifecycle to `deleted`. The validator sees only that absence, so owner review
must confirm provider deletion evidence (not a transfer) under
[inventory and drift](repository-admission.md#inventory-and-drift), added as
inert Docs admission evidence in the same PR. The native Docs validator binds
the four admission counts to the resulting rows.

The complete census uses the unchanged native command:

```sh
node scripts/observe-org-repository-inventory.mjs
```

Its default observation mode retains stable two-pass pagination and the
organization's exact private-repository count check. Only that workflow step
receives `ORG_INVENTORY_READ_TOKEN`, explicitly mapped to the child's
`GH_TOKEN`; the ordinary GitHub token or Docs credential cannot substitute.
The base registration scope is validated before observation. This command is
not run with `--audit` against the stale base snapshot.

The workflow captures stdout and stderr privately and stops on any missing
credential or unsuccessful observation. It publishes neither output as a log or
artifact. The trusted base verifier consumes the actual complete output and uses
the existing native inventory comparator on both the proposed raw inventory and
the proposed registration union. Raw cardinality must match the complete
observation: retaining a deleted historical row in a newly dated census or
leaving a live identity only in the supplement cannot pass. All live overlapping
pending identities therefore move together without acquiring positive status.
The proposed census date must equal the verifier's actual UTC observation day;
a run crossing midnight may reject and require a correctly dated new proposal.
That date check is additional binding, not census evidence.

The strict registration CLI uses the unchanged admission owner's exported exact
base reader and controller check before and after the transition. Both pending
and handoff registration checks receive only the ordinary `github.token`.
Successful handoff then proceeds through the original Docs admission verifier
in a separate required step with its original delegated credential,
including its live source/provenance, fleet and recovery checks and final
controller readback. A legacy inventory/Docs change that omits the supplement
continues through its existing admission mode; the separately required full
governance reader rejects its stale supplement basis or identity overlap.
The new materializer does not independently claim that legacy two-file check.

After the final pending identity moves, the supplement remains present with
`repositories: []`. It retains the exact previous `registration_revision`.
That revision must contain a real calendar date and cannot be in the future;
it denotes the last individual observation, not the new census date. A nonempty
supplement keeps the existing latest-individual-observation revision rule.
Empty scopes still pass the same Docs semantic validator and projections.

Focused qualification uses the existing commands:

```sh
node scripts/compiler-floor.ts
node --test scripts/repository-registration.test.ts scripts/docs-admission-change.test.mjs scripts/docs-admission-workflow.test.mjs scripts/docs-cohort-policy.test.mjs
```

New transition semantics, CLI coordination and their unit cases stay in the
existing strict TypeScript project. Its sole production adapter imports the
existing native owners through a checked `unknown` boundary. The CLI starts
after module evaluation, preserving the existing import cycle without a shim.
The legacy admission verifier remains byte-unchanged; its existing large
JavaScript suite receives one native boundary regression. Migrating that
unrelated legacy suite and recovery implementation would exceed this
correction; those portions remain outside strict TypeScript coverage.
Historical test data is read from immutable Central `c4d1e9eb`
through the existing qualified `quality-process.ts` runner, while current
governance and the actual scope loader remain independently exercised. Synthetic
census fixtures are not observer execution or admission receipts.

An ordinary Draft or passing focused tests does not install this source.
The existing protected-source transition, independent review and complete
`pnpm check`/required hosted checks still govern installation and merge.
The subsequent data handoff requires the real census and native admission
execution; no new allowlist or candidate-owned authority replaces those gates.

The supplement contains the remaining proof checklist. Its source and metadata
coordinates are dated observations, not remote attestation or a continuous
freshness claim. Later repository or PR movement does not retroactively change
what was observed; qualification must use fresh final-source evidence.
The offline checker verifies structure, identity binding and pending status; it
does not re-fetch GitHub or establish that the recorded blobs exist remotely.

This candidate declares protected-input intent for the supplement schema and
the three extracted modules: `scripts/governance-schema.ts`,
`scripts/repository-registration.ts` and
`scripts/repository-bootstrap-observation.ts`. The same intent covers their
inspector dependency `scripts/check-repository-admission.ts`, the operational
`scripts/observe-org-repository-inventory.mjs` bridge, its
`.github/workflows/organization-inventory-drift.yml` launcher, the exact identity
contract `scripts/fixtures/commit-author-identity-caller.yml`, and the reusable
`.github/workflows/repository-admission-check.yml` entrypoint. The other direct
local imports remain in the existing protected set; dependency and installer
policy bind Ajv, YAML and the runtime inputs. Its verifier rejects addition,
modification, removal and nonregular replacements while permitting their absence
in historical trees. The installed immutable source does not acquire that policy
by reading this candidate. A separately reviewed defining source, genuine
positive and protected-input negative canaries, and the owning protection
transition must establish actual enforcement. Until that readback exists,
installed protection of these new helper paths remains unqualified. This
delivery neither authorizes its own installation nor alters a required check.
