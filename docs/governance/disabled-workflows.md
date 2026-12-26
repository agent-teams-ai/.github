# Manually disabled workflows

Inventory of 2026-12-26: 49 workflows of this repository are in the state
`disabled_manually`. GitHub does not start them, but their files stay in
`.github/workflows`. Nearly all are one-time authority transitions and replaced
source-successor callers. The live state comes from GitHub:

```sh
gh workflow list --repo agent-teams-ai/.github --all --limit 300 --json path,state \
  --jq '.[] | select(.state == "disabled_manually") | .path'
```

## Why the files are still here

Disabling a workflow does not remove its readers. On 2026-12-26 each file
of the first two groups was removed locally, one at a time. A governance test or a
repository check failed for every file except `docs-portable-authority-r322.yml`,
which is still named by its reader script.

**Read by scripts, policy or other workflows as well as tests (6):**

| Workflow | Main readers |
| --- | --- |
| `docs-cohort-authority-evolution-v8.yml` | `scripts/run-governance-tests.ts`, `docs-portable-authority-r322.yml` |
| `docs-platform-recovery-installation-r317.yml` | `scripts/docs-platform-admission-recovery.mjs`, `scripts/verify-docs-platform-recovery-installation-r317.mjs`, `governance/docs-portable-authority-r322.json` |
| `docs-portable-authority-r322.yml` | `scripts/read-docs-portable-authority-r322.mjs` |
| `docs-qualification-authority-evolution-v2.yml` | `docs-qualification-authority-evolution-v3.yml` |
| `docs-source-successor-v1.yml` | `scripts/check-docs-source-successor-v1.mts`, `scripts/run-governance-tests.ts` |
| `reviewrouter-codex.yml` | `scripts/check-community-files.mjs`, `scripts/check-reviewrouter-workflow.mjs`, `reviewrouter-interaction.yml` |

**Read only by governance tests in `scripts/` (32):**

- `docs-admission-clock-repair-v1.yml`, `docs-admission-inventory-cutover-v1.yml`
- `docs-authority-evolution.yml`
- `docs-central-pr224-inverse-v1.yml`, `docs-central-pr224-transition-v1.yml`,
  `docs-central-recovery-transition.yml`
- `docs-cohort-authority-evolution-v2.yml` to `-v7.yml`
- `docs-consumer-receipt-cutover-v1.yml`, `docs-isolated-qualification-cutover-v1.yml`
- `docs-governance-authority-evolution-v11.yml` to `-v13.yml`
- `docs-node24-launcher-v1.yml`
- `docs-platform-exception-review-v1.yml`, `docs-platform-stable31-pending-transition.yml`
- `docs-qualification-authority-evolution-v3.yml` to `-v12.yml`
- `foundation-quality-1.7.2-transition-v1.yml`, `quality-authority-evolution-v1.yml`

**Not named by any script or test (11):** old callers, kept as installation
history. Some are named in the retained records under `governance/evidence/`.

- `docs-quality-source-successor-v2-caller.yml`, `docs-quality-source-successor-v3-caller.yml`
- `runtime-admission-source-successor-v2-caller.yml`, `-v4-caller.yml` and
  `-v18-caller.yml` to `-v24-caller.yml`

## Removal

Removal is a separate later decision of the owner. This note does not approve it
and does not ask anyone to start it. Such a change removes a workflow together with
its readers and checks first that no required status check depends on it.
