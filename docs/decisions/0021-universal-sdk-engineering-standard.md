# ADR-0021: One required SDK engineering route with selected profiles

Status: Accepted organization direction; implementation and consumer evidence
remain with their owners.

Date: 2026-12-01

Decision owner: Organization owner.

## Context and history

The owner selected Universal SDK engineering in Engineering Foundation for
embedded libraries, service APIs and native bindings on 2026-11-27. The
[Foundation delivery plan](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/development/sdk-engineering-delivery-plan.md)
keeps that scope separate from a runtime SDK and from the older SDK-growth
authority workstream.

[Foundation #491](https://github.com/agent-teams-ai/engineering-foundation/pull/491)
added generated-output observation and bounded native generation evidence.
Its public comparator observes file membership and bytes; native generators
still own generation. That step did not by itself prove a convenient complete
authoring route, real service-client behavior, all target languages, or adoption
by every organization SDK. The existing scaffold, public API, package and release
mechanisms remained available but were spread across specialist guides.

During the [Sync Foundation D8 investigation](https://github.com/agent-teams-ai/sync-foundation/issues/8),
the word SDK was also used for feature-facing runtime contracts and for the
shared development infrastructure. Treating those as the same dependency would
put development tooling in runtime or force generation onto ordinary libraries.
The owner therefore directed on 2026-12-01: finish the usable Universal SDK
route and E2E first, make it required and discoverable for all owned SDKs and
community authors, then adopt that route in Sync Foundation's embedded-library profile
and Identity's service-SDK profile. This task explicitly authorizes the standard
and these named adoptions; it does not assert fleet-wide conformance or authorize
unrelated migrations.

## Decision

Adopt the [Universal SDK engineering standard](../universal-sdk-standard.md)
as the required common engineering baseline for every organization-owned SDK.
Engineering Foundation owns the portable implementation and one practical
authoring guide. Each SDK owner selects embedded, service and/or native profiles
according to its actual boundaries, owns its contracts and facades, and proves
the promised behavior through installed artifacts and native checks.

Keep application consumption small: no Foundation runtime import, mandatory
universal client, common domain model, global registry or generated business
logic. A service profile uses its accepted schema and native generators; a
library can have no generation step. A new language extends the applicable
owner's native path and semantic evidence rather than requiring a new framework.
The common route must work for an ordinary external project without organization
credentials or private governance machinery.

Link the standard from organization agent instructions, the Engineering Quality
Standard and development-tools/documentation maps. SDK owners link their actual
adoption record and runnable guide from their own agent and contributor routes.
Place selected checks on the repository's existing required native route.
Keep unknown support and incomplete adoption explicit; do not report a universal
readiness percentage as qualification.

## Alternatives and why this choice won

The comparison concerns the incremental authoring/DX gap after the existing
Foundation mechanisms. These are engineering estimates, not measured cost,
capacity or release promises. P is handwritten reusable tooling/integration;
T is tests and fixtures. Generated output, documentation, native toolchains,
platform packaging, publication and product migrations are excluded. One
experienced engineer with existing prerequisites and focused review is assumed;
estimate confidence is low until the bounded implementation is measured.

| Option | Incremental P / T; engineer-days | Fitness / reliability within stated scope / complexity (1–10) | Decision and falsifying observation |
| --- | --- | --- | --- |
| Keep per-repository recipes and optional common mechanisms | P 0–100 / T 0–200; 1–2 days for a bounded guide | 5 / 7 / 3 initially, rising maintenance | Small initial change, but contributors still reconstruct the path and copy checks. Reconsider if existing guides already let independent authors complete every selected profile without duplication; the scattered current entrypoints do not establish that. |
| Required profile-based engineering route, one guide and installed behavioral E2E | P 0–250 / T 300–900; 2–5 days for the bounded missing journeys | 9 / 8 / 5 | **Selected.** Reuses existing owners and native tools, leaves SDK runtime small and makes supported claims testable. Reconsider the convenience claim if a clean external consumer still needs undocumented setup or source aliases. |
| New development-only SDK scaffolding/generation CLI above all native tools | P 500–1,500 / T 700–1,800; 5–12 days for a first bounded set | 6 / 7 / 8 | Potentially fewer initial commands, but another configuration/execution owner and template-maintenance surface before repeated missing semantics are established. Revisit only after measured repeated friction survives the shared guide and existing scaffolding/QGR routes. |

Scores are ordinal judgments; the narrower optional-recipe scope does not promise
the same consistency as the selected organization route. A universal runtime
framework or custom replacement for Buf, UniFFI and language package managers
is outside accepted ownership constraints and is not treated as an equally
credible alternative.

## Critique and consequences

- **Ownership:** one engineering route must not become one business API. Native
  generators, SDK owners and product policies retain their distinct authority.
  Existing FMS/CMS and accepted consumer contracts stay unchanged.
- **Ergonomics:** mandatory policy can turn a small library into an exhausting
  checklist. Profile selection and the smallest useful runnable journey limit
  that cost; no empty generator or irrelevant language/tool installation is
  required. The actual documentation path must be exercised.
- **Evidence:** generated bytes and successful compilation are weaker than a
  real call from an installed package. Preserve both checks but state exactly
  what each proves. Supported languages and operating systems need explicit
  target evidence; no extrapolation from one fixture.
- **Operations and trust:** generator plugins execute code. Exact reviewed
  tools and consumer-owned native configuration retain their existing execution
  boundary. A read-only check cannot rewrite the baseline it judges.
- **Community:** internal credentials or mandatory organization policy would
  defeat the universal-tooling goal. Portable mechanisms stay independent of
  the optional organization policy and private product catalogs.
- **Strongest counterexample:** if the new author must navigate many documents
  and assemble manual evidence even after this route lands, a thin development
  CLI may be warranted. Measure that friction first; do not build a speculative
  generator platform merely to claim a single command.

These are author-side decision critiques, not independent implementation
approvals. Record actual independent review and executed E2E on the owning PRs.
Sync adoption follows the qualified Foundation route; no runtime rewrite is
implied by the word "adopt". Product Fully Local storage and sync topology remain
in the Sync/Orchestrator owner records, not this organization SDK decision.

## Delivery and status boundaries

The standard is accepted by the owner's explicit instruction. The Foundation
guide and missing qualification work, Sync adoption, exact published artifact
availability and any later additional language targets have separate evidence
in their owning changes. A merged standard alone proves none of them. Existing
SDKs must reconcile this requirement in their assigned SDK work; no fleet
migration or new versioned architecture baseline is claimed here.
