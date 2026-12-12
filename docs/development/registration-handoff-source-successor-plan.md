# Registration handoff: finite Source26 revision 11

Status: proposed implementation plan for independent review, 2026-12-12.
No r11 source ref, source qualification, installation, ruleset change, census,
registration handoff or admission is claimed by this document.

## Decision and evidence

Prepare one new immutable Source26 revision, retaining
`runtime-admission-source-successor-v26`. Keep the current admission verifier
and `trusted-admission-authority-evolution-v1` unchanged. Run registration
verification through its typed owner, using the existing exported controller
and exact-base reader, before the unchanged Docs admission step.

This follows the installed owner's explicit decision to retain the V26 status,
separate verifier/publisher, genuine source qualification and canonical image
installation in [CI delivery simplicity](https://github.com/agent-teams-ai/.github/blob/c4d1e9ebd998cfebf8a783828d392ddd84e1ef1f/docs/plans/ci-delivery-simplicity-20261210.md).
The [r2 preparation record](https://github.com/agent-teams-ai/.github/blob/23ba08b94896afbfb6df36e4ed1f23c4bb34b45f/docs/development/runtime-admission-source-v25-581-preparation.md)
already retains the V26 status across immutable source revisions. The installed
r10 [commit](https://github.com/agent-teams-ai/.github/commit/23ba08b94896afbfb6df36e4ed1f23c4bb34b45f)
qualifies a finite Foundation tuple with the same workflow and status contract.
These precedents establish the refinement route; they do not qualify r11.

The previous eight-file preparation is preserved as
[Draft #604](https://github.com/agent-teams-ai/.github/pull/604), head
`0215bc0c92b05bd75154eb2c08cc04d8e5be1dfa`, tree
`6834c3d1bd6d51f4d0d204556f9b0814334469e4`, reviewed diff SHA-256
`be20f34226c45efebe1b9bff879f38a9612259f24833d7f9e24ac7091c84a51d`.
Its 321 focused tests passed on the final frozen bytes. Its real installed
source and verifier-authority refusals are expected: the old source freezes
the registration schema, and the old authority guard admits only its fixed
historical verifier images. They are failures, never qualified results.

## Exact starting points and ownership

| Coordinate | Observed value |
| --- | --- |
| Current protected main | `c4d1e9ebd998cfebf8a783828d392ddd84e1ef1f` |
| Main tree | `ab376fadc44f37ac9c123e699e45b796e6bf7a9a` |
| Installed defining source | `23ba08b94896afbfb6df36e4ed1f23c4bb34b45f` |
| Installed source tree | `624411a9fc70f5fd7d65884abe8688dbab78f46f` |
| Existing source ref | `refs/heads/governance/runtime-admission-source-successor-v26-r10` |
| Proposed new ref | `refs/heads/governance/runtime-admission-source-successor-v26-r11` |
| Shared immutable source lock | ruleset `29120089`, no bypass actors or exclusions |
| Main / identity rulesets | `19979783` / `24363205`, retained without changes |

The author of #604 owns the seven-file product revision, its CLI, workflow,
documentation and tests. The source author owns the bounded source installer,
workflow closure, r11 ref binding and source tests in an isolated checkout of
actual r10. Root owns final integration, publication sequencing and merge.
Independent reviewers inspect the complete product and source freezes before
creation of the new immutable ref. These are the existing review obligations,
not a new required CI context or receipt service.

## Product revision: seven existing paths

Restore `scripts/verify-docs-admission-change.mjs` byte-for-byte to its actual
main blob `60b8127eaf10bfdabca2f10982fa9530a46f6916`. Retain its original
workflow authority guard, tests, recovery continuation and delegated token.
The product revision is limited to these seven paths:

| Path | Actual main before blob |
| --- | --- |
| `.github/workflows/docs-admission-evidence.yml` | `c1bc083343cbd5985187e0f6df3d094cd10d4534` |
| `docs/repository-registration.md` | `67bb3620625b84693314f699b5cb656303187867` |
| `governance/repository-registration-supplements.schema.json` | `d29d3df1f1cc63fc715ba58ae4859b7a16faf6a7` |
| `scripts/docs-admission-change.test.mjs` | `9e1bebaa97293c7a14b34ee936a645e8da7b2eb3` |
| `scripts/docs-admission-workflow.test.mjs` | `0a725d2d7baff6f19673c186203c89f857da9637` |
| `scripts/repository-registration.test.ts` | `b3cd8f7b79d0f8ef0a1a3d80c057211d61dedf03` |
| `scripts/repository-registration.ts` | `2775cebb687f51654c0b02c26bee35a6904bf8d2` |

The author must freeze each final after blob and byte size before source tuple
implementation. The old eight-file after images are not the new seven-file
authority. No placeholder SHA or inferred future tree enters executable code.
The final installer PR adds only the existing canonical V26 caller to these
seven paths, generated from the actual immutable S commit SHA. Source-only
implementation and this plan are not additional installed product paths.

### Typed owner boundary

Add the CLI entry to existing `scripts/repository-registration.ts`; keep new
semantic code under the current strict TypeScript project. Use the existing
`readAdmissionBaseFile` and `verifyAdmissionController` exports from the
unchanged verifier. The native `productionPorts()` implementation in
`scripts/docs-b304-policy-transition.ts` demonstrates this boundary: import
the legacy owner dynamically into `unknown`, validate callable/byte results,
and invoke `void main()` after module evaluation to avoid the real ESM cycle.
Do not copy a controller, Git reader or governance validator into registration.

Read the materialized policy, inventory, supplement and exact execution
envelope. Reuse the original controller check before and after the typed
transition and the native immutable-base reader for all four base authorities.
Call the original governance validators and current-inventory comparator.
Reject malformed exports, invalid modes, missing input, changed controller,
stale base/head and incomplete envelope. The result is a registration report,
not a positive Docs, executable-specification or FMS admission receipt.

In both registration modes this step receives only `github.token` for live
controller readback. Only the separate unchanged native observer step receives
`ORG_INVENTORY_READ_TOKEN`. For `registration-handoff`, successful registration
verification must be followed by the unchanged full Docs verifier with its
original delegated credential and materialized inputs. A failed registration
step must fail the required native job; it cannot produce a Docs success or
skip into a positive lane. Pending-only mode does not run credentialed Docs
admission. Preserve all original fleet, recovery and final controller checks.

Retain the reviewed semantics: exact three-data-file handoff, historical ledger
unchanged, original pending/unassessed classifications, native complete raw
census cardinality and raw/union comparisons, private capture and cleanup,
same-day census date, exact empty-supplement revision retention, and composed
full-governance rejection when a data proposal omits the supplement.

## Source revision: closed installation and workflow closure

Make S a linear descendant of actual r10. Its existing bootstrap walks ten
linear refinements before the retained two-parent r3 root; one new commit stays
inside its unchanged 16-refinement bound. Retain the original ordered ancestry,
frozen bootstrap inputs, Node 26.11.1, native Node 24.21.0 and pnpm 11.28.10.
Do not merge current main into the source graph or reset an old ref.

The proposed source delta uses these existing owners:

| Path | Bounded change |
| --- | --- |
| `scripts/runtime-admission-source-installation.ts` | One literal seven-image before/after table and one closed defining-push installation case; reuse complete-tree, regular-file, canonical-caller and exact provider-file checks. |
| `scripts/runtime-admission-source-installation.test.ts` | Exact seven-image installation, every omitted/substituted image, mixed lanes, hidden leaves, caller and preservation controls. |
| `scripts/runtime-admission-source-successor-v25-installation.ts` | Keep the frozen native-image helper; add a narrow r11 workflow-closure check against the reviewed registration owner/schema/workflow images and complete source tuple. |
| `scripts/runtime-admission-source-successor-v25-provider.ts` | Supply the actual source/base/head/execution tuple to that closure check. Retain live binding, source qualification, semantic digest, separate publisher and repeated authority reads. |
| `scripts/runtime-admission-source-successor-v25-target.test.ts` | Exercise the real closure in installation and installed ordinary states, including partial-image and predecessor controls. |
| `scripts/runtime-admission-source-successor-v25-authority.ts` | Change only `SOURCE_REF` from r10 to r11; retain `SOURCE_CONTEXT`, `assertMainProtection` and all ruleset semantics. |
| `.github/workflows/runtime-admission-source-successor-v26.yml` | Bind all defining-push conditions to the unused r11 ref; retain every qualification step, permissions, versions and publication job. |

Copy the exact seven qualified product after images into S so its genuine full
suite executes those bytes. No new runner, dependency, source service or generic
allowlist is planned. Existing strict project and full test discovery already
cover these paths. If a necessary coverage file actually needs changing, stop
and review that concrete addition before expanding the frozen scope.

The new installation branch is selected when the registration product tuple is
touched and requires **all seven exact before/after images plus the canonical
caller**. It accepts only defining-source push, not an ordinary PR shortcut.
It rejects mixes with the standard three bootstrap files or two Docs-producer
images. Preserve both existing closed installer cases and their tests unchanged.
The caller and changed products must equal the qualified source bytes; complete
trees, every leaf, mode, size, file status and pagination remain authoritative.

The new workflow image is never globally whitelisted. S must contain the entire
seven-image after tuple. Installation must prove the whole exact before-to-after
transition. For subsequent ordinary requests, bind the new workflow to its
unchanged registration schema/owner and canonical source caller while retaining
the existing ordinary protected-input predicates. A mixed old/new executable
tuple is rejected. Tests and documentation are qualified as part of the install;
this must not accidentally freeze otherwise permitted ordinary documentation
updates forever. The frozen predecessor helpers and their historical images
remain byte-unchanged, and the old native-workflow state remains available to
existing retained installer cases. Review this phase distinction explicitly.

The native `trusted-admission-evidence` job continues to own its verdict.
Source qualification never synthesizes a census, consumer proof or successful
native admission. The unchanged verifier is why no authority-v1 successor or
main required-context exchange is needed for this design.

## Tests and qualification

Use current native focused suites and the existing Source26 full runner.
Synthetic test objects are unit fixtures, not hosted qualification evidence.

1. Product: pending addition/refresh, empty calendar/date rules, complete
   three-data handoff and unchanged historical ledger; reject dropped or renamed
   identities, backdating, partial census, extra raw IDs, projected tombstones,
   stale basis, missing dedicated census, classifications gaining positive
   status, privacy leaks and omission of the supplement.
2. CLI: run through the actual exported base reader/controller boundary and
   native validators. Reject malformed execution and changing controller
   before/after; prove a failed registration step cannot reach successful Docs
   admission. Prove handoff always continues through the unchanged verifier and
   pending mode never obtains its credential. Exercise the supported Node
   24/26 CLI invocation; do not add an argv shim for an already unsupported
   no-argv `--eval` import route.
3. Source: accept only the exact complete seven-image tuple plus canonical
   caller. Individually reject each omitted or altered before/after image,
   unknown extra file, source mismatch, hidden tree leaf, truncation, wrong
   mode/size, rename/deletion, incomplete file list and mixed existing routes.
4. Closure: reject new workflow with old schema/owner, old workflow with partial
   new executable owners, changed verifier, altered native permissions/token
   routing, unqualified source, missing source job or unsuccessful/current-run
   attempt. Retain ordinary documentation, bounded dependency, bootstrap-three
   and producer-two acceptance and every frozen predecessor replay.
5. Local final bytes: format, native lint, strict public compiler and focused
   tests. Use the existing source full runner and physical frozen dependency
   graph once where required; do not repeat the author's full product suite in
   parallel or create a second harness. Record exact commands, raw logs and
   final hashes.
6. Hosted: genuine protected r11 push must run the original source preflight,
   hook-free bootstrap, strict project, lint, accepting/rejecting cases, full
   pinned suite and managed Node24 native build, then the actual source and
   publisher jobs. Read current run attempt, exact S/head/base, all required
   successful steps and complete logs. A queued, skipped, neutral or failed
   result does not qualify S. Independently inspect the final product PR's
   Node26/Node24, native admission, authority, identity and validation results.

The existing full runner physically replays the retained historical owners and
partitions every test exactly once. Preserve its complete census and all frozen
source refs/locks. Do not replace historical accepted proofs with a fabricated
positive result or claim old source refusals passed. There is no required-context
replacement here; newly published source qualification is still mandatory.

## Publication order and concrete capabilities

1. Review this plan, revise and freeze the seven-file product, implement and
   independently review the bounded source delta, then validate final bytes.
   Refresh main, exact before images and the complete relevant ruleset census.
2. Create immutable Git objects for S without a branch ref. Freeze its tree,
   parent, file images and source diff. The actual SHA now exists; no SHA is
   guessed and S contains no reference to its own future hash.
3. Generate the existing inputless canonical caller from actual S. Update the
   owner product PR against actual current main with precisely seven product
   files plus that caller. Freeze/read back its complete tree and review it.
   After readiness review, make exactly one eligible owner PR Ready. The source
   discovery code must find that actual Ready central PR with the exact caller;
   a Draft, a duplicate eligible PR or a supplied synthetic tuple is rejected.
4. Re-read that the unused r11 ref does not exist and the matching shared lock
   still restricts update/deletion/non-fast-forward with no creation rule,
   bypass or exclusion. Create the new ref at reviewed S through the existing
   GitHub ref operation. It inherits the existing lock immediately and triggers
   the genuine source push. No workflow dispatch or new lock is required.
5. Finish and independently read all original source qualification, semantic
   proof and publication results. The source publisher binds the exact Ready PR
   head and current main, its own run/attempt and repeated live authority.
   Serialize against any older installed-source run for the same head; read the
   actual latest required status instead of relabeling an old r10 refusal.
   A necessary retry may use only an actually available and authorized native
   run/job retry operation with fresh current tuple checks. If that operation is
   unavailable, report the concrete limit and preserve the immutable ref; do
   not add a trigger, introduce another tool route or write a status manually.
6. When the exact live PR has every required context from App15368 successful,
   review threads and the existing merge requirements satisfied, root performs
   the normal authorized merge and verifies actual merge tree and main Node
   24/26 checks. Read back the canonical caller pin and unchanged protections.
7. Only after installation, resume the separate real complete census and
   three-data registration handoff. Missing dedicated inventory credential,
   actual census mismatch or consumer admission requirements remain real
   prerequisites; source success is not evidence of their completion.

Current readback found no source-ref creation rule in the complete applicable
ruleset census; source-ref creation and Git-object/PR operations are available.
Main/identity ruleset mutation is neither required nor authorized by this plan.
If a fresh read finds a creation restriction or an incompatible installed
contract, preserve it and report the concrete missing action; do not change a
context, lock, permission or bypass to make this plan work.

## Estimate and stopping boundary

| Work | Planning estimate |
| --- | --- |
| Product CLI separation and integration test revision, relative to reviewed #604 | 80–160 changed production/workflow LOC; 80–160 changed test LOC |
| Closed source installation and phase-aware workflow closure | 130–220 changed production LOC |
| Source ref/workflow binding | 8–15 changed LOC |
| Focused source and historical-regression additions | 180–300 changed test LOC |
| New dependencies, runners, required contexts or admin changes | 0 |
| Complexity | 5/10 |
| Expected reliability after actual qualification | 8/10 |
| Confidence in estimate | 7/10 |

These are estimates, not executed proof. Main uncertainties are the CLI import
cycle, lossless post-install workflow closure and source/full-suite historical
fixtures. Resolve them with the existing owners and targeted tests. A broader
authority redesign, modified predecessor, source ancestry relaxation, new
credential, changed live data or changed required-context list is outside this
plan and requires a new concrete review before implementation.
