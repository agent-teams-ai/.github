# V16 canary preparation — inert data

This directory contains **offline preparation data only** for three disposable
V16 qualification canaries. It creates no workflow, source authority, status,
branch, pull request, review, or approval. Its JSON embeds executable-looking
payloads as data; those payloads are not maintained or executed from this
publication directory. No generator is published.

The immutable V16 source lock, defining-source run, genuine canary runs, required
blocking evidence and required human/team approval remain separate live work.
Unknown live commit, PR, run, lock and approval coordinates are explicitly `null`.
**No approval, source qualification, merge or physical E2E completion is claimed.**

## Fixed coordinates

| Item | Exact value |
|---|---|
| Repository | `agent-teams-ai/.github` |
| Preparation publication branch | `prep/runtime-admission-v16-canaries-20261201` |
| Publication parent and source candidate S | `98346ba103cf5790ddcb2fdd4bccd74f7fbd1ecb` |
| Source candidate tree | `e89b38bc8855d42a8784233ab33edb5989ea8e60` |
| Main/base | `6621fe57f25f4fbb44afb81733b6edaba2495832` |
| Base tree | `470d0867396ea24c13fd46a992039f7ead6ad911` |
| Last base observation | `2026-12-01T21:40:42Z`, still exactly the prepared base |
| All three seed trees | `70552d397dcb99ebc1ceb5391d14d33ce14b1416` |
| Source-derived wrapper blob | `ea02611db45ed9f5a74e3135c28649d8feb5890c`, 592 bytes |
| Frozen inert README blob | `8fab0ed05920ea95432379c3055236f40c51f252`, 9178 bytes |

The actual V16 exports determine the source/workflow identities, three canary
refs and exact wrapper bytes. The inert README retains its historical V13 text
verbatim because the source binds that exact image.

| Case | Final tree | Changed files | Expected live source result |
|---|---|---:|---|
| Positive | `61c2f9b7203356f14594dcc51e089273df64b3dc` | 2 | Success |
| Runtime negative | `d88717979241dc2c8f8e14dd53379e0bd592d4a2` | 3 | Failure from retained runtime V4 owner |
| Admission negative | `9ef8de448238bdaefbe42c2f23fe40f7b2c93d2a` | 3 | Failure from retained runtime V4 and admission V1 owners |

Each case has exactly two planned commits. Every seed changes README only; the
final commit adds the wrapper and, for a negative, one inert protected-file
mutation. Runtime-negative appends one LF without changing JSON values.
Admission-negative appends only the V16 comment, leaving original code intact.

## Contents and restoration

`canary-preparation.json` is self-contained. It contains the index, all three
complete request manifests, original observations, a fresh main observation,
verification results, and the exact base64 bytes of **11 original logical files**.
The four repository payloads are mapped through `payload_files` to those logical
files. Each logical file records its byte count, Git blob SHA, SHA-256 and mode.

Restore the `logical_files` into a separate offline preparation directory and
verify their recorded digests. Decoding the data is not authorization to install
its workflow or source payloads into a live repository. The commit/ref templates
contain `null` where real server-created SHAs are still required; substitute only
actual observed identities at the appropriate live step.

The original source-preparation run
[46747145884, attempt 1](https://github.com/agent-teams-ai/.github/actions/runs/46747145884)
passed on Node 24.21.0 and 26.11.1 at exact S: 6,377 current plus 9 frozen tests
per lane, with zero failures, cancellations or skips. That result establishes
preparation quality only. Offline validation also checked the canonical wrapper,
full base/seed/final Git trees, every blob, the exact changed-path census and inert
negative mutations. A second independent tree reconstruction agreed.

## Live execution order

1. Re-read main and exact S before publication or execution. Establish the
   reviewed immutable source lock and genuine defining-source qualification;
   these data files do not create either.
2. Create a distinct seed commit for each exact canary branch, parented only by
   the recorded base and containing no wrapper. Create exactly one OPEN, Ready
   owner PR for that seed branch against main before its final push.
3. Verify genuine defining V16 SUCCESS. Create the final commit with the actual
   seed commit as its sole parent, and verify the canonical author/committer
   metadata and actual GitHub account associations.
4. Fast-forward final refs **one at a time**. Wait for each original canary run
   to reach its expected terminal result before pushing the next. Defining and
   canary push runs share the V16 qualification concurrency group.
5. Keep main, source, PR metadata and final heads stable during observation.
   Negative outcomes must come from their real retained owners. Establish
   required-and-blocking evidence before the reviewed predecessor retirement.
   **Never merge the disposable canary PRs.**

Preserve the current main-maintainer review requirement, dismissal restriction,
all other non-status rules, the separate identity rule and immutable source
locks. Do not restore the retired main update rule or use an owner-bypass merge.
The real target still needs its required human/team approval before ordinary
merge; this package provides none.
