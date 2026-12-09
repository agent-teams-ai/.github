import assert from "node:assert/strict";
import { parseCompleteTree, type CompleteTree } from "./runtime-admission-source-successor-v4.ts";
import {
  checkOrdinarySource as checkFrozenV24,
  assertPreservedSourceInputs as assertFrozenV24Inputs,
  mapping,
  gitSHA,
} from "./runtime-admission-source-successor-v24.ts";
export {
  mapping,
  array,
  gitSHA,
  positive,
  blobSHA,
  authorizingPullSnapshot,
  assertPreservedV15Protection,
  assertPreservedV18Protection,
  assertPreservedV19Protection,
  FROZEN_V18_SHA,
  FROZEN_V19_SHA,
  FROZEN_V20_SHA,
  FROZEN_V21_SHA,
  FROZEN_V22_SHA,
  FROZEN_V23_SHA,
  assertPreservedSource20Protection,
  assertPreservedSource21Protection,
  assertPreservedSource22Protection,
  assertPreservedSource23Protection,
  PREPARATION_PREDECESSOR_SHA,
  treeData,
  inputData,
  blobData,
  assertPackageManagerVersion,
  REPOSITORY,
  REPOSITORY_ID,
  OWNER,
  ORDINARY_AUTHORITY_PATHS,
} from "./runtime-admission-source-successor-v24.ts";
export {
  SOURCE_REF,
  SOURCE_CONTEXT,
  PREDECESSOR_CONTEXT,
  EVIDENCE_CONTEXT,
  assertMainProtection,
  planProtectionTransition,
  assertSourceLock,
  assertPreservedSource24Protection,
} from "./runtime-admission-source-successor-v25-authority.ts";
import {
  CALLER_PATH,
  LOCK_PATH,
  WORKSPACE_PATH,
  TARGET,
} from "./runtime-admission-source-successor-v25-target.ts";
export { FROZEN_V26_SHA } from "./runtime-admission-source-successor-v25-target.ts";
export const FROZEN_V24_SHA = TARGET.predecessorSHA;
export const SOURCE_WORKFLOW = ".github/workflows/runtime-admission-source-successor-v26.yml";
export const CALLER_WORKFLOW = CALLER_PATH;
export const CANARY_WORKFLOW = ".github/workflows/runtime-admission-source-v25-canary.yml";
export const CANARY_REFS = Object.freeze([
  "refs/heads/qualification/runtime-admission-positive-v26",
  "refs/heads/qualification/runtime-admission-runtime-negative-v26",
  "refs/heads/qualification/runtime-admission-admission-negative-v26",
]);
export const MECHANISM_PATHS = Object.freeze([LOCK_PATH, WORKSPACE_PATH]);
export const INSTALLER_PATHS = Object.freeze([...MECHANISM_PATHS]);
export const PRODUCT_INSTALLER_PATHS = Object.freeze([CALLER_WORKFLOW, ...MECHANISM_PATHS]);
export const INSTALL_PATHS = Object.freeze([CALLER_WORKFLOW]);
export const SOURCE_INPUTS = Object.freeze([
  "scripts/runtime-admission-source-qualification.test.ts",
  "scripts/runtime-admission-source-qualification.ts",
  "scripts/runtime-admission-source-installation.test.ts",
  "scripts/runtime-admission-source-installation.ts",
  "scripts/runtime-admission-renovate-evidence.test.ts",
  "scripts/runtime-admission-renovate-evidence.ts",
  "scripts/runtime-admission-renovate-dependencies.ts",
  "scripts/runtime-admission-renovate-dependencies.test.ts",
  "scripts/runtime-admission-source-successor-v25-authority.test.ts",
  "scripts/runtime-admission-source-successor-v25-authority.ts",
  "scripts/runtime-admission-source-successor-v25-bootstrap.ts",
  "scripts/runtime-admission-source-successor-v25-execution.ts",
  "scripts/runtime-admission-source-successor-v25-installation.ts",
  "scripts/runtime-admission-source-successor-v25-provider.ts",
  "scripts/runtime-admission-source-successor-v25-target.test.ts",
  "scripts/runtime-admission-source-successor-v25-target.ts",
  "scripts/runtime-admission-source-successor-v25-tests.ts",
  "scripts/runtime-admission-source-successor-v25-transport.ts",
  "scripts/runtime-admission-source-successor-v25.ts",
  ".github/workflows/runtime-admission-source-successor-v26.yml",
  ".github/workflows/runtime-admission-source-successor-v25-full-preparation.yml",
  "tsconfig.runtime-admission-source-successor-v25.json",
]);
export const FROZEN_PREDECESSOR_IMAGES: readonly (readonly [string, string])[] = Object.freeze([
  [
    ".github/workflows/runtime-admission-source-successor-v24-full-preparation.yml",
    "08b2d488c4e6baa0987cc21bde8cee21efe46c70",
  ],
  [
    ".github/workflows/runtime-admission-source-successor-v24.yml",
    "4021ea2702c2b5cc178e3e7425acafabdf6c2024",
  ],
  [
    "scripts/runtime-admission-source-successor-v24-bootstrap.ts",
    "8071b2b3c6e96cd7cb5dfb6b1628e3d88424e42e",
  ],
  [
    "scripts/runtime-admission-source-successor-v24-execution.ts",
    "4882bbd0c1f32e84676b8344631d2e3dfa725f99",
  ],
  [
    "scripts/runtime-admission-source-successor-v24-installation.ts",
    "6fc506afc464f66f1a7bf7564de9c62ec3eb84af",
  ],
  [
    "scripts/runtime-admission-source-successor-v24-provider.test.ts",
    "c46da76abe130ae989ba619074d5b753f370629e",
  ],
  [
    "scripts/runtime-admission-source-successor-v24-provider.ts",
    "1d4cc73de171f0cf7f96e77b00e303d680d26eaa",
  ],
  [
    "scripts/runtime-admission-source-successor-v24-target.ts",
    "2a842f735d95c6f164fa5d92e2be1b420be6c9c8",
  ],
  [
    "scripts/runtime-admission-source-successor-v24-test-fixtures.ts",
    "d616b357de524be89d50528dda00a0fe09761775",
  ],
  [
    "scripts/runtime-admission-source-successor-v24-tests.ts",
    "d98ab671b2619af4a58a0478470dc4d81728ae81",
  ],
  [
    "scripts/runtime-admission-source-successor-v24-transport.ts",
    "a173b31f77cf8ec2713820fe319cc541135150b0",
  ],
  [
    "scripts/runtime-admission-source-successor-v24.test.ts",
    "36690a16eec76f922a8364f0f0d11f877b40227f",
  ],
  ["scripts/runtime-admission-source-successor-v24.ts", "cb3695fab0dcd14e39653dad1692a43c85322a3e"],
  [
    "tsconfig.runtime-admission-source-successor-v24.json",
    "f3965e062fb89dca9a4d42b854527f52122bcd49",
  ],
]);

