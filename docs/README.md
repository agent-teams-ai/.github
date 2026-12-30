# Organization documentation

Start with the [agent instructions](../AGENTS.md). This index routes organization-wide guidance; it does not replace a repository's accepted decisions, adoption profiles, or required gates.

## Choose a task

| Task | Start here |
| --- | --- |
| Find a project, its consumers and the plan to resume | [Project directory](../profile/README.md#find-your-starting-point), [current owner plans](architecture/ecosystem-vision.md#where-to-resume-work), [ownership map](architecture/ecosystem-vision.md#ecosystem-ownership-map) |
| Follow a competitor finding to the responsible product | [Competitor dossiers](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/competitors/README.md), [research review process](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/methodology/research-maintenance.md), then the relevant owner plan |
| Establish scope, ownership and engineering rules | [Engineering Quality Standard](engineering-quality-standard.md), [governance](../GOVERNANCE.md), [contribution rules](../CONTRIBUTING.md) |
| Plan the ecosystem or shared architecture | [Architecture index](architecture/README.md), [Foundation-first vision](architecture/ecosystem-vision.md), [evolution library delivery plan](architecture/evolution-library-delivery-plan.md), [evolution readiness](architecture/evolution-readiness.md) |
| Qualify modules, live updates and local extensions | [Owner plans and scope](plans/modular-architecture.md), [joint TEST procedure](plans/modular-integration.md) |
| Adopt modular architecture | [Feature Module Standard index](architecture/feature-module-standard/README.md), [repository admission](repository-admission.md) |
| Bootstrap or register a repository | [Repository starter scaffold](../templates/agent-teams-repository/README.md), [repository admission](repository-admission.md), [registration](repository-registration.md) |
| Use or maintain the TypeScript starter | [Maintained TypeScript starter guide](development/maintained-typescript-starter.md): ownership, component updates, exact installed graph, packed consumers and copy/rename qualification; check its recorded readiness and [first managed onboarding](development/typescript-starter-managed-onboarding.md) |
| Select runtimes, libraries or tooling | [Technology Stack Catalog](technology-stack.md), [backend stack](backend-stack.md), [backend stack versions](backend-stack-versions.md), [development tools](development-tools.md), [Node compatibility](node-runtime-compatibility.md), [native readiness plan](architecture/native-readiness-plan.md) |
| Author, extend or qualify an SDK | [Universal SDK engineering standard](universal-sdk-standard.md), [decision and history](decisions/0021-universal-sdk-engineering-standard.md), then the linked Foundation authoring guide |
| Structure plans and documentation context | [Documentation model](architecture/documentation-model-and-agent-context.md), [implementation-plan template](templates/implementation-plan.md) |
| Author or update ordinary documentation | [Ordinary authoring contract](repository-admission.md#ordinary-authoring-and-independent-package-versions), [portable Docs guide](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/reference/open-source-docs-protocol.md), then the repository's own documentation commands |
| Verify CI, delivery or publication | [Engineering quality adoption](engineering-quality.md), [CI/CD practices](ci-cd-practices.md), [npm trusted publishing](npm-trusted-publishing.md), [security baseline](organization-security-baseline.md) |
| Inspect documentation or runtime admission policy | [Decision index](decisions/README.md), [current Docs mapping](governance/docs-gen3-current-policy-mapping.md), [quality source successor state](governance/quality-source-successor-current-state.md), [disabled workflows](governance/disabled-workflows.md), [registry recovery](docs-b304-registry-recovery.md), [portable runtime authority](node26-portable-authority-r322.md) |

## External engineering references

- [Shared competitor and technology research](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/README.md), including the [source-pinned Paradev implementation review](https://github.com/agent-teams-ai/engineering-research/blob/bac02d07ee3bce3a0b4b2efd318ce0510c9597e7/docs/competitors/competitor-watchlist.md#paradev-targeted-source-audit-2026-12-02) (PD-01–PD-18). Read the applicable owner route when planning Runtime, Orchestrator, Platform, Management, Frontend/UI or shared foundations. External examples are advisory, not a selected stack, new policy, adoption mandate or qualification; check current owner evidence and counterexamples first.

## Document organization

- [Architecture](architecture/): cross-repository design direction and versioned standards.
- [Decisions](decisions/): durable governance choices and their lifecycle.
- [Governance](governance/): current policy mapping and qualification state; machine-readable policy and retained evidence remain under the [root governance directory](../governance/).
- [Development](development/maintained-typescript-starter.md): maintained consumer preparation, adaptation and update guidance.
- Root-level guides in this directory retain their established paths for consumers and deep links. Group new documents by responsibility and link the owning entry from this map.

A policy successor, design plan, or historical evidence does not automatically change a consumer's pinned contract. Follow the exact owning policy and repository profile rather than copying requirements into this index.
