# CI/CD: reduce repeated work without weakening qualification

This guide explains the mandatory
[CI selection and project boundaries](engineering-quality-standard.md#ci-selection-and-project-boundaries)
rule and related delivery practices. Each repository owns its executable required
checks, release gates and adoption. Adopt optimizations with local evidence and
negative tests; this document does not install or change enforcement by itself.

## Keep CI proportional to risk

Owner direction, 2026-12-10: agents must simplify repeated delivery work rather
than add a new admission exception or approval procedure for every routine PR.
Apply these rules when changing CI or admission policy:

1. **One owner per guarantee.** Identify the concrete failure a new or expanded
   gate prevents, its affected inputs and the gap in existing checks. Extend
   the owning check when possible. Record the reason in the existing PR or
   plan; do not create another approval flow, registry or mandatory checklist.
2. **Make recurring changes ordinary.** Do not hard-code another PR number,
   commit SHA or replacement blob as a one-time exception for each dependency
   or configuration update. Qualify a narrow reusable change policy at the
   existing owner. Every execution still binds its actual PR, head, base and
   source identities; exact evidence binding is not an exception policy.
3. **Qualify source changes once.** Fully qualify new or changed defining-source
   inputs. Reuse successful evidence for the same complete immutable input
   identity under the accepted reuse contract. On every PR, verify the current
   candidate, base, applicable policy and source protection before publishing
   its result. Missing, failed or mismatched source evidence cannot authorize
   reuse; changed qualification inputs require fresh qualification.
4. **Retire replaced automatic callers.** After the successor is qualified,
   adopted and confirmed as the live required route, stop superseded callers
   from automatically running on PR events. Preserve their immutable sources
   and necessary regression evidence. Check the live workflow state; an old
   YAML file alone does not prove that a workflow still runs.
5. **Keep text edits cheap.** A change only to the PR title or body must not
   cancel or restart expensive qualification of unchanged inputs. Preserve
   checks for changed head, base, policy and authority. Handle base changes
   carried by `edited`; do not drop that event or turn incomplete event data
   into a successful omission without a qualified replacement route.
6. **Use the existing mechanism.** Prefer a small correction to the owning
   workflow or verifier. Do not add a CI framework, scheduler, cache service,
   parallel permission store or approval flow to remove a local delay.
7. **Keep the live guarantees.** Existing required checks, source identity,
   release evidence and applicable review remain in force until the owning
   replacement is qualified and adopted. Do not make a gate optional, forge
   a successful result or remove a protection to deliver the optimization.
8. **Measure comparable outcomes.** Record representative before/after runs,
   the exact tested inputs, queue delay, required-path elapsed time and summed
   runner time separately. Label estimates. Parallel job durations cannot be
   added to claim wall-time savings; one-time source qualification is not an
   ordinary PR baseline. Stop after the assigned improvement is proven.

The current scoped implementation is tracked in the
[CI delivery simplicity plan](plans/ci-delivery-simplicity-20261210.md).
That plan separates observed baseline evidence from changes still awaiting
qualification; it does not replace live GitHub state.

## Prompt delivery for authorized documentation

For documentation work already assigned by the owner, commit and push the
smallest coherent change promptly. Owner direction, 2026-12-07: prefer direct
non-force delivery to main for obvious low-risk documentation corrections
when the repository's existing authorized route permits it. This is the
default for eligible owner-assigned work, not an exceptional favor. Do not open
a separate PR or wait for a pre-merge CI run that this route does not require.
The owner reaffirmed direct-main delivery on 2026-12-07: prefer it for reviewed
low-risk documentation, factual roadmap/handoff refreshes and other narrowly
authorized changes for which the repository already admits direct delivery.

- Eligible content: spelling, wording that preserves meaning, broken navigation
  links, and factual status corrections proved by the existing accepted source.
  Inspect the complete diff, current main, file modes, authorship and applicable
  local documentation checks. If the file is an executable input or the change
  could alter authority, contract, behavior or release eligibility, it is not an
  obvious low-risk correction merely because the file is Markdown.
- Use direct main only when the actual actor, live rules and accepted local
  delivery policy permit that operation. The authenticated owner may use an
  existing applicable direct-push permission for the precise owner-authorized
  scope; do not assume a PR-only grant permits a direct push. Inspect the full
  diff, preserve source identity, read current main immediately before the
  write, and use a non-force fast-forward with an expected base. Read back the
  actual commit and run/inspect the applicable main CI. No branch-protection
  setting, grant or required check is removed or broadened by this preference.
  If the existing route does not permit a direct push, use the current PR or
  one coherent PR; do not try alternative identities or force-push.
- If a coherent PR is already open for the change, finish that PR rather than
  duplicating its patch on main. Merge promptly through the authorized route.
  An independently required approval or required pre-merge check still
  applies unless a separately accepted and installed delivery route explicitly
  permits that precise operation. An actor's generic bypass capability is not
  itself permission to ignore required checks. The existing native owner
  PR-only route does not authorize direct pushes.
- New plans and substantive ADR/contract, agent execution, governance,
  security/admission, CI and release changes retain their owning review and
  qualification route. Explicit owner-directed wording/coordination updates
  to existing guidance may be delivered directly when the applicable local
  route permits it and the exact reviewed diff changes no technical authority,
  immutable standard, protection or executable gate. Markdown is not a general
  bypass. A new product decision, runtime change, dependency, schema migration
  or security change still needs its applicable review and pre-delivery checks.
  Keep accepted document identities intact.

Do not add discretionary waiting periods, wait for nonrequired checks merely
because they exist, repeat checks on unchanged qualified inputs, or invent new
review gates. Keep existing review obligations and resolve known blocking
findings. A completed merge and completed verification are separate claims;
inspect the actual main result and report pending or failed checks accurately.

Use a qualified documentation route when the repository provides one.
Classify the changed meaning as well as the extension: agent instructions,
governance, admission/security policy, published contracts, immutable standards,
release rules and executable examples may carry operational authority.
Markdown alone does not establish that an expensive check is inapplicable.
Retain source identity, accepted decisions and actual required checks.

This delivery preference does not itself change branch protection, install a
fast lane or authorize unrelated work. If the existing route still requires
checks before merge, continue through that route; the current [input-proof
checkpoint](engineering-quality.md#shared-qualification-input-proof-checkpoint)
is the owner route for a future qualified reduction of repeated work.

## Applying change selection

For required GitHub checks, retain an event route that always starts, then run a
small trusted selector, conditional suites and an always-evaluated final gate.
The gate distinguishes `not affected` from `passed`; it rejects a selected job
that did not succeed. Do not rely on GitHub treating a skipped job as success.
An error or incomplete diff cannot produce `not affected`.

Use the existing workspace dependency graph where available, supplemented by
explicit workflow, runtime, generated-input and integration dependencies. For a
small repository a reviewed input map is sufficient. Keep the owning standard's
complete-diff and trusted-selection requirements; a broad `docs/**` exclusion
does not establish that agent instructions or policy have no effect.

A reusable workflow's own `pull_request.paths` filter does not scope a caller's
`workflow_call`. The caller must select that integration using its affected
inputs and retain explicit producer/consumer revisions. Separate a product's
own visual regressions from a check of its integration with a changed producer.

GitHub's top-level path filtering can leave required checks Pending and has
diff limits. Use it only where omitting the workflow cannot remove a required
result or conceal relevant changes. Cover merge-group events when the repository
uses a merge queue; scheduled, release and manual full runs retain their
explicit purpose and evidence requirements.

## What pays off

1. **Apply the mandatory change-selection rule.** Use the [required input and ownership rules](engineering-quality-standard.md#ci-selection-and-project-boundaries) and the implementation pattern above. Start independent selected checks in parallel and report why each expensive suite ran or was not affected.
2. **Do not repeat an already qualified PR tree after merge.** A push to `main` may use a small fresh smoke *only after* read-only verification of one associated merged PR, the exact merge commit, identical Git trees, a completed successful PR required gate and its authenticated workflow run. Check the new commit identity and a meaningful small contract on `main`. A matching file tree alone is insufficient proof of successful PR CI.
3. **Fail closed for direct or unusual pushes.** No associated PR, a conflict-resolved different tree, cancelled/failed/pending checks, an API outage, an unfamiliar merge route or an intentional direct push must run full qualification. Releases, merge queues and publishing provenance have their own evidence requirements.
4. **Use precise concurrency groups.** Supersede older heads of the *same PR*, not other PRs or release jobs. Do not let a `main` push cancel still-needed PR evidence or silently replace pending production checks.
5. **Cache only immutable inputs.** Key dependency caches to lockfiles and platform/tool versions; allow a cold rebuild. Treat cache entries as untrusted and never cache credentials. Use workflow artifacts for exact build outputs and receipts; bind reusable binaries to source commit, platform and digest rather than reusing unverified bytes.

## Optimize the critical path in GitHub Actions

Use the current GitHub Actions workflows and existing runner capacity first.
Do not add a new CI service, general-purpose scheduler or custom cache
platform merely to reduce waiting. Inspect representative completed runs:
time to first actionable failure, end-to-end required-gate time, actual
queue delay where available, job/step durations and repeated work across
identical inputs. Report measured and estimated savings separately.

In priority order, prefer:

1. Coherent PRs and the existing focused local checks before expensive
   remote qualification. Push meaningful commits promptly. Continue other
   assigned independent work while required checks run; do not create new
   scope just to stay busy.
2. A small trusted affected-input selector, preserving required result
   names, transitive dependencies and explicit rejecting cases. Start
   fast independent diagnostics early. Keep full qualification for
   changes whose effects are unknown and for release/admission paths
   where their existing authority requires it.
3. Remove redundant install, build and verification work inside each
   job first. If measured repetition across jobs dominates, prepare
   once per compatible platform/runtime/input identity and reuse the
   exact verified artifact only where the owning contracts admit it.
   Preserve intentionally independent builds, cold-install checks,
   platform-specific outputs and negative controls. Missing or
   mismatched artifacts take the full path or fail closed.
4. Supersede only obsolete runs on the same PR, retaining required
   protected-main and release evidence. Use native auto-merge where
   enabled and authorized to remove manual handoff delay after required
   checks and approvals succeed; otherwise use the existing merge route.
5. Reuse a successful exact-tree PR qualification on main only through
   the qualified evidence path above. Direct or unverified main pushes,
   changed merge trees and pending/failed PR gates take the applicable
   full main path. Never reuse pre-merge evidence as a completed
   publication or deployment check.

Measure the smallest candidate improvement before and after on comparable
inputs. Prefer one change with demonstrable benefit to several overlapping
CI abstractions; if a qualified existing mechanism already does the work,
reuse it. No optimization is a prerequisite for unrelated product delivery.

## Antipatterns

- Full OS/architecture/package matrices on both PR and merge push with no provenance check
- Treating `queued`, `skipped`, neutral, historical checks or an identical tree as E2E success
- Disabling direct-`main` CI merely because most changes arrive through PRs
- Relying on filenames alone to omit security, dependency, process-ownership or release-critical gates
- A broad concurrency group that cancels another branch or a merge-queue check
- Running an external product's unrelated visual suite for every backend PR
- Treating a fixed consumer fixture as qualification of an untested producer candidate
- Reusing privileged/untrusted cache content or bypassing required gates with a permissive skip
- Adding a cross-repository CI framework before a small, measured local improvement

## Adoption checklist

Before a repository adopts a fast post-merge path, verify with deterministic positive and negative fixtures: successful same-tree merge; direct push; conflicting merge tree; unfinished/cancelled PR CI; invalid status issuer; API failure; and the final required-gate result. Confirm static check names remain stable. Measure runner minutes and queue delay **before and after**; a reduction in workflow job count is not itself a measured time saving.

A practical first adopter is [the Orchestrator's PR-based proof path](https://github.com/777genius/agent_teams_orchestrator/pull/216). It is repository-owned; this guide does not automatically install it elsewhere.

## Open question: organization-wide CI cadence and shared delivery policy

**Owner direction, 2026-12-14; OPEN, research and comparison only.**
Substantially reduce developer and agent waiting time and repeated CI work
across Agent Teams. Frequent incremental pushes are normal; they must not
automatically imply that every expensive integration test or full runtime
matrix needs to execute again. Prefer solving the policy and implementation
once at the existing organization/Engineering Foundation owners instead of
maintaining different copies in every repository. Do not buy additional runner
capacity, introduce a paid CI/cache service, or move to a new infrastructure
platform to address this question.

This question extends the existing CI simplicity and affected-input work,
rather than assigning a second rollout or superseding accepted required checks.
No alternative below is approved for implementation or protection changes yet.

### Compare the execution policies

| Candidate | Potential benefit | Required discriminator |
| --- | --- | --- |
| A. Fast affected checks on each development push; defer heavy checks | Early actionable feedback, fewer expensive intermediate runs | Complete trusted input map and meaningful final-head validation |
| B. Draft PR with local/on-demand focused checks and no automatic heavy suites; run full applicable qualification when explicitly ready to merge | Avoid repeated native, browser, database and cross-repository runs while agents iterate | No merge with deferred, stale or missing required evidence; a changed head/base invalidates affected evidence |
| C. Final merge-candidate qualification through a native merge queue, optionally grouping independent PRs | Validate against the actual candidate main tree once and reduce duplicate integration builds | Failed group isolation, queue latency, exact tested tree, correct event and required-check semantics |
| D. Risk-scoped main-only or scheduled/on-demand expensive suites | Avoid unnecessary blocking where pre-merge evidence is sufficient or a separately accepted risk policy permits deferral | Explicit risk classification, protected release/deploy gate, detection/recovery bound, ownership and rollback; never silently substitute post-merge tests for required pre-merge guarantees |
| E. Exact-input result and build-artifact reuse | Avoid repeating successful checks when their complete relevant inputs have not changed | Trusted provenance, actual dependency closure, negative controls for cache poisoning, stale or incomplete evidence |

Compare combinations rather than treating these as exclusive alternatives.
A promising research candidate is B plus A for selected cheap checks, followed
by C or the existing final-head route and E where qualified. D remains a
separate risk decision, not the default. Explicitly compare whether ordinary
draft pushes need any remote work beyond indispensable integrity/security
checks; keep an easy manual focused/full run for agents. Evaluate reopening,
ready-for-review, subsequent pushes, changed base, merge-group events, direct
main changes, releases and security-sensitive inputs. Cancel only obsolete
runs whose evidence is no longer needed. Preserve independent work while a
qualification runs.

### Centralization and existing tools

- Inventory actual active workflows and rulesets across representative
  repositories, including their draft, cancellation, merge and post-merge
  routes. A workflow file or template alone does not prove that its behavior
  is installed, and copied templates do not receive updates automatically.
- Compare centrally maintained, versioned GitHub reusable workflows
  (`workflow_call`) with thin local event/capability declarations. Evaluate
  organization ruleset-required workflows only where the actual GitHub plan,
  repository visibility and live settings support them. Native merge queue
  configuration remains repository-specific; do not claim a single switch can
  install it across the fleet. Check existing protected-source/admission and
  exact-result contracts before proposing migration.
- Keep the common timing, affected selection, cancellation and evidence
  policy in its existing owner. Repositories declare their actual commands,
  inputs, applicable runtime/platform matrix, critical boundaries and release
  profile. Reuse Engineering Foundation and existing workflows; avoid another
  CI scheduler, custom registry, task service or universal workflow language.
- Evaluate the existing Nx dependency graph and `nx affected` where useful
  (without requiring Nx Cloud). Compare ordinary GitHub Actions caches and
  trusted exact-input receipts with existing mechanisms. Consider reproducible
  Nix-style build/cache approaches only if measured repeated build work
  warrants a bounded experiment; no new mandatory tool or paid service is
  selected. Affected selection and cached execution are different claims.
- Keep one common policy for new repositories and one reviewed adoption path
  for existing repositories. Prefer small pinned callers and explicit local
  exceptions justified by actual technical differences. Do not silently
  replace required check identities, broaden permissions or bypass rules.

### Proposed pilot plan: evidence before organization-wide adoption

Status: **draft research/qualification proposal, 2026-12-14**. The objective is
higher completed-task throughput and shorter time to trustworthy feedback,
not fewer checks as an end in itself. Keep the current policy and executable
gates installed until a separately authorized and qualified successor exists.
No additional paid runner, external service, platform migration, scheduler
or mandatory new CI package is assumed.

#### Measured starting point

The following is a read-only, purposive sample of actual Actions history and
job timestamps, not a representative fleet survey or a before/after experiment.
Job durations sum completed timestamp intervals for non-skipped jobs, including
cancelled/failed jobs with recorded intervals; parallel durations are additive
only for runner time, not elapsed time. They are not billed minutes.

| Selected workflow cohort | Runs inspected | Summed job time | Observation |
| --- | ---: | ---: | --- |
| Get Modular PR #291, eight CI runs from Dec 13–14 | 8 | 42.65 runner-hours | Four cancelled runs consumed 21.44 h (50.3%); one failed and three succeeded |
| Extension Foundation, three CI runs on the durable-partial-shared-rollout branch | 3 | 68.85 runner-minutes | Two failures, one success; excludes its separate workflows |
| Live Module Updates, two Native library checks on published-postgres-host-upgrade | 2 | 23.65 runner-minutes | One failure and one success; excludes its other workflows |
| Engineering Foundation PR #544, two Full CI runs | 2 | 12.15 runner-hours | One cancelled and one successful run |

Reproduction: read each run and its complete job pages through the Actions API.
Get Modular run IDs: [49187728440](https://github.com/agent-teams-ai/get-modular/actions/runs/49187728440),
49186187776, 49165893913, 49138819150, 49136600036, 49135430293, 49135123315,
49134540129. All eight returned 67 job records each. The last successful
run alone used 6.34 runner-hours and took 28 min 38 s elapsed. Failed lanes
included real check failures, not just cancelled jobs. Extension Foundation
IDs: [49175714620](https://github.com/agent-teams-ai/extension-foundation/actions/runs/49175714620),
49174047943, 49166254151. LMU IDs:
[49193147794](https://github.com/agent-teams-ai/live-module-updates/actions/runs/49193147794),
49190723478. Engineering Foundation IDs:
[48900177535](https://github.com/agent-teams-ai/engineering-foundation/actions/runs/48900177535),
48892237282. The central documentation-only example below is an additional
baseline. Historical draft transitions, actual agent idle intervals and
alternative outcomes have not been reconstructed; do not label every
cancelled/failed run waste or assume all could be avoided.

#### Execution checkpoint 1: bounded PR run inventory (2026-12-14)

Owner authorized starting this plan. This checkpoint records the first actual
read-only measurement increment; it is not approval to change required gates.
From the five repositories below, the first four merged-to-main PRs in each
recent closed-PR listing (sorted by update time) were selected. For each,
the GitHub Actions REST query used `event=pull_request`, its head branch,
`created=<PR creation UTC>..<PR merge UTC>`, and `per_page=100`.
Every returned page count was below 100 and matched the API total for this
bounded query. Run IDs are retained below; the PR's immutable final head and
timestamps can be checked through its linked API/PR record. Counts represent
workflow run records, not jobs or commits.

| Selected PR | Runs | Final head | Other heads | Cancelled | Failed | Attempt count |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [.github #612](https://github.com/agent-teams-ai/.github/pull/612) | 2 | 2 | 0 | 0 | 0 | 2 |
| [.github #611](https://github.com/agent-teams-ai/.github/pull/611) | 2 | 2 | 0 | 0 | 0 | 2 |
| [.github #610](https://github.com/agent-teams-ai/.github/pull/610) | 4 | 2 | 2 | 0 | 0 | 4 |
| [.github #609](https://github.com/agent-teams-ai/.github/pull/609) | 2 | 2 | 0 | 0 | 0 | 2 |
| [get-modular #288](https://github.com/agent-teams-ai/get-modular/pull/288) | 2 | 1 | 1 | 0 | 0 | 3 |
| [get-modular #287](https://github.com/agent-teams-ai/get-modular/pull/287) | 2 | 1 | 1 | 1 | 0 | 2 |
| [get-modular #286](https://github.com/agent-teams-ai/get-modular/pull/286) | 4 | 1 | 3 | 1 | 1 | 5 |
| [get-modular #285](https://github.com/agent-teams-ai/get-modular/pull/285) | 3 | 1 | 2 | 2 | 0 | 3 |
| [extension-foundation #107](https://github.com/agent-teams-ai/extension-foundation/pull/107) | 12 | 4 | 8 | 0 | 5 | 12 |
| [extension-foundation #105](https://github.com/agent-teams-ai/extension-foundation/pull/105) | 16 | 4 | 12 | 4 | 4 | 16 |
| [extension-foundation #104](https://github.com/agent-teams-ai/extension-foundation/pull/104) | 12 | 4 | 8 | 0 | 5 | 12 |
| [extension-foundation #102](https://github.com/agent-teams-ai/extension-foundation/pull/102) | 16 | 4 | 12 | 4 | 2 | 16 |
| [live-module-updates #80](https://github.com/agent-teams-ai/live-module-updates/pull/80) | 8 | 4 | 4 | 0 | 1 | 8 |
| [live-module-updates #79](https://github.com/agent-teams-ai/live-module-updates/pull/79) | 4 | 4 | 0 | 0 | 0 | 4 |
| [live-module-updates #78](https://github.com/agent-teams-ai/live-module-updates/pull/78) | 4 | 4 | 0 | 0 | 0 | 4 |
| [live-module-updates #77](https://github.com/agent-teams-ai/live-module-updates/pull/77) | 18 | 3 | 15 | 0 | 1 | 18 |
| [engineering-foundation #545](https://github.com/agent-teams-ai/engineering-foundation/pull/545) | 4 | 2 | 2 | 0 | 2 | 4 |
| [engineering-foundation #544](https://github.com/agent-teams-ai/engineering-foundation/pull/544) | 31 | 7 | 24 | 1 | 3 | 31 |
| [engineering-foundation #542](https://github.com/agent-teams-ai/engineering-foundation/pull/542) | 14 | 6 | 8 | 0 | 4 | 16 |
| [engineering-foundation #543](https://github.com/agent-teams-ai/engineering-foundation/pull/543) | 6 | 6 | 0 | 0 | 0 | 6 |
| **Total** | **166** | **64** | **102** | **13** | **28** | **170** |

All 166 returned records had an empty PR association list; they are
branch-and-time matched candidates, not an authenticated PR-to-run join.
In particular the two release PRs reused `changeset-release/main` in
nonoverlapping windows. The inventory must be reconciled against PR commits,
events, candidate/base identities and authenticated required results before
it is used to select or omit checks. It covers PR-triggered run records created
in these windows, not pre-PR pushes, all producer-push workflows, post-merge
checks or all historical retries. A latest `run_attempt` count is not a
retrieval of every earlier attempt's jobs. Final-head identity alone does
not establish qualification of the merge tree.

The run-record distribution (latest conclusions) is 122 successful, 28
failed, 13 cancelled, two skipped and one action-required. Four extra
attempts are indicated by the metadata. 102/166 (61.4%) records had a
non-final head; **this is an opportunity count, not a saving estimate**.
Those records include useful earlier failures and lightweight or distinct
workflows. Do not simply defer them all. The earlier measured Get Modular
#291 job-time example remains a separate purposive sample.

Immediate decision from this inventory: compare cadence first, not a new
build/cache layer. Run the existing fast/focused checks against observed
failure classes and prove their early failure value before deferring any
heavy lane. Evaluate the existing exact-input mechanism separately from
cadence. The first implementation candidates remain a central reusable
policy with a thin caller and conservative final-head validation.

Next unresolved evidence: reconstruct draft/ready transitions and exact
merge candidate and required status identities; retrieve all applicable
workflow attempts, complete job pages and selected failing-step evidence;
classify actual changed inputs and measure wall-clock critical path, queue
and summed job duration without counting overlapping elapsed time as agent
idle time. Then replay the candidates in the existing isolated qualification
route, before proposing a real repository pilot. No executable workflow,
branch rule, security/release gate or runtime dependency changed here.

**Run index (reproducibility, not qualification evidence):** the IDs below
can be read at the owning repository's Actions run endpoint. All conclusions
must be rechecked against actual attempts for replay.

- `.github#612`: `49128869253`, `49128869197`
- `.github#611`: `49053384648`, `49053384632`
- `.github#610`: `49048406615`, `49048406683`, `49043419014`, `49043419070`
- `.github#609`: `49040753007`, `49040752998`
- `get-modular#288`: `49050309369`, `49046370399`
- `get-modular#287`: `49027342174`, `49026817216`
- `get-modular#286`: `49004600085`, `48999785597`, `48997735997`, `48976067957`
- `get-modular#285`: `48907784169`, `48907469971`, `48907060028`
- `extension-foundation#107`: `49175714896`, `49175714621`, `49175714620`, `49175714652`, `49174047943`, `49174048261`, `49174047902`, `49174047888`, `49166254156`, `49166254213`, `49166254151`, `49166254389`
- `extension-foundation#105`: `49163863469`, `49163863515`, `49163863797`, `49163863554`, `49160936789`, `49160936683`, `49160936745`, `49160936963`, `49159743375`, `49159743714`, `49159743404`, `49159743347`, `49159506346`, `49159505799`, `49159505875`, `49159505848`
- `extension-foundation#104`: `49158061691`, `49158062028`, `49158061594`, `49158061892`, `49156611120`, `49156610898`, `49156610892`, `49156610961`, `49154790061`, `49154789558`, `49154789603`, `49154789585`
- `extension-foundation#102`: `49154525535`, `49154526173`, `49154525544`, `49154525593`, `49139518836`, `49139518689`, `49139518986`, `49139518796`, `49137752063`, `49137751769`, `49137751755`, `49137751788`, `49137669303`, `49137668870`, `49137668825`, `49137668828`
- `live-module-updates#80`: `49193147773`, `49193148113`, `49193147822`, `49193147794`, `49190724055`, `49190723588`, `49190723536`, `49190723478`
- `live-module-updates#79`: `49187504344`, `49187504081`, `49187504021`, `49187504042`
- `live-module-updates#78`: `49186194906`, `49186194455`, `49186194408`, `49186194477`
- `live-module-updates#77`: `49179983997`, `49179983758`, `49179983872`, `49173788590`, `49173788478`, `49173788397`, `49171403173`, `49171402983`, `49171402935`, `49166837058`, `49166836682`, `49166836861`, `49165996853`, `49165996538`, `49165996560`, `49160960288`, `49160960066`, `49160960089`
- `engineering-foundation#545`: `48919051965`, `48919051955`, `48918786282`, `48918786268`
- `engineering-foundation#544`: `48900177393`, `48900177243`, `48900177573`, `48900177535`, `48899967158`, `48899967159`, `48899967226`, `48892237282`, `48892237219`, `48892237241`, `48892237196`, `48883169165`, `48883169302`, `48883169327`, `48883169396`, `48880482898`, `48880482959`, `48877811067`, `48877811119`, `48877811003`, `48877811062`, `48877622989`, `48877623015`, `48877622984`, `48872086591`, `48872086396`, `48872086606`, `48872086429`, `48872044972`, `48872044882`, `48872044840`
- `engineering-foundation#542`: `48664754199`, `48664754202`, `48664754298`, `48664754412`, `48646958866`, `48646958301`, `48638479516`, `48638479481`, `48638479217`, `48638479406`, `48607289365`, `48607290075`, `48606589949`, `48606589944`
- `engineering-foundation#543`: `48630224841`, `48630224779`, `48630224736`, `48630224586`, `48630197202`, `48630196509`

#### Choose the smallest mechanisms

| Option | Priority and proposed owner | Cost / complexity / confidence |
| --- | --- | --- |
| Defer expensive matrices on intermediate draft pushes, preserve focused feedback, qualify the exact final candidate | First; common lifecycle in central reusable workflows, local check declarations | High potential; medium / 5/10 / 8/10 |
| Use current affected selectors and narrow runtime/platform/task inputs | First; existing repository and Engineering Foundation tooling | High potential; medium / 6/10 / 7/10 |
| Cancel only obsolete speculative runs; stop redundant trigger paths | First; native Actions concurrency and trusted event routing | Medium-high potential; low / 4/10 / 8/10 |
| Reuse successful complete-input proof and matching build artifacts | Second; existing `ci-input-proof` and authenticated owner adapters | High where inputs repeat; medium-high / 7/10 / 6/10 |
| Native merge queue, optional batching of independent candidates | Conditional after measuring contention; use existing GitHub feature | Variable; medium / 6/10 / 6/10 |
| New Nix/Dagger build layer, external merge bots or remote cache service | Defer; benchmark only a specific measured gap; paid services out of scope | Unproven benefit; high / 8/10 / 4/10 |

These ratings are preliminary planning judgments, not qualification scores.
The current Get Modular workflow already has lane selection/evidence and its
`check:changed` route. Engineering Foundation already contains
[`ci-input-proof`](https://github.com/agent-teams-ai/engineering-foundation/tree/main/packages/ci-input-proof)
with a pure input-inventory comparison; it does not authenticate Actions
results, select tasks or grant merge authority. Reuse its qualified version
and existing adapters; do not blindly install the latest package. Use Nx
affected and declared task inputs only where an applicable Nx graph is
already in use or a measured experiment justifies it. Do not migrate every
repository to Nx, import a cache result as a passed check, or require Nx Cloud.
A third-party duplicate-skip action may be a research comparator, not a
replacement for the organization's complete-input evidence contract.

#### Extended cadence inventory and recommended integration

Research checkpoint, 2026-12-14: the first read-only run-count census is
complete for the selected 20 merged PRs. The existing Engineering Foundation
on-demand workflow is the strongest local reference; prefer adapting its
proven parts over introducing another CI framework. The detailed attempt/job
replay, isolated qualification, owner selection and consumer adoption remain
open. This is an advisory recommendation, not an executable policy change.

**Observed cadence.** For each repository, select the first five merged-to-main
PRs from the returned ten recent closed PRs. Read the latest 100 PR-triggered
Actions run records (two pages for LMU #76 to cover its creation time).
Match repository, head branch, PR creation-to-merge interval and PR number
when the run exposes an association. Count only the primary
`.github/workflows/ci.yml` path. Each record counts once with its latest
conclusion, not once per attempt; final means the run's head SHA equals the
PR's final head. This is a branch/time-based metadata census, not independent
proof of every run's source or a full attempt/job audit.

| Repository / sampled PRs | Runs | Final head | Earlier heads | Cancelled | Failed | Successful |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Get Modular](https://github.com/agent-teams-ai/get-modular/pulls?q=is%3Apr+is%3Amerged): 288, 287, 286, 285, 284 | 22 | 5 | 17 | 12 | 2 | 8 |
| [Extension Foundation](https://github.com/agent-teams-ai/extension-foundation/pulls?q=is%3Apr+is%3Amerged): 107, 105, 104, 102, 101 | 17 | 5 | 12 | 4 | 7 | 6 |
| [Live Module Updates](https://github.com/agent-teams-ai/live-module-updates/pulls?q=is%3Apr+is%3Amerged): 80, 79, 78, 77, 76 | 29 | 5 | 24 | 0 | 11 | 18 |
| [Engineering Foundation](https://github.com/agent-teams-ai/engineering-foundation/pulls?q=is%3Apr+is%3Amerged): 545, 544, 543, 542, 541 | 10 | 4 | 6 | 1 | 6 | 3 |
| Total | 78 | 19 | 59 | 17 | 26 | 35 |

59/78 (75.6%) run records refer to earlier heads; among those, 17 were
cancelled, 25 failed and 17 succeeded. The failures are counterevidence to
blindly deferring every check: early feedback can prevent expensive late
rework. A hypothetical final-head-only policy could remove at most those
59 observed records before accounting for added focused checks, retries,
rework, changed bases and necessary early native tests. This is not a
75.6% time saving. Engineering Foundation release PR #545 has no matching
primary CI run in this window; #542 has a failed matching final-head run.
Do not infer a missing required gate or an unsafe merge from this census:
their other release/authority routes and actual merge evidence were not
reconstructed. The earlier runner-time sample and this census overlap;
do not add them together.

Reproduce using GitHub REST `pulls/{number}` and
`actions/runs?event=pull_request&per_page=100&page=N` (paginate until older
than the PR creation). Representative exact run IDs:
GM #284: 48883126534, 48858366580, 48852917872, 48842767408, 48833160854,
48826215764, 48823710529, 48817700682, 48813444973, 48811052112, 48803321055;
EF #105: 49163863469, 49160936745, 49159743375, 49159505848;
LMU #76: 49159938414, 49158126969, 49156842122, 49154818184, 49149967909,
49149822680, 49137697841, 49137272952, 49136407969, 49136244142,
49136014020, 49135243109, 49134945548, 49134808722, 49133895832,
49128769648, 49116331262, 49116012093, 49115812561;
Foundation #544: 48900177535, 48892237282, 48883169165, 48877811062,
48872086591. Record full attempt/job pages and failure causes in the next
bounded replay; this census does not establish actual idle time, runner
minutes for all 20 PRs or counterfactual outcomes.

**Reuse existing source before selecting new tools.** The following immutable
snapshots are source observations, not proof that a common workflow has
already been installed across the organization.

- [Engineering Foundation full CI](https://github.com/agent-teams-ai/engineering-foundation/blob/c7253c803529f57aef94c259cdbcaefd75fe1b79/.github/workflows/ci.yml)
  uses labeled PR requests, merge-group, manual and main events.
  Its [PR Feedback](https://github.com/agent-teams-ai/engineering-foundation/blob/c7253c803529f57aef94c259cdbcaefd75fe1b79/.github/workflows/pr-feedback.yml)
  handles ordinary PR events separately, and its
  [CI feedback](https://github.com/agent-teams-ai/engineering-foundation/blob/c7253c803529f57aef94c259cdbcaefd75fe1b79/.github/workflows/ci-feedback.yml)
  retains advisory structured run observations. The existing
  [full-CI request helper](https://github.com/agent-teams-ai/engineering-foundation/blob/c7253c803529f57aef94c259cdbcaefd75fe1b79/scripts/request-full-pr-ci.mts)
  supports `pnpm ci:full -- --pr N [--wait]`, reuses a matching run,
  checks exact head/base and attempt, and reconciles uncertain requests.
  Reuse these semantics where appropriate, not its repository-specific
  labels, job inventory, or the separate machine-specific merge authority
  verbatim. Review reservation lifecycle, cancellation and retries before
  sharing; an uncertain request is not a reason to submit it repeatedly.
- [Get Modular CI](https://github.com/agent-teams-ai/get-modular/blob/f2810bdea9f98e6896313cfe105f8a5653654067/.github/workflows/ci.yml)
  already has trusted-base lane selection and same-PR cancellation. It
  still receives ordinary PR pushes; extend cadence rather than replace
  its selector. Its existing `check:changed` is a Foundation command.
- [Extension Foundation CI](https://github.com/agent-teams-ai/extension-foundation/blob/c581208a70f3983e15621591784f5ad637648ab0/.github/workflows/ci.yml)
  already handles merge groups and cancels obsolete PR runs. It starts
  Rust/Wasm and locked consumer qualification on ordinary PR events.
  Preserve the native/packed evidence and investigate deferral or selection.
- [LMU native checks](https://github.com/agent-teams-ai/live-module-updates/blob/52f3f7f323575d3974137f156b23b34e5d63bfde/.github/workflows/ci.yml)
  have trusted-base Node 26 selection, ordinary PR/main and manual triggers;
  no workflow-level concurrency group was present in that file.
  Preserve exact Node 24/26, PostgreSQL and Host evidence.
- [Sync Foundation PowerSync qualification](https://github.com/agent-teams-ai/sync-foundation/blob/1c7c283303074fc86219ce2ffe0d372e85b250e6/.github/workflows/powersync-qualification.yml)
  uses real PostgreSQL, PowerSync and browser/native Hosts, with ordinary
  PR/main triggers and a manual publication input. Keep publication
  separate from ordinary requested CI. The
  [Orchestrator architecture workflow](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/f57a851a59c4a0459401e0abbd5537963a687b8b/.github/workflows/architecture.yml)
  already cancels stale PR runs and has manual nested-growth selection.
  Its common growth, PostgreSQL and cross-platform jobs need separate
  affected-input and cadence decisions. Neither is an initial pilot writer.

**Tool selection, in order.** Native
[GitHub reusable workflows](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows)
and concurrency are the default transport/orchestration candidate; use
existing Actions dependency caches for installation and verified artifacts
for builds. [Nx affected](https://nx.dev/docs/features/ci-features/affected)
and [task inputs](https://nx.dev/docs/kb/configure-inputs) are useful in
existing Nx workspaces (Foundation and Orchestrator have Nx dependencies);
GM, EF and LMU do not need Nx merely to share cadence. Nx 24's task-level
selection is a candidate only if the actual consumer's reviewed version
supports it. Local caching does not persist across ephemeral runners by
itself. No Nx Cloud purchase. [Turborepo affected](https://turborepo.dev/docs/reference/run#--affected)
and [task caching](https://turborepo.dev/docs/crafting-your-repository/caching)
are alternatives, not an additional graph engine for the same workspace.
[dorny/paths-filter](https://github.com/dorny/paths-filter) is a path-selection
comparator, not a complete dependency or trust model;
[skip-duplicate-actions](https://github.com/fkirc/skip-duplicate-actions)
is a useful duplicate-run comparator, not an authenticated qualification
authority. Prefer the existing
[CI Input Proof contract](https://github.com/agent-teams-ai/engineering-foundation/blob/c7253c803529f57aef94c259cdbcaefd75fe1b79/packages/ci-input-proof/README.md):
it compares complete inventories only; collectors, authenticated successful
runs, eligibility and merge authority remain outside it.
[Nix binary caches](https://nix.dev/manual/nix/stable/package-management/binary-cache-substituter)
address reproducible build inputs, not PR lifecycle; defer Nix/Dagger and
third-party merge bots unless measured residual cost justifies a separate
bounded comparison. Rust's [CI/rollup precedent](https://rustc-dev-guide.rust-lang.org/tests/ci.html)
supports staged qualification, not a requirement to adopt bors.

**Recommended agent experience and ownership (proposal).** Keep the shared
workflow lifecycle and protected policy at the existing central owner;
Engineering Foundation owns portable development tooling and pure comparison.
Each repository declares its existing commands, lane/input mapping, required
result identities, supported platform/runtime profiles and explicitly reviewed
exceptions. Prefer the current consumer configuration and small pinned
`workflow_call` callers, not a second universal manifest or mandatory CLI.
Use the same conceptual operations across repositories:

1. Develop and push meaningful commits immediately in Draft. Run the existing
   focused local command (for example `check:changed` where available) and
   cheap remote feedback only when justified. Report the selected checks and
   reasons. Permit an explicit targeted native run when local evidence cannot
   catch a relevant failure. No automatic full matrix on ordinary draft pushes.
2. Request final qualification once for the actual snapshot, through the
   existing repository route. Prefer one explicit ready/request event, not
   both; a ready-for-review event need not start expensive CI if the selected
   policy uses an explicit final request. Support idempotent observation of
   a current request, not a label/dispatch loop. A later push or base change
   invalidates affected evidence and returns the candidate to unqualified;
   do not auto-relaunch the full matrix on every post-ready push by default.
3. Report a compact machine-readable observation using existing owner output
   mechanisms: PR, head, base, candidate/tree, policy revision, run/attempt
   link, selected lanes, reasons, outcome (deferred/running/passed/reused/
   not-affected/failed/unknown) and next action. Keep deferred/unknown
   non-mergeable; a skipped job's GitHub success is not actual evidence.
   Do not create another status database. A run request, observation and
   authorized merge are distinct operations.
4. After the exact required result and review pass, use the existing
   protected merge route. Native auto-merge/merge queue is optional and
   must not add a second full matrix by default. Use the actual merge
   candidate when required. Post-merge smoke/reuse only after verified
   identical applicable inputs and source success; direct-main, release,
   deployment and unknown evidence follow their applicable gates.

The first pilot should compare three concrete choices: (1) local workflow
convergence only, (2) central reusable cadence plus existing Foundation
mechanisms and two thin callers (recommended), (3) the second choice plus
native merge queue if contention warrants it. Preliminary incremental
handwritten production/integration and test LOC, engineer-days, and
confidence/reliability/complexity (U/N/C) are respectively:
(1) P 150–400, T 250–600, 2–5 days, 7/8/5;
(2) P 300–850, T 400–850, 3–7 days, 8/9/6;
(3) add P 100–300, T 200–500, 2–4 days to option 2, 6/9/7.
These are planning judgments for the same two bounded pilot profiles,
not empirical reliability, quotes, or a fleet rollout estimate. Exclude
generated files, documentation, external service and infrastructure work.
Option 1 is simpler but duplicates maintenance; option 2 risks an
overgeneralized central contract; option 3 may increase queue/retest cost.
Use the existing fixture and pilot acceptance below to falsify them.
Main-only deferral remains a separate risk decision, not a shortcut around
required pre-merge guarantees.

#### Staged execution, acceptance and stop conditions

1. **Inventory and counterfactual replay (read-only).** Select at least 20
   completed PR histories across representative profiles: Get Modular,
   LMU/EF and the central repository; include Engineering Foundation when
   its active lifecycle can be reconstructed. Capture all pages, attempts,
   commits/events, selected jobs, cancellations, queue/run intervals, actual
   candidate and base, workflow/ruleset versions and final merge outcomes.
   Inspect failed steps and a bounded set of logs to classify failures that
   a fast path could detect. Separate documentation, policy, ordinary code,
   native/packaged, and cross-repository changes. Replay each proposed cadence
   against the same histories; label unobservable and assumed outcomes.
   Estimate saved job time net of added focused checks and late rework.
   Do not extrapolate from the sample above to the entire organization.
2. **Isolated fixture proof.** Reuse existing CI/evidence test tooling and a
   disposable repository or representative fixture (not a production feature
   integration). Exercise five successive draft pushes, title/body edits,
   ready-for-review, manual focused/full requests, a post-ready push, base
   drift, a failing final candidate, a changed merge tree and a direct-main
   push. Preserve exact SHA/tree/base/policy binding and review requirements.
   The fixture must catch missing/failed/cancelled/forged results, stale
   receipts, renamed/deleted/shared inputs, selector changes, cache misses and
   untrusted candidate code. Replay previously observed failures to prove
   the cheap path is useful; use relevant real build/test commands, not
   mocked successes. Do not install a successor in a real consumer before
   this stage passes.
3. **Shadow and narrow repository pilot.** After authorization, first produce
   selection/cadence decisions without changing required results in Get
   Modular (large matrix) and a distinct smaller LMU/EF profile. Compare
   with actual selected job outcomes; correct every false omission. Then
   qualify and adopt one bounded change at a time via each repository's
   existing review/protection route. Do not maintain a permanent shadow
   CI matrix after the question is answered. Keep rollback to the prior
   pinned caller and exact existing checks available; no forced migration.
4. **Evidence reuse and optional queue.** Only after the lifecycle/selector
   is qualified, compare repeated exact-input tasks, trusted artifacts and
   same-tree post-merge smoke. Require a successful authenticated source
   run/attempt, complete relevant fingerprints, candidate/base/authority
   validation and fresh post-merge identity checks. Direct main, changed
   tree, release/publication and unknown evidence retain their full
   applicable route. Evaluate merge queues only if measured contention
   warrants them, and verify actual plan/visibility and installed rules.
   GitHub queue checks run on `merge_group`; existing required PR checks
   must permit entry first, so a queue alone does not eliminate PR CI.
   Rust-style rollups or batching may increase failure attribution/retest
   cost and are not an assumed first-pilot saving.
5. **Centralize the proven parts.** Maintain versioned common reusable
   workflows and evidence semantics at the existing owners. A local caller
   supplies event wiring, exact commands, inputs, trusted required names,
   supported matrix and applicable exceptions; use existing starter and
   repository adoption routes for thin callers. Verify repository access,
   ref pins and actual organization ruleset support; a template is not
   live inheritance. Prefer one reviewed update path, not one universal
   command list. Avoid a second scheduler or policy registry. Only expand
   after pilot evidence and owner selection; stop once measurable gains
   and the applicable guarantees are achieved.

#### Candidate PR lifecycle and safety

| Stage | Proposed default |
| --- | --- |
| Draft / iterative commits | Local `check:changed` or repository-equivalent; cheap trusted checks when useful; remote native/E2E on explicit demand or necessary high-risk inputs; no automatic full matrix on every ordinary draft push |
| Ready / final candidate | Preserve current successful or in-flight exact-candidate qualification started in Draft; run only missing or invalidated applicable lanes through the qualified event route; do not restart because the draft flag changed |
| Merge / merge group | Existing protected merge path first; auto-merge only where already authorized and every review/check requirement is met; revalidate affected work when base/candidate changes |
| Main / release | Exact-evidence smoke only under a qualified reuse policy; unverified/different/direct main and release/deploy use their applicable full checks |

Treat deferred work as deferred, never green. A conditional skipped GitHub
job can count as Success, while a workflow skipped by path filters can
leave a required check pending. Preserve an actual non-mergeable condition
until current applicable evidence exists, including after converting a
draft to ready or pushing again; test this through GitHub, not only YAML
inspection. Run a required aggregate when applicable, make the selection
trusted, and distinguish passed, not-affected, deferred, missing and failed.
Retain protected merge checks and current security/identity/admission
authority; never make a bypass part of the optimized normal route. Use
native event/concurrency semantics, not an agent's repeated polling.

#### Ready is not a new qualification input

Owner clarification, 2026-12-14: a Draft-to-Ready transition must not by itself
repeat successful qualification. Keep an explicit final-candidate qualification
request available while a PR is still Draft, so independent review and checks
can overlap. Do not require a new commit or repeated Ready/Draft transitions to
request it. The actual trigger must be qualified against GitHub's required-check
semantics; a manual `workflow_dispatch` run alone is not assumed to satisfy
required PR checks. Prefer an existing supported PR event or owner-approved
authenticated result route over a new status publisher.

Observed timeline cross-check (same bounded inventory as checkpoint 1): 17 of
20 sampled PRs had an explicit `ready_for_review` event in the returned
timeline; three Engineering Foundation PRs did not. In 12 of those 17, all
matched final-head run records had already completed successfully before Ready:
central #612/#611/#610/#609, Get Modular #286, Extension Foundation
#107/#105/#104/#102, LMU #80/#79/#78. The four EF PRs moved from Ready to merge
in 4, 5, 5 and 12 seconds respectively. Get Modular #288 also had a subsequent
head after its Ready transition. These are observed branch/time matches and
timeline events, not yet authenticated candidate/base or required-check proofs.
They show why moving every expensive run to Ready would be a poor default.

Required discriminator for the isolated event fixture and subsequent hosted
pilot:

| Observation at Ready | Expected behavior |
| --- | --- |
| Every required applicable check already passed on the current accepted candidate, base and relevant trusted inputs, with valid origin/freshness | Preserve that evidence; zero new expensive runs for this transition |
| Matching qualification still running | Keep it running and preserve its eventual result; do not cancel or duplicate |
| Some applicable lanes have no valid evidence | Select only the missing or invalidated lanes where omission/reuse is already qualified; otherwise follow full conservative route |
| Earlier check failed, cancelled, skipped unexpectedly, or evidence is ambiguous | Keep the failure or unmet requirement visible; no automatic success from Ready |
| Head, relevant base, merge candidate, trusted workflow, policy or other qualifying inputs changed | Invalidate affected evidence; requalify as required under the current rules |
| Metadata-only edit or repeated Draft/Ready without changed relevant inputs | Preserve current evidence and in-flight work; no new expensive run |

Read the actual latest eligible check suite/attempt and trusted publisher;
do not choose an old success over a newer failure. Respect GitHub's required
head/test-merge SHA, strict base freshness, status name and source rules.
Keep review, admission and release checks that have their own changed inputs.
A green check is not a blanket exemption, and this rule does not authorize a
merge when the current required evidence is incomplete.

References: [GitHub required status check troubleshooting](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)
and [PR workflow event semantics](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request).
No executable workflow or branch protection changes in this checkpoint.

#### Execution checkpoint 2: large-matrix pilot (2026-12-14)

Continue the existing [Get Modular PR #292](https://github.com/agent-teams-ai/get-modular/pull/292),
not a competing caller or new pilot branch. Its base is
`f2810bdea9f98e6896313cfe105f8a5653654067`; the corrected candidate is
`a57f64f52add5ae46695f0657017094d54cace4d`.
The first hosted candidate `b83243a487f67bf1735f30bda77bd6297a1b4c1d`
demonstrated draft deferral but failed the native matrix
([run 49216641636](https://github.com/agent-teams-ai/get-modular/actions/runs/49216641636)).
It exposed a real coupling between dynamic aggregate names and the existing
67-job release roster, plus a separate Windows Node 26 rollback
packaging/native provenance refusal. The latter remains unresolved; do not
weaken its assertion, inflate a timeout, or assume a successful retry
establishes the cause.

The corrected commit preserves all existing job identities, native matrix
lanes and execution step lists. It makes aggregate naming/eligibility
depend on the same impact result and requested output, fails closed on
missing or malformed output, and admits only the closed canonical naming
contract in the existing release roster parser. It also groups ignored
events per PR, distinguishes metadata-only edits from base retargets,
and extends existing rejection tests. The independent static model
covered 14 event and seven gate-state cases; it is not hosted E2E or a
native compiler run.

Hosted readback of the corrected exact candidate:
[ordinary Draft run 49302806819](https://github.com/agent-teams-ai/get-modular/actions/runs/49302806819)
completed successfully with exactly two executed jobs (CI impact selection
and CI impact contract tests), and the other jobs skipped.
[Ignored-event run 49302893703](https://github.com/agent-teams-ai/get-modular/actions/runs/49302893703)
completed as skipped. The current head check-run list had none of the three
canonical required OS aggregate contexts, and the PR remained Draft/blocked.
The explicit request label `ci:full:a57f64f52add` was applied once to the
same head/base after the fast run; verify the actual resulting run, every
required lane, release-roster rejection tests and independent review.
Do not re-request an already running or successful exact candidate.
A Draft success is not a full qualification or merge authorization.

The two inventories in this document use overlapping but different scopes
(20 PRs/four repositories/78 primary workflow records versus 20 PRs/five
repositories/166 all-workflow records). Neither is a measured percentage
saved and they must not be summed. Continue attempt/job and early-failure
classification on the retained sample, qualify actual GitHub Ready and base
change behavior before adoption, and only then move to the second profile.
Do not create a new shared runtime, skip live required checks, or roll out
fleet-wide before pilot evidence. Existing main documentation checkpoint
`98fd9f0557a99c46d079ed68dabcfb4ee08ac90c` completed both
[CI](https://github.com/agent-teams-ai/.github/actions/runs/49217796077)
and [Node 24](https://github.com/agent-teams-ai/.github/actions/runs/49217796149).

#### Execution checkpoint 3: hosted cadence and attempt audit (2026-12-14)

The first pilot remains Get Modular #292 only. The hosted candidate
`601a8e4370ae1310189c3dc13ddaba6a7e00a823` on base
`f2810bdea9f98e6896313cfe105f8a5653654067` passed the complete
[67-job roster, attempt 3](https://github.com/agent-teams-ai/get-modular/actions/runs/49310184132/attempts/3):
66 successful jobs (including all 54 native lanes and nine aggregates)
and one expected scoped documentation skip. The Windows packaging retry
passed but does not establish the earlier failure's root cause.
The [Draft run](https://github.com/agent-teams-ai/get-modular/actions/runs/49309938897)
recorded 27 seconds of executed steps, 37 seconds of executed-job
intervals and 54 seconds elapsed. The three full attempts together
recorded 24,052 seconds of steps and 24,327 seconds of executed-job
intervals after excluding retained duplicate timing records.
This is a single pilot observation including retries, not matched savings.

The actual Ready transition preserved the in-flight third attempt and
its eventual success without starting another native matrix. A metadata
edit and a later bot event produced only skipped jobs, not successful
required contexts. The platform's automatic reviewer-team request was
not an agent assignment. A real Draft base-retarget fixture used only
an immutable earlier-main reference in the same repository. Its
[alternate-base run](https://github.com/agent-teams-ai/get-modular/actions/runs/49360586929)
selected the full profile; restoring the protected main base cancelled
that obsolete run through native concurrency and created a
[new final qualification](https://github.com/agent-teams-ai/get-modular/actions/runs/49360701799).
The head and content tree remained identical, but the synthetic
merge SHA changed to `d2f0c33fb242b61cafccad200d7f2917a317a765`.
Do not promote the earlier green suite to the new candidate. The
[hosted evidence log](https://github.com/agent-teams-ai/get-modular/pull/292#issuecomment-7709638660)
retains the exact events and run identities. Final current-candidate
qualification, independent review, protected merge and post-merge
readback remain outstanding. No second pilot or fleet rollout.

The retained 166-workflow census now has complete job-page and attempt
readback: 170 attempts, 1,681 returned job records, including six
zero-job attempts independently confirmed through their attempt-specific
endpoints. Those six attempts ended in failure or action required;
their absence of jobs does not establish a cause. Exclude 157 retained
duplicate timing records across retries using job identity and unchanged
start/completion timestamps. Exclude skipped jobs and jobs without
recorded steps from the execution interval proxy. Sum actual step
intervals separately; neither is billing, CPU occupancy or agent idle
time. Earlier-head columns are subsets of the totals, not savings.

| Repository | Runs | Attempts | Job records | Executed-job seconds | Step seconds | Earlier-head job seconds | Earlier-head step seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| .github | 10 | 10 | 10 | 2,540 | 2,472 | 490 | 452 |
| get-modular | 11 | 13 | 871 | 192,083 | 189,625 | 95,733 | 94,301 |
| extension-foundation | 56 | 56 | 294 | 38,790 | 38,032 | 23,770 | 23,255 |
| live-module-updates | 34 | 34 | 112 | 11,063 | 10,717 | 6,217 | 6,009 |
| engineering-foundation | 55 | 57 | 394 | 164,365 | 162,558 | 101,820 | 100,688 |
| Total | 166 | 170 | 1,681 | 408,841 | 403,404 | 228,030 | 224,705 |

The sample contains 113.57 executed-job interval hours and 112.06
recorded-step hours. Earlier heads account for 62.42 step hours (55.70%).
These include useful failure detection and necessary qualification.
They are not removable work. Do not combine this inventory with the
overlapping 78-workflow sample or the separate #291 sample.
For #291, raw job timestamps included waiting/abandoned records;
executed-job intervals were 33.50 hours and recorded steps 33.05 hours,
with cancelled runs accounting for 36.64% of recorded step time.
The earlier 50.3% illustrative estimate uses raw timestamps, not this
corrected execution denominator.

The log audit found actionable early failures that blanket deferral
could hide: Get Modular
[governance](https://github.com/agent-teams-ai/get-modular/actions/runs/48997735997/job/150706937581)
at 43 seconds,
[spelling](https://github.com/agent-teams-ai/get-modular/actions/runs/49026817216/job/150801271152)
at 108 seconds and
[registry admission](https://github.com/agent-teams-ai/get-modular/actions/runs/48907469971/job/150414297072)
at 152 seconds; Extension Foundation
[trusted binding](https://github.com/agent-teams-ai/extension-foundation/actions/runs/49154789603/job/151209680958)
at 22 seconds and
[TypeScript](https://github.com/agent-teams-ai/extension-foundation/actions/runs/49154789558/job/151209680234)
at 26 seconds; Live Module Updates
[fixture lint](https://github.com/agent-teams-ai/live-module-updates/actions/runs/49190723478/job/151325068012)
at 281 seconds; Engineering Foundation
[offline package metadata](https://github.com/agent-teams-ai/engineering-foundation/actions/runs/48872086591/job/150292975322)
at 440 seconds and a
[native registry test failure](https://github.com/agent-teams-ai/engineering-foundation/actions/runs/48638479516/job/149481414065)
at 882 seconds. Some aggregate failures instead rejected abandoned
dependencies. These representative log classifications are not an
exhaustive root-cause diagnosis. The current cheap Draft contract route
does not prove detection of these unrelated governance or native errors.
Keep repository-owned focused checks and the full final gate.

Historical Get Modular #285–288 synthetic trees match their actual
squash trees. Ready-to-final-success elapsed time was 28m20s (#285),
already green 2m19s before Ready (#286), 26m58s (#287) and 63m50s (#288).
Central and Extension Foundation historical final runs were green before
Ready. These are elapsed event measurements, not time spent waiting
by an agent. The [readback notes](https://github.com/agent-teams-ai/.github/pull/613#issuecomment-7709488140)
retain the detailed historical audit. Matched after-cohort savings,
median blocked activity time and p90 regression are not established.
Keep the current post-merge proof fail-closed: later skipped events
or incomplete check-run inventory cannot authorize reuse.

#### Execution checkpoint 4: first pilot delivered (2026-12-15)

Get Modular [#292](https://github.com/agent-teams-ai/get-modular/pull/292)
is merged. Exact head `601a8e4370ae1310189c3dc13ddaba6a7e00a823`, base
`f2810bdea9f98e6896313cfe105f8a5653654067` and synthetic candidate
`d2f0c33fb242b61cafccad200d7f2917a317a765` passed the complete
[PR qualification, attempt 3](https://github.com/agent-teams-ai/get-modular/actions/runs/49360701799/attempts/3):
54 native jobs, nine successful aggregates, three other successful checks
and the one expected Scoped docs protocol skip (67 jobs, 66 success).
There was no newer unsuccessful qualification at merge. Exact-head technical
review, including a separate read-only agent review, found no blocking findings;
the two earlier inline threads remained resolved. The verified existing owner
route waived the self-approval restriction, not checks or technical review.

The actual squash `ac8b216952f2a86977d1d0d590c7ec773d33dbed` is on main.
Its tree `1cc48657c031a2da1e3911dacc8aa0ea7e58da67` equals the qualified
candidate tree; its sole parent is the qualified base. The author is
`iliya <iliyazelenkog@gmail.com>` / `777genius`, with GitHub/web-flow as
the permitted final committer. Fresh
[main CI, attempt 2](https://github.com/agent-teams-ai/get-modular/actions/runs/49433751235/attempts/2)
passed all 67 jobs, including documentation. The existing
[release version](https://github.com/agent-teams-ai/get-modular/actions/runs/49433751224)
reported `no-release` with empty releases/consumptions; ordinary
[npm release](https://github.com/agent-teams-ai/get-modular/actions/runs/49444800482)
independently accepted all 67 main CI jobs and confirmed that current public
versions were already on `latest`. Preparation succeeded with publication,
verification and promotion skipped. No package publication was requested.

Runner availability remains a demonstrated limit: three main macOS jobs were
cancelled with zero steps and explicit hosted-runner acquisition/capacity errors.
Only those jobs and their dependent aggregates were recovered. Earlier Git fetch
HTTP 403 and Windows subprocess timeout evidence remains retained; successful
recovery is not a causal repair. The final PR candidate's three attempts recorded
25,624 step seconds and 25,627 executed-job interval seconds after excluding
115 retained duplicate records; run creation to final update was 6h25m.
These are neither billed minutes nor developer idle time or measured savings.

This closes the first cadence delivery, not the organization-wide programme.
Draft feedback still does not prove early detection of all governance, lane,
typecheck, documentation or admission failures. The post-merge observer actually
returned `full / unavailable / trusted-policy`; this pilot changes trusted inputs,
so reuse is forbidden independently of its documented latest-run limitation.
Correct authoritative-run selection and positive/negative reuse qualification
remain at the existing observer/Foundation owners; reuse stays disabled.
Continue only bounded adoption: a distinct smaller LMU/EF profile and the proven
common workflow parts remain subsequent increments, with full native evidence
and existing protections. Prioritize existing early checks and concrete repeated
build/input work, not another scheduler or paid capacity. The matched after cohort
is undersized; the 30% runner-minute and 20% blocked-time targets, useful early
feedback coverage and p90 non-regression remain unproven. No fleet rollout.

#### Execution checkpoint 5: shared Foundation policy (2026-12-15)

Engineering Foundation [#546](https://github.com/agent-teams-ai/engineering-foundation/pull/546)
and release [#547](https://github.com/agent-teams-ai/engineering-foundation/pull/547)
delivered the opt-in shared workflow policy in public Foundation `4.4.0`.
The published source is `c8e9e9f168e9861042c868798ea419fb58951ab1`;
[publication](https://github.com/agent-teams-ai/engineering-foundation/actions/runs/49500677914)
and [main qualification](https://github.com/agent-teams-ai/engineering-foundation/actions/runs/49500678139)
passed. Registry bytes, integrity and provenance were verified against that
source. Central [#615](https://github.com/agent-teams-ai/.github/pull/615)
admits the versioned configuration shape; structural admission remains
`configured_not_qualified`, not a substitute for consumer CI.

Repositories declare managed workflow fields in their own CI YAML policy.
Installed Foundation owns event eligibility, concurrency, qualification names,
dependencies and first qualification guards. Its public
`agent-teams-foundation ci render <workflow-id> --consumer .` command writes
reviewable YAML to stdout; the ordinary Foundation gate rejects managed-field
drift. Consumers retain their commands, impact selectors, native matrices,
caches, artifacts and release owners. No new scheduler or executor was added.

Live Module Updates [#88](https://github.com/agent-teams-ai/live-module-updates/pull/88)
qualified exact head `45279d00cf225e12b7a719f8c45cdd39ff0925de` with
[both Node profiles](https://github.com/agent-teams-ai/live-module-updates/actions/runs/49514332550)
and [five native client profiles with one archive identity](https://github.com/agent-teams-ai/live-module-updates/actions/runs/49514332661/attempts/2).
Actual squash `5cab66e0859c92dc69ca7bb67685ae5e1f1ef555` has the qualified
candidate tree. Fresh [main native checks](https://github.com/agent-teams-ai/live-module-updates/actions/runs/49519769789),
[main client qualification](https://github.com/agent-teams-ai/live-module-updates/actions/runs/49519769889/attempts/2),
packed fixture, admission and CodeQL passed. No runtime publication was needed.

Get Modular [#295](https://github.com/agent-teams-ai/get-modular/pull/295)
qualified exact head `813aefd87c6b12daa63d0d5f48caab34067b98d6` with the
[complete PR roster](https://github.com/agent-teams-ai/get-modular/actions/runs/49523643164/attempts/2):
54 native jobs, nine successful aggregates, impact selection/contracts and
Node 24 compatibility, plus the expected Scoped docs protocol skip
(67 jobs, 66 success). Draft feedback passed without the native matrix;
Ready started no second matrix. Independent exact-head review passed.
Actual squash `276c5d68330c85a8217bea8ed3b2565c5915d5cc` has tree
`d9b122bef469635dd85213d6730eba82de2d2008`, identical to the qualified
synthetic candidate. The existing owner route waived only self-approval;
all required checks passed and canonical source/final authorship was verified.
[Release version](https://github.com/agent-teams-ai/get-modular/actions/runs/49537037515)
reported `no-release`, with empty releases and consumptions. Fresh
[main CI, attempt 3](https://github.com/agent-teams-ai/get-modular/actions/runs/49537037719/attempts/3)
passed all 67 jobs, including documentation. The existing ordinary
[npm release](https://github.com/agent-teams-ai/get-modular/actions/runs/49548278545)
independently accepted that exact source and CI attempt, confirmed every current
public version on `latest`, and completed preparation with publication,
verification and promotion skipped. No runtime package publication was needed.

Existing repository optimizations and every native runtime/platform profile
remain in place. Trusted policy changes require full qualification; evidence
reuse stays disabled. Nine Get Modular PR macOS jobs and two main jobs initially
acquired no runner and executed zero steps. Targeted recovery retained successful
work and reran only those jobs and their dependent aggregates; main Assembly
needed one further capacity recovery. LMU client recovery kept all five artifacts
within one attempt. These successful infrastructure recoveries
are not source repairs or measured savings. This bounded adoption does not
establish the 30% runner-minute or 20% blocked-time targets, a matched after
cohort, p90 non-regression or a fleet rollout. Runner capacity remains a
separate constraint; no paid capacity was enabled.

#### Organization-wide rollout plan (proposed, 2026-12-19)

**Outcome.** Each participating repository declares its CI cadence and the
checks it owns; qualified Foundation mechanisms provide the common behavior.
The rollout reduces redundant runner work while preserving each repository's
required results and real platform, security and release qualification.
This is a plan, not an instruction to change every repository at once.

**Existing baseline.** Foundation 4.4.0 and its opt-in workflow policy are
published; Get Modular and Live Module Updates have adopted the shared policy
as described above. Their existing source and adoption records remain owners of
their status.

**Reference status checked 2026-12-26 UTC.** The changed-path scope selector in
Foundation [#548](https://github.com/agent-teams-ai/engineering-foundation/pull/548)
remains an open draft at `a2172a84bfb497bfc959e00ecf9c4941732533d8`, not published
or adopted by a consumer. Historical Foundation
[full CI run 50382746052](https://github.com/agent-teams-ai/engineering-foundation/actions/runs/50382746052)
failed on 2026-12-18 at `294445a604730e8382ec9a30674f230e7245b38b` (attempt 1);
it is not a result for the current candidate. Inspect current jobs and exact
candidate inputs before any recovery. The Desktop optimization
[#1413](https://github.com/777genius/agent-teams-ai/pull/1413) merged on
2026-12-19 into #982's `feat/provider-migration-stage-1` branch at
`5f4086d2558489520f025d2e43549812bf0523ef`, not Desktop main or a fleet rollout.
Check live status before acting on these dated references. Do not restart
[#982](https://github.com/777genius/agent-teams-ai/pull/982) as part of this rollout.

**Ownership and contract.** Engineering Foundation owns shared cadence,
guarded result names, managed-field validation, gate execution and any
qualified reusable scope selection. Each repository owns its declarative
policy, trusted diff collection and selectors, actual commands, platform
matrices, required checks, artifacts and release rules. The central repository
owns this rollout guidance and the maintained starter; it does not install
configuration into consumers. A selector is not proof a check ran. Adopt only
published exact versions qualified for the consumer's runtime and dependency
policy; do not copy unreleased code or add another scheduler.

**Sequence.**

1. **Inventory and prioritize.** For each active, owned repository, record its
   owner, required checks, default branch, current CI configuration, relevant
   platform and release profiles, and recent comparable workflow attempts.
   Include retries, cancelled work and queue time. Rank by repeated runner
   time and congestion; classify inactive, archived, external and unsuitable
   repositories explicitly instead of assuming they need the same migration.
2. **Finish the common owner first.** Resolve the actual failures and obtain
   required review, final-head native CI, publication and package provenance
   for each missing shared capability. Prove the installed artifact against
   representative consumers, including an unclassified diff, a rename or
   deletion, missing inputs and a failed check. Do not promote draft selection
   code or infer production adoption from an isolated fixture.
3. **Pilot the next distinct profiles.** Preserve the delivered GM/LMU
   adoption. Evaluate Extension Foundation or another small library for one
   bounded profile, and agent-teams-ai Desktop for its native/packaged profile.
   Retain #1413's merged checkpoint on #982's branch; any further Desktop
   adoption needs its own assigned scope without changing or rerunning #982.
   Assess each repository's live workflow before choosing it; an inventory
   entry is not an implementation assignment or evidence of adoption.
4. **Migrate each additional repository in small cohorts.** Select the
   eligible exact Foundation version and declare the existing workflows, job
   roles, dependencies, required names and relevant path scopes. Render and
   review the managed fields, run drift validation, retain repository-owned
   native payloads and compare decisions with the old route. Unknown,
   incomplete or untrusted inputs require the repository's full applicable
   qualification. Preserve manual and release paths and retarget semantics.
   Exercise draft, ready, changed head/base, metadata-only, rename/deletion,
   failed or missing jobs, and applicable platform/release cases. Retire an
   old automatic caller only after its replacement and required result have
   been qualified and adopted; define a rollback to the former route.
   Candidate cohorts, subject to the inventory, include shared libraries
   (`node-or-bun`, `application-primitives`, `sync-foundation`), runtime and
   service repositories (`agent-runtime`, `agent-teams-orchestrator`,
   `account-gateway`), and application/UI repositories
   (`agent-teams-platform`, `agent-teams-frontend`, `ui-foundation`). Repositories
   under other owners, including Desktop, need their own local adoption. This
   list is a prioritization starting point, not a finding that these projects
   currently lack the mechanism or are ready for it.
   [Runtime's development pause](https://github.com/agent-teams-ai/agent-runtime/blob/main/README.md)
   remains in force; listing it here does not authorize CI or adoption work there.
5. **Make the default easy.** Once the pilot profiles qualify, update the
   central guide and maintained TypeScript starter with a minimal declaration,
   rendering and local validation commands, an example consumer migration,
   pinned version and troubleshooting. New repositories opt in at bootstrap;
   existing repositories adopt through their own change and evidence. Update
   templates only for qualified profiles and record explicit no-impact where
   applicable.
   The shared library owns reusable matching, fallback and workflow behavior;
   repositories declare only their own paths, commands and genuinely different
   policy. Provide safe defaults so a typical repository does not need to copy
   common scripts or fill in every optional setting. Document the smallest
   working configuration, the exact install, render and check commands, and
   actionable errors with a remedy. Supply complete examples for a small
   library and a native/packaged application, including an unknown change.
   Validate both examples with installed artifacts and have a consumer exercise
   adding a new scope using configuration alone. Record any unavoidable local
   adapter and its reason; repeated generic adapters are a signal to improve
   the shared API before extending the rollout.
6. **Measure and expand.** For each cohort compare matched completed PRs and
   all attempts before and after: runner minutes by OS, queue and execution
   time, median and p90 ready-to-qualified time, and early useful failures.
   Attribute cancelled runs and retries separately and record coverage changes.
   The earlier 30% runner-minute and 20% blocked-time figures are targets,
   not predictions; report an undersized cohort or unavailable activity data
   rather than inventing a saving. Continue only while benefits justify the
   operational cost; pause a profile on false qualification or a material
   regression and use its rollback.

**Completion.** A repository is migrated only when its declaration and
required-check mapping are reviewed, final-head/base tests and applicable
native/release checks pass, the replacement is active, and actual adoption and
limitations are recorded. The organization rollout is complete when every
in-scope repository is either migrated or has an owner-recorded reason and
next review point, the starter is updated, and cohort measurements are
reported. A draft PR, installed package or green feedback alone is not proof.
The usability requirement is met when the examples work as documented, a new
scope can be added without copying shared matching or fallback logic, and each
qualified profile retains its required checks.

#### Success metrics and bounded investment

For the first pilot, propose these **targets**, not measured results or new
fleet-wide obligations:

- At least 30% reduction in summed runner minutes per comparable completed PR.
- At least 20% reduction in median actual CI-blocked agent/developer time,
  measured where reliable activity evidence exists; otherwise report this
  as unmeasured and separately compare ready-to-qualified/merge elapsed time.
- No regression in p90 ready-to-qualified latency or useful early failure
  feedback that materially offsets the savings; no observed false
  qualification/unsafe merge in the positive and adversarial fixture set.
- No new paid capacity/service; no reduced required evidence or support
  matrix for the final applicable profile.

Collect matched before/after cohorts (initial target 20 completed PRs per
cohort across the two pilot profiles, or explicitly report an undersized
sample); compare p50/p90, cancelled runner minutes, number of heavy runs
per PR, time to first actionable failure, final rework, actual idle time
where available, and completed qualified PRs per active development hour
where that denominator is observable. Compare comparable risk and size.
Do not sum overlapping elapsed times or infer agent idleness from CI alone.
One-shot measurements and fixture performance are not fleet productivity.

As an illustrative model, avoiding all four cancelled Get Modular runs
above without changing any later outcome would remove 50.3% of that
sample's job time before adding focused checks; actual recoverable time is
unknown. A separate throughput model: if CI blocks one third of productive
elapsed work and that blocked fraction falls by 60%, total elapsed work
falls by 20% and fixed-scope throughput rises by 25% under otherwise
unchanged conditions. Neither assumption has been established for Agent
Teams. Measure rather than promise an organization-wide percentage.

Initial implementation budget for the bounded pilot, pending inventory:
existing-mechanism reuse first; roughly 300–850 changed production/tooling
and integration LOC plus 400–850 fixture/qualification LOC across central
owners and two callers, not a quota. Complexity 6/10, reliability target
9/10, estimate confidence 6/10. If existing code already covers a
requirement, the incremental implementation is zero. Stop/reassess if
the new design requires a general scheduler, broad permission changes,
unqualified omission, or effort outside this bounded comparison. Reuse
the current CI simplicity plan for already-assigned central work; this
proposal is not authorization to implement, adopt or change protections.

References for the proposed decisions:
[GitHub reusable workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/reusing-workflow-configurations),
[required-check semantics](https://docs.github.com/en/pull-requests/reference/status-checks),
[merge queue requirements](https://docs.github.com/en/enterprise-cloud%40latest/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue),
[concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency),
[Rust CI and rollups](https://rustc-dev-guide.rust-lang.org/tests/ci.html),
[Nx task-based affected](https://nx.dev/blog/nx-24-release),
[duplicate-skip comparator](https://github.com/fkirc/skip-duplicate-actions).

### Research baseline and acceptance

The 2026-12-14 central-repository documentation change at
`73df1f5457bd5d4a207c51e316bd8533ed22128b` completed
[CI in 264 s](https://github.com/agent-teams-ai/.github/actions/runs/49210572589)
and [Node 24 compatibility in 223 s](https://github.com/agent-teams-ai/.github/actions/runs/49210572459)
in parallel. In those specific jobs the runner start delay was only seconds;
the full `pnpm check` accounted for most elapsed time. These observations do
not establish a fleet average. The initial source inventory also found
different event/cancellation definitions in Get Modular, Extension Foundation,
Live Module Updates and Engineering Foundation.

Use existing GitHub Actions data to measure representative draft-to-merge
histories, including aborted runs, repeated unchanged work, required-path
latency, queue time, runner minutes, time to first useful failure and the
number of intermediate pushes. Compare a small pilot in the existing owner
before fleet adoption. Distinguish time saved by avoiding runs from time saved
by parallelism or reusing evidence; report measured savings, not invented
percentages. Validate the actual event, exact candidate/base inputs, trusted
result issuer, stale or missing evidence, failed/skipped selected jobs,
changed merge tree and direct-main/release routes. Keep the current accepted
required checks and release/security guarantees until an owner-reviewed
successor is qualified and explicitly adopted.

Relevant precedents to evaluate, not wholesale migrations:

- [Rust compiler CI: small PR checks, bors final qualification and rollups](https://rustc-dev-guide.rust-lang.org/tests/ci.html)
- [GitLab: skip draft merge-request pipelines](https://gitlab.com/gitlab-org/gitlab/blob/master/doc/ci/yaml/workflow.md)
- [GitHub: reusable workflows and centralized configuration](https://docs.github.com/en/actions/reference/workflows-and-actions/reusing-workflow-configurations)
- [GitHub: organization ruleset workflow limitations](https://docs.github.com/en/enterprise-cloud@latest/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/troubleshooting-rules#troubleshooting-ruleset-workflows)
- [GitHub: merge queues and merge-group checks](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue)
- [Nx: affected tasks](https://nx.dev/docs/features/ci-features/affected)

Route the findings into the existing
[CI delivery simplicity workstream](plans/ci-delivery-simplicity-20261210.md)
and the relevant repository adoption records after the owner selects a policy.
This open question changes no executable workflow, branch protection,
required status, admission contract or release policy.

## References

- [GitHub Actions path filters and diff limits](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onpushpull_requestpull_request_targetpathspaths-ignore)
- [GitHub Actions job conditions and skipped-check behavior](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-jobs-with-conditions)
- [GitHub Actions reusable workflows](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows)
- [GitHub Actions workflow concurrency](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#concurrency)
- [GitHub Checks API: list checks for a commit](https://docs.github.com/en/rest/checks/runs#list-check-runs-for-a-git-reference)
- [GitHub REST: PRs associated with a commit](https://docs.github.com/en/rest/commits/commits#list-pull-requests-associated-with-a-commit)
- [GitHub Actions dependency caching and trust boundaries](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching)
- [GitHub Actions workflow artifacts](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts)
