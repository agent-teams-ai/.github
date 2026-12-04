# Generation 3 Current Policy Mapping

Status: source implementation proposal; protected delivery and genuine qualification are pending.

This document is the current central guidance for mapping the closed
snake-case `governance/docs-qualified-cohorts.json` record shape to the existing
Agent `qualified-docs-cohort/v3` nominal shape. It is not a qualification
receipt, production record, policy publication, or release claim.

## Authorized current identity

- Policy identity: `agent-teams.docs-protocol-current-policy`, closed versions
  `3.0.0` and `3.1.0` under [ADR-0019](../decisions/0019-bounded-docs-policy31-runtime.md),
  plus `3.2.0` under [ADR-0020](../decisions/0020-bounded-docs-policy32-pnpm.md).
  The bounded policy `3.3.0` preparation below adds the patched physical CLI;
  producer publication and actual qualification remain pending.
- Authorized policy/schema metadata: policy generation `3`, schema generation `3`.
- Cohort digest domain: `agent-teams.docs-qualified-cohort/v3`.
- Cohort schema: generation `3`.
- Current managed lane: `node-26-managed-qualified`.
- Policy `3.0.0` retains Node range `>=26.0.0 <27`; policies `3.1.0`, `3.2.0` and `3.3.0` require
  the patched floor `>=26.12.1 <27`.
- pnpm range: `>=11.17.0 <12`.
- Exact qualification tuple: policy `3.0.0` requires Node `26.11.1`; policy
  `3.1.0` requires Node `26.12.1`. Both retain pnpm `11.20.0`, Linux x64.
  Policy `3.2.0` requires Node `26.12.1`, pnpm `11.24.0`, Linux x64.
  Policy `3.3.0` requires Node `26.12.1`, pnpm `11.28.10`, Linux x64.
  Cross-paired versions/ranges/runtimes and all other policy versions reject.
- Runtime closure identity: domain `agent-teams.docs-runtime-closure/v2`,
  canonical resolver/protocol label `pnpm@11.20.0`, lockfile version `9.0`.
  This identity is separate from the selected physical qualification pnpm.
- Package closure: exactly five existing package coordinates and exactly seven
  existing internal dependency edges. Generation 3 does not add a sixth
  coordinate.
- Schema tuple: consumer integration `4`, managed state `3`, qualification
  receipt `1`, docs protocol `1`.
- `managedCandidate.selected` is `false` until genuine qualification evidence
  exists. The identifier `node-24-production-default` remains a retained legacy
  nominal identifier and is not the current default claim.

The desired record owns policy qualification coordinates. For generation `3`
those are profile `4`, Cohort `3`, managed state `3`, qualification receipt `1`,
execution envelope `1`, and evidence class `cohort-v3-supporting-canary`.
The observed record independently owns the observed generation, all five exact
package versions, record/event digests, caller and default-branch evidence.

A declared `rollout_pending` row may have desired `3` and observed `2`.
The old observed fields remain unchanged until a genuine merged default-branch
run establishes the target. The reverse pending rollback may have desired `2`
and observed `3`; its policy coordinates describe target `2`, while the still
committed source `3` continues to require its own profile, runtime and receipt.
A bound row requires identical desired/observed identities and generations.
Unknown generations, missing explicit current discriminators and copied target
versions in old observed coordinates reject. Historical generation `1` retains
its absent discriminator and original digest/receipt contracts.

## Closed registry projection

| Central snake-case source                                                         | Generation 3 nominal projection                                                |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `cohort_generation: 3`                                                            | `schemaVersion: 3`                                                             |
| `candidate_digest`                                                                | `candidateDigest`                                                              |
| `record_digest`                                                                   | `recordDigest`                                                                 |
| QUALIFIED `event_digest`                                                          | `qualificationEventDigest`                                                     |
| QUALIFIED `state`                                                                 | `lifecycleState`                                                               |
| `canary_repositories[].repository_id`                                             | `canaryRepositoryIds`                                                          |
| `policy_identity.{id,version,digest}`                                             | `runtime.policy.{id,version,digest}`                                           |
| `runtime.selected_lane`                                                           | `runtime.selectedLane`                                                         |
| `runtime.node`                                                                    | `runtime.node`                                                                 |
| `runtime.pnpm`                                                                    | `runtime.pnpm`                                                                 |
| `runtime.qualification_runtime.{node_version,pnpm_version,platform,architecture}` | `runtime.qualificationRuntime.{nodeVersion,pnpmVersion,platform,architecture}` |
| `runtime_closure.{domain,digest}`                                                 | `runtime.runtimeClosure.{domain,digest}`                                       |

The five packages, reusable workflow identity, and four existing asset bindings
project through the same nominal keys used by the existing Agent shape. The
generation 3 projection is an unselected candidate projection. It contains no
selection grant; the existing event chain, publication qualification, and
physical CANARY boundary remain mandatory before repository adoption.

## Evidence boundaries

`candidateDigest` remains a retained nonzero digest field. It is not a computed
candidate authorizer, candidate framework, or independent proof. Binding the
exact Cohort record digest and the retained candidate field does not establish
candidate authorship or close a candidate-to-record-to-QUALIFIED cycle.
Independent candidate proof is pending and is not asserted here.

