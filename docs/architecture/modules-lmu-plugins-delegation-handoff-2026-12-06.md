# Modules, LMU and plugins — delegation handoff (2026-12-06)

**Status:** owner-requested coordination snapshot; **not** an accepted ADR, new implementation mandate, shared runtime, release gate, or independent approval. Checked against GitHub PR metadata, existing source plans and CI results on 2026-12-06. Recheck each exact head, branch rules and owner evidence before acting; later PR activity supersedes this snapshot.

**Single source of truth:** [ecosystem ownership](ecosystem-vision.md), [Engineering Quality Standard](../engineering-quality-standard.md), then each linked repository's accepted decisions and maintained implementation plan. This handoff deliberately contains **no second canonical backlog**. Owners record execution and evidence in their existing plan/PR. No card assigns a human reviewer or presumes implementation admission.

## Scope of delegation (owner clarification, 2026-12-06)

Delegate **four** independent module-program lanes only: GM, Engineering Foundation/FMS, EF and LMU. Each agent owns its existing repository plan and PR/branch; reuse existing work and do not assign competing writers. The Product Host is a consumer: a later, separately scoped integration PR may prove the accepted GM + EF + LMU contracts together, but it must not expand into the Orchestrator roadmap. Runtime, Custody Keeper and Browser/Desktop UI are independent product/subsystem roadmaps and are **not delegated by this handoff**. Their evidence below is dependency context only, not implementation admission. FMS consumer qualification likewise does not authorize broader Orchestrator work. Existing owner-approved PRs retain their own scope and owners.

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

## Verified checkpoint: four delegated lanes and external dependencies

