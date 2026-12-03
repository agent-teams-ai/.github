/** Exact observed PR498 H/I/D/P/R prefix; the caller-only child is bound at execution. */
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
  readonly historicalCommitSHA: string;
  readonly historicalParentSHA: string;
  readonly integrationCommitSHA: string;
  readonly integrationTreeSHA: string;
  readonly productCommitSHA: string;
  readonly productTreeSHA: string;
  readonly proposalCommitSHA: string;
  readonly proposalTreeSHA: string;
  readonly correctionCommitSHA: string;
  readonly correctionTreeSHA: string;
  readonly changes: readonly InstallationChange[];
}
export const INSTALLATION_BINDING: InstallationBinding = {
  pullRequest: 498,
  pullId: 5556584658,
  headRef: "fix/docs-b304-policy-orchestrator-v6-20261129-1d71",
  baseSHA: "4c83c7027499226cbc4607232c90b64c24f1414b",
  historicalCommitSHA: "f114f5cdab1d8e3d27c08a8f0d94f8fdc6e884ff",
  historicalParentSHA: "1784dbe5fcf41e1f3329e8aa0c563fc4346f7f4b",
  integrationCommitSHA: "cf00e2a06ff786ec6e7e2d58bb9ad02d0c7435e1",
  integrationTreeSHA: "3ed5388f15819e099757c352e009706e7423e5d7",
  productCommitSHA: "1b689fc23bb5d5ad91129df82602f8ce3545c67b",
  productTreeSHA: "6153f3aa4acbf822ce62ec4f2efd0a94b7a28c83",
  proposalCommitSHA: "3fa667f970e99e3edf173a3f8881bf2a0d70fcfb",
  proposalTreeSHA: "79b1260e65c14b75a3af1cebec4fd574a1b2f283",
  correctionCommitSHA: "42f421747387d12e9ad1c4758ee5d5dfbda9cb30",
  correctionTreeSHA: "f6182eb69ed91c949f6be71cd39e0ab58a3f4c55",
  changes: [
    {
      path: ".github/workflows/docs-admission-evidence.yml",
      before: {
        blob: "9568447801918447088f33c85bfe79453e49cc3b",
        size: 23492,
      },
      after: {
        blob: "5cf5fc72b1fd9568bf371215566b4c73f046822d",
        size: 23550,
      },
    },
    {
      path: "docs/decisions/runtime-admission-source-successor-v20.md",
      before: null,
      after: {
        blob: "7335790664011f68f8e92eae17751a3db0109222",
        size: 5460,
      },
    },
    {
      path: "docs/development/docs-b304-policy-transition-wip.md",
      before: {
        blob: "bfeadc9c4a358333d21bf3ea74a5368f9b18bd5e",
        size: 33969,
      },
      after: {
        blob: "b63eec15eef42a9db8de7da7e55b7813123b0b30",
        size: 34793,
      },
    },
    {
      path: "docs/engineering-quality.md",
      before: {
        blob: "0551315dcfb20881a3cde7e20ff9a457e2b8989b",
        size: 46505,
      },
      after: {
        blob: "db0e46553cd330681a602a81648df613db1a7e4c",
        size: 45026,
      },
    },
    {
      path: "governance/docs-b304-policy-transition.json",
      before: {
        blob: "4549f390eaaae82984223dfc2dd26852fddbf149",
        size: 92,
      },
      after: {
        blob: "34174ef30e14ce81a5a601001b0d546d773fe8cb",
        size: 112,
      },
    },
    {
      path: "governance/evidence/docs-source-successor/runtime-admission-source-successor-v20-installation.md",
      before: null,
      after: {
        blob: "bd5b9b5132a04684d4f88ef99546d7bd05717633",
        size: 6866,
      },
    },
    {
      path: "scripts/docs-admission-workflow.test.mjs",
      before: {
        blob: "99dd41030c4eaa52a510f29acac04902a3f93f15",
        size: 25451,
      },
      after: {
        blob: "44464557b790ea9046aab1b3b832f84446b6ba58",
        size: 26675,
      },
    },
    {
      path: "scripts/docs-b304-policy-fixtures.ts",
      before: {
        blob: "c4c85ecc2fff29fb3444012e8ddd15febd1e1809",
        size: 31990,
      },
      after: {
        blob: "c689ff62675e2c7e1241b7d8781910c1a3f28dd7",
        size: 32343,
      },
    },
    {
      path: "scripts/docs-b304-policy-transition.test.ts",
      before: {
        blob: "54eec6f2af7158a65d2a648d0221446436209dae",
        size: 78770,
      },
      after: {
        blob: "e66e6d874882eb348690af96caebefe0d4489f60",
        size: 80466,
      },
    },
    {
      path: "scripts/docs-b304-policy-transition.ts",
      before: {
        blob: "f13a5d5ecfc4ec629a3494712e8277def5df6930",
        size: 112694,
      },
      after: {
        blob: "26d4b1889dacec7031ea42d9977488d72429816a",
        size: 91982,
      },
    },
    {
      path: "scripts/docs-b304-policy-types.ts",
      before: {
        blob: "1dceda29359bc3a4a1f054910f7dfd4c703b0769",
        size: 5200,
      },
      after: {
        blob: "74457a9c7ffdd551056ded94b5e712f4e14155eb",
        size: 5262,
      },
    },
  ],
};
