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
| Actual source candidate S | `3fd009bcff8378fa9529d3e8f7f1c2f58a4664d8` |
| Source candidate tree | `3f813da0e933318023de7da039533be556c3d9f2` |
| Main/base | `5a6f97e4caac1bf16ef6360298ed0047be10ece5` |
| Base tree | `2cbbb76f2f7781b940b421492a2025300e124ce3` |
| Original packet base observation | `2026-12-01T23:57:30.839Z`; fresh guards remain required |
| All three seed trees | `1780d53e45f303a5e8161ae80fa93f47d57ffdb1` |
| Source-derived wrapper blob | `1cf42495087994af07f399760ff7a37ef09280cd`, 592 bytes |
| Frozen inert README blob | `8fab0ed05920ea95432379c3055236f40c51f252`, 9178 bytes |

The actual V16 exports determine the source/workflow identities, three canary
refs and exact wrapper bytes. The inert README retains its historical V13 text
verbatim because the source binds that exact image.

| Case | Final tree | Changed files | Expected live source result |
|---|---|---:|---|
| Positive | `296ee16a8ff7ad2c5b9acddca60389a01b889ee9` | 2 | Success |
| Runtime negative | `db7e660c039570d9b9668836bad13b757ece9db9` | 3 | Failure from retained runtime V4 owner |
| Admission negative | `f27d521c1cd151d4b8387f157fcb690868129ba0` | 3 | Failure from retained runtime V4 and admission V1 owners |

Each case has exactly two planned commits. Every seed changes README only; the
final commit adds the wrapper and, for a negative, one inert protected-file
mutation. Runtime-negative appends one LF without changing JSON values.
Admission-negative appends only the V16 comment, leaving original code intact.

## Contents and restoration

`canary-preparation.json` is self-contained. It contains the index, all three
complete request manifests, original observations, a fresh main observation,
verification results, and the exact base64 bytes of **36 retained logical files**.
The four repository payloads are mapped through `payload_files` to those logical
files. Each logical file records its byte count, Git blob SHA, SHA-256 and mode.

Restore the `logical_files` into a separate offline preparation directory and
verify their recorded digests. Decoding the data is not authorization to install
its workflow or source payloads into a live repository. The commit/ref templates
contain `null` where real server-created SHAs are still required; substitute only
actual observed identities at the appropriate live step.

The original source-preparation run
[46773316944, attempt 1](https://github.com/agent-teams-ai/.github/actions/runs/46773316944)
passed on Node 24.21.0 and 26.11.1 at exact S: 6,381 current plus 9 frozen tests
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

## Current publication and preserved evidence

This ordinary successor updates only the two inert data files, parented by the
previous publication `fc1c32dc617caac483291a807346da13f8e59e15`. The publication
branch is a data transport, not the defining source; every live proposal pins S.
The finite target is current PR501 head
`77bdf8a39a80c1b090e3f3bfaf82efc0fe58f4db` on the recorded base.

The original reviewed offline packet has SHA-256
`ee1a5a0e8f1b30e9f73607beff9ebea63ae6527765fbc0ca57d3fb4a6fc94556`.
Its bytes, manifests, source observations, exact administrative proposals,
independent tree review and handoff are embedded unchanged. The source generators
are excluded. The original handoff/index were frozen before the terminal CI;
their wait/not-asserted wording records that time. The separate `preparation_ci`
and retained original-run summary report the later verified SUCCESS. Neither
rewrites an observation or creates immutable source authority.

The actual source's ten inputs, all 22 frozen owner images and seven bootstrap
controls were verified. Complete Git-native reconstruction agrees on the
468-leaf base/seed and 469-leaf final trees. All five current main identity and
CI-selection documents remain exact. Original preparation jobs `143092225626`
(Node26.11.1) and `143092226219` (Node24.21.0) passed all 26 provider steps and
the complete suites above, issuer15368/owner9919. All live authority/canary IDs
remain null.

The retained proposals preserve main ruleset19979783 through **5 → 6 → 3 → 6 → 5**
contexts and preserve every non-context field and separate identity24363205.
After genuine source/canary/blocking evidence, current-head Team20957627 approval
is required before finite retirement or ordinary PR501 merge. Verify resulting
main and restore all three predecessor contexts before removing V16. The later
V15 installation is separate. This packet requests no reviewers or approval.