| Lane | Source-evidence checkpoint (2026-12-06) | Immediate next owner action |
| --- | --- | --- |
| **GM** | [M3 #274](https://github.com/agent-teams-ai/get-modular/pull/274) merged; [Windows fix #275](https://github.com/agent-teams-ai/get-modular/pull/275) passed exact-head CI **66 success / 1 selected skip** on `42954649` but is not merged; [docs #270](https://github.com/agent-teams-ai/get-modular/pull/270) remains open; [CI 47689677280](https://github.com/agent-teams-ai/get-modular/actions/runs/47689677280) is green on `bdcf8041` (66 success / 1 selected skip), not a substitute for validation against merged #275 | Obtain required maintainer review for #275, merge and verify `main`; rerun #270 on accepted fix before its own review/merge. Broader M3 runtime/release remains separate |
| **FMS / Engineering Foundation** | [#520](https://github.com/agent-teams-ai/engineering-foundation/pull/520) open; full CI, CodeQL and PR Feedback succeed on `8dd285e`; ReviewRouter reported incomplete coverage and no approved review is confirmed | Complete applicable review/merge, publish or select an actual qualified artifact, then separately test adoption in the Orchestrator consumer |
| **EF** | [#70](https://github.com/agent-teams-ai/extension-foundation/pull/70) and [#75](https://github.com/agent-teams-ai/extension-foundation/pull/75) merged; [#76](https://github.com/agent-teams-ai/extension-foundation/pull/76) remains an open, green-docs **proposal** | Close review/merge for the proposal only, then resolve the scoped OD-003 public seam before independently authored executable plugin exposure |
| **LMU** | [#24](https://github.com/agent-teams-ai/live-module-updates/pull/24), [#34](https://github.com/agent-teams-ai/live-module-updates/pull/34), [#36](https://github.com/agent-teams-ai/live-module-updates/pull/36) merged; cooperative/Node/browser/GM/EF TEST evidence exists | Continue the next selected recyclable-process, durable-authority or stream-profile increment under existing A–J owner ledger; do not equate a TEST Host with product adoption |
| **Orchestrator / Host** | [#150–154](https://github.com/agent-teams-ai/agent-teams-orchestrator/pulls?q=is%3Apr+is%3Aclosed) and [#156](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/156) merged; native F7 8/100/500 qualified, 1000 not; [external PR #157](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/157) is Ready for Review, [Architecture CI 47692908237](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47692908237) passed for `b033e759` against base `330e3f214`; both Linux Node lanes ran the native owned PostgreSQL abort case with zero agent-context skips; main subsequently advanced to `3c33e07b` and independent approval is absent | Finish #157 native PostgreSQL/Node24+26, review and main evidence; F5 current authority, O2–O5/O9 and the product Host join remain separate |
| **Runtime / H1–H2** | [#273](https://github.com/agent-teams-ai/agent-runtime/pull/273) is research-only; [#260](https://github.com/agent-teams-ai/agent-runtime/pull/260) is a deliberately RED cross-boot oracle, not a product PASS | Own real operation/step handoff, durable Run/Resume and anti-duplicate effects before LMU H1/H2 product acceptance |
| **Native isolation / Custody** | [Custody Keeper #1](https://github.com/agent-teams-ai/custody-keeper/pull/1) remains draft; its original TEST report claims 88 passed fixture cases but is not a production isolation release | Qualify actual keeper/init/process identity, permissions, termination and restart recovery for the specifically admitted target; integrate only through Runtime's ports |
| **Browser / Desktop UI (J)** | UI Foundation and Frontend exist independently; partial Browser/Desktop TEST evidence does not prove one installed product plugin journey | Define minimal management UI against an accepted Host API; qualify current permission/confirmation and continuity cases after product contract admission |

No new readiness percentage is calculated from test counts. The previous engineering estimates are useful orientation only (approximately GM core 80%, EF core 75%, LMU first cooperative profile 85%, Orchestrator common foundation 60%); each is conditional, and **Product Host acceptance remained 0/9** at this checkpoint. Reassess from owning criteria, not the number of PRs.

## Copyable task cards — four module-program owners

### 1. GM — static composition, packed qualification and real consumer

**Owner/plan:** [Get Modular current contract](https://github.com/agent-teams-ai/get-modular/blob/main/docs/architecture/current-contract.md), [Consumer Module Standard](https://github.com/agent-teams-ai/get-modular/blob/main/docs/architecture/common-assembly.md#consumer-module-standard), [roadmap](https://github.com/agent-teams-ai/get-modular/blob/main/docs/architecture/mvp-implementation-roadmap.md). Candidate [#270](https://github.com/agent-teams-ai/get-modular/pull/270); M3 implementation [#274](https://github.com/agent-teams-ai/get-modular/pull/274).

**Do:** Follow [#275](https://github.com/agent-teams-ai/get-modular/pull/275): it replaced the slow Windows PowerShell failure serializer without changing the 30-second acknowledgement deadline; the original failing Windows Node 24 Core case and full [CI 47688384964](https://github.com/agent-teams-ai/get-modular/actions/runs/47688384964) now pass on `42954649` (66 success, 1 policy-selected skip). It is **awaiting maintainer approval and merge**; do not count its PASS on #270. Then rerun [#270](https://github.com/agent-teams-ai/get-modular/pull/270) on the accepted main, review its M3 status correction, merge and check main. Qualify a real consumer against its pinned supported GM package, not a different local artifact.

**Acceptance:** Original failure reproduced or causally explained; correct error/teardown behavior on Windows; full exact-head required matrix PASS; independent installed consumer follows the public package and its lock; no new Host authority, dependency resolver, automatic registration or second graph. Record PR SHA, actions run and post-merge main result.

### 2. Engineering Foundation / FMS — nested source indexing

**Owner/plan:** [FMS source/layout implementation](https://github.com/agent-teams-ai/engineering-foundation/blob/main/packages/feature-module-standard/src/features/feature-layout/application/analyze-feature-tree.ts), [#520](https://github.com/agent-teams-ai/engineering-foundation/pull/520), [Orchestrator F7 plan](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/main/docs/architecture/composition-and-dependency-injection.md#full-foundation-implementation-plan).

**Do:** Complete #520 review and checks. Preserve order, diagnostics, empty/nested directories, `__proto__` names and published contracts. Promote only via existing version/release process. Separately adopt an exact qualified FMS artifact in Orchestrator in a consumer-owned PR; rerun the unchanged 8/100/500 and isolated 1000 suites.

**Acceptance:** Semantic parity for representative negative cases; full required CI/CodeQL/review; consumer's exact installed artifact and lockfile; original 60-second source deadline **unchanged**, full 1000 source + compiler + runtime evidence before calling 1000 PASS. Benchmarks for indexing alone do not qualify the whole fixture.

### 3. EF — composable plugin contract and trusted artifact path

**Owner/plan:** [Plugin Delivery Plan](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/architecture/plugin-delivery-plan.md), [OD-003](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/open-decisions/OD-003-module-runtime-and-public-spi-choices.md), candidate [#76](https://github.com/agent-teams-ai/extension-foundation/pull/76).

**Do:** Finish current proposal review without treating merge as public SPI adoption. Resolve only the concrete owner-selected first extension profile. Start with contract-first authoring and **Configure + Add**; add read-only Observe only if required. Independently author and pack one plugin; verify bytes, identity and required contract before side effects; exercise consumer-supplied capabilities and denial through its actual Host. Reuse ordinary package/artifact tools.

**Acceptance:** Positive independent author→artifact→verify→installed Host case plus wrong digest, incompatible contract, absent optional capability, cycle/conflict, forbidden action, stale generation, affected-dependent update/remove. No inherited permissions, private implementation imports, bespoke registry, unconditional Decorate/Replace or arbitrary unisolated executable claims.

### 4. LMU — supported replacement, process continuity and exact owner state

**Owner/plan:** [A–J execution/completion ledger](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/plans/competitive-extension-implementation-plan.md#implementation-continuation-and-completion-ledger), [cooperative operation](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/cooperative-operation-usage.md), [qualification matrix](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/research/foundation-qualification-matrix.md). Evidence [#34](https://github.com/agent-teams-ai/live-module-updates/pull/34), [#36](https://github.com/agent-teams-ai/live-module-updates/pull/36).

**Do:** Choose the next uncompleted ledger card; bind the exact selected artifact to GM composition and existing LMU operation. For a stronger process/stream profile, first identify the actual state, activity/drain, process owner and generation policy, then add only the missing primitive at its owner. Keep committed receipts and in-flight A-generation work stable across A→B, revoke new work on denied B, and reconcile restart.

**Acceptance:** A invocation → B preflight/rejection controls → atomic owned activation where supported → A in-flight settlement → B useful effect → removal/disable → crash/restart recovered truth, without a second active-head store or universal lifecycle. Plain cooperative evidence is not transferable to untested isolation profiles.

## External dependency context — not module-program assignments

The following four references retain owner-plan context, not task prompts. Do not dispatch module agents to implement these roadmaps. Only the explicitly agreed, narrow consumer integration of accepted module contracts may be separately scheduled; other work remains with the existing owners.

### 5. Orchestrator / Product Host — F5, durable state and actual join

**Owner/plan:** [full F0–F9 plan](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/main/docs/architecture/composition-and-dependency-injection.md#full-foundation-implementation-plan), [readiness gates](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/main/docs/architecture/implementation-readiness-gates.md#module-foundation-before-business-expansion), [F5 #155](https://github.com/agent-teams-ai/agent-teams-orchestrator/issues/155), [external PR #157](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/157).

**Existing external owner work (not delegated):** Finish #157's same-role, owned, request-bound cancellation path after the accepted native PG witness [#156](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/156). Diagnose actual static-quality test failure before rerunning native tests; do not call skipped native checks PASS. Then address current authorization/revocation, action-bound human confirmation, canonical active-head CAS, receipt replay and owned restart/reconcile as separate admitted slices. The product Host owns the ultimate EF→GM→LMU join.

**External owner evidence (not a module-program completion gate):** Locked in-flight SQL genuinely cancelled before existing lock timeout, no sibling cancellation or privilege escalation, pre-aborted rejection, connection reuse and exact SQL/role identity; additional wrong-account, stale/foreign generation, revoked grant and uncertain original result tests. Product acceptance requires *one actual Host* install A → invoke → B update with A pinned in-flight → disable/remove → restart/reconcile, all nine current readiness criteria separately evidenced. Preserve existing timeouts and product role boundaries.

### 6. Runtime / H1–H2 — durable operation handoff

**Owner/plan:** [Runtime readiness](https://github.com/agent-teams-ai/agent-runtime/blob/main/docs/architecture/readiness.md), [architecture programme](https://github.com/agent-teams-ai/agent-runtime/blob/main/docs/architecture/agent-runtime-architecture-program-plan.md), existing intentionally red [M08 #260](https://github.com/agent-teams-ai/agent-runtime/pull/260) and supporting research [#273](https://github.com/agent-teams-ai/agent-runtime/pull/273).

**Existing external owner work (not delegated):** Retain original operation identity across Host boot/process changes and implement only the accepted Run/Resume + provider/operation contracts at Runtime's owner. Close cross-boot duplicate-dispatch and UNKNOWN receipt recovery before consuming LMU H1/H2. Preserve distinct action approval and technical execution authority.

**External owner evidence (not a module-program completion gate):** Positive completed step + resume, negative replay/lost ack, prior effect unknown, stale boot, revoked or expired request, incompatible provider, crash/restart and no duplicate external effect. Do not convert the known RED test into a green stub or claim provider readiness based on research-only fixtures.

### 7. Custody Keeper — narrow native process owner

**Owner/plan:** [Custody Keeper repository](https://github.com/agent-teams-ai/custody-keeper), [draft #1](https://github.com/agent-teams-ai/custody-keeper/pull/1), [Runtime native coordination](https://github.com/agent-teams-ai/agent-runtime/blob/main/docs/architecture/agent-runtime-architecture-program-plan.md#native-team-coordination-contract-native-integration).

**Existing external owner work (not delegated):** Preserve the original Rust/TS fixture identities and run provenance; complete the supported Linux native process ownership, handshake and recovery tests before production service integration. Reuse Runtime's existing custody ports and actual keeper/init process. Do not silently turn a fixture into a generic cross-OS sandbox.

**External owner evidence (not a module-program completion gate):** Commands before handshake refused; malformed/repeated handshake refused; one operation identity per spawn; lost acknowledgement reconciles same original process; terminate cleans parent and descendants; reconnect/restart and permission-denial controls fail closed; independently verified actual artifact, checks and main. Record production isolation unsupported until its specific threat model and target pass.

### 8. Browser/Desktop UI (J) — consumer, not authority

**Owner/plan:** [LMU J roadmap](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/plans/competitive-extension-implementation-plan.md), [Frontend docs](https://github.com/agent-teams-ai/agent-teams-frontend/blob/main/docs/README.md), [UI Foundation docs](https://github.com/agent-teams-ai/ui-foundation/blob/main/docs/README.md).

**Existing external owner work (not delegated):** Inventory existing product client screens/Host SDK seams first. Prepare optional headless-first plugin management UI for explicit discover/install/review/activate/update/disable/remove and per-operation human confirmation. Reuse product permission and receipt reads. Wait for the actual accepted Host API before binding or publishing an enduring shared UI contract.

**External owner evidence (not a module-program completion gate):** Authorized and denied interactions, current grant/revocation, confirmation scoped to one target/action/digest, A→B progress with old in-flight UX, stale/unknown outcome, restart recovery and inaccessible controls. Browser/Desktop TEST simulations are not proof of real product continuity or native isolation.

## Dependency order, assignment and closing criteria

**Delegate in parallel now:** GM/Windows qualification, FMS #520, EF #76/OD-003 contract discussion, and LMU scoped unfinished cards. Give **one agent one owner PR/branch**; check existing automated tasks and colleagues before assigning, to avoid simultaneous writes. Each maintains their owner document, commits promptly and documents exact HEAD + original test artifacts. Orchestrator #157, Runtime H1/H2, Custody Keeper and UI J remain external owner work; do not dispatch them as part of this module-program delegation.

**Serial joins:** qualified FMS artifact → consumer-selected FMS; selected EF public contract → independently authored plugin; LMU selected execution profile + Runtime custody/authority → Host-installed/reconciled operation; accepted Host API/grant semantics → actual client UI. A slow CI runner does not authorize weakening a gate; an unapproved contract is a semantic admission prerequisite, not a reason to stop unrelated work.

Each of the four delegated lanes' completion packets must include: (1) scope/owner and accepted source; (2) exact commit and artifact digest or package version; (3) positive and refusing actual tests, runner OS, versions, original run links and skipped counts; (4) independent review or documented applicable approval requirement; (5) merged PR/main post-merge checks; (6) remaining unqualified claims and next owning gate. **Only then** update that lane's owning readiness register. Documentation PR success is never equivalent to product E2E.
