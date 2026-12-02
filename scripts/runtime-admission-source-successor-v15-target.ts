/** Preserve the two original installer commits; the third repairs only its caller. */
export interface InstallationImage {
  readonly blob: string;
  readonly size: number;
}
export interface InstallationChange {
  readonly path: string;
  readonly before: InstallationImage | null;
  readonly after: InstallationImage;
}
export interface InstallationBinding {
  readonly pullRequest: number;
  readonly pullId: number;
  readonly headRef: string;
  readonly baseSHA: string;
  readonly firstCommitSHA: string;
  readonly retainedCallerCommitSHA: string;
  readonly retainedCallerSourceSHA: string;
  readonly changes: readonly InstallationChange[];
}
// Populate only from an actual reviewed post-#501 installer PR, never guessed.
export const INSTALLATION_BINDING: InstallationBinding | null = {
  pullRequest: 517,
  pullId: 5611658908,
  headRef: "fix/runtime-admission-owner-main-v15-20261202",
  baseSHA: "d807964e546c04a54174b01cd274336fcbfca960",
  firstCommitSHA: "8e78f9292c7a370ca66256c6c8d79f0a76e89d6c",
  retainedCallerCommitSHA: "a5c2c269c9eb67fb958423ee434593be4d104910",
  retainedCallerSourceSHA: "7a9a6797f9dbb33a313e4e6b9d4558bf376655b3",
  changes: [
    {
      path: "scripts/docs-b304-policy-transition.ts",
      before: {
        blob: "aaf5fcdb4c14d6b9f00594d68c4daa26c10309c7",
        size: 107640,
      },
      after: {
        blob: "f13a5d5ecfc4ec629a3494712e8277def5df6930",
        size: 112694,
      },
    },
    {
      path: "scripts/docs-b304-policy-transition.test.ts",
      before: {
        blob: "23087b056de4a13fd13ff9c7c276d968d0c346d6",
        size: 65946,
      },
      after: {
        blob: "54eec6f2af7158a65d2a648d0221446436209dae",
        size: 78770,
      },
    },
    {
      path: "scripts/fixtures/docs-b304-policy-transition/orch-skipped-provider-20261201.json.gz",
      before: null,
      after: {
        blob: "7da099c3aa74bc33d8f5d50cfd3ac9fee58633ee",
        size: 62089,
      },
    },
    {
      path: ".github/workflows/docs-admission-evidence.yml",
      before: {
        blob: "b86459dddde58b4a55d55e329811b09fb8234ee0",
        size: 23082,
      },
      after: {
        blob: "0efa47d4f6e80021846507845bca2c2e910f95d1",
        size: 23491,
      },
    },
    {
      path: "scripts/docs-admission-workflow.test.mjs",
      before: {
        blob: "8d47f778ee5a3eeb195beec220dee8ca3ab34f19",
        size: 23452,
      },
      after: {
        blob: "99dd41030c4eaa52a510f29acac04902a3f93f15",
        size: 25451,
      },
    },
    {
      path: "scripts/docs-cohort-policy.test.mjs",
      before: {
        blob: "27cbdbb84c9351eed0a18bf66a366e331033c657",
        size: 143639,
      },
      after: {
        blob: "aa699c16e257f6cb4c1b42835ce97d754aecb5d3",
        size: 143936,
      },
    },
    {
      path: "docs/decisions/runtime-admission-source-successor-v15.md",
      before: null,
      after: {
        blob: "00b8bdcbb171b2847c3b65897744c5573e16e50e",
        size: 4850,
      },
    },
    {
      path: "governance/evidence/docs-source-successor/runtime-admission-source-successor-v15-installation.md",
      before: null,
      after: {
        blob: "91da8d681bf623a425a5ded1857ae975a7e63a7d",
        size: 4281,
      },
    },
  ],
};
