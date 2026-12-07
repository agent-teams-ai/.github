# Development tools catalog

Read this catalog before choosing or duplicating shared development tooling.
The [universal tooling rule](engineering-quality-standard.md#universal-tooling-and-discoverability)
owns portability, naming and documentation requirements. This catalog routes
agents to the tool owner; it does not activate a package or certify a consumer.

## Choose a tool

| Need                                                                                                         | Owner and guide                                                                                  | Availability                                                                                       |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Reusable repository validation, source boundaries, quality coverage, governance and quality-gate composition | [Engineering Foundation README](https://github.com/agent-teams-ai/engineering-foundation#readme) | Released tooling and separately reviewed source candidates; the consumer owns its exact cohort and capability activation |
| Build or extend an embedded, service or native SDK | [Required SDK standard](universal-sdk-standard.md), [Foundation delivery plan](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/development/sdk-engineering-delivery-plan.md) and [authoring guide](https://github.com/agent-teams-ai/engineering-foundation/blob/16832670cbbb501342bc90971961a38aaa78d00c/docs/reference/universal-sdk.md) | Shared engineering route; guide and executable installed-consumer examples delivered in [Foundation #511](https://github.com/agent-teams-ai/engineering-foundation/pull/511), with full native CI and SDK qualification on the reviewed source. Select only applicable mechanisms and verify the owner's actual supported artifact and target evidence |
| Complete applicable foundation preparation and new owned repository FMS/Foundation/CI bootstrap | [New repository bootstrap](repository-admission.md#new-repository-bootstrap) | Full capability review and concrete feature journeys; central checker recognizes supported JS/TS pnpm/Bun configuration only, never semantic qualification |
| JS/TS external-command execution (default for supported use cases) | [node-or-bun process execution rule](#node-or-bun-process-execution) and [owning README](https://github.com/agent-teams-ai/node-or-bun#readme) | Verify supported artifact, exact pin and consumer qualification |
| Versioned tools, technical presets and commands for JS/TS checking, linting, formatting and compilation      | [Stack Toolchain](#stack-toolchain)                                                              | Dated supported-release observation below; discover the current exact compatible cohort before adoption |

Start with the target repository's AGENTS.md, README, scripts and accepted
profiles. Follow the owning tool guide, inspect current source/release evidence,
and apply the repository's adoption procedure. Prefer an appropriate existing shared tool
over a consumer-local copy. Explicitly reviewed immutable source artifacts may
be qualified through the [bootstrap artifact route](repository-admission.md#discover-artifacts-and-record-readiness),
including before npm publication. Production changes still need exact compatible
artifacts and the consumer's actual distribution/adoption gates; discovery does
not silently migrate working tooling or relax a checker's recognized contract.

Review the owning Foundation capability inventory in full, rather than selecting
only an easy initial check. Record each capability's real applicability, owner,
source/configuration coverage, blocking commands and evidence state in the
consumer's existing profile. A pending target keeps a concrete implementation
track; a justified N/A needs no placeholder package. This catalog does not make
all Foundation capabilities or organization policy mandatory for independent
external projects. For runtime/module/extension mechanisms, the
[canonical bootstrap coverage](repository-admission.md#prepare-the-complete-applicable-foundation)
routes to Get Modular, Extension Foundation, LMU and actual product owners.

## node-or-bun process execution

Owner direction, 2026-12-08: reuse and develop the independent
[node-or-bun library](https://github.com/agent-teams-ai/node-or-bun)
as the shared default for maintained JS/TS external-command execution across
organization-owned applications, SDKs, CLIs, scripts and test tooling.

- **Reuse first.** Before adding or materially changing a command runner, check
  the owning [README](https://github.com/agent-teams-ai/node-or-bun#readme),
  [process contract](https://github.com/agent-teams-ai/node-or-bun/blob/main/docs/process-contract.md)
  and the consumer's existing qualified runner. Use node-or-bun directly or
  through that existing owner if it delegates to the qualified mechanism.
  Do not introduce a second generic runner, duplicate timeout, cancellation,
  bounded capture, cleanup or result classification.
- **Explicit runtime boundary.** Use the runtime-neutral executor contract and
  select the actual Node or Bun adapter at the existing composition/entrypoint
  boundary. Keep business logic independent of that selection when practical.
  No runtime autodetection, per-feature wrappers, extra DI framework or
  abstraction over already compatible JS/TS APIs is required. An existing
  simple Node-only entrypoint can use the Node adapter directly.
- **Upstream first.** For a concrete reusable gap, inspect the library's current
  scope and open work. If it belongs to the shared bounded process contract,
  propose or implement the smallest change at that owner within assigned scope;
  add shared conformance and real-process regression evidence on supported
  runtimes, qualify the released artifact, then adopt it in the consumer.
  Record an owner dependency if cross-repository work is not assigned. Do not
  copy private internals or force an unrelated capability into the library.
- **Bounded exceptions.** The current mechanism owns finite commands with bounded
  stdout/stderr, direct-child cleanup and cancellation/timeouts. Native or
  specialized adapters may remain necessary for PTY, interactive stdin, live
  streaming, supervision, detached descendants/process-tree containment,
  OS-specific lifecycle and Electron/agent Host custody. Preserve one actual
  lifecycle owner; use the library's supported hooks where they fit, not a
  parallel supervisor. Record the specific unmet contract, existing owner,
  and why reuse is unsuitable in the local decision or change review.
  A Node-only runtime is not itself an exception for a supported finite command.
- **Incremental adoption.** Apply this rule to new work and substantive changes
  to command execution. Reuse the existing runner for unchanged call sites;
  do not rewrite unrelated working code, install a package without a consumer,
  change runtime/package-manager defaults or silently alter accepted pins.
  A legacy fallback does not authorize a new duplicate.
- **Qualification and review.** Verify the newest eligible supported artifact
  and pin the exact compatible release through the existing dependency policy.
  Review the changed process boundary for reuse or an explicit exception;
  test the actual consumer command, nonzero exit and applicable cancellation,
  timeout or cleanup failures. Shared lifecycle behavior belongs in the
  library's Node/Bun conformance suite; consumers prove their own integration.
  Claim dual-runtime/OS support only with actual target evidence. Reuse existing
  architecture/source-dependency gates for an applicable, precisely scoped
  boundary where justified; do not add a blanket ban on native APIs, a second
  policy engine or a new organization-wide check.

A minimal Node entrypoint (use the Bun adapter instead for an explicitly selected
Bun host):

```ts
import { createProcessExecutor } from "node-or-bun";
import { createNodeProcessAdapter } from "node-or-bun/node";

const executor = createProcessExecutor(createNodeProcessAdapter());
const result = await executor.run({
  command: process.execPath,
  args: ["--version"],
  cwd: process.cwd(),
  timeoutMs: 5_000,
});
if (result.exitCode !== 0) {
  throw new Error("Command failed");
}
```

Use the owning contract for current output, error and cancellation semantics.
The shared executor is not an application Host or a general Node/Bun compatibility
layer. This standard does not force migration to Bun or replace accepted
process custody, release, security or product policy.

### Local agent and review navigation

Keep the full contract here and a short actionable rule in the local agent
instructions of process-owning JS/TS repositories. Review engines that cannot
follow external references need the core requirement in a locally loaded
instruction file (for example, AGENTS.md for Copilot code review); see the
[GitHub review instruction limitations](https://docs.github.com/en/copilot/tutorials/customize-code-review#unsupported-instruction-types).
Do not rely on a link alone for such a reviewer. Preserve the local specialized
ownership and do not copy this entire catalog or introduce a new synchronization
service. The minimum local rule is:

> For new or materially changed maintained JS/TS finite external commands, use
> node-or-bun directly or an existing qualified runner that delegates to it.
> Select Node/Bun explicitly at the existing entrypoint; no runtime autodetection
> or duplicate generic runner. Develop reusable gaps upstream, document concrete
> specialized exceptions, and do not migrate unrelated code.

## Stack Toolchain

The following tuple and release-specific behavior are retained dated evidence,
not the newest-version authority or a compatibility ceiling. Before new work,
read the [current owning package guide](https://github.com/agent-teams-ai/engineering-foundation/tree/main/packages/stack-toolchain),
discover available releases/source and qualify one exact compatible cohort.
Keep historical receipts and the consumer's accepted pins unchanged until its
reviewed migration; recognizer support and artifact availability are separate.

Status observed on 2026-10-25: `stack-toolchain@0.1.1` is a qualified supported
public release on [npm](https://www.npmjs.com/package/stack-toolchain/v/0.1.1),
with its [GitHub release](https://github.com/agent-teams-ai/engineering-foundation/releases/tag/stack-toolchain%400.1.1)
bound to source `23b5a885ba46a2b43b5715ce82db28fcf04f2175`.
The [released package README](https://github.com/agent-teams-ai/engineering-foundation/blob/23b5a885ba46a2b43b5715ce82db28fcf04f2175/packages/stack-toolchain/README.md)
is the owning guide to exact installation, commands, presets, configuration and
limits. Use it when projects repeat compiler/linter versions, technical presets
and package scripts; upgrade the exact development dependency and lockfile
through the consumer's adoption procedure.

The same [published release run](https://github.com/agent-teams-ai/engineering-foundation/actions/runs/40187728694/attempts/1)
produced `@agent-teams/engineering-foundation@3.0.0`,
`@agent-teams/feature-module-standard@0.3.0` and `stack-toolchain@0.1.1`.
Its companion releases are `@agent-teams/docs-protocol@0.6.6`,
`@agent-teams/docs-protocol-agent-teams@0.5.5`,
`@agent-teams/docs-protocol-mcp@0.2.9`, `@agent-teams/release-checks@0.1.0`,
`@agent-teams/ci-input-proof@0.1.3`, `@agent-teams/repository-mutation@0.4.2`
and `@agent-teams/document-authoring@0.3.6`. These are availability coordinates,
not a requirement to install the entire set or a new Docs Cohort admission.

The earlier `0.0.0-stage` and `0.0.0` artifacts are unsupported bootstrap versions;
use the supported release rather than those artifacts. Publication does not
qualify a consumer's Foundation 3 migration, node-or-bun development-tool adoption,
Get Modular adoption or the repository fleet rollout. Each remains subject to
its own exact pins, reviewed migration and required gates; this catalog records
no new consumer adoption.

The released Node/Bun profiles provide read-only type checking, linting,
format checking, explicit TypeScript compilation and diagnostic commands.
Technical TypeScript and Oxlint presets are included. The CLI runs on supported
Node.js 24 (24.18.0 or newer) and Node.js 26; Bun is an installed checker
fallback, not the CLI host. Read-only type checking accepts standalone projects,
rejects project references and effective `noCheck: true`, and tries tsrs,
then Bun only after classified engine failure or unavailability, then the pinned
official TypeScript checker only if both earlier engines have classified engine
failures or are unavailable.
Success stops the chain. Source diagnostics, invalid configuration, cancellation,
incomplete capture and uncertain cleanup remain failures. Read-only checking
and reference-graph builds remain separate; consumers retain existing build and
test gates. See the released README for exact supported behavior, rather
than a second version table or command recipe here.

Choose the standalone `stack-toolchain` package when only technical JS/TS
checking, linting, formatting or compilation is needed; Foundation is appropriate
when the consumer also explicitly adopts its conformance capabilities.
The package is for ordinary independent projects and does not require Foundation,
organization credentials, governance admission or a product-specific runtime.
Consumers own source paths, tsconfig, ambient types, outputs, tests and product
policy. Additional profiles require a concrete consumer.

## Responsibilities

- Stack Toolchain owns its versioned tool set, technical presets, commands,
  executable resolution, diagnostics and classified checker fallback.
- pnpm catalogs and workspace declarations own a repository's declared dependency
  coordinates and workspace relationships; they do not execute its quality gates.
- Where adopted, Foundation's existing `workspace.dependency-declarations`
  capability checks the consumer's declaration policy. The repository's CI and
  frozen-lock installation checks enforce its reviewed dependency graph and gates.
- Where adopted, the [shared Renovate preset](../renovate-config.json) supplies
  dependency update proposals under the consumer's review and CI. Managed Docs
  Cohort packages continue through qualified Cohort proposals under that preset's
  existing policy.

These responsibilities leave application libraries and repository-specific
technology choices with their owners. A catalog entry does not adopt a tool,
change a consumer pin or replace its working checks.

## Agent navigation

Organization AGENTS.md links here directly. Other repositories that explicitly
read the Engineering Quality Standard reach this catalog through its required
tooling route. GitHub does not inject these instructions into every session.
If a repository lacks that route, add an explicit link through its normal
instruction update; do not assume automatic discovery or silently adopt tools.
