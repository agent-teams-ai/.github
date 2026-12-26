# Governance

Agent Teams repositories use explicit ownership and reviewed architectural
decisions.

- The organization baseline owns community defaults, immutable shared
  architecture standards, and generic dependency update hygiene.
- Engineering Foundation owns reusable development tooling and conformance
  engines.
- Each product repository owns its domain model, bounded contexts, contracts,
  security classification, operational policy, and accepted ADRs.
- A shared preset may provide defaults but cannot silently redefine product
  ownership.
- Dependabot Security Updates remain the fallback owner of vulnerability update
  pull requests until Renovate is installed and verified for the organization.
  A repository must not run both systems as competing security-update PR owners.

Architecture decisions begin as proposed. They become accepted only after the
repository's documented approval authority confirms them. Pull request merge is
not itself proof of product approval unless the repository explicitly says so.

## Shared Engineering Practices

The [Engineering Quality Standard](docs/engineering-quality-standard.md) is the
maintained common-practice baseline for planning, implementation and review.
Repository AGENTS.md and CLAUDE.md files link to it explicitly; GitHub does not
supply those instructions to every agent automatically. Product-specific rules,
commands and conformance evidence remain owned by each repository.

This baseline is not another version of the immutable Feature Module Standard.
It does not alter accepted ADRs, adopt a successor or change a consumer pin.
Changes to versioned architecture requirements follow their existing publication
and consumer-adoption processes. Linking a policy never certifies existing code.

## Feature Module Standard Ownership

