# Agent Teams

Agent Teams builds infrastructure for reliable teams of software agents:
portable runtimes, durable orchestration, typed contracts, and local or hosted
operation.

The architecture emphasizes explicit ownership, Clean Architecture, strategic
and tactical DDD where domain complexity warrants it, and replaceable
infrastructure adapters.

<!-- Recheck repository links when ownership, names or repository topology changes. -->

## Find your starting point

[Current plans and ownership](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/ecosystem-vision.md#where-to-resume-work) · [Contributor guide](https://github.com/agent-teams-ai/.github/blob/main/docs/README.md) · [Competitor studies](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/competitors/README.md)

Follow a task from the client to the Orchestrator, which coordinates work and
delegates technical execution to Runtime. Platform adds managed services.
Self-hosted operation keeps its own authority. Check each project's README for
what is available today.

### Agent Teams product and execution

| What you want to understand | Repository |
| --- | --- |
| Product clients, shared UI and target selection | [Agent Teams Frontend](https://github.com/agent-teams-ai/agent-teams-frontend) · [Workspace status and qualification](https://github.com/agent-teams-ai/agent-teams-frontend/blob/main/README.md) |
| Agent collaboration, teams, tasks and runs; independent headless use | [Agent Teams Orchestrator](https://github.com/agent-teams-ai/agent-teams-orchestrator) · [implementation readiness gates](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/main/docs/architecture/implementation-readiness-gates.md) |
| Provider-neutral agent execution, custody and containment | [Agent Runtime](https://github.com/agent-teams-ai/agent-runtime) |
| Commercial SaaS and managed-service composition | [Agent Teams Platform](https://github.com/agent-teams-ai/agent-teams-platform) · [deployment profile status and evidence](https://github.com/agent-teams-ai/agent-teams-platform/blob/main/architecture/deployment-profiles/deployment-profiles.yaml) |

The planned open product entrypoint will present supported installation,
downloads, compatible releases and upgrade instructions. Users should not
need to assemble an application by choosing versions from the repositories
above. The physical product repository arrangement is still a
[design decision](https://github.com/agent-teams-ai/agent-teams-management/blob/main/docs/research/management-reuse-plan.md#product-repository-placement-and-user-entrypoint--2026-12-03).

### Independently reusable foundations

Use only the capabilities you need; adopting a library does not require the
complete Agent Teams product.

| Capability | Owner |
| --- | --- |
| Common administration, membership and scoped grants | [Management](https://github.com/agent-teams-ai/agent-teams-management) |
| Neutral accessible UI and interaction primitives | [UI Foundation](https://github.com/agent-teams-ai/ui-foundation) |
| Authentication and account integration | [Identity](https://github.com/agent-teams-ai/identity) |
| Module composition | [Get Modular](https://github.com/agent-teams-ai/get-modular) |
| Extension artifacts and installation trust | [Extension Foundation](https://github.com/agent-teams-ai/extension-foundation) |
| Live module replacement | [Live Module Updates](https://github.com/agent-teams-ai/live-module-updates) |
| Offline synchronization | [Sync Foundation](https://github.com/agent-teams-ai/sync-foundation) |
| Neutral application mechanisms | [Application Primitives](https://github.com/agent-teams-ai/application-primitives) |

### Services, integrations and experiments

| Area | Where to look |
| --- | --- |
| Account access and inference | [Account Gateway](https://github.com/agent-teams-ai/account-gateway) integrates [Sub2API Standalone](https://github.com/agent-teams-ai/sub2api-standalone). See [Gateway native qualification](https://github.com/agent-teams-ai/account-gateway/blob/main/docs/reference/native-account-qualification.md) and [verified Standalone installation](https://github.com/agent-teams-ai/sub2api-standalone/blob/main/docs/standalone-installation.md). |
| Provider integrations | [Old provider implementations](https://github.com/agent-teams-ai/old-provider-implementations) is the source workspace for provider adapters and session contracts. See its [verification and publication scope](https://github.com/agent-teams-ai/old-provider-implementations/blob/bootstrap/AGENTS.md). |
| Process ownership | [Custody Keeper](https://github.com/agent-teams-ai/custody-keeper) holds native process experiments. Check the development pause before planning work. |
| Payments and community token | [Payments SDK](https://github.com/agent-teams-ai/payments-sdk) provides payment mechanisms. [Agent Teams Token](https://github.com/agent-teams-ai/agent-teams-token) is a separate governance and transparency project. |
| Review and evaluation | [OpenCodeReview](https://github.com/agent-teams-ai/open-code-review) maintains the review CLI. [Task Verification](https://github.com/agent-teams-ai/task-verification#current-milestone) studies acceptance criteria experimentally. Start with its current work routes. |

### Engineering and contributions

- Start a TypeScript project with the [backend and library template](https://github.com/agent-teams-ai/typescript-backend-template) or [frontend template](https://github.com/agent-teams-ai/typescript-frontend-template). Follow the [starter guide](https://github.com/agent-teams-ai/.github/blob/main/docs/development/maintained-typescript-starter.md) for setup and updates.
- [Node or Bun](https://github.com/agent-teams-ai/node-or-bun) provides portable command execution.

- [Architecture and ecosystem ownership map](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/ecosystem-vision.md): canonical cross-repository responsibility and dependency direction.
- [Engineering Foundation](https://github.com/agent-teams-ai/engineering-foundation): development tooling, documentation and engineering validation.
- [Engineering Research](https://github.com/agent-teams-ai/engineering-research): source-backed comparisons, research and decision evidence.
- [Agent Architecture Standard](https://github.com/agent-teams-ai/agent-architecture-standard): independent architectural specification.

For a library contribution, start with its own README and owner instructions.
For a cross-product change, use the ecosystem map to locate the authoritative
owner. Keep product and library issues linked rather than maintaining duplicate
reports. [Browse all repositories](https://github.com/orgs/agent-teams-ai/repositories).
