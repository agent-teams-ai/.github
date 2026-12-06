# Modules, LMU and plugins — delegation handoff (2026-12-06)

**Status:** owner-requested coordination snapshot; **not** an accepted ADR, new implementation mandate, shared runtime, release gate, or independent approval. Checked against GitHub PR metadata, existing source plans and CI results on 2026-12-06. Recheck each exact head, branch rules and owner evidence before acting; later PR activity supersedes this snapshot.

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

| Lane | Source-evidence checkpoint (2026-12-06) | Immediate next owner action |
| --- | --- | --- |
| **GM** | [M3 #274](https://github.com/agent-teams-ai/get-modular/pull/274) merged; [Windows fix #275](https://github.com/agent-teams-ai/get-modular/pull/275) passed exact-head CI **66 success / 1 selected skip** on `42954649` but is not merged; [docs #270](https://github.com/agent-teams-ai/get-modular/pull/270) remains open; [CI 47689677280](https://github.com/agent-teams-ai/get-modular/actions/runs/47689677280) is green on `bdcf8041` (66 success / 1 selected skip), not a substitute for validation against merged #275 | Obtain required maintainer review for #275, merge and verify `main`; rerun #270 on accepted fix before its own review/merge. Broader M3 runtime/release remains separate |
| **FMS / Engineering Foundation** | [#520](https://github.com/agent-teams-ai/engineering-foundation/pull/520) open; full CI, CodeQL and PR Feedback succeed on `8dd285e`; ReviewRouter reported incomplete coverage and no approved review is confirmed | Complete applicable review/merge, publish or select an actual qualified artifact, then separately test adoption in the Orchestrator consumer |
| **EF** | [#70](https://github.com/agent-teams-ai/extension-foundation/pull/70) and [#75](https://github.com/agent-teams-ai/extension-foundation/pull/75) merged; [#76](https://github.com/agent-teams-ai/extension-foundation/pull/76) remains an open, green-docs **proposal** | Close review/merge for the proposal only, then resolve the scoped OD-003 public seam before independently authored executable plugin exposure |
| **LMU** | [#24](https://github.com/agent-teams-ai/live-module-updates/pull/24), [#34](https://github.com/agent-teams-ai/live-module-updates/pull/34), [#36](https://github.com/agent-teams-ai/live-module-updates/pull/36) merged; cooperative/Node/browser/GM/EF TEST evidence exists | Continue the next selected recyclable-process, durable-authority or stream-profile increment under existing A–J owner ledger; do not equate a TEST Host with product adoption |

Readiness is evaluated against each module owner’s criteria, not the number of PRs. Product adoption and production Host acceptance are separate downstream outcomes.

## Copyable task cards — four module-program owners

### 1. GM — static composition, packed qualification and real consumer

**Owner/plan:** [Get Modular current contract](https://github.com/agent-teams-ai/get-modular/blob/main/docs/architecture/current-contract.md), [Consumer Module Standard](https://github.com/agent-teams-ai/get-modular/blob/main/docs/architecture/common-assembly.md#consumer-module-standard), [roadmap](https://github.com/agent-teams-ai/get-modular/blob/main/docs/architecture/mvp-implementation-roadmap.md). Candidate [#270](https://github.com/agent-teams-ai/get-modular/pull/270); M3 implementation [#274](https://github.com/agent-teams-ai/get-modular/pull/274).

**Do:** Follow [#275](https://github.com/agent-teams-ai/get-modular/pull/275): it replaced the slow Windows PowerShell failure serializer without changing the 30-second acknowledgement deadline; the original failing Windows Node 24 Core case and full [CI 47688384964](https://github.com/agent-teams-ai/get-modular/actions/runs/47688384964) now pass on `42954649` (66 success, 1 policy-selected skip). It is **awaiting maintainer approval and merge**; do not count its PASS on #270. Then rerun [#270](https://github.com/agent-teams-ai/get-modular/pull/270) on the accepted main, review its M3 status correction, merge and check main. Qualify a real consumer against its pinned supported GM package, not a different local artifact.

**Acceptance:** Original failure reproduced or causally explained; correct error/teardown behavior on Windows; full exact-head required matrix PASS; independent installed consumer follows the public package and its lock; no new Host authority, dependency resolver, automatic registration or second graph. Record PR SHA, actions run and post-merge main result.

### 2. Engineering Foundation / FMS — nested source indexing

**Owner/plan:** [FMS source/layout implementation](https://github.com/agent-teams-ai/engineering-foundation/blob/main/packages/feature-module-standard/src/features/feature-layout/application/analyze-feature-tree.ts), [#520](https://github.com/agent-teams-ai/engineering-foundation/pull/520), [Orchestrator F7 plan](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/main/docs/architecture/composition-and-dependency-injection.md#full-foundation-implementation-plan).

**Do:** Complete #520 review and checks. Preserve order, diagnostics, empty/nested directories, `__proto__` names and published contracts. Promote only via existing version/release process. Separately qualify an exact published FMS artifact in the existing Orchestrator TEST consumer in a narrowly scoped consumer-owned PR; rerun unchanged 8/100/500 and isolated 1000 suites. Do not expand into product runtime work.

**Acceptance:** Semantic parity for representative negative cases; full required CI/CodeQL/review; consumer's exact installed artifact and lockfile; original 60-second source deadline **unchanged**, full 1000 source + compiler + runtime evidence before calling 1000 PASS. Benchmarks for indexing alone do not qualify the whole fixture.

### 3. EF — composable plugin contract and trusted artifact path

**Owner/plan:** [Plugin Delivery Plan](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/architecture/plugin-delivery-plan.md), [OD-003](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/open-decisions/OD-003-module-runtime-and-public-spi-choices.md), candidate [#76](https://github.com/agent-teams-ai/extension-foundation/pull/76).

**Do:** Finish current proposal review without treating merge as public SPI adoption. Resolve only the concrete owner-selected first extension profile. Start with contract-first authoring and **Configure + Add**; add read-only Observe only if required. Independently author and pack one plugin; verify bytes, identity and required contract before side effects; exercise consumer-supplied capabilities and denial through a minimal independently authored TEST Host, without implementing a product Host. Reuse ordinary package/artifact tools.

**Acceptance:** Positive independent author→artifact→verify→installed Host case plus wrong digest, incompatible contract, absent optional capability, cycle/conflict, forbidden action, stale generation, affected-dependent update/remove. No inherited permissions, private implementation imports, bespoke registry, unconditional Decorate/Replace or arbitrary unisolated executable claims.

### 4. LMU — supported replacement, process continuity and exact owner state

**Owner/plan:** [A–J execution/completion ledger](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/plans/competitive-extension-implementation-plan.md#implementation-continuation-and-completion-ledger), [cooperative operation](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/cooperative-operation-usage.md), [qualification matrix](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/research/foundation-qualification-matrix.md). Evidence [#34](https://github.com/agent-teams-ai/live-module-updates/pull/34), [#36](https://github.com/agent-teams-ai/live-module-updates/pull/36).

**Do:** Choose the next uncompleted LMU-owned ledger card; bind the exact selected artifact to GM composition and existing LMU operation. For a stronger process/stream profile, first identify the actual state, activity/drain, process owner and generation policy, then add only the missing LMU-owned primitive. For an unavailable external primitive, record the dependency; do not implement the other owner's subsystem. Keep committed receipts and in-flight A-generation work stable across A→B, revoke new work on denied B, and reconcile restart.

**Acceptance:** A invocation → B preflight/rejection controls → atomic owned activation where supported → A in-flight settlement → B useful effect → removal/disable → crash/restart recovered truth, without a second active-head store or universal lifecycle. Plain cooperative evidence is not transferable to untested isolation profiles.

## External boundaries — not assignments

- Product Host: supplies its existing authority, state and execution ports. Only a separately agreed, minimal consumer integration of accepted GM + EF + LMU contracts is in scope; Orchestrator F5 and [#157](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/157) are not module-program work.
- Runtime, Custody Keeper and Frontend/UI: supply applicable existing contracts or remain external dependencies. Do not implement their product roadmaps under this assignment. If a selected module profile needs an unavailable external capability, document that dependency in the existing owner plan; continue independent module qualification without claiming unsupported product readiness.

## Dependency order, assignment and closing criteria

**Delegate in parallel now:** GM/Windows qualification, FMS #520, EF #76/OD-003 contract discussion, and LMU scoped unfinished cards. Give **one agent one owner PR/branch**; check existing automated tasks and colleagues before assigning, to avoid simultaneous writes. Each maintains their owner document, commits promptly and documents exact HEAD + original test artifacts. Do not dispatch additional product/subsystem implementation work as part of this delegation.

**Serial joins:** qualified FMS artifact → existing TEST consumer; selected EF public contract → independently authored plugin; accepted GM/EF/LMU contracts → bounded installed TEST Host. External product adoption, Runtime execution, isolation and UI qualification retain their own plans and authorization. Do not lower any existing acceptance criteria or change the A–J owner ledger.

Each of the four delegated lanes' completion packets must include: (1) scope/owner and accepted source; (2) exact commit and artifact digest or package version; (3) positive and refusing actual tests, runner OS, versions, original run links and skipped counts; (4) independent review or documented applicable approval requirement; (5) merged PR/main post-merge checks; (6) remaining unqualified claims and next owning gate. **Only then** update that lane's owning readiness register. Documentation PR success is never equivalent to product E2E.
