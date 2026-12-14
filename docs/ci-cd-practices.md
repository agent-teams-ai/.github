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
| Ready / final candidate | Exact applicable qualification once for current head/base; execute required native and integration lanes; report real failure or evidence-based omission explicitly |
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
