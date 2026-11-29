import { createHash } from "node:crypto";
import { access, readFile } from "node:fs/promises";
import YAML from "yaml";

const requiredFiles = [
  "CODE_OF_CONDUCT.md",
  "CONTRIBUTING.md",
  "GOVERNANCE.md",
  "README.md",
  "SECURITY.md",
  "SUPPORT.md",
  ".github/PULL_REQUEST_TEMPLATE.md",
  ".github/ISSUE_TEMPLATE/bug.yml",
  ".github/ISSUE_TEMPLATE/config.yml",
  ".github/ISSUE_TEMPLATE/feature.yml",
  "profile/README.md",
  ".github/workflows/reviewrouter-codex.yml",
  ".github/workflows/reviewrouter-interaction.yml",
  ".github/workflows/docs-protocol-check.yml",
  ".github/workflows/docs-cohort-append-only.yml",
  ".github/workflows/docs-admission-evidence.yml",
  ".github/workflows/organization-inventory-drift.yml",
  "docs/organization-security-baseline.md",
  "docs/repository-admission.md",
  "governance/actions-policy.json",
  "governance/actions-policy.schema.json",
  "governance/code-security-defaults.json",
  "governance/code-security-defaults.schema.json",
  "governance/docs-protocol-policy.json",
  "governance/docs-protocol-policy.schema.json",
  "governance/docs-protocol-policy-v2.json",
  "governance/docs-protocol-policy-v2.schema.json",
  "governance/docs-protocol-exceptions.json",
  "governance/docs-protocol-exceptions.schema.json",
  "governance/docs-qualified-cohorts.json",
  "governance/docs-qualified-cohorts.schema.json",
  "governance/executable-spec-qualification.json",
  "governance/executable-spec-qualification.schema.json",
  "governance/organization-repository-inventory.json",
  "governance/organization-repository-inventory.schema.json",
  "scripts/check-cohort-emergency-append.mjs",
  "scripts/fixtures/producer-docs-protocol.yml",
  "renovate-config.json",
  "renovate.json",
];

await Promise.all(requiredFiles.map((file) => access(file)));

const renovateConfig = JSON.parse(await readFile("renovate-config.json", "utf8"));
if (!renovateConfig.extends?.includes("config:best-practices")) {
  throw new Error("Renovate preset must extend config:best-practices.");
}

export function validateRenovateDocsCohortRule(config) {
  const managed = [
    "@agent-teams/docs-protocol-agent-teams",
    "@agent-teams/docs-protocol",
    "@agent-teams/document-authoring",
    "@agent-teams/engineering-foundation",
    "@agent-teams/repository-mutation",
  ].toSorted();
  const matching = (config.packageRules ?? []).filter((rule) =>
    managed.some((name) => rule.matchPackageNames?.includes(name)),
  );
  if (
    matching.length !== 1 ||
    matching[0] !== config.packageRules.at(-1) ||
    JSON.stringify(matching[0].matchPackageNames.toSorted()) !== JSON.stringify(managed) ||
    matching[0].enabled !== false ||
    matching[0].automerge !== false
  ) {
    throw new Error(
      "Renovate must end with one Cohort rule disabling independent updates for all five v2 coordinates.",
    );
  }
}

validateRenovateDocsCohortRule(renovateConfig);

const governance = await readFile("GOVERNANCE.md", "utf8");
const securityBaseline = await readFile("docs/organization-security-baseline.md", "utf8");
const repositoryAdmission = await readFile("docs/repository-admission.md", "utf8");
const securityPolicy = JSON.parse(await readFile("governance/code-security-defaults.json", "utf8"));
const contributing = await readFile("CONTRIBUTING.md", "utf8");
const pullRequestTemplate = await readFile(".github/PULL_REQUEST_TEMPLATE.md", "utf8");
const docsProtocolWorkflowSource = await readFile(
  ".github/workflows/docs-protocol-check.yml",
  "utf8",
);
const docsProtocolWorkflow = YAML.parse(docsProtocolWorkflowSource);

function requireMarkers(source, path, markers) {
  const normalizedSource = source.replaceAll(/\s+/gu, " ");
  for (const marker of markers) {
    const normalizedMarker = marker.replaceAll(/\s+/gu, " ");
    if (!normalizedSource.includes(normalizedMarker)) {
      throw new Error(`${path} is missing required governance marker: ${marker}`);
    }
  }
}

