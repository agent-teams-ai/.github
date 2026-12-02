# V15 recovery without rewriting its retained source

This is source preparation, not installed authority or consumer recovery.
It continues PR #517 and preserves the original source
`7a9a6797f9dbb33a313e4e6b9d4558bf376655b3`, its immutable ref and lock.

The original positive control exposed two independent observation mistakes:
PR comment activity changes `updated_at` without changing the admitted target;
GitHub run `46950253790` reports `created_at=2026-12-02T19:18:36Z`, while
its original attempt reports `2026-12-02T19:18:37Z`. These are different endpoint
observations, not different run identities. The recovery source excludes the
comment timestamp from its authority comparison. It retains the run and attempt
creation times separately in the semantic witness and rejects later changes to
either. Run, original attempt, source, head, complete census, jobs, steps and
materialization remain mandatory. No time tolerance or inherited-error waiver
is introduced.

## Exact recovery exception

The original two-commit installer proposal is retained unchanged as historical
evidence. This successor permits exactly three linear commits in the same PR:

1. Original eight-image commit `8e78f9292c7a370ca66256c6c8d79f0a76e89d6c`.
2. Original caller commit `a5c2c269c9eb67fb958423ee434593be4d104910`, pinned
   to retained source `7a9a6797f9dbb33a313e4e6b9d4558bf376655b3`.
3. One caller-only repair generated from the actual new qualified source SHA.

All eight fixed image pins and the cumulative nine-path diff remain exact.
The successor checks the intermediate Git tree and the full final tree; any
other changed leaf, unknown intermediate, extra commit, merge parent or
noncanonical caller rejects. This is a finite exception, not a variable commit
budget or permission to rewrite #517.

The new defining ref is
`governance/runtime-admission-source-successor-v15-recovery-20261203`.
It requires its own no-bypass immutable lock, full pinned Node 24/26 preparation,
defining execution, actual positive and owner-specific negative controls and
the existing add-before-retire installation/restoration route. The original
source and its successful defining run remain historical evidence. Neither
source preparation nor its tests establish consumer admission.

Focused regression command:
`node --test scripts/runtime-admission-source-successor-v15.test.ts`.
The owning compiler gate is
`pnpm exec stack-toolchain compile --project tsconfig.runtime-admission-source-successor-v15.json`;
full source preparation retains `pnpm check` on both pinned runtimes.
