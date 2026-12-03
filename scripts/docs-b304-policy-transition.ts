import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { lstat, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual, promisify } from "node:util";
import { parseDocument } from "yaml";
import type {
  PolicyAuthorization,
  PolicyAuthority,
  PolicyCoordinate,
  PolicyExecution,
  PolicyExecutionProof,
  PolicyExecutionSlot,
  PolicyIncidentAdapters,
  PolicyMapping,
  PolicyOwner,
  PolicyPending,
  PolicyPrepareInput,
  PolicyProof,
  PolicyRecovery,
  PolicySlot,
  PolicyStagingPorts,
  PolicyTargetBinding,
} from "./docs-b304-policy-types.ts";

export const B304_POLICY_AUTHORITY_PATH = "governance/docs-b304-policy-transition.json";
export const B304_POLICY_PROOF_PATHS = Object.freeze({
  runtime: "governance/evidence/docs-b304-policy-transition/runtime.json",
  token: "governance/evidence/docs-b304-policy-transition/token.json",
  ef: "governance/evidence/docs-b304-policy-transition/ef.json",
  orch: "governance/evidence/docs-b304-policy-transition/orch.json",
});
export const B304_POLICY_VERIFIER_PATH = "scripts/docs-b304-policy-transition.ts";
// Complete published target qualified and delivered through Central PR #489.
// Protected-main revision: 14a30449f4dc9736fd680b62aa3ea86567cc10e5.
// Registry blob: 66601bb84c13ceedac731123ded4acd17e665924.
// No production entrypoint accepts a target from head data, CLI or environment.
export const B304_POLICY_BOUND_TARGET: PolicyTargetBinding | null = {
  cohort: {
    cohort_generation: 3,
    cohort_id: "docs-2026-11-29-runtime-token-v3",
    channel: "stable",
    policy_identity: {
      id: "agent-teams.docs-protocol-current-policy",
      version: "3.1.0",
      digest: "sha256:18db0135d1d6191ef78c1feb243f5dc672aaed9985f52be1a72af4fdd7e9bb4e",
    },
    packages: [
      {
        name: "@agent-teams/repository-mutation",
        version: "0.5.2",
        role: "transitive",
        integrity:
          "sha512-eK/HsE/1qt+TXzrrbggXykZJXloFZfZD0ZlwdGbm2Jc9O6lAlhu7+w9BdSeryX/vCyMYWeRLv38S/7V717RPMg==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-26T12:19:37.492Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "da1868240b96113582b508b0c15341c477d6334b",
          workflow_run_id: 45816094753,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2frepository-mutation@0.5.2",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/45816094753",
          signature_verified: true,
        },
      },
      {
        name: "@agent-teams/document-authoring",
        version: "0.3.9",
        role: "transitive",
        integrity:
          "sha512-a6SOuytNOoKJVW+pp51AUMhrjzTvbYvro6nUuAFqmu0l0G63xkSAnhpwlaPJbHSbSBvoIawm8z+nL8OVMFIY3A==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-26T12:25:07.116Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "da1868240b96113582b508b0c15341c477d6334b",
          workflow_run_id: 45816094753,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocument-authoring@0.3.9",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/45816094753",
          signature_verified: true,
        },
      },
      {
        name: "@agent-teams/docs-protocol",
        version: "0.7.0",
        role: "direct",
        integrity:
          "sha512-ckvYov3PeJpsmc00NzTJmi9ZYdr67jdDLhKQTryd5WqRtSnh3l3jsl3XQSgJ5bVTlU05vcRoPjiRdM0c4mSl2Q==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-29T01:14:12.781Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "9285758e4bfb0bec9e67d8577162a34c158ef3ca",
          workflow_run_id: 46209177796,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocs-protocol@0.7.0",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/46209177796",
          signature_verified: true,
        },
      },
      {
        name: "@agent-teams/docs-protocol-agent-teams",
        version: "0.9.0",
        role: "direct",
        integrity:
          "sha512-H13b1TqJhzPGysaRmkGxqw0VdajjYdJW+LLTVDi+1s8vmo2RmMiZkedOWkF4EGb8Ft+PVHPSnAlD7xFfVAtZ4Q==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-29T01:17:35.728Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "9285758e4bfb0bec9e67d8577162a34c158ef3ca",
          workflow_run_id: 46209177796,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocs-protocol-agent-teams@0.9.0",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/46209177796",
          signature_verified: true,
        },
      },
      {
        name: "@agent-teams/engineering-foundation",
        version: "4.2.0",
        role: "direct",
        integrity:
          "sha512-EdrmNHmjHLf/csomH4RAo4qkqjdC8SfJ6/x42Toyizoah4oLBoBaEw86tzrwwhAMfNvjVApvOv5pLvn6gUAc0w==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-29T01:25:26.316Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "9285758e4bfb0bec9e67d8577162a34c158ef3ca",
          workflow_run_id: 46209177796,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fengineering-foundation@4.2.0",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/46209177796",
          signature_verified: true,
        },
      },
    ],
    dependency_edges: [
      {
        from: "@agent-teams/document-authoring",
        to: "@agent-teams/repository-mutation",
      },
      {
        from: "@agent-teams/docs-protocol",
        to: "@agent-teams/document-authoring",
      },
      {
        from: "@agent-teams/docs-protocol",
        to: "@agent-teams/repository-mutation",
      },
      {
        from: "@agent-teams/docs-protocol-agent-teams",
        to: "@agent-teams/docs-protocol",
      },
      {
        from: "@agent-teams/docs-protocol-agent-teams",
        to: "@agent-teams/repository-mutation",
      },
      {
        from: "@agent-teams/engineering-foundation",
        to: "@agent-teams/document-authoring",
      },
      {
        from: "@agent-teams/engineering-foundation",
        to: "@agent-teams/repository-mutation",
      },
    ],
    reusable_workflow: {
      repository: "agent-teams-ai/.github",
      repository_id: 1316243981,
      path: ".github/workflows/docs-protocol-check.yml",
      revision: "1abb3d62e359b93920360b664bbcc43975954ca1",
      blob_sha: "714af12998ef140dd55a2ec3057f67775586cfd7",
    },
    schemas: {
      consumer_integration: 4,
      managed_state: 3,
      qualification_receipt: 1,
      docs_protocol: 1,
      foundation_plan: 1,
      foundation_journal: 1,
      foundation_receipt: 1,
      foundation_envelope: 5,
    },
    assets: {
      skill: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "skills/docs/SKILL.md",
        digest: "sha256:a86d8c9b990124f11b50b1c6703e1aeb5e3b981d51f7e8f5c163c4f5b987d7c5",
      },
      caller_workflow: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "assets/docs-protocol.yml",
        digest: "sha256:1d4424682157e101f3ae98538a19e59ceeb2fcf8b96687f2694fec77315276ac",
        rendered_digest: "sha256:3a601f4901703ed9199ac2188cd2426892adc081045160dcd188c7b950c34da6",
      },
      asset_catalog: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "assets/catalog.json",
        digest: "sha256:3ec380a1a6dd8534824ba82ff23affba993e19e9cb6b3c5e424ea9973ad686da",
      },
      transition_catalog: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "assets/transition-catalog.json",
        digest: "sha256:605fad26bd2c836e0dcf7484910ee62ac3fba7963bc05c90f8a89f813b41cb4a",
      },
    },
    runtime: {
      selected_lane: "node-26-managed-qualified",
      node: ">=26.12.1 <27",
      pnpm: ">=11.17.0 <12",
      qualification_runtime: {
        node_version: "26.12.1",
        pnpm_version: "11.20.0",
        platform: "linux",
        architecture: "x64",
      },
    },
    runtime_closure: {
      schema_version: 2,
      domain: "agent-teams.docs-runtime-closure/v2",
      package_manager: "pnpm@11.20.0",
      lockfile_version: "9.0",
      package_count: 88,
      projection_path:
        "governance/docs-runtime-closures/sha256-9f6614c8e0402b400053af5cb46c422ff237962994b6bcadc58021367d2a806a.json",
      digest: "sha256:9f6614c8e0402b400053af5cb46c422ff237962994b6bcadc58021367d2a806a",
    },
    eligible_after: "2026-11-29T01:25:27Z",
    upgrade_from: ["docs-2026-10-03-stable31"],
    rollback_to: ["docs-2026-10-03-stable31"],
    canary_repositories: [
      {
        repository_id: 1314129620,
        repository: "agent-teams-ai/agent-runtime",
      },
      {
        repository_id: 1348461381,
        repository: "agent-teams-ai/agent-teams-token",
      },
    ],
    evidence_references: [
      "governance/evidence/docs-cohorts/docs-2026-11-29-runtime-token-v3/candidate-input.json",
      "governance/evidence/docs-cohorts/docs-2026-11-29-runtime-token-v3/publication.json",
      "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/45816094753/attempts/1",
      "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/46209177796/attempts/1",
    ],
    candidate_digest: "sha256:5da6ac4bae85460b3b8d542c6e9ff464fdb8b3fb8431b4a76fc37cb2fc552f64",
    record_digest: "sha256:624908f348b5a8f543e748e9368407a2ef4958a5b74daf78b8a8b6b6899b9d9f",
  },
  qualified_event: {
    sequence: 207,
    cohort_id: "docs-2026-11-29-runtime-token-v3",
    state: "QUALIFIED",
    effective_at: "2026-11-29T02:09:39Z",
    support_until: null,
    evidence_references: [
      "governance/evidence/docs-cohorts/docs-2026-11-29-runtime-token-v3/qualification.json",
      "governance/evidence/docs-cohorts/docs-2026-11-29-runtime-token-v3/publication.json",
      "https://github.com/agent-teams-ai/.github/actions/runs/46214401330/attempts/1",
      "https://github.com/agent-teams-ai/.github/actions/runs/46214401330/job/141195068723",
      "https://github.com/agent-teams-ai/.github/blob/236470df52959ff957fcef1bf2d4fafb15515bf9/governance/docs-qualified-cohorts.json",
    ],
    canary_evidence: [],
    previous_event_digest:
      "sha256:7111dc03b0f3d1a3312c2b501b95849af610e770aecb150a9e0c082f01d46f59",
    event_digest: "sha256:0953ffa4645af716eb8a5cecc0309c8115c73eb9518701ae4f9e3c1e94228059",
  },
};
// EF is bound to the genuine EF-only stable37 record delivered at Central b83d72c9.
// Runtime and Token retain their independent qualified production target above.
export const B304_POLICY_EF_BOUND_TARGET: PolicyTargetBinding = {
  cohort: {
    cohort_generation: 3,
    cohort_id: "docs-2026-11-29-stable37",
    channel: "stable",
    policy_identity: {
      id: "agent-teams.docs-protocol-current-policy",
      version: "3.1.0",
      digest: "sha256:18db0135d1d6191ef78c1feb243f5dc672aaed9985f52be1a72af4fdd7e9bb4e",
    },
    packages: [
      {
        name: "@agent-teams/repository-mutation",
        version: "0.5.2",
        role: "transitive",
        integrity:
          "sha512-eK/HsE/1qt+TXzrrbggXykZJXloFZfZD0ZlwdGbm2Jc9O6lAlhu7+w9BdSeryX/vCyMYWeRLv38S/7V717RPMg==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-26T12:19:37.492Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "da1868240b96113582b508b0c15341c477d6334b",
          workflow_run_id: 45816094753,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2frepository-mutation@0.5.2",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/45816094753",
          signature_verified: true,
        },
      },
      {
        name: "@agent-teams/document-authoring",
        version: "0.3.9",
        role: "transitive",
        integrity:
          "sha512-a6SOuytNOoKJVW+pp51AUMhrjzTvbYvro6nUuAFqmu0l0G63xkSAnhpwlaPJbHSbSBvoIawm8z+nL8OVMFIY3A==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-26T12:25:07.116Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "da1868240b96113582b508b0c15341c477d6334b",
          workflow_run_id: 45816094753,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocument-authoring@0.3.9",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/45816094753",
          signature_verified: true,
        },
      },
      {
        name: "@agent-teams/docs-protocol",
        version: "0.6.9",
        role: "direct",
        integrity:
          "sha512-rZ7Ie43dmN+m8LjCdXt5iqOP5h41M/TWNFg7bwvV05/XuSJrJF4udBLXIReqqVfeqdoYrFNxPbTknKJ30N6aTA==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-26T12:26:37.182Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "da1868240b96113582b508b0c15341c477d6334b",
          workflow_run_id: 45816094753,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocs-protocol@0.6.9",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/45816094753",
          signature_verified: true,
        },
      },
      {
        name: "@agent-teams/docs-protocol-agent-teams",
        version: "0.8.0",
        role: "direct",
        integrity:
          "sha512-BixlYEalI0/j4auoSLBSBlKJGUXyZeuKS3WI+5nxdiAPg/yyAtKHjhmxuo059YZPn0+R931M0sdpNHRkpgDUDg==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-27T07:51:02.567Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "1b753d04847c1021dd5a485383c4df0714b27be7",
          workflow_run_id: 45959824462,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocs-protocol-agent-teams@0.8.0",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/45959824462",
          signature_verified: true,
        },
      },
      {
        name: "@agent-teams/engineering-foundation",
        version: "4.0.3",
        role: "direct",
        integrity:
          "sha512-D/q979O6OOhsS3IpkwKwb1wNDcXcJESKbYATz7Gk8biiXYxC2tIGi5S9er/DQDbghOnzrilipKxvTMJZ1GGolg==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-27T07:56:28.697Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "1b753d04847c1021dd5a485383c4df0714b27be7",
          workflow_run_id: 45959824462,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fengineering-foundation@4.0.3",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/45959824462",
          signature_verified: true,
        },
      },
    ],
    dependency_edges: [
      {
        from: "@agent-teams/document-authoring",
        to: "@agent-teams/repository-mutation",
      },
      {
        from: "@agent-teams/docs-protocol",
        to: "@agent-teams/document-authoring",
      },
      {
        from: "@agent-teams/docs-protocol",
        to: "@agent-teams/repository-mutation",
      },
      {
        from: "@agent-teams/docs-protocol-agent-teams",
        to: "@agent-teams/docs-protocol",
      },
      {
        from: "@agent-teams/docs-protocol-agent-teams",
        to: "@agent-teams/repository-mutation",
      },
      {
        from: "@agent-teams/engineering-foundation",
        to: "@agent-teams/document-authoring",
      },
      {
        from: "@agent-teams/engineering-foundation",
        to: "@agent-teams/repository-mutation",
      },
    ],
    reusable_workflow: {
      repository: "agent-teams-ai/.github",
      repository_id: 1316243981,
      path: ".github/workflows/docs-protocol-check.yml",
      revision: "3312954a5cb94624917bb59810ffa4731ea5bfa6",
      blob_sha: "e28bc70124a83f279275d827d3a11e7bc14d2388",
    },
    schemas: {
      consumer_integration: 4,
      managed_state: 3,
      qualification_receipt: 1,
      docs_protocol: 1,
      foundation_plan: 1,
      foundation_journal: 1,
      foundation_receipt: 1,
      foundation_envelope: 5,
    },
    assets: {
      skill: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "skills/docs/SKILL.md",
        digest: "sha256:a86d8c9b990124f11b50b1c6703e1aeb5e3b981d51f7e8f5c163c4f5b987d7c5",
      },
      caller_workflow: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "assets/docs-protocol.yml",
        digest: "sha256:1d4424682157e101f3ae98538a19e59ceeb2fcf8b96687f2694fec77315276ac",
        rendered_digest: "sha256:a0a354b1f3440b4372560af5940b71db7c5e9c6bbca3cc1f00b67c23059b240c",
      },
      asset_catalog: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "assets/catalog.json",
        digest: "sha256:3ec380a1a6dd8534824ba82ff23affba993e19e9cb6b3c5e424ea9973ad686da",
      },
      transition_catalog: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "assets/transition-catalog.json",
        digest: "sha256:605fad26bd2c836e0dcf7484910ee62ac3fba7963bc05c90f8a89f813b41cb4a",
      },
    },
    runtime: {
      selected_lane: "node-26-managed-qualified",
      node: ">=26.12.1 <27",
      pnpm: ">=11.17.0 <12",
      qualification_runtime: {
        node_version: "26.12.1",
        pnpm_version: "11.20.0",
        platform: "linux",
        architecture: "x64",
      },
    },
    runtime_closure: {
      schema_version: 2,
      domain: "agent-teams.docs-runtime-closure/v2",
      package_manager: "pnpm@11.20.0",
      lockfile_version: "9.0",
      package_count: 88,
      projection_path:
        "governance/docs-runtime-closures/sha256-7957b8b2b7e20efc6f940b77ca596670d2a8555a9ccf10dc00926ad270eae475.json",
      digest: "sha256:7957b8b2b7e20efc6f940b77ca596670d2a8555a9ccf10dc00926ad270eae475",
    },
    eligible_after: "2026-11-27T07:56:29Z",
    upgrade_from: ["docs-2026-10-03-stable31"],
    rollback_to: ["docs-2026-10-03-stable31"],
    canary_repositories: [
      {
        repository_id: 1333298097,
        repository: "agent-teams-ai/extension-foundation",
      },
    ],
    evidence_references: [
      "governance/evidence/docs-cohorts/docs-2026-11-29-stable37/candidate-input.json",
      "governance/evidence/docs-cohorts/docs-2026-11-29-stable37/publication.json",
      "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/45816094753/attempts/1",
      "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/45959824462/attempts/1",
    ],
    candidate_digest: "sha256:f85fda7152f46f85b9a904ec0be8692f5d2e815a6bc6d5105c261097b62dd8ed",
    record_digest: "sha256:fa6937ad34db0433252e7ba259fb80549b12dd6cdfbfa5f6828681dac1a0d430",
  },
  qualified_event: {
    sequence: 210,
    cohort_id: "docs-2026-11-29-stable37",
    state: "QUALIFIED",
    effective_at: "2026-11-29T18:11:32Z",
    support_until: null,
    evidence_references: [
      "governance/evidence/docs-cohorts/docs-2026-11-29-stable37/qualification.json",
      "governance/evidence/docs-cohorts/docs-2026-11-29-stable37/publication.json",
      "https://github.com/agent-teams-ai/.github/actions/runs/46293740729/attempts/1",
      "https://github.com/agent-teams-ai/.github/actions/runs/46293740729/job/141442923968",
      "https://github.com/agent-teams-ai/.github/blob/d722d3c748bd34a129be6ed704e5a6c5f083abbd/governance/docs-qualified-cohorts.json",
    ],
    canary_evidence: [],
    previous_event_digest:
      "sha256:f1868d5fbc2f9f7a8b96c5130925ef207238f4ef0031aef0857ef891f6fb7f8d",
    event_digest: "sha256:5c294164f8fa69c52ce3cc3a3d6749b86dfa053cc497cb4341549f07843a7c48",
  },
};

