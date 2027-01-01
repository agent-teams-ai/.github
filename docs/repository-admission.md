# Repository admission

Every new organization-owned repository starts as `pending_classification`.
Its owner explicitly chooses consumer, producer/controller, or N/A before any
admission. GitHub community defaults can supply this guidance, but GitHub does
not automatically install packages, profiles, scripts, workflows, or required
checks in a new repository.

## Agent instructions and source language

When preparing a repository or updating its agent instructions, make its local
`AGENTS.md` explicitly require the
[Engineering Quality Standard](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md),
including [TypeScript for JavaScript runtimes](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md#typescript-for-javascript-runtimes).
Route any existing `CLAUDE.md`, Copilot instructions or other supported
agent entrypoints to that same authority. Link the canonical rules rather than
copying a second policy into each repository.
Near the beginning of the local agent entrypoint, make the live-update-first
principle visible and require the
[canonical rule and executable examples](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md#live-update-first-start-here)
before applicable module work. Other used agent entrypoints must route to
that local instruction or the same current canonical rule. Keep the links
and scope current when updating agent instructions; verify actual retrieval,
not merely the presence of an instruction file. For older repositories this
navigation requirement does not initiate an unrelated architecture migration.

The organization `.github` repository's `AGENTS.md` does not automatically
inherit into other repositories or every agent session. Supported community
file defaults and a central link are not proof that an agent loaded the rules.
Each active, non-archived, non-fork owned repository MUST have a local
`AGENTS.md` that links to this central Engineering Quality Standard and
prominently links the live-update-first rule and maintained executable examples.
The central organization inventory audit checks both required routes. A
separate `CLAUDE.md` is NOT required: Claude Code 2.1.277 and later reads
`AGENTS.md` directly when no `CLAUDE.md` or `CLAUDE.local.md` exists in the
working directory or an ancestor ([official release note](https://claude.com/changelog/claude-code-reads-agents-md)).
Some environments require Claude Code 2.1.281 or later for this behavior. If a repository deliberately keeps
`CLAUDE.md` for Claude-specific instructions or compatibility with older
sessions, it MUST import the canonical file with `@AGENTS.md` rather than
replace it. If a repository uses `.github/copilot-instructions.md` or
`GEMINI.md`, that entrypoint MUST route to `AGENTS.md` instead of maintaining
a competing policy. A missing or broken required route is drift.

For new repositories, the local `AGENTS.md` MUST also link this bootstrap
guide. The admission checker enforces the live-update-first route for every
active repository and the bootstrap route for new repositories.
This makes the principle visible to agents; it does not prove every agent client
loaded the file or that product code is qualified.

Use the [language-neutral repository starter scaffold](../templates/agent-teams-repository/README.md)
for initial agent entrypoints and documentation navigation. It is a seed, not
a full product bootstrap or a GitHub one-click template repository. Every new
repository still needs its own role, FMS/Foundation/stack adoption, accepted
contracts, native CI and product-specific qualification.

Each repository owns its explicit local navigation, strict compiler project,
source coverage and required typecheck gate. Establish those for new maintained
TypeScript source; retain honest legacy coverage and the standard's bounded
fixture/host exceptions. This routing does not change a pinned architecture
standard, install a new product runtime or certify existing code.

For new or changed external-command execution in maintained JS/TS, route agents
to the [node-or-bun process execution rule](development-tools.md#node-or-bun-process-execution).
Use it through the existing quality-standard route; add a direct local pointer
when process execution is central to the repository or when that route is absent.
For review engines that cannot follow external references, include the short
[local review rule](development-tools.md#local-agent-and-review-navigation) in
applicable repository instructions instead of relying on a URL alone.
No package installation is required for a repository without an applicable use.

## New repository bootstrap

Start with the [repository starter scaffold](../templates/agent-teams-repository/README.md)
for language-neutral local instructions and documentation entrypoints, then
complete every applicable step below. Do not mistake the scaffold for FMS,
Foundation, runtime, security, CI or product qualification.

New organization-owned production repositories created on or after
**2026-10-22 UTC** must explicitly adopt the full immutable
[Feature Module Standard v1.1](architecture/feature-module-standard/v1.1.md),
Engineering Foundation quality coverage and deterministic native gates in their
first reviewed bootstrap. SDKs, integrations and libraries need feature
ownership for their real capabilities just as services do. Choose the appropriate
module role; do not substitute an SDK exemption, empty scaffolding or a package
installation for adoption. Existing repositories enter this route by explicit
owner opt-in or a reviewed central registration requiring full FMS; this requirement does not initiate a fleet migration or rewrite
accepted decisions or immutable standards.

The organization owns this bootstrap policy and its
[standalone configuration checker](../scripts/check-repository-admission.ts).
Foundation owns portable validation mechanisms; the repository owns its domain,
topology, adoption decision and exact gates. This is organization onboarding
policy, not a second general-purpose quality engine or an installable package.

### Prepare the complete applicable foundation

Owner clarification, 2026-11-27: a small business MVP does not reduce its shared
foundation to a Core/Assembly example. Before broad greenfield implementation,
design the complete applicable module and engineering foundation, including
known extension/update and target boundaries. Reuse the
[ecosystem ownership map](architecture/ecosystem-vision.md#ecosystem-ownership-map)
and each library's existing plan instead of writing a second product roadmap
here. Existing accepted pins and immutable standards change through an explicit
consumer migration, not by following a moving upstream branch.

This preparation belongs in the repository's existing architecture/adoption
record. Identify useful feature journeys, semantic owners, source and package
boundaries, canonical state and authority, owned versus borrowed resources,
deployment/target profiles, compatibility and recovery. Give every applicable
capability a concrete use or qualification profile, exact source/artifact,
dependencies, positive/refusing evidence, owner and current state. Review the
whole available inventory, including target-dependent work; unsupported or
pending is a state to resolve before use, not a success stub or silent omission.

| Foundation area | Coverage to design and qualify | Canonical mechanism owner |
| --- | --- | --- |
| Module composition and contracts | Both object/raw validation where inputs require them; descriptors, complete capability maps and parity; entries/groups, explicit alternatives and ordered many; completed/independent profiles; prepared templates and borrowed inputs | [Get Modular public package guides and CMS](https://github.com/agent-teams-ai/get-modular#packages) |
| Ownership and communication | Resources acquisition/cleanup/scopes/debt; Observation snapshots/watch/load for latest state; typed commands/hooks; occurrence and durable-work contracts with their own completion semantics | [Get Modular consumer route](https://github.com/agent-teams-ai/get-modular/blob/main/docs/guides/consumer-quickstart.md) and actual feature/event owners |
| Construction and conformance | Ordinary Promise construction and applicable native Effect profile; module isolation, contract suites, independent wiring, namespaces/layout and lifetime evidence; private lifecycle candidates retain their real availability/adoption state | [Get Modular package contracts](https://github.com/agent-teams-ai/get-modular#packages); shared update owner for generation work |
| Feature and source architecture | Full FMS profile, real layer/module roles, nested visibility and curated republication, direct-parent assembly, type/load dependencies and rejecting source checks | [Immutable FMS](architecture/feature-module-standard/README.md), shared Foundation mechanism and consumer policy |
| Engineering and agent tools | Review every available capability: declarations/source coverage, quality/suppression, contracts/executable specifications, public API/release/security, agent/quality routing, documentation and scaffolding; activate applicable mechanisms against actual sources | [Engineering Foundation](https://github.com/agent-teams-ai/engineering-foundation#readme) and [tool catalog](development-tools.md) |
| Toolchain and artifact closure | Strict maintained TypeScript and tests, effective compiler/tool dependencies, installed public exports, peers and physical identity; selected Node/Bun/native profiles and honest frozen install evidence | [Stack owning guide](development-tools.md#stack-toolchain) and the [source-language rule](engineering-quality-standard.md#typescript-for-javascript-runtimes) |
| Extensions and complete updates | Typed contributions, verified artifact/import closure and trust; durable installation, state custody, whole-operation lifetime, generation affinity, publication/CAS/unknown reconciliation, retirement and rollback | [Extension Foundation](https://github.com/agent-teams-ai/extension-foundation#readme), [Live Module Updates](https://github.com/agent-teams-ai/live-module-updates#readme) and product authority/state owners |
| Execution and presentation targets | Browser/Desktop/native/isolated profiles, protected receivers, resource limits and physical stop where promised; headless behavior remains usable without optional presentation | Actual target/executor owners and the [headless/UI design](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/headless-plugins-and-ui.md) |

Use all applicable mechanisms, not every package in every module. Pure helpers
remain direct code; state-free modules need no stores and borrow-only modules
need no artificial cleanup authority. A portable library may expose an optional
GM adapter without coupling its core to GM, a renderer or a Host. Native Effect
and ordinary Promise carriers have different construction/resource contracts;
ordinary Conformance tests do not automatically qualify native entries.

This organization-owned bootstrap does not impose organization registration,
credentials, catalogs, managed Docs or Foundation runtime dependencies on an
ordinary external library consumer. Foundation remains development-only.
Universal tools retain their portable independent entrypoints; organization
policy and product adapters are explicit opt-ins. Review applicability without
inventing an empty package or a new parser, module framework, broker, verifier
or update engine to imitate a shared owner.

### Qualify concrete feature journeys

Start with useful representative behavior and independent expected results,
not an empty graph or a test per generated module. Select journeys matching the
claimed capability and target; record justified N/A for a genuinely unrelated
mechanism. Known required targets retain a named implementation track and gate.

1. **Portable feature and actual composition.** Exercise a substantive feature
   with real state or behavior, alternative implementations and meaningful
   required/optional/ordered-many choices. Reuse it through independently wired
   test Hosts with their own drivers, adapters and lifetime owners when claiming
   portability; two configurations of one Host are not that evidence. Include
   nested private-child/republication refusal and an independently authored
   wiring/contract oracle. A production application's availability is not a
   prerequisite for shared-library qualification.
2. **Instances, communication and work.** Construct concurrent instances with
   explicit borrowed inputs, useful commands/hooks and appropriate latest-state
   observation. Witness invalid wiring before effects, callback reentry,
   cancellation during acquisition, held asynchronous work and original-close
   cleanup/debt. Coalescing, stale-query suppression and bounded waiting must
   not lose durable occurrences or falsely claim physical completion.
3. **Native construction where applicable.** Exercise real resource acquisition,
   typed failure, defects, interruption, provider sharing, input lifetime and
   stream consumption/finalization through installed native exports. A Promise
   wrapper or lazy result escaping a closed scope cannot supply native proof.
4. **Extension and update closure.** For a promised extension/update profile,
   qualify an artifact that delivers useful behavior: install/use/disable/uninstall
   and restart reconciliation while preserving owner data,
   authorized A-to-B replacement with coherent retained A work, stale receiver
   refusal, unknown publication reconciliation and exact-instance retirement.
   Reuse actual shared mechanisms. An API sketch, requested stop or signed
   artifact alone does not prove durable installation, safe update or isolation.
5. **Actual target and growth envelope.** Execute the selected process/browser/
   desktop/isolation boundary and realistic failure/restore paths. Measure source,
   compilation, group/graph and execution dimensions separately at the project's
   intended scale. Re-run the difficult relevant shape; another green fixture
   does not close its failure. A process or Worker is placement, not containment.

Upgrading the foundation or its update coordinator requires an outer deployment
Host or native Supervisor recovery owner. Qualify controlled restart/recovery
of that closure while preserving unresolved attempts and journals; ordinary
feature cutover cannot certify the coordinator's own replacement.

Use the smallest sufficient test layer for each credible failure and guarantee,
with rejecting controls that would catch a broken implementation. Reuse shared
conformance suites and existing witnesses; do not duplicate them per entry or
impose test-LOC, test-count or one-test-per-file quotas. Tests that merely repeat
the implementation and large canned fixtures do not establish independent proof.
Keep the consumer's real required gates and the
[risk-proportionate verification rule](engineering-quality-standard.md#change-workflow-and-evidence).

### Discover artifacts and record readiness

Inspect current owning source, public package guides, accepted decisions, open
work and release evidence before selecting a cohort. Dated catalog versions are
availability observations, not ceilings. An unpublished mechanism may be built
and packed from an immutable reviewed source for isolated qualification now.
Retain source/build/archive identity, resolved peers, frozen dependency closure
and installed public-root tests; a version string or workspace-only run cannot
authenticate those facts. Production adoption follows the consumer's compatible
distribution/admission route or a reviewed successor with equivalent evidence.
Never report local candidate bytes as a released registry artifact.

Before launching development tooling, inspect its effective compiler dependency
closure against the current TypeScript rule, including eagerly loaded embedded
compilers. A newer root compiler does not upgrade an old tool's private compiler.
Resolve an incompatible closure through the actual shared tool/adoption owner;
do not bypass its preflight, weaken source coverage or replace the tool locally.
Historical inert evidence remains distinct from maintained/executed tooling.

Keep full design, configured bootstrap, qualified common mechanisms, exact-profile
execution readiness and full required-foundation completion separate. Broad
product expansion needs the reviewed complete design and qualified applicable
foundation. A dependent target requires its entire qualified closure before use;
pending targets remain visible until their actual exits pass. A static/common
pass cannot claim live-update, browser, desktop or hostile-code readiness. The
checker below still reports only `configured_not_qualified` and does not inspect
or enforce this full semantic journey.

Hand the next agent concrete owned work: capability, allowed paths, prerequisites,
actual artifacts, failure cases, evidence location and real commands. State
remaining shared-owner gaps, current gates and rollout/rollback obligations.
Do not turn this checklist into another roadmap or reopen an already accepted
choice merely because a dated navigation document has fallen behind.

### Supported configuration contract

The first checker supports JavaScript/TypeScript projects with an exact
`pnpm@x.y.z` or `bun@x.y.z` package manager declaration, a committed native
lockfile and a default branch named `main`. Other stacks and branch layouts
remain **unsupported_stack_pending** until an owned, reviewed adapter is added.
The inventory audit conservatively includes new active owned repositories until
their classification is resolved; it cannot infer that a repository is
non-production from a missing package manifest. Archived repositories and
external forks remain outside this bootstrap route. They keep their existing
classification obligations.

1. Read the [engineering baseline](engineering-quality-standard.md),
   [tool catalog](development-tools.md) and immutable FMS before choosing tooling.
   Record owner-approved adoption in a repository-local architecture document
   and decision. Expose its one FMS profile from README and route AGENTS.md to
   this exact bootstrap anchor. If a CLAUDE.md is present, it routes through
   AGENTS.md or this guide; modern Claude Code can read AGENTS.md directly
   without a shim.
   An older repository opting in also records `"repositoryAdmission": 1` in its
   root package.json. Retain that explicit intent so the independent audit still
   detects removal of its whole caller.

2. Declare consumer-owned `architecture.source-dependencies`,
   `quality.source-coverage` and `quality.suppression-governance` config paths in
   root `foundation.config.yaml`. Source coverage binds the same source and
   suppression policies, the type-aware lint configuration and the scope,
   typed and full native script names. The retained coverage contract uses one
   `featureProfilePath` and real production `compilerProjects`. The separately
   reviewed coverage-v5 adapter instead binds the published topology and Stack
   configuration as described below; do not copy deprecated fields into v5.
   Use the owning Foundation configuration
   contracts and the consumer's exact released development-only Foundation/FMS
   package pins. Source coverage includes the actual modules, SDKs and features.
   Production compiler projects inherit strict, noUncheckedIndexedAccess and
   exactOptionalPropertyTypes, through local configs or Foundation's named
   base/node/bun strict presets. The explicitly reviewed `stack-toolchain@0.1.1`
   also supports its exact `presets/typescript/{base,node,bun}.json` inheritance
   and `./node_modules/stack-toolchain/presets/oxlint/type-aware.json` lint preset
   when the package is pinned only as a root development dependency. This is
   configuration recognition, not verification of installed dependency bytes
   or the execution of a native gate. Unknown releases and weakening overrides
   remain failures; additional toolchains require a reviewed adapter. The named
   release is the recognizer's supported configuration, not a latest-release
   claim or a prohibition on qualifying an immutable newer source cohort above.

   In coverage v5 a private, standalone application may set `skipLibCheck: true`
   directly in its own compiler project. Its directory must be a declared FMS
   application root and topology package root, separate from module roots.
   Name every local `extends` parent with its `.json` extension.
   Use local inputs, no inherited `files` or `include`, `noEmit: true`, no composite or declaration output and no
   package exports, `types` or `typings`. Strict source checks still apply.
   Keep shared bases, tooling, libraries and SDKs on full declaration checks.
   This option skips checks inside **all** declaration files including local
   ones. Keep owned contracts in checked TypeScript or a fully checked package.
   On dependency upgrades, compare a diagnostic run with `--skipLibCheck false`.
   Admission reads configuration only. Verify the actual compiler reports separately.

3. The profile identifies the immutable standard's ID, version, canonical path,
   content digest and nonzero source commit. Declare production, application and
   excluded roots; every real module's role and feature/layer mapping; extensions
   and deviations, including explicit empty arrays; architecture documentation;
   decision records; and exact deterministic enforcement commands. Follow the
   complete FMS conformance contract, including positive and negative topology
   fixtures. This configuration check does not inspect or certify the semantics
   of those fixtures or the feature implementation.

4. Keep `check` as the full native script route. It executes the real FMS gate,
   coverage scope and typed gates, strict compilation, native tests, complete
   Foundation check, assert-dev-only and assert-registry. Every declared FMS
   enforcement command must be reached by that route. Required pull-request CI
   executes the complete route, in one job or split across unconditional jobs
   with unconditional, acyclic and complete `needs` closures. Do not rely on
   path filters, conditions, continue-on-error, comments, command text inside
   echo, or exit-zero scripts. The static recognizer supports direct native
   commands joined by `&&` in package scripts. Workflow steps also permit
   newlines under an Ubuntu runner and GitHub's built-in bash/sh fail-fast
   shells. Custom shells, other runners, wrappers, arbitrary shell, changed
   working directories and reusable native gate jobs need a reviewed adapter.
   Package-manager shell overrides and execution-control environment overrides
   are rejected. Compiler help/version, dry-run/configuration probes and
   disabled checking never count as compilation.
   Repository-owned commands still require their native test and semantic review;
   recognizing a command does not establish what its implementation does.

5. From a reviewed central checkout, render the inputless canonical caller:

   ```sh
   node scripts/check-repository-admission.ts render REVIEWED_IMMUTABLE_CENTRAL_SHA
   ```

   Review its bytes and install them as
   `.github/workflows/repository-admission.yml`. The retained central revision
   must contain the reusable workflow and its defining-source implementation
   checkout, bound to `job.workflow_sha`. Never use `main`, supply a command,
   pass secrets or add a condition.
   The checker renders to stdout only; it does not write, commit, install or
   administer GitHub. Use a reviewed new destination if redirecting stdout.
   Also install the exact central identity caller through
   [commit identity onboarding](#commit-identity-onboarding). This checker
   requires the accepted alias-aware implementation
   `77a0f46cbfc7688cbabbe12ee819e50ba6f64234`. Both source roles retain the
   exact owner email and the two exact accepted names `iliya` and `Илия`.
   The checker rejects the canonical-only predecessor and the broader proposed
   account-association implementation. Read the publication and adoption
   boundary below before installing the caller. Public repositories also need
   the separate [identity event policy prerequisite](#public-repository-identity-event-policy)
   before the installed caller can provide live PR evidence.

6. Check the inert consumer configuration from the central checkout:

   ```sh
   node scripts/check-repository-admission.ts --root /path/to/consumer
   ```

   Missing foundation configuration or an entirely absent caller exits nonzero
   and links this guide. The checker reads bounded regular UTF-8 files only:
   at most 256 files and 4 MiB in total. Root `pnpm-lock.yaml` and `bun.lock`
   may use the remaining total budget. Other inputs are limited to 256 KiB
   each. Compiler inheritance and workflow/script graphs are bounded.
   Symlinks, malformed/aliased YAML,
   invalid UTF-8 and unsafe paths fail closed. It never installs dependencies,
   executes consumer commands, reads credentials or needs a secret.

7. Run the consumer's complete native gates and appropriate disposable positive
   and negative fixtures, then observe the exact hosted workflow and separately
   configure and verify required-check enforcement. Bootstrap installation does
   not protect its own first PR. GitHub community files do not automatically
   install callers, packages, FMS profiles, rulesets or required checks.

Success is deliberately **configured_not_qualified**. It proves the supported
configuration is present and wired at the inspected bytes. It does not prove
full FMS semantic conformance, installed package integrity, real source coverage,
Docs Protocol admission, executable-specification registration, hosted workflow
availability/success or remote required-check enforcement. Select the appropriate
Docs mode below; managed adoption follows its admission contract and owning
qualification ledgers. Do not fabricate a qualified repository record.

### Coverage v5 and the current Stack adapter

The bounded current adapter recognizes the exact development graphs below
with root Foundation schema 3 and quality source-coverage schema 5:

| Engineering Foundation | Feature Module Standard tooling | Stack Toolchain |
| ---------------------- | ------------------------------- | --------------- |
| `4.0.2`                | `0.4.3`                         | `0.3.1`         |
| `4.0.3`                | `0.4.4`                         | `0.4.0`         |
| `4.2.2`                | `0.4.3`                         | `0.3.1`         |
| `4.2.2`                | `0.4.3`                         | `0.5.0`         |
| `4.3.1`                | `0.4.14`                        | `0.6.0`         |
| `4.3.2`                | `0.4.15`                        | `0.6.0`         |
| `4.3.3`                | `0.4.16`                        | `0.6.0`         |
| `4.3.3`                | `0.4.16`                        | `0.7.0`         |

The Stack `0.7.0` artifact has separate
[published release evidence](https://github.com/agent-teams-ai/engineering-foundation/actions/runs/52083076012/attempts/1)
from source `0ff2e136560dedde2a86ec8da240be07bbf8fa86`. That producer evidence
does not qualify either template's installed graph or change its adoption profile.

The retained legacy configuration and reviewed Stack 0.1.1 contract remain
unchanged.
Unknown releases, mixed graphs and duplicate runtime declarations fail closed;
this recognition does not upgrade Central's own installed tooling.
Recognition does not prove package publication, installed-byte qualification
or production admission.

Coverage v5 names `topologyPath` and `toolchainConfigPath`. Its topology schema 1
contains explicit bounded root inventories and `derivedFrom` entries. Every
entry binds actual input bytes by exact SHA-256. The derived inputs must include
the selected coverage file and exactly one complete adopted FMS profile. The
checker reads those regular files through its existing bounded adapter; it
does not execute a consumer projector or introduce another FMS engine.
Both local and immutable-Git readers preserve every valid UTF-8 byte, including
a leading BOM, for the digest. JSON parsing alone retains the existing support
for one leading BOM; parsing must not silently normalize the bytes being bound.

The topology must retain the profile's production/application census and every
declared module's package and source roots. Exclusions cannot hide a declared
module or one of its source subtrees. Source-policy coverage remains mandatory.
Compiler projects come only from the selected Stack configuration's
`typecheck.projects`; an aggregate project can cover several modules. Each
selected project must declare explicit nonempty standalone inputs and preserve
strict checking without `noCheck`, library-check suppression or weakening
overrides. Reference-only roots do not become checked programs. Actual expanded
program membership and every maintained source remain the native Foundation
coverage gate's responsibility.

The full route must reach the selected public `stack-toolchain typecheck`
configuration, or public `stack-toolchain compile --project` for every selected
project. A default typecheck selects `toolchain.config.json`; a different config
requires the matching explicit `--config` argument. JSON output is supported;
help, probes, unrelated projects and arbitrary build wrappers cannot substitute
for this binding. Reference-graph builds remain useful separate build steps;
they do not by themselves prove checking of the selected standalone programs.
The type-aware preset and Stack lint config must match the coverage authority.
Foundation's direct `check`, `assert-dev-only` and `assert-registry` commands also
accept their supported explicit `--consumer .` form for this adapter.

Positive aggregate/project fixtures and rejecting graph, derivation, topology,
compiler and command-route fixtures accompany the source change. They establish
configuration behavior only. Publishing the adapter still requires the normal
source review, full native checks and hosted reusable-workflow qualification.
A consumer explicitly updates its immutable caller after that delivery; no
source change, fixture or local result silently changes an existing admission
runtime or its required-check enforcement.

### Accepted identity policy and runtime publication

The checker recognizes the exact alias-aware identity implementation accepted in
[central PR #386](https://github.com/agent-teams-ai/.github/pull/386), commit
`77a0f46cbfc7688cbabbe12ee819e50ba6f64234`. The shared caller template is
unchanged. The canonical owner name remains `iliya`, the sole added alias is
`Илия`, and both raw source roles require `iliyazelenkog@gmail.com`. Alternate
names, alternate emails and normalization are not admitted. This delivery does
not adopt the broader account-association proposal in PR #380 or its retained
source-bootstrap candidate in PR #383.

Existing immutable admission runtimes retain their earlier identity pin;
publishing this source does not upgrade their behavior or any consumer. A
rendered caller or `configured_not_qualified` result does not prove hosted
execution or required-check enforcement. Each consumer still needs an explicit
reviewed pin upgrade or first-installation bootstrap, its real hosted checks,
and an independently observed protection installation. Preserve active
requirements through their owning transition; do not substitute manual success
statuses, bypass or consumer policy overrides.

Admission runtime publication binds the reusable wrapper and checker in one
reviewed immutable revision. The wrapper checks out `job.workflow_repository`
at `job.workflow_sha`, so its central code and frozen dependency graph come from
the exact defining workflow selected by the consumer's immutable pin. Consumer
configuration remains inert. The regression witness checks this binding.
Earlier wrappers, including the literal `a33b2c4` checkout, remain unchanged at
their historical revisions and do not acquire this behavior automatically.
Source publication is separate from full-gate success, hosted qualification,
protected-source transition and consumer activation. Keep active requirements
intact while qualifying the successor. Consumers explicitly adopt the reviewed
wrapper revision and accepted identity caller and obtain their own hosted and
required-check evidence. Missing callers remain `incomplete` and fail closed;
no pending-identity exception makes them pass.

### Independent inventory backstop

The existing six-hour, read-only organization inventory audit also reads
immutable default-branch Git trees and bounded blobs for new repositories and
explicit older opt-ins, including the canonical pending registration scope. A
centrally registered repository remains mandatory by immutable repository ID
when its caller and package opt-in marker both disappear. It finds a wholly missing caller without requiring that
caller to have run. It reports configuration failures alongside inventory drift,
including unsupported stacks pending an adapter. It never executes consumer
files or modifies consumer policy, inventory or qualification records. A
successful snapshot remains configuration observation, not continuous
enforcement or hosted qualification.

The audit retains its dedicated `ORG_INVENTORY_READ_TOKEN`, stable two-pass
pagination, complete-private-visibility assertion and fail-closed transport
behavior. Its existing workflow supplies only that dedicated credential; never
substitute interactive user, ReviewRouter or Codex credentials. Inaccessible
repositories, truncated trees, unsafe blob modes, content identity mismatches or
movement during a configuration observation fail the audit. A local fixture
cannot establish that a real credential sees the complete private inventory.

## Admission contract

Ordinary documentation authoring uses the released
[portable Docs Protocol](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/reference/open-source-docs-protocol.md)
and the repository's own semantic checks. This does not remove applicable
bootstrap, identity or engineering requirements. Managed Cohort installation,
migration, promotion and restoration are separate opt-in operations. An existing managed
consumer changes its ordinary gate only through the qualified replacement and
explicit local adoption below; changing guidance alone does not retire its
installed caller or required check.

### Ordinary authoring and independent package versions

The inputless `.github/workflows/docs-protocol-authoring.yml` successor retains
the required result `docs-protocol / docs-protocol-check`. Its authenticated
registration uses the existing repository ID/name, active organization ownership,
profile path and required consumer role. The exact canonical caller is rendered
by `node scripts/verify-docs-consumer-gate.mjs render-portable-caller <source-sha>`.
The called workflow must be an immutable ancestor of the protected controller
default branch, with the same current workflow bytes. No consumer-controlled
workflow input or failed managed-check fallback selects this route.

The consumer pins one stable exact Docs development dependency and its native
pnpm lock. The trusted job installs that coordinate separately from consumer
configuration, with scripts and pnpm hooks disabled. It verifies the installed
SRI, cryptographic npm provenance, protected producer source and original release
attempt. A failed publishing attempt needs its real later successful
reconciliation; the original signed attempt remains unchanged. The successful
producer release job must execute the source-owned publish route ending in the
public Docs install/CLI/MCP E2E, with both stable public target packages present.
Fresh exact npm metadata must still expose the same artifact without deprecation.
This reuses Engineering Foundation's release qualification and withdrawal owner;
it creates no second version registry or expiring Actions-log requirement.

The current `RECOMMENDED` package coordinate is the setup default. Another exact
producer-qualified release may be used when its engines and inert profile are
compatible and the actual checks pass. Ordinary authoring needs no desired or
observed Cohort change, named managed canary, or managed generation migration.
The trusted released CLI validates the real repository with a complete catalog;
the separate non-OIDC job runs its existing `pnpm docs:protocol:check`. Invalid
metadata, unresolved references, incompatible profiles, missing producer proof
or failed native semantics keep the required result unsuccessful.

For an existing managed consumer, first qualify and install the complete
controller source replacement using the existing source/evidence owners. Keep
live v2 registration and all old readers unchanged during that code-only step.
Then review a local adoption against its fresh default branch: retain exact
managed records and receipts as historical evidence, retire their active caller
binding, prove that no effective managed recovery authority is active, and keep
the existing authoring and migration negative controls. Update assertions and
agent guidance to identify the current ordinary caller and any retained managed
test fixture honestly. Pin the qualified ordinary caller, execute the actual
native checks, and read back resulting-main checks and enforcement. Every
currently enforced required context remains required through replacement; any
existing enforcement gap needs its own explicit owner action and readback.

The admission observer verifies an exact current ordinary caller and all four
successful capability jobs independently of the historical managed snapshot.
It does not rewrite that snapshot or label it current managed qualification.
Future compatible Docs versions need their normal local pin/lock update and
actual checks, without a new fleet admission ceremony. Managed operations keep
their own lifecycle authority and the contract below.

### Managed Cohort operations

For explicit managed adoption, the repository owner must:

1. select the current `RECOMMENDED` Qualified Cohort from
   `governance/docs-qualified-cohorts.json`, never an independent npm tag;
2. add the Cohort's exact Docs Protocol and Foundation versions and refresh the
   root pnpm lockfile with lifecycle scripts disabled;
3. add a repository-owned strict profile, schema, owners, templates, and
   reachability rules;
4. expose the fixed `pnpm docs:protocol:check` gate and the common authoring
   commands documented by the protocol;
5. run consumer integration check, Plan, reviewed digest-bound apply, and
   post-apply check;
6. call the reusable `agent-teams-ai/.github/.github/workflows/docs-protocol-check.yml`
   workflow from an explicit repository workflow. Pin the central reusable
   workflow target to its own reviewed, nonzero 40-hex revision. The caller is
   inputless; the trusted central gate reads and validates the committed managed
   Cohort projection itself;
7. prove positive and negative profile/adoption fixtures in a disposable test
   project;
8. update `governance/docs-protocol-policy-v2.json` with the centrally admitted
   exact package version, profile path, caller workflow path, qualification
   evidence path, the nonzero consumer revision at which those three artifacts
   were observed, and the separate nonzero central reusable-workflow revision.

Canary admission is narrower: only immutable repository ID/name pairs declared
by the Cohort may consume `QUALIFIED` or `CANARY`, and the `CANARY` event binds their merge
revision, record/event digests, exact observed check context, and hosted run.
The remaining fleet waits for `RECOMMENDED`. During phased rollout, each
repository has separate `desired_cohort_id` and `observed_cohort_id`; this
allows fleet N and canary N+1 without a global package-version switch. Cohort
IDs are opaque unique identifiers: immutable registry append position and
explicit migration edges define order, so `stable10` may follow `stable9.1`
without renaming either record.

Before lifecycle promotion, run
`pnpm governance:cohorts:verify -- --cohort <exact-id>`. It verifies live npm
integrity, publication time, signatures after a real exact install, SLSA source commit/workflow/run, and the
reusable workflow revision-to-blob binding. It also opens the published Docs
tarball to verify the exact Foundation dependency and managed asset digests. For
the reusable gate, the recorded revision must be an ancestor of the live
protected default branch and its workflow blob must exactly equal the workflow
blob currently present there. Workflow evolution therefore requires a reviewed
successor check and ruleset cutover before the canonical blob changes; merely
matching expected command substrings is never qualification. For
CANARY evidence it resolves the exact repository identity, default-branch
ancestry, head revision, context, GitHub App integration, successful conclusion,
check-run ID, workflow run/path, hosted URL, and committed caller bytes.
The base-owned `pull_request_target` workflow runs this live verifier for every
new record or event without checking out or executing PR-head code. Bootstrap remains one reviewed PR;
an old consumer CLI cannot install its own successor.

Admission is complete only when the consumer checks and governance validation
both pass for the same revision. A package install, merged pull request, or green
generic CI run alone is not qualification. Required-check enforcement remains a
separate dated GitHub observation.

Existing bindings are evaluated separately from new selection. A
`SUPERSEDED` Cohort remains supported only before its exact `support_until`;
`SUPPORT_ENDED`, `SUSPENDED`, and `WITHDRAWN` fail closed. Lifecycle state is
never copied into the consumer projection, so append-only central events take
effect without rewriting consumer bytes.

Emergency `SUSPENDED`, `WITHDRAWN`, and support-termination events use only
base-owned deterministic history, so npm or GitHub outages cannot block
revocation. Positive promotion still requires fresh live package, provenance,
workflow, and canary-check evidence.
The dependency-free emergency validator permits only the registry and newly
added inert Cohort evidence. Renames, deletes, dependency files, workflows,
schemas, policy, and executable scripts are rejected before validation.

Admission is two-phase. An `admission_candidate` in `bootstrap_pending` may name
one eligible desired Cohort while observed state remains null, allowing its first
PR to run the trusted gate. It becomes `admitted` and `bound` only after the exact
successful required check is observed on the default-branch revision.
Hosted admission verification independently resolves the current default-branch
HEAD, exact check and workflow runs, caller bytes, and committed managed Cohort
projection. API, credential, or rate-limit failure fails the admission job.
Ordinary `pull_request` CI is deliberately secretless because it checks out and
executes PR-head code. A separate base-owned `pull_request_target` admission
check fetches only the exact allowlisted policy/exception JSON from the head SHA,
then validates it with default-branch code and schemas. It rejects forks,
renames, deletes, mixed executable/schema/dependency/Cohort changes, and missing
credentials before any credentialed verification. Public consumers use the
base-owned workflow's short-lived, read-only `github.token`; public GitHub API
data does not require a durable organization credential. Private consumers
require `DOCS_GOVERNANCE_READ_TOKEN`: a dedicated GitHub App installation token
or fine-grained token with repository metadata, Contents read, Actions read,
and Checks read permissions only. Missing or inaccessible private-repository
scope fails closed; no secret value is committed.

Before recommendation, only one organization-owned canary per desired Cohort
may be `rollout_pending`. Once that target reaches `RECOMMENDED`, multiple
consumers may select it with explicit upgrade edges from their observed Cohorts.
Independent desired Cohorts may progress concurrently, subject to each target's
eligibility and each repository's migration edge and live evidence.

A central suspension may temporarily coexist with fleet rows still
observing that Cohort; this is explicit remediation state, while consumer gates
fail closed.

`observed_default_branch_evidence` is the immutable admission snapshot, not a
copy of every later consumer HEAD. Trusted CI re-verifies that snapshot,
repository identity, ancestry and stable current default-branch HEAD for every
admitted consumer. For an exact policy-only PR, ADR-0008 also requires current
Docs success and execution proof for changed consumer rows; unchanged rows are
reported as `current_not_evaluated`. Other PR shapes and the daily/on-demand
fleet audit require current success for every consumer. Unrelated consumer
commits need no central JSON rewrite, and a failed current check is never
reported as success.

The temporary .github#338 Platform stable31 pending-source callback is retired
after Platform main `2c8cf54a1ed28d9ef299e999b4d0bab2cea5ba28` achieved
[Docs run 37121491053](https://github.com/agent-teams-ai/agent-teams-platform/actions/runs/37121491053)
with all four jobs successful. The
[inert failed-source receipt](../governance/evidence/docs-admission/platform-stable31-pending-source.json)
and pinned replay fixtures remain historical evidence. They grant no live
pending intent or inverse acceptance. Changed Platform rows and direct fleet
audits use ordinary strict current-source admission proof. Corresponding observed
policy binding was delivered separately in Central PR #354 before this cleanup.

## Existing exceptions

`craig-meeting-gateway` is an upstream external fork and is not modified by this
protocol. Review the exemption if the fork is detached, ownership changes, or
organization-specific documentation is added.

The active Docs exception `platform-private-required-checks-github-free` is retired:
Platform was observed public on 2026-10-19, so its private/GitHub Free rationale no
longer applies. The [dated evidence](../governance/evidence/docs-admission/platform-required-check-exception-retirement-20261019.md)
preserves the old authority coordinates and the remaining remote Docs enforcement
gap. The current v2 reference is null and the active Docs exception set is empty;
older security, Actions and executable-specification snapshot references remain
historical. Local and CI documentation checks remain mandatory. This retirement
neither installs a required-check rule nor certifies current consumer success.

## Inventory and drift

The current inventory projection and policy must contain exactly the same active
repository identities. The dated inventory remains unchanged when a later
owner-reviewed policy records a confirmed deletion: only a non-archived record
with the exact same repository ID and full name is omitted from the current
projection. Historical ledger and security checks still use the original
inventory. A missing policy row, a different ID or name, and an archived or
transferred lifecycle cannot suppress an inventory identity.

Dated ledger and security records keep their repository ID, name and active
state checked against the inventory. Their visibility claims (private-plan
ruleset unavailability, attachment visibility) compare exactly, except for one
reviewed list of historical divergences next to the check in
`scripts/governance-policy.mjs`. It currently holds only
`agent-teams-ai/agent-teams-platform` (ID `1319378484`), first observed public
in the 2026-10-19 Platform retirement evidence. Its earlier private claims may
differ only from a census dated on or after that observation. This is the only
relaxed cross-check; any other repository, a later claim or another visibility
still compares exactly. A live archived repository is represented by its exact
archived Docs tombstone, not by an active row.

A retirement must cite authoritative provider evidence, such as the exact
GitHub repository-deletion audit event. An inaccessible repository or HTTP 404
alone does not establish deletion. The live observer reports drift if a retired
identity still exists, or if an unregistered repository reuses its name. This projection
does not refresh the dated census, complete a pending registration, or grant
qualification. Source provenance, governance ownership, repository
lifecycle, docs role, and admission are separate fields. Archived, transferred,
and deleted repository IDs remain historical tombstones, including when a new
repository later reuses the same name. This catches omissions in a reviewed
snapshot. It is not a live organization-wide inheritance feature.

A scheduled live audit may be enabled only with a dedicated read-only
organization inventory credential. It must fail closed when the credential is
missing or the API is unavailable. ReviewRouter credentials, `CODEX_AUTH_JSON`,
and a maintainer's interactive `gh` token are forbidden for that automation.

Maintainers can perform a write-free stable two-pass observation with
`pnpm governance:inventory:observe`. Its JSON is review evidence, not an
automatic policy mutation.

## Bootstrap and enforcement still required

The first merge is a reviewed bootstrap because a newly introduced
`pull_request_target` workflow cannot protect the PR that introduces itself.
After that merge, maintainers must add both `trusted-validation` and
`trusted-admission-evidence` as required checks on the `.github` repository
ruleset, alongside the existing repository checks. Each trusted workflow runs on
every pull request and may return a successful no-op only outside its own exact
data mode: Cohort registry appends for the former, and admission policy/exception
updates for the latter. Requiring only `trusted-validation` would leave admission
updates checked only by its no-op path. Configure the ruleset to require branches to be
up to date before merge so a later concurrent append invalidates the earlier
result.

The permanent `trusted-cohort-authority-evolution-v8` context protects the
explicit current verifier inputs, including the required guard workflows,
reusable Docs workflow, imported recovery modules, both receipt verifiers,
schemas and the authority helper itself. Renames, modes, ancestor manifests,
installer controls and resolution shadows such as `scripts/node_modules/`
remain authority changes. Complete paginated metadata and Git trees, exact
same-repository revisions and a live current default-branch base are required
even for an ordinary no-op.

This verifier-authority guard permits root registry development dependencies to
evolve while all other manifest fields (including native CI commands and module
resolution), lock globals, Ajv/YAML manifest/importer bindings and the six complete
verifier package and snapshot records remain exact: `ajv@8.20.0`, `yaml@2.9.0`,
`fast-deep-equal@3.1.3`, `fast-uri@3.1.5`, `json-schema-traverse@1.0.0` and
`require-from-string@2.0.2`. Integrity and dependency edges are part of each
record. The base-owned helper executes using base dependencies; head manifest
and lock bytes are bounded, Git-identity-checked data in runner temporary
storage and are never installed or executed. This feature-local helper is
Central admission policy inside existing CI tooling, with no new module node,
manager or shared-library merge authority. Both helper and tests receive strict
compilation through `pnpm quality:typecheck` and the required `pnpm check`.
Package-edit acceptance does not grant source import admission. Governed tooling
still follows the allowed packages and dependency directions in
`docs/engineering-quality-source-policy.yaml`, enforced by `pnpm quality:boundaries`.

`trusted-validation` rejects mixed dependency/executable changes in Cohort data
mode. Its registry no-op runs before that allowlist; full append-only/live
verification and the dependency-free emergency route retain their existing
commands. Admission evidence verification retains its own data-mode allowlist.
Verifier, dependency-closure and installation-policy evolution still requires
owner-controlled delivery; unrelated dependencies can produce shared-resolution
churn that conservatively rejects. Ordinary CI changes outside protected paths
require technical review, including review of new credentials. The separate
`trusted-authority-evolution` check retains its global 32-file cap.

This S4 change requires one independently reviewed checkpoint and an
owner-controlled delivery exception bound to the exact reviewed head, because
the previous v8 and `trusted-validation` checks reject their own replacement.
Restore every required context after delivery. Keep strict/current-base
enforcement, separate owner identity rulesets, full native CI and independent
exact-head technical review. Agents receive no protection-administration
permissions; this patch alone makes no merge or deployment qualification claim.

For the historical clock repair in PR #327, the separately staged
`trusted-admission-clock-repair-v1` check accepts only its reviewed two-file
forward tuple. Qualify it on TEST and the refreshed live PR before temporarily
replacing the three rejecting authority contexts. Keep strict, identity, CI and
other required checks; use the owner merge guard, restore exact original
protection immediately, and verify full main CI. This check cannot authorize
its own installation, modification or a rollback.

For active managed installations, Renovate cannot change the Foundation/Docs
pair independently; it changes through a centrally qualified Cohort proposal
with an explicit upgrade or rollback edge. An explicitly adopted ordinary
authoring consumer may update its portable Docs pin and lock independently under
the producer and native-check contract above. Foundation adoption remains owned
by that repository's separate quality and architecture contracts.

Before any managed consumer rollout, publish and live-verify the first real Cohort,
append its lifecycle events, update each caller to the required exact inputs and
reviewed workflow revision, and record desired/observed admission evidence.
There is no organization write controller or continuous compliance claim in
this phase; lifecycle appends, consumer changes, and ruleset configuration
remain explicit maintainer operations.

## Commit identity onboarding

Future owned repositories and transfers use the supported central
[onboarding command](../scripts/onboard-commit-author-identity.mjs). Its only
sources of rules and caller bytes are the
[canonical identity policy](../governance/commit-author-identity.json),
[thin caller](../scripts/fixtures/commit-author-identity-caller.yml), and
[current trusted implementation](../.github/workflows/commit-author-identity-check.yml).
Central itself has a separately bootstrapped base-relative caller and is refused
by this route. No consumer copies policy or receives a second template.

For a public repository, complete the separate
[identity event policy prerequisite](#public-repository-identity-event-policy)
after installing the exact caller and before using a PR run as live evidence.
The onboarding command does not read or configure Actions event policies.

1. Prepare the accepted alias-aware caller from the matching reviewed checkout,
   subject to the [publication and adoption boundary](#accepted-identity-policy-and-runtime-publication):

   ```sh
   node scripts/onboard-commit-author-identity.mjs render --revision 77a0f46cbfc7688cbabbe12ee819e50ba6f64234
   ```

   Rendering only prints the exact fixture with its placeholder replaced. It
   makes no remote or local change and does not verify remote admission. If using
   shell redirection, redirect only to a reviewed **new** destination; the shell
   can otherwise overwrite an existing file. Review and bootstrap those bytes as
   `.github/workflows/commit-author-identity.yml` on the consumer's default branch
   before activating the required status. The command never commits, pushes,
   creates repositories, or opens/merges PRs. The first installation cannot
   protect its own bootstrap PR.

2. After reviewing the selected immutable implementation, inspect the write-free
   remote plan from the matching central checkout, using authorized `gh` access:

   ```sh
   node scripts/onboard-commit-author-identity.mjs --repo agent-teams-ai/NEW_REPOSITORY
   ```

   The JSON binds the repository ID, default branch, exact head, caller pin,
   existing ruleset IDs, and proposed changes. `--expected-head <reviewed-SHA>`
   also binds a dry-run to a previously reviewed head. Missing callers, moving or
   zero pins, symlinks/submodules, obsolete central authority, unknown permission
   values, or ambiguous/mismatched dedicated rules refuse administration.

3. The authenticated human owner `777genius` explicitly applies that reviewed plan:

   ```sh
   node scripts/onboard-commit-author-identity.mjs --repo agent-teams-ai/NEW_REPOSITORY --expected-head REVIEWED_DEFAULT_HEAD_SHA --apply
   ```

   `--expected-head` is mandatory for apply. Current remote central policy,
   template and workflow must byte-match unchanged regular Git files in this
   checkout. The installed default-head caller must exactly match the template
   and pin an accessible regular central workflow with the current trusted
   implementation bytes. Exact pins need a retained, accessible commit and the
   owning implementation's qualification. The earlier
   `6d843f3a2c3f616aa2f4b902a866b1ff1a18f9c6` qualification covers only its
   original canonical-name behavior; it does not qualify the alias-aware
   implementation. Recheck the selected revision's availability, byte compatibility and live admission
   evidence rather than switching to `main` or treating review as activation.

   Organization Actions PR creation/approval must already be explicitly false;
   the command never changes organization settings. It may send only repository
   `can_approve_pull_request_reviews=false`, preserving default workflow
   permissions and all unrelated fields, then create only the missing additive
   canonical dedicated rule. All visible rulesets, including parents, are
   paginated. A single exact inherited or repository rule is a no-op; competing or
   mismatched candidates are never overwritten, deleted, disabled or bypassed.
   Existing checks and protections remain intact. Repository identity, default
   head and configuration are rechecked before each write and afterward. Movement
   or uncertain transport stops with an explicit partial result when a write was
   attempted. Inspect actual state and a fresh dry-run before another explicit
   apply; there is no automatic retry or rollback of unknown effects.

4. Consumer security baseline adoption remains consumer-owned. Change it only if
   its existing gate rejects this exact `identity` job or pin. Keep caller defaults
   read-only and permit `statuses: write` only for that job. The shared reusable
   workflow declares its root permission for GitHub's nested permission contract.
   That caller/status contract was already live-qualified; new repositories need
   no replay of the entire shared suite merely to restate that proof.

5. Finish with the shared configuration audit:

   ```sh
   node scripts/audit-commit-author-identity.mjs
   ```

   Use authorized read-only `gh` access with visibility of the intended scope.
   The audit verifies callers, immutable implementation files, exact rules and
   explicit false Actions PR creation/approval at both scopes. Apply reports
   `configured_not_live_qualification`: configuration audit and actual GitHub
   TEST workflow/enforcement proof are separate evidence. Neither the workflow
   nor a green SHA status alone controls PR authorship or proves PR-specific
   merge eligibility. Preserve external human contributors and their metadata.

On GitHub Free, visible inherited organization rules and repository-specific
rules are distinct. An exact inherited rule may satisfy the configuration check,
but there is no promise of automatic organization inheritance. Where required
checks are unavailable because of a verified current plan-tier limitation,
report the plan-tier limitation; neither caller installation nor this command
proves remote enforcement. The additive rule never removes other required checks.

For owner-generated agent changes, use the
[fresh owner squash guard](../scripts/merge-owner-pr.mjs) with the repository,
PR, exact reviewed head, Conventional Commit subject and complete body-file
bytes/issue references. SHA statuses are shared between PRs and alone cannot
guarantee PR-specific UI merge safety. Never reopen or merge Bot staging PRs;
the only exception is a [verified Renovate PR](../GOVERNANCE.md#owner-generated-commits) in a listed repository;
external human PRs/authorship keep the contributor-preserving flow. Changesets
may push a generated version branch before disabled PR creation fails: the owner
opens its inspected PR with `gh` before a failed-run rerun/current-input attestation.
The final committer must be the exact ordinary owner identity or GitHub's
`web-flow` / `GitHub <noreply@github.com>` technical identity. Message verification
permits omitted terminal line endings as observed in GitHub squash responses;
interior text and all issue references must match the frozen body file.

### Public repository identity event policy

GitHub's [default public-repository event policy](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target#default-policy-for-pull_request_target)
can reject `pull_request_target` before any job starts. Installing the caller,
changing workflow token permissions or adding its required status does not
configure that policy. Check the provider's actual startup annotation and
effective policies; a `startup_failure` with no identity job is not a verifier
result. The current onboarding command and shared configuration audit do not
establish this event-policy prerequisite.

An authorized repository administrator uses **Settings → Actions → Policies**,
as described in [Control workflow execution](https://docs.github.com/en/actions/how-tos/administer/control-workflow-execution),
or the [repository Actions policies REST API](https://docs.github.com/en/rest/actions/policies?apiVersion=2026-03-10).
This is provider administration, not a policy file installed in the repository.
The API documents repository `Administration: write` permission even for listing
and reading these policies; an ordinary code-reading token is insufficient.

1. Read every page of
   `GET /repos/{owner}/{repo}/actions/policies?has_parents=true&per_page=100`
   and the applicable policy details. Retain actual policy IDs, repository
   identity, default head and canonical caller/pin with the observation. Include
   inherited organization and enterprise constraints before choosing any change.
2. Confirm that `.github/workflows/commit-author-identity.yml` on the default
   branch is the reviewed canonical caller for the admitted immutable metadata
   verifier. That verifier reads GitHub metadata and publishes the head-bound
   status; it does not check out or execute PR-head code. Scope the event allowance
   to that exact installed caller and `pull_request_target` only. Do not select
   all workflows, wildcard paths, an empty include list or future workflows.
3. Review a bounded repository-policy create or update against that complete
   observation. Preserve other policies, rules, actor restrictions, required
   checks and workflow permissions. If an existing matching policy is updated,
   retain its unrelated fields and rules. A restricting parent policy requires
   its existing owner's decision; do not weaken or bypass it locally.
4. Read back the actual policy ID, active enforcement, exact workflow path and
   effective event allowance with the inherited policy set. If the current
   effective policy already allows that exact caller and event, preserve it
   without a write and observe a real PR run. For an observed startup-policy
   rejection, retry only after the blocking prerequisite has actually changed.
   Inspect the actual identity job and canonical status on the exact PR head.
   A saved policy does not itself qualify the workflow or prove merge enforcement.

If the complete readback shows that a new repository policy is appropriate,
this is the bounded **create proposal** for
`POST /repos/{owner}/{repo}/actions/policies` with API version `2026-03-10`:

```json
{
  "name": "Trusted commit-author identity event",
  "enforcement": "active",
  "conditions": {
    "workflow_path": {
      "include": [".github/workflows/commit-author-identity.yml"],
      "exclude": []
    }
  },
  "rules": [
    {
      "type": "restrict_action_events",
      "parameters": {
        "allowed_events": ["pull_request_target"]
      }
    }
  ]
}
```

Do not use this single-rule create body to replace an existing policy wholesale.
Keep the canonical trigger, immutable pin and metadata-only verifier unchanged.
Missing administrator access leaves this prerequisite pending; rerunning the
workflow without a policy change does not resolve the provider rejection.
