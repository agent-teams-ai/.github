# Shared Docs data and installed reader compatibility

Status: local prevention preparation, 2026-12-02. This change is not installed
and does not repair or authorize the current B304 incident.

## Assigned outcome and existing owner

Prevent a shared policy or Cohort registry change from introducing a schema
that an installed, immutable Docs reader cannot parse. Central owns both shared
documents and their trusted publication checks. This belongs in those existing
checks, not a new service, fleet workflow, exception registry or product module.

The observed incident is concrete: reader
`b30455e32cf5d54ade6d8301637701347e4ce57c` validates the entire policy and registry
before selecting its caller's row. Central main
`5a6f97e4caac1bf16ef6360298ed0047be10ece5` contains generation-3 policy and registry
data which that reader rejects. Current-reader migration tests do not establish
compatibility with older deployed readers.

## Bounded design

1. Prepare the dependent change on the unchanged PR #501 head
   `77bdf8a39a80c1b090e3f3bfaf82efc0fe58f4db`, using its existing evidence-adapter
   factory. Add one internal TypeScript compatibility helper under `scripts`, using the
   existing strict Ajv dependency. Its inputs are the complete trusted-base
   policy and registry, and complete candidate policy and registry.
2. Derive the reader census from the union of active consumer observed bindings
   in the trusted base and candidate. Retain bound and rollout-pending readers;
   a desired target or a changed/removed candidate row cannot erase a base reader.
   Cross-check each observed binding against its corresponding base or candidate
   registry record's canonical Central workflow identity. Deduplicate by immutable
   reader SHA, retaining the affected repository names for diagnostics.
3. Load only the two fixed policy and registry schema paths from each exact,
   nonzero 40-character Git commit. Require ordinary immutable Git blobs and
   verify their bytes against the complete immutable Git tree. Reuse the existing
   evidence adapter's GitHub CLI transport, including bounded commit/tree metadata
   reads: registry and fleet checkouts are shallow, and reader commits need not
   be ancestors of main. Read schema data only; execute no historical repository
   code and perform no remote JSON Schema `$ref` loading. Missing Git objects,
   files, malformed pins or invalid schemas fail.
4. Validate the whole proposed policy and registry against each reader's two
   schemas. Any rejection fails the existing publication check with the reader,
   consumers, document and schema diagnostic. There is no error grandfathering,
   recovery switch, changed-row projection, implicit old-reader removal or
   successful empty/partial observation.
5. Wire the helper into all three existing trusted CLI modes before success:
   policy admission, Cohort `--changed-from` publication and Cohort
   `--admission-policy` fleet audit. Call-site review found no other production
   callers of the exported publication functions. Preserve all existing admission,
   lifecycle, digest, evidence and source-protection checks. The separately
   bounded emergency append route may only append existing-cohort negative
   lifecycle events; it admits no new record, schema or policy. Single-Cohort
   `--cohort` qualification is not shared-publication authority.
6. Include the helper and tests in the real strict compiler, lint, formatter and
   source census. Protect changes to the new executable under the existing
   source-authority boundary. Keep all immutable sources and historical fixtures
   unchanged.

## Delivery order and limits

Do not amend PR #501 head `77bdf8a39a80c1b090e3f3bfaf82efc0fe58f4db` or V16 source
`3fd009bcff8378fa9529d3e8f7f1c2f58a4664d8`: their finite qualification binds their
exact inputs. The existing V16/B304 route and actual managed consumer adoption
remain the recovery path. This strict prevention change follows that recovery
through the owning protected-source route; a local test PASS does not install it.

The current main-data replay must remain a rejection while B304 is still
observed. Do not turn that known failure into green qualification to ship this
guard early. Future format changes use reader-first rollout: qualify a reader
that accepts both current and next data, adopt and observe it, then publish data
requiring the new format. Consumer runtime, semantic and release qualification
remain separate obligations.

This guard proves JSON-schema compatibility for the supplied exact shared
documents and observed pins. It does not prove arbitrary old executable behavior,
network availability, consumer semantics or full fleet deployment state.

## Verification plan

- Replay immutable B304 schemas with historical compatible documents as a
  positive control, then reject the real current policy/registry incident.
- Change another consumer's desired generation and prove that the complete
  policy still rejects for an unchanged old reader.
- Reject an unsupported registry record independently of policy compatibility.
- Replay the proposed stable38 policy-3.2 registry at
  `dd3a8a7df424f89e0e2eaf41ff86d7f10f9875d3`: the generation-3 Runtime/Token reader
  `1abb3d62e359b93920360b664bbcc43975954ca1` still rejects it, while the qualified
  later reader accepts it. Supporting generation 3 alone is not compatibility
  with every subsequent policy format.
- Show that a current reader accepts the valid generation-2 and generation-3
  documents; retain exact source coordinates in those fixtures.
- Cover base-reader retention when the candidate changes/removes its row,
  observed-versus-desired selection, SHA deduplication and missing/malformed
  schemas, pins and Git objects.
- Exercise all three real publication CLI modes and the executable-protection
  boundary. Run owning strict typecheck and proportionate existing gate tests.
  Preserve the required full `pnpm check` and hosted source-qualification gate;
  report any unexecuted or failing gate honestly.

## Review and estimates

Engineering judgments for this bounded schema guard: confidence 9/10,
reliability within the declared schema-only scope 8/10, implementation and
maintenance complexity 4/10. These are not availability measurements.

Two review rounds are required before source implementation: first ownership,
matrix completeness and integration placement; second failure behavior,
delivery order and the current incident's intentional rejection. Record actual
review outcomes and executed evidence below without calling a technical review
GitHub approval.

Round 1 (`docs_protocol_diagnosis`): ownership and strict post-recovery semantics
accepted; require observed cohort/workflow binding and exclude merely desired
or qualified unused cohorts from the deployed reader census.

Round 2 (`docs_v16_transition_review`): strict failure behavior and delivery order
accepted; corrected the shallow-checkout assumption, enumerated all three CLI
modes and retained the explicitly bounded emergency route. Both findings are
incorporated above before implementation.

## Executed evidence

Local execution on Node 26.11.1 with the owning pnpm 11.18.0 frozen install:

| Check                                                                                                 | Result                                                                                                                                 |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `node scripts/compiler-floor.ts`                                                                      | PASS: installed compiler metadata satisfies the minimum TypeScript 7.0.2 floor.                                                        |
| `node --test scripts/docs-reader-compatibility.test.ts scripts/docs-reader-compatibility-cli.test.ts` | PASS: 43 tests: 38 unit/historical cases and five real CLI cases, including all three publication modes and both emergency exclusions. |
| `node --test scripts/docs-admission-workflow.test.mjs scripts/docs-cohort-policy.test.mjs`            | PASS: 171 tests, including the four new executable-source protection cases and existing negative emergency behavior.                   |
| `corepack pnpm@11.18.0 quality:typecheck`                                                             | PASS through the pinned tsrs engine, including the helper and both new test files.                                                     |
| `corepack pnpm@11.18.0 quality:lint`                                                                  | PASS: complete independent source census, 57 checked files, 181 rules, zero warnings or errors.                                        |
| `corepack pnpm@11.18.0 format:check`                                                                  | PASS: all 128 files in the owning formatter scope.                                                                                     |

The new tests deliberately expect current B304 data and the 1abb/stable38
combination to fail compatibility. Passing these regression tests does not
make either publication compatible. The full owning `pnpm check` remains
pending. No hosted source qualification, consumer adoption or production
activation is claimed.
