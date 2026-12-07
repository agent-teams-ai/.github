# Agent Teams

Agent Teams builds infrastructure for reliable teams of software agents:
portable runtimes, durable orchestration, typed contracts, and local or hosted
operation.

The architecture emphasizes explicit ownership, Clean Architecture, strategic
and tactical DDD where domain complexity warrants it, and replaceable
infrastructure adapters.

<!-- Recheck repository links when ownership, names or repository topology changes. -->

## Find your starting point

The new Agent Teams architecture is organized around a common open product,
independently reusable libraries and a managed SaaS composition. The complete
new-generation product installation and release entrypoint is still being
defined. Consult each repository's actual release and qualification status;
this directory is not an installation or production-readiness claim.

### Agent Teams product and execution

| What you want to understand | Repository |
| --- | --- |
| Product clients, shared UI and target selection | [Agent Teams Frontend](https://github.com/agent-teams-ai/agent-teams-frontend) |
| Agent collaboration, teams, tasks and runs; independent headless use | [Agent Teams Orchestrator](https://github.com/agent-teams-ai/agent-teams-orchestrator) |
| Provider-neutral agent execution, custody and containment | [Agent Runtime](https://github.com/agent-teams-ai/agent-runtime) |
| Commercial SaaS and managed-service composition | [Agent Teams Platform](https://github.com/agent-teams-ai/agent-teams-platform) |

The planned open product entrypoint will present supported installation,
downloads, compatible releases and upgrade instructions. Users should not
need to assemble an application by choosing versions from the repositories
above. The physical product repository arrangement is still a
[design decision](https://github.com/agent-teams-ai/agent-teams-management/blob/d146969ce1270d20308a19a3a22c6f496b0942a3/docs/research/management-reuse-plan.md#product-repository-placement-and-user-entrypoint--2026-12-03).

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

### Engineering and contributions

- [Architecture and ecosystem ownership map](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/ecosystem-vision.md): canonical cross-repository responsibility and dependency direction.
- [Engineering Foundation](https://github.com/agent-teams-ai/engineering-foundation): development tooling, documentation and engineering validation.
- [Engineering Research](https://github.com/agent-teams-ai/engineering-research): source-backed comparisons, research and decision evidence.
- [Agent Architecture Standard](https://github.com/agent-teams-ai/agent-architecture-standard): independent architectural specification.

For a library contribution, start with its own README and owner instructions.
For a cross-product change, use the ecosystem map to locate the authoritative
owner. Keep product and library issues linked rather than maintaining duplicate
reports. [Browse all repositories](https://github.com/orgs/agent-teams-ai/repositories).
