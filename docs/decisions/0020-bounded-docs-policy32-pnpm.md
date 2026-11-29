# ADR-0020: Bounded Docs policy 3.2 package-manager support

Status: Accepted implementation scope; protected source delivery and package qualification pending

Date: 2026-11-29

Decision owner: Organization governance

## Authority and context

The owner renewed the Runtime and Token end-to-end task, including its necessary
producer, Central, release and consumer prerequisites. This decision records
the Central part of that assigned scope. It grants no publication result,
Cohort qualification, selection, source-control change or consumer adoption.

At Central base `14a30449f4dc9736fd680b62aa3ea86567cc10e5`, generation 3 admits
semantic policies 3.0.0 and 3.1.0 with exact qualification pnpm 11.20.0. The
real Token compatibility run `46237718005/1` exposed the installed pnpm 11.20.0
offline metadata-policy defect on both Node lanes. The existing test requires
an offline refusal without registry access and a cached offline success; an
HTTP 404 is not an equivalent result. Producer ADR-0079 selects a separate
policy 3.2.0 with exact managed pnpm 11.24.0. Its source-preflight and restoration
contracts retain the consumer's captured original package manager.

Changing the old runtime constant would reinterpret published records and
receipts. Selecting a package manager from a broad version range, caller input
or desired rollout row would also break the existing closed authority boundary.
Add one explicit semantic successor and derive execution from the actual
authorized selected record.

## Decision

| Policy version | Node range      | Exact qualification runtime           |
| -------------- | --------------- | ------------------------------------- |
| 3.0.0          | `>=26.0.0 <27`  | Node 26.11.1, pnpm 11.20.0, Linux x64 |
| 3.1.0          | `>=26.12.1 <27` | Node 26.12.1, pnpm 11.20.0, Linux x64 |
| 3.2.0          | `>=26.12.1 <27` | Node 26.12.1, pnpm 11.24.0, Linux x64 |

All three use `node-26-managed-qualified`, pnpm range `>=11.17.0 <12`, the
existing policy ID and the nonzero digest of actual published policy bytes.
The typed owner `scripts/docs-managed-runtime-policy.ts` admits only these
three exact tuples. The registry schema correlates both physical Node and pnpm
with the semantic policy version. The semantic validator independently rejects
cross-paired tuples even if the record digest is recomputed.

The trusted authorizer emits both `qualification-node-version` and
`qualification-pnpm-version` only after validating the record selected by the
committed consumer state. Pending forward or rollback policy does not choose
either output. The managed qualification setup, trusted-install preparation
and qualification runner use that exact selection. Existing none and legacy
lanes retain pnpm 11.18.0; generation 2 retains pnpm 11.20.0 and Node 24.21.0.
The four-job capability split, authority bootstrap and physical host observation
remain unchanged. A mismatched authorized or observed pnpm fails before adapter
execution.

Cohort generation 3, profile 4, managed state 3, receipt 1, five package
coordinates, seven dependency edges and all digest domains remain unchanged.
Closure v2's `pnpm@11.20.0` is its canonical resolver/protocol label, independent
of the selected consumer CLI. Keep that resolver, label, schema and evidence
owner byte-for-byte unchanged. Actual target installation and receipt evidence
must separately establish pnpm 11.24.0; a renamed closure is not evidence.

Historical registry rows, events, policy schemas, receipts and source owners are
not rewritten. The existing strict project already owns the typed selector and
its tests. The large legacy JavaScript adapters receive localized calls to that
owner and fixture extensions; their unrelated parsing and network code remains
outside the TypeScript program, with no new typed-coverage claim.

## Delivery order and limits

This source-only support must reach protected Central main before any new A1
proposal: the append-only qualifier loads its source from the current protected
base and rejects mixed source/data changes. Independently review the exact
support tuple, pass the complete native Node 26 and Node 24 routes, and deliver
it through the existing finite source-successor process. Preserve both frozen
owners, qualified accepting/rejecting canaries, exact source locks, ordinary
rejection paths and serialized required-context checks. A source-support PR
does not authorize itself or inherit another target's source proof.

The previous functional target `9fe56c877016fa797c1979173d89c21ff4895fad` and
preparation `76758838c43ae9cca5b0bd9447081a52d9765073` remain historical, paused
checkpoints. Their exact bindings cannot admit this different source tuple.
Coordinate the replacement finite source and shared base lease with the sole
publisher and the other active Foundation/Orchestrator owners before controls
or main move. This patch creates no source ref, protection or active authority.

After the real producer release, use actual archives, integrity, signatures,
provenance and the unchanged canonical resolver to prepare a new joint Runtime
and Token record. Run ordinary A1 qualification and same-PR B evidence validation;
then verify actual protected-main delivery before rebinding the finite consumer
transition. Preserve the joint same-target, serial rollout and two-canary
requirements. Do not edit the previous qualified Cohort or treat synthetic test
records as publication data.

## Verification

Extend the existing tests for all three exact policy tuples, rejecting unknown
versions and mismatched Node/pnpm even with recomputed digests. Exercise the
actual selected-record outputs during forward and rollback pending states,
trusted install preparation, qualification runner and receipt verification.
Reject forged authorization and observed-host pnpm before adapter execution.
Keep the canonical closure, historical receipts and workflow capability guards.

Focused source tests and complete native Central gates are required execution
evidence. They do not substitute for the new package release, actual pnpm 11.24.0
managed cycles, the Token offline regression, a fresh final-lock audit, native
product E2E or full rollback proof.
