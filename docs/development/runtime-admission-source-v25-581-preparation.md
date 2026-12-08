# Source25: shared immutable source-lock transition for #581

Status: preparation only. No canonical source ref, ruleset, required status or main change is published by this branch.

## Decision

Use one active no-bypass ruleset for:

`refs/heads/governance/runtime-admission-source-successor-v*`

This is a single shared immutable lock for V25 and all future successor source refs. It adds no per-version rules. The existing exact V24 ruleset (ID 28868135) must remain unchanged because the frozen V24 verifier intentionally requires its exact identity. The shared wildcard may also match V24; this is additive and safe because V24's frozen lookup filters its exact ref and ignores the wildcard entry. The V25 verifier requires exactly one shared wildcard entry and separately proves the exact V24 predecessor lock is still present.

The shared rule has no bypass actors and exactly the three existing source-lock restrictions: deletion, non-fast-forward, and update (with update/fetch-and-merge disabled). It must be active. Do not replace or weaken main protection or the commit identity ruleset.

## Proof and order

1. Install the one shared wildcard ruleset in GitHub settings before publishing the canonical V25 source ref. Preserve the existing V24 exact lock.
2. Read back the actual ruleset from GitHub and verify active enforcement, exact wildcard include, empty exclude, no bypass, and all three restrictions.
3. Qualify V25 source S, including frozen V24 source and historical tests, exact product D, caller-only F, and positive/runtime-negative/admission-negative controls.
4. Add the V25 required context while keeping V24 and all existing required contexts. Only after V25's own real controls and native evidence pass may the old V24 context be retired through the existing add-before-retire transition.
5. Merge #581 only after all final-head required checks pass. Close #525–#528 as replaced by the merged candidate.

## Why one shared lock

Creating one ruleset per version would continue growing the repository's existing set. Replacing V24's exact rule would break its frozen verifier. One wildcard rule is the smallest compatible extension: it is additive, protects the historical source refs too, and future versions reuse the same lock.

This branch contains no ruleset mutation capability. The connected GitHub integration exposes ruleset GET only. Do not simulate administrative proof with fixture data or publish the canonical source before the real ruleset exists.
