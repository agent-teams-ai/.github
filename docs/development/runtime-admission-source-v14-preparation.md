# V14 finite-target preparation — Orchestrator v6

Status: **inert, read-only preparation only**. This is neither protected-source qualification nor consumer E2E.

- Exact Central base: `6621fe57f25f4fbb44afb81733b6edaba2495832`.
- Exact prospective PR #498 candidate (isolated; NOT the live PR head): `f27d420a5908b9f38d9fad1e42928be532baa588`.
- Exact provider head tree: `e2f7e800fc55f1507bfe3fff7d7dcf54b4d15465`.
- Exactly 35 regular files: 11 modified and 24 added. The new `governance/docs-b304-policy-transition.json` retains **four null authorization slots**.
- Live PR #498 remains frozen at `f114f5cdab1d8e3d27c08a8f0d94f8fdc6e884ff`. This candidate has the new protected base, the same 35-path census and both reviewed documentation corrections. Its isolated native preparation passed; no live PR qualification is inferred. The provider check must fail closed until the exact current live PR/base/head tuple matches this candidate. Any replacement of the non-fast-forward PR topic needs explicit coordinated authorization.

The provider check uses a read-only GitHub token and examines the PR, base/head, commit and tree identities, regular-file modes, complete changed-file census, exact B304 blob, and final current snapshot. It cannot grant a status or update protection.

Source predecessor: immutable V13 `cc2c22a6dd59d4275a267742408a506034622842`. Its PR491 binding, current source lock, and existing permanent required contexts are unchanged. The new target file adapts only the closed 35-path PR498 binding. The preparatory workflow has no `statuses: write` permission, no admin permission and no condition that could treat its result as source admission.

## Further qualification required

After this preflight, implement and independently review a complete finite V14 controller source with closed PR498 and owner/commit/two-tree/canary permissions. Include native quality gates, actual protected-source lock and real positive/negative canary runs. Install V14 required only after valid negative blocking, then retire predecessor contexts; after the normal protected merge of #498 restore predecessors before retiring V14.

Only then perform the actual finite incident/Q selection of Orchestrator v6 and the same-root prepare/failure/new-process recovery/rollback/reapply proof, import real result into existing Orchestrator PR #111, run final native and protected checks and merge normally. Observed/CANARY evidence must come from the resulting real main revision, never from this preparation.

Unrelated IAM/Identity implementation and production F9 live-module lifecycle are outside this work.
