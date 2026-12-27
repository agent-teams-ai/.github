# CI delivery simplicity

Status: implementation and rollout record. Owner: `agent-teams-ai/.github` maintainer.
Live qualification, installation and merge results are recorded in
[PR #589](https://github.com/agent-teams-ai/.github/pull/589).
Baseline captured 2026-12-10, Europe/Kyiv. This plan does not assert that the
proposed replacement is already qualified or installed.

## 2026-12-26 orphaned caller retirement

The owner removed only `runtime-admission-source-successor-v26` from main's
required contexts on 2026-12-25. The authenticated ruleset history records
[the preceding version 61872705](https://api.github.com/repos/agent-teams-ai/.github/rulesets/19979783/history/61872705)
and [the owner update 64563098](https://api.github.com/repos/agent-teams-ai/.github/rulesets/19979783/history/64563098).
The four native contexts, their GitHub Actions integration, strict/current-base
policy, PR rules and owner actor are otherwise identical. The separate
`commit-author-identity` ruleset remains required.

The V26 automatic caller remained active after that change. Its pinned
[source protection guard](https://github.com/agent-teams-ai/.github/blob/2542ff8e3ab2dbc2fc4410269874b943a9227cf2/scripts/runtime-admission-source-successor-v25-authority.ts#L25)
requires Source24 or Source26 in addition to the native contexts. On
[PR #637](https://github.com/agent-teams-ai/.github/pull/637),
[run 51971425884](https://github.com/agent-teams-ai/.github/actions/runs/51971425884)
failed at that guard before evaluating candidate semantics; publication then
failed because the source job had no semantic digest. All five live required
contexts and the separate Node 24 compatibility run passed on that PR.

This bounded change removes only the obsolete automatic caller and records
that already-effective owner transition. It changes no protection, required
context, identity workflow, native workflow or verifier. The immutable source
at `2542ff8e3ab2dbc2fc4410269874b943a9227cf2`, its protected source branch,
qualification records, existing rejecting tests and prior caller bytes in Git
history remain retained. Native checks are not claimed to reproduce V26's
immutable source-authority admission, and this retirement does not qualify a
new source successor. The earlier V26-required observations below are historical.

Rollback is a revert of the caller deletion, followed by inspection of the live
required contexts and source guard; restoring the file alone cannot make its
historical protection profile valid. After merge, confirm the caller has no
new automatic runs and read back the unchanged required contexts and actual
main checks. A PR opened before removal can still run the base-owned caller.

## 2026-12-14 status checkpoint

- **Central delivery:** [PR #589](https://github.com/agent-teams-ai/.github/pull/589)
  is merged at `d81011ce888a6c09e64a73d7ed5b7b6982ba0ed1`. Its main
  [CI](https://github.com/agent-teams-ai/.github/actions/runs/48437396875)
  and [Node 24 compatibility](https://github.com/agent-teams-ai/.github/actions/runs/48437396870)
  both completed successfully. Live workflow metadata confirms V24 caller
  ID 443048681 is `disabled_manually`, V26 caller ID 447258461 is
  `active`. This is a delivery/state readback, not a fresh execution
  of all historical rejecting fixtures or a measured fleet saving.
- **Organization-wide cadence:** the separate
  [open question and pilot proposal](../ci-cd-practices.md#open-question-organization-wide-ci-cadence-and-shared-delivery-policy)
  is documented on main. The [extended inventory](../ci-cd-practices.md#extended-cadence-inventory-and-recommended-integration)
  records the 20-PR metadata census, exact source references, candidate
  tools, existing on-demand implementation and recommended agent workflow.
  The prior proposal at `8be43624d108119b4f09d650d59e974a3aa5c89a`
  passed [CI](https://github.com/agent-teams-ai/.github/actions/runs/49214160506)
  and [Node 24](https://github.com/agent-teams-ai/.github/actions/runs/49214160505).
- **Remaining:** full attempt/job and failure-cause replay, owner selection,
  isolated fixture proof, then authorized shadow/pilot and matched
  before/after measurements. No executable cadence or required protection
  changed by this research. Do not reopen #589 or duplicate its delivered
  work to address the wider question. Keep the next work at the existing
  owners and the pilot's bounded exit.

## Current execution

### Outcome and scope

Reduce repeated CI and admission work in the central repository while retaining
its required guarantees. Change the active admission route, its narrowly scoped
successor and rejecting tests, agent instructions and CI guidance in one
coherent workstream. Use the existing GitHub Actions and verifier mechanisms.

Other repositories, dependency upgrades, new CI services, new approval flows,
rewriting immutable source refs and removing required checks are outside scope.
The [CI simplicity rules](../ci-cd-practices.md#keep-ci-proportional-to-risk)
own the ongoing agent requirements.

### Current baseline and delivered evidence

Start from main `82cd5391aeff2dc956ffe53185f2ba360de7b83d`, after
[PR #588](https://github.com/agent-teams-ai/.github/pull/588).
The active caller pins V26 r3 source
`b4a510efd7912ad2a37d238fd66475f445c3e8b8`. Its protected qualification,
Node 24/26 native checks and the glob remediation are already delivered;
do not repeat that implementation. Refresh live main, rules and workflow state
before changing the route.

### Remaining increments

1. Keep one integration owner for admission source, caller and workflow state.
   Retire the obsolete active V24 caller after verifying the current required
   replacement; retain immutable history and relevant regression tests.
2. Avoid expensive restarts for title/body-only edits. Revalidate changed
   candidate, base and authority inputs; preserve incomplete-input rejection.
3. Reuse successful immutable-source qualification and retain current PR
   verification. Qualify the ordinary bounded policy for recurring dependency
   changes instead of adding another exception tied to one PR or commit.
4. Review the complete diff, execute focused rejecting cases and applicable
   final gates, publish through the existing protected route, then inspect the
   actual main result and comparable timing evidence.

### Acceptance and stop condition

The current required result must accept a supported ordinary change and reject
missing/failed source evidence, a mismatched source, changed unqualified
authority, incomplete inputs and unsuccessful selected checks. A title/body
edit must preserve valid heavy-run evidence; changed head/base must not reuse
an obsolete PR result. Confirm the successor's actual execution and publication,
the retired caller's inactive state, and the Node 24/26 native checks.

Use the existing source tests, native workflow and `pnpm check`; select focused
commands from the changed verifier rather than creating a second harness.
Finish when the scoped replacement is qualified, merged and read back, main
checks pass, and observed savings or remaining limits are recorded. Until then,
the current required checks remain authoritative. A pending job is not a failure
or a completed qualification.

### Implementation decisions

- Keep the existing V26 required status and separate read-only verifier and
  status publisher. No additional required gate, service or receipt store.
- Reuse the exact protected source SHA’s successful defining qualification.
  Ordinary requests still reread current source protection, PR/head/base,
  commit identity and the actual selected run attempts.
- Admit registry-only changes to the existing three Renovate dependency files
  through one permanent bounded policy. Scripts, runtimes, hooks, build policy
  and unrelated files remain outside that route. Require actual Node 26/24
  CI evidence with frozen installation and native build.
- Qualify source installation from the source’s exact canonical images, without
  adding another PR-number or HEAD exception. Historical source ancestry and
  frozen bootstrap inputs remain retained regression evidence.
- Match the existing Actions event policy to the exact V26 caller path; preserve
  the default restriction for unrelated privileged workflows. Retire the V24
  caller after genuine V26 execution is confirmed.

### Estimate and main uncertainty

| Work                                     | Initial estimate    |
| ---------------------------------------- | ------------------- |
| Handwritten workflow/verifier changes    | 150–350 changed LOC |
| Focused positive and rejecting tests     | 120–250 changed LOC |
| Guidance and this plan                   | 100–170 changed LOC |
| Complexity                               | 5/10                |
| Expected reliability after qualification | 8/10                |
| Confidence in this estimate              | 7/10                |

The revised estimate includes the permanent dependency policy, genuine native
evidence and removal of the old PR-specific active route. It is larger than
initially expected because existing `trusted-admission-evidence` does not
prove the native Renovate build. These are planning estimates, not measured
savings or certification. The main
uncertainty is preserving authority and result freshness while reusing source
evidence. Falsify the design with mismatched-source and changed-base cases;
update the estimate if the existing verifier needs a broader contract change.

## Historical baseline evidence

The following completed #588 runs are measurements of specific jobs, not an
organization-wide average or a promise about the proposed route.

| Measured route                                         | Duration                                                                  | Evidence                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------ | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Final PR: Node 26 `check`                              | 239 s                                                                     | [run 48419534494](https://github.com/agent-teams-ai/.github/actions/runs/48419534494)                                                                                                                                                                                                                                             |
| Final PR: Node 24 compatibility                        | 225 s, parallel with Node 26                                              | [run 48419534405](https://github.com/agent-teams-ai/.github/actions/runs/48419534405)                                                                                                                                                                                                                                             |
| Final PR: validation / authority / evidence / identity | 6 / 4 / 6 / 12 s                                                          | [validation](https://github.com/agent-teams-ai/.github/actions/runs/48419951280), [authority](https://github.com/agent-teams-ai/.github/actions/runs/48419951153), [evidence](https://github.com/agent-teams-ai/.github/actions/runs/48419951195), [identity](https://github.com/agent-teams-ai/.github/actions/runs/48419951026) |
| Obsolete V24: qualify + publish                        | 296 runner seconds; ended in rejection                                    | [run 48419951738](https://github.com/agent-teams-ai/.github/actions/runs/48419951738)                                                                                                                                                                                                                                             |
| Protected V26 r3 initial qualification                 | 575 runner seconds; 581 s between first job start and last job completion | [run 48419951686](https://github.com/agent-teams-ai/.github/actions/runs/48419951686)                                                                                                                                                                                                                                             |
| Merged main: Node 26 / Node 24                         | 204 / 257 s, parallel                                                     | [Node 26](https://github.com/agent-teams-ai/.github/actions/runs/48421859088), [Node 24](https://github.com/agent-teams-ai/.github/actions/runs/48421859068)                                                                                                                                                                      |

Queue time is not included in these job durations. V26 r3 already restricts its
full source suite to the protected defining-source branch; its initial 581 s
qualification is not an ordinary PR measurement. At this baseline V24 and V26
callers were active; the inspected V23, V22, V21, V20, V19, V18, V4 and V2 callers
were disabled. Recheck those states before applying changes. The four short
guards do not justify removing their required guarantees to save seconds.
