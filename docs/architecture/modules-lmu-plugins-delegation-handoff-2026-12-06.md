# Modules, LMU and plugins — delegation handoff (2026-12-06)

**Status:** owner-requested coordination snapshot; **not** an accepted ADR, new implementation mandate, shared runtime, release gate, or independent approval. Originally checked on 2026-12-06; execution route refreshed 2026-12-07 against actual main, merged PRs and active owner branches. This is navigation, not live task state. Before starting or resuming, read the owning plan and current PR/main; a completed row is never an assignment to redo it.

**Single source of truth:** [ecosystem ownership](ecosystem-vision.md), [Engineering Quality Standard](../engineering-quality-standard.md), then each linked repository's accepted decisions and maintained implementation plan. This handoff deliberately contains **no second canonical backlog**. Owners record execution and evidence in their existing plan/PR. No card assigns a human reviewer or presumes implementation admission.

## Scope of delegation (owner clarification, 2026-12-06)

Delegate **four** independent module-program lanes only: GM, Engineering Foundation/FMS, EF and LMU. Each agent owns its existing repository plan and PR/branch; reuse existing work and do not assign competing writers. The Product Host is a consumer: a later, separately authorized integration PR may prove the accepted GM + EF + LMU contracts together, but it must not expand into the Orchestrator roadmap. Runtime, Custody Keeper and Browser/Desktop UI are independent product/subsystem roadmaps and are **not delegated by this handoff**. Their evidence below is dependency context only, not implementation admission. FMS consumer qualification likewise does not authorize broader Orchestrator work. Existing owner-approved PRs retain their own scope and owners.

## Why this decomposition

The overall direction is sound **within its demonstrated profile**. Keep the mechanisms independently usable and join them only at the selected consuming Host:

- **Get Modular (GM):** neutral capability identities, explicit module declarations and deterministic static composition; not grants or durable activation.
- **Engineering Foundation / FMS:** development-only source, type, test and release enforcement; never a product runtime dependency.
- **Extension Foundation (EF):** signed/captured artifact identity, trust, distribution and proposed extension contracts; not a product grant store or universal resolver.
- **Live Module Updates (LMU):** one qualified update algorithm per supported execution/replacement profile; not the product authority or canonical state.
- **Runtime / Custody Keeper:** actual execution, process custody, operation identity and safe settlement; no business Team/Run ownership.
- **Product Host / Orchestrator:** explicit permissions, confirmed effect intent, installed/active state, durable receipts, invocation, reconcile/restart and operator recovery.
- **Frontend / UI Foundation:** optional presentation of accepted Host capabilities; neither client can grant itself authority.

Library/TEST qualification, packaged artifact, stable public SPI, actual product adoption, and product E2E are **different results**. A signed plugin can still execute unsafe code; an ordinary non-isolated JS Host must not claim hostile-code containment. Do not silently implement a second resolver, dependency graph, grant ledger, lifecycle engine, service locator or UI framework.

## Verified checkpoint: four delegated lanes

Checkpoint refreshed 2026-12-07. Open means ongoing, not failed or blocked.
Follow the live owner source when any listed PR changes; do not create a second
progress register or repeatedly rewrite this table for CI status alone.