requireMarkers(repositoryAdmission, "docs/repository-admission.md", [
  "both `trusted-validation` and `trusted-admission-evidence` as required checks",
  "Each trusted workflow runs on every pull request",
  "successful no-op only outside its own exact data mode",
  "Requiring only `trusted-validation` would leave admission updates checked only by its no-op path",
]);

requireMarkers(governance, "GOVERNANCE.md", [
  "## Executable Specification Ownership",
  "Product repositories remain the only owners of their domain vocabulary",
  "guards, transitions, runtime binding, compatibility promises, and migrations",
  "deterministic local tooling in CI",
  "must not require hosted AI inference",
  "never an approval authority",
  "does not inherit the organization pull request template",
  "Every local override must mirror the executable-specification evidence block",
  "exact deterministic gate or an explicit `N/A` with ownership rationale",
  "Do not add Ajv, fast-check,",
  "empty dependency or placeholder model",
  "ledger is authoritative for the active repositories in its dated scope",
  "qualification values are owned by that ledger rather than mirrored in validator code",
  "newer pending registrations use the bounded supplement below",
  "canonical reader reconciles their identities without redating the historical snapshot",
  "not a claim of continuous live audit",
  "one-approval rule would deadlock a single-member organization",
  "active, non-archived governance and product repositories",
  "Archived one-shot security canaries are explicit exclusions",
  "Checked-in scope consistency is anchored separately by the dated, human-reviewed GitHub API snapshot",
  "a CI-enforced live completeness gate, or continuous inventory monitoring",
  "An `observed_absent` record means a dated successful query",
  "Do not copy repository applicability into another human table",
  "Configuration `266049` is enforced for new public repositories",
  "configuration `266048` is enforced for new private and internal repositories",
  "Dependabot owns security updates only; Renovate owns routine version updates",
  "transferred repository",
  "GitHub Free exception",
  "New repositories inherit the organization security",
  "architecturally unqualified",
  "action-reference enforcement is enabled organization-wide",
  "does not weaken immutable action-reference enforcement",
]);
if (governance.includes("| Repository | Applicability |")) {
  throw new Error("GOVERNANCE.md must not mirror the authoritative JSON applicability ledger.");
}
for (const { id } of securityPolicy.required_check_exceptions) {
  requireMarkers(governance, "GOVERNANCE.md", [id]);
  requireMarkers(securityBaseline, "docs/organization-security-baseline.md", [id]);
}
requireMarkers(contributing, "CONTRIBUTING.md", [
  "repository-owned schema or",
  "positive and negative fixtures",
  "exact command",
  "`N/A` with the ownership reason",
]);
requireMarkers(pullRequestTemplate, ".github/PULL_REQUEST_TEMPLATE.md", [
  "Repository-owned schema or contract and version:",
  "Positive fixture(s):",
  "Negative fixture(s):",
  "Exact deterministic gate command:",
  "Explicit `N/A` and ownership rationale",
  "Exact `@agent-teams/docs-protocol` registry version or explicit `N/A`:",
  "Repository-owned profile path or explicit `N/A`:",
  "Caller workflow path and consumer observed revision or explicit `N/A`:",
  "Central reusable-workflow immutable 40-hex revision or explicit `N/A`:",
  "Qualification evidence path at the consumer revision or explicit `N/A`:",
  "`pnpm docs:protocol:check` result or explicit `N/A`:",
]);