// Complete v6 record and original qualification from PR #497 B at 67e39eba.
// This inert binding is usable only when the exact qualified target exists in
// the live operation base; it does not accept or activate that candidate.
export const B304_POLICY_ORCH_BOUND_TARGET: PolicyTargetBinding = {
  cohort: {
    cohort_generation: 3,
    cohort_id: "docs-2026-11-29-orchestrator-v6",
    channel: "stable",
    policy_identity: {
      id: "agent-teams.docs-protocol-current-policy",
      version: "3.1.0",
      digest: "sha256:18db0135d1d6191ef78c1feb243f5dc672aaed9985f52be1a72af4fdd7e9bb4e",
    },
    packages: [
      {
        name: "@agent-teams/repository-mutation",
        version: "0.5.2",
        role: "transitive",
        integrity:
          "sha512-eK/HsE/1qt+TXzrrbggXykZJXloFZfZD0ZlwdGbm2Jc9O6lAlhu7+w9BdSeryX/vCyMYWeRLv38S/7V717RPMg==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-26T12:19:37.492Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "da1868240b96113582b508b0c15341c477d6334b",
          workflow_run_id: 45816094753,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2frepository-mutation@0.5.2",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/45816094753",
          signature_verified: true,
        },
      },
      {
        name: "@agent-teams/document-authoring",
        version: "0.3.9",
        role: "transitive",
        integrity:
          "sha512-a6SOuytNOoKJVW+pp51AUMhrjzTvbYvro6nUuAFqmu0l0G63xkSAnhpwlaPJbHSbSBvoIawm8z+nL8OVMFIY3A==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-26T12:25:07.116Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "da1868240b96113582b508b0c15341c477d6334b",
          workflow_run_id: 45816094753,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocument-authoring@0.3.9",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/45816094753",
          signature_verified: true,
        },
      },
      {
        name: "@agent-teams/docs-protocol",
        version: "0.7.0",
        role: "direct",
        integrity:
          "sha512-ckvYov3PeJpsmc00NzTJmi9ZYdr67jdDLhKQTryd5WqRtSnh3l3jsl3XQSgJ5bVTlU05vcRoPjiRdM0c4mSl2Q==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-29T01:14:12.781Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "9285758e4bfb0bec9e67d8577162a34c158ef3ca",
          workflow_run_id: 46209177796,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocs-protocol@0.7.0",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/46209177796",
          signature_verified: true,
        },
      },
      {
        name: "@agent-teams/docs-protocol-agent-teams",
        version: "0.9.0",
        role: "direct",
        integrity:
          "sha512-H13b1TqJhzPGysaRmkGxqw0VdajjYdJW+LLTVDi+1s8vmo2RmMiZkedOWkF4EGb8Ft+PVHPSnAlD7xFfVAtZ4Q==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-29T01:17:35.728Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "9285758e4bfb0bec9e67d8577162a34c158ef3ca",
          workflow_run_id: 46209177796,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fdocs-protocol-agent-teams@0.9.0",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/46209177796",
          signature_verified: true,
        },
      },
      {
        name: "@agent-teams/engineering-foundation",
        version: "4.2.1",
        role: "direct",
        integrity:
          "sha512-AJzvXKOQcV5OaMNY10/K5qd0/48EpW6HnhaDA3voDbJHKXfiIyN476DAOLnxOy7Wz/5U08g8kKaA0YIdgBjZAA==",
        registry: "https://registry.npmjs.org/",
        published_at: "2026-11-29T21:06:13.943Z",
        provenance: {
          source_repository: "agent-teams-ai/engineering-foundation",
          source_repository_id: 1316243988,
          source_workflow: ".github/workflows/release.yml",
          source_commit: "9d4707635b313dac9806b5fb195f048893c6ee5a",
          workflow_run_id: 46308963892,
          workflow_run_attempt: 1,
          registry_attestation_url:
            "https://registry.npmjs.org/-/npm/v1/attestations/@agent-teams%2fengineering-foundation@4.2.1",
          workflow_run_url:
            "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/46308963892",
          signature_verified: true,
        },
      },
    ],
    dependency_edges: [
      {
        from: "@agent-teams/document-authoring",
        to: "@agent-teams/repository-mutation",
      },
      {
        from: "@agent-teams/docs-protocol",
        to: "@agent-teams/document-authoring",
      },
      {
        from: "@agent-teams/docs-protocol",
        to: "@agent-teams/repository-mutation",
      },
      {
        from: "@agent-teams/docs-protocol-agent-teams",
        to: "@agent-teams/docs-protocol",
      },
      {
        from: "@agent-teams/docs-protocol-agent-teams",
        to: "@agent-teams/repository-mutation",
      },
      {
        from: "@agent-teams/engineering-foundation",
        to: "@agent-teams/document-authoring",
      },
      {
        from: "@agent-teams/engineering-foundation",
        to: "@agent-teams/repository-mutation",
      },
    ],
    reusable_workflow: {
      repository: "agent-teams-ai/.github",
      repository_id: 1316243981,
      path: ".github/workflows/docs-protocol-check.yml",
      revision: "b83d72c9bf53226700e40af6a167672602390c7c",
      blob_sha: "e28bc70124a83f279275d827d3a11e7bc14d2388",
    },
    schemas: {
      consumer_integration: 4,
      managed_state: 3,
      qualification_receipt: 1,
      docs_protocol: 1,
      foundation_plan: 1,
      foundation_journal: 1,
      foundation_receipt: 1,
      foundation_envelope: 5,
    },
    assets: {
      skill: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "skills/docs/SKILL.md",
        digest: "sha256:a86d8c9b990124f11b50b1c6703e1aeb5e3b981d51f7e8f5c163c4f5b987d7c5",
      },
      caller_workflow: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "assets/docs-protocol.yml",
        digest: "sha256:1d4424682157e101f3ae98538a19e59ceeb2fcf8b96687f2694fec77315276ac",
        rendered_digest: "sha256:b624cb1fa817aa81c81560a4bb6a8442de361e3e23fbffa5394a36b53f7be6e9",
      },
      asset_catalog: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "assets/catalog.json",
        digest: "sha256:3ec380a1a6dd8534824ba82ff23affba993e19e9cb6b3c5e424ea9973ad686da",
      },
      transition_catalog: {
        package: "@agent-teams/docs-protocol-agent-teams",
        path: "assets/transition-catalog.json",
        digest: "sha256:605fad26bd2c836e0dcf7484910ee62ac3fba7963bc05c90f8a89f813b41cb4a",
      },
    },
    runtime: {
      selected_lane: "node-26-managed-qualified",
      node: ">=26.12.1 <27",
      pnpm: ">=11.17.0 <12",
      qualification_runtime: {
        node_version: "26.12.1",
        pnpm_version: "11.20.0",
        platform: "linux",
        architecture: "x64",
      },
    },
    runtime_closure: {
      schema_version: 2,
      domain: "agent-teams.docs-runtime-closure/v2",
      package_manager: "pnpm@11.20.0",
      lockfile_version: "9.0",
      package_count: 90,
      projection_path:
        "governance/docs-runtime-closures/sha256-938fba792075fc24c8f276023107110ef59358a36e16ee16a607ba0fb7589325.json",
      digest: "sha256:938fba792075fc24c8f276023107110ef59358a36e16ee16a607ba0fb7589325",
    },
    eligible_after: "2026-11-29T21:06:14Z",
    upgrade_from: ["docs-2026-10-03-stable31"],
    rollback_to: ["docs-2026-10-03-stable31"],
    canary_repositories: [
      {
        repository_id: 1310245598,
        repository: "agent-teams-ai/agent-teams-orchestrator",
      },
    ],
    evidence_references: [
      "governance/evidence/docs-cohorts/docs-2026-11-29-orchestrator-v6/candidate-input.json",
      "governance/evidence/docs-cohorts/docs-2026-11-29-orchestrator-v6/publication.json",
      "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/45816094753/attempts/1",
      "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/46209177796/attempts/1",
      "https://github.com/agent-teams-ai/engineering-foundation/actions/runs/46308963892/attempts/1",
    ],
    candidate_digest: "sha256:81d1069a785df398c3c6b47b13b8ae739dddd741b74ac1480f4b519c4d091724",
    record_digest: "sha256:ba7404460d532f93d3f4802da3be3269a0beb43d5947d12da610f27cd7c1c830",
  },
  qualified_event: {
    sequence: 213,
    cohort_id: "docs-2026-11-29-orchestrator-v6",
    state: "QUALIFIED",
    effective_at: "2026-11-29T22:43:16Z",
    support_until: null,
    evidence_references: [
      "governance/evidence/docs-cohorts/docs-2026-11-29-orchestrator-v6/qualification.json",
      "governance/evidence/docs-cohorts/docs-2026-11-29-orchestrator-v6/publication.json",
      "https://github.com/agent-teams-ai/.github/actions/runs/46319249200/attempts/1",
      "https://github.com/agent-teams-ai/.github/actions/runs/46319249200/job/141523282247",
      "https://github.com/agent-teams-ai/.github/blob/943cb26b85c6a170952b8beb635c6d4aa393272c/governance/docs-qualified-cohorts.json",
    ],
    canary_evidence: [],
    previous_event_digest:
      "sha256:0ad7c1f15a833088188e1470867d9ffe34564ade6499e7e60939548de2bf9051",
    event_digest: "sha256:809e2e874afe183455a444337b3012592c74c38c22f6f9946a5e28f3700e0663",
  },
};