The policy digest is likewise a required nonzero digest of actual normal policy
generator bytes. No actual policy source digest or released qualification tuple
has been produced by this mapping. Test fixtures using synthetic digests and
qualification tuples are inert test data only and are not observed physical
proof.

An absent QUALIFIED record, absent QUALIFIED event, absent exact canary
repository identity, or absent genuine qualification remains a refusal. Shape
validity alone never turns a managed candidate into a successful adoption.

## Existing verifier and evidence boundaries

The live verifier selects generation explicitly, never by package count or an
installed dependency. Generations `2` and `3` use the same closed five-package,
seven-edge mechanism. Historical records retain the isolated pnpm `11.20.0`
runtime-closure resolver. Policy `3.3.0` selects a distinct absolute trusted
pnpm `11.28.10` binary and writes that exact physical version to its temporary
`packageManager`. Version probes run before project creation, inside the project
and after resolution; package-manager auto-download is disabled. The unchanged
v2 projection normalizes the resulting real lock into its canonical
`pnpm@11.20.0` protocol label. Equal labels alone do not prove semantic
equivalence: trusted CI must resolve the real published package closure and
compare the complete immutable projection.
All five published manifests must agree with the declared internal edges.
Managed Skill, caller, catalog and transition assets come from the selected
published adapter, including content-addressed assets for every upgrade origin.
Portable Docs does not acquire an invented Foundation runtime dependency.

A generation `3` record requires its nonempty explicit rollback list. Every
rollback target is an earlier, independently QUALIFIED upgrade origin. Unknown,
unqualified, self-referential and undeclared origins reject. Existing legacy
fix-forward rules and immutable generation `2` records retain their contracts.

Both current source and target legs of a cross-generation rollout are checked
against the record their committed managed state actually selects. The selected
record controls integration schema, packages, runtime, assets and receipt; the
desired policy coordinates cannot substitute for those inputs. Recomputed
record/closure digests, wrong provenance, wrong physical runtime, swapped receipt
formats and mutable head/workflow evidence remain rejecting conditions.

Qualification steps are selected from the recorded immutable reusable-workflow
blob and its exact trusted-qualification role/condition. Historical generation
`2` runners retain their literal old step name. Current generation `3` requires
`Run Cohort v2 or v3 qualification through the trusted base-owned runner`;
a successful step with a similar name or an unselected successful alternative
is insufficient. The current reusable validator bootstrap uses patched Node `24.22.3`. Its
trusted authorizer emits the exact Node and pnpm versions only after validating the
record selected by committed managed state. Trusted qualification consumes both
closed outputs; the semantic job uses the closed Node output and the
already-authorized consumer package-manager pin. Desired rollout policy and
caller/environment inputs cannot select a runtime. Historical none/legacy/generation 2 lanes
retain Node `24.21.0`, policy `3.0.0` retains `26.11.1`, and policies `3.1.0`
and `3.2.0` select `26.12.1`. The none/legacy pnpm stays `11.18.0`; generation 2
and policies `3.0.0`/`3.1.0` retain `11.20.0`, while policy `3.2.0` selects
`11.24.0`. The workflow allowlist accepts only those authorizer output bindings,
never a literal replacement or caller/environment selector. Validator preparation
is not physical managed qualification.

After receipt verification and successful controller stability, the existing
trusted job may retain exactly the nonsecret qualification receipt and install
evidence in a one-day artifact, only for selected generation `3`. It uploads no
temporary tree, archive, credential or environment/log dump. This preserves
already-produced evidence; it creates neither a new receipt namespace nor a
central CANARY grant. The execution-envelope domain remains the existing
`agent-teams.docs-cohort-v2-execution-envelope/v1`.

These functional checks still require the owner-controlled protected-source
successor before installation. No Cohort registration, enrollment, published
successor adapter, actual consumer migration, CANARY or RECOMMENDED transition
is asserted by this source patch or its inert fixtures. Adapter `0.5.5` remains
immutable and does not gain the missing stable31 operational upgrade by a
validator change; the adapter owner's separately reviewed successor is required.

## Bounded policy 3.3 preparation

The existing Central runtime selector and producer policy package retain their
owners and dependency direction; no additional shared package or manager is
introduced. The active append-only route installs its trusted base dependencies
with pnpm `11.28.10` and exposes a distinct absolute binary for new closure
resolution. Historical resolver paths remain for historical records only.
The older `docs-portable-authority-r322.yml` route is retained unchanged: the
current Actions complement policy refuses its unlisted `pull_request_target`
entry, so this preparation does not reactivate it or modify its archived proof.

Existing policy digests, package versions, cohort records/events, receipts and
accepted ADR bytes stay immutable. The schema adds only the exact correlated
policy/runtime alternative; actual producer asset/schema digests and published
coordinates must come from the producer handoff, followed by protected source
delivery, actual closure resolution and fresh cohort qualification. This
source preparation cannot activate the five reader transitions or PR #510.
