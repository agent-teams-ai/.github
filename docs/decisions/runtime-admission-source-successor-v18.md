# Runtime and admission source successor V18

Status: unbound security and provider-correctness proposal. No V18 installer PR,
source SHA, immutable lock, source qualification, canary result or protected
installation is asserted by this document.

## Why a distinct successor is necessary

The V15 source at 7a9a6797f9dbb33a313e4e6b9d4558bf376655b3 and its dedicated
immutable lock 28593616 remain unchanged. Its actual source qualification
46947103298/1 passed, but that result is not V18 qualification or a completed
installation. V15 already uses the reviewed action-setup bootstrap at
73e46992e05b19abd31f2f3c20e0e7370d762115; its jobs still explicitly select
pnpm 11.18.0.

The maintainer advisory GHSA-vhr2-359g-qgjm identifies pnpm versions
`>=11.5.3 <11.28.5` as affected. V18 selects the separately verified published
pnpm 11.28.10 artifact for V18 source and the enumerated native workflows, including the
isolated Renovate manager. This version fact does not prove exploitation or
invalidate every historical result. The original self-installer warning did
not identify a unique advisory.

The original V15 positive canary 46950271306/1 failed its final provider
recheck. The visible PR fingerprint changed its updated_at field at the same
time as an existing review progress comment; the truncated historical
assertion cannot prove that every other field was identical. The externally
created second attempt also failed: its source and publisher requests received
HTTP 403 with x-ratelimit-remaining=0 and an explicit reset time. These failures
remain failures. V18 corrects the observed metadata comparison and bounded
read transport behavior without replaying or rewriting either result.

Primary references:

- https://github.com/pnpm/pnpm/security/advisories/GHSA-vhr2-359g-qgjm
- https://github.com/pnpm/pnpm/releases/tag/v11.28.10
- https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
- https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api

## Closed installer scope

The source enumerates exactly 21 first-commit paths and one second-commit
canonical caller. It admits no configurable path allowlist.

The first commit contains the six previously reviewed B304 correction paths:
the transition implementation and tests, the immutable skipped-provider gzip
fixture, the native evidence workflow, and its workflow/cohort tests. It also
contains this decision and the V18 installation record. Thirteen additional
security paths update the root and isolated manager manifests, current
engineering-quality profile, quality-scope implementation and tests,
Renovate test fixtures, current runtime documentation, and the CI, Node 24,
cohort-authority, inventory, fleet and repository-admission workflows.
The evidence workflow is counted once in the six correction paths.

Dependency graphs, lockfiles, workspace configuration, .npmrc, allowed build
policy, Node pins, all prior source modules and their historical receipts
remain exact. Current main retains its own strict/lint/format census.
Source preparation additionally covers the retained source generations and
the four V18 admission TypeScript files and the source-only formatter helper
in both the ordinary and dedicated strict projects. Its three source coverage images must not be copied over main's separately
reviewed coverage images. The historical V4/V14 replay runner and its tests
remain source-only: the current main tree contains neither retained test, so
its native runner and test file are unchanged.

The last observed main used during preparation was
d807964e546c04a54174b01cd274336fcbfca960. This observation is not a frozen future
installer base. A fresh actual main and first-commit/PR readback are required
before INSTALLATION_BINDING can become non-null.

## Source custody and bootstrap

V18 retains the exact V4 owner closure, all ten V15 source images, and the
borrowed V14 module and target. The actual defining references and immutable
locks for V4 and V15 are checked independently. Their identities are never
relabelled as V18 evidence.

Before any source package manager runs, the builtin preflight proves exact
HEAD, complete Merkle tree, physical regular files and a clean checkout;
retains the existing ambient-config and hook exclusions; and checks ordinary
ancestry through the previous owners and the actual installer base. All seven
bootstrap controls are bound to actual reviewed base bytes. Only the two
enumerated manager manifests may have their separately reviewed new images.
The metadata qualification then requires the real pnpm 11.28.10 and preserves
engine, peer, dependency-verification, script and hook controls.

