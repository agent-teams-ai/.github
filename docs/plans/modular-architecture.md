# Modular architecture adoption map

## Current execution

**Outcome.** An application author can install a module, change its provider,
accept a local extension, and run the same use case through the declared
contracts. A supported live Host can move new work to another implementation
without losing admitted work, user data or the ability to recover.

**Scope.** The current increment covers open-source libraries and independent,
purpose-built TEST projects. Use synthetic authors, applications, identities,
permissions and data. A successful example qualifies only the exercised
configuration. Product onboarding and marketplace operations remain separate.
These plans do not change accepted decisions or repository admission rules.

**Baseline.** Start with [the organization baseline](https://github.com/agent-teams-ai/.github/tree/279e401def9aba5e47577b657f382ea12b3860df),
the [ecosystem vision](../architecture/ecosystem-vision.md),
[evolution readiness](../architecture/evolution-readiness.md) and
[existing evolution delivery plan](../architecture/evolution-library-delivery-plan.md).
Each linked owner plan identifies its own source revision, public inputs,
existing capabilities and candidates. Resolve the current revision before
using a previous result. A proposal cannot establish that an export exists.

**Already available.** Reuse the maintained composition standard, native
Effect adapter, cooperative update operation, Kit owner descriptors, Host
admission and the frontend starter. Their availability in isolation does not
prove this combination. Extend the closest existing synthetic fixture rather
than maintaining a second implementation of the same mechanism.

**Next increments.** Qualify the static module workflow and local plugin
authoring independently. Connect the first installed command when their
contracts are available. Then exercise an actual independent view, scope
isolation, live transitions and recovery where supported. Engineering checks
can proceed against their own fixtures. Only the steps consuming a missing
artifact wait for it.

**Acceptance and stop.** Use the [integrated TEST procedure](modular-integration.md)
for behavior crossing repositories. Stop each increment at its observable
positive result, the corresponding refusal and verified cleanup. Only claim
the full combination after the same installed set completes the joined path.
Use the owners' required checks for their exact code and targets. This map
does not add a second release gate.

For a combined recommendation, use the
[five adoption outcomes](modular-integration.md#decide-readiness-for-broad-adoption).
Keep the installed package selection, observed limits and remaining work
with the existing qualification evidence.

## Where to work

| Need | Maintained plan | What that owner supplies |
| --- | --- | --- |
| Add a feature or switch a provider | [Get Modular](https://github.com/agent-teams-ai/get-modular/blob/main/docs/plans/modular-adoption.md) | Module contracts, graph, composition, observation, resource scopes, Effect adapter, tooling and migration |
| Replace a compatible implementation during operation | [Live Module Updates](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/plans/modular-live-adoption.md) | Preparation, publication, generation retention and the supported reconciliation contract |
| Build an application plugin or an extension on top | [Extension Foundation authoring](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/plans/plugin-authoring.md) | Core descriptors, Kit packages, supported author workflow, local admission, grants and contribution semantics |
| Verify installed interactions across applications | [Extension Foundation integration](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/plans/plugin-integration.md) | Host dispatch, installed runtime identity, views and constrained plugin effects |
| Build the editor and its platform adapters | [Frontend template](https://github.com/agent-teams-ai/typescript-frontend-template/blob/main/docs/plans/modular-frontend.md) | Document state, UI scopes, renderers, platform selection and starter upgrades |
| Enforce source and configuration rules | [Engineering Foundation](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/plans/modularity-checks.md) | Reusable source facts, coverage limits, profile checks and rejection fixtures |

Use the organization [Feature Module Standard](../architecture/feature-module-standard/README.md)
for repository-wide structure. Get Modular owns the [Consumer Module Standard](https://github.com/agent-teams-ai/get-modular/blob/main/docs/architecture/common-assembly.md#consumer-module-standard)
for module composition. The adopter owns its exact pin and the evidence for
it. Engineering Foundation enforces declared checks. Extension Foundation
decides which installed behavior a Host may admit. Use the full names of
these two foundations when assigning responsibility.

## Decisions for a new feature

| Question | Default | Change the design when |
| --- | --- | --- |
| What is independently replaceable? | Keep helpers in the feature. Design a stable operation for an independently useful capability. | Another implementation or consumer can preserve the operation's meaning. Bind a provider at composition. |
| Who owns the value? | One writer and read-only facts. Send commands to that owner. | A workflow touches multiple owners. Place coordination in their common composition or an explicit bridge. |
| Is notification needed? | Read the current value or call the responsible port. | State changes require scoped observation, or several independent receivers must see every occurrence. Qualify the latter as a separate contract. |
| How does an extension participate? | The extension point owner declares one purpose, input, result and error policy. | A dynamic contributor needs Host admission and generation-bound lifetime. Explicit replacement needs the reviewer's authorized choice. |
| Which executor owns cleanup? | A simple root can use Promise and explicit resources. | Typed failure, interruption, Layer acquisition or structured concurrency warrant the native Effect adapter. Qualify that execution path. |
| Can it change while running? | Make replacement possible at assembly even when runtime update is unsupported. | A qualified Host can authorize, prepare, switch and settle the whole affected boundary. Keep one lifetime owner. |

## How the boundaries fit

A feature declares public input and output through its owner's contract.
Its application code names the small port it needs. Composition supplies
the matching implementation. A backend, a browser and a desktop application
may share the contract while using different identity, storage, transport and
rendering adapters. Avoid exposing executors, database handles or registries
to consumers.

A trusted application installs its built-ins through an explicit route.
An independent plugin imports the published descriptors it needs. Kit verifies
the owner inputs and builds the artifact. The Host validates it, resolves
dependencies and permission, and binds the admitted operation to the local
capability. A valid manifest alone confers no authority. Each protected effect
has an owner that checks the applicable subject, scope and current authority.

Get Modular assembles the selected implementation. LMU switches the
qualified generation. A Host requesting that switch remains responsible for
who may act, what bytes were reviewed, data compatibility and recovery. It
does not need a second update engine. Static composition and passive setup
need no generation manager. For revoking dynamic instances, assess the
[optional lifecycle kernel](https://github.com/agent-teams-ai/get-modular/blob/main/packages/lifecycle-kernel/README.md)
only where its leases have a distinct owner and purpose.

## Maintain the map

- Change contract semantics, examples and rejecting checks in their owning
  repository. Update only affected consumers and the shared witness if the
  cross-repository result changes.
- Use the [documentation model](../architecture/documentation-model-and-agent-context.md)
  for active plans. Keep planning history and qualification evidence under
  their original owners. This index routes work and does not track CI state.
- For each blocked handoff, identify the missing public input, owner, expected
  behavior and first failing case. An unrelated owner can continue against a
  previously proven set with its limitation recorded.
- Follow the [engineering quality standard](../engineering-quality-standard.md)
  and [delivery practices](../ci-cd-practices.md). Reuse existing checks on
  unchanged inputs. Do not introduce platform infrastructure just to
  demonstrate a local authoring feature.
