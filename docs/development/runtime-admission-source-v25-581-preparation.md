# Source25 shared immutable source-lock plan

Use one active no-bypass ruleset for `refs/heads/governance/runtime-admission-source-successor-v*`. This replaces the proposed per-version V25 lock and is reused by future successor versions.

Keep exact V24 ruleset ID 28868135 unchanged: the frozen V24 verifier intentionally requires its exact identity. The wildcard is additive and may also match V24; V24's exact lookup ignores the wildcard and continues to verify its existing lock. V25 requires exactly one shared wildcard rule and independently verifies that the V24 exact lock remains present.

The shared rule must be active, have no bypass actors, and contain exactly deletion, non-fast-forward and update restrictions. The `update` rule must explicitly set `update_allows_fetch_and_merge: false`; an omitted parameter is not accepted. It must not alter main protection, identity rules or any required status context.

Order: install and read back this one shared rule; qualify V25 source and its positive/runtime-negative/admission-negative controls; add V25 required context while retaining V24; retire V24 only after V25's real source and native evidence pass; merge #581 only when every final-head required check succeeds.

This branch only prepares code and tests. It cannot create or verify a GitHub ruleset. Do not publish the canonical V25 source ref before the actual wildcard ruleset is active and read back.
