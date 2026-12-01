# V14 finite-target preparation — Orchestrator v6

Status: **inert, read-only preparation only**. This is neither protected-source qualification nor consumer E2E.

- Exact Central base: `6621fe57f25f4fbb44afb81733b6edaba2495832`.
- Exact current PR #501 candidate: `f27d420a5908b9f38d9fad1e42928be532baa588`.
- Exact provider head tree: `e2f7e800fc55f1507bfe3fff7d7dcf54b4d15465`.
- Exactly 35 regular files: 11 modified and 24 added. The new `governance/docs-b304-policy-transition.json` retains **four null authorization slots**.
- Live PR #498 remains frozen at `f114f5cdab1d8e3d27c08a8f0d94f8fdc6e884ff`. PR #501 is its non-destructive current-main replacement: one commit, the same 35-path census and both reviewed documentation corrections. The executable target binds PR #501, its exact branch, base, head, tree and commit census. Isolated preparation does not establish protected-source qualification.

The provider check uses a read-only GitHub token and examines the PR, base/head, commit and tree identities, regular-file modes, complete changed-file census, exact B304 blob, and final current snapshot. It cannot grant a status or update protection.

Source predecessor: immutable V13 `cc2c22a6dd59d4275a267742408a506034622842`. Its PR491 binding, current source lock, and existing permanent required contexts are unchanged. The new target file adapts only the closed 35-path PR501 binding. The preparatory workflow has no `statuses: write` permission, no admin permission and no condition that could treat its result as source admission.

## Current owner-only main protection

The owner-authorized settings observed on 2026-12-01 replace the earlier PR-only
owner profile. V14 validates this exact pair of repository-owned active rulesets:

- Protect main `19979783` includes only `~DEFAULT_BRANCH` and `refs/heads/main`,
  with no exclusions, and retains its bare `update` restriction alongside deletion,
  force-push, linear-history, pull-request and required-status protections.
- Commit author identity `24363205` includes only `~DEFAULT_BRANCH`, with no
  exclusions, and retains only the strict `commit-author-identity` requirement.
- Both carry exactly one `always` bypass actor: User `13103045` (`777genius`).
  The owner-full readback must observe `always`; hosted Actions must observe
  `never` when that field is visible. Missing private fields in a public read are
  explicitly not owner-full attestation.

The proposal generator preserves these settings while exchanging only the three
predecessor contexts for the temporary V14 context. Other actors, stale PR-only
grants, missing update restrictions, mismatched scopes and changed check issuers
are refused. The defining V14 and retained V4 source locks still forbid every
bypass, including the owner; this main-only profile never applies to them.

The earlier source `e090e89a1d0f1b305df78b2a2586bab0ca0f8cb7` passed isolated
preparation before these settings changed. Its older protection assertions do not
qualify the new profile. The revised source needs its own complete preparation,
fresh owner-full readback and hosted qualification. The immutable predecessor
callers also retain their historical assertions; restoring their contexts does
not prove that ordinary post-transition PRs pass them.

## Further qualification required

After exact-source review and preparation, mark the bound PR #501 Ready before
the defining source push: Draft is refused by the live target verifier. Install
the immutable V14 lock before publishing its exact defining ref, then obtain
actual hosted qualification and real positive/negative canary results. Canary
wrappers must pin this newly qualified source SHA; older prepared wrappers cannot
be reused. After actual negative refusals and positive success, add V14 alongside
all predecessor contexts. Verify that V14 is required and the same negative HEADs
block the ordinary merge path, then retire the predecessor contexts. The owner's
explicit bypass remains available but is not used as qualification or for merge.
After the normal protected merge of #501, restore all three
predecessors before removing the temporary V14 requirement. Verify their actual
post-transition behavior before continuing; no source lock or retained authority
may be weakened to make that verification pass.

Only then perform the actual finite incident/Q selection of Orchestrator v6 and the same-root prepare/failure/new-process recovery/rollback/reapply proof, import real result into existing Orchestrator PR #111, run final native and protected checks and merge normally. Observed/CANARY evidence must come from the resulting real main revision, never from this preparation.

Unrelated IAM/Identity implementation and production F9 live-module lifecycle are outside this work.
