# Agent Navigation

**Live-update-first is a core product design principle.** Before designing,
implementing or reviewing a module, read the
[mandatory architecture route and executable examples](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md#live-update-first-start-here).
Check their current source and qualification against the selected profile;
do not copy a stale example or add an independent update mechanism.

Use the [documentation map](docs/README.md) to select the applicable organization policy, standard or evidence.
For document roles, current-plan structure and deterministic agent reading
order, follow the [documentation model and agent context](docs/architecture/documentation-model-and-agent-context.md)
and adapt the [implementation-plan template](docs/templates/implementation-plan.md)
to the consumer's local Docs Protocol profile. These are organization
recommendations; consumer schemas and accepted decisions remain authoritative.

This repository owns organization-wide defaults and immutable shared
architecture standards. It does not own product-specific architecture.

For new owned production repositories and explicit older opt-ins, start at
[new repository bootstrap](docs/repository-admission.md#new-repository-bootstrap) and the [central bootstrap guide](https://github.com/agent-teams-ai/.github/blob/main/docs/repository-admission.md#new-repository-bootstrap), plus the [language-neutral starter scaffold](templates/agent-teams-repository/README.md).
Prepare the complete applicable module, engineering and extension/update
foundation before broad product implementation. Use its capability inventory,
concrete feature journeys and qualified dependency gates; do not reduce the
foundation to a Core/Assembly starter or install every tool without a real use.
Then establish the explicit FMS, Foundation and CI configuration. GitHub does
not automatically inherit those artifacts or required checks.

For a Node/TypeScript starting point, read the
[maintained TypeScript starter guide](docs/development/maintained-typescript-starter.md).
Check its actual publication and qualification state. Changes to shared tools
or applicable standards require a template impact review and an owned update
or no-impact record; copied projects retain their own adoption and product gates.

For every assigned task, follow the [task-scope boundary](docs/engineering-quality-standard.md#task-scope-and-obvious-corrections).
A plan or open decision does not assign additional work to an agent.

For substantial delivery tasks, follow the
[coherent increments and parallel delivery rule](docs/engineering-quality-standard.md#coherent-delivery-increments-and-productive-parallelism).
Use the owning plan, preserve the same PR for a cohesive workstream, and
continue independent authorized work during CI without weakening final gates.
For eligible documentation and other explicitly admitted direct-main changes,
prefer the [prompt delivery route](docs/ci-cd-practices.md#prompt-delivery-for-authorized-documentation)
instead of creating a PR; retain the current actor, branch rules and main checks.
Refresh current main and the owning PR/plan before resuming a dated handoff.

For CI work, follow the mandatory
[change selection and project boundaries](docs/engineering-quality-standard.md#ci-selection-and-project-boundaries)
rule and the [implementation guide](docs/ci-cd-practices.md#applying-change-selection).
Apply the [CI simplicity rules](docs/ci-cd-practices.md#keep-ci-proportional-to-risk)
before adding or expanding a gate: name its real failure case and existing
owner, reuse qualified source evidence, and keep current PR inputs checked.
Retire superseded automatic callers; avoid one-off PR exceptions, heavy reruns
for title/body edits, and additional approval or CI infrastructure.
Keep existing required checks until their replacement is qualified and adopted.

For cross-repository planning, read the [Foundation-first ecosystem vision](docs/architecture/ecosystem-vision.md)
first. Preserve its library-first direction, owner boundaries, and separate
qualification and adoption gates.
For new, experimental or insufficiently verified changes, apply the general
[isolated-first development rule](docs/engineering-quality-standard.md#general-isolated-first-development-and-validation):
qualify the actual behavior and complete agreed interdependent capability scope
in isolated tests, fixtures or disposable applications before integrating raw
solutions into real dependent projects. A passing partial implementation is
not authorization for premature product adoption.
For shared capability implementation, also apply the
[practical fixture-first qualification rule](docs/engineering-quality-standard.md#practical-fixture-first-qualification):
reuse a bounded experimental consumer and stop expanding fixtures once the
assigned shared profile is proven; keep later product adoption separate.

For first public/durable contracts or long-term evolution work, use the
[first-contract acceptance route](docs/architecture/evolution-readiness.md#first-contracts-that-become-expensive-to-change)
and its dated research. Check existing coverage before claiming an omission;
put the applicable acceptance case in the owning plan, with executed evidence
separate from planned validation. Do not create another shared manager or gate
without a demonstrated missing mechanism and its existing owner review.

For runtime, native/AOT, Wasm or cross-language architecture choices, read
[Native and AOT readiness](docs/engineering-quality-standard.md#native-and-aot-readiness)
and the [scoped delivery plan](docs/architecture/native-readiness-plan.md).
Keep ordinary feature authoring ergonomic; do not infer compiler adoption.

Before changing governance or architecture material, read
[the repository map](README.md), [governance boundaries](GOVERNANCE.md), and
[contribution rules](CONTRIBUTING.md).

For new product architecture and shared-library research, follow the
[greenfield product scope and legacy-reference boundary](README.md#new-product-scope-and-legacy-references)
before selecting the implementation repository or first consumer.

For new or changed JS/TS external-command execution, use the applicable shared
[node-or-bun process execution rule](docs/development-tools.md#node-or-bun-process-execution).
Check the existing qualified runner first; develop reusable missing mechanisms at
their library owner instead of duplicating them. Keep specialized Host ownership
and documented exceptions explicit; do not migrate unrelated working code.

Before choosing or duplicating reusable development tooling, read the
[development tools catalog](docs/development-tools.md) and follow its link to
the owning guide. Check availability and repository adoption before using a tool.

For every organization-owned SDK, follow the required
[Universal SDK engineering standard](docs/universal-sdk-standard.md) and the
linked Foundation authoring guide. Select the embedded, service and/or native
profiles that apply, keep Foundation development-only, and record actual
installed-artifact E2E and local adoption. This route does not certify existing
SDKs or assign unrelated migrations.

Before choosing or updating shared technologies, read the
[Technology Stack Catalog](docs/technology-stack.md) and its owning section.
Check the newest eligible release in its approved channel, reuse existing
qualification evidence, and pin the tested version. For backend choices,
also read the [backend stack reference](docs/backend-stack.md).
Apply the target repository's explicit adoption and existing decisions;
do not install the entire stack or change unrelated pins.
For application persistence, follow the
[ORM-first and direct-driver exception rule](docs/backend-stack.md#orm-first-persistence-and-direct-driver-exceptions)
and inspect recorded qualification failures before extending an existing fallback.
MikroORM is the required choice for new TypeScript/PostgreSQL application
persistence. Use the newest qualified stable exact family from the backend
version catalog; no new direct-pg CRUD, Drizzle or competing ORM. Existing
fallbacks do not authorize new features; record explicit native exceptions.

For feature-module architecture:

1. Start at the [Feature Module Standard index](docs/architecture/feature-module-standard/README.md).
2. Treat every published version, including [v1](docs/architecture/feature-module-standard/v1.md),
   as byte-immutable.
3. Publish changed requirements as a new version and append its exact metadata
   to [`governance/feature-module-standard.json`](governance/feature-module-standard.json).
4. Never apply a central successor silently. Each consumer repository owns its
   local adoption profile, decision, agent route, and deterministic gates.
5. Run `node tools/feature-module-standard/check.mjs` and
   `node --test tools/feature-module-standard/check.test.mjs` for focused
   validation, then run `pnpm check` before proposing a merge. Append-only
   validation requires full Git history; the required CI workflow checks out
   `fetch-depth: 0`.

For governance JavaScript quality, read
[the consumer quality route](docs/engineering-quality.md) and
[its profile](docs/engineering-quality-profile.json). Use the owning
`.node-version` tooling pin for the focused quality commands in that guide and
`pnpm check` (complete); the repository default is Node 26.11.1 while package
engines keep Node 24 compatibility. Preserve its exact required identities
and selected entry files.
Read the quality route's current compiler dependency preflight before invoking
Foundation; never bypass its metadata preflight to run an installed CLI.

For new or changed maintained code targeting JavaScript runtimes, follow
[TypeScript for JavaScript runtimes](docs/engineering-quality-standard.md#typescript-for-javascript-runtimes),
including source coverage in the owning strict typecheck and the scoped
JavaScript fixture/host cases. Existing JavaScript tooling is not an exemption
for new helpers.

For substantive unresolved architecture decisions, follow the
[owner-facing comparison and estimate rule](docs/engineering-quality-standard.md#owner-facing-architecture-decisions-and-estimates).
Use it to describe unresolved choices within the assignment; it grants no
implementation, adoption or release authority.

<!-- agent-teams:quality-standard:start -->
Before planning, implementing, or reviewing changes, read and follow the
[organization Engineering Quality Standard](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md).
Apply it with this repository's instructions, accepted decisions and local
adoption profiles. This reference does not change pinned architecture contracts
or certify existing code as conformant.
<!-- agent-teams:quality-standard:end -->

For maintainer review and delivery, first resolve the
[maintainer role and current owner clarification](GOVERNANCE.md#maintainer-identity-resolution),
then follow the [review assignment policy](GOVERNANCE.md#pull-request-review-assignment).
Before treating an absent GitHub approval as a blocker, check the
[existing owner merge route](GOVERNANCE.md#github-plugin-merge-route) against the
verified active account and live target-repository rules.

Preserve the actual contributor's Git identity and existing authorship. Do not
configure another contributor as the repository owner. Follow
[contributor identity and agent environments](GOVERNANCE.md#contributor-identity-and-agent-environments)
before applying any owner-specific identity recipe.

For owner PR merges, follow the [authorship policy](GOVERNANCE.md#commit-and-pull-request-authorship).
ChatGPT agents without `gh` may use the connected GitHub plugin through the
[plugin merge route](GOVERNANCE.md#github-plugin-merge-route); missing CLI or
author-email input alone is not a blocker.
