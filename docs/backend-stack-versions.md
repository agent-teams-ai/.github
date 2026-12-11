# Backend versions — Technology Stack Catalog

Owner direction proposed on 2026-11-27. This is the shared version-selection
reference for the technologies in [Backend Stack](backend-stack.md), not a
fleet lockfile or a production admission record. Follow the common
[Technology Stack Catalog rules](technology-stack.md#how-agents-choose-a-version)
for all version selections.

## Recommended candidates and evidence

Initial observations on 2026-11-27. The table records exact candidates to
evaluate first, not a mandate to install all entries. A released candidate
is not a qualified candidate. Historical test or lockfile evidence is scoped
to the cited source and does not qualify a new consumer. Refresh upstream
metadata on each relevant task even if this table has not yet been updated.

| Technology / channel | Exact candidate or reference | Evidence and boundary |
| --- | --- | --- |
| Node.js | 26.11.1 tooling; 24.21.0 compatibility | [Owning Node profile](node-runtime-compatibility.md). Product production runtimes retain their accepted supported lanes. |
| TypeScript / Oxlint / Oxfmt | Use the exact [Stack Toolchain manifest](https://github.com/agent-teams-ai/engineering-foundation/blob/main/packages/stack-toolchain/toolchain-manifest.json) of the adopted release | Do not duplicate compiler/tool pins here; use the owning [tooling catalog](development-tools.md) and qualified release. |
| Engineering Foundation / Stack Toolchain / FMS | 4.0.2 / 0.3.1 / 0.4.3 | Observed together in [Identity #2's locked graph](https://github.com/agent-teams-ai/identity/blob/eb002b18176f34de26248c8cd12ea6cc9d8d455f/pnpm-lock.yaml); consumer and central admission remain separate. Follow Docs Cohort rules where applicable. |
| Get Modular | core and assembly 0.8.0; resources 0.2.2; conformance 0.5.2 | Observed in the same Identity candidate. Verify current public exports, consumer module standard and the compatible package family. |
| Fastify stable | 5.12.8 | [npm](https://www.npmjs.com/package/fastify?activeTab=versions); observed Identity HTTP host candidate. |
| Connect ES stable | connect, connect-node and connect-fastify 2.3.0 | [npm](https://www.npmjs.com/package/@connectrpc/connect); observed Identity family. Install only applicable adapters. |
| Protobuf ES / Buf stable | @bufbuild/protobuf and protoc-gen-es 2.17.0; @bufbuild/buf 1.75.0 | [Protobuf](https://www.npmjs.com/package/@bufbuild/protobuf), [Buf](https://www.npmjs.com/package/@bufbuild/buf); observed Identity graph. Keep generation and wire tests coupled. |
| PostgreSQL stable | 19.0 new-major candidate; 18.7 existing 18.x candidate | [19 GA](https://www.postgresql.org/about/news/postgresql-19-released-3449/), [18.7](https://www.postgresql.org/docs/18/release-18-7.html). Identity's actual 18.7 test evidence is not qualification of 19. |
| node-postgres stable | pg 8.23.1 | [npm](https://www.npmjs.com/package/pg?activeTab=versions); observed in Orchestrator main and Identity candidate. Keep transaction ownership and precise codecs. |
| MikroORM, stable (selected 2026-12-06) | core, postgresql and migrations 7.2.13; CLI only if needed | [Release](https://github.com/mikro-orm/mikro-orm/releases/tag/v7.2.13), [core](https://www.npmjs.com/package/@mikro-orm/core), [postgresql](https://www.npmjs.com/package/@mikro-orm/postgresql), [migrations](https://www.npmjs.com/package/@mikro-orm/migrations). Newest observed stable family; the bounded Orchestrator core/PostgreSQL qualification includes the declaration-only patch and limitations recorded below. |
| Embedded PostgreSQL wrapper, provisional beta | embedded-postgres 19.0.0-beta.20; 18.7.0-beta.19 for 18.x | [npm](https://www.npmjs.com/package/embedded-postgres?activeTab=versions). Actual engine/platform payload, offline lifecycle and restore qualification required; not released product pins. |
| Dapr stable | 1.19.2 | [Release](https://github.com/dapr/dapr/releases/tag/v1.19.2). Actual private invocation boundary and topology qualification required. |
| NATS server stable | 2.15.3 | [Release](https://github.com/nats-io/nats-server/releases/tag/v2.15.3). JetStream durability and local lifecycle qualification required. |
| NATS Node SDK stable | @nats-io/nats-core, transport-node, jetstream 3.5.0 | [Release](https://github.com/nats-io/nats.js/releases/tag/v3.5.0); matching source manifests in that tag. Install only necessary modules; verify registry artifacts. |
| Temporal stable | server 1.32.2; TypeScript client/worker/workflow 1.24.0 observed baseline | [Server release](https://github.com/temporalio/temporal/releases/tag/v1.32.2); [Orchestrator lockfile](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/296173655e886896ebc24c472cf71e4c7f8faa66/pnpm-lock.yaml). Recheck SDK family and server compatibility. |
| Centrifugo stable | 6.10.3 | [Release](https://github.com/centrifugal/centrifugo/releases/tag/v6.10.3); proposed evaluation, not an adopted fleet deployment. |
| Keycloak / OpenFGA stable, provisional IAM direction | 26.8.2 / 1.23.0 | [Keycloak](https://github.com/keycloak/keycloak/releases/tag/26.8.2), [OpenFGA](https://github.com/openfga/openfga/releases/tag/v1.23.0). Separate identity, authorization and deployment qualification; no automatic IAM adoption. |
| JOSE stable | 6.2.18 | Observed in Identity candidate; use the maintained JWT/JWKS library only at the owning security boundary. |

For Docker Compose, Kubernetes, language-specific SDKs, native binaries and
deployment images, the owning profile selects the exact versions, image
digests and artifact integrity after reviewing its deployment requirements.
Do not infer a qualified image from a release tag. LangGraph is not selected;
do not install or assign an adoption version by default.

### MikroORM — selected stable ORM

The owner selected MikroORM on 2026-12-06 for new TypeScript/PostgreSQL
application persistence and feature-by-feature replacement of existing
ordinary direct-driver repositories. Drizzle is historical evidence, not a
second selectable default. See the [ORM-first rule](backend-stack.md#orm-first-persistence-and-direct-driver-exceptions).

Use the newest eligible stable published family at adoption time; 7.2.13 remains
the latest stable release observed on 2026-12-11 (published 2026-11-27).
Use exact matching core, PostgreSQL driver, migrations and CLI versions
where applicable, checking published peer metadata, frozen install and
registry integrity. Never use a floating tag or automatically select dev/RC.

The first bounded Sandbox Manifest replacement merged through
[Orchestrator #164](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/164)
on 2026-12-08 at
[`b9c93216201cb7dc6a826281d360cb9469517601`](https://github.com/agent-teams-ai/agent-teams-orchestrator/commit/b9c93216201cb7dc6a826281d360cb9469517601).
Its [exact catalog](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/b9c93216201cb7dc6a826281d360cb9469517601/pnpm-workspace.yaml)
pins core/PostgreSQL 7.2.13 with a
[declaration-only CleanTypeConfig patch](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/b9c93216201cb7dc6a826281d360cb9469517601/patches/@mikro-orm__core@7.2.13.patch).
That patch is part of the qualified strict TypeScript 7.0.2 tuple; it changes
no runtime or SQL behavior and does not qualify the unpatched declarations.

The resulting-main [Architecture run 48135291661](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/48135291661)
passed all five selected jobs, including the complete Node 24/26 checks and
real PostgreSQL 16.16 tests. The native Manifest suite exercised immutable
writes, transaction-local RLS and connection reuse, exact timestamps, atomic
outbox, rollback, lost-commit-response reconciliation, restart and checked-out
backend termination. Ordinary reads and writes now use the MikroORM adapter;
the immutable owner-role DDL migration retains its narrow direct-pg exception.

This evidence covers the existing Manifest adapter and installed consumer,
not migrations/CLI packages, arbitrary features, other consumers, PgBouncer
or every deployment profile. The query-formatting/logging limitation below
still applies. [Orchestrator #161](https://github.com/agent-teams-ai/agent-teams-orchestrator/issues/161)
remains the owning adoption task; its earlier raw-pg baseline is historical.

Check strict TypeScript 7.0.2 with library checks enabled, Node 24/26,
actual PostgreSQL, explicit entity metadata without a second reflection
compiler, transaction/connection custody, rollback, current tenant/RLS,
outbox, receipt/revision/fencing, exact values and timestamps, migrations,
ambiguous commit, cancellation and recovery as applicable. Qualify operation
scope and no shared mutable identity map. Check actual SQL bind behavior
and safe redaction in [upstream #8001](https://github.com/mikro-orm/mikro-orm/issues/8001);
SQL formatting and driver bind parameters are not interchangeable evidence.
If the exact stable family fails an applicable check, retain the failure and
existing bounded fallback; do not weaken the gate or choose another ORM
without owner direction.

### Drizzle qualification — first shared candidate

[Orchestrator ADR-0052](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/296173655e886896ebc24c472cf71e4c7f8faa66/docs/decisions/0052-adapter-local-drizzle-and-bounded-dialect-duplication.md)
and [Runtime S2](https://github.com/agent-teams-ai/agent-runtime/blob/e7fa39a169277089fc10dbe6f679d49f537c9539/docs/architecture/agent-runtime-architecture-program-s2-operations-storage.md)
selected the historical exact RC.4 baseline.
[Orchestrator OD-003](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/296173655e886896ebc24c472cf71e4c7f8faa66/docs/open-decisions/OD-003-persistence-composition.md)
reports 25/25 historical SQLite/PostgreSQL semantic scenarios.
[Runtime storage verification](https://github.com/agent-teams-ai/agent-runtime/blob/e7fa39a169277089fc10dbe6f679d49f537c9539/research/architecture-critique-2026-10/storage-verification/storage-report.md)
reports 47 vendor declaration diagnostics with strict TS 7.0.2 for RC.4 and
73 for 0.45.3. These are not current qualification.
[Identity ADR-0002](https://github.com/agent-teams-ai/identity/blob/eb002b18176f34de26248c8cd12ea6cc9d8d455f/docs/decisions/0002-native-postgres-first-slice.md)
records 72 diagnostics for 0.45.4 (original logs unavailable) and the accepted
native pg contingency.

Owner clarification on 2026-12-06: prefer a qualified stable ORM, not an RC
by default. Drizzle ORM 0.45.4 and Kit 0.31.11 are the observed stable
candidates, not admitted pins. Identity ADR-0002 above records the failed
stable ORM check; do not repeat the unchanged failed tuple. Upstream
[#5187](https://github.com/drizzle-team/drizzle-orm/issues/5187) documents
declaration defects even with TypeScript 5.9 and related fixes for
`stripInternal` and cross-dialect optional peer references.

The published RC.6 pair failed strict TypeScript 7.0.2 in
[Identity run 46080391580](https://github.com/agent-teams-ai/identity/actions/runs/46080391580)
on 2026-11-28: three unresolved builder types; PostgreSQL runtime semantics
were not reached. [Upstream #6728](https://github.com/drizzle-team/drizzle-orm/issues/6728)
remains open and documents the missing declaration names, including
reproduction on TypeScript 5.9.3 and a candidate fix. A report that RC.5
lacks these three errors does not qualify RC.5 or authorize its adoption.
Preserve the exact failure evidence in the existing dashboard.

The owner has superseded the earlier Drizzle candidate with MikroORM.
Retain these failed-version observations for provenance and migration
planning; do not rerun Drizzle qualification or adopt Drizzle for new work
unless the owner explicitly reopens the technology decision. Existing
accepted repository pins and contingencies need a reviewed local successor,
not a silent catalog replacement.

## Repository synchronization

Use the common [Technology Stack Catalog synchronization route](technology-stack.md#repository-synchronization)
for backend and all other technology families. The dashboard and automation are
shared across the ecosystem; no separate backend version map is maintained.
