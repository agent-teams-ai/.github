# Evolution-ready architecture and selective capability adoption

Owner direction, 2026-11-27: preserve independent evolution from the first new
feature and reuse mechanisms across applications. This maintained guide extends
the [ecosystem vision](ecosystem-vision.md) and
[quality baseline](../engineering-quality-standard.md). It is not an immutable
FMS/CMS successor, package admission, product policy or qualification receipt.
Existing accepted owner contracts and exact pins retain authority. It assigns
no unrelated implementation or retrofit.

## Update-ready by default; live-update where qualified

**Owner direction, 2026-12-08: mandatory live-update-first architecture.**
For every new or substantially changed cohesive frontend, backend, built-in
feature or plugin capability, agents MUST design an independently replaceable,
compatible boundary from the first implementation. This is a required
design/review constraint, not an optional future enhancement. Where the actual
Host/runtime profile is qualified, use the shared LMU operation as the single
update owner; do not make whole-application restart the normal path for a
compatible feature update. If live activation is not yet qualified for the
target, keep the module update-ready and record a bounded temporary fallback,
its reason and owner, the exact missing evidence and the qualification path in
the existing plan/ADR. Do not claim an unsupported live profile or duplicate
the updater. This requirement is for cohesive replacement boundaries, not a
lifecycle per helper or a mandatory runtime dependency inside every module.
Keep the bootstrap/recovery anchor small; its incompatible changes require a
separately qualified outer handoff or controlled restart. Existing repositories
retain accepted contracts; this direction does not authorize unrelated retrofits.
Choose a cohesive capability, not a graph node per helper.

For applicable new or substantially changed feature and host boundaries:

- Follow FMS ownership and consumer-owned typed ports, explicit factory
  dependencies and one selected composition mechanism. Use Get Modular at
  real assembly seams in adopted CMS scopes; ordinary private helpers remain
  ordinary imports.
- Keep canonical business data, policy, drafts and effect receipts at their
  actual owners, independent of replaceable implementation instances.
  Instance-local state may be discarded only when the contract permits it.
- Keep declarations and discovery inert. Construct at an explicit owner seam;
  avoid import-time sockets, workers or effect registration. Pure functions
  do not require an asynchronous factory, resource scope or lifecycle object.
- Establish ownership before real resource acquisition, register release and
  preserve borrowed owners. Track actual work lifetime, not merely the
  Promise that returned a stream or scheduled background work.
- Keep stable transport/client entrypoints separate from selected behavior
  where independent replacement is useful. Static adapters can invoke their
  injected implementation directly without a per-call registry lookup.
- At actual cross-version boundaries distinguish semantic contract, artifact,
  configuration, durable schema, invocation and generation identities where
  applicable. Private helpers do not require version fields.