| Lane | Delivered source and retained evidence | Current execution route |
| --- | --- | --- |
| **GM** | [#274](https://github.com/agent-teams-ai/get-modular/pull/274), [#275](https://github.com/agent-teams-ai/get-modular/pull/275), [#270](https://github.com/agent-teams-ai/get-modular/pull/270) merged; Windows fix `3efc6fe8`, SDK documentation `562088e7`; remaining M3 plan at `b524c9cc` | Existing M3 [#278](https://github.com/agent-teams-ai/get-modular/pull/278), independent construction roots and migration witness; [#277](https://github.com/agent-teams-ai/get-modular/pull/277) is the separate affected-lane CI pilot. Follow the maintained roadmap, not the closed PRs |
| **FMS / Engineering Foundation** | [#520](https://github.com/agent-teams-ai/engineering-foundation/pull/520) merged `5b2bb450`; [release #522](https://github.com/agent-teams-ai/engineering-foundation/pull/522) merged `08b1033c`; published FMS 0.4.10 referenced by the existing consumer | [Consumer #163](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/163) qualifies the exact release in existing TEST suites; [FMS #523](https://github.com/agent-teams-ai/engineering-foundation/pull/523) is a measured follow-up candidate. Do not assume the 1000-feature exit passed or apply a second optimization before the actual result |
| **EF** | [#70](https://github.com/agent-teams-ai/extension-foundation/pull/70), [#75](https://github.com/agent-teams-ai/extension-foundation/pull/75), [#76](https://github.com/agent-teams-ai/extension-foundation/pull/76), [#79](https://github.com/agent-teams-ai/extension-foundation/pull/79), [#80](https://github.com/agent-teams-ai/extension-foundation/pull/80) merged; latest `89e0a35f`. Private Configure + Add author/artifact TEST proof, hardened inputs, no stable SPI | Follow the [bounded experimental continuation](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/architecture/plugin-delivery-plan.md#first-useful-experimental-plugin-2026-12-07). No open implementation PR at this checkpoint; identify a distinct remaining EF-owned mechanism before creating one |
| **LMU** | [#24](https://github.com/agent-teams-ai/live-module-updates/pull/24), [#34](https://github.com/agent-teams-ai/live-module-updates/pull/34), [#36](https://github.com/agent-teams-ai/live-module-updates/pull/36), [#38](https://github.com/agent-teams-ai/live-module-updates/pull/38), [#40](https://github.com/agent-teams-ai/live-module-updates/pull/40) merged. #38 joins signed EF, GM composition and actual PostgreSQL/native TEST Host; #40 refreshes ownership and E.2 evidence | Existing [#41](https://github.com/agent-teams-ai/live-module-updates/pull/41) addresses observed stale Unix ingress after Host crash; follow the maintained A–J ledger. PostgreSQL is a private test-Host mechanism, not a production LMU dependency |

Readiness is evaluated against each owner's criteria. A merge is not a claim
that resulting-main CI, publication or product adoption has passed. Read exact
run receipts in the owner PR. Preserve all existing gates.

## Copyable task cards — four module-program owners

### 1. GM — static composition, packed qualification and real consumer

**Owner/plan:** [current contract](https://github.com/agent-teams-ai/get-modular/blob/main/docs/architecture/current-contract.md), [Consumer Module Standard](https://github.com/agent-teams-ai/get-modular/blob/main/docs/architecture/common-assembly.md#consumer-module-standard), [remaining M3 increments](https://github.com/agent-teams-ai/get-modular/blob/main/docs/architecture/mvp-implementation-roadmap.md#remaining-m3-execution-increments).

**Do:** Continue the existing M3 owner PR #278 and applicable remaining A–E increments. Keep the separate #277 CI pilot separate. Reuse accepted Windows #275 and SDK #270; do not restart their work. Use the retained installed archive and existing harness; qualify only missing construction/runtime/recovery guarantees. No product feature is required.

**Acceptance:** Exact artifact and independent installed roots, migration and recovery witnesses, required native matrix with unchanged failure deadlines, complete review and actual-main evidence. No new resolver, automatic registry, Host authority or speculative infrastructure. Publication and product adoption remain separate.

### 2. Engineering Foundation / FMS — nested source indexing

**Owner/plan:** [FMS implementation](https://github.com/agent-teams-ai/engineering-foundation/blob/main/packages/feature-module-standard/src/features/feature-layout/application/analyze-feature-tree.ts), [existing consumer #163](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/163), [Orchestrator F7 plan](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/main/docs/architecture/composition-and-dependency-injection.md#full-foundation-implementation-plan).

**Do:** Use released 0.4.10 from #520/#522 in the existing narrowly scoped TEST consumer. Read the actual 8/100/500/1000 results before deciding whether #523's measured owner-index follow-up is needed. Preserve order, diagnostics and published contracts. Do not redo #520 or broaden Orchestrator's runtime/feature scope.

**Acceptance:** Exact installed package and lock, semantic parity including rejecting cases, existing source 60s/compiler 180s/runtime 120s/whole 600s limits unchanged. Count 1000 PASS only with full source/compiler/runtime evidence. Qualify any needed successor at its owner; retain normal release and consumer checks.

### 3. EF — composable plugin contract and trusted artifact path

**Owner/plan:** [Plugin Delivery Plan](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/architecture/plugin-delivery-plan.md), [OD-003](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/open-decisions/OD-003-module-runtime-and-public-spi-choices.md).

**Do:** Retain the accepted private libraries and merged Configure + Add author qualification in #79/#80. Compare remaining E0–E6 obligations with LMU's existing joined reference before adding code. Resolve a specific missing shared contract or mechanism only; use existing experimental modules, actual installed packages and a minimal independent oracle. No new product plugin, Orchestrator-specific code, second lifecycle/Host, public SPI or real plugin release in the current task. The product candidate remains deferred.

**Acceptance:** Retain exact signed artifact, compatibility, dependency conflict, receiver denial, optional absence and immutable configuration evidence. Use GM and LMU for their graph/lifetime obligations; prove a missing EF-owned guarantee only if existing evidence is insufficient. No inherited permissions, private implementation imports or unsupported sandbox claims.

### 4. LMU — supported replacement, process continuity and exact owner state

**Owner/plan:** [A–J execution/completion ledger](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/plans/competitive-extension-implementation-plan.md#implementation-continuation-and-completion-ledger), [cooperative operation](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/cooperative-operation-usage.md), [qualification matrix](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/research/foundation-qualification-matrix.md).

**Do:** Continue #41's concrete observed stale-ingress failure in the existing private Host. Reuse the #38 joined signed reference and #40 ledger. For other cards, prove a distinct missing LMU-owned guarantee before expanding fixtures. Do not write another storage/authority/lifecycle engine or copy product-specific persistence. Record external owner primitives as dependencies, not additional assignments.

**Acceptance:** Preserve useful A/B and held original work, current authority and exact receipt, same-endpoint recovery after crash and foreign-endpoint preservation, disable/removal, original cleanup and unaffected sibling work. Reuse the existing native/PostgreSQL harness only for durability/physical guarantees. No claim of production Host adoption or hostile isolation.

## External boundaries — not assignments

- Product Host: supplies its existing authority, state and execution ports. Only a separately agreed, minimal consumer integration of accepted GM + EF + LMU contracts is in scope; Orchestrator F5 and [#157](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/157) are not module-program work.
- Runtime, Custody Keeper and Frontend/UI: supply applicable existing contracts or remain external dependencies. Do not implement their product roadmaps under this assignment. If a selected module profile needs an unavailable external capability, document that dependency in the existing owner plan; continue independent module qualification without claiming unsupported product readiness.

## Dependency order, assignment and closing criteria

**Execution discipline:** follow the existing [practical fixture-first rule](../engineering-quality-standard.md#practical-fixture-first-qualification) and [coherent delivery rule](../engineering-quality-standard.md#coherent-delivery-increments-and-productive-parallelism).

Before starting a work item, read current main and the existing owner PR, review
its actual diff, and find the first unmet acceptance case. If the result already
exists, reuse it and move to the next authorized case; never redo a closed task.
One writer owns each active PR/shared file. Record only the concrete missing
behavior, smallest implementation, existing test command and expected exit.
No new planning cycle for an already settled decision, no target LOC or test
count, and no new fixture if the existing one proves the guarantee. Stop when
the selected profile is demonstrated. Coordinate through maintained owner
plans and exact artifacts, not a second shared status database.

Continue the four lanes independently during CI. Publish factual navigation
corrections promptly through the existing authorized direct-main route where
eligible; otherwise use the existing PR. Do not wait on unrelated CI or
invent scope while checks run. Do not begin real plugin releases or adjacent
product implementation until the assigned module/plugin system is complete
and the owner authorizes the later adoption.

**Serial joins:** qualified FMS artifact → existing TEST consumer; admitted private EF contract and verified artifact → independently authored experimental plugin; existing qualified GM/EF/LMU reference → only uncovered joined guarantees. Stable public contracts, real product adoption, Runtime execution, isolation and UI qualification retain their own applicable gates and authorization. Do not lower acceptance criteria or duplicate the A–J ledger.

Each of the four delegated lanes' completion packets must include: (1) scope/owner and accepted source; (2) exact commit and artifact digest or package version; (3) positive and refusing actual tests, runner OS, versions, original run links and skipped counts; (4) independent review or documented applicable approval requirement; (5) merged PR/main post-merge checks; (6) remaining unqualified claims and next owning gate. **Only then** update that lane's owning readiness register. Documentation PR success is never equivalent to product E2E.
