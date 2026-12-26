# Foundation-first Architecture and ecosystem vision

Owner direction recorded on 2026-11-24. This is the maintained organization-wide
vision and coordination plan, not a new FMS edition, a package admission, a
production API, or a qualification receipt. The owner has selected the
foundation-first direction; detailed technical alternatives below remain
proposals until accepted by their respective owners. Reading this plan does not
assign its workstreams to an agent; apply the [task-scope boundary](../engineering-quality-standard.md#task-scope-and-obvious-corrections).

## Purpose and non-goals

Build a family of independently useful applications and libraries, not a single
application with its infrastructure extracted afterwards. Plan for a codebase
that can grow to tens of millions of lines across products and for qualified
deployments with tens of thousands of concurrently executing agents. A convenient
one-agent Fully Local experience is also a first-class goal. These are design
targets, not measured capacity or a mandate to use the same physical topology.

The greenfield Runtime v3 is a new implementation: existing Runtime code and
experiments are evidence, behavior oracles and possible reusable mechanisms, not
an instruction to refactor that implementation into v3. The legacy desktop app
has the separate reference-only boundary in the [organization README](../../README.md#new-product-scope-and-legacy-references).

Modularity, Clean Architecture, SOLID, DDD where applicable, DRY, explicit
ownership and independent evolution are intentional investments at this scale.
Reduce accidental coupling, duplicate mechanisms and unnecessary layers; do not
remove useful boundaries merely to reduce file, package or interface counts.

## Reading order and decision status

Use the ownership map to find the responsible repository, then read its current
plan, accepted decisions and actual qualification evidence. The tables below
record owner direction and review topics; an entry is not an implementation
assignment, an accepted technical selection or a claim of shipped behavior.

Keep owner direction, proposed choice, accepted contract, implemented mechanism,
qualified artifact and consumer adoption distinct. Preserve the
existing owner record for each state instead of copying a second roadmap here.

## Where to resume work

Start from the [project directory](../../profile/README.md#find-your-starting-point)
for repository names and the [ownership map](#ecosystem-ownership-map) for boundaries.
Follow the links below to the maintained plan, then check its accepted decisions,
open PRs and latest evidence before continuing. A proposal can remain open after
its research is published.

| Question | Current owner routes |
| --- | --- |
| How does a user request become a run? | [Frontend](https://github.com/agent-teams-ai/agent-teams-frontend/blob/main/docs/research/frontend-plan.md) selects the target. [Orchestrator](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/main/docs/architecture/composition-and-dependency-injection.md#foundation-only-continuation--14-december-2026) coordinates Teams, Tasks and Runs. [Runtime v3](https://github.com/agent-teams-ai/agent-runtime/blob/main/docs/architecture/agent-runtime-architecture-program-plan.md) owns technical execution. |
| Who controls access and commercial records? | Follow [Identity](https://github.com/agent-teams-ai/identity) for authentication, [Management](https://github.com/agent-teams-ai/agent-teams-management/blob/main/docs/research/management-reuse-plan.md) for shared administration, and the [Platform boundary](https://github.com/agent-teams-ai/agent-teams-platform/blob/main/docs/architecture/platform-orchestrator-boundary.md) for managed services. [Platform ADR-0011](https://github.com/agent-teams-ai/agent-teams-platform/blob/main/docs/decisions/0011-gettok-commerce-commercial-authority.md) assigns commercial records to GetTok Commerce. |
| Which foundation plan applies? | [Get Modular](https://github.com/agent-teams-ai/get-modular/blob/main/docs/architecture/mvp-implementation-roadmap.md) covers composition, [Extension Foundation](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/architecture/plugin-delivery-plan.md) covers plugin delivery, and [Live Module Updates](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/reference/lmu-pre-adoption-foundation-implementation-plan.md) covers replacement. Use the [joint qualification plan](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/plans/foundation-delivery-plan.md) for work spanning these owners. |
| How does research reach a product? | Start with the [competitor dossiers](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/competitors/README.md) and [decision register](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/lessons/preimplementation-decisions.md). Follow the relevant applicability plan in [Orchestrator](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/main/docs/research/shared-research-integration-plan.md), [Runtime](https://github.com/agent-teams-ai/agent-runtime/blob/main/docs/spikes/shared-research-integration-plan.md) or [Platform](https://github.com/agent-teams-ai/agent-teams-platform/blob/main/docs/architecture/shared-research-integration-plan.md). |

Check the [Runtime](https://github.com/agent-teams-ai/agent-runtime) and
[Custody Keeper](https://github.com/agent-teams-ai/custody-keeper) pause notices
and Orchestrator's foundation-only scope before resuming a dated plan.
When a project moves or a plan changes owner, update the directory and these
routes together. Preserve the original revision on links used as evidence.

## Foundation-first delivery

1. Establish the whole-system vision, product and context boundaries, authority
   and data ownership, deployment shapes, compatibility and failure invariants.
   Identify unresolved expensive decisions and compare their alternatives before
   committing dependent implementation contracts.
2. Design shared capabilities as reusable libraries from the beginning when
   concrete existing or planned consumers demonstrate the need. Record the
   intended consumers, contract, supported envelope, owner and evolution plan.
   Do not force each product to build a private copy before the foundation may
   be designed.
3. Implement the qualified foundation in bounded increments, including static
   composition, module authoring, reusable plugin mechanisms and lifecycle.
   Qualify useful behavior through realistic disposable fixtures and named
   consumer seams before dependent product implementations are ready. Record
   independent expected outcomes, unsupported cases and the claimed profile.
   Different intended consumers should exercise materially different cases,
   not copies of one toy. A planned consumer is not evidence of adoption.
4. Qualify exact artifacts, supported toolchains, contracts, integration and
   security/lifecycle behavior. Keep provisional 0.x implementation,
   stable/public SPI publication, production-host admission and actual
   consumer adoption separate. Preserve accepted safety and conformance gates.
5. Begin or expand main greenfield product implementation on the applicable
   qualified foundation and accepted owner contracts. Product architecture,
   independently assigned research, and narrowly admitted qualification work
   can proceed in parallel within their explicit tasks. Do not rush product implementation, but do not make every
   future plugin kind, multi-region topology or research idea a prerequisite
   for the baseline.

The [Engineering Quality Standard](../engineering-quality-standard.md#library-first-design-and-deliberate-evolution)
already establishes library-first design. This direction clarifies sequencing;
it does not silently revoke repository-specific ADRs, approve code work, change
immutable bytes or waive publication/consumer gates. Where an older
product-first extraction gate conflicts with the owner direction, distinguish
early design/0.x foundation work from stable publication and resolve the
conflict through the owning successor procedure.

## Ecosystem ownership map

The rows describe semantic responsibility, not mandatory dependency edges or a
complete repository inventory. Existing repositories may be consumers or
producers of more than one independent library; future products must be free to
use only the relevant capabilities.

| Repository | Canonical responsibility | Consumer and boundary |
| --- | --- | --- |
| [.github](https://github.com/agent-teams-ai/.github) | Organization vision, governance, shared engineering standards, admission and reusable workflow policy | All owned projects; no product runtime or domain authority |
| [Engineering Research](https://github.com/agent-teams-ai/engineering-research) | Structured studies, source evidence, patterns, counterexamples and candidate decisions | All owners; research is not normative adoption |
| [Engineering Foundation](https://github.com/agent-teams-ai/engineering-foundation) | Reusable development tooling, documentation, architecture checks, release and evidence mechanisms | Owned and external repositories; development-only, never a product runtime dependency |
| [Agent Architecture Standard](https://github.com/agent-teams-ai/agent-architecture-standard) | Independent language-neutral specification and minimal conformance runner | Any implementation; Foundation integration is nonnormative and optional; neutral publication prerequisites remain |
| [Get Modular](https://github.com/agent-teams-ai/get-modular) | Neutral module/capability identities, declarations, bindings, deterministic static composition and qualified resource mechanisms | Independently usable by products and external libraries; no product policy, artifact trust or durable activation authority |
| [Extension Foundation](https://github.com/agent-teams-ai/extension-foundation) | Product-neutral extension artifact, trust, distribution, installation/admission and applicable extension contracts and primitives | Multiple product hosts and external applications; no consumer domain or canonical product state |
| [Live Module Updates](https://github.com/agent-teams-ai/live-module-updates) | Controlled module replacement within [supported profiles](https://github.com/agent-teams-ai/live-module-updates/blob/main/README.md#current-status) | Product hosts supply narrow authority/state/execution primitives; reuse existing resource mechanisms, no second canonical authority |
| [Sync Foundation](https://github.com/agent-teams-ai/sync-foundation) | Neutral offline-first synchronization mechanisms: portable command settlement and optional engine adapters | Selective independent library consumption; data, conflict rules and authority stay with the consuming product |
| [Application Primitives](https://github.com/agent-teams-ai/application-primitives) | Small independent technical mechanisms that several applications need | Each library is adopted on its own; no universal runtime or common business domain |
| [Agent Runtime](https://github.com/agent-teams-ai/agent-runtime) v3 | Provider-neutral technical execution, sessions, operations, effects, custody, capacity and provider access | Embeddable libraries and qualified runtime hosts; not Team/Task/Run business coordination |
| [Orchestrator](https://github.com/agent-teams-ai/agent-teams-orchestrator) | Headless collaboration, Teams, Tasks, Runs, business policy and coordination | Standalone, managed and other SDK/API consumers; no commercial Platform requirement in standalone |
| [Identity](https://github.com/agent-teams-ai/identity) | Shared account identity and authentication integration | Products own their users, sessions and permissions. Management covers common administration. |
| [Management](https://github.com/agent-teams-ai/agent-teams-management) | Product-neutral common administration and authority mechanisms; see [Management boundary](#management-and-shared-administration) | Reusable domain modules, contracts, SDK and optional administration UI for independent products; exact product ownership migration requires owning successor decisions |
| [Platform](https://github.com/agent-teams-ai/agent-teams-platform) | Managed tenancy, product authority, commercial policy, placement and installation intent | Managed integration through owner contracts; not another Orchestrator or Runtime |
| [UI Foundation](https://github.com/agent-teams-ai/ui-foundation) | Shared UI for web, desktop and mobile: color roles and theme checks, accessible components and the neutral Electron shell; see its [decisions](https://github.com/agent-teams-ai/ui-foundation/blob/main/docs/decisions/README.md) | Selective independent library consumption; no product backend or brand dependency |
| [Agent Teams Frontend](https://github.com/agent-teams-ai/agent-teams-frontend) | Product-owned Web/Desktop/Mobile clients, shared feature UI and client state | Public owner SDKs and optional Management/UI Foundation modules; never owns backend authority or requires private Platform dependencies |
| [TypeScript backend template](https://github.com/agent-teams-ai/typescript-backend-template) | Starting point for Node services and libraries that applies the shared rules; see the [starter guide](../development/maintained-typescript-starter.md) | Copied projects own their product and later changes; shared mechanisms stay in their libraries |
| [TypeScript frontend template](https://github.com/agent-teams-ai/typescript-frontend-template) | Starting point for web, desktop and mobile applications on UI Foundation | Copied projects own their product and later changes; shared mechanisms stay in their libraries |
| Open Agent Teams product integration and distribution (proposed) | Shared Agent Teams-specific lifecycle/integration features and compatible release assembly, packaging, self-hosted setup, upgrades and product E2E | Reuses common Frontend and public owner artifacts; see [convergence review](https://github.com/agent-teams-ai/agent-teams-management/blob/d146969ce1270d20308a19a3a22c6f496b0942a3/docs/architecture/vision.md#cross-product-architecture-convergence-review--2026-12-03); exact repository/name and ownership handoff open; CLI unchanged |

Other products, including ReviewRouter, agent tools, developer tooling and
independent external applications, are possible consumers of the shared
mechanisms where their contracts actually fit. Inventory actual planned
adoptions in the owning library's existing plan, rather than promising that
every repository will use every library. No legacy migration is implied.

For future native, AOT and cross-runtime choices, follow the accepted direction
in [Native and AOT readiness](../engineering-quality-standard.md#native-and-aot-readiness)
and its [delivery plan](native-readiness-plan.md). Prefer low-friction portable
boundaries without adding wire contracts to ordinary features. Qualification
of selected targets and consumer adoption remain separate evidence.

### Shared memory SDK and library direction

Owner clarification, 2026-12-05: plan memory as a separate, independently reusable,
product-neutral SDK/library. Agent Teams and other applications are intended
consumers; planned use does not establish implementation or adoption.
Repository and package names, public APIs, providers/engines, authoritative stores
and deployment topology remain open. Existing product authority, Agent Context,
Run coordination, execution and notification responsibilities remain with their owners.

Use the [multi-agent memory study](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/studies/agent-memory-multi-agent-architecture-2026-11-30.md)
and [always-on questions to revisit](https://github.com/agent-teams-ai/engineering-research/blob/1f33e2a3c0132f82243bc24288b741923270c320/docs/studies/always-on-agents-open-questions-2026-12-05.md#questions-to-revisit)
to investigate the unresolved boundaries and alternatives. These are research
reminders, not accepted contracts, implementation assignments or new release gates.

## Management and shared administration

Owner decision, 2026-12-02: adopt an open-source, product-neutral Management
foundation for common administration and authority. Agent Teams managed and
standalone compositions are intended consumers, not mandatory dependencies.
Use repositories grouped by semantic responsibility, not one repository per
feature or a catch-all shared-modules repository. The public
[Management repository](https://github.com/agent-teams-ai/agent-teams-management)
now contains the initial architecture; Product Authority is a capability,
not a mandatory additional service or repository. This is an accepted
product direction, not yet an accepted tactical context map, public API,
package identity, deployment topology, or authorization to implement.

- Platform is the commercial hosted product: customer/commercial relationship,
  product policy, billing integration, managed service delivery and placement.
  [ADR-0011](https://github.com/agent-teams-ai/agent-teams-platform/blob/main/docs/decisions/0011-gettok-commerce-commercial-authority.md)
  supersedes ADR-0007 only for commercial-record ownership. GetTok Commerce
  owns the canonical records. The decision alone does not establish cutover.
  Platform reuses the open Management capabilities.
- Management is the intended owner of common installation/product
  administration: membership and invitations, access roles, grants, bounded
  delegation and revocation, tenant administration and product-authority
  mechanisms. Exact distinctions between customer memberships, tenant
  lifecycle, product project administration and Orchestrator scope need an
  owner-by-owner boundary decision. Do not introduce a second grant ledger.
- Identity remains the owner of shared account/authentication integration;
  Keycloak authenticates and OpenFGA projects access relations. These are
  provisional IAM selections subject to OD-012 qualification, not the
  authoritative product grant store. The configured authority has one
  owner-local source of truth; feature owners enforce business invariants.
- Orchestrator owns the semantic organization/team/Task/Run model, operational
  policy, approval and consumption governance. Runtime owns technical
  execution, containment and permissions. Management does not become a
  generic policy engine, a Task engine, a billing engine or a runtime proxy.

Managed SaaS and Standalone Self-Hosted should use the same qualified common
modules with independent data, deployment trust and composition. Standalone
must not depend on the closed Platform, its hosted endpoints, account service,
billing, commercial entitlements or private packages. Fully Local keeps its
accepted personal single-owner authority direction; do not require enterprise
IAM infrastructure or a Management process for an unused capability.
Orchestrator retains its replaceable Authority Provider and consumer-owned
ports. No product must transit through Management for an operation whose owner
is elsewhere. Module composition uses the adopted Get Modular profile where
applicable; a module, package, process and product are distinct.

**Mandatory reuse gate for Platform implementation.** Before planning, coding
or reviewing a capability, identify its semantic owner and check the Management
boundary and existing public contracts, SDKs, modules and UI. Where a capability
has the same semantics in SaaS and self-hosted, design one open, independently
consumable implementation from the start and compose it in both; do not fork,
copy, wrap a duplicate domain or implement a temporary Platform-only version
pending later extraction. SaaS-specific commercial policy and presentation
remain Platform-owned. If ownership or the shared contract is unresolved,
record the dependency and resolve the owning decision before implementing that
overlapping slice; independent accepted work may proceed. Verify reuse and
dependency direction during review, using existing architecture/CI gates
where applicable rather than inventing a parallel governance system.

### Selected frontend and neutral foundation owners (2026-12-02)

Both boundaries have public repositories.
[UI Foundation architecture](https://github.com/agent-teams-ai/ui-foundation/blob/main/docs/architecture/vision.md)
owns the neutral shared UI packages, independent of Management and Agent Teams.
[Frontend architecture](https://github.com/agent-teams-ai/agent-teams-frontend/blob/main/docs/architecture/vision.md)
owns the Agent Teams product clients and shared presentation. Management
owns product-neutral administration and optional functional admin UI;
it may consume UI Foundation but never Frontend. Backend owners publish
their own contracts and remain headless. Platform composes the shared open
frontend with commercial-only contributions; a self-hosted distribution
packages the same Web source/artifact and compatible backends, not another
frontend. Web, Desktop and Mobile are client targets independent of
deployment profile. Preserve existing CLI ownership.

The shared UI base, package layers and release rules are decided in the
[UI Foundation decisions](https://github.com/agent-teams-ai/ui-foundation/blob/main/docs/decisions/README.md).
The composition of the product clients and their release/installation owner
remain open. Follow the owners'
[Frontend research](https://github.com/agent-teams-ai/agent-teams-frontend/blob/main/docs/research/frontend-plan.md)
and [Management authority proposal](https://github.com/agent-teams-ai/agent-teams-management/blob/main/docs/architecture/authority-and-product-boundary.md).
This section grants no production admission, accepted ADR replacement or
managed Docs Protocol qualification.

### Cross-product convergence review — 2026-12-03

The [Management convergence review](https://github.com/agent-teams-ai/agent-teams-management/blob/d146969ce1270d20308a19a3a22c6f496b0942a3/docs/architecture/vision.md#cross-product-architecture-convergence-review--2026-12-03)
consolidates the selected neutral Management, Identity, optional server-side
OpenFGA adapter, UI Foundation and common product Frontend boundaries. It
identifies one missing *candidate* product owner: open Agent Teams-specific
product administration (including the shared ProductProject lifecycle if
qualified) and distribution composition. Prefer one product owner with
separate feature and assembly packages, not an additional generic foundation
or a domain hidden in an installer. Working name `agent-teams` or
`agent-teams-product`; no repository is created and no current accepted
Platform/Orchestrator ownership is changed by this proposal.

The [physical repository placement review](https://github.com/agent-teams-ai/agent-teams-management/blob/d146969ce1270d20308a19a3a22c6f496b0942a3/docs/research/management-reuse-plan.md#product-repository-placement-and-user-entrypoint--2026-12-03)
compares two coherent arrangements: retain the selected separate Frontend
repository and add an open product owner, or broaden the
Frontend repository into a single open Agent Teams product
workspace with distinct backend, contract/SDK, frontend and composition
packages. The latter is preferred if the owner explicitly selects it,
because it avoids an extra repository and cross-repository publication
coupling. Do not rename, create or transfer ownership before that selection.
Neutral foundations remain separate; package boundaries and independently
qualified release artifacts remain meaningful even inside one workspace.
The [organization profile](../../profile/README.md) groups existing
repositories by user/developer purpose. It is navigation, not another
version registry or a claim of a supported product release.

Resolve the actual ProductProject owner with ADR-0007/0008/0080 preserving
the existing atomic creation, idempotent recovery and single mutation owner.
Pure standalone Orchestrator remains independently usable without the Agent
Teams product composition. The [joined first capability journey](https://github.com/agent-teams-ai/agent-teams-management/blob/d146969ce1270d20308a19a3a22c6f496b0942a3/docs/research/management-reuse-plan.md#joined-first-product-journey--2026-12-03)
routes the cross-product IAM, frontend, recovery, independent update and
self-hosted acceptance checks through existing owner plans. No new universal
registry, service, renderer, governance gate or claim of production
qualification follows from this review.

### Shared administration frontend and research backlog

The owner also selects shared administrative UX as a reuse requirement, not a
frontend framework or renderer selection. Prefer open reusable headless
behavior, owner SDKs, feature-level UI modules (members, roles, organization
settings, policy, budgets, audit, etc.) and compatible presentation components.
A supported self-hosted template/shell composes the modules with sensible
defaults and optional layout/navigation/branding customization; SaaS composes
the same public modules and adds only its commercial and managed-service
features. UI modules follow their semantic owner, not a rule that every UI
component belongs in Management. Management may own its administration UI;
Orchestrator UI continues to consume Orchestrator capabilities. A UI module
never becomes the authorization source or assumes a hosted endpoint. Shared
frontend must not import the commercial shell, private SDKs or SaaS credentials.

Research is explicitly required before selecting exact contracts or implementing
dependent slices. Route evidence and comparisons through Engineering Research
and the owning product decisions; do not create another full roadmap.

| Research question | Required result |
| --- | --- |
| Common/managed domain inventory | Map existing Platform Customer Ownership, Tenancy, Identity, Access and Authority, Project Management and Commercial Access, plus Standalone Authority, to exclusive owners; classify shared mechanisms versus product policy, existing first-slice code, lifecycle and migration. Preserve accepted semantics and identify only necessary successor ADRs. |
| Shared IAM and governance | Define provider-neutral role/capability catalogs, invitation/member/grant/revoke semantics, separate customer/tenant/team relationships, admin and workload identity, Keycloak/OpenFGA placement and independent trust; test isolation, stale projection, revocation, recovery and local single-owner operation. |
| Frontend reuse and composition | Compare reusable feature modules, headless controllers/hooks, shared presentation, route/navigation contributions, design tokens and existing accessible UI libraries; compare framework-compatible reuse versus portable behavior across Web/Desktop/Mobile. Decide exact repository/package owners, SDK boundaries and shell customization, not a universal renderer. |
| Shared client and backend mechanisms | Inventory owner SDKs, session handling, typed commands/queries, validation, errors, pagination, forms, audit read models, localization and configuration. Reuse qualified foundations and public contracts; do not duplicate domain invariants in clients, share private stores, or extract every helper. |
| Self-hosted template and plugins | Prototype one configurable default admin shell and a SaaS shell; evaluate module availability, explicit contributions, upgrade/customization ergonomics, branding, accessibility, trust/admission and permission enforcement. Reuse Get Modular, Extension Foundation and LMU where qualified; no arbitrary plugin loading or new framework by default. |
| Conformance and delivery | Prove the same packed artifacts in two independently wired Hosts, including one protected administrative vertical slice, role revoke during active work, independent failure/recovery, unavailable cloud in self-hosted, and SaaS-only billing composition. Confirm public package dependency closure, runtime/renderer compatibility and no duplicate mutation authority. |

For each materially different option, record complexity, reliability,
confidence /10 and scoped hand-maintained production LOC estimates according
to the Engineering Quality Standard; retain rejected alternatives and actual
spike evidence. Qualification of reusable artifacts precedes their dependent
adoption; no claim of implementation or capacity follows from this record.

Reconcile the new product direction with existing
[Platform ADR-0007](https://github.com/agent-teams-ai/agent-teams-platform/blob/main/docs/decisions/0007-platform-strategic-context-map-and-first-project-management-slice.md),
[Platform-Orchestrator boundary](https://github.com/agent-teams-ai/agent-teams-platform/blob/main/docs/architecture/platform-orchestrator-boundary.md),
[Orchestrator OD-012](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/main/docs/open-decisions/OD-012-identity-authorization-tenant-isolation.md),
[OD-023](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/main/docs/open-decisions/OD-023-agent-organization-model.md) and
[OD-048](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/main/docs/open-decisions/OD-048-mixed-human-and-ai-team-participation.md).
Current accepted context ownership and package admission stay in force until
the corresponding successor decisions land. No repository creation, production
migration, framework adoption or qualification status change is implied.

## Existing independent projects and observed consumers

The [project directory](../../profile/README.md#services-integrations-and-experiments) links to current project entrypoints.
The following source observations identify concrete reuse and independent
delivery needs; they do not claim every listed repository adopts every
foundation library or has released its complete product.

| Project | Existing role and observed consumer boundary |
| --- | --- |
| [Payments SDK](https://github.com/agent-teams-ai/payments-sdk/blob/a6aa0c0859c6b2dc0205a4edbfc0fd275d1d52bc/README.md) | Reusable payment mechanisms; optional Get Modular composition package and independent core/provider/storage packages. Consumer owns commercial access and credit policy. |
| [Account Gateway](https://github.com/agent-teams-ai/account-gateway/blob/b6da5f410e60d2b855d7ba311ff170bba5fa3664/README.md) | Reusable account and inference gateway; documented server SDK and static Get Modular entry. Consumer owns product users, workflows and workspace authorization. |
| [Sub2API Standalone](https://github.com/agent-teams-ai/sub2api-standalone/blob/c0ba34e0c8a9dd54830e33a346df1a6b39a9b9f1/README.md) | Go inference engine used by Account Gateway. Use the [standalone repository](https://github.com/agent-teams-ai/sub2api-standalone) for development. See the [migration record](https://github.com/agent-teams-ai/sub2api-standalone/blob/main/docs/standalone-repository-migration.md) for source history and deployment guidance. |
| [Node or Bun](https://github.com/agent-teams-ai/node-or-bun/blob/31080e937fbbb1bdb7f7eb16d3907a5f176218d3/README.md) | Portable process execution with explicit runtime adapter selection; a reusable mechanism rather than an application Host. |
| [Old provider implementations](https://github.com/agent-teams-ai/old-provider-implementations/blob/d58500bc983e897506e23d7b0bc8da1209864edd/README.md) | Independent historical provider adapter and session-contract workspace; a possible qualified donor/consumer seam, not the greenfield Runtime architecture baseline. |
| [Managed OpenCodeReview](https://github.com/agent-teams-ai/open-code-review/blob/8a70944f567beba9ffc12d1153e33ef5fd60967d/README.md) | Managed upstream-derived review CLI; its own build, release and provenance boundaries. |
| [Agent Teams Token](https://github.com/agent-teams-ai/agent-teams-token/blob/2a840af46aa092293c1479524bd0ca20f120a107/README.md) | Separate community-token, governance and transparency project; documented dev-only Engineering Foundation consumer, not part of the agent execution domain. |

The Payments SDK and Account Gateway provide especially valuable independent
consumer cases for modular-library ergonomics. Their documented integration
surfaces are not evidence of current public release, independent plugin SPI
conformance or a completed live-update operation. Inspect the actual pinned
consumer contract before selecting them for new qualification. Include additional
existing and planned products in the relevant library owner plan as needs become
concrete; do not start migrations or duplicate upstream capabilities.

## Reuse levels and dependency rules

Use the smallest appropriate level, independently of repository layout:

| Level | Contract | Reuse and dependency direction |
| --- | --- | --- |
| Mechanism library | Portable behavior and narrow typed ports | Ordinary import; no mandatory Host, registry, product or deployment |
| Feature or capability | Owned behavior, public surface and dependency policy | Consumer imports only declared public surfaces; no foreign internals |
| Composed module | Declaration, bindings, construction and applicable resource lifetime | Composition depends on features and Get Modular; feature domain/application does not depend on the composition engine |
| Installed extension | Artifact and one or more typed, versioned contributions | Product-owned adapters compose the extension, trust and update mechanisms; installation is not permission |
| Host or service | Product authority, execution profile, routing, operational lifetime | Composition root selects compatible implementations; external consumers use published contracts |
| Product or deployment | Business scope and independent release/failure domain | Integrate through owned API/SDK or published language, not shared private databases or domain aggregates |

A neutral mechanism cannot import a consuming product. Engineering Foundation
remains dev-only; AAS remains an independent specification, not a runtime
dependency. Get Modular and Extension Foundation are independent neutral cores.
The shared update operation consumes qualified mechanisms and
owner-specific ports, not another product's private state. A product-specific
integration may compose several libraries; none should gain a mandatory
dependency on unrelated capabilities. Existing accepted product boundaries
and local adoption profiles decide exact package and source edges.

### Intended consumer coverage

Use actual owner seams rather than implementing an entire product to test a
library. The following are consumer candidates, not confirmed adoption or
authority to implement their domains. Reconcile these with the owners'
current plans and active work.

| Consumer | Representative qualification question |
| --- | --- |
| Runtime v3 | Can a headless runtime capability be constructed, replaced at an admitted boundary and cleaned up without product/UI dependencies or loss of execution authority? |
| Orchestrator | Can independent nested features compose in multiple profiles, and can a replaceable capability use its own durable state and preserve cancellation? |
| Platform | Can the same neutral mechanisms operate with managed, tenant-scoped policy and independent deployment authority? |
| Future frontend / desktop / web / mobile | Can reusable behavior run independently of a shell, with optional compatible presentation and separate trust/placement? |
| Other tools and external applications | Can a consumer install only a selected ordinary library or a supported module/plugin, without organization-specific credentials, internal APIs or the whole platform? |

Record the actual test-consumer repository, entry point, target/profile,
required capabilities, denied cases, exact artifact and proof in the owning
delivery plan. Reuse of one built artifact needs that same artifact in independently
wired test Hosts for its declared environments. Target-specific builds need
shared-contract evidence and qualification of each actual artifact; they do not
prove that one binary is interchangeable across targets. A bounded single-Host
proof retains its narrower scope. Two Hosts using one core are not two independently
authored implementations of a public SPI. The breadth of planned consumers
justifies early reusable design, while actual qualification establishes which
portability and compatibility claims are supported.

The [existing foundation delivery plan](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/plans/foundation-delivery-plan.md)
coordinates the F0-F5 fixture sequence; later application adoption remains with
each consuming product owner. Start with the smallest supported useful scenario
and its rejecting controls. Browser, desktop and untrusted third-party plugins
are confirmed architecture targets; each claimed execution or isolation profile
needs its own evidence. Live-update and state-migration guarantees also require
their applicable qualification. A passing plan or documentation CI proves none
of those runtime claims.

## Shared module and extension architecture

**Owner direction, 2026-12-08:** make continuous live evolution a foundational
product philosophy, not an optional later retrofit. Apply the
[live-update-first authoring direction](evolution-readiness.md#update-ready-by-default-live-update-where-qualified)
from the first frontend/backend feature, built-in module and plugin. Prefer
independent qualified updates with useful work continuing; keep ordinary module
code independent of the updater and retain an explicit recovery anchor. Actual
runtime support, exceptions and evidence remain with the existing owners.

Aim for one coherent developer experience and one implementation per shared
mechanism. A library boundary is not a reason to duplicate lifecycle logic.
A product host supplies policy, canonical state, permissions, actual execution
and custody; it should not reimplement a common update algorithm.

Preserve the current Get Modular and Extension Foundation authority separation.
The standalone Live Module Updates library has a
[delivery plan](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/plans/foundation-delivery-plan.md)
and [headless/UI design](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/headless-plugins-and-ui.md).
Coordinate with that workstream; do not create another module loader, registry,
composition compiler, lifecycle kernel or update orchestrator in parallel.

For a concrete module authoring example, read the
[maintained modular authoring reference](https://github.com/agent-teams-ai/live-module-updates/blob/main/tests/qualification/portable-document/README.md).
Its bounded TEST scope uses independent Node/Chromium Hosts and controlled
restart. The consumer's accepted CMS/FMS and local adoption profile remain
authoritative.

The independently usable neutral cores and product-owned operational authority
are accepted boundaries in
[Extension Foundation ADR-0015](https://github.com/agent-teams-ai/extension-foundation/blob/5ee8a788935c885fac075a5860a0217cf420b4d7/docs/decisions/0015-authorize-get-modular-semantic-extraction.md).
A coherent SDK, installation or distribution may delegate to those same
mechanisms without combining their authority or making every consumer install
unrelated runtime dependencies. Packaging alone does not decide that boundary.

A compulsory runtime coupling neutral composition, artifact trust and product
activation for every consumer, and separate copies of the same shared update
algorithm in each product, are rejected counterexamples under those boundaries
and the [library-first direction](../engineering-quality-standard.md#library-first-design-and-deliberate-evolution).
They are not open alternatives. Product-specific policy, custody and narrow
integration adapters still belong to their actual product owners.

The remaining ergonomics question is direct library composition versus an
optional coherent entry point or integration preset that delegates to the same
mechanisms. Route that choice through
[Extension OD-003](https://github.com/agent-teams-ai/extension-foundation/blob/5ee8a788935c885fac075a5860a0217cf420b4d7/docs/open-decisions/OD-003-module-runtime-and-public-spi-choices.md)
and the existing Live Module Updates delivery plan above. Compare both paths in
a representative authoring, install, invoke, update and remove scenario; verify
that the minimal external library retains its independent dependency closure.
Add a thin integration surface only if that evidence shows a concrete need.
Keep implementation selection and detailed estimates with the active owner
plan instead of maintaining a second cross-project estimate here. No new
package, SDK or final graph is accepted by this navigation note.

Keep contribution vocabulary extensible. Tool, skill, UI, worker, private
state, workflow or integration are illustrative consumer capabilities, not an
exhaustive enum, mandatory plugin categories or a universal host API. A generic
versioned envelope can identify a namespaced contribution contract and its
compatibility requirements. Product owners define typed payloads, behavior,
grants and lifecycle obligations for their own extension points. Unknown
required capabilities fail closed; optional unsupported contributions follow
explicit policy. Do not allow arbitrary untyped payloads, a global service bag,
or runtime code evaluation during discovery. A headless core may be consumed
without UI, plugin packaging or a particular shell. Ordinary library usage
must not require the whole platform.

Define replacement guarantees as profile capabilities, not mandatory properties
of every module: restart-only, drain-and-replace, qualified live replacement
and separately qualified stateful migration. Preserve old-generation affinity,
admission cutoff, fencing, state custody, compatible readers and cleanup/recovery.
An update guarantee does not imply malicious-code isolation or physical unload.

### Headless behavior, presentation and client targets

Useful behavior should remain independently consumable without its optional UI.
Distinguish UI-independent behavior, unstyled widgets, framework-neutral
declarations, runtime portability and security isolation; none proves the others.
Reuse established UI and accessibility primitives in the selected renderer.
This direction does not assign construction of a new UI toolkit or universal
renderer, choose a frontend framework, or make a library name an adoption.

Web and desktop may reuse compatible presentation code; portable behavior may
also serve mobile through target-owned adapters. A desktop shell must not own
shared business policy. Sharing behavior does not require identical UI, DOM,
storage, IPC or privilege APIs across those targets. Keep the core's public
runtime and declaration dependencies free of optional renderer/shell packages.

The [headless plugins and optional UI design](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/headless-plugins-and-ui.md)
owns the detailed behavior/UI contract questions and qualification criteria.
Each product owns presentation, state, permissions and supported targets.
Mobile is an intended consumer direction, not a newly admitted runtime profile.
Keep target-specific decisions and tests in their existing owner plans.

## Global architecture constraints to settle before dependent product code

These are required design topics, not new accepted technical decisions or an
instruction to implement every mechanism immediately. Reuse existing owner
ADRs and open decisions; add only missing deltas and review alternatives.

| Topic | Preferred direction to evaluate | Primary owner routes |
| --- | --- | --- |
| Placement and failure domains | Cell-ready stable identities, scoped routing and fenced transfer; start with a bounded deployment | [Platform Deployment Management](https://github.com/agent-teams-ai/agent-teams-platform/blob/main/docs/domain/contexts/deployment-management/README.md); Orchestrator persistence and OD-033 |
| Resource and cost limits | Owner-specific bounded reservations; hierarchical delegation where measured shared bottlenecks require it | [Runtime v3 plan](https://github.com/agent-teams-ai/agent-runtime/blob/main/docs/architecture/agent-runtime-greenfield-foundation-plan.md), C0–C3; Orchestrator OD-024 and OD-033 |
| Recovery | Owner-local durable effects and independent fencing; multi-store restore reconciliation | Runtime F01–F18 and S2 in the v3 plan; Orchestrator OD-003/OD-013/OD-032; Platform authority |
| Authority | Scoped delegation and receiver/last-mile enforcement, including agent and extension trust boundaries | [Research E5](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/lessons/preimplementation-decisions.md#e5-authorization-freshness-at-a-cross-cell-effect-boundary) routes to Orchestrator OD-012/OD-031/OD-032 and Platform/Runtime owners; it accepts no authorization mechanism |
| Event/automation amplification | Bound causal depth, width, cumulative work, bytes, retries, fanout and reserved control progress | [Orchestrator OD-033](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/main/docs/open-decisions/OD-033-ooda-convergence-and-context-activation.md), eventing contracts and Runtime capacity |
| Independent upgrades | Versioned semantic contracts, bounded compatibility/recovery horizon and generation-aware rollout | [Research E6](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/lessons/preimplementation-decisions.md#e6-independent-upgrades-with-retained-durable-work) routes options to each contract owner; Foundation owns evidence mechanisms |
| Persistence | Feature-owned mappings/schemas/migrations, shared technical infrastructure only; resolve S2 bundle ownership | [Runtime #245](https://github.com/agent-teams-ai/agent-runtime/issues/245) and [#246](https://github.com/agent-teams-ai/agent-runtime/issues/246); FMS and consumer owners |
| Large codebase | Independent source, compilation, composition, deployment and execution graphs; scoped/incremental checks with sound invalidation | [Foundation growth review](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/development/quality-gates.md#foundation-first-growth-review-proposed), FMS, Get Modular and [AAS delivery focus](https://github.com/agent-teams-ai/agent-architecture-standard/blob/main/README.md#delivery-focus) |

Design for future placement and independent evolution without building
speculative distributed infrastructure now. Do not put physical shard IDs
into business identities, treat all events as durable occurrences, or force
all code through one global generic type/DI graph. Keep static composition
plans distinct from per-operation resources. Evaluate the current supported
Get Modular descriptor-union evidence before proposing compiler changes.

The [evolution-ready architecture guide](evolution-readiness.md) extends the
above topics with scoped applicability, static authoring defaults, reuse
owners and deterministic/behavioral qualification routes. It expands no
selected product profile by publication.

## Review, evidence and owner decisions

Engineering Research should organize evidence, useful patterns, antipatterns,
candidate alternatives and links to owner decisions. A competitor feature or
research result never changes a product contract by itself. Preserve
counterevidence and actual evidence scope, and reject ideas that conflict with
the vision without a demonstrated reason to change it. Reuse the existing
documentation and research workflow rather than adding a new research service.

Check accepted decisions critically, but do not edit their historical bytes.
Review Extension Foundation ADR-0015/OD-003 and issue #57 for the distinction
between early shared foundation work and public SPI publication; FMS v1.1
extraction gates for library-first compatibility; Runtime v3 storage and
local PostgreSQL handoff; Orchestrator ADR-0117 composition baseline and
ADR-0114/0116 local operational footprint; ADR-0100/0101 Agent occupancy;
Foundation cohort compatibility. An accepted ADR may be right; a review
candidate is not a supersession. Use the [owner-facing architecture decision comparison](../engineering-quality-standard.md#owner-facing-architecture-decisions-and-estimates)
for estimates, conditional recommendations, evidence and critique. Record
unresolved choices in their owning records. Continue only independently
authorized parts of the assigned task; reviewed documentation may land before
its proposed choices are accepted.

## Coordination and definition of readiness

Use one owner plan per workstream and link it from the relevant repository
navigation. Do not duplicate the complete roadmap or write to another agent's
active branch. Deliver narrow reviewed commits and push immediately; respect
protected branches, exact revision checks and existing authoring procedures.
Track design, accepted decision, implemented mechanism, qualified artifact and
adopted consumer separately.

The initial product foundation is ready for its named scope when global and
local ownership contracts agree, its required static composition and extension
boundaries are usable, representative independent consumers prove the claimed
behavior, failure and compatibility cases pass, and exact supported artifacts
are adopted through the respective owner gates. Stronger live-update or fleet
profiles have their own gates; their planned existence is not an admission or
a blanket reason to block the qualified initial scope. The owner reviews the
whole-system plan before main greenfield implementation expands.