The [new repository bootstrap](docs/repository-admission.md#new-repository-bootstrap)
requires explicit full FMS adoption for new owned production repositories
created from 2026-10-22 UTC and older owner opt-ins, including SDKs. This is a
reviewed onboarding obligation, with a failing configuration gate and independent
inventory backstop; it does not cause automatic GitHub inheritance, a fleet
migration or semantic qualification.

The organization owns the immutable language-neutral Feature Module Standard
baseline and its append-only version registry. Adoption is never automatic.
Each adopting product repository owns one local adoption profile that declares
scope, topology mapping, extensions, deviations, and deterministic enforcement.

The organization baseline cannot define a product's domain model, bounded
contexts, package identities, technology choices, accepted decisions, or
conformance claim. A local profile may strengthen the standard or record an
explicit owned deviation, but it cannot silently reinterpret the central
version. A central successor does not affect a repository until that repository
explicitly adopts it.

## Executable Specification Ownership

Engineering Foundation owns the generic, development-only capability mechanism:
schema loading, deterministic validation adapters, fixture execution, property
test support, and machine-readable evidence. Product repositories remain the
only owners of their domain vocabulary, schemas, guards, transitions, runtime
binding, compatibility promises, and migrations. A foundation capability cannot
turn a proposed product model into an accepted one.

Adoption must bind a repository-owned specification or model to positive and
negative fixtures and an exact deterministic gate. Do not add Ajv, fast-check,
XState, another package dependency, or enable a capability merely to claim
compliance. Cross-repository dependencies require a named owner, artifact, and
gate. Use explicit `N/A` instead of an empty dependency or placeholder model.

AI tools may propose changes or review evidence, but they are never an approval
authority. Required executable-specification gates run deterministic local
tooling in CI; they must not require hosted AI inference, credentials, or
availability.

## Maintainer identity resolution

The canonical GitHub login for the organization's owner and designated
`main-maintainer` is **`777genius`**. These are role/account references to
the same maintainer, not separate people or a request to find another
maintainer.

Owner clarification, 2026-12-11: an agent explicitly authorized to work for
the owner performs that maintainer's review and delivery responsibilities
through the verified owner account. The agent is not another GitHub person;
the role name does not require a second account or an additional human.

Before acting on a `main-maintainer` task, an agent must verify the
authenticated GitHub account for the active connection and compare its
login exactly with `777genius`. Do not infer identity from a display name,
email, repository ownership, prior chat, or the requested team name. If the
authenticated login is `777genius`, the agent is acting as the designated
main maintainer for tasks within that account's granted repository and
ruleset permissions. If it is another login, do not claim to be
`main-maintainer`; preserve that contributor's identity and route the task
according to the applicable review policy.

This identity mapping does not turn an author's review into an independent
approval. GitHub rejects self-approval of an authored PR. For an owner-authored
PR, read the target repository's live ruleset and use only an already-configured
owner bypass when that exact authenticated account is an eligible bypass actor,
the owner explicitly directs the merge, and every required exact-head CI,
security, E2E, source-identity and release gate has passed. Never use the
mapping to bypass a required check, manufacture an approval, change reviewer
assignments without authorization, or modify branch protection.

This is the current owner clarification for organization-owned repositories.
Before treating older copied agent-review wording as a requirement to find a
different person, apply this section and the [existing owner merge route](#github-plugin-merge-route).
That reconciliation does not waive an independently required technical review,
unresolved findings, checks, release prerequisites or live access controls.
Repository instructions should link to this authority instead of maintaining
another copy of the identity or delivery policy.

## Pull Request Review Assignment

- An AI agent must not request or assign a reviewer, team, bot, or review service, or alter an existing reviewer assignment, unless the user explicitly instructs it to do so. Do not infer permission from CODEOWNERS, a required-review rule, a PR template, or an unassigned PR.
- Without that instruction, the agent performs a complete self-review of the exact current diff, including correctness, security boundaries, compatibility, failure paths, and tests; fixes every actionable in-scope finding; and repeats review → fix → verification until no in-scope actionable findings remain. Record the reviewed HEAD and concrete findings on the PR.
- Self-review is not an independent approval. Never submit or describe an author review as APPROVED, and never use it to satisfy an independent-approval rule. Existing branch protection, required checks, CODEOWNERS, and repository approval policies remain authoritative; do not weaken their configuration. An already-configured owner route may waive the GitHub approval restriction only under the [documented owner merge conditions](#github-plugin-merge-route); it does not convert self-review into independent approval.
- Before stopping for an absent approval, resolve the actual actor and applicable delivery route through [maintainer identity resolution](#maintainer-identity-resolution). If an independent approval is still required by that route and none has been provided, keep the PR open, report the exact requirement, and continue all independent work. Request or assign a reviewer only after the user explicitly authorizes that action. Never self-approve, invent a reviewer or create an unconfigured delivery route.


GitHub does not inherit the organization pull request template into a repository
that defines a local override. Every local override must mirror the
executable-specification evidence block: schema or contract and version,
positive and negative fixtures, and the exact deterministic gate or an explicit
`N/A` with ownership rationale.

## Executable Specification Ledger

The machine-readable
[`governance/executable-spec-qualification.json`](governance/executable-spec-qualification.json)
ledger is authoritative for the active repositories in its dated scope.
It records specification maturity, implementation qualification, deployment qualification,
owners, dated evidence coordinates, and exact deterministic commands as
separate claims. JSON Schema validates the strict structure; generic cross-field
checks prevent unverified snapshots from implying qualification. Repository
qualification values are owned by that ledger rather than mirrored in validator
code; newer pending registrations use the bounded supplement below.

Checked-in scope consistency is anchored separately by the dated,
human-reviewed GitHub API snapshot in
[`governance/organization-repository-inventory.json`](governance/organization-repository-inventory.json).
Individually observed repositories awaiting a complete census use the
[pending registration supplement](governance/repository-registration-supplements.json)
and its [owning registration guide](docs/repository-registration.md). The one
canonical reader reconciles their identities without redating the historical
snapshot, inventing qualification or deciding Docs applicability automatically.
Validation requires its exact repository names, IDs, archived split, and default
branches to reconcile with the ledger. Its structural checksum detects
inconsistent checked-in edits. A coordinated edit of the inventory and ledger,
or repository drift after the observation date, requires a fresh authenticated
API audit to detect. Neither the snapshot nor its checksum is remote attestation,
a CI-enforced live completeness gate, or continuous inventory monitoring.

Required-check entries are a dated GitHub rulesets API observation with ruleset
and integration IDs, repository-scoped evidence endpoints, HTTP status, and
observation date. An `observed_absent` record means a dated successful query
returned no repository rulesets; it is not an enforcement claim. They are not a
claim of continuous live audit. Approval
metadata currently requires zero approvals because review approval is disabled
and a one-approval rule would deadlock a single-member organization.

The scope is the active, non-archived governance and product repositories.
Archived one-shot security canaries are explicit exclusions in the ledger;
they are not silently omitted. Do not copy repository applicability into another
human table: the JSON ledger owns qualification values within its dated scope,
and the bounded supplement owns only the newer pending observations described
above. Evidence entries are dated, human-reviewed Git revision/path/blob coordinates.

New repositories inherit the organization security and immutable Actions
defaults, but they begin architecturally unqualified. A repository must receive
an owned ledger record, scoped evidence, and deterministic gates before any
implementation or deployment qualification is claimed.

## Documentation Protocol Admission

The frozen stable3-compatible
[`governance/docs-protocol-policy.json`](governance/docs-protocol-policy.json)
is an immutable compatibility snapshot for already-pinned consumers. The current
[`governance/docs-protocol-policy-v2.json`](governance/docs-protocol-policy-v2.json)
is the sole evolving admission authority and must reconcile exactly with the dated active
repository inventory. Validation locks the stable3 bytes and proves that its repository
identities remain represented in v2, while lifecycle, admission, and Cohort fields evolve
only in v2. New individually registered repositories remain pending in the
bounded supplement until the coordinated historical handoff; those records
cannot admit a Docs consumer or override an existing v2 decision.
The compatibility copy therefore cannot become a second mutable source of truth
or block a v2 migration. A consumer pinned to the stable3 schemaVersion 1 projection still
uses v2 for every current lifecycle and admission decision: pending classification,
revocation, suspension, ineligibility, or any other non-admitted v2 state fails closed even
when the frozen compatibility snapshot still says admitted. Foundation
produces `@agent-teams/docs-protocol` but is not a protocol consumer. Product
consumers own their profiles and cannot claim admission without an exact package
version, pairwise-distinct profile/caller/qualification paths, the nonzero
consumer revision containing those artifacts, a separate nonzero immutable SHA
for the central reusable-workflow target, evidence paths, and the fixed
`pnpm docs:protocol:check` gate.

The reusable workflow accepts no command input and no secret. OIDC authorization,
non-OIDC structural verification, exact Cohort qualification on a fresh runner, and the
untrusted repository semantic gate are isolated jobs. The required semantic job fails
closed unless every trusted job succeeds. v2 qualification installs the centrally authorized
exact Cohort graph only into a fresh trusted temporary root, never consumer-provided
`node_modules`; lifecycle hooks and pnpmfiles remain disabled. The installed package tree is
bound before execution to the central expected package versions and SRI values, then the
receipt verifier rechecks the same isolated bytes after execution.
This repository does not claim that GitHub
automatically applies reusable workflows, packages, profiles, or required checks
to new repositories. Follow [repository admission](docs/repository-admission.md)
for the reviewed consumer change and governance update.

The external Craig fork remains explicitly exempt with review triggers. The
obsolete Platform private/GitHub Free Docs exception is retired as recorded in
[the dated retirement evidence](governance/evidence/docs-admission/platform-required-check-exception-retirement-20261019.md).
Platform's local and CI documentation gate remains mandatory; its remote Docs
required-check enforcement gap remains explicit. Continuous live inventory
drift audit runs every six hours with a dedicated read-only organization credential
and fails unless visible private repositories match the organization total. ReviewRouter,
Codex authentication, and interactive user credentials must not be repurposed for it.

The internal checksum hashes lexically sorted `path`, NUL, Git blob SHA, and LF
records with SHA-256. It detects inconsistent edits inside the ledger; it does
not prove that remote Git objects exist or that a revision contains those blobs.

Qualified Docs Cohort generations are explicit authority. Existing v1 records,
events, and digest domains are immutable. Cohort v2 binds exactly five named
coordinates with three direct roots, two exact transitives, and a closed
dependency graph; package count, schema shape, and installed modules are never
generation selectors. A v2 qualification receipt is supporting evidence only
when bound to an immutable execution envelope and never replaces hosted central
consumer CANARY evidence.

## Organization Security Defaults

The live organization code-security defaults and their limitations are recorded
in [`governance/code-security-defaults.json`](governance/code-security-defaults.json)
and [the security baseline](docs/organization-security-baseline.md). Configuration
`266049` is enforced for new public repositories and configuration `266048` is
enforced for new private and internal repositories. Dependabot owns security
updates only; Renovate owns routine version updates.

Do not assume that a transferred repository received an organization default.
Audit and explicitly apply the visibility-appropriate configuration after a
transfer. Platform was observed public on 2026-10-19. The older private-repository
exception `platform-private-required-checks-github-free` and its references in the
dated security, Actions and executable-specification snapshots remain historical
evidence. The current Docs policy no longer references that exception. The live
observation found only the identity ruleset, so it does not establish remote Docs
required-check enforcement.

The dated Actions posture is recorded separately in
[`governance/actions-policy.json`](governance/actions-policy.json). Default
workflow permissions are read-only and workflow approval is disabled. Immutable
action-reference enforcement is enabled organization-wide. Its historical
Platform GitHub Free exception reference does not reactivate the retired Docs
waiver and does not weaken immutable action-reference enforcement.

## Commit and pull request authorship

### Contributor identity and agent environments

Human contributors use their own configured Git name and email. Agents working
for them preserve that person's attribution, including the original author of
imported contributions and the actual committer. These identities may differ.
Do not replace another contributor's identity with `777genius` or the owner's
name/email merely because the repository belongs to this organization.

The ChatGPT web setup workaround is for new work explicitly performed on behalf
of the owner. Apply the owner identity recipe below only after confirming both
the authenticated GitHub account `777genius` and the task's authorization to
publish that owner's work. Use repository-local configuration when configuration
is needed; never change global Git identity or rewrite existing contributor
commits to satisfy this recipe.

An agent can identify ChatGPT web from explicit execution-context information.
The model name, a workspace path, `CODEX_HOME`, or missing `gh` alone does not
establish that environment or the human actor. ChatGPT sessions belonging to
other contributors use those contributors' identities. When context is unclear,
preserve a valid existing identity and resolve missing actor information before
publishing instead of guessing the owner's identity.

This clarification does not change the identity checker: external human
contributions retain their own attribution, while source commits attributed to
the owner still satisfy the owner-specific requirements below in every tool.
It does not grant repository access, replace required review, or exempt an
agent from branch protection and CI.

### Owner-generated commits

The maintained owner requirement is defined once in
[`governance/commit-author-identity.json`](governance/commit-author-identity.json).
Automation explicitly operating on behalf of `777genius` generates proposed
changes with the canonical local owner Git name/email. The human owner opens
owner release PRs after inspecting the exact generated diff, head SHA and base
SHA. An author-email merge flag cannot transfer PR authorship. Bot PRs must be
replaced by a human-opened PR, except the Renovate PRs described below; rewriting
an external human contribution as the owner is forbidden. Known Bot/GitHub
and known Codex/OpenAI source commit authors are rejected. Owner source commits
require both raw author and committer to use the exact email
`iliyazelenkog@gmail.com` and either exact name `iliya` or `Илия`.
The owner approved the `Илия` alias on 2026-10-23 for commits produced by the
GitHub integration; newly generated local commits still use canonical `iliya`.
Aliases do not authorize alternate emails or name normalization.
GitHub/web-flow is not an owner source committer exception. External human
contributions retain their original author and committer, including GitHub's
technical committer. The generated final squash after merge has the owner's
GitHub committer/display-name exception and is verified separately through `gh` or the connected GitHub plugin.

The trusted reusable identity workflow reads GitHub metadata and inert caller
bytes, never PR code. It checks every commit (paginated, at most 250; split larger
PRs), preserves external human author metadata, and checks exact accepted owner
names and the exact owner email on owner-associated commits. Unassociated commits
bearing a canonical or alias owner name are classified case-insensitively and also
require exact accepted identity bytes. An associated external contributor sharing
an owner display name retains their original attribution. This checks metadata, not cryptographic owner
identity. It rejects Bot PR authors even when every source commit is owner-authored.
The narrow Renovate exception below is the only other route.
During a checker run, a same-head Bot PR also blocks success on a human PR.
GitHub commit statuses belong to a SHA, not a PR number: a Bot PR can reuse a
previously green owner head, and GITHUB_TOKEN-created PR events are suppressed.
A per-SHA status alone therefore does not guarantee PR-specific UI merge safety.
Publishers serialize by repository without cancellation and wait in a queue; same-head open PR
ownership is re-read as the final metadata operation before success, after the
complete live PR/head/base reread.
Pending and terminal `commit-author-identity` statuses bind the independently
observed head; transport errors and head/base movement fail the job without
publishing success. An unavailable status write cannot guarantee revocation of
an older green status; qualify that boundary before relying on merge prevention.

The reusable implementation is pinned by each consumer. Current policy and the
caller template are read together from an immutable observation of the trusted
central default branch, then rechecked before success. They are maintained
central guidance, not an architecture content-pin migration. The check rejects
removed or broken callers and changes beyond the allowed remote pin upgrade,
including changes to the central local reusable target.
Immutable Git tree mode/blob checks reject symlink or submodule replacements
even when the Contents API resolves identical bytes. Remote callers may upgrade
only their nonzero immutable 40-SHA pin when both base and head exactly match
the trusted canonical template. The new target must be a regular Git file with
the same blob as the independently observed reviewed current central-main
implementation; both are rechecked before success. This approves only the
workflow artifact bytes, not the whole pinned repository. Other caller changes
and central local reusable changes require a staged reviewed successor and
required-check cutover; a deleted caller cannot certify itself. First installation
is a reviewed bootstrap. The audit retains its implementation-byte verification.

The optional `owner.name_aliases` array augments the canonical name. Missing or
empty arrays retain canonical-only admission. Present aliases must be nonempty,
trim-stable strings without Unicode control, format, line-separator or
paragraph-separator characters; exact duplicates, including the canonical name,
are invalid. Ordinary internal spaces are allowed only in explicitly configured
aliases. Admission compares exact bytes without trimming or case folding.
The alias-aware verifier and owner merge guard must be adopted together. Older
pinned verifier implementations ignore this additive policy field, so adding
the field alone does not activate aliases or complete the protected source
transition and consumer pin upgrades.

The optional `renovate_pull_requests` policy is the only Bot exception. It lists
exact repositories and the Renovate app account by numeric ID, login and type.
In a listed repository a Renovate PR passes only when all of this comes from
GitHub's own data:

- the PR author is that account and the head branch is in the same repository;
- every commit is linked to that account, has its exact noreply address, and has
  a valid GitHub signature with `web-flow` as the committer;
- the last push of the head branch was made by that account and points to the
  checked head;
- every open PR with the same head satisfies the PR author rule.

A person's commit in the PR, or a person as the last pusher of the head, makes it
fail, so continue such work in a human-opened PR. Unlisted repositories, other Bots and human PRs keep the rules
above. Older pinned verifiers ignore this field and still reject Renovate, so a
listed repository also needs the pin upgrade.

Native commit-email restrictions failed the TEST rebase merge qualification;
they are supplementary unproven posture and are not shipped as enforcement.
The canonical default payload requires the exact head status from GitHub Actions
integration `15368`, on `~DEFAULT_BRANCH`, active and without bypass actors.
The [native owner delivery route](docs/engineering-quality.md#documentation-merge-timing-native-owner-route-2026-11-25-utc)
has completed Central v4 source, policy, installation and permanent-enforcement
prerequisites. The ten owner PR-only grants were subsequently installed on
2026-11-26; the [installation and practical merge report](governance/evidence/docs-source-successor/native-owner-grants-20261126.md)
records their exact scope, owner readbacks and the separate Central early-merge
qualification. The [earlier deferred-delivery snapshot](governance/evidence/docs-source-successor/runtime-admission-source-successor-v4-permanent-owner-delivery-20261126.md)
retains its dated no-grant observation; it is not the current installation state.
Use the ordinary protected route or the installed owner PR-only route within
the assigned scope, after a fresh actor, ruleset, source and review check.
The PR-only grant does not permit a direct push to protected main.

The compatible canonical policy and qualified immutable v4 source accept only
the declared optional owner PR-only profile; acceptance does not install it.
Use requires actual installation, fresh owner-full readback and the applicable
qualification. Default onboarding and immutable source locks retain their
no-bypass requirements. Use remains limited to explicitly assigned, reviewed
documentation and wider delivery scope explicitly authorized by the owner;
source identity, release gates and task ownership remain mandatory.
Installed configuration and an actual completed merge are separate claims.
Other repositories do not inherit this exception automatically.
Installation and actual merge qualification remain maintainer operations;
this default policy alone does not establish enforcement outside the recorded
installation or automatic inheritance on Free.
Future owned repositories use the bounded [commit identity onboarding route](docs/repository-admission.md#commit-identity-onboarding)
to prepare the caller, inspect a write-free plan and apply owner-reviewed additive settings.

When authenticated `gh` is available, owner-generated agent changes use the fresh actor guard in
[`scripts/merge-owner-pr.mjs`](scripts/merge-owner-pr.mjs) for squash merges.
Supply `--repository`, `--pr`, the reviewed exact `--expected-head`, an ordinary
Conventional Commit `--subject`, and `--body-file` containing the complete
reviewed commit body, including every issue reference. The guard freezes those
body bytes, requires authenticated User/777genius and a live open User/777genius
PR on that head, then invokes `gh pr merge` with explicit squash, canonical
author email and head matching. Bot staging PRs must never be reopened or merged.
External human PRs retain their existing PR and attribution through the
contributor-preserving flow; this owner guard refuses them.

After merge the guard independently reads the actual PR and final commit,
verifying merged state, owner author account, exact email and full supplied
message/refs. GitHub's technical final committer and owner display name are
allowed. A mismatch or transport failure is reported for inspection, never a
history rewrite or automatic retry. The guard neither grants checks nor bypasses
or changes protection; a queued or otherwise unconfirmed merge is not success.

### GitHub plugin merge route

Owner direction recorded on 2026-11-02: agents running in ChatGPT with the
connected GitHub plugin may merge owner PRs through its `merge_pull_request`
operation. An unavailable `gh` CLI, CLI guard or `authorEmail` parameter is not
by itself a blocker and does not require another owner permission request.
The CLI guard remains the preferred route when available.

Before the plugin merge, independently read the authenticated User/777genius,
the live open non-draft User/777genius PR, its exact reviewed head and base,
and the complete head-bound source commit list. Apply the same owner-only
source identity rules as the CLI guard; preserve external contributions through
the contributor-preserving flow.

Choose the merge path from the **live target repository ruleset**, not from a
generic assumption that every PR needs another human reviewer:

- **Ordinary protected route:** use it when the required approval can be
  supplied by an eligible reviewer and all required checks on the exact head
  have succeeded.
- **Existing owner ruleset bypass:** when the authenticated owner is explicitly
  listed as a bypass actor in the live ruleset, the PR is authored by that same
  owner, and the owner explicitly directs the merge, the agent may use the
  connected GitHub plugin's merge operation to exercise that already-configured
  owner authority. This is not an independent approval and must never be
  recorded as one. Do not ask the owner to add a second maintainer merely to
  approve the owner's own PR when the existing ruleset already grants the owner
  this bypass.
- **Owner PR-only source-delivery grant:** this is a separate, narrower mechanism
  for the native delivery workflow. Use it only after its compatible policy and
  source are qualified and the exact grant is installed and read back, within
  the assigned delivery scope described by the native owner delivery route.

For every path, first complete exact-head self-review, verify source identity,
all required status checks, and zero unresolved blocking findings. The owner
ruleset bypass may waive only the approval restriction that GitHub actually
allows that bypass actor to waive; it is not permission to ignore failed,
pending, missing or stale required checks, source identity, release gates,
external-contributor authorship, or task scope. Never merge Bot staging PRs.

Use squash with `expected_head_sha` set to the full reviewed head SHA and an
explicit Conventional Commit title and complete body including issue references.
Keep branch protection, rulesets and required checks unchanged during the merge.
Do not create, broaden or persist a bypass; use only the exact owner bypass
already present in the freshly read ruleset. The plugin may let GitHub select the
final author email when it cannot set it. Prefer the canonical owner email, but
this missing input does not prevent merge.

Afterward independently read the merged PR and actual final commit. Verify
merged state, author account, raw author/email, committer, exact message and
issue references, then inspect CI on the resulting main commit. Report the
observed attribution; if the author account or email differs from canonical
owner policy, report that discrepancy without silently rewriting history.
A missing response or timeout is not success: reconcile the PR before retrying
any merge. Do not claim full verification while any required read is unavailable.
This transport exception does not relax source commit identity requirements.

The canonical `actions_workflow_permissions.can_approve_pull_request_reviews`
target is explicitly `false` at the organization default and every current
active repository. GitHub's Actions workflow-permission setting controls
GITHUB_TOKEN PR **creation and approval**. The read-only identity audit queries
both actual scopes and rejects true, missing, unknown or inaccessible values
while retaining caller, implementation-byte, immutable-file and ruleset checks.
This target is not evidence that the live settings have already been changed.

Foundation version generation must set `setupGitUser: false` after configuring
its local Git identity from the canonical owner policy. Before reusing an open
release PR, a read-only freshness guard must confirm the PR author is the owner
and the observed head/base/diff are the verified tuple. A Bot-owned existing PR
fails the guard even after its source commits are corrected. Keep existing
tokens and versions. Keep Actions PR creation/approval disabled at organization
and repository scopes; do not enable automatic or broader workflow approval.
Changesets action at `a45c4d594aa4e2c509dc14a9f2b3b67ba3780d0d`
pushes its generated version branch before attempting PR creation. Disabling
creation can therefore leave a generated branch without a staging PR. After
inspecting that exact diff/head/base, the owner opens the PR using `gh pr create`
before a failed Release rerun and current-input attestation; an existing owner
PR may be selected/updated by Changesets. Never reopen or merge a Bot staging PR.
Only failed Release runs may be rerun; manual workflow approval requires
inspection of the same owner-authored tuple. Required checks, ReviewRouter and
release attestation must pass for that exact head, followed by the fresh owner
merge guard or the equivalent [plugin checks](#github-plugin-merge-route).

The older owner-bootstrap Bot-author fields in
[`governance/actions-policy.json`](governance/actions-policy.json) are historical
snapshot evidence, not current release instructions. Its schema and bytes stay
unchanged; this maintained policy supersedes that obsolete author requirement.
