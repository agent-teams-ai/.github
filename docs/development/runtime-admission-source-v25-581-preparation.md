# V26 revision 2: source lock and PR integration

## Scope and observed failure

The owner authorized completing #584 and #581, including their necessary
GitHub settings and merges, on 2026-12-09. Source `e093a058` remains immutable.
The revision uses `governance/runtime-admission-source-successor-v26-r2` and
the corresponding `-installer` ref, retaining the V26 status identity.

Shared ruleset `29120089` is active, has no bypass actors or exclusions, and
matches only `refs/heads/governance/runtime-admission-source-successor-v*`.
It restricts updates, deletions and force pushes. GitHub's settings form
returns its update rule as `{"type":"update"}`. The original verifier wrongly
requires an explicit `update_allows_fetch_and_merge: false` parameter.

Accept exactly the parameterless update rule or the explicit false form;
reject true, null, unknown properties, extra rules, exclusions and bypasses.
GitHub documents parameters as optional in its
[repository ruleset API](https://docs.github.com/en/rest/repos/rules#update-a-repository-ruleset).
Keep exact V24 lock `28868135`, existing source refs and dependency pins intact.

## Bounded implementation

- Correct source-lock representation handling and its rejecting cases.
- Bind execution and the existing preparation workflow to the new r2 refs.
- Preserve #581's reviewed `d5d56070`, `51283d1b`, `93427fd5` commits and permit
  exactly one caller-only repin after them. Reject altered or extra history.
- After #584 merges, require one merge update after that repin, with ordered
  parents `[repinned_installer_head, current_main]` and a final tree containing
  only current main plus the reviewed lockfile and canonical caller.

Estimate: 120–170 changed code/test/workflow lines plus this plan. Complexity
3/10, expected reliability 9/10, confidence 9/10; these are engineering
estimates rather than executed qualification.

## Execution and evidence

1. Run focused tests, strict compilation, lint and formatting. Independently
   review the complete revision before publishing the immutable refs.
2. Qualify the full preparation suite on Node 24.21.0 and 26.11.1 with pnpm
   11.28.10. Preparation alone does not grant trusted-source admission.
3. Publish the tested commit to both new r2 refs; read back heads and protection.
4. Qualify the real source against #584 head `776b3eee` and base `ced908be`.
5. Keep both V24 and V26 required during the add phase. After V26 and the
   original native evidence pass, retire only V24's required context, retaining
   the other checks, their GitHub Actions identity, strictness and review rules.
6. Squash-merge #584 through the existing authorized owner route after its
   exact-head gates pass; do not describe this as independent GitHub approval.
7. Append #581's caller repin and required merge update without rewriting its
   reviewed history. Use fresh CI; old CI reruns retain the stale merge SHA.
8. Qualify the actual r2 installer with original successful native evidence,
   merge #581 after its required checks pass, and inspect resulting main CI.

Accepting and rejecting cases run in the full source suite. Separate hosted
V26 control branches have not run and are not claimed as PASS. The two real
integration proofs are source → #584 and installer → #581. V26 retries retain
current-attempt job binding; the native evidence verifier's original-attempt
requirement remains unchanged.

## Current checkpoint

Shared lock and the additive V26 required context are saved and read back;
both V24 and V26 use GitHub Actions `15368`. Other main settings are unchanged.
Product diffs are reviewed with no actionable finding. Revision 2 validation,
hosted source/installer proofs and both merges remain pending.
