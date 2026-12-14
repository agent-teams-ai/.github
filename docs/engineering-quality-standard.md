# Engineering Quality Standard

This is the shared engineering baseline for repositories owned by
`agent-teams-ai`. Read it before planning, implementing, or reviewing changes,
then follow the target repository's instructions and applicable owner contracts.
Keep repository `AGENTS.md` as the canonical route to this document. Claude Code
2.1.277 and later reads `AGENTS.md` directly when no `CLAUDE.md` or
`CLAUDE.local.md` exists in the working directory or an ancestor. A separate
`CLAUDE.md` is optional; if present, it must import `@AGENTS.md` rather than
replace the shared instructions. See the [Claude Code `AGENTS.md` guidance](https://code.claude.com/docs/en/memory#agents-md).
Do not copy these rules into each repository.

## Live-update-first: start here

**Owner direction, 2026-12-08: REQUIRED ARCHITECTURE RULE.** For every new
or substantially changed cohesive Agent Teams product capability across
frontend, backend, built-in features and plugins, agents MUST design an
independently replaceable compatible boundary from its first implementation.
Compatible feature updates should not require a whole-application restart by
default. Use the shared LMU operation as the single update owner when the actual
Host/runtime profile is qualified. If that profile is not yet qualified, keep
the boundary update-ready and record a bounded temporary fallback, its reason,
owner, missing evidence and qualification path in the existing plan/ADR. Do not
claim unsupported behavior, duplicate the updater, add a lifecycle per helper
or require every module to import an LMU runtime.

Before applicable module design, implementation or review, read the
[live-update-first architecture rule](architecture/evolution-readiness.md#update-ready-by-default-live-update-where-qualified)
and the [maintained executable examples and freshness rule](architecture/evolution-readiness.md#maintained-executable-examples).
For one agent-facing route to the complementary examples and their exact
support limits, use the [LMU agent module authoring and live-replacement
reference](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/agent-module-reference.md).
Fetch current owner sources, contracts and evidence rather than relying on an
old summary. Preserve ordinary simple code and existing ownership. This is a
required design/review rule, not proof that an agent client loaded the files or
that a product execution profile is qualified.

## Developer experience before broad module and plugin adoption

**Owner direction, 2026-12-14: critical foundation priority.** Before broad
adoption of modules, plugins and live replacement, make the applicable shared
infrastructure genuinely easy to integrate, author, configure, operate, extend,
upgrade and diagnose. Developer Experience (DX) is a property of the executable
consumer journey, not only documentation quality. Optimize it for external
developers and coding agents without relaxing explicit ownership, compatibility,
trust, resource lifetime or the live-update-first rule.

Use the existing [foundation-first ecosystem vision](architecture/ecosystem-vision.md#shared-module-and-extension-architecture)
and [Universal SDK consumer journey](universal-sdk-standard.md#one-understandable-developer-journey).
Keep the following priorities in the owning plans when working on the applicable
foundation profile:

- **Easy independent adoption.** A clean application can install one selected
  library and use its public API without Agent Teams accounts, private workspace
  links, mandatory unrelated packages or knowledge of the whole organization.
  Support incremental integration into an existing application as well as a
  fresh example. Keep headless cores and optional platform, UI, persistence,
  composition and update adapters independently selectable.
- **Small first success, then explicit control.** Provide a short, working
  default authoring and integration path using the existing mechanisms.
  In Get Modular, exercise the existing grouped preparation path rather than
  requiring beginners to hand-author a complete composition profile when it is
  unnecessary. Minimize repeated wiring and boilerplate while retaining explicit
  selection for ambiguous bindings and a fully inspectable advanced path.
  Ordinary business logic must not inherit framework or lifecycle machinery.
- **A coherent plugin and update journey.** Show module/contract authoring,
  packaging, Host integration, extension admission, installation, invocation,
  configuration, enabling/disabling, removal and compatible A-to-B replacement
  using the actual GM/Extension Foundation/LMU owner APIs where applicable.
  Include relevant in-flight continuity, incompatible-update refusal, cleanup,
  restart/recovery and rollback or remediation. Expose supported profiles and
  precise limits; never disguise a restart, unknown outcome or cooperative
  execution as stronger guarantees.
- **Low-friction tooling and diagnostics.** Reuse the existing Engineering
  Foundation, SDK, scaffolding and documentation tooling when it removes
  repetitive work; keep those development tools optional for ordinary external
  runtime consumers. Keep errors actionable (failed operation, relevant identity,
  cause, correction or recovery route), public entrypoints and examples
  discoverable, and TypeScript inference and editor feedback useful. A thin
  optional integration preset may be considered at its existing owner only
  when concrete examples show a need; do not create a second framework, loader,
  registry, lifecycle engine, mandatory CLI or duplicate governance system.
- **Predictable independent evolution.** Make supported package/adapter/runtime
  combinations, public contracts and upgrade instructions easy to discover and
  verify. Exercise compatibility and migration of the relevant artifacts under
  the existing MVP and release policies below; do not promise stable APIs or
  additional support profiles prematurely.

Qualify DX on small, independent artificial applications, maintained executable
examples and realistic test Hosts, **without requiring a real product
application or production adoption first**. Reuse the portable-document,
standalone Sync Foundation Notes and other existing relevant fixtures rather
than inventing an unrelated demo product. Follow the
[practical fixture-first rule](#practical-fixture-first-qualification). Test the
documented clean-install/first-use and progressive integration journeys against
actual built artifacts and public exports, with the real mechanisms needed for
the claimed behavior. For Engineering Foundation and Sync Foundation, exercise
their standalone entrypoints and optional integrations, not a mandatory
all-foundation installation.

Record observable friction in the owning workstream: commands, manual
configuration and wiring, changed consumer code, dependencies, meaningful
failures and recovery, and measured automation time to first useful result.
Compare the minimal path with the advanced path; use independent developer
trials when available and label human versus agent/automation observations
separately. Do not invent timing targets or successful human trials. Fix
observed in-scope DX issues before broad adoption of the applicable capability;
keep later product qualification separate. Reuse existing tests, plans and
evidence rather than adding a new organization-wide gate or roadmap. This
direction does not change immutable standards, package pins, public SPI
admission, security guarantees or existing owner/release gates.

### Agent-first inspection, configuration, trust and scale

**Owner direction, 2026-12-14.** Extend the foundation DX priority to
agent-operated applications and development workflows. Before broad module,
plugin and live-update adoption, make the selected composition and its actual
runtime behavior explainable and diagnosable by coding and operational agents.
A graphical dashboard is not an acceptance prerequisite. Prefer authoritative,
bounded, machine-readable inspection over screenshots, log scraping or
reconstructing the complete architecture from source on every task.

- **Agent-first architecture inspection.** Reuse Get Modular's compiled plan,
  wiring/conformance and failure diagnostics; Extension Foundation's admitted
  artifact and compatibility facts; LMU's operation, generation and cleanup
  inspection; and the Host's actual execution and authority observations.
  Distinguish static declarations, selected plans, installed artifacts, active
  generations, observed execution and verified outcomes. An inspection path
  should answer what is selected and why, which dependency or contract failed,
  which generation is serving new work, which old work remains, which operations
  are blocked or uncertain, and what action or owner can resolve the condition.
  Do not infer execution from a declaration, completion from a cancellation
  request or physical unloading from retirement.
- **Agent-consumable interfaces.** Where needed, expose stable typed read-only
  SDK results and a thin, documented CLI or existing MCP adapter that returns
  structured JSON with owner-scoped identities, revisions/digests, explicit
  status and reason codes, safe typed details, observation freshness, and
  applicable next-step references. Keep human prose a presentation of those
  facts, not a protocol agents must parse. Provide discoverable, deterministic
  scoped queries by module/capability, dependency, generation and operation;
  support bounded summaries, filters and drill-down rather than unbounded
  graphs, raw logs or repeated whole-repository context. Mark incomplete,
  unavailable, stale and unsupported observations explicitly. Correlate useful
  diagnostics at actual cross-owner seams without imposing tracing on every
  helper. Redact secrets and private payloads; inspection must not grant
  permission to execute, mutate, install or recover. Use existing owner
  authorization and existing transports. Do not create a mandatory MCP server,
  global diagnostic registry, shared state authority, telemetry platform or
  second runtime solely for inspection.
- **Typed configuration and safe changes.** At actual configurable module or
  plugin boundaries, keep an owner-defined schema, defaults, safe validation
  diagnostics, source/scope, revision and upgrade/remediation semantics.
  Distinguish desired, observed and verified-applied configuration; distinguish
  absent, explicit, inherited and reset values where relevant. Expose schemas
  and a bounded read/validation/preview route usable by agents and editors.
  Configuration validation and preview must not evaluate extension code or
  mutate state. Apply changes through the existing authorized owner with stale
  revision refusal and explicit effective timing. Where qualified, preserve
  coherent per-operation configuration during live changes; otherwise report
  the required restart or unsupported transition. Reuse the
  [first-contract configuration and outcome rules](architecture/evolution-readiness.md#first-contracts-that-become-expensive-to-change);
  do not create a universal configuration service or require a schema engine
  for ordinary internal constants.
- **Third-party plugin trust and containment.** Preserve artifact integrity,
  signature verification and compatibility as distinct from execution grants
  and containment. Before enabling a profile that accepts untrusted executable
  plugins, qualify its actual isolation and receiver-side permissions, scoped
  filesystem/network/effect access, relevant CPU/memory limits, revocation,
  cancellation, termination and cleanup. Use real negative controls, including
  denied access and noncooperative work. Trusted in-process modules may retain
  the ordinary lightweight profile; a signed package, Worker or process alone
  does not prove containment. Route missing mechanisms to Extension Foundation,
  the existing execution/security owner and the Host, not another sandbox or
  permission store. This does not require all future isolation profiles before
  qualifying a bounded trusted profile.
- **Scale by measured boundaries.** Separate catalogue size, selected dependency
  graph, independent domains, running generations and actual in-flight work.
  Exercise large and nested compositions, scoped inspection, planning and
  replacement locality, unchanged sibling behavior, retained resources,
  cleanup and diagnostic output bounds. Reuse the existing GM/EF/LMU scale
  programmes and fixture suites. Record graph shape, workload, supported
  limits, elapsed time, peak memory and bounded refusal where relevant;
  distinguish synthetic metadata planning from real executing plugins.
  Prefer independently owned bounded graphs and measured bottleneck fixes
  over arbitrary increases to parser, planner or lifecycle limits.

Demonstrate these properties on the existing independent artificial/test
applications and actual packed APIs before the corresponding broad adoption.
Add the smallest missing positive and rejecting scenario to the owning plan:
an agent with no prior repository context discovers a relevant module,
explains its binding or failure, observes a held predecessor while its
successor serves, and obtains the correct next step from structured facts.
For configuration, prove invalid/stale input refusal and observed effective
revision; for security and scale, exercise the relevant qualified profiles.
Verify machine-readable outputs themselves, including redaction, bounded
pagination or truncation, and unknown outcomes. Measure useful agent task
completion, tool calls, returned context size and observed failures where
practical; do not equate a successful API call or CI duration with a successful
agent diagnosis. Do not require a real product or build a visual dashboard
to prove these paths. Reuse owner contracts and test entrypoints; no new
organization-wide enforcement gate or mandatory cross-library protocol is
selected by this direction. Keep unresolved design choices and actual
qualification with their existing owners.

### Safe change previews and sustained independent evolution

Owner follow-through, 2026-12-14: close the following practical adoption gaps
using the existing foundation mechanisms and the preceding agent-first and DX
requirements. These are bounded acceptance priorities for the applicable
profiles, not a new framework or an additional universal CI gate.

- **Explain the impact before changing the system.** Give agents a read-only,
  machine-readable preview of the selected composition or artifact change:
  current and proposed identities, changed bindings, affected transitive
  dependents and replacement domains, unaffected siblings, compatibility or
  permission changes, and required drain, migration or restart where known.
  Derive this from the actual GM plan, EF selection and LMU/Host facts; keep
  these owner-specific facts distinct. Reuse existing planning operations
  rather than introduce a second resolver or global dependency graph.
  Preview must not evaluate candidate code, acquire execution resources,
  publish or grant authority. Bind it to the relevant current revisions or
  digests; stale or incomplete inputs must be explicit, and apply must
  revalidate actual authority and compatibility. A preview is not permission
  to execute or a guarantee of successful activation.
- **Keep changes and failures local.** Test that a private implementation
  change rebuilds/replaces only its necessary closure; a public contract
  change identifies its actual consumers. Preserve old work's complete
  generation affinity, independently useful sibling domains and owner state.
  Exercise failed preparation, activation, disable and removal; reject unsafe
  removal of a required provider and keep any permitted optional degradation
  explicit in the Host's existing policy. Do not silently substitute another
  implementation or continue a required operation with missing authority.
  Reuse the current [EF multi-plugin qualification](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/architecture/plugin-delivery-plan.md)
  and existing GM/LMU locality evidence; do not infer a fleet-wide transaction
  or new automatic fallback mechanism.
- **Prove sustained live evolution, not just one successful update.** Reuse
  existing test Hosts to exercise repeated install, invoke, compatible
  replacement, refusal, disable/remove and recovery with ongoing unrelated
  work. Include a slow or failed predecessor cleanup and verify the actual
  release of owned handles, timers, subscriptions, workers, connections and
  other resources used by the profile; preserve borrowed resources. Record
  baseline and post-settlement resource counts, retained generations/history,
  heap/RSS trends where meaningful, cycle latency and the bounded behavior at
  capacity. Define a finite workload and evidence-based supported envelope.
  For in-process ESM, logical retirement does not establish code unloading:
  qualify an owned recycling or controlled restart route if bounded residency
  cannot be maintained in that profile. Never treat GC timing or an ignored
  cleanup error as proof of release.
- **Make conformance and fast feedback available to authors.** Reuse
  [GM conformance](https://github.com/agent-teams-ai/get-modular/blob/main/packages/conformance/README.md),
  LMU's test-only authority contract cases and the existing Engineering
  Foundation and EF qualification routes. A cold external author should be
  able to validate a module or plugin and exercise the applicable public
  contract, dependency closure, compatibility and negative controls before
  packaging or activation, without importing test-Host internals. Make
  failures actionable for agents with scoped structured results and the
  existing native commands. Measure private-change locality and cold/warm
  feedback separately from CI queue time; retain full affected verification
  until selective execution is qualified. Do not add a second test framework,
  mandatory generator or speculative conformance suite.

Validate the smallest missing cases on maintained independent artificial
applications and installed artifacts; do not require a production application.
Use the existing owner plans, fixtures and evidence, with actual source and
runtime observations, not a checklist treated as implementation. Stop when the
assigned profile's concrete gaps are resolved. Preserve current release,
security, compatibility and product adoption gates; this guidance selects
no new package, public protocol or runtime execution profile.

## Scope and authority

New and changed behavior must follow Clean Architecture, SOLID, DDD and DRY
through the concrete practices below. Apply them to the responsibility being
changed: a business context, library, host, integration, tooling package and
test fixture have different jobs. Do not create a domain model for a script or
retrofit an upstream fork merely to make its directories resemble a template.
Organization-owned changes in forks and fixtures still need explicit ownership,
appropriate tests and honest claims about their scope.

This maintained baseline owns common engineering practices and navigation. It
does not replace the immutable [Feature Module Standard v1](architecture/feature-module-standard/v1.md),
its [version registry and adoption rules](architecture/feature-module-standard/README.md),
or a repository's accepted ADRs, published contracts, security policy and scoped
adoption profiles. It does not choose a product's runtime or framework, or adopt
Get Modular for every repository. [Governance](../GOVERNANCE.md) owns authority
boundaries. The implementation-language rule below applies within JavaScript
runtimes; it does not replace legitimate code in other languages.

Read the central version selected by the repository's accepted adoption profile
when applying a pinned architecture standard. A link to `main` is navigation to
current guidance, not permission to change a content pin, frozen contract or
accepted decision. Review upstream changes and use the owning adoption procedure.
Keep stricter local requirements. If rules conflict, identify the specific
conflicting requirements and follow the owning decision process before changing
that boundary. Continue only other steps already covered by the assignment.
Never silently choose a weaker rule.

Required practices and demonstrated conformance are different claims. A new
link, installed library, approved plan or passing partial checker does not prove
that existing code conforms. Keep legacy gaps, exclusions, accepted deviations
and unqualified behavior explicit in their existing owner records. This document
does not require unrelated legacy migrations or create an exemption for new code.

## Task scope and obvious corrections

Owner clarification recorded on 2026-11-25: common instructions, architectural
vision, research findings and open decisions do not assign work to an agent.
The current owner task defines the requested outcome and scope. A useful idea,
an apparently better architecture or an item in a roadmap does not authorize a
new feature, refactor, dependency, migration or cross-repository rollout.

Within an assigned task, an obvious editorial correction may proceed when its
intended result follows directly from an existing accepted source: a typo,
broken navigation link or stale factual status. Preserve the meaning and
verify the source. A change to semantics, ownership, public contracts, data,
security, release policy or acceptance criteria is not made obvious by the
agent's confidence or by a Markdown file extension.

Substantive implementation may already be explicitly authorized by the task;
this section neither withdraws that authorization nor adds a permission step
for every edit. It removes a blanket instruction to decide independently what
else should be done. If a necessary owner-level choice remains unresolved,
record the affected part and alternatives in its existing owner record.
Other work may continue only when it is independently covered by the same
assignment or another explicit owner instruction. Recording a proposal, passing
checks or merging its documentation does not accept that proposal.

## Early product advantage

Owner direction recorded on 2026-09-21: Agent Teams products should earn an
early advantage through demonstrated reliability, clear architectural
boundaries and predictable user outcomes, even when reference products such as
OpenClaw offer more features. Feature-count parity is not the primary objective.

For each selected product slice, state the concrete guarantee and demonstrate
it at the boundary where it matters: safe recovery without duplicate effects,
bounded overload with working cancellation, tenant isolation, or honest progress
and failure reporting. Choose the guarantees relevant to that slice; this is
not a mandatory list of new subsystems for every task.

Use source-backed competitor evidence to refine existing owners and acceptance
tests. Preserve successful protections as counterevidence and distinguish a
defect from a deliberate product tradeoff. Do not invent weaknesses or claim
superiority from documentation, technology names or unqualified prototypes.

Reduce feature scope before weakening an accepted correctness or safety
invariant. Keep delivery practical: reuse existing contracts and plans, finish
bounded vertical slices, and add abstractions or gates only for a demonstrated
risk. This priority introduces no automatic ADR migration, extra approval ritual
or requirement to build a universal platform before a useful feature.

For substantive competitor research and long-lived architecture choices, use the
[Engineering Research maintenance method](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/methodology/research-maintenance.md)
as the shared advisory research route. Prioritize serious failure reports and
their verified fixes by applicability, affected guarantee and cost of late
refactoring, not popularity or feature count. Compare the current owner
design, credible alternatives and the smallest adequate change; retain
counterevidence, uncertainty and open questions. Route material findings to the
existing owner plan and its smallest falsifying acceptance scenario. Use the
[decision estimates](#owner-facing-architecture-decisions-and-estimates) for
substantive choices; high confidence never grants acceptance authority.
Keep the relevant research linked from the existing owner record, and link back
to the owner from the research. Distinguish current guidance from immutable
claim evidence and unaccepted proposals; accepted decisions stay owner-local.
The shared method owns this reference convention, using ordinary Markdown and
existing document IDs rather than a separate cross-repository registry.

### Cross-repository documentation links

Use ordinary Markdown links. Do not introduce a custom URI scheme, generated
central registry, second documentation catalog, or mandatory documentation
website. The link target and its label must make the role of the reference clear.

Use these link forms deliberately:

| Purpose | Link target | Meaning |
| --- | --- | --- |
| Current owner guidance or live decision | Default-branch path, e.g. `blob/main/docs/...` | Follow current content; navigation, not immutable evidence |
| Exact research, code, test, or review evidence | Full Git commit SHA, path, and stable anchor | Reproduces the exact source observed when the claim was made |
| Accepted decision | Owner repository's ADR path and stable ADR ID | Normative decision, subject to its explicit lifecycle |
| Unresolved question | Owner repository's OD path and stable OD ID | Current uncertainty; not an accepted requirement |
| Change/review history | GitHub PR or issue URL | Discussion and delivery history; not proof of current adoption |

Rules:

1. **Use the owner's canonical home.** Link to the document in the repository
   that owns the fact or decision. A research report may link to an owner
   decision, but must not copy or redefine it. Use the existing stable document
   ID (ADR/OD or document metadata ID) in prose where available.
2. **Pin evidence, not navigation.** Research claims, benchmark results,
   source-code observations and test evidence use a full 40-character commit
   SHA, repository path and anchor where available. A short SHA is acceptable
   only in explanatory prose; do not use it as the URL revision. GitHub
   permalinks are immutable to that commit.
3. **Keep current routes current.** For owner guidance and active decisions use
   the default-branch path, with a descriptive link label. Do not pin a mutable
   owner decision to a research commit or mistake a `main` URL for evidence.
4. **Make anchors intentional.** Prefer stable explicit HTML heading IDs for
   externally referenced sections. Do not casually rename or remove a used
   anchor. When a section must move or be renamed, preserve an alias/redirect
   anchor where supported, or update every known owner reference in the same
   change and record the intentional break.
5. **Describe the destination.** Link text names the subject and role, e.g.
   `[CrewAI CR-6 — memory deletion evidence]`, not `here`, `link`, a bare
   URL, or an unexplained acronym. Avoid repeating the same link in one
   document; put optional background links in a further-reading section.
6. **Update references when evidence changes.** A new research snapshot does
   not mutate an old permalink. Preserve the old snapshot for historical
   reproducibility. In the same research update, inspect the affected owner
   routes and update current owner documents to the new snapshot only when the
   underlying claim still applies. If the finding is corrected, withdrawn or
   superseded, mark that explicitly in the owner record; do not merely replace
   the URL and erase why the old requirement existed.
7. **Do not infer adoption from links.** A research link is evidence, a PR link
   is history, an OD is unresolved, and only the owning accepted ADR or
   contract establishes the corresponding decision. Merging a research or
   routing PR does not implement or qualify the referenced behavior.
8. **Check links at the right layer.** Run the consumer's Docs Protocol for
   local Markdown paths, anchors, metadata and navigation. Use the existing
   scheduled external-link checker for HTTP availability. A successful HTTP
   response does not prove that a page is current, authoritative or semantically
   relevant; review those properties when updating the source claim.
9. **Treat moved or retired documents explicitly.** Preserve historical
   commit-pinned references. For current navigation, update the owning index
   and known incoming references; use the document lifecycle's
   `supersedes`/`superseded_by` or `resolved_by` relationships rather than
   silently rewriting accepted history.

Recommended pattern:

```markdown
**Evidence:** [CrewAI CR-6 — memory deletion behavior
(source snapshot: `<full-commit-sha>`)](<immutable-GitHub-permalink>)

**Current owner requirement:** [OD-053 — Agent Working Memory](<owner-main-link>)

**Accepted architecture:** [ADR-0073 — Agent Context boundary](<owner-ADR-link>)
```

Do not add a cross-repository registry or automated stale-link service for this
workflow. Existing stable IDs, Git permalinks, owner indexes, Docs Protocol and
the scheduled link checker are the smallest adequate system. Reconsider a
resolver only if independently measured broken/stale-reference volume justifies
a shared service.

Do not turn this guidance into a Docs Protocol score schema, mandatory numeric
threshold, new CI gate or universal review workflow.

Repository agent instructions link here; they do not duplicate this priority.

### Documentation model and deterministic agent context

Use the [organization documentation model](architecture/documentation-model-and-agent-context.md)
for recommended document roles, the current implementation-plan structure,
source-of-truth roles and deterministic agent reading order. Adapt the
[implementation-plan template](templates/implementation-plan.md) into each
consumer's local authoring profile.

The taxonomy is consumer-owned data, not a universal Docs Protocol enum.
Use the existing profile, metadata schema, exact `find/context` filters and
canonical Markdown sources. Do not create a second task registry, mass-migrate
history, or treat status/context output as proof of execution. This is
navigation and authoring guidance, not a new CI gate or release contract.

## Library-first design and deliberate evolution

Owner direction recorded on 2026-10-01: Agent Teams projects are at an early
stage. Treat this as a serious engineering rule, not a style preference.

Design a concern that is expected to serve several projects as a universal,
well-structured library from the start, with one owner and one contract.
Extracting consumer-local code into a library later and migrating every copy
costs more than adapting consumers to a deliberate change. Unify one concern
behind one implementation instead of letting each project keep its own variant.
Before choosing a shape, reason explicitly about how the contract will evolve
and scale. Qualify the claimed foundation profile with representative disposable
consumers and realistic fixtures before dependent products are ready. Name the
intended consumer seams, owner, useful behavior and independent expected results;
a planned application or two copies of one toy are not execution evidence.

Owner sequencing clarification, 2026-11-24: real product implementation is not an
entry prerequisite for foundation design, spikes or qualification. A claim that
one built artifact is reusable across Hosts requires that same artifact in
independently wired test Hosts for the claimed environments. If supported targets
need different builds, qualify their shared contract and each actual artifact;
do not call source portability proof that one binary works everywhere. A bounded
single-Host profile retains its narrower evidence requirement. Product adoption
later proves its own integration and accepted gates.
These are distinct from package materialization, stable/public SPI conformance
and production-host admission under their owning contracts. Two Hosts sharing
one core do not establish two independent SPI implementations. Preserve those
owner gates and immutable standards; resolve any changed accepted requirement
through its existing successor procedure.

Within work authorized by the owner, breaking changes are allowed in every
organization repository when they deliberately improve the system. The MVP stage lasts until the owner records
its end in this standard or, for one repository, in that repository's
`AGENTS.md`, README or accepted decisions. A compatibility commitment exists
only where those repository documents explicitly declare one; commitments
already declared there stay in force, and the MVP stage implies none. Prefer
one clean contract over parallel variants, compatibility shims and deprecated
paths that accumulate legacy and become harder to migrate.

Packages still on 0.x stay on 0.x during the MVP stage and ship a breaking
change as a minor release; do not bump the major version for each break. A
package already at 1.0 or later marks a break with a major release, because a
caret range would otherwise install it silently. Every breaking release has a
changelog entry and a migration guide that states why the new shape is better
and how to move to it. Consumers adapt when they upgrade. Do not leave an old
and a new variant side by side without an owner and a removal step.

This direction does not relax minimalism, security or data safety. A library
carries only mechanism with a concrete need, product policy stays with its
owner, and speculative features, universal managers and service bags remain
out. Persisted user data, durable recovery state and in-flight work still need
a safe migration. Accepted decisions and pinned standards still change through
their successor process.

Repository agent instructions link here; they do not duplicate this direction.
For the greenfield delivery order, intended consumers, and shared-library
ownership map, read the [Foundation-first ecosystem vision](architecture/ecosystem-vision.md).
That route does not change an adopted standard, release gate, or accepted ADR.

### General isolated-first development and validation

**Owner direction, 2026-12-14: general development rule.** Do not rush an
immature, experimental or insufficiently verified implementation into an actual
dependent product or project merely to find out whether it works. Apply this
principle across the organization, not only to shared infrastructure or SDKs:
new functionality, reusable libraries, modules, plugins, significant
refactoring and other changes with uncertain behavior should first be
developed and exercised in the smallest appropriate isolated environment.

- Prefer existing isolated tests, realistic fixtures, disposable test
  applications, experimental consumers or representative test Hosts. Test the
  actual implementation through intended boundaries, including relevant
  positive, negative, failure, recovery and compatibility scenarios. Use real
  dependencies where their behavior is part of the claim; artificial business
  scenarios do not justify mocking away the mechanism being qualified.
- Keep unfinished experiments out of dependent real projects and production
  environments. Do not migrate their code, dependencies, state or data just to
  validate a raw solution. When a genuinely project-specific boundary is
  necessary for meaningful evidence, prefer an isolated checkout, test
  environment or representative copy. Actual integration remains a separately
  scoped and authorized step with its own applicable checks.
- Judge readiness against the complete agreed capability scope and its actual
  interdependent foundation, not the first working partial implementation or
  an individually green package. Finish and exercise the required combination
  in isolation before introducing it into dependent projects. Do not rush a
  temporary partial integration that will foreseeably require rewriting or
  refactoring once the already agreed mechanisms arrive. A narrower early
  adoption requires explicit owner agreement and a justified independent scope;
  do not infer it from a successful partial test.
- Iterate on defects and usability in isolation. Define the concrete readiness
  evidence for the assigned scope; do not wait for hypothetical future
  capabilities or add redundant fixtures just to delay delivery. A routine
  change with an adequate existing test route need not create a new application.
  Fixture-first means test early and independently, not postpone testing.
- Once the relevant behavior, interfaces and failure cases are sufficiently
  qualified, move to actual consumer integration when authorized. Keep isolated
  qualification, consumer-specific integration and production readiness
  distinct; none substitutes for another. Preserve existing security, release
  and adoption gates.

**Concrete owner example: module-system adoption.** When the agreed product
scope includes Get Modular, Extension Foundation and Live Module Updates
together, a working static composition alone is not readiness for that
integration. Complete the applicable shared scope and prove the actual
composition, plugin admission and invocation, compatible live replacement,
in-flight continuity, refusal and resource/recovery behavior together on the
existing independent test applications or Hosts. Do not prematurely convert
real product features to a partial module architecture merely to test it,
then rewrite them when the planned extension and update mechanisms arrive.
This example does not forbid independently qualified static-only consumers
with a separately accepted scope, nor unrelated authorized product work.

Use the existing [practical fixture-first rule](#practical-fixture-first-qualification)
for concrete shared-capability qualification. Record evidence and remaining
limitations in the owning plan or PR; do not create a second general testing
framework, roadmap or mandatory gate.

### Practical fixture-first qualification

Owner clarification, 2026-12-07: when developing a reusable foundation, module
system, SDK, infrastructure mechanism or other shared subsystem, finish and
qualify the assigned shared capability before building dependent product-specific
features just to exercise it. Use a small representative experimental consumer
or existing test Host, not a new product implementation. Do not start dependent
real plugin releases or production adoption before the assigned shared system
scope is complete and its applicable owner gates are met. This is not a blanket
freeze on unrelated authorized product work or existing qualified releases.
Follow the general isolated-first rule above for raw or uncertain changes.
When an existing real consumer's narrowly scoped integration is necessary for
the claimed evidence, qualify the shared behavior in isolation first where
possible and keep the actual integration separately authorized. For a qualified
capability, reuse a suitable existing consumer when that is cheaper without
expanding its feature scope. Do not require a new experimental Host for every
ordinary product change.

- Reuse the smallest existing scenario, fixture, test Host, package and public
  consumer seam that can demonstrate the behavior. Simulate incidental business
  behavior and consumer inputs, not the shared implementation or boundary being
  qualified. Use native tools, actual storage, real processes or integration
  environments when the claimed guarantee needs them; a mock cannot prove
  durability, isolation, interoperability or physical cleanup.
- Add a test or experiment only for a concrete missing invariant, failure mode,
  compatibility obligation or required conformance case. Identify the existing
  owner, why current evidence is insufficient, and an independent observable
  positive or rejecting outcome. Reuse the current harness and commands. Do not
  implement a different Host per case, duplicate mechanism implementations,
  or build a general-purpose fixture framework for hypothetical future tests.
  Fresh instances of the same harness are appropriate for test isolation.
- Keep product domain logic, state, authority and actual deployment in their
  owning repositories. Missing external mechanisms are named dependencies,
  not permission to expand the shared assignment or to certify a simulated
  substitute as a production implementation.
- Prefer the minimum coherent production and qualification code that proves
  the required behavior. LOC estimates, test counts and coverage percentages
  are planning or diagnostic inputs, not quotas; do not create code or tests
  merely to reach them. Retire redundant experimental scaffolding when its
  unique purpose is met, preserving required regressions and evidence.
- Stop expanding experiments when the assigned profile's useful behavior,
  distinct failure/recovery cases and applicable real-mechanism gates are
  demonstrated on the required artifacts and environments. Then deliver the
  remaining actual shared implementation or finish the increment. Do not
  demand every future consumer or stronger optional profile first. Later
  product integration, independent-implementation evidence and publication
  retain their own accepted gates; fixture completion is not product readiness.

Apply this rule together with the existing [coherent delivery rule](#coherent-delivery-increments-and-productive-parallelism)
and the [change workflow](#change-workflow-and-evidence). Record the bounded
exit in the existing owner plan or PR, not another checklist, gate or roadmap.

## Evolution-ready architecture

Apply the [evolution-ready architecture guide](architecture/evolution-readiness.md)
to applicable new or substantially changed boundaries. Owner direction,
2026-12-08: live-update-first is a REQUIRED design/review rule for new and
substantially changed Agent Teams frontend, backend, built-in features and
plugins. Every cohesive capability must have an independent replacement seam
from first implementation; use the shared LMU operation when its actual target
profile is qualified. A material static/restart fallback must be bounded and
record its reason, owner, missing evidence and qualification path in the existing
plan/ADR. Keep ordinary internal code simple: no lifecycle per helper and no
mandatory LMU runtime dependency inside every module. Reuse the existing owner
and evidence routes; this common practice does not silently migrate FMS/CMS pins,
qualify an execution profile or create a new product CI gate.

Before exposing a costly-to-change public or durable contract, use the guide's
[first-contract acceptance route](architecture/evolution-readiness.md#first-contracts-that-become-expensive-to-change).
Keep archive/import/execution, observed/applied configuration and human-readable
explanation/machine outcome distinct where relevant. Record the first falsifying
case at the existing owner; avoid new policy copies or empty per-function records.

### Contract-first module and plugin authoring

Owner direction, 2026-11-30: design for an ecosystem of 10–100 million
lines across projects and 10,000–100,000 independently authored plugins.
These are design targets, not supported capacity or a mandate to implement
all future runtime profiles. New independently consumable or independently
composable modules and plugins must have separate contract and implementation
packages. Apply this rule at the actual public/reusable boundary, including
static modules that are independently consumed; it does not require a package
per internal interface, feature slice, use case or helper.

A cohesive internal same-release module that has no independent contract-only
consumer, deployment or replacement requirement may keep separate public
entrypoints within one package, or keep private ports as ordinary source.
Apply the stricter adopted local module standard where applicable. Separate
contract packages are mandatory at independent public/replacement/portability
boundaries; do not weaken that separation merely because a bundler can remove
unused JavaScript. Tree shaking affects a particular emitted bundle, not the
package installation graph, versioning, publication or trust boundary.
Use explicit subpath exports, ESM, type-only imports and accurate side-effect
metadata; verify packed import/dependency closure and actual bundled and
unbundled behavior where relevant. A package split by itself is not isolation
or an obligation to publish packages on separate release trains.

- Publish a small, owner-scoped public contract package, usable without
  installing an implementation, Host, UI framework or infrastructure SDK.
  Keep exports deliberate, dependencies limited to relevant public contracts
  and an applicable admitted narrow authoring descriptor API, and imports
  inert. Preserve the selected GM CMS contract rules; do not introduce a
  second descriptor protocol. Never expose foreign private classes, mutable globals,
  internal aggregates or implementation-only types through the contract.
- Implementation packages conform to those contracts and keep domain,
  application, adapter and composition responsibilities explicit. Transport
  DTOs remain outer contracts; map them rather than importing them into
  domain/application layers. Optional platform and UI adapters must not become
  mandatory dependencies of ordinary headless use.
- Define identity, version/stability, applicable behavioral guarantees,
  errors, cancellation, resource/state ownership and compatibility with the
  consumer. Preserve distinct artifact, API, durable state, target, execution
  generation and authority identities at actual crossing seams. A TypeScript
  declaration or SemVer label is not a complete behavioral contract.
- Use declared public exports only. Qualify a built contract-only consumer
  outside workspace aliases and source trees, reject private imports and
  implementation dependencies, and exercise the promised behavior including
  rejecting cases. Keep conformance fixtures/test tooling outside production
  contract dependencies. A public SPI still requires the existing owner
  qualification and admission, including independent implementations where
  applicable.
- For public plugin dependencies distinguish build packages, installed
  artifacts, module/capability bindings and Host extension contributions.
  Resolve installed dependencies before evaluation, use admitted exact
  artifacts, and keep compatibility separate from grants. Extend through
  explicit owner-published extension points; no private monkey-patching,
  ambient service locator or authority inheritance.
- At first supported publication declare the compatibility envelope,
  deprecation/remediation path and relevant migration/recovery cases.
  Follow the existing MVP/release rules above and any already declared
  commitments; do not claim indefinite support or invent speculative v2 APIs.
- Maintain usable authoring examples and contract tests with their owner.
  Reuse selected FMS/CMS/Engineering Foundation tooling and scoped test
  evidence. Prefer a small working example to a universal generator or new
  checker. Update guidance and negative cases when a new failure is observed.

Separate packages need not mean separate repositories, processes, databases
or release pipelines. Choose cohesive owner boundaries and prove applicable
package admission. This is maintained common authoring practice for new or
substantially changed applicable boundaries; it does not alter immutable FMS
versions, consumer pins, existing accepted decisions, or authorize unrelated
migration. If an existing adoption profile needs a stronger package rule,
record it through its owning review rather than silently reinterpreting FMS.

Use the [evolution-ready guide](architecture/evolution-readiness.md) for
first-contract evidence. The [maintained research priority and evidence register](https://github.com/agent-teams-ai/engineering-research/blob/a978e81682f1221af791b4b3f1177281facb6b8f/docs/studies/headless-plugin-and-module-architecture-2026-11-30.md#maintained-evidence-and-priority-register-2026-11-30)
records the bounded package-install/ESM and passing native TS7, pnpm and
esbuild synthetic experiments, research priorities and conditional triggers.
The actual owner package and supported target profile still require their
own qualification. Consult the register for evidence, not as a new gate.
Installed-extension specifics belong in the
[Extension Foundation delivery plan](https://github.com/agent-teams-ai/extension-foundation/pull/76);
research and counterexamples are in
[Engineering Research #34](https://github.com/agent-teams-ai/engineering-research/pull/34).
These PR links are navigation to the current design work, not evidence of
adoption or a second source of organization policy.

## Language selection and runtime boundaries

Owner direction recorded on 2026-10-22: TypeScript remains the main application
language, but agents must consider another language or an existing native
component when it offers a concrete advantage for the responsibility at hand.
Do not choose TypeScript automatically for every critical component, and do not
rewrite a component in Rust or another language merely because it is critical.

Start by comparing mature libraries and the existing responsible component.
Name the missing capability or measured limitation: operating-system resource
custody, a bounded computation, a parser exposed to hostile input, memory safety
at a native boundary, deployment constraints, or reuse of a suitable runtime.
Distinguish those benefits from business correctness, distributed authority,
cleanup completion and recovery, which still need their own explicit contracts.
A language name or an apparently smaller implementation is not evidence of a
stronger guarantee.

Keep a different-language component behind the consuming owner's narrow port.
Compare an in-process binding with a separate process according to the required
failure boundary and supported deployment profile. Include serialization, FFI,
ABI and protocol evolution, supported operating systems and architectures,
packaging/signing, dependencies and licenses, observability, debugging, CI and
release maintenance in the decision. Preserve the existing physical-custody
owner and qualify the selected implementation instead of adding a second
supervisor. A deferred native migration or synthetic experiment is not a
qualified reusable implementation. Do not put a wire protocol between ordinary
in-process TypeScript modules without a concrete boundary requirement.

For a significant language/runtime choice, present the current-stack reuse
option and the strongest alternative, the exact promised behavior, evidence and
remaining uncertainty. Rate confidence, achievable reliability within that same
scope, and complexity out of ten; higher complexity means more burden. Estimate
new production/integration code and tests/fixtures separately, state total versus
incremental cost, and account for platform/release work outside those LOC.
Scores are engineering judgments, not measured availability. Run a bounded
experiment only when its result can change the choice.

Preserve accepted language, custody and deployment decisions. A reference stack
does not adopt a consumer's storage, workflow engine or local deployment
profile. Propose a scoped successor for a genuine conflict; continue only
unaffected steps already within the assigned task. This instruction does not approve a new runtime, migrate existing code or
add an approval step for routine implementation choices.

### Native and AOT readiness

Owner direction recorded on 2026-11-24. Prefer native-ready architecture, not native-first implementation. Ahead-of-time
(AOT) compilation of TypeScript, another-language implementation, and execution
across a process or ABI boundary are different choices. Where otherwise equally
clear, correct and efficient, prefer the design with fewer unnecessary runtime
assumptions. Do not sacrifice current correctness, ergonomics or performance
for hypothetical compiler support.

Apply these practices proportionately to new or changed responsibilities:

- Keep ordinary TypeScript interfaces, functions, classes, generics, Promise,
  Effect, collections and other useful language/runtime facilities. No extra
  wire schema, DTO, mapping, package, asynchronous API, or port is required
  merely to prepare for a possible future native target.
- For deliberately selected portable computations, keep semantics independent
  of unnecessary platform imports and ambient effects. Pass the relevant time,
  configuration, entropy or state explicitly when that improves reproducibility.
  Use an ordinary argument or existing narrow port before adding an abstraction.
  Prefer static, explicit composition for known built-in implementations;
  keep required runtime discovery and loading with their existing owners.
- At a real cross-runtime, persistence or separately versioned protocol boundary,
  specify relevant data ranges, encoding, ordering, errors, compatibility and
  resource/ownership semantics. Validate untrusted data at admission. Reuse one
  authoritative contract and existing bindings/generators when needed; retain
  ergonomic language-specific adapters. Do not export process-local identity,
  closures or handles as if they were portable wire data.
- Retain explicit custody, cancellation, completion and cleanup for acquired
  resources. A native artifact, GC, a returned cancellation or a cooperative
  close report does not prove physical termination. Preserve the actual owner
  and distinguish local calls from remote failure and latency semantics.
- Qualify a claimed alternate target with the actual reachable dependency
  closure, pinned toolchain and target, build, execution and independent
  conformance evidence. Report hybrid/fallback execution and unsupported cases
  separately. Compilation or lint success alone is not behavior, isolation,
  resource-lifetime, or performance evidence.

No repository-wide compiler-specific language subset, mandatory scriptc/Rust/Wasm
support, universal wire format, or retroactive migration follows from this
guidance. Select portable or AOT scopes in existing owner plans when justified;
ordinary feature work needs no new classification, approval or checklist.
Respect existing stricter contracts, accepted ADRs and the TypeScript floor.

Use existing consumer-owned source boundaries, lint configuration and tests
first. Shared Foundation/Stack tooling must remain neutral and optional:
new native-readiness checks or presets require explicit consumer selection and
must not change unrelated consumer defaults. Add automation only for a
demonstrated gap, with positive/negative fixtures, actionable findings, and
the applicable qualification and adoption process. Do not infer portability
from the names of files, packages or types.

The [Native-ready architecture plan](architecture/native-readiness-plan.md)
records the reasoning, authorized bounded feasibility work and staged evidence;
it is not adoption of a runtime, package, public SPI or new required gate.

### TypeScript for JavaScript runtimes

Owner direction recorded on 2026-10-18: new maintained code for JavaScript
runtimes MUST be authored in TypeScript, with TypeScript **7.0.2 or newer**.
This includes applications, libraries, tests, test runners, build and release
tooling, command-line programs and small helpers. A short script or an existing
JavaScript directory is not a reason to start another handwritten `.js` or
`.mjs` implementation.

Follow the target repository's exact adoption and dependency profile. A link
to this guidance does not silently upgrade its pins or require an unrelated
migration of existing JavaScript. A different language is an explicit choice
under the preceding criteria, not a way to avoid the relevant checks.

Use ordinary `.ts` files for maintained source, tests, command-line programs
and tooling. For Node ESM, declare `"type": "module"` in the owning
`package.json` and use the owning compiler's module settings; ESM alone is not
a reason to use `.mts`. Use `.tsx` for source that actually contains JSX.
Preserve a concrete host-required, generated, frozen or syntax-fixture format
only under the scoped cases below, with the affected files and reason named.
Choose execution and emission settings for the owning runtime; changing an
extension must not change its module contract accidentally. Existing Python,
Rust, shell and other appropriate language choices do not become TypeScript
migrations under this rule.

TypeScript source must receive an effective strict typecheck. Include every
new or migrated maintained source file, including tests and tooling, in the
owning compiler project with [`strict: true`](https://www.typescriptlang.org/tsconfig/strict.html)
and the repository's stricter options. Run that compiler project through the
existing required gate, extending its real source coverage when necessary.
Renaming a file while leaving it outside that gate does not satisfy the rule.
Unchecked `any`, blanket assertions, `@ts-nocheck`, suppression of real errors
or weaker compiler options must not substitute for modeling and checking the
boundary. Use precise types and inference, and validate unknown external data.

Node's [type stripping](https://nodejs.org/api/typescript.html#type-stripping)
executes supported TypeScript syntax without checking types and ignores
`tsconfig.json`; successful execution is not typecheck evidence. Reuse the
repository's compiler and test commands instead of adding a parallel checking
framework. Published Node packages must still provide compatible compiled
JavaScript and declarations for their public TypeScript contracts. Do not make
ordinary consumers execute package `.ts` source from `node_modules`; Node
[does not strip types there](https://nodejs.org/api/typescript.html#type-stripping-in-dependencies).
Preserve the package's accepted exports, module formats and runtime support.

Pin TypeScript itself, including its compiler and parser APIs used for current
work, to 7.0.2 or newer. This includes copies initialized by embedded tooling,
not just the workspace compiler named in `package.json`. Inspect their resolved
dependency paths and versions before running them. If a required tool still
initializes an older implementation, report the exact tool, resolved version,
owning dependency and blocked gate; continue unaffected steps within the task. Do not execute the
older compiler, bypass the gate, relabel old evidence or alter immutable inputs
to obtain a green result. Resolve that dependency through its owning upgrade
and qualification route.

#### Scoped boundary formats

The following cases may retain the exact format that their boundary needs:

| Case | Required reason and treatment |
| --- | --- |
| Host or configuration entry that requires a specific format | Identify the host constraint and affected file; use `.ts` for maintained logic behind that entry when the host permits a compiled adapter. Ordinary Node ESM does not require `.mts`. |
| Consumer, module-syntax or runtime-semantic fixture, including an intentional type-negative case | State the behavior or rejection the exact syntax proves; retain its independent expected result. Ordinary test infrastructure uses `.ts`. |
| Generated or distributable JavaScript | Generate it from its authoritative source; do not start a second handwritten implementation. |
| Frozen fixtures, versioned archives or retained external evidence | Preserve their exact bytes, names and provenance. Do not rename or recompile them merely to change their extension. |

Document the affected file or bounded group and its concrete reason in the
owning documentation or change description. Convenience, habit, shorter setup
and an untyped surrounding codebase are not exceptions. These cases do not
waive their relevant runtime, compatibility or rejecting checks, and untyped
evidence must not be described as strictly typechecked.

#### Existing maintained JavaScript

Migrate a substantially rewritten or extended maintained JavaScript file and
its affected tests and callers in the same coherent change when compatible
with the runtime and owning contract. New responsibilities and helpers use
TypeScript; placing them in an old JavaScript file does not exempt them.

A small, localized correction may stay in a legacy JavaScript file when
migrating that file would materially expand the change beyond the corrected
behavior. Record that specific scope reason and the remaining type-coverage
gap, and keep the correction local; this is not permission to grow the file's
responsibilities. A mechanical extension change with unchecked code is not a
migration. Unrelated repositories, frozen evidence and whole legacy trees do
not need a mass rewrite before a bounded fix can ship. Keep actual coverage
and pending compiler-tool migrations explicit rather than claiming fleet-wide
conformance from this policy.

## Universal tooling and discoverability

Owner direction recorded on 2026-10-21: reusable tools are universal products.
Their public package, CLI, configuration and API names must describe their
purpose without coupling them to the Agent Teams organization or a consumer
product. Repository ownership and hosting location do not restrict who can use
a tool. Existing published identities change only through a scoped migration;
this rule does not silently rename released artifacts.

A general-purpose tool must work in an ordinary external project without
organization credentials, product catalogs, governance admission or an
organization-specific runtime. Keep optional organization policy separate from
the portable mechanism and explicit stack presets. Universal does not mean
loading every technology, introducing a plugin platform or guessing future needs.

Document a tool before implementation: what it does, when to use it, ownership
of consumer configuration, supported tasks and limits, and its actual availability.
Its owning README is the authority for released installation and usage. Keep
the [development tools catalog](development-tools.md) as agent navigation to
that authority. Read the catalog before choosing or duplicating shared tooling.
Mark planned work honestly; a plan is not an installable package. Repository
agent instructions must route to this guidance explicitly; placing a file in
the organization `.github` repository does not automatically load it elsewhere.

### Portable process execution

Owner direction, 2026-12-08: use `node-or-bun` as the default shared mechanism
for new or materially changed maintained JS/TS external-command execution within
its supported contract. Follow the [process execution rule](development-tools.md#node-or-bun-process-execution)
for reuse, upstream-first development, explicit adapter selection, exceptions,
and qualification. This applies to product code, SDKs and tooling; it does not
mandate Bun, a dependency in every package, or a rewrite of unrelated code.

### Universal SDK engineering

Owner direction, 2026-12-01: every organization-owned SDK must follow the
[Universal SDK engineering standard](universal-sdk-standard.md). It routes
embedded libraries, service clients and native bindings through the reusable
development mechanisms and practical authoring guide owned by Engineering
Foundation. Select the applicable profiles, prove useful behavior from installed
artifacts, and keep language/target support and consumer adoption explicit.
Foundation remains development-only; the standard does not impose a common
runtime, generator or business API. SDK repository instructions and contributor
navigation must link the standard and their actual adoption record. Preserve
existing owner contracts and pins; reconcile missing adoption in assigned SDK
work rather than claiming automatic fleet conformance.

## Clean Architecture and ownership

- Put invariants and policy with their semantic owner. Application use cases
  coordinate through narrow contracts; adapters implement external IO; outer
  composition selects concrete implementations. Dependencies point inward.
- Keep filesystem, network, database, provider SDK, transport and DI/framework
  details out of domain and application code where those layers apply. Follow
  the repository's exact dependency profile; public adapters may expose their
  own technical API without turning that API into the domain language.
- Declare outbound ports at their consuming boundary. Cross ownership through
  explicit public contracts and anti-corruption mappings; do not deep-import
  another context, access its repositories or mutate its private state.
- Keep transport DTOs, provider DTOs, application models, domain objects and
  persistence records separate where their contracts differ. Avoid mechanical
  layers of identical mappers that provide no boundary or validation.
- Keep composition roots thin. They assemble capabilities and establish explicit
  lifecycle ownership according to the repository contracts. Where an adopted
  profile assigns ownership to a Host, follow that profile. Roots do not absorb
  domain workflows, protocol interpreters or authorization decisions. No hidden
  service locator or global mutable registry.

## SOLID in practical terms

| Principle | Required practice | Common failure |
| --- | --- | --- |
| Single Responsibility | Group behavior that changes for the same owner and reason; make resource ownership explicit | A root or manager owns policy, protocol, persistence and cleanup |
| Open/Closed | Put a proven alternative behind a suitable contract and select it at the edge | Provider/platform switches spread through domain logic; speculative plugin frameworks |
| Liskov Substitution | Preserve preconditions, postconditions, failure semantics and guarantees for every implementation of the same contract | A weaker adapter returns success, an unsupported method is a no-op, or a receipt claims an unobserved fact |
| Interface Segregation | Give each consumer only the capabilities it needs through explicit dependency records | Generic dependency bags and interfaces forcing irrelevant lifecycle methods |
| Dependency Inversion | High-level policy owns the abstractions it needs; implementations depend on those abstractions | Application imports a concrete SDK, database client or container to find dependencies |

SOLID does not require classes, inheritance, one-method interfaces or one file
per function. Pure functions and concrete private helpers are often sufficient.
Open/Closed does not prohibit refactoring or correcting an existing contract;
it guides where changes belong and how compatibility is handled.

## DDD and DRY

Use strategic DDD to name real ownership boundaries and the language exchanged
between them. Use tactical DDD where aggregates, value objects and domain
services enforce real invariants. Define the owner of state, transactions,
identity and transitions. Do not invent ceremonial aggregates, empty layers,
generic repositories or a universal shared domain for infrastructure and tooling.

DRY means one authoritative source for the same knowledge: a policy, transition,
schema identity or configuration rule. Similar syntax is not enough to establish
shared semantics. Do not couple independent contexts to remove a few duplicated
lines. Extract a reusable abstraction after a second real consumer or a concrete
repeated need demonstrates its contract and owner. A concern expected to serve
several projects is designed as a library from the start; see
[library-first design](#library-first-design-and-deliberate-evolution).
Avoid unowned `shared` or `utils` dumping grounds.

Independent test oracles may intentionally state expected behavior separately
from production mappings. Generate mechanical representations from their one
authority, but do not generate both a decision and its expected answer from the
same implementation and call that independent evidence.

## Correctness, security and operations

- Validate untrusted input at the boundary; derive identity and authorization
  from trusted context. Workspace text, user payloads and tool output do not
  acquire authority merely by being present.
- Keep secrets in their owning adapters. Do not put credentials in source,
  prompts, logs, errors, artifacts or evidence. Use the approved authentication
  workflow and the least access needed for the task.
- Make concurrency, idempotency, deadlines, cancellation and resource ownership
  explicit when the operation needs them. A timeout does not prove that an
  external effect did not occur. Retry only with a demonstrated safe/idempotent
  contract; preserve uncertainty and reconciliation evidence otherwise.
- Separate an observed result from an asserted guarantee. Tests, configuration,
  manifests, signatures, authorization, enforcement and qualification prove
  different things. Do not fake receipts or silently downgrade an adapter.
- Preserve durable state, in-flight work and any compatibility commitment a
  repository has explicitly declared. Plan additive or otherwise reversible
  migrations, rollback and handling of in-flight state for changes that need
  them. Other contract changes may break deliberately under
  [library-first design](#library-first-design-and-deliberate-evolution).
  Cleanup must release only owned resources and report unresolved debt.
- Run effectful provider, agent, provisioning, terminal-runtime and recovery
  tests only in disposable or explicitly test projects and approved identities.
  Real user projects and irreversible external operations require the relevant
  explicit authorization. Do not repeat a permission request already covered
  by the current task's authorization.

## Owner-facing architecture decisions and estimates

For a **substantive unresolved** choice affecting ownership, public APIs, feature
and module boundaries, persistence, security, deployment, long-lived lifecycle or
a cross-project dependency, check the current accepted ADRs, immutable standards,
local adoption profiles and other affected products **before** calling it a new
question. Record exact source revisions and conflicts. A choice already approved
by the owner is **not** to be reopened merely because an older document is stale;
propose a scoped reconciliation/successor instead.

If a real owner-level choice remains within the assigned task, record it as an
explicit open decision in its owning ADR/plan and summarize the alternatives
when the owner needs to decide. State its stage, affected dependencies and
which already-assigned steps are independent of it. This comparison is a record
of a choice, not an instruction to select additional work. Apply the
[task-scope boundary](#task-scope-and-obvious-corrections).

An authorized, reviewed documentation checkpoint may land while its choices
remain open. Do not implement dependent code, freeze its contract or represent
the choice as accepted until the applicable owner decision is recorded.
Use [prompt documentation delivery](ci-cd-practices.md#prompt-delivery-for-authorized-documentation)
within the repository's actual permissions and existing obligations.

Use the following compact comparison for each decision (not for trivial edits):

1. **Three best technically credible options**, including the existing accepted
   choice when it remains viable. Give each a concrete description, the
   semantic/deployment boundary it owns, advantages, principal failure modes,
   compatibility/migration effect and a falsifiable test or spike. Rank options
   and make one explicit, *conditional* recommendation. If fewer than three
   defensible options exist, say so instead of manufacturing fake choices or
   presenting prohibited ADR violations as equally valid.
2. For **every option**, estimate incremental handwritten **production/integration
   LOC (P)** and **tests/fixtures LOC (T)** as separate ranges, plus a
   **range in engineer-days** (assume one experienced engineer, existing
   prerequisites and focused review; not a delivery promise). State included
   scope/excluded generated, vendored, docs, native, infrastructure or deployment
   work; use zero P/T for genuinely docs-only changes. Avoid summing overlapping
   alternatives or presenting a single precise unverified number.
3. Score **confidence in fitness (U, 1-10, higher is better)**, **expected
   reliability for its explicitly declared scope (N, 1-10, higher is better)**,
   and **implementation/maintenance complexity (C, 1-10, higher is worse)**.
   Separately indicate confidence in LOC/time estimates when low; these are
   expert ordinal judgements, **not** empirical probability, SLA, certification
   or benchmark. Do not call a narrowly scoped option generally more reliable
   than one that promises a wider threat/failure envelope.
4. Critique decisions from at least ownership/FMS/DDD, operational
   safety/security/recovery, and integration/packaging perspectives as relevant.
   Preserve both positive and negative industry evidence, identify the strongest
   counterexample to the preferred option, and apply accepted reviewer findings
   only after checking against owner constraints. Label self-review and actual
   independent agents/models separately; never invent reviewers or claim a
   failed/incomplete review approved the design.
5. After owner acceptance, update the **owning** decision record and relevant
   plan/feature/contract boundaries; do not rewrite frozen ADRs or copy
   organization rules into each repository. Plans and drafts are not executed
   E2E. For prose-only changes, use proportional documentation checks and
   existing repository obligations rather than inventing runtime tests or
   ignoring required status checks.

This format is a decision aid, **not** a new general architecture committee,
new mandatory AI inference gate, additional FMS version or a requirement to
evaluate three options for every routine implementation detail.

## CI selection and project boundaries

Owner direction, 2026-12-02: expensive PR checks must be selected by the
components and dependencies affected by the change. This is a required
engineering practice for new or changed CI, including native, browser, database,
packaged and cross-repository E2E. Small repository-wide integrity checks may
always run. An existing unfiltered expensive suite is an adoption gap, not a
pattern to copy into new workflows.

1. **Declare the inputs.** Each suite has an owning component, tested boundary
   and explicit affected-input map. Include relevant contracts, migrations,
   transitive dependencies, manifests/lockfiles, generated-source inputs,
   toolchain/container pins, fixtures, test code and workflow/selector
   configuration. A shared input may select several suites; a file extension
   or directory alone is not proof of independence.
2. **Inspect the complete change.** Bind selection to the actual event, base and
   candidate revisions, and record the revision actually tested. For PRs use the
   complete merge-base-to-head diff, not only the latest commit; include deleted
   files and both sides of renames. Account for pagination and diff limits.
   Missing history, incomplete input, unmapped changes or uncertain dependency
   impact must select all potentially affected suites or fail classification,
   never produce a successful omission.
3. **Preserve selection authority.** Use reviewed selection logic and rules from
   the trusted base or the repository's existing protected source. Changes to a
   selector, input map or workflow are qualified under the previous trusted
   rules or an explicitly reviewed successor; they cannot authorize their own
   omission. Preserve fork isolation and token permissions. Do not run untrusted
   PR code with privileged credentials to decide what is applicable.
4. **Keep a reliable required result.** Required workflows must still report for
   every relevant PR and, when used, merge-group event. Select expensive jobs
   within that route. An always-evaluated final gate requires successful
   classification and success from every selected job; failed, cancelled,
   missing or unexpectedly skipped jobs fail the gate. Omitted suites need an
   explicit input-bound `not affected` reason, which is not executed test
   evidence. Top-level path filters must not strand required checks in Pending.
5. **Keep product ownership explicit.** A product owns its frontend regressions.
   Another repository may select a bounded consumer/integration check for an
   affected public boundary, executed against the actual producer candidate,
   with exact producer and counterpart revisions recorded. A fixed external
   frontend tested only against its own
   fixtures does not qualify a changed backend. Run such checks when their own
   inputs or integration pins change, or in their owning scheduled/release
   qualification; do not attach unrelated screens to every backend PR.
6. **Qualify omissions before adoption.** Use deterministic cases for affected
   and unrelated changes, shared inputs, deletions/renames, incomplete diffs,
   selector changes and failed/skipped selected jobs. Verify the real required
   result and all supported event routes. Reuse existing repository tooling or
   a small reviewed input map; this rule does not call for a new CI framework.

Existing required checks and accepted release/security qualification remain in
force until the owning repository qualifies its replacement route. Document
that adoption separately; publishing this rule does not install filters, change
branch protection or certify existing CI. A selected PR subset does not replace
whole-system release, load or soak evidence. A passing rerun also does not
resolve an intermittent failure; retain the failure and fix its cause without
weakening assertions or raising timeouts merely to obtain green CI.

See [CI/CD practices](ci-cd-practices.md) for the implementation pattern and
GitHub-specific limits. Apply its mandatory
[CI simplicity rules](ci-cd-practices.md#keep-ci-proportional-to-risk) when adding
or changing a gate; use one owner per guarantee and qualify a reusable route
for recurring changes instead of accumulating one-time PR exceptions.

## Coherent delivery increments and productive parallelism

Owner direction, 2026-12-06: optimize completed, qualified outcomes rather than
the number of commits or pull requests. Use this rule for assigned work in
organization-owned repositories; other owner projects may explicitly adopt it
through their existing agent instructions. It changes delivery organization,
not product scope, versioned contracts, release authority or required checks.

### Plan the remaining work once

For a substantial assignment, reconcile the current owner plan against exact
source, accepted decisions, open PRs, executed evidence and known failures.
Distinguish implemented, qualified, published and consumer-adopted states.
Use the existing plan or roadmap, not another canonical backlog. Identify the
remaining coherent increments and dependencies before opening competing PRs.
A dated handoff or task card is navigation, not an authoritative live status.
Before implementing or resuming, check current main and the owning PR/plan.
Reuse accepted evidence and remove already delivered steps from active
instructions; do not restart a completed PR, create a competing branch, or
request another plan review for a settled decision. Refresh a stale navigation
document at its owner and record only the next uncovered outcome.

For each increment record its outcome, owner, allowed paths and shared-file
owner; upstream prerequisite and downstream consumer; existing mechanism to
reuse; excluded work; positive, rejecting and recovery cases as applicable;
focused commands and final integration/merge gates; exact evidence and rollback.
Estimate handwritten implementation and test LOC separately, complexity,
expected reliability and confidence using the existing
[estimate rule](#owner-facing-architecture-decisions-and-estimates). Identify
the highest-risk unknown and a falsifying check. Update estimates when evidence
changes. This is a compact execution map, not a second architecture review
for each routine edit. Use only the fields useful for the assigned risk.

### Deliver one coherent increment per PR

Prefer direct-main delivery for eligible low-risk documentation, factual
handoff refreshes and other expressly authorized bounded changes under the
[prompt documentation delivery route](ci-cd-practices.md#prompt-delivery-for-authorized-documentation).
When that route is available, do not open an unnecessary PR. Otherwise use
one existing or new coherent PR and merge promptly when its applicable gates
pass. This is not a new bypass or exemption from technical review or checks.

- Prefer one existing PR and a sequence of focused, immediately pushed commits
  for a coherent workstream, including its implementation, rejecting tests and
  owning documentation. Commit at meaningful checkpoints; do not withhold
  working changes merely to reduce CI invocations. Do not create separate PRs
  for every helper, test, editorial fix or review finding in that workstream.
- Split only at a real ownership, independent rollback, release/security,
  reviewability or dependency boundary. A cohesive PR may contain several
  related changes; a mixed mega-PR, unrelated migration and speculative cleanup
  are not cohesive. Use separate repositories when the capability owners differ.
  Keep dependent PRs based on the reviewed predecessor; do not fake integration
  by testing an old base or a stub.
- Use one integration owner for shared contracts, public barrels, root scripts,
  lockfiles and workflow configuration. Parallelize non-overlapping increments
  and read-only review; writers must not concurrently change the same authority.
  Reuse an existing branch/PR and do not assign another agent to its write scope
  without explicit handoff. Integrate each reviewed checkpoint before a
  dependent writer consumes it.
- Iterate focused checks and self-review on the same PR. Group actionable
  in-scope fixes into meaningful commits, then recheck the affected boundaries.
  Inspect the complete final diff, not just the last fix. Keep independent review
  requirements and the [review assignment policy](../GOVERNANCE.md#pull-request-review-assignment).
  An automated comment, a skipped review or a self-review is not independent
  approval. Never report an unexecuted check as successful.

### Keep making progress while checks execute

CI, runner queues, deployment and propagation are not reasons to stop other
authorized work. While a job executes, continue independently scoped coding,
tests, review, documentation or evidence analysis. Do not invent more work,
expand scope, push no-op commits, cancel another lane, repeatedly poll or rerun
an unchanged active job merely to appear busy. If every remaining step depends
on the same running gate, record its exact run and the next action; use an
available authorized continuation or the normal completion notification.
Do not promise autonomous follow-up where no such mechanism is available.

Use the existing [CI selection rules](#ci-selection-and-project-boundaries)
and [CI/CD practices](ci-cd-practices.md) to reduce repeated expensive work.
Run focused checks during iteration; preserve all required final exact-head,
integration, release and post-merge checks. Reuse prior evidence only under
the owning accepted input and reuse rules. Pending, cancelled or skipped
required checks are not PASS. An intermittent failure needs a causal diagnosis
and correction, not timeout inflation, weaker assertions or a green retry.
Use only the repository's existing authorized merge route; this rule grants
no early-merge, approval or branch-protection exception.

For persistent delivery delays, measure elapsed lead time, queue and runner
time, repeated jobs on unchanged inputs, review churn and failed qualification
causes from real runs. Prefer the smallest demonstrably useful correction in
the owning workflow or tooling, without a new scheduler, registry, protocol or
mandatory review ceremony. Do not make CI optimization a prerequisite for
independent product progress or automatically rewrite every repository's CI.

## Change workflow and evidence

1. Identify the assigned outcome, changed behavior, semantic owner, relevant decisions, API and
   dependency edges. For significant changes, state invariants, failure cases,
   compatibility and resource ownership before implementation. Follow the
   repository's decision process when a required choice is unresolved.
2. Deliver the smallest coherent working slice. Preserve maintainability,
   security, observability and a clear extension path. Avoid speculative
   infrastructure, empty scaffolding and unrelated refactors.
3. Use the repository's package manager and dependency policy. When adding or
   upgrading a dependency, verify the newest eligible release, compatibility
   and provenance. For shared technologies, start from the
   [Technology Stack Catalog](technology-stack.md), including explicitly selected
   pre-release channels and their qualification requirements. Retain exact
   approved versions, lockfiles and integrity evidence; freshness alone does
   not authorize an unrelated upgrade of a pinned protocol.
   For database persistence, apply the
   [ORM-first and direct-driver exception rule](backend-stack.md#orm-first-persistence-and-direct-driver-exceptions).
   Use the centrally selected MikroORM for new TypeScript/PostgreSQL application
   persistence. Check the newest stable family and its qualification before
   adoption; pin exact versions. Do not add new raw-driver CRUD or a competing
   ORM. Record each approved native exception and its exit; retain existing
   fallbacks only within their reviewed scope.
   For external-command execution, apply the [node-or-bun process execution rule](development-tools.md#node-or-bun-process-execution):
   reuse the qualified mechanism or document why the native/specialized boundary
   is necessary. Do not create another generic runner.
4. Test the changed contract and credible failure modes. Choose unit, property,
   integration, concurrency, migration or E2E tests according to the risk.
   Include rejecting fixtures for new enforced boundaries. Do not add tests
   that merely restate the implementation or unnecessary tests for simple prose.
5. Run the documented focused, fast and required final gates for that repository
   and changed surface. A narrow or fast check does not replace a required full
   gate. Do not prescribe one package manager or command to every repository.
   Reuse valid evidence bound to unchanged inputs; repeat checks when changes,
   failures or unresolved risk justify them.
6. Review semantic ownership as well as structural checks. Never get green CI
   by dropping governed roots, weakening assertions, adding blanket exclusions,
   disabling tests or claiming a missing/no-op gate as evidence.
7. Update the owning documentation and scoped adoption/enforcement records in
   the same delivery. Preserve immutable accepted documents and published
   standards; record an explicit successor when their rules need to change.
8. Report the actual result, exact source revision, relevant checks, limitations
   and remaining work. Mocks, compilation, a plan, a merged PR or a locally
   created file do not independently prove product E2E or deployment readiness.

Keep process proportional to a demonstrated risk. Do not add approval rituals,
passive cooldowns, repeated full CI on unchanged inputs or an abstract platform
for hypothetical use. Required gates and real external restrictions still apply.
Prefer coherent, reviewable increments with independent rollback; avoid both
fragmented micro-PRs and a large mixed PR. Follow the
[coherent delivery rule](#coherent-delivery-increments-and-productive-parallelism).

When authenticated `gh` is available, owner-generated agent squash merges use the
[fresh owner PR actor guard](../scripts/merge-owner-pr.mjs): explicit repository,
PR, reviewed exact head, ordinary Conventional Commit subject and complete
body file with all issue references. Re-read the authenticated owner and live
open PR actor/head immediately before merge and independently verify the actual
merged PR and final commit identity/message afterward. A green SHA status alone
cannot establish PR-specific UI merge safety. Never reopen or merge Bot staging
PRs. External human contributions keep their existing PR and original
authorship through their contributor-preserving flow, outside owner squash.
ChatGPT agents may instead use the connected GitHub plugin under the
[plugin merge route](../GOVERNANCE.md#github-plugin-merge-route), preserving
the same live actor, exact-head, source identity, review and protection checks.
Missing `gh` or an author-email input alone must not block this route or trigger
a redundant permission request. Independently verify and report final attribution
and post-merge CI; do not silently rewrite history after a discrepancy.
The owner-only guard also inspects the complete head-bound source commit list;
an owner-opened PR containing another contributor's commit cannot use this flow.

Before declaring a maintainer approval blocker, apply the
[current maintainer identity and owner clarification](../GOVERNANCE.md#maintainer-identity-resolution).
`main-maintainer` names the owner's role, not an additional person. Resolve older
copied agent-review wording through that authority, and verify the active account
and live rules before selecting the existing owner merge route. Preserve required
technical review, exact-head checks, release prerequisites and actual access controls;
never represent an owner merge as an independent GitHub approval.

Keep the canonical Actions PR creation/approval permission explicitly false at
the organization default and current repositories. Disabling creation may leave
a generated Changesets branch without a staging PR; the owner inspects it and
opens a PR with `gh` before a failed-run rerun/current-input attestation.

## Where the detailed rules live

| Topic | Canonical entrypoint |
| --- | --- |
| Feature ownership, layers and dependency mechanisms | [Feature Module Standard index](architecture/feature-module-standard/README.md), [v1](architecture/feature-module-standard/v1.md) and [v1.1](architecture/feature-module-standard/v1.1.md); the consumer's local adoption profile owns its exact scope |
| Get Modular construction and consumer adoption, when applicable | [Consumer Module Standard](https://github.com/agent-teams-ai/get-modular/blob/main/docs/architecture/common-assembly.md#consumer-module-standard); use the consumer's reviewed pin |
| Shared technology choices and version selection | [Technology Stack Catalog](technology-stack.md); use the owning section and explicit consumer adoption. [Backend stack reference](backend-stack.md) owns backend responsibilities |
| Reusable development tooling, purpose and availability | [Development tools catalog](development-tools.md), then the owning package README; [Engineering Foundation](https://github.com/agent-teams-ai/engineering-foundation) owns shared implementation, and consumer profiles own applicability and actual commands |
| CI applicability and cross-project test ownership | [CI selection and project boundaries](#ci-selection-and-project-boundaries), with implementation guidance in [CI/CD practices](ci-cd-practices.md) |
| Commit and PR authorship | [Maintained owner policy](../GOVERNANCE.md#commit-and-pull-request-authorship) and [canonical identity/status rule](../governance/commit-author-identity.json); preserve external human authorship |
| Contributions and decisions | [Contribution rules](../CONTRIBUTING.md) and [governance boundaries](../GOVERNANCE.md) |
| Security reporting and organization defaults | [Security policy](../SECURITY.md) and [security baseline](organization-security-baseline.md) |
| Product architecture, best practices, runbooks and release requirements | The target repository's `AGENTS.md`, optional `CLAUDE.md` when present, README/documentation index, accepted ADRs and local profiles |

This file is a maintained common-practice baseline, not another immutable FMS
version or conformance engine. Changes that alter an adopted architectural
contract must go through that contract's version/adoption process. Central
guidance must not silently migrate a consumer or certify it.

GitHub does not automatically inject this policy into every agent session.
Repository instruction files must explicitly require reading the link. Fetch it
using the authorized GitHub access path (`gh` CLI or the connected GitHub plugin). If it is
unavailable, use an explicitly identified retained revision when available,
report the access limitation, and continue only work whose applicable rules can
be established. Never invent the missing policy or claim to have read it.
