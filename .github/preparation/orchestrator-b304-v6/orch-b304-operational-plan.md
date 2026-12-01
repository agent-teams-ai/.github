# Orchestrator: B304 archive, activation and v6 selection

Prepared on 2026-12-01 from the reviewed five-file B304 correction. This plan and the retained provider capture are preparation material, not an active authority or hosted qualification.

## Preconditions and scope

Central #501 and the permanent V15 installer must first be installed through the protected source route. Use the actual installed main commit as the verifier coordinate, not this preparation branch. Planned post-installer verifier blob: 955c88a99f33011cfa0294875d27906da4807b95; reread it from that actual installed source. This inert checkpoint deliberately does not install that code. Expected native evidence workflow blob: 0efa47d4f6e80021846507845bca2c2e910f95d1.

All four authority slots start null. Only orch is activated; runtime/token/ef stay null. The exact operation changes Orchestrator desired_cohort_id from docs-2026-11-27-orchestrator-v3 to docs-2026-11-29-orchestrator-v6. Observed fields and all other policy fields stay unchanged.

Central #496 is not needed. Current ordinary schema and governance-reference validators accepted the exact one-field v6 selection with the single pending Orchestrator wave; evidence: ordinary-v6-selection.json. Recheck if another consumer rollout changes.

## Retained exact coordinates

| Item | Value |
| --- | --- |
| Consumer | agent-teams-ai/agent-teams-orchestrator (1310245598) |
| Source main | 88e3d6081055b3d16b0369197729adab2fa2867d |
| Source tree | 539571f60c2576af3ba427d8220923bc592f5637 |
| Historical admitted source | c8f4fff01cb4df6abc1247a74ab744bee57950ae |
| Old runner | b30455e32cf5d54ade6d8301637701347e4ce57c |
| Whole before-policy blob | 01009b53b088bfaef1b0b7caab2f6fa1051e5473 |
| Whole after-policy blob | 3bc73342879722b7ea65fed075c7003f21f54ddc |
| Current registry blob | da9e7b345fb93821e730ca59074c8113ac23f883 |
| Current exceptions blob | 7fb208e80500a9ff3dfc449e03c9700e6e15e82e |
| Failed-run controller | 57e3f5b91a9a0699b50d3553009b13112e0b1823 |
| Failed-run registry blob | 7b974a6cbf7e2204890466379303d4c322e3de3d |
| Old policy schema | d45b368c2967f6347236b978971c6c0545f60b10 |
| Old registry schema | 99ead31926964965e9061d5f3097f1beef1c31e8 |
| Unchanged legacy helper | e35fa1a316a447d10a8f5c2b8734eff474863f85 |

The complete proposed policy is orch-v6-proposed-policy.json. Copy the full target record/event from the installed B304_POLICY_ORCH_BOUND_TARGET export and compare both with the current base registry:

- Record: sha256:ba7404460d532f93d3f4802da3be3269a0beb43d5947d12da610f27cd7c1c830.
- QUALIFIED event: sha256:809e2e874afe183455a444337b3012592c74c38c22f6f9946a5e28f3700e0663.

## 1. Fresh complete proof and a separate archive PR

Retained compact proof: orch-prospective-proof.json, 1,314,823 bytes, Git blob 51ae7c7f36261061b5ffe099a8b9a396ae75133c, SHA-256 746db0de9a70eb29204dbd5f6fd9b19f01c3af4c9f6288ce1a27fd0eb2bc425f. It keeps all 384 raw checks: success 66, skipped 259, failure 57, cancelled 2. Pages contain 100/100/100/84 rows. The gzip fixture wrapper labels them inert inputs; only its proof field is the prospective archive.

Before publication, refresh source head and complete census using filter=all and explicit 100-row pages, preserving the production bound of 32 pages/3,200 checks. Require stable total_count, unique IDs, no missing pages, and the same complete census again after all evidence reads. If data changes, recapture truthfully; do not use filter=latest or omit failed/cancelled/skipped records.

Compact JSON plus one trailing newline is allowed by current native format CI. deriveFormatPaths() and toolchain.config.json do not include governance/evidence/docs-b304-policy-transition/orch.json; a new JSON evidence file does not expand that roster. Do not change formatter scope. Freeze the actual archive hash after fresh capture and final serialization.