const CENTRAL = "agent-teams-ai/.github";
const CONTROLLER = Object.freeze({ repository: CENTRAL, repository_id: 1316243981 });
const RUNNER = "b30455e32cf5d54ade6d8301637701347e4ce57c";
const SOURCE_COHORT = "docs-2026-10-03-stable31";
const POLICY = "governance/docs-protocol-policy-v2.json";
const REGISTRY = "governance/docs-qualified-cohorts.json";
const EXCEPTIONS = "governance/docs-protocol-exceptions.json";
const LEGACY = "scripts/docs-legacy-admission-recovery.mjs";
const LEGACY_BLOB = "e35fa1a316a447d10a8f5c2b8734eff474863f85";
const MAX_BYTES = 1024 * 1024;
const MAX_PROOF_BYTES = 2 * MAX_BYTES;
const MAX_NON_EXECUTING_PUSHES = 32;
const SHA = /^(?!0{40}$)[0-9a-f]{40}$/u;
const DIGEST = /^sha256:[0-9a-f]{64}$/u;
const SOURCES = Object.freeze({
  runtime: { repository: "agent-teams-ai/agent-runtime", repository_id: 1314129620 },
  token: { repository: "agent-teams-ai/agent-teams-token", repository_id: 1348461381 },
  ef: { repository: "agent-teams-ai/extension-foundation", repository_id: 1333298097 },
  orch: { repository: "agent-teams-ai/agent-teams-orchestrator", repository_id: 1310245598 },
});
const SOURCE_FILES = Object.freeze([
  ".github/workflows/docs-protocol.yml",
  "architecture/foundation/docs-consumer-integration.json",
  "architecture/foundation/docs-protocol-managed-state.json",
]);
const NIGHTLY_CALLER = Object.freeze({
  path: ".github/workflows/ci-nightly.yml",
  blob: "ea7fa6a3534a54755f76a627d9361e9bfb1400d9",
});
const DOCS_ROLES = Object.freeze([
  "trusted-authorize",
  "trusted-qualification",
  "trusted-structural",
  "docs-protocol-check",
]);
const BEFORE_COORDINATES = Object.freeze({
  profile_schema_version: 3,
  cohort_schema_version: 2,
  managed_state_schema_version: 2,
  receipt_schema_version: 3,
  execution_envelope_schema_version: 1,
  evidence_class: "cohort-v2-supporting-canary",
});
const AFTER_COORDINATES = Object.freeze({
  profile_schema_version: 4,
  cohort_schema_version: 3,
  managed_state_schema_version: 3,
  receipt_schema_version: 1,
  execution_envelope_schema_version: 1,
  evidence_class: "cohort-v3-supporting-canary",
});
const execute = promisify(execFile);
const legacyOwner: unknown = await import(
  new URL("./docs-legacy-admission-recovery.mjs", import.meta.url).href
);

