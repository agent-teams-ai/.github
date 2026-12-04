import type { B304IncidentAdapters } from "./docs-b304-registry-incident.ts";

export type PolicyMapping = Record<string, unknown>;
export type PolicySlot = "runtime" | "token" | "ef" | "orch" | "platform";
export type PolicyReadFile = (path: string, revision: string) => Promise<Buffer | null>;

export interface PolicyTargetBinding {
  readonly cohort: PolicyMapping;
  readonly qualified_event: PolicyMapping;
}

export interface PolicyExecution {
  readonly controller: { readonly repository: string; readonly repository_id: number };
  readonly pull_number: number;
  readonly pull_id: number;
  readonly head_ref: string;
  readonly run_id: number;
  readonly run_attempt: number;
  readonly base: string;
  readonly head: string;
  readonly execution_base: string;
  readonly changed_files: readonly string[];
}

export interface PolicyCoordinate {
  readonly revision: string;
  readonly path: string;
  readonly blob: string;
}

export interface PolicyAuthorization {
  readonly id: string;
  readonly state: "active" | "revoked";
  readonly valid_from: string;
  readonly expires_at: string;
  readonly controller: PolicyExecution["controller"];
  readonly pull_number: number;
  readonly pull_id: number;
  readonly head_ref: string;
  readonly operation: {
    readonly kind: "selection";
    readonly repository_id: number;
    readonly before_policy_blob: string;
    readonly after_policy_blob: string;
    readonly registry_blob: string;
    readonly exceptions_blob: string;
    readonly target: PolicyTargetBinding;
  };
  readonly incident: {
    readonly repository: string;
    readonly repository_id: number;
    readonly source_head: string;
    readonly source_tree: string;
    readonly runner_revision: string;
  };
  readonly proof: PolicyCoordinate;
  readonly verifier_source: PolicyCoordinate;
  readonly owner_decision: {
    readonly comment_id: number;
    readonly actor_id: number;
    readonly actor_login: string;
    readonly body_digest: string;
  };
}

export interface PolicyAuthority {
  readonly schema_version: 1;
  readonly runtime: PolicyAuthorization | null;
  readonly token: PolicyAuthorization | null;
  readonly ef: PolicyAuthorization | null;
  readonly orch: PolicyAuthorization | null;
  readonly platform: PolicyAuthorization | null;
}

export type PolicyExecutionSlot = "dedicated_push" | "runtime_nightly";

export interface PolicyExecutionProof {
  readonly caller: { readonly path: string; readonly blob: string };
  readonly central_inputs: {
    readonly policy: PolicyCoordinate;
    readonly registry: PolicyCoordinate;
    readonly policy_schema: PolicyCoordinate;
    readonly registry_schema: PolicyCoordinate;
  };
  readonly run: PolicyMapping;
  readonly attempt: PolicyMapping;
  readonly jobs: readonly PolicyMapping[];
  readonly parser_errors: {
    readonly policy: readonly unknown[];
    readonly registry: readonly unknown[];
  };
  readonly logs: readonly {
    readonly role: "trusted-authorize" | "trusted-qualification" | "docs-protocol-check";
    readonly job_id: number;
    readonly bytes: number;
    readonly digest: string;
  }[];
}

export interface PolicyProof {
  readonly schema_version: 1;
  readonly source: PolicyAuthorization["incident"];
  readonly source_files: readonly { readonly path: string; readonly blob: string }[];
  readonly checks: readonly PolicyMapping[];
  readonly executions: {
    readonly dedicated_push: PolicyExecutionProof;
    readonly runtime_nightly: PolicyExecutionProof | null;
  };
}

export interface PolicyIncidentAdapters extends B304IncidentAdapters {
  getCommit(this: void, repository: string, revision: string): Promise<unknown>;
}

export interface PolicyPrepareInput {
  readonly execution: unknown;
  readonly readBaseFile: PolicyReadFile;
  readonly verifyController: (execution: unknown) => Promise<unknown>;
  readonly asOf: string;
  readonly basePolicyBytes: Buffer;
  readonly proposedPolicyBytes: Buffer;
  readonly registryBytes: Buffer;
  readonly exceptionsBytes: Buffer;
}

export interface PolicyPending {
  readonly status: "recovery_pending";
  readonly repository_id: number;
  readonly source_head: string;
  readonly semantics: "unverified";
  readonly qualification: "unverified";
  readonly incident_id: string;
  readonly recovery_family: "b304-policy-generation-transition";
}

export interface PolicyRecovery {
  verify(entry: unknown, head: string, adapters: PolicyIncidentAdapters): Promise<PolicyPending>;
  finalize(
    report: unknown,
    execution: unknown,
  ): Promise<{
    readonly evidence: PolicyMapping;
    readonly legacyView: PolicyMapping;
  }>;
}

export interface PolicyStagingPorts {
  readonly readBaseFile: PolicyReadFile;
  readTree(this: void, revision: string): Promise<Buffer>;
  isAncestor(this: void, base: string, head: string): Promise<boolean>;
  readApi(this: void, path: string): Promise<unknown>;
  verifyController(this: void, execution: unknown): Promise<unknown>;
  readonly incident: PolicyIncidentAdapters;
}

export interface PolicyOwner {
  prepare(input: PolicyPrepareInput): Promise<PolicyRecovery | undefined>;
  stage(
    mode: "archive" | "stage",
    execution: unknown,
    candidate: Buffer,
    ports: PolicyStagingPorts,
  ): Promise<PolicyMapping>;
}
