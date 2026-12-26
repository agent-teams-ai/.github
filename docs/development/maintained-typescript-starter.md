# Maintained TypeScript repository starter

This guide owns the maintenance and adoption route for the
[TypeScript backend template](https://github.com/agent-teams-ai/typescript-backend-template),
formerly `typescript-foundation-template`. Older links below keep the former name and
still redirect. Web, desktop and mobile applications start from the separate
[TypeScript frontend template](https://github.com/agent-teams-ai/typescript-frontend-template), which owns its
[bootstrap route](https://github.com/agent-teams-ai/typescript-frontend-template/blob/main/BOOTSTRAP.md).
The starter is a
maintained consumer of shared engineering tools and a reusable Library-profile
example. The [language-neutral seed](../../templates/agent-teams-repository/README.md)
continues to serve repositories with other languages or a different foundation.

**Historical snapshot, 2026-12-12 (Europe/Kyiv):** the public repository
exists with GitHub ID `1493257728`, and the provider reported `is_template: true`
at 01:19:41 UTC. GitHub's template action is enabled. The installed engineering
and commit-identity callers are recorded in
[PR #3](https://github.com/agent-teams-ai/typescript-foundation-template/pull/3).
The complete [post-merge Node 24/26 CI](https://github.com/agent-teams-ai/typescript-foundation-template/actions/runs/48909190113)
passed at `bc9feab857e1f03baff316695ae4f3010920080e`, and the separate
[engineering inspection](https://github.com/agent-teams-ai/typescript-foundation-template/actions/runs/48909190494)
reported `configured_not_qualified` with no issues. At that checkpoint, managed Docs admission,
identity administration, required-check enforcement and publication/adoption of
the Foundation scaffold correction remained pending. This dated observation is
retained as historical evidence; it is not a live status feed.

**Successor checkpoint, 12 December 2026:**
[Foundation #545](https://github.com/agent-teams-ai/engineering-foundation/pull/545)
released the public Foundation 4.3.3 / FMS 0.4.16 correction.
[Template #5](https://github.com/agent-teams-ai/typescript-foundation-template/pull/5)
adopted that published pair at `e1493dd9aa41fd678daf0be7ca15e6a537cc3db5`;
its [post-merge Node 24/26 CI](https://github.com/agent-teams-ai/typescript-foundation-template/actions/runs/48931331227)
passed the complete source, packed-consumer, rejecting-control and renamed-copy
route. [Template #4](https://github.com/agent-teams-ai/typescript-foundation-template/pull/4)
already bounded architecture rewriting and guarded managed input.
[Template #6](https://github.com/agent-teams-ai/typescript-foundation-template/pull/6)
then added public native Docs Plan/Apply for the portable copy, preserving the
source ADR index and that guard. Its [exact-head Node 24/26 run](https://github.com/agent-teams-ai/typescript-foundation-template/actions/runs/48933792745)
passed, and it merged at `91a75ad997008478355255958a745a7ff3f30049`.
The separate [resulting-main Node 24/26 CI](https://github.com/agent-teams-ai/typescript-foundation-template/actions/runs/48934127457)
then passed the complete route, including 14/14 tests with zero skips, and
[engineering inspection](https://github.com/agent-teams-ai/typescript-foundation-template/actions/runs/48934127744)
passed on that same merge SHA.
Identity also [executed successfully](https://github.com/agent-teams-ai/typescript-foundation-template/actions/runs/48933819491/job/150502232595).
The earlier publication/adoption and identity-startup blockers are closed.

At that checkpoint, the [registration supplement](../../governance/repository-registration-supplements.json)
recorded the actual pre-merge Draft #6 snapshot as `pending_classification`.
Central [#601](https://github.com/agent-teams-ai/.github/pull/601) and
[#602](https://github.com/agent-teams-ai/.github/pull/602) published and qualified
`docs-2026-12-12-typescript-starter-v3`; the protected registry at
`20ad08e28eefd7f737a5946d943accd8130f5890` makes it selectable for the declared
template identity. Complete census/handoff, native managed adoption,
managed-source copy qualification and hosted admission were still pending then.

**Delivered checkpoint, 13 December 2026:** [Template #7](https://github.com/agent-teams-ai/typescript-foundation-template/pull/7)
merged as `8527179c373237981e805ab771e22079809329f6`. Its resulting-main
[Node 24/26 CI](https://github.com/agent-teams-ai/typescript-foundation-template/actions/runs/49052702545/attempts/1)
passed the source, installed-consumer and managed-source copy checks;
all four roles of [managed Docs](https://github.com/agent-teams-ai/typescript-foundation-template/actions/runs/49052702813/attempts/1)
also passed. [Central #611](https://github.com/agent-teams-ai/.github/pull/611)
then recorded that exact source as `admitted/bound` in the
[accepted policy](https://github.com/agent-teams-ai/.github/blob/36b1c64d235cfe5a1e9b3474dc35aed63e9b1611/governance/docs-protocol-policy-v2.json).
These results do not establish administrative completion: use the existing
[additive administration route](typescript-starter-managed-onboarding.md#5-additive-required-check-administration)
and actual settings readbacks for identity, Actions permissions and required checks.

## Start with the owning records

Read the [repository bootstrap](../repository-admission.md#new-repository-bootstrap),
[engineering standard](../engineering-quality-standard.md),
[tool catalog](../development-tools.md) and
[technology selection route](../technology-stack.md#how-agents-choose-a-version).
The template applies those rules to a concrete TypeScript consumer; it does not
replace repository admission or the immutable Feature Module Standard (FMS).

The starter's maintained reading order is `AGENTS.md`, `README.md`,
`BOOTSTRAP.md`, `docs/README.md`, then the owner document and current plan linked
there. Its initial owner document is `docs/owners/starter.md`; its current
delivery plan is `IMPLEMENTATION_PLAN.md`. The bootstrap record owns local
applicability and adaptation instructions. The plan owns remaining work and
blockers. Qualification links identify executed results. Follow the
[documentation model](../architecture/documentation-model-and-agent-context.md)
instead of creating another status ledger in this guide.

The starter example uses the
[Universal SDK Library profile](../universal-sdk-standard.md): an independently
usable contract package, portable feature behavior, replaceable storage adapters
and an optional Get Modular (GM) composition adapter. Application ports express
semantic operations; infrastructure and module-framework types stay at their
actual adapters. The Host selects the implementation and owns resource lifetime.
The static, cooperative live-update and private author profiles have distinct
qualification contracts. They do not establish browser, Desktop, untrusted
extension or production database qualification.

## Ownership and update obligations

The organization repository owns canonical policy and this navigation. Shared
component owners own their released contracts, tooling and qualification. The
template maintainer owns its coherent installed graph, examples, documentation,
CI and readiness claims. A project created from the template owns its own
adoption, product architecture and subsequent changes.

A change to an adopted shared component or an applicable rule must include a
template impact review in that producer's existing delivery record. Link the
bounded template adoption change when work is required, or record a concrete
no-impact reason. The template maintainer keeps the affected work visible in
its existing plan until qualification is complete. This obligation follows the
[existing synchronization route](../technology-stack.md#repository-synchronization);
it does not assign unrelated consumer migrations.

| Change owner or input | Review trigger | Template work and evidence |
| --- | --- | --- |
| [Engineering Foundation](https://github.com/agent-teams-ai/engineering-foundation) | Capability/configuration contracts, source or coverage semantics, scaffold recipes, recovery behavior, package exports or consumer adoption guidance | Update applicable configuration and real source selection and run the affected public CLI. Rejecting controls and scaffold Plan/Apply/recovery behavior are qualified by Foundation, not repeated in the templates. Keep Foundation development-only. Report reusable defects to Foundation instead of copying a local engine. |
| [FMS](../architecture/feature-module-standard/README.md) and its Foundation tooling | A published immutable standard successor, checker change, visibility or composition rule | Distinguish a tooling upgrade from adoption of a standard version. Review the local profile, exact standard digest and real feature/source roles. The released FMS package owns the profile reader and its private-child and republication refusal tests. Never rewrite a published standard or silently adopt its successor. |
| [Stack Toolchain](../development-tools.md#stack-toolchain) | Compiler, lint, format, build, native payload, engine or peer changes | Update the exact compatible graph and native lock; verify strict source/test coverage and the effective embedded compiler closure. Run the actual selected tools and supported runtime profiles. |
| [Docs Protocol and authoring tools](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/reference/open-source-docs-protocol.md) | Profile/schema, authoring assets, CLI, producer contract or trusted caller changes | Reconcile the consumer-owned profile and agent route through the owning authoring procedure; run the complete documentation gate. Preserve the applicable central authorization and immutable caller rules. An ordinary package update cannot change trusted authority. |
| [Get Modular](https://github.com/agent-teams-ai/get-modular#packages) | Public contracts, descriptors, assembly, resources, conformance or compatible peers | Qualify the optional adapter and actual Host through public installed exports, invalid wiring and owned/borrowed lifetime behavior. Retain independent contract-only and non-GM feature consumption. |
| [Live Module Updates](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/agent-module-reference.md) | Changes to an adopted update operation, preparation/authority boundary, compatibility, recovery or supported runtime tuple | Requalify the selected live example against its exact published cohort: useful B, retained in-flight A, refusal and resource release. Keep state, grants and pending work with their existing owners; do not imply unsupported Host or deployment profiles. |
| [Extension Foundation](https://github.com/agent-teams-ai/extension-foundation/blob/main/packages/README.md) | Changes to an adopted author kit, semantic contract, installed artifact/contribution path or project integration profile | Refresh the coherent retained kit, provenance and affected source; run its actual independent author and installed/project lifecycle qualification. Keep qualification-only tooling out of production contracts and do not infer public SPI or production Host admission from a private fixture. |
| [node-or-bun](../development-tools.md#node-or-bun-process-execution) | Executor/adapter contract, supported runtime, capture, cancellation or cleanup semantics | Select the runtime adapter explicitly and qualify the template's actual finite commands and applicable failure cases. Reuse the shared mechanism; develop reusable gaps at its owner. |
| [Central CI and repository policy](../ci-cd-practices.md) | Reusable workflow implementation, canonical caller, action/runtime pins, security or required-check changes | Update only through the existing reviewed delivery route; verify exact callers and real native jobs. Read back remote enforcement separately from checked-in configuration. |
| [Engineering standards and agent guidance](../engineering-quality-standard.md) | Applicable engineering, SDK, documentation, source-language or live-update guidance | Update local navigation, the affected example/profile and meaningful qualification. Preserve accepted owner decisions and route incompatible requirements to their existing owners. |

Producers link to this guide and the template's maintained bootstrap route from
their existing consumer/release guidance when the template is affected. Keep
current guidance links on the owning default branch; use immutable revisions for
executed evidence. Repair known incoming links when moving an owning document.

## Select a published baseline and prove its installed graph

At each baseline refresh, discover the newest published eligible releases from
the actual owners and registry, review compatibility, and select one exact
coherent set. Apply the existing stable-channel and failure-recording rules in
the [technology catalog](../technology-stack.md). A catalog observation is not a
version ceiling, and a moving `latest` tag is not a reproducible dependency pin.

The template's manifests, package-manager catalog if used, native lockfile,
runtime pins and immutable CI caller/action refs own its actual versions. Do
not copy their values into another maintained version matrix. Update coupled
packages and their peer requirements together. Regenerate the lock with the
selected package manager; do not edit resolved dependency or integrity fields
by hand.

Qualification must use a clean checkout and the selected native package-manager
route, with a frozen install for the committed graph. Inspect the physical
installed roots, public exports, compatible peers, native platform payloads and
effective compiler dependencies. A current root TypeScript version does not
upgrade a tool's private parser or embedded compiler. A workspace alias, borrowed
`node_modules`, partial install or source-only pass cannot stand in for this
installed-graph evidence. Follow the selected
[Node compatibility profiles](../node-runtime-compatibility.md) and claim only
runtime/OS combinations that actually ran.

An immutable reviewed source candidate may be built and packed for isolated
qualification under the existing
[artifact discovery route](../repository-admission.md#discover-artifacts-and-record-readiness).
Record its source, archive and dependency identities as a candidate. The
starter's actual baseline must adopt a released artifact and repeat the public
frozen-install and affected consumer checks. Template #5 completed that route
for the published scaffold correction above; future producer changes require
their own adoption evidence. Preserve earlier failed
transactions, source receipts and failure evidence with their original inputs;
use the owning recovery route before changing an interrupted transaction's
version or authority.

## Prove the reusable example and a renamed project

The starter's own declared commands and native CI are the executable authority.
Keep changed/fast checks as editing feedback and the complete delivery gate as
the final check. Preserve applicable strict TypeScript, source boundaries, full
FMS, quality coverage, suppression, dependency, documentation and SDK checks.
Do not replace them with a configuration probe or a template-specific checker.

The [SDK standard](../universal-sdk-standard.md) requires evidence from the
artifact a consumer receives. Pack the example packages and install them into
independent temporary consumers outside the workspace. Prove the three initial
claims through public package roots:

1. The contract package is usable without the feature implementation, GM or
   Foundation runtime dependencies.
2. The ordinary feature is usable without GM or Node-specific infrastructure
   entering its portable entrypoint. The same semantic port governs the
   selected adapters and meaningful refusal behavior.
3. The optional GM adapter composes the feature in a real Host with explicit
   compatible peers, borrowed inputs and resource ownership. Its success does
   not substitute for the independent consumers above.

The copy/rename check clones the template, renames the clone in place and runs
its complete check. The template's `scripts/rename-project.sh <name> <@scope>`
replaces the example project name and package scope, regenerates the native
lock and the quality source topology, and formats the changed sources. It
requires a clean checkout. The clone must then resolve its own packages and pass
the full gate, including its packed consumers, without original checkout paths,
workspace fallback or inherited credentials.

The script leaves managed Docs files byte-identical, and a renamed clone claims
no managed admission. A real new project unbinds them by hand, because no detach
command exists:

1. Delete `architecture/foundation/docs-consumer-integration.json`,
   `architecture/foundation/docs-protocol-managed-state.json`,
   `architecture/foundation/docs-protocol-qualification.json` and the managed
   caller `.github/workflows/docs-protocol.yml`.
2. Delete the template's retained onboarding evidence under
   `plans/managed-docs-*`.
3. Remove the `@agent-teams/docs-protocol-agent-teams` development dependency,
   when the template declares it, and regenerate the lock.
4. Keep the authoring profile, skill and agent route as the new project's own
   portable Docs configuration, and review their project and owner identifiers.

Managed admission for the new repository is a separate
[onboarding](typescript-starter-managed-onboarding.md) with its own identity.

Saved scaffold Plans, transaction journals, authorizations and receipts describe
their original repository and inputs. Preserve historical provenance where
useful, but do not replay them or rename their identities as new execution
evidence. A new project initializes its own applicable authority and completes
[registration](../repository-registration.md), Docs applicability, commit identity
and required-check setup through the existing
[bootstrap](../repository-admission.md#new-repository-bootstrap).

Bind the result to the exact source commit, packed artifact identity, installed
graph, command and runtime/OS. Retain a clear record of pending, failed or
unsupported work. Queued, cancelled, skipped or missing checks do not establish
qualification. Read back the remote repository and template setting before
advertising the GitHub template action as available.

## Deliver and maintain one coherent update

1. Identify the changed producer contract and affected starter behavior. Reuse
   its current release evidence and the template's existing applicability record.
2. Prepare the bounded adoption change in the template: exact dependencies and
   lock, affected configuration/example, agent instructions and owner guidance.
   Fix reusable mechanism defects at the shared owner within assigned scope.
3. Run all required delivery gates, including the clean installed graph, packed
   consumers and the [copy/rename proof](#prove-the-reusable-example-and-a-renamed-project)
   in a renamed clone. Preserve required native CI and current head/source
   binding.
4. Review the result under the repository's existing governance. Link the exact
   completed template result from the producer delivery record. A pending
   release, authority transition or target qualification stays a named blocker
   with its actual owner and next gate.
5. Update the starter's current readiness and adaptation guidance, retaining
   historical evidence. Projects copied earlier review and adopt the change in
   their own repositories; template maintenance does not rewrite them.

Use the [shared Renovate preset](../../renovate-config.json) where adopted and
the existing [security-update owner](../../GOVERNANCE.md). Respect reserved
Foundation/managed Docs update paths; a configured preset does not mean those
updates run automatically. This guide introduces no additional version catalog,
checker, update service, review bot or automatic approval mechanism.

## Keep readiness claims separate

Source/API compatibility says that the selected code and contracts fit together.
Native installed-consumer qualification proves only the behavior, artifact and
target that were exercised. Remote publication and required-check enforcement
need their own observed repository state. None of those establishes a consuming
product's business, authorization, durability, deployment or compatibility gates.

Select additional profiles when a real project requires them. PostgreSQL
persistence follows the [MikroORM adapter policy](../backend-stack.md#orm-first-persistence-and-direct-driver-exceptions)
with its own transaction, concurrency, isolation and recovery qualification.
Sync, extension installation, live replacement and browser/Desktop execution
follow their [existing mechanism and product owners](../architecture/ecosystem-vision.md#ecosystem-ownership-map).
The starter's applicability record keeps those requirements visible without
installing unused runtimes or creating parallel state, lifecycle or update
owners. Full preparation and honest pending states precede the corresponding
product implementation and claims.
