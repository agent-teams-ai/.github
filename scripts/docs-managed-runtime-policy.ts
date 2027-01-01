import assert from "node:assert/strict";

export interface DocsManagedRuntime {
  readonly selectedLane: "node-26-managed-qualified";
  readonly node: string;
  readonly pnpm: string;
  readonly qualificationRuntime: Readonly<{
    nodeVersion: string;
    pnpmVersion: string;
    platform: "linux";
    architecture: "x64";
  }>;
}

function managedRuntime(
  node: string,
  pnpm: string,
  nodeVersion: string,
  pnpmVersion: string,
): DocsManagedRuntime {
  return Object.freeze({
    selectedLane: "node-26-managed-qualified",
    node,
    pnpm,
    qualificationRuntime: Object.freeze({
      nodeVersion,
      pnpmVersion,
      platform: "linux",
      architecture: "x64",
    }),
  });
}

/** One row per published policy. Rows are immutable; a new policy only adds a row. */
const PUBLISHED_POLICY_RUNTIMES: ReadonlyMap<unknown, DocsManagedRuntime> = new Map([
  ["3.0.0", managedRuntime(">=26.0.0 <27", ">=11.17.0 <12", "26.11.1", "11.20.0")],
  ["3.1.0", managedRuntime(">=26.12.1 <27", ">=11.17.0 <12", "26.12.1", "11.20.0")],
  ["3.2.0", managedRuntime(">=26.12.1 <27", ">=11.17.0 <12", "26.12.1", "11.24.0")],
  ["3.3.0", managedRuntime(">=26.12.1 <27", ">=11.17.0 <12", "26.12.1", "11.28.10")],
  ["3.4.0", managedRuntime(">=26.15.1 <27", ">=11.17.0 <13", "26.15.1", "12.31.0")],
]);

// Historical policy 3.0.0 remains a distinct, immutable runtime contract.
export const DOCS_COHORT_V3_RETAINED_RUNTIME = PUBLISHED_POLICY_RUNTIMES.get("3.0.0")!;

/** Select only an explicit published-policy identity; runtime ranges are not selectors. */
export function docsCohortV3Runtime(identity: unknown): DocsManagedRuntime {
  assert.ok(
    identity !== null && typeof identity === "object" && !Array.isArray(identity),
    "Cohort v3 policy identity must be a closed mapping.",
  );
  assert.deepEqual(
    Object.keys(identity).toSorted(),
    ["digest", "id", "version"],
    "Cohort v3 policy identity has unexpected fields.",
  );
  assert.ok(
    "id" in identity &&
      identity.id === "agent-teams.docs-protocol-current-policy" &&
      "digest" in identity &&
      typeof identity.digest === "string" &&
      /^sha256:(?!0{64}$)[0-9a-f]{64}$/u.test(identity.digest),
    "Cohort v3 policy identity must bind the exact ID and nonzero source digest.",
  );
  assert.ok("version" in identity, "Cohort v3 policy identity has no version.");
  const runtime = PUBLISHED_POLICY_RUNTIMES.get(identity.version);
  if (runtime === undefined) {
    throw new Error("Cohort v3 policy identity version is not admitted.");
  }
  return runtime;
}

/** The canonical closure resolver is separate from this physical qualification selection. */
export function docsQualificationPnpmVersion(
  qualificationProfile: unknown,
  selectedPolicyIdentity?: unknown,
): string {
  switch (qualificationProfile) {
    case "none":
    case "legacy":
    case "cohort-v2":
      assert.equal(
        selectedPolicyIdentity,
        undefined,
        "Historical qualification cannot carry a generation 3 runtime selector.",
      );
      return qualificationProfile === "cohort-v2" ? "11.20.0" : "11.18.0";
    case "cohort-v3":
      return docsCohortV3Runtime(selectedPolicyIdentity).qualificationRuntime.pnpmVersion;
    default:
      throw new Error("Qualification profile has no admitted pnpm runtime.");
  }
}

/** Called only after authorization of the committed selected Cohort record. */
export function docsQualificationNodeVersion(
  qualificationProfile: unknown,
  selectedPolicyIdentity?: unknown,
): string {
  switch (qualificationProfile) {
    case "none":
    case "legacy":
    case "cohort-v2":
      assert.equal(
        selectedPolicyIdentity,
        undefined,
        "Historical qualification cannot carry a generation 3 runtime selector.",
      );
      return "24.21.0";
    case "cohort-v3":
      return docsCohortV3Runtime(selectedPolicyIdentity).qualificationRuntime.nodeVersion;
    default:
      throw new Error("Qualification profile has no admitted Node runtime.");
  }
}