function need(condition: unknown, message: string): asserts condition {
  assert.ok(condition, "B304 policy transition: " + message);
}
function mapping(value: unknown): value is PolicyMapping {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function object(value: unknown): PolicyMapping {
  need(mapping(value), "object required");
  return value;
}
function array(value: unknown): unknown[] {
  need(Array.isArray(value), "array required");
  return value;
}
function text(value: unknown): string {
  need(typeof value === "string" && value.length > 0, "nonempty string required");
  return value;
}
function positive(value: unknown): number {
  need(
    typeof value === "number" && Number.isSafeInteger(value) && value > 0,
    "positive integer required",
  );
  return value;
}
function sha(value: unknown): string {
  need(typeof value === "string" && SHA.test(value), "exact Git SHA required");
  return value;
}
function equal(actual: unknown, expected: unknown, label: string): void {
  need(isDeepStrictEqual(actual, expected), label);
}
function closed(value: unknown, keys: string): PolicyMapping {
  const result = object(value);
  equal(Object.keys(result).toSorted(), keys.split(" ").toSorted(), "closed fields: " + keys);
  return result;
}
function parse(bytes: Buffer, limit = 8 * MAX_BYTES): unknown {
  need(Buffer.isBuffer(bytes) && bytes.length > 0 && bytes.length <= limit, "bounded JSON bytes");
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  need(
    parseDocument(source, { uniqueKeys: true }).errors.length === 0,
    "duplicate/malformed JSON keys",
  );
  const result: unknown = JSON.parse(source);
  return result;
}
function invoke(owner: unknown, name: string, args: unknown[]): unknown {
  const callable = object(owner)[name];
  need(typeof callable === "function", "missing existing owner " + name);
  const result: unknown = Reflect.apply(callable, undefined, args);
  return result;
}
function blob(bytes: Buffer): string {
  return sha(invoke(legacyOwner, "recoveryBlob", [bytes]));
}
function digest(bytes: Buffer): string {
  const result = text(invoke(legacyOwner, "recoveryDigest", [bytes]));
  need(DIGEST.test(result), "canonical digest");
  return result;
}
function time(value: unknown): number {
  const valueText = text(value);
  need(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/u.test(valueText), "exact UTC time");
  const result = Date.parse(valueText);
  need(
    Number.isFinite(result) && new Date(result).toISOString() === valueText.replace("Z", ".000Z"),
    "valid UTC time",
  );
  return result;
}
function slotFor(id: unknown): PolicySlot {
  if (id === SOURCES.runtime.repository_id) {
    return "runtime";
  }
  if (id === SOURCES.token.repository_id) {
    return "token";
  }
  if (id === SOURCES.ef.repository_id) {
    return "ef";
  }
  need(id === SOURCES.orch.repository_id, "only Runtime, Token, EF and ORCH are covered");
  return "orch";
}
function coordinate(value: unknown): asserts value is PolicyCoordinate {
  const v = closed(value, "revision path blob");
  sha(v["revision"]);
  sha(v["blob"]);
  const path = text(v["path"]);
  need(
    /^[a-zA-Z0-9_./-]+$/u.test(path) &&
      path.split("/").every((part) => part && part !== "." && part !== ".."),
    "canonical coordinate path",
  );
}
function execution(value: unknown, file: string): PolicyExecution {
  const v = closed(
    value,
    "controller pull_number pull_id head_ref run_id run_attempt base head execution_base changed_files",
  );
  equal(v["controller"], CONTROLLER, "exact Central identity");
  equal(v["changed_files"], [file], "exact one-file execution");
  for (const key of ["pull_number", "pull_id", "run_id", "run_attempt"]) {
    positive(v[key]);
  }
  text(v["head_ref"]);
  sha(v["base"]);
  sha(v["head"]);
  need(v["base"] !== v["head"] && v["execution_base"] === v["base"], "base-owned execution");
  return {
    controller: CONTROLLER,
    pull_number: positive(v["pull_number"]),
    pull_id: positive(v["pull_id"]),
    head_ref: text(v["head_ref"]),
    run_id: positive(v["run_id"]),
    run_attempt: positive(v["run_attempt"]),
    base: sha(v["base"]),
    head: sha(v["head"]),
    execution_base: sha(v["base"]),
    changed_files: [file],
  };
}

function target(value: unknown, slot: PolicySlot): asserts value is PolicyTargetBinding {
  const v = closed(value, "cohort qualified_event");
  const cohort = object(v["cohort"]),
    event = object(v["qualified_event"]);
  need(cohort["cohort_generation"] === 3, "generation3 target required");
  text(cohort["cohort_id"]);
  for (const key of ["record_digest", "candidate_digest"]) {
    need(DIGEST.test(text(cohort[key])), "exact target digest");
  }
  need(
    event["state"] === "QUALIFIED" &&
      event["cohort_id"] === cohort["cohort_id"] &&
      DIGEST.test(text(event["event_digest"])),
    "exact QUALIFIED event",
  );
  need(array(cohort["upgrade_from"]).includes(SOURCE_COHORT), "stable31 upgrade edge");
  equal(
    array(cohort["canary_repositories"])
      .map(object)
      .toSorted((a, b) => positive(a["repository_id"]) - positive(b["repository_id"])),
    slot === "ef"
      ? [SOURCES.ef]
      : slot === "orch"
        ? [SOURCES.orch]
        : [SOURCES.runtime, SOURCES.token],
    "exact finite canary identities",
  );
}
function authorization(value: unknown): asserts value is PolicyAuthorization {
  const v = closed(
    value,
    "id state valid_from expires_at controller pull_number pull_id head_ref operation incident proof verifier_source owner_decision",
  );
  need(/^[a-z0-9][a-z0-9-]{0,79}$/u.test(text(v["id"])), "finite authorization ID");
  need(v["state"] === "active" || v["state"] === "revoked", "closed authorization state");
  const start = time(v["valid_from"]),
    end = time(v["expires_at"]);
  need(end > start && end - start <= 7 * 86400000, "bounded seven-day validity");
  equal(v["controller"], CONTROLLER, "authority controller");
  positive(v["pull_number"]);
  positive(v["pull_id"]);
  text(v["head_ref"]);
  const op = closed(
    v["operation"],
    "kind repository_id before_policy_blob after_policy_blob registry_blob exceptions_blob target",
  );
  need(op["kind"] === "selection", "selection only");
  const slot = slotFor(op["repository_id"]);
  for (const key of [
    "before_policy_blob",
    "after_policy_blob",
    "registry_blob",
    "exceptions_blob",
  ]) {
    sha(op[key]);
  }
  need(op["before_policy_blob"] !== op["after_policy_blob"], "nonempty operation");
  target(op["target"], slot);
  const incident = closed(
    v["incident"],
    "repository repository_id source_head source_tree runner_revision",
  );
  equal(
    { repository: incident["repository"], repository_id: incident["repository_id"] },
    SOURCES[slot],
    "incident identity",
  );
  sha(incident["source_head"]);
  sha(incident["source_tree"]);
  need(incident["runner_revision"] === RUNNER, "exact immutable b304 runner");
  coordinate(v["proof"]);
  coordinate(v["verifier_source"]);
  need(
    v["proof"].path === B304_POLICY_PROOF_PATHS[slot] &&
      v["verifier_source"].path === B304_POLICY_VERIFIER_PATH,
    "fixed proof/verifier path",
  );
  const owner = closed(v["owner_decision"], "comment_id actor_id actor_login body_digest");
  positive(owner["comment_id"]);
  positive(owner["actor_id"]);
  need(
    /^[A-Za-z0-9-]+$/u.test(text(owner["actor_login"])) && DIGEST.test(text(owner["body_digest"])),
    "exact owner identity/digest",
  );
}
function authority(bytes: Buffer): PolicyAuthority {
  const value: unknown = parse(bytes, MAX_BYTES);
  const v = closed(value, "schema_version runtime token ef orch");
  need(v["schema_version"] === 1, "authority schema");
  let active = 0;
  for (const slot of ["runtime", "token", "ef", "orch"] as const) {
    const record = v[slot];
    if (record === null) {
      continue;
    }
    authorization(record);
    need(slotFor(record.operation.repository_id) === slot, "fixed authority slot");
    if (record.state === "active") {
      active += 1;
    }
  }
  need(active <= 1, "one active slot only");
  return {
    schema_version: 1,
    runtime: v["runtime"] === null ? null : checkedAuthorization(v["runtime"]),
    token: v["token"] === null ? null : checkedAuthorization(v["token"]),
    ef: v["ef"] === null ? null : checkedAuthorization(v["ef"]),
    orch: v["orch"] === null ? null : checkedAuthorization(v["orch"]),
  };
}
function checkedAuthorization(value: unknown): PolicyAuthorization {
  authorization(value);
  return value;
}
function activeAt(record: PolicyAuthorization, at: string): void {
  const now = time(at);
  need(
    record.state === "active" && now >= time(record.valid_from) && now < time(record.expires_at),
    "inactive/expired authority",
  );
}
function policyRows(bytes: Buffer): PolicyMapping[] {
  return array(object(parse(bytes))["repositories"]).map(object);
}
function sourceRow(bytes: Buffer, id: number): PolicyMapping {
  const rows = policyRows(bytes).filter((row) => row["repository_id"] === id);
  need(rows.length === 1, "unique consumer policy row");
  return object(rows[0]);
}
function serialGuard(document: PolicyAuthority, record: PolicyAuthorization, before: Buffer): void {
  if (["ef", "orch"].includes(slotFor(record.operation.repository_id))) {
    return;
  }
  if (slotFor(record.operation.repository_id) === "runtime") {
    need(document.token === null, "Runtime precedes Token");
    return;
  }
  need(document.runtime?.state === "revoked", "Token requires revoked Runtime authorization");
  equal(document.runtime.operation.target, record.operation.target, "same finite target");
  const row = sourceRow(before, SOURCES.runtime.repository_id),
    binding = record.operation.target;
  need(
    row["repository"] === SOURCES.runtime.repository && row["cohort_binding_status"] === "bound",
    "Runtime rollout must be complete",
  );
  for (const field of ["desired_cohort_id", "observed_cohort_id"]) {
    equal(row[field], binding.cohort["cohort_id"], "completed Runtime target");
  }
  need(
    row["desired_cohort_generation"] === 3 && row["observed_cohort_generation"] === 3,
    "completed Runtime generation",
  );
  equal(
    row["observed_cohort_record_digest"],
    binding.cohort["record_digest"],
    "Runtime observed record",
  );
  equal(
    row["observed_cohort_event_digest"],
    binding.qualified_event["event_digest"],
    "Runtime observed qualification",
  );
}
function pendingOrchestratorRetarget(
  prior: PolicyMapping,
  record: PolicyAuthorization,
): PolicyMapping {
  equal(prior["cohort_binding_status"], "rollout_pending", "ORCH source remains pending");
  equal(prior["desired_cohort_id"], "docs-2026-11-27-orchestrator-v3", "ORCH source desired v3");
  equal(prior["desired_cohort_generation"], 3, "ORCH source desired generation3");
  equal(prior["v3_qualification_coordinates"], AFTER_COORDINATES, "exact ORCH before coordinates");
  equal(
    record.operation.target.cohort["cohort_id"],
    "docs-2026-11-29-orchestrator-v6",
    "ORCH target v6",
  );
  return { ...prior, desired_cohort_id: record.operation.target.cohort["cohort_id"] };
}
function stable31Selection(prior: PolicyMapping, record: PolicyAuthorization): PolicyMapping {
  equal(prior["cohort_binding_status"], "bound", "source is bound");
  equal(prior["desired_cohort_id"], SOURCE_COHORT, "source desired stable31");
  equal(prior["desired_cohort_generation"], 2, "source generation2");
  equal(prior["v3_qualification_coordinates"], BEFORE_COORDINATES, "exact before coordinates");
  return {
    ...prior,
    cohort_binding_status: "rollout_pending",
    desired_cohort_id: record.operation.target.cohort["cohort_id"],
    desired_cohort_generation: 3,
    v3_qualification_coordinates: AFTER_COORDINATES,
  };
}
function transition(
  input: Pick<PolicyPrepareInput, "basePolicyBytes" | "proposedPolicyBytes">,
  record: PolicyAuthorization,
): PolicyMapping {
  const before = object(parse(input.basePolicyBytes)),
    after = object(parse(input.proposedPolicyBytes));
  equal(
    { ...before, repositories: null },
    { ...after, repositories: null },
    "unchanged policy header",
  );
  const oldRows = array(before["repositories"]).map(object),
    newRows = array(after["repositories"]).map(object);
  need(oldRows.length === newRows.length, "unchanged policy inventory");
  const index = oldRows.findIndex((row) => row["repository_id"] === record.operation.repository_id);
  need(index >= 0, "covered consumer row");
  const prior = object(oldRows[index]),
    next = object(newRows[index]);
  need(
    prior["admission_status"] === "admitted" &&
      prior["repository_lifecycle"] === "active" &&
      prior["docs_role"] === "consumer",
    "admitted active source",
  );
  const pendingRetarget = slotFor(record.operation.repository_id) === "orch";
  const projected = pendingRetarget
    ? pendingOrchestratorRetarget(prior, record)
    : stable31Selection(prior, record);
  equal(
    next,
    projected,
    pendingRetarget
      ? "only exact one-field ORCH pending retarget"
      : "only exact four-field selection",
  );
  equal(
    newRows,
    oldRows.map((row, position) => (position === index ? projected : row)),
    "all other rows unchanged",
  );
  return prior;
}
interface ProofSession {
  readonly input: Pick<
    PolicyPrepareInput,
    "execution" | "readBaseFile" | "basePolicyBytes" | "registryBytes"
  >;
  readonly envelope: PolicyExecution;
  readonly prior: PolicyMapping;
  readonly incident: PolicyAuthorization["incident"];
}
interface Session extends ProofSession {
  readonly input: PolicyPrepareInput;
  readonly document: PolicyAuthority;
  readonly authorityBytes: Buffer;
  readonly record: PolicyAuthorization;
}
interface ProofContext {
  readonly session: ProofSession;
  readonly adapters: PolicyIncidentAdapters;
}
interface AuthorizedContext extends ProofContext {
  readonly session: ProofSession & { readonly record: PolicyAuthorization };
}
interface ActiveContext extends AuthorizedContext {
  readonly session: Session;
}
async function requiredBase(
  input: Pick<PolicyPrepareInput, "execution" | "readBaseFile">,
  path: string,
): Promise<Buffer> {
  const bytes = await input.readBaseFile(path, sha(object(input.execution)["base"]));
  need(Buffer.isBuffer(bytes), "missing base input " + path);
  return bytes;
}
function verifyTargetRegistry(bytes: Buffer, binding: PolicyTargetBinding): void {
  const registry = object(parse(bytes));
  const cohorts = array(registry["cohorts"])
    .map(object)
    .filter((row) => row["cohort_id"] === binding.cohort["cohort_id"]);
  const qualified = array(registry["events"])
    .map(object)
    .filter(
      (row) => row["cohort_id"] === binding.cohort["cohort_id"] && row["state"] === "QUALIFIED",
    );
  equal(cohorts, [binding.cohort], "source-bound complete target record");
  equal(qualified, [binding.qualified_event], "source-bound complete qualification event");
  const projection = object(
    invoke(legacyOwner, "recoveryTarget", [registry, binding.cohort["cohort_id"]]),
  );
  need(projection["generation"] === 3, "existing qualified-target projection");
}
type SelectionInputs = Pick<
  PolicyPrepareInput,
  | "execution"
  | "readBaseFile"
  | "basePolicyBytes"
  | "registryBytes"
  | "exceptionsBytes"
  | "proposedPolicyBytes"
>;
async function selectionInputs(input: SelectionInputs, record: PolicyAuthorization): Promise<void> {
  const inputs = [
    [POLICY, input.basePolicyBytes, record.operation.before_policy_blob],
    [REGISTRY, input.registryBytes, record.operation.registry_blob],
    [EXCEPTIONS, input.exceptionsBytes, record.operation.exceptions_blob],
  ] as const;
  for (const [path, current, expected] of inputs) {
    equal(await requiredBase(input, path), current, "exact complete base " + path);
    equal(blob(current), expected, "bound input blob " + path);
  }
  equal(
    blob(input.proposedPolicyBytes),
    record.operation.after_policy_blob,
    "exact proposed policy blob",
  );
  equal(blob(await requiredBase(input, LEGACY)), LEGACY_BLOB, "unchanged reused legacy owner");
}
interface SourceTargets {
  readonly runtimeToken: PolicyTargetBinding | null;
  readonly ef: PolicyTargetBinding;
  readonly orch: PolicyTargetBinding;
}
function boundTarget(slot: PolicySlot, targets: SourceTargets): PolicyTargetBinding | null {
  return slot === "ef" ? targets.ef : slot === "orch" ? targets.orch : targets.runtimeToken;
}
async function makeSession(
  input: PolicyPrepareInput,
  targets: SourceTargets,
): Promise<Session | undefined> {
  const envelope = execution(input.execution, POLICY);
  const bytes = await input.readBaseFile(B304_POLICY_AUTHORITY_PATH, envelope.base);
  if (bytes === null) {
    return undefined;
  }
  const document = authority(bytes);
  const records = [document.runtime, document.token, document.ef, document.orch].filter(
    (record) => record?.state === "active",
  );
  if (records.length === 0) {
    return undefined;
  }
  const record = checkedAuthorization(records[0]);
  const binding = boundTarget(slotFor(record.operation.repository_id), targets);
  need(binding !== null, "production target is UNBOUND");
  activeAt(record, input.asOf);
  equal(record.operation.target, binding, "exact source-defined target");
  equal(
    [record.pull_number, record.pull_id, record.head_ref],
    [envelope.pull_number, envelope.pull_id, envelope.head_ref],
    "exact operation PR identity",
  );
  await selectionInputs(input, record);
  verifyTargetRegistry(input.registryBytes, binding);
  serialGuard(document, record, input.basePolicyBytes);
  const prior = transition(input, record);
  need(
    retainedPolicySource(prior, record.incident.source_head),
    "source generation/runner identity",
  );
  const owned = {
    ...input,
    execution: envelope,
    basePolicyBytes: Buffer.from(input.basePolicyBytes),
    proposedPolicyBytes: Buffer.from(input.proposedPolicyBytes),
    registryBytes: Buffer.from(input.registryBytes),
    exceptionsBytes: Buffer.from(input.exceptionsBytes),
  };
  return {
    input: owned,
    envelope,
    document,
    authorityBytes: Buffer.from(bytes),
    record: structuredClone(record),
    incident: structuredClone(record.incident),
    prior,
  };
}

function retainedPolicySource(entry: unknown, head: string): entry is PolicyMapping {
  if (!mapping(entry) || !SHA.test(head)) {
    return false;
  }
  const source = [SOURCES.runtime, SOURCES.token, SOURCES.ef, SOURCES.orch].find(
    (row) => row.repository_id === entry["repository_id"],
  );
  return (
    source !== undefined &&
    entry["repository"] === source.repository &&
    entry["observed_cohort_id"] === SOURCE_COHORT &&
    entry["observed_cohort_generation"] === 2 &&
    entry["reusable_workflow_revision"] === RUNNER
  );
}
export function isB304PolicyTransitionSource(entry: unknown, head: string): boolean {
  return (
    retainedPolicySource(entry, head) &&
    entry["desired_cohort_generation"] === 3 &&
    entry["cohort_binding_status"] === "rollout_pending"
  );
}
export function b304PolicyDecisionText(value: unknown): string {
  const r = checkedAuthorization(value);
  return (
    [
      `Authorize finite b304 policy selection ${r.id}`,
      `Controller: ${CENTRAL} (${CONTROLLER.repository_id})`,
      `PR: ${r.pull_number} (${r.pull_id}) ${r.head_ref}`,
      `Policy: ${r.operation.before_policy_blob} -> ${r.operation.after_policy_blob}`,
      `Registry: ${r.operation.registry_blob}; exceptions: ${r.operation.exceptions_blob}`,
      `Target: ${text(r.operation.target.cohort["cohort_id"])} ${text(r.operation.target.cohort["record_digest"])} ${text(r.operation.target.qualified_event["event_digest"])}`,
      `Source: ${r.incident.repository} (${r.incident.repository_id}) ${r.incident.source_head} tree ${r.incident.source_tree}`,
      `Runner: ${RUNNER}`,
      `Proof: ${r.proof.revision}:${r.proof.path}@${r.proof.blob}`,
      `Verifier: ${r.verifier_source.revision}:${r.verifier_source.path}@${r.verifier_source.blob}`,
      `Validity: ${r.valid_from} -> ${r.expires_at}`,
      "Result: recovery_pending; semantics=unverified; qualification=unverified; native/security failures remain failures",
    ].join("\n") + "\n"
  );
}
async function readCoordinate(value: PolicyCoordinate, context: ProofContext): Promise<Buffer> {
  coordinate(value);
  const { session, adapters } = context;
  need(
    await adapters.isCommitAncestor(CENTRAL, value.revision, session.envelope.base),
    "coordinate must be installed Central ancestor",
  );
  const bytes = await session.input.readBaseFile(value.path, value.revision);
  need(Buffer.isBuffer(bytes) && blob(bytes) === value.blob, "exact regular coordinate bytes");
  return bytes;
}
async function installedVerifier(context: AuthorizedContext): Promise<void> {
  const expected = await readCoordinate(context.session.record.verifier_source, context);
  equal(
    await requiredBase(context.session.input, B304_POLICY_VERIFIER_PATH),
    expected,
    "installed verifier unchanged",
  );
  equal(
    blob(await requiredBase(context.session.input, LEGACY)),
    LEGACY_BLOB,
    "reused owner unchanged",
  );
}
async function ownerDecision(context: AuthorizedContext): Promise<PolicyMapping> {
  const { record } = context.session,
    actor = record.owner_decision;
  const comment = object(await context.adapters.getDecisionComment(CENTRAL, actor.comment_id));
  const user = object(comment["user"]),
    expected = b304PolicyDecisionText(record);
  need(
    comment["id"] === actor.comment_id &&
      user["id"] === actor.actor_id &&
      user["login"] === actor.actor_login &&
      user["type"] === "User",
    "real owner decision identity",
  );
  equal(
    comment["issue_url"],
    `https://api.github.com/repos/${CENTRAL}/issues/${record.pull_number}`,
    "decision belongs to operation PR",
  );
  equal(comment["body"], expected, "exact semantic owner decision");
  equal(digest(Buffer.from(expected)), actor.body_digest, "owner decision digest");
  const permission = object(
    await context.adapters.getCollaboratorPermission(CENTRAL, actor.actor_login),
  );
  const current = object(permission["user"]);
  need(
    permission["permission"] === "admin" &&
      current["id"] === actor.actor_id &&
      current["login"] === actor.actor_login,
    "current independent admin permission",
  );
  return { comment, permission };
}
function proof(value: unknown): asserts value is PolicyProof {
  const v = closed(value, "schema_version source source_files checks executions");
  need(v["schema_version"] === 1, "proof schema");
  const source = closed(
    v["source"],
    "repository repository_id source_head source_tree runner_revision",
  );
  const slot = slotFor(source["repository_id"]);
  equal(
    { repository: source["repository"], repository_id: source["repository_id"] },
    SOURCES[slot],
    "proof source identity",
  );
  sha(source["source_head"]);
  sha(source["source_tree"]);
  need(source["runner_revision"] === RUNNER, "proof runner");
  const files = array(v["source_files"]).map((file) => closed(file, "path blob"));
  equal(
    files.map((file) => text(file["path"])).toSorted(),
    [...SOURCE_FILES].toSorted(),
    "exact managed source preimages",
  );
  for (const file of files) {
    sha(file["blob"]);
  }
  for (const row of array(v["checks"])) {
    object(row);
  }
  const executions = closed(v["executions"], "dedicated_push runtime_nightly");
  executionProof(executions["dedicated_push"]);
  if (executions["runtime_nightly"] !== null) {
    need(slot === "runtime", "Nightly proof belongs only to Runtime");
    executionProof(executions["runtime_nightly"]);
  }
}
function executionProof(value: unknown): asserts value is PolicyExecutionProof {
  const v = closed(value, "caller central_inputs run attempt jobs parser_errors logs");
  const caller = closed(v["caller"], "path blob");
  text(caller["path"]);
  sha(caller["blob"]);
  const inputs = closed(v["central_inputs"], "policy registry policy_schema registry_schema");
  for (const input of Object.values(inputs)) {
    coordinate(input);
  }
  object(v["run"]);
  object(v["attempt"]);
  for (const row of array(v["jobs"])) {
    object(row);
  }
  const errors = closed(v["parser_errors"], "policy registry");
  for (const key of ["policy", "registry"]) {
    need(
      array(errors[key]).length > 0 && array(errors[key]).length <= 3200,
      "bounded full parser errors",
    );
  }
  const logs = array(v["logs"]).map((log) => closed(log, "role job_id bytes digest"));
  equal(
    logs.map((log) => text(log["role"])).toSorted(),
    ["docs-protocol-check", "trusted-authorize", "trusted-qualification"],
    "three complete failed-role logs",
  );
  for (const log of logs) {
    positive(log["job_id"]);
    positive(log["bytes"]);
    need(DIGEST.test(text(log["digest"])), "complete log digest");
  }
}
function unchangedPrefix(historical: unknown, current: unknown): void {
  const old = object(historical),
    next = object(current);
  for (const key of ["cohorts", "events"]) {
    const prefix = array(old[key]),
      all = array(next[key]);
    need(prefix.length <= all.length, "historical registry prefix retained");
    equal(all.slice(0, prefix.length), prefix, "historical full registry prefix");
  }
}
function allowedParserErrors(policy: unknown, errors: unknown[]): void {
  const rows = array(object(policy)["repositories"]).map(object);
  const allowed = new Set<string>();
  for (const [index, row] of rows.entries()) {
    if (row["desired_cohort_generation"] === 3) {
      allowed.add(`/repositories/${index}/desired_cohort_generation|const`);
      for (const field of [
        "profile_schema_version",
        "cohort_schema_version",
        "managed_state_schema_version",
        "receipt_schema_version",
        "evidence_class",
      ]) {
        allowed.add(`/repositories/${index}/v3_qualification_coordinates/${field}|const`);
      }
    }
    if (row["observed_cohort_generation"] === 3) {
      for (const keyword of ["const", "type", "oneOf"]) {
        allowed.add(`/repositories/${index}/observed_cohort_generation|${keyword}`);
      }
    }
  }
  const observed = errors
    .map(object)
    .map((error) => `${text(error["instancePath"])}|${text(error["keyword"])}`);
  need(
    allowed.size > 0 && new Set(observed).size === observed.length,
    "unique nonempty finite error family",
  );
  equal(observed.toSorted(), [...allowed].toSorted(), "only exact generation schema-delta errors");
}
async function parserEvidence(data: PolicyExecutionProof, context: ProofContext): Promise<string> {
  const { central_inputs: inputs } = data;
  equal(
    [inputs.policy.path, inputs.registry.path],
    [POLICY, REGISTRY],
    "actual controller input paths",
  );
  need(inputs.policy.revision === inputs.registry.revision, "one real controller snapshot");
  equal(
    inputs.policy_schema,
    {
      revision: RUNNER,
      path: "governance/docs-protocol-policy-v2.schema.json",
      blob: "d45b368c2967f6347236b978971c6c0545f60b10",
    },
    "immutable policy parser",
  );
  equal(
    inputs.registry_schema,
    {
      revision: RUNNER,
      path: "governance/docs-qualified-cohorts.schema.json",
      blob: "99ead31926964965e9061d5f3097f1beef1c31e8",
    },
    "immutable registry parser",
  );
  const [policyBytes, oldRegistry, policySchema, registrySchema] = await Promise.all([
    readCoordinate(inputs.policy, context),
    readCoordinate(inputs.registry, context),
    readCoordinate(inputs.policy_schema, context),
    readCoordinate(inputs.registry_schema, context),
  ]);
  equal(
    policyBytes,
    context.session.input.basePolicyBytes,
    "actual failed-run policy is operation before-policy",
  );
  const currentRegistry = parse(context.session.input.registryBytes),
    currentPolicy = parse(policyBytes);
  unchangedPrefix(parse(oldRegistry), currentRegistry);
  const reproduced = object(
    await invoke(legacyOwner, "reproduceLegacyParserErrors", [
      currentPolicy,
      parse(oldRegistry),
      { policy: parse(policySchema), registry: parse(registrySchema) },
    ]),
  );
  equal(reproduced, data.parser_errors, "complete actual-schema replay arrays");
  const errors = array(reproduced["policy"]);
  allowedParserErrors(currentPolicy, errors);
  return (
    "DOCS_GATE_POLICY_REJECTED: Central Docs policy schema validation failed: " +
    errors
      .map((error) => {
        const v = object(error);
        return text(v["instancePath"]) + " " + text(v["message"]);
      })
      .join("; ")
  );
}

function select(value: unknown, keys: string): PolicyMapping {
  const row = object(value);
  return Object.fromEntries(keys.split(" ").map((key) => [key, row[key]]));
}
function projectJobs(value: unknown): PolicyMapping[] {
  return array(value)
    .map((row): PolicyMapping => ({
      ...select(row, "id run_id run_attempt head_sha name html_url status conclusion"),
      steps: array(object(row)["steps"]).map((step) =>
        select(step, "name number status conclusion"),
      ),
    }))
    .toSorted((left, right) => positive(left["id"]) - positive(right["id"]));
}
function runIdentity(
  raw: unknown,
  slot: PolicyExecutionSlot,
  context: ProofContext,
): PolicyMapping {
  const run = object(raw),
    incident = context.session.incident;
  const evidence = object(context.session.prior["observed_default_branch_evidence"]);
  positive(run["id"]);
  positive(run["run_attempt"]);
  positive(run["workflow_id"]);
  need(
    run["head_sha"] === incident.source_head && run["head_branch"] === evidence["default_branch"],
    "actual source run branch/head",
  );
  if (slot === "dedicated_push") {
    need(
      run["event"] === "push" &&
        run["path"] === SOURCE_FILES[0] &&
        run["path"] === context.session.prior["caller_workflow_path"],
      "actual dedicated source push workflow",
    );
  } else {
    need(
      incident.repository_id === SOURCES.runtime.repository_id &&
        run["path"] === NIGHTLY_CALLER.path &&
        ["schedule", "workflow_dispatch"].includes(text(run["event"])),
      "fixed Runtime Nightly workflow/event",
    );
  }
  need(
    run["status"] === "completed" && run["conclusion"] === "failure",
    "completed source failure",
  );
  for (const key of ["repository", "head_repository"]) {
    const repo = object(run[key]);
    need(
      repo["id"] === incident.repository_id && repo["full_name"] === incident.repository,
      "source run repository identity",
    );
  }
  equal(
    run["html_url"],
    `https://github.com/${incident.repository}/actions/runs/${positive(run["id"])}`,
    "source run URL",
  );
  return run;
}
function checkCensus(value: unknown): PolicyMapping[] {
  const rows = array(value).map(object);
  need(
    rows.length > 0 &&
      rows.length <= 3200 &&
      new Set(rows.map((row) => positive(row["id"]))).size === rows.length,
    "complete unique bounded check census",
  );
  return rows.toSorted((left, right) => positive(left["id"]) - positive(right["id"]));
}
interface ExecutionObservation {
  readonly slot: PolicyExecutionSlot;
  readonly caller: PolicyExecutionProof["caller"];
  readonly run: PolicyMapping;
  readonly attempt: PolicyMapping;
  readonly jobs: PolicyMapping[];
  readonly docs: PolicyMapping[];
  readonly logs: unknown[];
}
interface NonExecutingPushObservation {
  readonly run: PolicyMapping;
  readonly attempt: PolicyMapping;
  readonly jobs: PolicyMapping[];
  readonly docs: PolicyMapping[];
}
interface ProofObservation {
  readonly source: PolicyMapping;
  readonly executions: ExecutionObservation[];
  readonly checks: PolicyMapping[];
  readonly nonExecutingPushes: NonExecutingPushObservation[];
}
function decisiveExecutions(
  checks: PolicyMapping[],
  context: ProofContext,
): Map<number, Map<string, PolicyMapping>> {
  const evidence = object(context.session.prior["observed_default_branch_evidence"]),
    source = context.session.incident;
  const result = new Map<number, Map<string, PolicyMapping>>();
  for (const row of checks) {
    equal(row["head_sha"], source.source_head, "entire census belongs to actual source head");
    const name = text(row["name"]);
    if (!name.startsWith("docs-protocol / ")) {
      continue;
    }
    need(
      DOCS_ROLES.some((role) => name === "docs-protocol / " + role),
      "unknown Docs role in complete census",
    );
    equal(object(row["app"])["id"], evidence["integration_id"], "exact Docs check app");
    const match = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/actions\/runs\/(\d+)\/job\/(\d+)$/u.exec(
      text(row["html_url"]),
    );
    need(
      match?.[1] === source.repository && match[2] && match[3] && Number(match[3]) === row["id"],
      "exact source check run/job URL",
    );
    const run = positive(Number(match[2])),
      roles = result.get(run) ?? new Map<string, PolicyMapping>();
    const prior = roles.get(name);
    if (prior === undefined || positive(row["id"]) > positive(prior["id"])) {
      roles.set(name, row);
    }
    result.set(run, roles);
  }
  return result;
}
/** Authenticate non-default pushes whose four Docs jobs never executed.
 * They remain in the full census and receive no failure-recovery slot. */
function nonExecutingRunIdentity(raw: unknown, context: ProofContext): PolicyMapping {
  const run = object(raw),
    source = context.session.incident,
    prior = object(context.session.prior["observed_default_branch_evidence"]);
  positive(run["id"]);
  need(
    run["run_attempt"] === 1 &&
      run["workflow_id"] === prior["workflow_id"] &&
      run["head_sha"] === source.source_head &&
      text(run["head_branch"]) !== prior["default_branch"] &&
      run["event"] === "push" &&
      run["path"] === SOURCE_FILES[0] &&
      run["status"] === "completed" &&
      run["conclusion"] === "skipped",
    "first completed non-default skipped Docs push",
  );
  for (const key of ["repository", "head_repository"]) {
    const repository = object(run[key]);
    need(
      repository["id"] === source.repository_id && repository["full_name"] === source.repository,
      "non-executing push repository identity",
    );
  }
  equal(
    run["html_url"],
    `https://github.com/${source.repository}/actions/runs/${positive(run["id"])}`,
    "non-executing push URL",
  );
  return run;
}
async function observeNonExecutingPush(
  checks: PolicyMapping[],
  id: number,
  context: ProofContext,
): Promise<NonExecutingPushObservation> {
  const repo = context.session.incident.repository,
    prefix = `https://github.com/${repo}/actions/runs/${positive(id)}/job/`,
    rows = checks.filter(
      (row) =>
        text(row["name"]).startsWith("docs-protocol / ") &&
        text(row["html_url"]).startsWith(prefix),
    );
  need(
    rows.length === DOCS_ROLES.length &&
      rows.every((row) => row["status"] === "completed" && row["conclusion"] === "skipped"),
    "every decisive Docs execution must be covered; non-executing pushes need four skipped checks",
  );
  const run = nonExecutingRunIdentity(await context.adapters.getWorkflowRun(repo, id), context);
  equal(run["id"], id, "non-executing normal run ID");
  const attempt = nonExecutingRunIdentity(
    await context.adapters.getWorkflowRunAttempt(repo, id, 1),
    context,
  );
  equal(attempt["id"], id, "non-executing attempt ID");
  equal(
    select(attempt, "head_sha head_branch workflow_id run_attempt path event"),
    select(run, "head_sha head_branch workflow_id run_attempt path event"),
    "non-executing run and attempt identity",
  );
  const jobs = projectJobs(await context.adapters.getWorkflowJobs(repo, id, 1)),
    docs = docsJobs(jobs, run, "dedicated_push");
  need(
    jobs.every((job) => job["conclusion"] === "skipped" && array(job["steps"]).length === 0),
    "non-executing push has no executed jobs or steps",
  );
  for (const job of docs) {
    const matches = rows.filter((row) => row["id"] === job["id"]);
    equal(matches.length, 1, "one original check for every skipped job");
    equal(
      select(matches[0], "id name status conclusion"),
      select(job, "id name status conclusion"),
      "actual non-executing role/check identity",
    );
  }
  return { run, attempt, jobs, docs };
}
async function collectNonExecutingPushes(
  checks: PolicyMapping[],
  executions: ExecutionObservation[],
  context: ProofContext,
): Promise<NonExecutingPushObservation[]> {
  const actual = decisiveExecutions(checks, context),
    covered = new Set(executions.map((entry) => positive(entry.run["id"]))),
    remaining = [...actual.keys()].filter((id) => !covered.has(id));
  need(remaining.length <= MAX_NON_EXECUTING_PUSHES, "bounded non-executing push census");
  const observations: NonExecutingPushObservation[] = [];
  for (const id of remaining) {
    observations.push(await observeNonExecutingPush(checks, id, context));
  }
  return observations;
}
function coverExecutions(
  checks: PolicyMapping[],
  runs: ExecutionObservation[],
  context: ProofContext,
  nonExecutingPushes: NonExecutingPushObservation[],
): void {
  const actual = decisiveExecutions(checks, context),
    ids = runs.map((row) => positive(row.run["id"]));
  need(
    ids.length >= 1 && ids.length <= 2 && new Set(ids).size === ids.length,
    "finite unique proof executions",
  );
  equal(
    [...actual.keys()].toSorted((left, right) => left - right),
    [...ids, ...nonExecutingPushes.map((entry) => positive(entry.run["id"]))].toSorted(
      (left, right) => left - right,
    ),
    "every Docs execution or authenticated non-execution must be covered",
  );
  for (const run of [...runs, ...nonExecutingPushes]) {
    const roles = actual.get(positive(run.run["id"]));
    need(
      roles !== undefined && roles.size === DOCS_ROLES.length,
      "entire current Docs role census required",
    );
    for (const job of run.docs) {
      const check = object(roles.get(text(job["name"])));
      equal(
        select(check, "id name status conclusion"),
        select(job, "id name status conclusion"),
        "current check is exact proved role/job",
      );
    }
  }
}
function docsJobs(
  jobs: PolicyMapping[],
  run: PolicyMapping,
  slot: PolicyExecutionSlot,
): PolicyMapping[] {
  need(
    jobs.length > 0 &&
      jobs.length <= 3200 &&
      new Set(jobs.map((job) => positive(job["id"]))).size === jobs.length,
    "complete unique attempt jobs",
  );
  for (const job of jobs) {
    need(
      job["run_id"] === run["id"] &&
        job["run_attempt"] === run["run_attempt"] &&
        job["head_sha"] === run["head_sha"] &&
        job["status"] === "completed",
      "every original job belongs to completed actual attempt",
    );
    equal(
      job["html_url"],
      text(run["html_url"]) + "/job/" + positive(job["id"]),
      "every original job URL",
    );
  }
  const docs = jobs.filter((job) => text(job["name"]).startsWith("docs-protocol / "));
  equal(
    docs.map((job) => text(job["name"])).toSorted(),
    DOCS_ROLES.map((role) => "docs-protocol / " + role).toSorted(),
    "exact four unique anchored Docs roles",
  );
  if (slot === "dedicated_push") {
    equal(jobs.length, DOCS_ROLES.length, "dedicated push contains exactly Docs jobs");
  }
  return docs;
}
async function executionCaller(
  data: PolicyExecutionProof,
  slot: PolicyExecutionSlot,
  context: ProofContext,
): Promise<void> {
  const incident = context.session.incident;
  if (slot === "runtime_nightly") {
    equal(data.caller, NIGHTLY_CALLER, "fixed supported Nightly wrapper");
  } else {
    equal(data.caller.path, SOURCE_FILES[0], "dedicated caller path");
  }
  const bytes = await context.adapters.readGitFile(
    incident.repository,
    data.caller.path,
    incident.source_head,
  );
  need(
    Buffer.isBuffer(bytes) && blob(bytes) === data.caller.blob,
    "actual caller bytes at exact source head",
  );
  const document = parseDocument(new TextDecoder("utf-8", { fatal: true }).decode(bytes), {
    uniqueKeys: true,
  });
  need(document.errors.length === 0, "unambiguous caller YAML");
  const caller: unknown = document.toJSON();
  equal(
    object(object(object(caller)["jobs"])["docs-protocol"])["uses"],
    CENTRAL + "/.github/workflows/docs-protocol-check.yml@" + RUNNER,
    "actual caller pins immutable b304",
  );
}
async function sourceEvidence(data: PolicyProof, context: ProofContext): Promise<PolicyMapping> {
  const { incident } = context.session,
    adapters = context.adapters;
  equal(data.source, incident, "exact proof/source record");
  const repo = object(await adapters.getRepository(incident.repository));
  const historical = object(context.session.prior["observed_default_branch_evidence"]);
  need(
    repo["id"] === incident.repository_id &&
      repo["full_name"] === incident.repository &&
      repo["archived"] === false &&
      repo["disabled"] === false &&
      repo["default_branch"] === historical["default_branch"],
    "live source repository",
  );
  const branch = text(historical["default_branch"]);
  equal(
    await adapters.getDefaultBranchHead(incident.repository, branch),
    incident.source_head,
    "current source head",
  );
  need(
    await adapters.isCommitAncestor(
      incident.repository,
      sha(historical["revision"]),
      incident.source_head,
    ),
    "historical admitted ancestor",
  );
  const commit = object(await adapters.getCommit(incident.repository, incident.source_head));
  need(
    commit["sha"] === incident.source_head &&
      object(commit["tree"])["sha"] === incident.source_tree,
    "actual source tree",
  );
  for (const file of data.source_files) {
    const current = await adapters.readGitFile(
      incident.repository,
      file.path,
      incident.source_head,
    );
    const prior = await adapters.readGitFile(
      incident.repository,
      file.path,
      sha(historical["revision"]),
    );
    need(Buffer.isBuffer(current) && blob(current) === file.blob, "actual source managed blob");
    equal(current, prior, "unchanged admitted managed preimage");
    if (file.path === SOURCE_FILES[0]) {
      equal(digest(current), historical["caller_workflow_digest"], "actual admitted b304 caller");
    }
  }
  return {
    repository: repo,
    source_head: incident.source_head,
    source_tree: incident.source_tree,
    files: data.source_files,
  };
}
function authorizeLog(
  bytes: Buffer,
  observation: { execution: PolicyExecutionProof; source: PolicyAuthorization["incident"] },
  message: string,
): void {
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  for (const [name, expected] of [
    ["CONTROLLER_SNAPSHOT_SHA", observation.execution.central_inputs.policy.revision],
    ["JOB_WORKFLOW_SHA", RUNNER],
    ["GITHUB_SHA", observation.source.source_head],
  ]) {
    const matches = [
      ...source.matchAll(new RegExp(`(?:^|\\n)(?:[0-9T:.Z-]+ )? *${name}: ([^\\r\\n]+)`, "gu")),
    ];
    need(matches.length === 1 && matches[0]?.[1] === expected, "unique log binding " + name);
  }
  const rejected = source
    .split(/\r?\n/u)
    .filter((line) => line.includes("DOCS_GATE_POLICY_REJECTED:"));
  need(
    rejected.length === 1 &&
      rejected[0] !== undefined &&
      (source.match(/DOCS_GATE_POLICY_REJECTED:/gu) ?? []).length === 1,
    "one actual policy rejection line",
  );
  const actual = rejected[0].replace(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z /u, "");
  equal(actual, message, "entire exact policy rejection line");
  need(!/DOCS_GATE_(?!POLICY_REJECTED\b)[A-Z_]+/u.test(source), "unrelated primitive Docs error");
}
async function logEvidence(
  data: PolicyExecutionProof,
  jobs: PolicyMapping[],
  context: ProofContext,
): Promise<unknown[]> {
  const message = await parserEvidence(data, context);
  const observations: unknown[] = [];
  for (const log of data.logs) {
    const job = jobs.find((row) => row["name"] === "docs-protocol / " + log.role);
    need(job !== undefined && job["id"] === log.job_id, "log belongs to exact failed role");
    const bytes = await context.adapters.getJobLog(context.session.incident.repository, log.job_id);
    need(
      Buffer.isBuffer(bytes) && bytes.length === log.bytes && digest(bytes) === log.digest,
      "complete original job log",
    );
    if (log.role === "trusted-authorize") {
      authorizeLog(bytes, { execution: data, source: context.session.incident }, message);
    }
    observations.push({ ...log });
  }
  return observations;
}
async function verifyExecution(
  data: PolicyExecutionProof,
  slot: PolicyExecutionSlot,
  context: ProofContext,
): Promise<ExecutionObservation> {
  const repo = context.session.incident.repository;
  await executionCaller(data, slot, context);
  const run = runIdentity(
    await context.adapters.getWorkflowRun(repo, positive(data.run["id"])),
    slot,
    context,
  );
  equal(run, data.run, "original normal-run endpoint projection");
  const attempt = runIdentity(
    await context.adapters.getWorkflowRunAttempt(
      repo,
      positive(run["id"]),
      positive(run["run_attempt"]),
    ),
    slot,
    context,
  );
  equal(attempt, data.attempt, "original attempt endpoint projection");
  need(
    attempt["id"] === run["id"] && attempt["run_attempt"] === run["run_attempt"],
    "same actual run attempt",
  );
  const jobs = projectJobs(
    await context.adapters.getWorkflowJobs(repo, positive(run["id"]), positive(run["run_attempt"])),
  );
  equal(jobs, projectJobs(data.jobs), "complete original attempt jobs");
  const docs = docsJobs(jobs, run, slot);
  const parser = docs.find((job) => job["name"] === "docs-protocol / trusted-authorize");
  need(parser !== undefined, "unique parser job");
  invoke(legacyOwner, "verifyLegacyFailureJobs", [
    docs,
    { repository: repo, id: run["id"], attempt: run["run_attempt"], head: run["head_sha"] },
    parser["id"],
  ]);
  const logs = await logEvidence(data, docs, context);
  return { slot, caller: data.caller, run, attempt, jobs, docs, logs };
}
async function sourceCheckpoint(context: ProofContext, observed: ProofObservation): Promise<void> {
  const source = context.session.incident,
    adapters = context.adapters;
  for (const observation of observed.executions) {
    const current = await adapters.getWorkflowRun(
      source.repository,
      positive(observation.run["id"]),
    );
    equal(
      runIdentity(current, observation.slot, context),
      observation.run,
      "current source run attempt remains exact",
    );
  }
  for (const observation of observed.nonExecutingPushes) {
    equal(
      await observeNonExecutingPush(observed.checks, positive(observation.run["id"]), context),
      observation,
      "current non-executing push run/attempt/jobs remain exact",
    );
  }
  equal(
    checkCensus(await adapters.getCheckRuns(source.repository, source.source_head)),
    observed.checks,
    "complete final source check census unchanged",
  );
  const branch = text(
    object(context.session.prior["observed_default_branch_evidence"])["default_branch"],
  );
  equal(
    await adapters.getDefaultBranchHead(source.repository, branch),
    source.source_head,
    "current source head after final mutable reads",
  );
}
async function verifyProof(bytes: Buffer, context: ProofContext): Promise<ProofObservation> {
  const data: unknown = parse(bytes, MAX_PROOF_BYTES);
  proof(data);
  const source = await sourceEvidence(data, context),
    repo = data.source.repository;
  equal(
    data.executions.dedicated_push.caller,
    data.source_files.find((file) => file.path === SOURCE_FILES[0]),
    "dedicated caller is unchanged admitted preimage",
  );
  const executions = [
    await verifyExecution(data.executions.dedicated_push, "dedicated_push", context),
  ];
  if (data.executions.runtime_nightly !== null) {
    executions.push(
      await verifyExecution(data.executions.runtime_nightly, "runtime_nightly", context),
    );
  }
  const checks = checkCensus(await context.adapters.getCheckRuns(repo, data.source.source_head));
  equal(checks, checkCensus(data.checks), "entire actual check census");
  const nonExecutingPushes = await collectNonExecutingPushes(checks, executions, context);
  coverExecutions(checks, executions, context, nonExecutingPushes);
  const observed = { source, executions, checks, nonExecutingPushes };
  await sourceCheckpoint(context, observed);
  return observed;
}
function pending(record: PolicyAuthorization): PolicyPending {
  return Object.freeze({
    status: "recovery_pending",
    repository_id: record.incident.repository_id,
    source_head: record.incident.source_head,
    semantics: "unverified",
    qualification: "unverified",
    incident_id: record.id,
    recovery_family: "b304-policy-generation-transition",
  });
}
async function authorityCheckpoint(context: ActiveContext): Promise<void> {
  const { session } = context;
  equal(
    await requiredBase(session.input, B304_POLICY_AUTHORITY_PATH),
    session.authorityBytes,
    "stable installed authority",
  );
  equal(
    await requiredBase(session.input, POLICY),
    session.input.basePolicyBytes,
    "stable full before policy",
  );
  serialGuard(session.document, session.record, session.input.basePolicyBytes);
  await installedVerifier(context);
  activeAt(session.record, await context.adapters.currentTime());
}
function recovery(session: Session): PolicyRecovery {
  const expected = pending(session.record);
  let phase: "open" | "finalizing" | "finalized" = "open";
  let verified = 0,
    lastTime = time(session.input.asOf);
  let fingerprint: { evidence: ProofObservation; owner: PolicyMapping } | undefined;
  let acceptedOwner: PolicyMapping | undefined;
  let context: ActiveContext | undefined;
  return Object.freeze({
    async verify(entry: unknown, head: string, adapters: PolicyIncidentAdapters) {
      need(phase === "open", "verification after finalizing");
      const current = { session, adapters };
      equal(head, session.record.incident.source_head, "covered current source head");
      equal(
        entry,
        sourceRow(session.input.proposedPolicyBytes, session.record.incident.repository_id),
        "entire allowed proposed row",
      );
      await authorityCheckpoint(current);
      const owner = await ownerDecision(current);
      const evidence = await verifyProof(
        await readCoordinate(session.record.proof, current),
        current,
      );
      equal(await ownerDecision(current), owner, "stable owner decision");
      await authorityCheckpoint(current);
      const end = time(await adapters.currentTime());
      need(phase === "open" && end >= lastTime, "finalization race/backdated evidence");
      if (fingerprint !== undefined) {
        equal({ evidence, owner }, fingerprint, "identical final evidence census");
      }
      fingerprint = { evidence, owner };
      acceptedOwner = owner;
      context = current;
      verified += 1;
      lastTime = end;
      return expected;
    },
    async finalize(report: unknown, supplied: unknown) {
      need(phase === "open", "closure already consumed");
      phase = "finalizing";
      need(
        verified >= 2 &&
          context !== undefined &&
          acceptedOwner !== undefined &&
          fingerprint !== undefined,
        "two verified source passes required",
      );
      equal(execution(supplied, POLICY), session.envelope, "same final execution");
      await session.input.verifyController(session.envelope);
      await authorityCheckpoint(context);
      equal(await ownerDecision(context), acceptedOwner, "final mutable owner authorization");
      await session.input.verifyController(session.envelope);
      await sourceCheckpoint(context, fingerprint.evidence);
      const end = await context.adapters.currentTime();
      need(time(end) >= lastTime, "backdated final clock");
      activeAt(session.record, end);
      const original = object(report),
        rows = array(original["recovery_pending"]);
      const own = rows.filter(
        (row) =>
          object(row)["repository_id"] === expected.repository_id ||
          object(row)["recovery_family"] === expected.recovery_family,
      );
      need(own.length === 1 && own[0] === expected, "identical private pending object required");
      phase = "finalized";
      return {
        evidence: {
          authorization_id: session.record.id,
          execution: session.envelope,
          recovery_pending: [expected],
        },
        legacyView: { ...original, recovery_pending: rows.filter((row) => row !== expected) },
      };
    },
  });
}

interface Leaf {
  readonly mode: string;
  readonly type: "tree" | "blob";
  readonly sha: string;
}
function gitTree(bytes: Buffer): Map<string, Leaf> {
  need(
    bytes.length > 0 && bytes.length <= 16 * MAX_BYTES && bytes.at(-1) === 0,
    "complete Git inventory",
  );
  const rows = new TextDecoder("utf-8", { fatal: true }).decode(bytes).split("\0").slice(0, -1);
  need(rows.length > 0 && rows.length <= 20000, "bounded full Git inventory");
  const result = new Map<string, Leaf>();
  for (const row of rows) {
    const match = /^(040000|100644|100755) (tree|blob) ([0-9a-f]{40})\t(.+)$/u.exec(row);
    need(match?.[1] && match[2] && match[3] && match[4], "regular complete Git tree");
    const path = match[4],
      kind = match[2];
    need(
      (kind === "tree" || kind === "blob") && (kind === "tree") === (match[1] === "040000"),
      "Git mode/type",
    );
    need(
      path.split("/").every((part) => part && part !== "." && part !== "..") &&
        !/\p{Cc}/u.test(path) &&
        !result.has(path),
      "unique canonical Git path",
    );
    result.set(path, { mode: match[1], type: kind, sha: sha(match[3]) });
  }
  for (const path of result.keys()) {
    const slash = path.lastIndexOf("/");
    need(
      slash === -1 || result.get(path.slice(0, slash))?.type === "tree",
      "complete directory ancestry",
    );
  }
  return result;
}
async function singleChange(
  change: {
    readonly base: string;
    readonly head: string;
    readonly path: string;
    readonly added: boolean;
  },
  ports: PolicyStagingPorts,
): Promise<Leaf> {
  need(await ports.isAncestor(change.base, change.head), "head contains exact live base");
  const [before, after] = await Promise.all([
    ports.readTree(change.base).then(gitTree),
    ports.readTree(change.head).then(gitTree),
  ]);
  const changed: string[] = [];
  for (const path of new Set([...before.keys(), ...after.keys()])) {
    const old = before.get(path),
      next = after.get(path);
    if (old?.type === "tree" || next?.type === "tree") {
      need(
        next?.type === "tree" && (old === undefined || old.type === "tree"),
        "retained directory/type",
      );
      need(
        old !== undefined || (change.added && change.path.startsWith(path + "/")),
        "no unrelated new directory",
      );
    } else if (!isDeepStrictEqual(old, next)) {
      changed.push(path);
    }
  }
  equal(changed.toSorted(), [change.path], "entire actual tree diff is one declared file");
  const old = before.get(change.path),
    next = after.get(change.path);
  need(
    next?.mode === "100644" && (change.added ? old === undefined : old?.mode === "100644"),
    "exact regular added/modified file",
  );
  return next;
}
function centralIdentity(value: unknown): void {
  const repo = object(value);
  need(
    repo["id"] === CONTROLLER.repository_id && repo["full_name"] === CENTRAL,
    "actual Central repository identity",
  );
}
async function operationPull(
  number: number,
  base: string,
  ports: PolicyStagingPorts,
): Promise<PolicyMapping> {
  const [repoValue, pullValue] = await Promise.all([
    ports.readApi("repos/" + CENTRAL),
    ports.readApi("repos/" + CENTRAL + "/pulls/" + number),
  ]);
  const repo = object(repoValue),
    pull = object(pullValue),
    before = object(pull["base"]),
    after = object(pull["head"]);
  centralIdentity(repo);
  centralIdentity(before["repo"]);
  centralIdentity(after["repo"]);
  need(
    repo["archived"] === false &&
      repo["disabled"] === false &&
      pull["number"] === number &&
      pull["state"] === "open" &&
      pull["merged"] === false &&
      before["sha"] === base &&
      before["ref"] === text(repo["default_branch"]) &&
      pull["changed_files"] === 1,
    "live policy PR/base identity",
  );
  positive(pull["id"]);
  positive(pull["commits"]);
  text(pull["updated_at"]);
  text(after["ref"]);
  need(sha(after["sha"]) !== base, "distinct operation head");
  return pull;
}
function pullSnapshot(pull: PolicyMapping): unknown {
  return {
    ...select(pull, "id number state merged commits changed_files updated_at"),
    base: select(pull["base"], "sha ref"),
    head: select(pull["head"], "sha ref"),
  };
}
async function stagingOwner(
  envelope: PolicyExecution,
  ports: PolicyStagingPorts,
): Promise<unknown> {
  const pull = await operationPull(envelope.pull_number, envelope.base, ports);
  need(
    pull["id"] === envelope.pull_id &&
      object(pull["head"])["sha"] === envelope.head &&
      object(pull["head"])["ref"] === envelope.head_ref,
    "exact current staging PR",
  );
  const actor = object(pull["user"]),
    id = positive(actor["id"]),
    login = text(actor["login"]);
  need(actor["type"] === "User" && /^[A-Za-z0-9-]+$/u.test(login), "current human owner");
  const permission = object(await ports.incident.getCollaboratorPermission(CENTRAL, login));
  need(
    permission["permission"] === "admin" &&
      object(permission["user"])["id"] === id &&
      object(permission["user"])["login"] === login,
    "current staging owner admin permission",
  );
  return { actor: { id, login, type: "User" }, permission };
}
type StagingInputs = Pick<
  PolicyPrepareInput,
  "execution" | "readBaseFile" | "basePolicyBytes" | "registryBytes" | "exceptionsBytes"
>;
async function stagingInputs(
  envelope: PolicyExecution,
  ports: PolicyStagingPorts,
): Promise<StagingInputs> {
  const input = { execution: envelope, readBaseFile: ports.readBaseFile };
  const [basePolicyBytes, registryBytes, exceptionsBytes] = await Promise.all([
    requiredBase(input, POLICY),
    requiredBase(input, REGISTRY),
    requiredBase(input, EXCEPTIONS),
  ]);
  return { ...input, basePolicyBytes, registryBytes, exceptionsBytes };
}
async function ordinaryValidation(
  input: StagingInputs,
  asOf: string,
  proposed?: Buffer,
): Promise<void> {
  const [policySchema, registrySchema, exceptionsSchema, security] = await Promise.all(
    [
      "governance/docs-protocol-policy-v2.schema.json",
      "governance/docs-qualified-cohorts.schema.json",
      "governance/docs-protocol-exceptions.schema.json",
      "governance/code-security-defaults.json",
    ].map(async (path) => parse(await requiredBase(input, path))),
  );
  const [governance, cohorts]: unknown[] = await Promise.all([
    import(new URL("./governance-policy.mjs", import.meta.url).href),
    import(new URL("./docs-cohort-policy.mjs", import.meta.url).href),
  ]);
  const registry = parse(input.registryBytes),
    exceptions = parse(input.exceptionsBytes);
  await invoke(cohorts, "validateDocsQualifiedCohorts", [registry, registrySchema, { asOf }]);
  await invoke(cohorts, "validateDocsProtocolExceptions", [
    exceptions,
    exceptionsSchema,
    { asOf: asOf.slice(0, 10) },
  ]);
  for (const bytes of proposed === undefined
    ? [input.basePolicyBytes]
    : [input.basePolicyBytes, proposed]) {
    const policy = parse(bytes);
    await invoke(governance, "validateDocsProtocolPolicy", [policy, policySchema]);
    await invoke(cohorts, "validateDocsGovernanceReferences", [
      registry,
      exceptions,
      policy,
      security,
      { asOf },
    ]);
  }
}
function changedSlot(before: PolicyAuthority, after: PolicyAuthority): PolicySlot {
  const changed = (["runtime", "token", "ef", "orch"] as const).filter(
    (slot) => !isDeepStrictEqual(before[slot], after[slot]),
  );
  need(
    changed.length === 1 && changed[0] !== undefined,
    "exactly one finite authority slot changes",
  );
  return changed[0];
}
async function revokePolicy(
  change: {
    readonly before: PolicyAuthority;
    readonly after: PolicyAuthority;
    readonly slot: PolicySlot;
  },
  envelope: PolicyExecution,
  ports: PolicyStagingPorts,
): Promise<PolicyMapping> {
  const prior = change.before[change.slot],
    next = change.after[change.slot];
  need(
    prior?.state === "active" && next?.state === "revoked",
    "restrictive active-to-revoked transition only",
  );
  equal(next, { ...prior, state: "revoked" }, "revocation preserves complete original record");
  const owner = await stagingOwner(envelope, ports);
  await ports.verifyController(envelope);
  equal(await stagingOwner(envelope, ports), owner, "stable revocation owner/admin");
  await ports.verifyController(envelope);
  return { classification: "authorization_revoked", authorization_id: next.id };
}
async function archivePolicyProof(
  work: {
    readonly envelope: PolicyExecution;
    readonly bytes: Buffer;
    readonly binding: PolicyTargetBinding;
  },
  ports: PolicyStagingPorts,
): Promise<PolicyMapping> {
  const data: unknown = parse(work.bytes, MAX_PROOF_BYTES);
  proof(data);
  const input = await stagingInputs(work.envelope, ports),
    asOf = await ports.incident.currentTime();
  time(asOf);
  await ordinaryValidation(input, asOf);
  equal(blob(await requiredBase(input, LEGACY)), LEGACY_BLOB, "unchanged archive proof owner");
  verifyTargetRegistry(input.registryBytes, work.binding);
  const prior = sourceRow(input.basePolicyBytes, data.source.repository_id);
  need(retainedPolicySource(prior, data.source.source_head), "covered archive source row");
  const context: ProofContext = {
    session: { input, envelope: work.envelope, prior, incident: data.source },
    adapters: ports.incident,
  };
  const observed = await verifyProof(work.bytes, context);
  await ports.verifyController(work.envelope);
  await sourceCheckpoint(context, observed);
  need(time(await ports.incident.currentTime()) >= time(asOf), "archive clock cannot go backwards");
  return {
    classification: "incident_archived",
    source: observed.source,
    executions: observed.executions,
    checks: observed.checks,
    proof_blob: blob(work.bytes),
  };
}
interface ActiveStaging {
  readonly envelope: PolicyExecution;
  readonly document: PolicyAuthority;
  readonly record: PolicyAuthorization;
  readonly binding: PolicyTargetBinding;
  readonly originalAuthority: Buffer;
}
async function activeStagingContext(
  work: ActiveStaging,
  ports: PolicyStagingPorts,
): Promise<{
  readonly context: AuthorizedContext;
  readonly pull: PolicyMapping;
  readonly asOf: string;
}> {
  need(work.record.pull_number !== work.envelope.pull_number, "staging PR cannot authorize itself");
  const pull = await operationPull(work.record.pull_number, work.envelope.base, ports);
  const head = object(pull["head"]),
    revision = sha(head["sha"]);
  equal(
    [work.record.pull_id, work.record.head_ref],
    [pull["id"], head["ref"]],
    "exact separate operation PR",
  );
  const leaf = await singleChange(
    { base: work.envelope.base, head: revision, path: POLICY, added: false },
    ports,
  );
  const proposedPolicyBytes = await ports.readBaseFile(POLICY, revision);
  need(
    Buffer.isBuffer(proposedPolicyBytes) && blob(proposedPolicyBytes) === leaf.sha,
    "actual separate operation policy",
  );
  const input = await stagingInputs(work.envelope, ports),
    asOf = await ports.incident.currentTime();
  activeAt(work.record, asOf);
  equal(work.record.operation.target, work.binding, "staged exact source-bound target");
  await selectionInputs({ ...input, proposedPolicyBytes }, work.record);
  await ordinaryValidation(input, asOf, proposedPolicyBytes);
  verifyTargetRegistry(input.registryBytes, work.binding);
  serialGuard(work.document, work.record, input.basePolicyBytes);
  const prior = transition(
    { basePolicyBytes: input.basePolicyBytes, proposedPolicyBytes },
    work.record,
  );
  need(retainedPolicySource(prior, work.record.incident.source_head), "staged covered source");
  return {
    context: {
      session: {
        input,
        envelope: work.envelope,
        prior,
        incident: work.record.incident,
        record: work.record,
      },
      adapters: ports.incident,
    },
    pull,
    asOf,
  };
}
async function activatePolicy(
  work: ActiveStaging,
  ports: PolicyStagingPorts,
): Promise<PolicyMapping> {
  const { context, pull, asOf } = await activeStagingContext(work, ports);
  await installedVerifier(context);
  const owner = await ownerDecision(context);
  const observed = await verifyProof(await readCoordinate(work.record.proof, context), context);
  await ports.verifyController(work.envelope);
  equal(
    pullSnapshot(await operationPull(work.record.pull_number, work.envelope.base, ports)),
    pullSnapshot(pull),
    "separate operation remains exact after evidence",
  );
  equal(await ownerDecision(context), owner, "final staged owner decision/admin");
  equal(
    await requiredBase(context.session.input, B304_POLICY_AUTHORITY_PATH),
    work.originalAuthority,
    "staging base authority unchanged",
  );
  await installedVerifier(context);
  await ports.verifyController(work.envelope);
  await sourceCheckpoint(context, observed);
  const end = await ports.incident.currentTime();
  need(time(end) >= time(asOf), "staging monotonic clock");
  activeAt(work.record, end);
  return {
    classification: "authorization_staged",
    authorization_id: work.record.id,
    source: observed.source,
    executions: observed.executions,
    checks: observed.checks,
  };
}
async function stagePolicy(
  request: {
    readonly mode: "archive" | "stage";
    readonly execution: unknown;
    readonly candidate: Buffer;
  },
  ports: PolicyStagingPorts,
  targets: SourceTargets,
): Promise<PolicyMapping> {
  need(request.mode === "archive" || request.mode === "stage", "fixed staging mode");
  const bytes = Buffer.from(request.candidate),
    value: unknown = parse(bytes, request.mode === "archive" ? MAX_PROOF_BYTES : MAX_BYTES);
  let file = B304_POLICY_AUTHORITY_PATH;
  let archiveSlot: PolicySlot | undefined;
  if (request.mode === "archive") {
    proof(value);
    archiveSlot = slotFor(value.source.repository_id);
    file = B304_POLICY_PROOF_PATHS[archiveSlot];
  }
  const envelope = execution(request.execution, file);
  await ports.verifyController(envelope);
  const leaf = await singleChange(
    { base: envelope.base, head: envelope.head, path: file, added: request.mode === "archive" },
    ports,
  );
  equal(blob(bytes), leaf.sha, "materialized candidate is actual head file");
  let verification: PolicyMapping;
  if (request.mode === "archive") {
    need(archiveSlot !== undefined, "covered archive slot");
    const binding = boundTarget(archiveSlot, targets);
    need(binding !== null, "production target is UNBOUND");
    verification = await archivePolicyProof({ envelope, bytes, binding }, ports);
  } else {
    const input = { execution: envelope, readBaseFile: ports.readBaseFile };
    const originalAuthority = await requiredBase(input, B304_POLICY_AUTHORITY_PATH);
    const before = authority(originalAuthority),
      after = authority(bytes),
      slot = changedSlot(before, after);
    const record = after[slot];
    need(record !== null, "authority slot cannot be cleared or reused");
    if (record.state === "revoked") {
      verification = await revokePolicy({ before, after, slot }, envelope, ports);
    } else {
      const binding = boundTarget(slot, targets);
      need(
        before[slot] === null && binding !== null,
        "single-use activation requires source-bound target",
      );
      verification = await activatePolicy(
        { envelope, document: after, record, binding, originalAuthority },
        ports,
      );
    }
  }
  return {
    mode: request.mode,
    execution: envelope,
    candidate_blob: leaf.sha,
    admission_evaluated: false,
    semantics: "unverified",
    qualification: "unverified",
    capability_created: false,
    verification,
  };
}

export function createB304PolicyTransitionOwner(value: PolicyTargetBinding | null): PolicyOwner {
  if (value !== null) {
    target(value, "runtime");
  }
  target(B304_POLICY_EF_BOUND_TARGET, "ef");
  target(B304_POLICY_ORCH_BOUND_TARGET, "orch");
  const targets: SourceTargets = {
    runtimeToken: value === null ? null : structuredClone(value),
    ef: structuredClone(B304_POLICY_EF_BOUND_TARGET),
    orch: structuredClone(B304_POLICY_ORCH_BOUND_TARGET),
  };
  return Object.freeze({
    async prepare(input: PolicyPrepareInput) {
      const session = await makeSession(input, targets);
      return session === undefined ? undefined : recovery(session);
    },
    stage(
      mode: "archive" | "stage",
      executionValue: unknown,
      candidate: Buffer,
      ports: PolicyStagingPorts,
    ) {
      return stagePolicy({ mode, execution: executionValue, candidate }, ports, targets);
    },
  });
}
const productionOwner = createB304PolicyTransitionOwner(B304_POLICY_BOUND_TARGET);
export function prepareB304PolicyTransition(
  input: PolicyPrepareInput,
): Promise<PolicyRecovery | undefined> {
  return productionOwner.prepare(input);
}
export function verifyB304PolicyStagingChange(
  mode: "archive" | "stage",
  executionValue: unknown,
  candidate: Buffer,
  ports: PolicyStagingPorts,
): Promise<PolicyMapping> {
  return productionOwner.stage(mode, executionValue, candidate, ports);
}

async function command(file: string, args: string[]): Promise<Buffer> {
  const { stdout } = await execute(file, args, {
    encoding: "buffer",
    timeout: 60000,
    maxBuffer: 16 * MAX_BYTES,
  });
  return stdout;
}
function repositoryPath(repository: string): string {
  need(
    [
      CENTRAL,
      SOURCES.runtime.repository,
      SOURCES.token.repository,
      SOURCES.ef.repository,
      SOURCES.orch.repository,
    ].includes(repository),
    "fixed controller/consumer repository",
  );
  return "repos/" + repository;
}
async function api(path: string): Promise<unknown> {
  const result: unknown = JSON.parse((await command("gh", ["api", path])).toString("utf8"));
  return result;
}
export async function readCompleteB304CheckRuns(
  repository: string,
  revision: string,
  read: (path: string) => Promise<unknown> = api,
): Promise<unknown[]> {
  const path =
    repositoryPath(repository) +
    "/commits/" +
    sha(revision) +
    "/check-runs?per_page=100&filter=all";
  const rows: unknown[] = [];
  let total = -1;
  for (let page = 1; page <= 32; page++) {
    const value = object(await read(path + "&page=" + page)),
      entries = array(value["check_runs"]);
    need(entries.length <= 100, "bounded complete check page");
    if (total === -1) {
      total = positive(value["total_count"]);
    }
    need(total <= 3200 && value["total_count"] === total, "stable bounded complete check count");
    rows.push(...entries);
    need(rows.length <= total, "no extra check census entries");
    if (rows.length === total) {
      checkCensus(rows);
      return rows;
    }
    need(entries.length === 100, "missing intermediate check page");
  }
  throw new Error("B304 policy transition: check census exceeds bounded page count");
}
export async function readB304SourceCommit(
  repository: string,
  revision: string,
  read: (path: string) => Promise<unknown> = api,
): Promise<unknown> {
  const commit = object(await read(repositoryPath(repository) + "/git/commits/" + sha(revision)));
  equal(commit["sha"], revision, "actual immutable source commit");
  sha(object(commit["tree"])["sha"]);
  return commit;
}
export async function readB304SourceFile(
  repository: string,
  path: string,
  revision: string,
  read: (path: string) => Promise<unknown> = api,
): Promise<Buffer | null> {
  need(
    SOURCE_FILES.includes(path) ||
      (repository === SOURCES.runtime.repository && path === NIGHTLY_CALLER.path),
    "finite source file path",
  );
  const commit = object(await readB304SourceCommit(repository, revision, read)),
    treeSha = sha(object(commit["tree"])["sha"]);
  const inventory = object(
    await read(repositoryPath(repository) + "/git/trees/" + treeSha + "?recursive=1"),
  );
  need(
    inventory["sha"] === treeSha && inventory["truncated"] === false,
    "complete actual source Git tree",
  );
  const entries = array(inventory["tree"]).map(object);
  need(entries.length > 0 && entries.length <= 20000, "bounded actual source tree");
  const matches = entries.filter((entry) => entry["path"] === path);
  need(
    matches.length === 1 && matches[0]?.["mode"] === "100644" && matches[0]["type"] === "blob",
    "regular source blob without symlink/alias",
  );
  const expected = sha(matches[0]["sha"]),
    raw = object(await read(repositoryPath(repository) + "/git/blobs/" + expected));
  need(raw["encoding"] === "base64" && raw["sha"] === expected, "actual source blob metadata");
  const bytes = Buffer.from(text(raw["content"]).replace(/\s/gu, ""), "base64");
  need(
    bytes.length <= MAX_BYTES && raw["size"] === bytes.length && blob(bytes) === expected,
    "exact immutable source blob bytes",
  );
  return bytes;
}
function incidentAdapters(shared: unknown): PolicyIncidentAdapters {
  const call = async (name: string, args: unknown[]): Promise<unknown> =>
    await invoke(shared, name, args);
  return {
    currentTime: async () => text(await call("currentTime", [])),
    getRepository: (repository) => call("getRepository", [repository]),
    getDefaultBranchHead: async (repository, branch) =>
      sha(await call("getDefaultBranchHead", [repository, branch])),
    isCommitAncestor: async (repository, ancestor, descendant) => {
      const value = await call("isCommitAncestor", [repository, ancestor, descendant]);
      need(typeof value === "boolean", "existing ancestry owner boolean");
      return value;
    },
    getCheckRuns: readCompleteB304CheckRuns,
    getWorkflowRun: (repository, id) => call("getWorkflowRun", [repository, id]),
    getWorkflowRunAttempt: (repository, id, attempt) =>
      call("getWorkflowRunAttempt", [repository, id, attempt]),
    getWorkflowJobs: (repository, id, attempt) =>
      call("getWorkflowJobs", [repository, id, attempt]),
    getJobLog: async (repository, id) => {
      const value = await call("getJobLog", [repository, id]);
      need(Buffer.isBuffer(value), "existing complete log reader bytes");
      return value;
    },
    readGitFile: readB304SourceFile,
    getCommit: readB304SourceCommit,
    getDecisionComment: (repository, id) => call("getDecisionComment", [repository, id]),
    getCollaboratorPermission: (repository, login) =>
      call("getCollaboratorPermission", [repository, login]),
  };
}
async function productionPorts(): Promise<PolicyStagingPorts> {
  const [controller, evidence]: unknown[] = await Promise.all([
    import(new URL("./verify-docs-admission-change.mjs", import.meta.url).href),
    import(new URL("./verify-docs-cohort-evidence.mjs", import.meta.url).href),
  ]);
  const shared = invoke(evidence, "createAdmissionEvidenceAdapters", []);
  return {
    readBaseFile: async (path, revision) => {
      const bytes: unknown = await invoke(controller, "readAdmissionBaseFile", [path, revision]);
      need(bytes === null || Buffer.isBuffer(bytes), "existing regular base reader bytes");
      return bytes;
    },
    readTree: (revision) =>
      command("git", ["ls-tree", "--full-tree", "-r", "-t", "-z", sha(revision)]),
    isAncestor: async (base, head) => {
      try {
        await command("git", ["merge-base", "--is-ancestor", sha(base), sha(head)]);
        return true;
      } catch (error) {
        if (object(error)["code"] === 1) {
          return false;
        }
        throw error;
      }
    },
    readApi: api,
    verifyController: (value) =>
      Promise.resolve(invoke(controller, "verifyAdmissionController", [value, api])),
    incident: incidentAdapters(shared),
  };
}
async function inputFile(path: string, limit = MAX_BYTES): Promise<Buffer> {
  const info = await lstat(path);
  need(info.isFile() && info.size > 0 && info.size <= limit, "bounded regular materialized input");
  return readFile(path);
}
async function main(): Promise<void> {
  const mode = process.env["DOCS_B304_POLICY_MODE"];
  need(mode === "archive" || mode === "stage", "fixed policy staging mode");
  const [candidate, envelope] = await Promise.all([
    inputFile(
      text(process.env["DOCS_B304_POLICY_CANDIDATE_PATH"]),
      mode === "archive" ? MAX_PROOF_BYTES : MAX_BYTES,
    ),
    inputFile(text(process.env["DOCS_ADMISSION_EXECUTION_PATH"])),
  ]);
  console.log(
    JSON.stringify(
      await verifyB304PolicyStagingChange(
        mode,
        parse(envelope),
        candidate,
        await productionPorts(),
      ),
    ),
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Finish module evaluation before importing the ordinary owners, which import
  // this source themselves. Awaiting those imports here creates an ESM cycle.
  void main();
}

// V19 admission-owner negative canary; intentionally changes a protected executable.