These low-cost seams are required even when the target live-execution profile
is not yet qualified; they do not imply a runtime updater dependency in every
module.
The [LMU application foundation](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/application-foundation.md),
[GM CMS](https://github.com/agent-teams-ai/get-modular/blob/main/docs/architecture/common-assembly.md#consumer-module-standard)
and [extension model](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/architecture/extension-model.md)
own their detailed contracts; follow each consumer's adopted revision.

| Change boundary | Initial sufficient mode | Stronger mode when justified |
| --- | --- | --- |
| Pure helper | Static import and release | Replace its owning capability, not the helper |
| Independently replaceable feature | Qualified LMU selection where available; typed assembly/restart as explicit fallback | Drain, generation-bound continuity and compatible live selection |
| Configuration | Owner-validated versioned values | Coherent per-operation snapshot; no code reload |
| UI contribution | Stable shell/state owner, remount | Qualified live contribution with draft/focus/subscription continuity |
| Long-running agent/session/stream | Execution owner retains admitted work | Generation affinity, cutoff, receiver fencing and drain/handoff |
| Durable state or protocol | Explicit compatibility/migration or restart | Qualified mixed-version read/write and recovery |
| Untrusted executable | Qualified isolation boundary | Independent rollout within that isolation profile |
| Bootstrap or incompatible host substrate | Verified rolling/restart recovery anchor | Specialized handoff only with continuity evidence |

Live-update-first design is the default; enabling an actual execution profile
requires its own qualification and product adoption. Reusable modules remain
statically usable without LMU, a catalog, network, product credentials or
optional frameworks unless their contracts require them. At a live seam, reuse
LMU's qualified operation, public GM assembly/resources/observation and EF
artifact/SPI mechanisms. The Host supplies canonical authority, data and
execution. Do not implement a second generic updater per product. Signatures
are not grants, cancellation is not physical termination, rollback does not
undo effects, and Node ESM retirement is not unloading.

Build/typecheck/test the affected artifact and its actual dependency closure
before activation; distribute independently versioned verified artifacts rather
than rebuilding or restarting the entire application for compatible changes.
Do not require runtime TypeScript compilation, arbitrary source evaluation or
unverified code. Keep language-neutral semantic boundaries where a real
independent execution seam warrants them; future process/RPC or Wasm adapters
must reuse the same lifecycle and qualify their own ABI, cancellation, trust
and resource custody. Do not force serialization or Wasm onto ordinary TS code.

For each adopted live profile, qualify useful A work in flight while B serves
new work, rejection of an incompatible candidate without harming A, unaffected
sibling work, exact-generation retirement, owner state/authority preservation
and applicable restart/recovery. Frontend continuity includes supported UI
state and drafts; backend continuity includes registered work and receiver
fences. No blanket zero-downtime, arbitrary migration, physical unloading or
cross-language support claim follows from the design default.

## Maintained executable examples

Use the existing LMU qualification references as the canonical **working code**
route, not a new copied tutorial project. For one agent-facing guide to the
complementary examples, their source links and their current support limits,
start with the [LMU agent module authoring and live-replacement reference](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/agent-module-reference.md).
Then choose the narrowest applicable example and follow its actual source,
package, test commands and evidence:

| Task | Owning reference and actual proof |
| --- | --- |
| Author an ordinary feature with typed ports, pure behavior and explicit ownership; compose with Get Modular | [Portable Document/Format/Export and independent Summary consumer](https://github.com/agent-teams-ai/live-module-updates/blob/main/tests/qualification/portable-document/README.md); native and packed consumers, explicit contract and storage cases. |
| Replace a cohesive frontend/backend module while useful work is in flight | [Composed Document reference](https://github.com/agent-teams-ai/live-module-updates/blob/main/tests/qualification/composed-document/README.md); actual GM-owned LMU runtime, independent Node/Chromium Hosts, generation affinity, resource lifetime and rejecting controls. |
| Install a verified artifact and activate its real factory | [Signed Format in the composed Node Host](https://github.com/agent-teams-ai/live-module-updates/blob/main/tests/qualification/composed-document/signed-node/README.md); the existing EF verification, GM construction and LMU lifecycle. |
| Select the supported runtime/Host contract and verify remaining recovery limits | [LMU usage and ownership](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/cooperative-operation-usage.md), [current execution ledger](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/plans/competitive-extension-implementation-plan.md) and [qualification matrix](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/research/foundation-qualification-matrix.md). |

The references are maintained TEST profiles, not production adoption or a
claim that every current package-layout, React, cross-language, distributed
or long-running execution requirement is already qualified. Compare the
current quality/FMS/CMS and consumer contract versions before copying any
pattern; use the stronger applicable accepted rule and the existing owner
route when they differ. Do not import fixture internals into product code.

**Freshness and responsibility:** on every applicable module or live-update
task, fetch the current owner documentation and source, follow the referenced
entrypoints, and check the selected dependency/contract versions and latest
relevant executed evidence. Inspect the examples and their actual test commands
before using them. A calendar age, a refreshed date, a README alone or a
previous green result on different inputs is not evidence of freshness. If a
changed contract, dependency or behavior invalidates an example, correct the
existing owner example, documentation and appropriate positive/negative tests
within the assigned scope; otherwise raise the precise issue with that owner.
Use the existing native/packed checks for changed relevant inputs, retain the
exact source/command/result and original counterevidence; do not re-run unchanged
qualified inputs merely to refresh a date. The owning library change should
update its affected example in the same coherent increment. If retrieval or
qualification is unavailable, state that limitation and do not invent or label
an outdated example as current. This is a review obligation, not a second
checker, calendar automation, or mandatory full fixture run for every edit.

## Applicability before dependent implementation

The baseline above is intentionally lightweight. The following are conditional
design topics, not mandatory services, dependencies, manifests or tasks. In
the existing feature/ADR/plan record identify the actual seam, applicable
topics, chosen mode, owner, reuse source, unsupported guarantees and smallest
falsifying test. Explain inapplicability briefly when a review needs it; do
not make empty records for every function. Resolve expensive-to-change public
contracts, durable schemas, authority models and workflow formats before the
dependent implementation.

Use existing contracts and layers before adding new ones. A fixed pure helper
or simple CRUD capability needs no special behavior-version, flag, workload,
resource or dynamic-lifecycle abstraction unless its actual contract requires
it. A stronger profile should be additive at the real seam; ordinary consumers
must not inherit unnecessary dependencies, per-call lookups or I/O. Do not
create extra interfaces, empty features or generic managers for future use.

| Topic | Applies when | Preserve early | First useful mechanism; no speculative platform |
| --- | --- | --- | --- |
| Replaceable composition | Independent implementation or delivery seam | Explicit ports, state/resource owner, stable entrypoint | Static GM where adopted; LMU only for qualified live operation |
| Versioned behavior | Durable workflow, AI run or changing strategy | Owner-scoped revision references, provenance, resume semantics | Effective behavior at relevant admission/step; no global version object |
| Continuous evaluation | Output quality is empirical or model/strategy changes | Versioned criteria, cases, results and comparable cost/latency | Owner-local evaluation/qualification fixtures; Task Verification is an optional task-completion criterion, not the general evaluator |
| Progressive delivery | Independent installations/cohorts or risk-bearing changes | Desired/observed revisions, stable eligibility, old/new compatibility, stop | Existing owner configuration/deployment policy; optional standard flag adapter |
| Local-first readiness | Editable user data across devices | Stable IDs, local vs canonical owner, revision/conflict/expiry | Local drafts/cache or logical transfer; CRDT only for specific mergeable data |
| Workload identity | Service, agent or extension crosses trust boundary | Actor, subject, audience, scope, issuer, expiry/revocation and receiver check | Existing IAM/security ports; evaluate federation/token exchange only where supported |
| Portable data/provenance | Durable user data, derived artifacts or transfer | Versioned owner export, source/effect refs, retention/deletion epochs | Existing owner export/import and receipts; no universal graph/warehouse |
| Reproducible failure testing | Durable transitions, distributed effects or concurrency | Relevant explicit time/randomness/scheduling, stable traces and independent expected outcomes | Existing executable specs, seeded cases and native faults; no universal simulator |
| Cross-language execution | Actual independent runtime or third-party contribution | Stable wire/semantic contracts, opaque handles, bounds, cancellation | Existing RPC/process adapter; Wasm/WIT separately qualified |

Versioned behavior must not freeze current authority. Requested model IDs
do not guarantee reproducible provider behavior: record observed identity
where available and acknowledge nondeterminism. Eval verdicts are observations,
not side-effect permission. Shadow evaluation uses read-only or disposable
bounded environments, not duplicate payments, messages or provider actions.
Task Verification checks completion of an assigned LLM task; comparison of
model, prompt, tool or strategy quality is a distinct evaluation concern.
Do not broaden the existing Task Verification project or assume a shared
runtime library. Its results may be used as evidence through a narrow adapter.

The detailed offline-first, local LLM and cross-instance sync architecture
is assigned to a separate workstream. Keep existing authority and logical
transfer decisions intact while it is designed; no sync implementation is
selected by this guide.

Offline collaboration never creates a second authoritative writer for grants,
money, execution or irreversible effects. Logical transfer, physical backup
and live sync differ. Conflicts, deletion and revocation remain explicit.
Rollout cannot delay emergency revocation; optional federation must not burden
local execution that does not need it.

## First contracts that become expensive to change

Owner follow-through, 2026-11-28: for an applicable first public or durable
surface, extend its existing plan with the promised observation and smallest
rejecting case below. These refine existing ownership, compatibility and
recovery rules; they do not assign unrelated work or require new services.
Resolve the exposed meaning before dependent code, while independent slices
continue. A plan or passing document check is not executed product E2E.

| Actual boundary | Preserve before first exposure | First useful acceptance evidence |
| --- | --- | --- |
| Durable user project or extension-owned data | Separate readable archive, supported import and authorized continuation; explicit format, incompleteness, retention/erasure and native-provider limits | Read one permitted completed project/artifact without the original cloud or optional extension; reject corruption/unsupported import and never turn imported credentials or old effects into new authority |
| Operator-visible setting | Safe value or redacted reference, source/scope/revision, desired vs observed vs verified-applied state, apply timing and reset/inherit meaning | Upgrade with absent/explicit/default/clear values; detect stale preview or revision mismatch; do not present discovered files as applied engine settings |
| Public SDK/wire outcome or operator recovery | Owner-scoped stable reason identity, typed safe parameters, disclosure/freshness and applicable actions separate from localized prose | One blocked/uncertain operation is explainable and safely recoverable where supported; reject sentence parsing, blind retry after unknown effects and stop-request-as-termination claims |
| Independently updated control-plane consumer | Explicit supported-reader/data compatibility and relevant global authority dependencies | An unchanged supported consumer survives an irrelevant compatible profile addition; malformed selected evidence and relevant revocation still reject |
| Independently consumed module/plugin contract | Separate contract package, implementation-free closure, explicit exports, semantic compatibility and owner; cohesive internal subpaths only where the adopted profile permits | A built contract-only consumer and independent implementation exercise positive and rejecting behavior without workspace aliases; inspect installation/declaration closure independently of bundle pruning; private import, accidental implementation dependency and incompatible behavior reject |
| Real consumer development graph | Measured private-change locality and legitimate public-contract fan-out | Compare one private leaf edit and one public-contract edit, cold/warm feedback and queue/execution time on named inputs; detect false dependencies without dropping real ones |

Use existing product export, configuration, operation, SDK and development
owners. Do not create a universal export graph, configuration service, global
error enum or metrics platform. A native Temporal history, physical backup and
readable user archive make different promises. A configuration snapshot does
not freeze authorization. Passive inspection and desired state are evidence
classes, not proof of application. Safe public reasons must not disclose private
payloads or model reasoning.

Control-plane compatibility is not permission to ignore unknown security
fields, bypass a check or keep stale authority. The existing owner must qualify
the reader/data transition and preserve applicable fleet-wide invariants and
revocation. Prefer a supported compatible rollout over simultaneous fleet
upgrades where that can be proven; choose the concrete mechanism in its owning
decision. The current central incident work retains its separate source and
consumer qualification obligations.

For development feedback, reuse the accepted build graph and Foundation gates.
Record the first real baseline before choosing a budget; package/module count
or a synthetic benchmark alone does not prove cheap product changes. Preserve
full checking until affected selection and cache inputs are qualified.

Cryptographic key rotation already has its owner. Only before supporting a
second algorithm profile, use that existing manifest/security seam to qualify
mixed readers, unsupported outcomes, interrupted migration and no weakening
fallback. No new algorithm or generic crypto framework is selected here.

The [dated research and counterevidence](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/studies/decade-scale-architecture-follow-through-2026-11-28.md)
separates existing coverage, concrete remaining acceptance and unexecuted
scenarios. Follow its product routes; do not copy the study or this table into
every repository's agent instructions.

## One implementation owner, not one mandatory runtime

| Owner | Mechanism and evidence | Outside its ownership |
| --- | --- | --- |
| Organization/FMS | Authoring, feature ownership and versioned conformance | Universal runtime schema; edits to frozen FMS |
| Get Modular | Typed assembly, resources, observation, applicable conformance | Product state/policy, artifact trust, unnecessary lifecycle |
| Extension Foundation | Immutable artifacts, admission, contribution SPI and trust | Product grants/state, second resolver |
| Live Module Updates | Complete qualified update operation and consumer laws | Rollout eligibility, eval verdict, authority store, provider lifecycle |
| Engineering Foundation | Development-only static checks, executable-spec connectivity, qualified shared test infrastructure | Product runtime or product policy |
| Agent Architecture Standard | Independently admitted neutral policy/evidence vocabulary | Organization-specific semantics or premature conformance claims |
| Products | Meaning, state, policy, receiver, profile and integration tests | Copies of shared runtime algorithms or test engines |

Follow the [library-first rule](../engineering-quality-standard.md#library-first-design-and-deliberate-evolution).
Inventory existing public packages and standards first. Name two credible
independent consumer seams or one bounded genuinely independent use case.
Representative fixtures can qualify the claimed foundation before products
are ready. Prefer extending the existing owner package or a narrow adapter.
Extract a library when shared semantics, dependency/release/trust boundary
or reuse justify it; prove parity and remove donor copies on adoption.
Technical reuse must not imply shared business aggregates or deployment.

## Deterministic evidence, not a new checker

Reuse selected FMS/CMS/Foundation gates. Separate static claims from actual
behavior; no universal readiness score or parallel checker.

| Claim | Existing route | Positive / rejecting discriminator |
| --- | --- | --- |
| Owned dependencies | FMS graph, Foundation source dependencies/coverage, CMS conformance | Valid selected bindings / forbidden deep import or missing binding |
| Portability | Strict compiler, public API/contract checks, packed consumer | Independent ordinary root / optional platform dependency leaks into runtime or declarations |
| Lifecycle | GM resources/conformance, LMU public testing surface | Retained work / late callback, failed preparation, premature borrowed-resource close |
| Compatibility/recovery | Executable specs, property/model/mutation scripts, native owner E2E | Compatible mixed versions / stale writer, lost ACK, incompatible rollback, erased-payload resurrection |
| Evaluation/rollout | Owner versioned scenario and evidence | Useful B result / failed criterion, wrong cohort or duplicate effect |
| Offline/portable data | Owner data/authority tests | Promised merge/transfer / conflict, stale grant or deletion resurrection |
| Workload authority | Actual receiver security integration | Scoped current credential / wrong issuer/audience/subject or expired/revoked grant |

Static checks cannot prove absence of dynamic I/O, semantic compatibility,
physical release, authorization or output quality. For claimed invariants,
use independent expected observations and deliberate defective controls.
The [executable specification capability](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/reference/executable-specifications.md)
checks artifact connectivity, not test execution. CI executes actual selected
property/mutation/model scripts and native tests. Record exact inputs/versions,
seed, fault point, observations and limits when useful. Do not add time/PRNG
or scheduler abstractions to unrelated code. Common new checks extend their
owning package with positive/negative fixtures, packed qualification and
explicit consumer activation. This is a plan, not implemented new gates.

## Owner routing and delivery order

| Owner | Affected decision |
| --- | --- |
| Orchestrator | [Evolution attributes](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/main/docs/architecture/evolution-quality-attributes.md), OD-028/029/043 and Run/evaluation owners: behavior references, mergeable client state, evidence and plugin lifecycle |
| Agent Runtime v3 | [Greenfield plan](https://github.com/agent-teams-ai/agent-runtime/blob/main/docs/architecture/agent-runtime-greenfield-foundation-plan.md): effective harness/tool binding, workload identity, stream lifetime, reproducible faults; retain S1-S5 and C0-C3 |
| Platform | [Integration plan](https://github.com/agent-teams-ai/agent-teams-platform/blob/main/docs/architecture/shared-research-integration-plan.md): installation rollout, authority, logical transfer |
| Identity | [Identity plan PR](https://github.com/agent-teams-ai/identity/pull/1): authentication/account boundaries and future federation, not product/agent grants |
| Review Router and other consumers | Only applicable profiles, e.g. evaluation evidence, provider/credential seams and ordinary static composition |
| LMU / Extension Foundation / GM | Real update-ready authoring and stronger profiles at existing owners; no parallel lifecycle engine |
| Engineering Foundation | Existing conformance/extraction/specification route; common seeded/fault fixtures only for matching semantics |
| Engineering Research | Source-backed alternatives and owner links; no duplicate normative guidance |

First classify real seams in existing plans, then inventory mechanisms,
select the first useful profile and limits, qualify the smallest shared
mechanism/check with a rejecting case, and adopt through existing product
gates. Do not block ordinary static slices on unselected dynamic, federated,
offline or distributed profiles. Measure friction, dependencies, startup,
memory and operational costs alongside correctness. Stop where existing
mechanisms already prove the invariant. No new repository, package, runtime
code or mandatory CI gate is selected by this planning delivery.

See the [bounded library delivery plan](evolution-library-delivery-plan.md)
for proposed placement, dependency direction, first profiles, falsifying
fixtures, incremental sizing and delivery sequence. It selects no new package
or implementation by publication.
