# Backend stack reference

Owner direction recorded on 2026-10-22. This is the maintained reference for
backend technology responsibilities shared by Agent Teams service applications.
It is separate from the [development toolchain catalog](development-tools.md)
and from frontend, mobile UI and desktop-shell choices.

## Scope and adoption

This document is the central source for this reference stack. A consuming
repository adopts an applicable subset through its existing owner decision and
adoption record, linking this file at an exact reviewed central commit. Keep
product-specific responsibilities, exceptions and qualification evidence in that
repository; link the central choices instead of copying the table below.

Membership in the organization does not install or adopt the stack. Libraries,
tooling packages and workers use only the capabilities they need. Existing
accepted ADRs, published contracts and Feature Module Standard pins keep their
authority under [governance boundaries](../GOVERNANCE.md). A newer central
revision requires reviewed local adoption where it changes an accepted choice.

Read the [Technology Stack Catalog](technology-stack.md) and its
[backend version section](backend-stack-versions.md) before selecting
or updating an applicable backend dependency. It records exact recommended
candidates, release channels, dated upstream evidence, existing qualifications
and explicit exceptions. Check the newest eligible upstream release at the
point of use; the catalog is a starting point, not a version ceiling.

Consumer manifests, lockfiles and accepted adoption records remain the
authority for reproducible installations. Upgrade through reviewed,
risk-appropriate qualification, never a floating `latest` tag or a silent
global version switch. A selected technology, working prototype and qualified
production profile are separate claims. The
[observed repository version dashboard](https://github.com/agent-teams-ai/.github/issues/473)
shows actual source pins separately from recommended candidates.

## Selected responsibilities

| Responsibility | Reference choice and boundary |
| --- | --- |
| Primary backend runtime | Node.js and TypeScript. Rust or Go services require a concrete advantage such as measured CPU/memory needs, system integration or a needed library; they keep language-neutral external contracts. |
| TypeScript module composition | Get Modular static composition under the consumer's adopted package and module-standard pins. Each process owns its composition graph; private helpers remain ordinary local code. This does not adopt runtime plugin loading or hot replacement. |
| Public HTTP and RPC | Fastify hosts the public HTTP server; Connect handlers use `@connectrpc/connect-fastify` in that same server/process. Ordinary HTTP routes such as webhooks and health endpoints use the same host where appropriate. |
| RPC contracts | Protobuf and Buf for public APIs and genuine service boundaries. Generated transport types stay behind adapters; local application interfaces do not require `.proto` definitions. |
| Private service invocation | Standard gRPC/Protobuf through Dapr service invocation for real process boundaries. Dapr is an invocation adapter in this profile, not the public product API, business state store or workflow engine. |
| Durable asynchronous delivery | NATS JetStream through the official SDK for the service language; Node.js uses the official modular SDK, behind an owned adapter with durable pull consumers. No Moleculer Channels layer, Channels fork or custom queue implementation. |
| Application persistence | Native PostgreSQL for server and fully local backend profiles. In TypeScript, MikroORM is the selected ORM; `node-postgres` remains its underlying driver or an explicitly justified native exception. Both stay inside context-owned persistence adapters. |
| Durable workflows | Temporal behind the owning application's replaceable workflow port. Contexts retain business-state authority; the engine records workflow progress and recovery. |
| Realtime delivery | Centrifugo behind the application's delivery port. Authoritative reads, snapshots and access decisions remain with their owning application contracts. |
| Server deployment | Docker Compose for server development and small self-hosted installations; Kubernetes for the large hosted profile. Product repositories own topology, capacity, security and operational qualification. |

The [official Connect integration](https://connectrpc.com/docs/node/server-plugins/#fastify)
registers RPC handlers in Fastify; it does not create another network proxy.
RPC-only services can use an appropriate native server adapter without making
Fastify a dependency of every worker. Public Connect protocol and private gRPC
are distinct wire choices, even when their implementations use the same
[Connect library family](https://connectrpc.com/docs/introduction/).

[Dapr gRPC proxying](https://docs.dapr.io/developing-applications/building-blocks/service-invocation/howto-invoke-services-grpc/)
uses ordinary gRPC services and clients through sidecars. The receiving service
still implements its own server and application handlers. Sidecars belong to
participating service processes, not individual agents or every in-process
module. A local function call stays local. Deployment configuration and measured
capacity determine scalability; adopting Dapr does not itself qualify it.

The [official NATS JavaScript modules](https://github.com/nats-io/nats.js#readme)
separate transport and JetStream APIs. The selected
[pull-consumer model](https://docs.nats.io/learn/jetstream/pull-consumers)
keeps demand and bounded consumption with workers. Consumer identity,
acknowledgment, redelivery, idempotency and retention remain explicit adapter and
product contracts. Dapr pub/sub, actors and workflow are not alternate owners
of these selected responsibilities.

## ORM-first persistence and direct-driver exceptions

Owner direction recorded on 2026-12-06: use a maintained, qualified ORM for
ordinary application persistence in owned products where one is applicable.
Prefer stable/GA versions. A prerelease ORM requires a specific owner-approved
exception; choosing ORM-first does not select a release candidate.

**Owner selection, 2026-12-06: MikroORM is the required ORM for new
TypeScript/PostgreSQL application persistence.** The current stable family and
qualification status are in the [backend version catalog](backend-stack-versions.md).
Drizzle is superseded as the shared ORM choice; do not start new Drizzle,
Prisma, TypeORM, direct-pg CRUD, or standalone query-builder repositories as
alternatives. A different ORM requires an explicit owner decision.

Use MikroORM's public typed entity/schema, query, transaction and migration
facilities where applicable. Prefer explicit `defineEntity` or EntitySchema
inside the owning persistence adapter. Keep domain aggregates, application
ports and public contracts independent of ORM types. Use explicit entity
registration at composition and an operation-scoped EntityManager, with
one owned connection lifecycle per applicable Host/database configuration.
Do not introduce a global mutable EntityManager, an ORM/pool per agent, or
a second repository framework. Preserve feature-owned schema, migrations
and transaction semantics; use the existing domain-to-persistence mapping.

Before new persistence work, qualify the newest compatible stable published
MikroORM package family, pin its exact versions together in the consumer's
catalog/lockfile and retain existing strict compiler and native PostgreSQL
checks. Do not commit floating tags, RC or dev builds. If qualification
fails, record the exact failure and continue independent work; do not
silently choose another ORM or expand a raw-driver fallback. Existing local
ADRs must record the reviewed successor choice before changing their pins.
The selection applies immediately to new persistence design, not as proof
that any package is already admitted or installed.

Existing repositories migrate by feature in separate reviewed changes.
Do not extend their raw-driver CRUD or introduce new direct-driver features
while waiting for adoption, except a narrow explicitly approved exception.
Existing working code and essential maintenance remain supported until
their qualified replacement. `pg` may remain the ORM driver; its presence
does not permit bypassing MikroORM.

Direct driver calls or raw SQL are exceptions only when a concrete operation
cannot be expressed safely through the admitted ORM, or an existing explicitly
accepted contingency is still necessary because the ORM failed qualification.
Examples may include physical connection custody, transaction outcome
reconciliation, native database administration, or an irreducible SQL feature.
Prefer the ORM's supported SQL escape hatch with safe value handling when
sufficient; qualify actual driver bind parameters when the owning contract
requires them.
Record the exact operation, reason, owner, evidence and replacement/exit
condition in the existing repository adoption record or ADR. Do not invent a
generic repository, SQL framework, second ORM or cancellation manager.

Audit existing direct-driver repositories and replace ordinary persistence
with a single qualified ORM implementation through reviewed consumer PRs.
Preserve accepted fallbacks until their replacement passes strict compiler,
migration, exact-value, concurrency, transaction, isolation/RLS, receipt and
recovery tests as applicable. Never disable strict library checks, conceal
vendor defects, delete working persistence before replacement, or rewrite
released migrations merely to adopt an ORM. No blanket migration of tooling,
legacy references or non-database libraries is implied. The shared ORM
selection above supersedes the historical Drizzle preference.

Check the [selected MikroORM version evidence](backend-stack-versions.md#mikroorm--selected-stable-orm)
and the [existing dashboard](https://github.com/agent-teams-ai/.github/issues/473)
before extending a contingency; a known failed package is not qualified.
Local agents and CI must follow the existing adoption and dependency-policy
route, not a new competing version registry.

### Owner rollout scope and exceptions

Owner clarification on 2026-12-07 limits the current adoption work:

| Repository | Scope |
| --- | --- |
| [Orchestrator issue #161](https://github.com/agent-teams-ai/agent-teams-orchestrator/issues/161) / [qualification PR #164](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/164) | The first bounded Manifest adapter replacement is merged. Matched core/PostgreSQL 7.2.13 with its declaration-only patch passed resulting-main Node 24/26 and native PostgreSQL qualification; see the [exact scope and evidence](backend-stack-versions.md#mikroorm--selected-stable-orm). Broader consumer and deployment qualification remains separate. |
| [Identity #36](https://github.com/agent-teams-ai/identity/issues/36) | Adopt the qualified family and migrate the existing account persistence. |
| [Platform #79](https://github.com/agent-teams-ai/agent-teams-platform/issues/79) | Apply the stack to new admitted persistence only; no speculative database code. |
| [Runtime #285](https://github.com/agent-teams-ai/agent-runtime/issues/285) | New v3 persistence only; do not migrate the existing storage implementation. |
| [Account Gateway #136](https://github.com/agent-teams-ai/account-gateway/issues/136) | Owner-approved existing direct-pg exception; new ordinary persistence uses MikroORM. Preserve one transaction owner per operation. |
| Review Router | Excluded from this rollout; retain Prisma and existing stack. No migration or local instruction change. |

Qualify one exact published stable MikroORM family in the first consumer,
reuse that evidence, and adopt compatible pins through each owning repository.
Use the existing Stack Toolchain for compiler/linter/presets, Foundation/FMS
for applicable source/declaration gates, existing workspace catalogs and
lockfiles for application dependencies, and existing Renovate proposals for
updates. Keep a single central version authority. No runtime ORM dependency
inside Stack Toolchain or Foundation, shared runtime database package,
generic repository abstraction, per-agent pool or forced fleet installation.
New independently scoped persistence is admitted with the owning feature and
its native tests, not by creating unused skeleton packages.

Other repositories are not assigned migration by this table. Check actual
persistence ownership; non-database libraries and frontend packages remain
ORM-free. Existing independent SDK storage adapters retain their separate
admission and release contracts.

## Application and transport boundaries

Application use cases depend on narrow owned ports. Fastify, Connect, generated
wire models, Dapr, database clients and provider SDKs stay in adapters or outer
composition. Follow the existing
[ownership practices](engineering-quality-standard.md#clean-architecture-and-ownership)
instead of adding framework-shaped abstractions or duplicate business logic.

The public adapter establishes the authenticated user and tenant context and
invokes application interfaces. An outbound private RPC adapter calls another
service only when that boundary is needed; internal callers do not loop through
their own public HTTP API. Public and private contracts may differ and must not
expose each other's methods automatically. Each owner retains authorization and
its state boundary across local and remote placement.

GraphQL or another public API style can be added as an input adapter to the same
owned commands and queries. It receives no direct access to another context's
database or a universal service locator. Protocol choice does not create a new
business authority. RPC Protobuf adoption also does not silently migrate the
owning product's integration-event schemas.

Each effectful operation needs an explicit contract for identity, deadlines,
retry, cancellation and uncertain outcomes where applicable. Retry policies at
different layers may handle different failures, but must not independently
recreate the same effect. Keep these semantics with their owners when changing
language, deployment topology or transport.

## Server and fully local backend profiles

A client attached to a hosted target uses its public API. It does not receive
direct PostgreSQL access or start a second local backend merely because the
client runs on a desktop.

A product that adopts fully local execution may package native PostgreSQL,
`nats-server`, backend processes and the required `daprd` sidecars under owned
Supervisor component ports. `embedded-postgres` is the selected PostgreSQL
packaging mechanism for that direction, behind the Node Supervisor adapter;
the hosted profile can use independently operated PostgreSQL. Shared application
ports and persistence semantics do not imply shared process-lifecycle code.
Docker is not a prerequisite for the native local end-user profile.

Fully local delivery remains separately qualified and scheduled by the product.
Exact bundled versions, Windows/macOS/Linux lifecycle and packaging, upgrades,
backup/restore and recovery require evidence before release. The workflow engine
for a local profile is a separate owned selection; choosing Temporal for server
workflows does not automatically require a local Temporal deployment. These
references do not promote an unimplemented profile to supported status.

## Provisional choices and explicit non-decisions

**Keycloak and OpenFGA are the provisional IAM direction**, for identity and
relationship-based authorization respectively. The product's IAM decision must
still bind provider adoption, tenant isolation, revocation/consistency semantics
and deployment evidence. This table does not mark those decisions resolved or
turn provider installation into proof of authorization correctness.

**LangGraph is a candidate, not an adopted backend dependency.** If selected,
its proposed role is a bounded agent graph inside an owned execution capability.
[LangGraph checkpoints](https://docs.langchain.com/oss/javascript/langgraph/persistence)
and [Temporal workflow history](https://docs.temporal.io/workflows) both support
resumption at different scopes. Their integration needs an owning decision for
execution identity, checkpoints, retry and cancellation before implementation.
It must not create a second owner of the same business state or workflow.

Use the existing [risk-based verification workflow](engineering-quality-standard.md#change-workflow-and-evidence):
tests cover changed contracts and credible failures, with the smallest adequate
scope and the repository's required gates. No new validator, test suite or
dependency is required merely to repeat this reference in another repository.