| Execution | Meaning | Complete required reads |
| --- | --- | --- |
| 46206647550/1 | Main push with original parser failure | Normal run, original attempt, all 4 jobs, all 3 failed-role logs |
| 46464473085/1 | Push on docs/cross-product-decision-closure-20261130 | Normal run, attempt 1, all 4 skipped jobs; steps=[] |
| 46467718801/1 | Push on docs/agentfield-research-follow-through-2026-11-30 | Normal run, attempt 1, all 4 skipped jobs; steps=[] |

For the main failure, retain jobs 141170776727 (authorize), 141170932322 (qualification), 141170933726 (structural skipped), 141171063058 (aggregate). Raw decoded log bytes:

| Job | Bytes | SHA-256 |
| --- | ---: | --- |
| 141170776727 | 30,817 | 93efb6caf5eacb9b18a162b72e76e627bca878ba756a5e700f6306778505ad94 |
| 141170932322 | 3,399 | d5ad4ebf2ba2afba3f288f534b20812d8eaddef574de63921ba8f663f2f601ee |
| 141171063058 | 2,754 | 2efc8730c177963c51df79dc579fac0f876a84e15c9cb00f366da198cc5de5a5 |

Fetch decoded logs without terminal sanitization. Reproduce complete arrays using the unchanged reproduceLegacyParserErrors helper, original Central policy/registry, and old-runner schemas. Current arrays have 6 policy and 234 registry errors. The original authorize log contains the policy rejection. The registry array is reproduced diagnostic evidence, not a claim that registry checking executed after the policy failure.

Read source files through exact commit, complete tree and regular Git blob. Current managed preimages equal the historical admitted preimages:

- .github/workflows/docs-protocol.yml: 7ebfa3fdad403362a46bf0ad0968bf1304a560fa.
- architecture/foundation/docs-consumer-integration.json: 7e894509034b4b95358c82540145727e21f75a20.
- architecture/foundation/docs-protocol-managed-state.json: c00951134077c0097c7efa32cb50b1e4daba96ed.

The proof retains closed executions fields: dedicated_push is the actual failed main execution; runtime_nightly is null. Both skipped runs remain in the full census. The corrected code authenticates their normal run, original attempt and complete jobs, then repeats those reads at final checkpoints. They do not become fabricated failed-proof slots.

Create a Central archive PR adding exactly one regular file: governance/evidence/docs-b304-policy-transition/orch.json. No policy selection, authority change, code or collateral file belongs in this archive PR. Merge on genuine ordinary protected-check success.

Its deployed workflow uses trusted base code and this CLI contract:

```sh
DOCS_B304_POLICY_MODE=archive \
DOCS_B304_POLICY_CANDIDATE_PATH="$MATERIALIZED_PROOF_PATH" \
DOCS_ADMISSION_EXECUTION_PATH="$BASE_OWNED_EXECUTION_PATH" \
node scripts/docs-b304-policy-transition.ts
```

The hosted workflow supplies GH_TOKEN from the existing governance read token or github.token. The actual base-owned envelope contains controller identity, PR number/numeric ID, head ref, run ID/attempt, actual base/head, execution_base equal to base, and exactly the changed file. A locally invented envelope cannot establish hosted admission. Expected classification: incident_archived; this creates no grant.

## 2. Create separate Q selection PR

After archive merge, branch Q from current protected Central main. Change only governance/docs-protocol-policy-v2.json to orch-v6-proposed-policy.json. Verify the complete before-policy blob still equals 01009b53b088bfaef1b0b7caab2f6fa1051e5473. Only Orchestrator desired_cohort_id changes v3 to v6. All observed fields, coordinates, headers and other rows remain unchanged.

Record Q's actual PR number, numeric ID and head ref. Keep Q's head stable during activation staging. The operation may remain unadmitted until its separate authority stage merges.

## 3. Exact owner decision and authority staging

Build the active orch record using actual Q identity, full before/after policy blobs, current registry/exceptions, the complete source-defined target, source head/tree, old runner, and a bounded validity interval no longer than seven days. Choose the actual interval at record creation with room for the CI queue. Do not activate it prematurely.

Use the actual archive merge commit/path/blob for proof and installed corrected verifier commit/path/blob for verifier_source. Both revisions must be ancestors of current protected Central base. The two fixed paths are governance/evidence/docs-b304-policy-transition/orch.json and scripts/docs-b304-policy-transition.ts.

