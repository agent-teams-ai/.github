/** Preserve the original installer and correction; only the third commit embeds source S. */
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
  readonly correctionCommitSHA: string;
  readonly changes: readonly InstallationChange[];
}
// Bind only an actual separately reviewed V18 installer; all future identities remain absent.
export const INSTALLATION_BINDING: InstallationBinding | null = {
  pullRequest: 519,
  pullId: 5615774243,
  headRef: "fix/runtime-admission-owner-main-v18-20261202",
  baseSHA: "d807964e546c04a54174b01cd274336fcbfca960",
  firstCommitSHA: "b4fe5e60d65de77c1710435399eee83d1fa8dfb0",
  correctionCommitSHA: "ad748337b64108975de082142e3be195ffa77f26",
  changes: [
    {
      path: "docs/decisions/runtime-admission-source-successor-v18.md",
      before: null,
      after: {
        blob: "c5d6b9c60c8663079cf9608cd71bee56d02122d4",
        size: 13585,
      },
    },
    {
      path: "governance/evidence/docs-source-successor/runtime-admission-source-successor-v18-installation.md",
      before: null,
      after: {
        blob: "648ac8811b061dd42d03de47c08d78ed036b777a",
        size: 9345,
      },
    },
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
        blob: "9568447801918447088f33c85bfe79453e49cc3b",
        size: 23492,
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
      path: "package.json",
      before: {
        blob: "5ab4bcd5e495d684c9a235c90272b94689dca154",
        size: 2493,
      },
      after: {
        blob: "0f66939f87679f1c73e55ce71bcb4a2d5da88199",
        size: 2495,
      },
    },
    {
      path: "tools/renovate-validation/package.json",
      before: {
        blob: "e3d0a775c8bf28678afa9cd2ca2e9e7eedd131eb",
        size: 556,
      },
      after: {
        blob: "34aa289254e1a96c321f0b3c94ba19d2725ddc41",
        size: 557,
      },
    },
    {
      path: "docs/engineering-quality-profile.json",
      before: {
        blob: "41e75d3d5e7862aca1ad8b1285b725f259634cbe",
        size: 3327,
      },
      after: {
        blob: "e55a32ad4c956bdf0c9b5e6c0a1bebdb555e96d8",
        size: 3328,
      },
    },
    {
      path: "scripts/check-quality-scope.mjs",
      before: {
        blob: "c6d41a2b4fcc4d72819bdb1be435dd6eb539e3e2",
        size: 31105,
      },
      after: {
        blob: "58168b785536df356a44a02698cffdfbbf31884e",
        size: 31694,
      },
    },
    {
      path: "scripts/check-quality-scope.test.mjs",
      before: {
        blob: "4220de250301cadaebce3c234006ed9df695435f",
        size: 32524,
      },
      after: {
        blob: "3578463c0f2268e4c2519aeb421521506c3c25ae",
        size: 33330,
      },
    },
    {
      path: "scripts/validate-renovate.test.ts",
      before: {
        blob: "d8f2bf2ac9b29b51c132bdd4e8e223a3e52e0767",
        size: 9413,
      },
      after: {
        blob: "925776589a3a324e1966c337e205569c44f40031",
        size: 9416,
      },
    },
    {
      path: "docs/node-runtime-compatibility.md",
      before: {
        blob: "acb83a75d241f2baa0bbbaab767ee0627f6a3c64",
        size: 6270,
      },
      after: {
        blob: "063f7e537df2c058337b68233514de6a9dcc1154",
        size: 6271,
      },
    },
    {
      path: ".github/workflows/ci.yml",
      before: {
        blob: "e42685135114b09ec026d542f30747ec9d8dddfe",
        size: 1169,
      },
      after: {
        blob: "d72948a29ce79736f54a345535cdb2cb5585b5a3",
        size: 1170,
      },
    },
    {
      path: ".github/workflows/node24-compatibility.yml",
      before: {
        blob: "f3950ece63fa24b20c105c534b1ea8af4b3d7182",
        size: 1472,
      },
      after: {
        blob: "6bec10920f60c94cf038d5f00f9363e7424348ca",
        size: 1473,
      },
    },
    {
      path: ".github/workflows/docs-cohort-authority-evolution-v8.yml",
      before: {
        blob: "b4f45b4b0d03655b2932522001b729cd10a02a27",
        size: 8856,
      },
      after: {
        blob: "7cb09278a385bb2533b7ac39bf8b0f611941eb5a",
        size: 8857,
      },
    },
    {
      path: "scripts/docs-cohort-authority-evolution-v8.test.mjs",
      before: {
        blob: "908971f0a497268f6d0becc311469c7a15690e8d",
        size: 13811,
      },
      after: {
        blob: "0c81d0f7b53f46aceffa46b69e32b0f3f97f2c24",
        size: 13812,
      },
    },
    {
      path: ".github/workflows/organization-inventory-drift.yml",
      before: {
        blob: "454895d3558437b884299e9e23402a4dca59ca19",
        size: 1235,
      },
      after: {
        blob: "13e0f177b9bdc27f88851dd95cc7d1401249360a",
        size: 1236,
      },
    },
    {
      path: ".github/workflows/docs-fleet-audit.yml",
      before: {
        blob: "40788593a0a9252baee5fe1c88c712cf2f541864",
        size: 1094,
      },
      after: {
        blob: "2687f56b3e7bf5d95bccd8b040c79a16c2a94306",
        size: 1095,
      },
    },
    {
      path: ".github/workflows/repository-admission-check.yml",
      before: {
        blob: "7ef4ee6eead25a7a678635593879867362969525",
        size: 1255,
      },
      after: {
        blob: "2aa06d0d8423c9a5f007007b9263ffd7441fdd91",
        size: 1256,
      },
    },
  ],
};