export function assertPreservedSourceInputs(tree: CompleteTree): void {
  assertFrozenV24Inputs(tree);
  for (const [path, sha] of FROZEN_PREDECESSOR_IMAGES) {
    const entry = tree.entries.get(path);
    assert.ok(
      entry?.type === "blob" && entry.mode === "100644" && entry.sha === sha,
      "Preserved Source24 input changed or missing: " + path,
    );
  }
}

/** Ordinary requests retain the original predecessor evidence without alteration. */
export async function checkOrdinarySource(
  raw: unknown,
  baseManifest: Buffer,
  baseLock: Buffer,
  sourceSHA: string,
): Promise<string> {
  const evidence = mapping(raw);
  const b = mapping(evidence.baseTree),
    h = mapping(evidence.headTree);
  const base = parseCompleteTree(b, gitSHA(b.sha)),
    head = parseCompleteTree(h, gitSHA(h.sha));
  for (const path of [
    ...SOURCE_INPUTS,
    ...INSTALL_PATHS,
    ".github/workflows/ci.yml",
    ".github/workflows/node24-compatibility.yml",
  ]) {
    assert.deepEqual(
      head.entries.get(path),
      base.entries.get(path),
      "Ordinary PR changes V26 authority: " + path,
    );
  }
  const { assertRenovateDependencyChange, isRenovateDependencyChange } =
    await import("./runtime-admission-renovate-dependencies.ts");
  if (isRenovateDependencyChange(raw)) {
    return assertRenovateDependencyChange(raw);
  }
  return checkFrozenV24(raw, baseManifest, baseLock, sourceSHA);
}