The decision must be a real current admin user's comment on Q. Generate its exact body with installed b304PolicyDecisionText(record). The body excludes comment_id/body_digest. After posting that exact body, fill those two fields with the actual returned comment ID and SHA-256 of exact body bytes, including its trailing newline. Never publish placeholders. Known owner: 777genius / 13103045; the validator rechecks actual comment identity and independent current admin permission.

Create a distinct activation PR modifying only governance/docs-b304-policy-transition.json: orch null to that active record; runtime/token/ef remain null. Its base already contains archive and verifier. No operation policy change belongs in this PR.

```sh
DOCS_B304_POLICY_MODE=stage \
DOCS_B304_POLICY_CANDIDATE_PATH="$MATERIALIZED_AUTHORITY_PATH" \
DOCS_ADMISSION_EXECUTION_PATH="$BASE_OWNED_EXECUTION_PATH" \
node scripts/docs-b304-policy-transition.ts
```

Native staging checks the actual Q full-tree difference, owner decision, installed coordinates, current source and full proof; it repeats Q/owner/controller/source observations after asynchronous reads. Required classification: authorization_staged. Merge through ordinary protected checks.

## 4. Synchronize and merge Q

After activation merges, merge current Central main into Q's existing branch without force. Q then contains the installed authority while its complete difference from actual new base remains exactly one policy file. The grant binds Q identity/ref and complete policy blobs; it does not freeze Q head SHA. Recheck installed coordinate ancestry and unchanged source/before-policy evidence.

The ordinary admission workflow command is:

```sh
DOCS_ADMISSION_POLICY_PATH="$MATERIALIZED_POLICY_PATH" \
DOCS_ADMISSION_EXCEPTIONS_PATH="$MATERIALIZED_EXCEPTIONS_PATH" \
DOCS_ADMISSION_INVENTORY_PATH="$MATERIALIZED_INVENTORY_PATH" \
DOCS_ADMISSION_EXECUTION_PATH="$BASE_OWNED_EXECUTION_PATH" \
node scripts/verify-docs-admission-change.mjs
```

Two verification passes and single-use finalization retain the original source failure as recovery_pending, semantics=unverified, qualification=unverified. Unrelated native/security failures remain failures. Merge Q only on genuine required-check success.

## 5. Revoke and continue actual consumer migration

Create a one-file restrictive revocation PR changing only orch.state active to revoked, retaining every other record field exactly. Use the same mode=stage workflow. Revocation is permitted after source advancement or expiry without replaying old proof. Merge ordinarily and confirm the slot cannot be cleared, reused or reactivated.

Central selection does not complete Orchestrator E2E. Continue the already scoped physical Docs/Foundation migration, interrupted recovery, rollback/repeat, PR #111 checks, ordinary merge and actual-main observation using v6. Keep this with the consumer owner; no EF 0.10.1, Runtime, Token or #496 expansion is needed.

## Validation and limits

The five-file correction is checkpointed separately. B304 plus native materializer suites passed 189/189; integrated V15/B304/materializer suites passed 204/204 before the final mechanical lint cleanup. After cleanup, actual full384 positive and all five final checkpoint mutations passed 6/6. The V15 workspace then reran owning pnpm quality:lint after a real frozen pnpm 11.18.0 install: no B304 errors remained; its remaining V15-only findings are handled by that owner. The isolated local lint wrapper correctly refused a symlink node_modules root; it was not bypassed.

The positive actual-provider case executes archive, activation staging, two operation verification passes and finalization, preserving all 384 records. Negative cases cover branch/event/attempt/repository/workflow drift, executed or failed skipped jobs, missing/duplicate roles, check inconsistency, proof/authority size bounds, and final run/attempt/jobs/census/source changes.

Proof alone has a 2 MiB cap; authority, execution envelope and source files retain 1 MiB caps. The existing trusted materializer and installed-base Git reader retain 8 MiB bounds. Materialization uses the authenticated tree SHA, verifies provider SHA and decoded Git SHA, and requires provider/decoded/tree sizes to agree. It no longer depends on Contents API base64 for files larger than 1 MiB.

The operational verifier and workflow functions were checked directly in scripts/docs-b304-policy-transition.ts, scripts/verify-docs-admission-change.mjs and .github/workflows/docs-admission-evidence.yml. Fresh API reads and actual hosted protected outcomes remain mandatory at each execution step.