function canonicalJson(value) {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(",")}]`;
  }
  if (value !== null && typeof value === "object") {
    return `{${Object.keys(value)
      .toSorted()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

export function validateDocsProtocolWorkflow(workflow) {
  const guard =
    "github.event_name != 'push' || github.ref_name == github.event.repository.default_branch";
  const guarded = `always() && (${guard})`;
  const checkout = "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1";
  const pnpm = "pnpm/action-setup@008330803749db0355799c700092d9a85fd074e9";
  const node = "actions/setup-node@820762786026740c76f36085b0efc47a31fe5020";
  const download = "actions/download-artifact@3e5f45b2cfb9172054b4087a40e8e0b5a5461e7c";
  const authorityScript = workflow.jobs?.["trusted-authorize"]?.steps?.[0]?.with?.script;
  if (
    typeof authorityScript !== "string" ||
    createHash("sha256").update(authorityScript).digest("hex") !==
      "ce4429a953c765e037bb8cfbb90c6c615beb24d5b831678823ea7abda90e6f2c"
  ) {
    throw new Error(
      "Documentation protocol OIDC authority script is not the exact allowlisted implementation.",
    );
  }
  const expected = {
    name: "Documentation Protocol Check",
    on: { workflow_call: {} },
    permissions: { contents: "read" },
    jobs: {
      "trusted-authorize": {
        name: "trusted-authorize",
        permissions: { contents: "read", "id-token": "write" },
        if: guard,
        "runs-on": "ubuntu-24.04",
        "timeout-minutes": 15,
        outputs: {
          "workflow-sha": "${{ steps.authority.outputs.workflow-sha }}",
          "controller-sha": "${{ steps.authority.outputs.controller-sha }}",
          "workflow-ref": "${{ steps.authority.outputs.workflow-ref }}",
          "workflow-repository": "${{ steps.authority.outputs.workflow-repository }}",
          "workflow-file-path": "${{ steps.authority.outputs.workflow-file-path }}",
          "qualification-profile": "${{ steps.authorization.outputs.qualification-profile }}",
          "qualification-node-version":
            "${{ steps.authorization.outputs.qualification-node-version }}",
          "qualification-pnpm-version":
            "${{ steps.authorization.outputs.qualification-pnpm-version }}",
        },
        env: {
          TRUSTED_GOVERNANCE_ROOT: "${{ github.workspace }}/.trusted/governance",
          AUTHORIZATION_PATH: "${{ github.workspace }}/.trusted/docs-gate-authorization.json",
        },
        steps: [
          {
            name: "Resolve trusted controller snapshot and called-workflow identity",
            id: "authority",
            uses: "actions/github-script@ed597411d8f924073f98dfc5c65a23a2325f34cd",
            env: { CALLER_REPOSITORY_ID: "${{ github.repository_id }}" },
            with: { script: authorityScript },
          },
          {
            name: "Check out exact Cohort-bound validator implementation",
            uses: checkout,
            with: {
              repository: "${{ steps.authority.outputs.workflow-repository }}",
              ref: "${{ steps.authority.outputs.workflow-sha }}",
              path: ".trusted/governance",
              "persist-credentials": false,
            },
          },
          {
            name: "Set up pnpm for trusted tooling",
            uses: pnpm,
            with: { version: "11.18.0", run_install: false },
          },
          {
            name: "Set up Node for trusted tooling",
            uses: node,
            with: {
              "node-version": "24.22.3",
              cache: "pnpm",
              "cache-dependency-path": "${{ env.TRUSTED_GOVERNANCE_ROOT }}/pnpm-lock.yaml",
            },
          },
          {
            name: "Install only base-owned validator dependencies",
            run: 'pnpm install --dir "$TRUSTED_GOVERNANCE_ROOT" --frozen-lockfile --ignore-scripts --ignore-pnpmfile',
          },
          {
            name: "Authorize exact consumer snapshot without executing consumer code",
            id: "authorization",
            run: 'node "$TRUSTED_GOVERNANCE_ROOT/scripts/verify-docs-consumer-gate.mjs" authorize',
            env: {
              GITHUB_TOKEN: "${{ github.token }}",
              GITHUB_REPOSITORY: "${{ github.repository }}",
              CALLER_REPOSITORY_ID: "${{ github.repository_id }}",
              GITHUB_SHA: "${{ github.sha }}",
              CONTROLLER_SNAPSHOT_SHA: "${{ steps.authority.outputs.controller-sha }}",
              JOB_WORKFLOW_SHA: "${{ steps.authority.outputs.workflow-sha }}",
              JOB_WORKFLOW_REF: "${{ steps.authority.outputs.workflow-ref }}",
              JOB_WORKFLOW_REPOSITORY: "${{ steps.authority.outputs.workflow-repository }}",
              JOB_WORKFLOW_FILE_PATH: "${{ steps.authority.outputs.workflow-file-path }}",
            },
          },
          {
            name: "Publish bounded structural authorization for the non-OIDC verifier",
            uses: "actions/upload-artifact@043fb46d1a93c77aae656e7c1c64a875d1fc6a0a",
            with: {
              name: "docs-gate-authorization-${{ github.run_id }}-${{ github.run_attempt }}",
              path: "${{ env.AUTHORIZATION_PATH }}",
              "if-no-files-found": "error",
              "retention-days": 1,
            },
          },
        ],
      },
      "trusted-structural": {
        name: "trusted-structural",
        needs: "trusted-authorize",
        permissions: { contents: "read" },
        if: guard,
        "runs-on": "ubuntu-24.04",
        "timeout-minutes": 15,
        env: {
          TRUSTED_GOVERNANCE_ROOT: "${{ github.workspace }}/.trusted/governance",
          CONSUMER_CHECKOUT: "${{ github.workspace }}/.trusted/consumer",
          AUTHORIZATION_PATH: "${{ github.workspace }}/.trusted/docs-gate-authorization.json",
        },
        steps: [
          {
            name: "Check out exact Cohort-bound validator implementation",
            uses: checkout,
            with: {
              repository: "${{ needs.trusted-authorize.outputs.workflow-repository }}",
              ref: "${{ needs.trusted-authorize.outputs.workflow-sha }}",
              path: ".trusted/governance",
              "persist-credentials": false,
            },
          },
          {
            name: "Set up pnpm for trusted tooling",
            uses: pnpm,
            with: { version: "11.18.0", run_install: false },
          },
          {
            name: "Set up Node for trusted tooling",
            uses: node,
            with: {
              "node-version": "24.22.3",
              cache: "pnpm",
              "cache-dependency-path": "${{ env.TRUSTED_GOVERNANCE_ROOT }}/pnpm-lock.yaml",
            },
          },
          {
            name: "Install only base-owned validator dependencies",
            run: 'pnpm install --dir "$TRUSTED_GOVERNANCE_ROOT" --frozen-lockfile --ignore-scripts --ignore-pnpmfile',
          },
          {
            name: "Download exact authorization from the OIDC-only job",
            uses: download,
            with: {
              name: "docs-gate-authorization-${{ github.run_id }}-${{ github.run_attempt }}",
              path: "${{ github.workspace }}/.trusted",
            },
          },
          {
            name: "Check out authorized immutable consumer snapshot",
            uses: checkout,
            with: {
              repository: "${{ github.repository }}",
              ref: "${{ github.sha }}",
              path: ".trusted/consumer",
              "persist-credentials": false,
            },
          },
          {
            name: "Bind checkout bytes to central authorization",
            run: 'node "$TRUSTED_GOVERNANCE_ROOT/scripts/verify-docs-consumer-gate.mjs" verify-checkout',
            env: {
              GITHUB_REPOSITORY: "${{ github.repository }}",
              CALLER_REPOSITORY_ID: "${{ github.repository_id }}",
              GITHUB_SHA: "${{ github.sha }}",
            },
          },
          {
            name: "Confirm current controller authority stayed stable through structural validation",
            run: 'node "$TRUSTED_GOVERNANCE_ROOT/scripts/verify-docs-consumer-gate.mjs" verify-controller-snapshot',
            env: { GITHUB_TOKEN: "${{ github.token }}" },
          },
        ],
      },
      "trusted-qualification": {
        name: "trusted-qualification",
        needs: ["trusted-authorize", "trusted-structural"],
        if: guarded,
        permissions: { contents: "read" },
        "runs-on": "ubuntu-24.04",
        "timeout-minutes": 15,
        env: {
          TRUSTED_GOVERNANCE_ROOT: "${{ github.workspace }}/.trusted/governance",
          CONSUMER_CHECKOUT: "${{ github.workspace }}/.trusted/consumer",
          AUTHORIZATION_PATH: "${{ github.workspace }}/.trusted/docs-gate-authorization.json",
        },
        steps: [
          {
            name: "Require successful trusted structural authorization",
            if: "needs.trusted-authorize.result != 'success' || needs.trusted-structural.result != 'success'",
            run: "exit 1",
          },
          {
            name: "Initialize isolated qualification paths",
            shell: "bash",
            run: 'case "$RUNNER_TEMP" in\n  /*) ;;\n  *) echo "RUNNER_TEMP must be an absolute path" >&2; exit 1 ;;\nesac\n{\n  printf \'TRUSTED_INSTALL_ROOT=%s/docs-qualification-install\\n\' "$RUNNER_TEMP"\n  printf \'INSTALL_EVIDENCE_PATH=%s/docs-qualification-install-evidence.json\\n\' "$RUNNER_TEMP"\n  printf \'QUALIFICATION_RECEIPT=%s/docs-qualification-receipt.json\\n\' "$RUNNER_TEMP"\n} >> "$GITHUB_ENV"\n',
          },
          {
            name: "Check out exact Cohort-bound validator implementation",
            uses: checkout,
            with: {
              repository: "${{ needs.trusted-authorize.outputs.workflow-repository }}",
              ref: "${{ needs.trusted-authorize.outputs.workflow-sha }}",
              path: ".trusted/governance",
              "persist-credentials": false,
            },
          },
          {
            name: "Set up pnpm for legacy trusted qualification tooling",
            if: "needs.trusted-authorize.outputs.qualification-profile != 'cohort-v2' && needs.trusted-authorize.outputs.qualification-profile != 'cohort-v3'",
            uses: pnpm,
            with: { version: "11.18.0", run_install: false },
          },
          {
            name: "Set up pnpm for Cohort v2 or v3 trusted qualification tooling",
            if: "needs.trusted-authorize.outputs.qualification-profile == 'cohort-v2' || needs.trusted-authorize.outputs.qualification-profile == 'cohort-v3'",
            uses: pnpm,
            with: {
              version: "${{ needs.trusted-authorize.outputs.qualification-pnpm-version }}",
              run_install: false,
            },
          },
          {
            name: "Set up Node for trusted qualification tooling",
            uses: node,
            with: {
              "node-version": "${{ needs.trusted-authorize.outputs.qualification-node-version }}",
              cache: "pnpm",
              "cache-dependency-path": "${{ env.TRUSTED_GOVERNANCE_ROOT }}/pnpm-lock.yaml",
            },
          },
          {
            name: "Install only base-owned qualification verifier dependencies",
            run: 'pnpm install --dir "$TRUSTED_GOVERNANCE_ROOT" --frozen-lockfile --ignore-scripts --ignore-pnpmfile',
          },
          {
            name: "Download exact authorization from the OIDC-only job",
            uses: download,
            with: {
              name: "docs-gate-authorization-${{ github.run_id }}-${{ github.run_attempt }}",
              path: "${{ github.workspace }}/.trusted",
            },
          },
          {
            name: "Check out authorized immutable consumer snapshot",
            uses: checkout,
            with: {
              repository: "${{ github.repository }}",
              ref: "${{ github.sha }}",
              path: ".trusted/consumer",
              "persist-credentials": false,
            },
          },
          {
            name: "Bind checkout bytes to central authorization",
            run: 'node "$TRUSTED_GOVERNANCE_ROOT/scripts/verify-docs-consumer-gate.mjs" verify-checkout',
            env: {
              GITHUB_REPOSITORY: "${{ github.repository }}",
              CALLER_REPOSITORY_ID: "${{ github.repository_id }}",
              GITHUB_SHA: "${{ github.sha }}",
            },
          },
          {
            name: "Prepare fresh isolated exact Cohort installation",
            if: "needs.trusted-authorize.outputs.qualification-profile != 'none'",
            run: 'node "$TRUSTED_GOVERNANCE_ROOT/scripts/verify-docs-consumer-gate.mjs" prepare-install',
          },
          {
            name: "Verify isolated exact lock before package installation",
            if: "needs.trusted-authorize.outputs.qualification-profile != 'none'",
            run: 'node "$TRUSTED_GOVERNANCE_ROOT/scripts/verify-docs-consumer-gate.mjs" verify-install-lock',
          },
          {
            name: "Install isolated exact Cohort graph without lifecycle hooks",
            if: "needs.trusted-authorize.outputs.qualification-profile != 'none'",
            run: 'pnpm install --dir "$TRUSTED_INSTALL_ROOT" --frozen-lockfile --ignore-scripts --ignore-pnpmfile',
          },
          {
            name: "Verify installed Cohort package identities before execution",
            id: "trusted-install",
            if: "needs.trusted-authorize.outputs.qualification-profile != 'none'",
            run: 'node "$TRUSTED_GOVERNANCE_ROOT/scripts/verify-docs-consumer-gate.mjs" verify-install',
          },
          {
            name: "Run only the exact installed agent-teams-docs qualify CLI",
            if: "needs.trusted-authorize.outputs.qualification-profile == 'legacy'",
            shell: "bash",
            run: 'set -o pipefail\nnode "${{ steps.trusted-install.outputs.cli }}" qualify \\\n  --consumer "$CONSUMER_CHECKOUT" \\\n  --integration architecture/foundation/docs-consumer-integration.json --json \\\n  | tee "$QUALIFICATION_RECEIPT"\n',
          },
          {
            name: "Run Cohort v2 or v3 qualification through the trusted base-owned runner",
            if: "needs.trusted-authorize.outputs.qualification-profile == 'cohort-v2' || needs.trusted-authorize.outputs.qualification-profile == 'cohort-v3'",
            run: 'node "$TRUSTED_GOVERNANCE_ROOT/scripts/verify-docs-consumer-gate.mjs" run-qualification-v3',
            env: { DOCS_COHORT_PNPM_EXECUTABLE: "pnpm" },
          },
          {
            name: "Bind released-cohort receipt to exact checkout and installed Cohort",
            if: "needs.trusted-authorize.outputs.qualification-profile == 'legacy'",
            run: 'node "$TRUSTED_GOVERNANCE_ROOT/scripts/verify-docs-qualification-receipt.mjs" --consumer "$CONSUMER_CHECKOUT" --install-root "$TRUSTED_INSTALL_ROOT" --authorization "$AUTHORIZATION_PATH" --install-evidence "$INSTALL_EVIDENCE_PATH" --receipt "$QUALIFICATION_RECEIPT" --caller-sha "${{ github.sha }}"',
          },
          {
            name: "Bind Cohort v2 or v3 authorized consumer receipt without asserting central CANARY",
            if: "needs.trusted-authorize.outputs.qualification-profile == 'cohort-v2' || needs.trusted-authorize.outputs.qualification-profile == 'cohort-v3'",
            run: 'node "$TRUSTED_GOVERNANCE_ROOT/scripts/verify-docs-cohort-v2-receipt.mjs" --consumer "$CONSUMER_CHECKOUT" --install-root "$TRUSTED_INSTALL_ROOT" --authorization "$AUTHORIZATION_PATH" --install-evidence "$INSTALL_EVIDENCE_PATH" --receipt "$QUALIFICATION_RECEIPT" --caller-sha "${{ github.sha }}"',
            env: { DOCS_COHORT_PNPM_EXECUTABLE: "pnpm" },
          },
          {
            name: "Confirm current controller authority stayed stable through qualification",
            run: 'node "$TRUSTED_GOVERNANCE_ROOT/scripts/verify-docs-consumer-gate.mjs" verify-controller-snapshot',
            env: { GITHUB_TOKEN: "${{ github.token }}" },
          },
          {
            name: "Retain verified nonsecret generation3 qualification evidence",
            if: "success() && needs.trusted-authorize.outputs.qualification-profile == 'cohort-v3'",
            uses: "actions/upload-artifact@043fb46d1a93c77aae656e7c1c64a875d1fc6a0a",
            with: {
              name: "docs-cohort-qualification-${{ github.run_id }}-${{ github.run_attempt }}",
              path: "${{ env.QUALIFICATION_RECEIPT }}\n${{ env.INSTALL_EVIDENCE_PATH }}\n",
              "if-no-files-found": "error",
              "retention-days": 1,
            },
          },
        ],
      },
      "docs-protocol-check": {
        name: "docs-protocol-check",
        needs: ["trusted-authorize", "trusted-qualification"],
        if: guarded,
        permissions: { contents: "read" },
        "runs-on": "ubuntu-24.04",
        "timeout-minutes": 15,
        steps: [
          {
            name: "Require successful trusted qualification",
            if: "needs.trusted-qualification.result != 'success'",
            run: "exit 1",
          },
          {
            name: "Check out consumer revision",
            uses: checkout,
            with: { ref: "${{ github.sha }}", "persist-credentials": false },
          },
          {
            name: "Set up pnpm for repository semantic gate",
            uses: pnpm,
            with: { run_install: false },
          },
          {
            name: "Set up Node for repository semantic gate",
            uses: node,
            with: {
              "node-version": "${{ needs.trusted-authorize.outputs.qualification-node-version }}",
              cache: "pnpm",
            },
          },
          {
            name: "Install consumer dependencies in the untrusted context",
            run: "pnpm install --frozen-lockfile",
          },
          { name: "Run repository semantic documentation gate", run: "pnpm docs:protocol:check" },
        ],
      },
    },
  };
  if (canonicalJson(workflow) !== canonicalJson(expected)) {
    throw new Error(
      "Documentation protocol workflow jobs and steps must match the exact trusted/untrusted allowlist.",
    );
  }
}

validateDocsProtocolWorkflow(docsProtocolWorkflow, docsProtocolWorkflowSource);

console.log(`Organization defaults verified: ${requiredFiles.length} files`);
