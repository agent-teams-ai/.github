# Documentation model and deterministic agent context

Status: maintained organization guidance; not an immutable Docs Protocol contract.

This guide standardizes how our agents find and use documentation without
turning the universal Docs Protocol library into an organization-specific
framework. It defines recommended roles and a reading order. Each repository
still owns its local paths, document types, statuses, owners, metadata schema,
templates, accepted decisions and delivery gates.

## 1. Document roles

Use one canonical source for each responsibility:

| Type | Responsibility | Recommended statuses |
| --- | --- | --- |
| `architecture` | Stable system shape, boundaries and invariants | `proposed`, `accepted`, `superseded` |
| `adr` | Durable decision, rationale and consequences | `proposed`, `accepted`, `superseded` |
| `open-decision` | Unresolved owner decision | `open`, `resolved` |
| `implementation-plan` | Current bounded execution route for one capability/workstream | `draft`, `active`, `complete`, `superseded` |
| `research` | Evidence and alternatives informing a decision | `active`, `archived` |
| `qualification` | Reusable executed evidence bound to an exact source/environment | `active`, `qualified`, `failed`, `superseded` |
| `index` | Human navigation to canonical sources | `active` |

These names and statuses are recommendations, not universal enums. A repository
may use only the types it needs or map them to its existing vocabulary. Do not
create an extra document merely to satisfy this table.

### Common metadata and relations

Retain the existing common fields where the consumer profile supports them:
`id`, `type`, `status`, `owner`, `summary`. Use `related` for soft
navigation and `blocked_by` only for a real blocking document admitted by
the consumer's blocker policy. External GitHub issues and PRs are linked in
the document body; they are not Docs Protocol catalog IDs.

Relations are not a general graph traversal API. A filter such as
`find --related ID` selects documents that refer to that ID; it does not
fetch the outgoing links of the selected document.

A metadata schema validates allowed values. It does not enforce status
transitions, establish approval, prove work completion or create task ownership.
For example, `qualification: qualified` is a claim whose linked evidence must
still be checked against its exact source and run.

## 2. The current implementation plan

Maintain one canonical active implementation plan per capability/workstream.
The owning index links to it. Split plans only for genuinely independent
streams and link them explicitly. If several plans appear equally current,
stop and reconcile the index/owner; do not choose by modification time,
filename or fuzzy ranking.

Start the plan with a concise **Current execution** section. Roughly 30–60 lines
is a guideline, not a limit or CI gate. Use
[the implementation-plan template](../templates/implementation-plan.md).

The live section records:

- **Outcome:** one observable result.
- **Scope / non-goals:** what this owner changes and what remains external.
- **Current baseline:** main SHA, relevant PR/branch and accepted contract.
- **Already delivered:** reusable code and evidence; do not repeat it.
- **Remaining increments:** ordered, independently useful work with one owner.
- **Dependencies:** exact external owner and missing capability.
- **Acceptance:** positive and negative outcomes, commands/environments and gates.
- **Stop condition:** the finite guarantees after which the work is complete.

Historical attempts, closed PRs, old CI states and superseded estimates belong
in a clearly labeled historical section or linked qualification. They are
useful evidence, not active instructions. Do not maintain a second task
database or duplicate GitHub status in multiple plans.

## 3. Deterministic agent reading order

For an assigned task:

1. Read the nearest repository `AGENTS.md` and applicable organization policy.
2. Open the canonical documentation index and identify the owning capability.
3. Select the single active implementation plan linked by that index or task scope.
4. Read only the accepted ADRs and open decisions linked by the plan/index.
5. Read the qualification record explicitly linked by the plan. Verify its exact
   source SHA, artifact identity where relevant, environment, command and
   workflow run against live GitHub state. Do not infer freshness from date order.
6. Refresh live main/PR/check state and inspect source before editing. A document
   is not a live GitHub status API.
7. If sources disagree, stop the affected decision and reconcile with the owner.

Where a consumer has adopted these type IDs, exact Docs Protocol discovery is:

```bash
docs-protocol find --type implementation-plan --status active
docs-protocol find --type adr --status accepted
docs-protocol find --type open-decision --status open
docs-protocol find --type qualification --status qualified
```

Exact filters combine as AND and catalog results use stable ID/path order.
Use the owning index or explicit ID to disambiguate multiple capabilities.
The same filters can be used with `docs-protocol context` for bounded
navigation. Context contains summaries, metadata and source links, not
document bodies or proof of current execution. Open the linked Markdown before
acting. Fuzzy ranking is advisory discovery only.

### Source-of-truth roles

- Accepted ADRs and published contracts govern intended semantics.
- Current source, main, PRs and CI establish what is actually implemented.
- The active implementation plan sequences only the assigned work.
- A qualification record proves only the observed result for its exact
  source/artifact/environment.
- Indexes provide navigation, not authority.

Do not silently let a newer plan override an accepted ADR, or infer
implementation from prose. If an accepted decision and implementation diverge,
record and reconcile the discrepancy with the owner.

## 4. Consumer profiles and rollout

A consumer that uses Docs Protocol declares its own `artifactTypes`,
initial statuses, identity grammar, placement, templates, owner sets and
reachability in its local Document Authoring profile. Its local metadata JSON
Schema validates type-specific fields and status values. Docs Protocol remains
generic: it does not hard-code ADRs, implementation plans, research, product
names or organization workflows.

The organization template is copied/adapted into the consumer's local authoring
profile. There is no remote template inheritance, central registry, shared
task database or requirement to install Docs Protocol just to follow this
reading order.

Adopt the convention for new or materially touched documents when the owner
chooses the profile. Do not mass-migrate historical documents. A durable
qualification record is for a reusable acceptance result or cross-cutting
guarantee, not every CI run; link the exact PR/workflow directly when that is
sufficient.

Do not add automatic AI classification, semantic plan parsing, graph
traversal, universal status transitions or heading-validation gates in v1.
Add a narrow consumer validator only after a repeated concrete failure proves
it is needed. The goal is less ambiguity and less repeated work, not another
documentation framework.