Historical V4/V14 tests remain byte-exact. Any compatibility execution of their
old manager must be a separately verified real metadata-only route after
the unchanged guards; it must not install, build, run lifecycle scripts,
autoswitch a manager, spoof a version, skip a test or claim that the historical
manager was patched. Engineering original 46975504086/1 at source
afccaf2385a100220a5cb5809ec1f337c503bf33 completed that artifact verification:
registry signature, both publication/build predicates and the exact archive
were checked without invoking an old manager. The reviewed descriptor's
SHA256 is dd2d73856f6a7886dab1219e5a3cf3f1a11abf889cbb5c524f366eb6fe2233c8.
The source-only runner now binds its actual 8,771,179-byte archive, SHA256 and
SHA512 integrity. The separate frozen tests still require real execution in
V18 full preparation; this artifact result is not that execution.

## Provider and semantic boundaries

V18 first invokes the frozen PR validator, then compares an explicit projection
containing PR id, number, state, merged and draft flags, base/head SHA and ref,
file and commit counts, and the complete author identity. Only updated_at is
excluded from authorization equality. Its initial and latest raw values are
retained as observations. Current main, source refs, complete ruleset census,
full protection profiles, actual commit identities, input images and source
run/attempt coordinates remain enforced on every authority recheck.

Read recovery is limited to the same authenticated GET URL and explicit
provider rate-limit instructions. Its proposed budget is 65 minutes per
provider instance with at most three repeated reads of a request. There is
no POST replay, credential change, unexplained-403 retry or unbounded loop.
The source jobs allow the bounded wait plus their ordinary verification work.
All semantic and authority rechecks still occur after a wait. Budget expiry
remains a visible failure, not successful evidence.

Ordinary source evaluation calls the preserved V15 pure semantic function,
which calls the frozen V4 owner with the original evidence. It does not invoke
a V15 workflow, provider CLI, preflight, installer or package manager. The
unchanged V15 native-evidence parser independently requires genuine original
run, attempt, decisive job and materialization evidence. Both owners must
accept; neither substitutes for the other or for V18 source qualification.

## Preparation and installation order

Before full qualification, the source-only format preparation branch may
produce reviewed postimages and a patch. Maintained capture and formatting
logic lives in scripts/runtime-admission-v18-format-preparation.ts, with precise
unknown-input validation and both owning strict projects covering it. The
workflow completes the ordinary Stack strict typecheck before invoking either
helper mode. Its closed preparation census is 28 source paths and three
separate main-specific inputs; this adds no installer path. It uses the exact installed
stack-toolchain 0.1.1 formatter dependency, oxfmt 0.74.0, and the same fixed
package preset. That toolchain version exposes only format:check, so the
preparatory write uses the pinned formatter's explicit write mode over a
closed path set, then runs the ordinary format gate. The job has contents:read
only, emits an artifact, and cannot commit, publish an admission status or
modify a protection. Its dirty formatting checkout is not qualified source.
Review and commit its exact output before a full committed-head run.

The complete source test-file census has 77 files: 74 current, one frozen V1,
one frozen V4 and one frozen V14. The unchanged observed main census has
70 files: 69 current and one frozen V1. These are file counts, not asserted
test-case results. No retained case is removed or relabelled; the real verified
historical manager is scoped only to separate frozen V4/V14 metadata tests.

1. Review the complete first 21 images against fresh actual main. Publish the
   actual first commit and real Draft installer PR through ordinary Git.
2. Bind that observed PR, base, first commit and closed before/after image
   census in a distinct V18 source preparation. No synthetic identities are
   permitted.
3. Complete the pinned Node 26.11.1 and Node 24.21.0 full preparation using
   pnpm 11.28.10, including all retained and new tests and strict projects.
4. Generate the second canonical caller from the actual qualified preparation
   source SHA. Confirm the real Ready PR has exactly two linear commits and
   22 paths; let its genuine original checks finish.
5. Verify a dedicated no-bypass immutable V18 source lock with an owner-visible
   full read. The lock may be prepared earlier; its defining ref must not be
   pushed before the final Ready tuple and required original results exist.
6. Push the actual source to that defining ref and audit the genuine hosted
   source qualification. Then use new original positive, runtime-negative and
   admission-negative canaries, without substituting retries or historical
   outcomes.

This document authorizes no protection mutation. The local transition helper
only proposes adding V18 alongside all five current required contexts or
rolling back that addition. Both the V4 and native-evidence owners, authority
evolution, check, trusted-validation and commit identity remain required.
Independent review and thread-resolution protections are unchanged. Any
eventual owner-equivalent protected transition requires its separate accepted
procedure, complete current evidence and owner-visible readback. It must not
be improvised by removing a failing check. Ordinary protected merge and exact
resulting-main verification remain later steps.
