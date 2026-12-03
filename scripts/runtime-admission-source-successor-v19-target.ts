/** Preserve C1/C2/C3; only the fourth commit embeds qualified source S. */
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
  readonly integrationCorrectionCommitSHA: string;
  readonly changes: readonly InstallationChange[];
}
// Actual local three-commit proposal/correction prefix; no qualified source or final caller is asserted.
export const INSTALLATION_BINDING: InstallationBinding | null = {
  pullRequest: 524,
  pullId: 5618603663,
  headRef: "fix/docs-patched-cohort-runtime-20261203",
  baseSHA: "9d52bdf646d3c36d96c19b605928bf5f55154fff",
  firstCommitSHA: "1a31e620c4f6135c931c159193a6a4097bffc7ea",
  correctionCommitSHA: "bcc09f73b4f3af0b5f60fe0ed7a5ba2feae4e3db",
  integrationCorrectionCommitSHA: "948d9bc83886dc68f40f51ab312119f786e1b992",
  changes: [
    {
      path: ".github/workflows/docs-cohort-append-only.yml",
      before: {
        blob: "c50e7490b7a9d0aba3d80ef09a7b892197614ea5",
        size: 11516,
      },
      after: {
        blob: "acafa391fdcc7d42eafa1129b59f8b4de31918a9",
        size: 12576,
      },
    },
    {
      path: "docs/decisions/runtime-admission-source-successor-v19.md",
      before: null,
      after: {
        blob: "556815e552fb2fd4feee6b3f2ee9575e7cc6334f",
        size: 5982,
      },
    },
    {
      path: "docs/engineering-quality.md",
      before: {
        blob: "a5e5b20695623cb97e880d417b8179069af787d2",
        size: 45569,
      },
      after: {
        blob: "0551315dcfb20881a3cde7e20ff9a457e2b8989b",
        size: 46505,
      },
    },
    {
      path: "docs/governance/docs-gen3-current-policy-mapping.md",
      before: {
        blob: "0be5d5450c33771ec2020a2f896ea3b288bd3dc0",
        size: 10552,
      },
      after: {
        blob: "b1ca3cbe57c698eb67979de88da86045275cfdfa",
        size: 12467,
      },
    },
    {
      path: "governance/docs-qualified-cohorts.schema.json",
      before: {
        blob: "d28a003c629e493f0e361842da071dda77b8b7f6",
        size: 31354,
      },
      after: {
        blob: "23b65763e65290f2de86b76d6abb3c7a3932898c",
        size: 32202,
      },
    },
    {
      path: "governance/evidence/docs-source-successor/runtime-admission-source-successor-v19-installation.md",
      before: null,
      after: {
        blob: "3dbbf46bb6e7040e09f2282f91769872cf662191",
        size: 5007,
      },
    },
    {
      path: "scripts/docs-cohort-policy.test.mjs",
      before: {
        blob: "aa699c16e257f6cb4c1b42835ce97d754aecb5d3",
        size: 143936,
      },
      after: {
        blob: "a461344a0483a1a2f744f6960586fbc6a5d6c164",
        size: 147767,
      },
    },
    {
      path: "scripts/docs-cohort-v2.test.mjs",
      before: {
        blob: "f5df51ad027ae786934168471e812a2ee6edeee5",
        size: 43143,
      },
      after: {
        blob: "8ebd9f1d01897322f14be244e882aa6f02f0bc73",
        size: 43265,
      },
    },
    {
      path: "scripts/docs-managed-runtime-policy.test.ts",
      before: {
        blob: "017fb7ca3c42c08e356da0d1f2741732f355025a",
        size: 4473,
      },
      after: {
        blob: "2e3c545b178b897b48093784e52d754b8a5b7139",
        size: 5024,
      },
    },
    {
      path: "scripts/docs-managed-runtime-policy.ts",
      before: {
        blob: "ca4886e31035611ca7a32521c40c141ff6aab114",
        size: 4132,
      },
      after: {
        blob: "4fb1a78657640c58ef43e426f3f7f8ec3d2a7a17",
        size: 4547,
      },
    },
    {
      path: "scripts/verify-docs-cohort-evidence.mjs",
      before: {
        blob: "7803ff3cf787b2081b5ff9b4063755df63da5e3c",
        size: 76666,
      },
      after: {
        blob: "8757367696563e96fbac4b761f590de2c4beb5ff",
        size: 78587,
      },
    },
    {
      path: "scripts/verify-docs-consumer-gate.test.mjs",
      before: {
        blob: "437f44dc5826167ed2cabf05eb225af6aee1250f",
        size: 130537,
      },
      after: {
        blob: "68846c36aa4a8e87be36ed4ae1358899b552be97",
        size: 130549,
      },
    },
  ],
};
