# Universal SDK engineering standard

Required organization baseline, accepted by owner direction on 2026-12-01.
This standard applies to **every SDK owned by Agent Teams**. Engineering
Foundation owns the reusable development mechanisms and the
[Universal SDK authoring guide](https://github.com/agent-teams-ai/engineering-foundation/blob/16832670cbbb501342bc90971961a38aaa78d00c/docs/reference/universal-sdk.md).
The guide and executable installed-consumer examples were delivered through
[Foundation #511](https://github.com/agent-teams-ai/engineering-foundation/pull/511),
with full native CI and SDK qualification on the reviewed source. The
[current Foundation delivery plan](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/development/sdk-engineering-delivery-plan.md)
owns the work's scope and delivery route.
The [decision record](decisions/0021-universal-sdk-engineering-standard.md)
explains why this is a shared engineering route and how it was selected.

Universal SDK means a consistent way to author, generate where useful, check,
package and qualify an SDK. It is not one runtime client, a universal domain
model, a promise to generate arbitrary languages, or a production dependency on
Engineering Foundation. A consuming application installs only the SDK and the
runtime dependencies of its selected capability.

## Start here

For an SDK task, an agent or contributor must:

1. Read the SDK owner's README, agent instructions, accepted contracts and local
   adoption profile. Identify the actual public surface and supported targets.
2. Select the applicable profile below, then follow the owning Foundation
   authoring guide. Reuse the existing mechanism before introducing a local
   replacement. Use exact supported artifacts through the repository's normal
   dependency and release procedures.
3. Keep a short adoption record in the existing SDK guide or plan: selected
   profiles, owned contracts, public package entries, exact development tools,
   required native commands, supported targets, executed evidence and remaining
   gaps. Link this standard; do not copy its policy into the SDK repository.
4. Execute the documented consumer journey against the actual built package or
   native artifact and record its result. Run the repository's applicable full
   gates and independent review before ordinary delivery.

Each SDK repository's `AGENTS.md` or `CLAUDE.md` and README/documentation index
must route to its adoption record and this standard. Reading the organization
[Engineering Quality Standard](engineering-quality-standard.md#universal-sdk-engineering)
also routes here. GitHub does not inject organization agent files automatically.

Existing SDKs remain subject to this requirement; a link does not certify their
current conformance. Their next assigned SDK implementation, contract or tooling
change must reconcile the applicable adoption and evidence gaps. A cross-repository
migration still needs an assigned scope. Sync Foundation is the first assigned **E — embedded library** adopter.
Identity is the assigned **S — service SDK** pilot, retaining its own Buf
contract and native generators while adopting Foundation's shared generation
observation. These are bounded profile adoptions, not a fleet migration; this
record does not claim the remaining SDKs have already migrated. Immutable FMS/CMS versions, accepted product decisions and
release-owned baselines change only through their existing owner procedures.

## Select only the needed profiles

| Profile | Contract owner and authoring | Required proof for a supported claim |
| --- | --- | --- |
| **E — embedded library** | The SDK owner authors narrow public contracts and implementation. Ordinary compilation emits the declared formats and declarations. Optional engine, platform, UI and composition adapters stay at explicit public boundaries. | Install the packed library in an independent consumer; resolve and invoke its public entrypoints; exercise useful behavior and a credible rejecting case; verify the declared runtime and type dependency closure. |
| **S — service SDK** | The API owner owns the language-neutral wire contract and behavior. Use the selected native generator, such as Buf/Protobuf/Connect for an adopted RPC API, with an idiomatic facade where it adds value. Preserve an existing accepted REST contract rather than inventing a second IDL. | Regenerate with exact tools; detect missing, extra and changed generated files; compile and invoke real clients against a real disposable service; test the promised behavior and errors in each claimed language. Apply the existing compatibility route independently of generation drift. |
| **N — native binding** | The native component owner owns its interface, implementation and resource semantics. Use an appropriate existing binding tool, such as UniFFI for a selected Rust component. | Build and package the actual native library and binding; install/load them from an independent consumer; invoke useful behavior and typed failure; qualify the advertised OS, architecture, runtime and exposed resource lifecycle. |

Profiles may be combined only where the SDK crosses those real boundaries.
A TypeScript library does not require Buf, an FFI layer or a network service.
A generated service client does not make its remote service work offline.
Native binding generation does not translate arbitrary TypeScript business
logic into Rust. Selecting a profile does not adopt a new framework or activate
dormant SDK-growth authority mechanisms.

## Common contract and package obligations

The SDK owner defines behavior as well as types: inputs and outputs, errors,
compatibility, applicable cancellation and lifetime, identity and state ownership,
and supported failure/recovery semantics. Product authorization, transactions,
receipts, retries and offline admission remain with their existing owners.
Generated transport types and provider objects must not become domain models.
Do not create a global service bag, generic business API or second retry owner
to make profiles look alike.

Follow the existing
[contract-first package rule](engineering-quality-standard.md#contract-first-module-and-plugin-authoring)
at independently consumed, replaced or portable boundaries. A separate contract
package must be usable without the implementation and its infrastructure.
Declare exports and dependencies deliberately. Qualify the real archive outside
workspace aliases and source trees, including rejection of private imports and
unwanted implementation dependencies where those are claimed boundaries.
Keep test harnesses and development tools out of production dependency closure.

Engineering Foundation and Stack remain development-only. Use their admitted
public APIs and commands; do not deep-import their implementation or copy their
common algorithms into consumers. A shared mechanism missing from Foundation
should be improved at its owner with a concrete consumer case. Consumer policy,
schema, facade and native generator configuration stay in the SDK repository.

## One understandable developer journey

The owner guide must let a contributor start from a clean checkout or published
package without internal credentials or undocumented workspace state. It must
identify prerequisites and give a short runnable path from installation through
the first useful operation, checking and package creation. Explain the actual
error or unsupported outcome and how to close owned resources when relevant.
Keep detailed governance and implementation internals out of the application
author's normal integration flow.

Use existing native build and package commands. For SDK authoring, the common
script names are `sdk:generate` when generation applies and `sdk:check` for the
selected checks. Equivalent existing names are acceptable when the SDK guide
maps them clearly; do not create a second task runner, an empty generation step,
or a wrapper that hides failures merely to conform to a naming convention.
Check mode must not rewrite accepted generated outputs or release baselines.
Generation is an explicit authoring operation through reviewed tools.

The documented path itself needs execution evidence. Prefer a maintained
document-origin E2E or the repository's existing approved procedure-verification
route over a duplicate test of a similar hidden script. Fix an observed friction
point in the owner guide or shared mechanism before describing the route as
convenient. Record the exact commands, artifact and result; prose, a package
installation or compilation alone is not E2E.

Community use of the portable mechanisms must not require organization accounts,
private repositories, internal catalogs or organization governance admission.
Organization policy stays separate from portable technical configuration.
Keep new public tooling names purpose-based under the
[universal tooling rule](engineering-quality-standard.md#universal-tooling-and-discoverability);
existing published package names change only through an assigned migration.

## Add another language without another framework

For a service or native SDK, extend the existing contract owner's selected
generator configuration, exact tool locks and native build/package route. Add
the smallest idiomatic facade needed by that language and execute the same
relevant semantic vectors from its installed artifact. For an embedded SDK,
choose explicitly between a native implementation of the same contract, a
binding to an actual native core, or a genuine service boundary. Do not imply
that adding a generator entry can port an arbitrary in-process implementation.

For each claimed language/target, record the actual generated output, compiler
or interpreter, runtime/native dependencies, package identity, supported
versions and execution evidence. Generation success is only generation evidence.
Test distinctions that the contract exposes: absence versus a default value,
large integers or bytes, typed failures, unknown enum variants, cancellation,
retry/unknown outcomes, scope and resource lifetime. Select the relevant cases;
do not invent them for a pure scalar library that promises none of them.

A representative TypeScript plus non-TypeScript service journey qualifies that
bounded pair. A Rust/Python native journey qualifies its tested native target.
Neither proves every language, browser, mobile platform, ABI or complete product
semantics. Additional targets are supported only after their own advertised
contract and artifact pass. Preserve separate generated, compiled, invoked,
compatibility-qualified, released and consumer-adopted states in the owner record.

## Evidence and enforcement

Use the SDK repository's existing required native check route, dependency locks,
public API/compatibility checks, package admission, test inventories and CI.
The selected SDK checks must be on that real route; a README-only optional
command is not enforcement. Reuse valid evidence for unchanged inputs and retain
the required rejecting controls. Do not weaken a gate or auto-approve a new
baseline to make adoption pass.

Record the source revision, exact artifact or digest, selected profile and
targets, executed positive/rejecting cases, and remaining unsupported behavior
in the existing release or qualification record. Installed-artifact fixture
qualification, actual product adoption and registry publication are separate
outcomes. A percentage of completion is not a substitute for this matrix.

This is maintained common engineering practice, not a new FMS version,
organization-wide runtime, universal configuration schema, release authority or
new autonomous approval system. The SDK owner keeps its local policy and gates;
Foundation owns reusable checking mechanisms. No new checker is introduced by
this document.
