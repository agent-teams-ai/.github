/** Actual Draft PR540 D prefix; F is its later caller-only child, never a guessed hash. */
export interface InstallationImage {
  readonly blob: string;
  readonly size: number;
}
export interface InstallationChange {
  readonly path: string;
  readonly before: InstallationImage;
  readonly after: InstallationImage;
}
export interface InstallationBinding {
  readonly pullRequest: number;
  readonly pullId: number;
  readonly headRef: string;
  readonly baseSHA: string;
  readonly mechanismCommitSHA: string;
  readonly mechanismTreeSHA: string;
  readonly changes: readonly InstallationChange[];
}
export const INSTALLATION_BINDING: InstallationBinding = {
  pullRequest: 540,
  pullId: 5634806035,
  headRef: "fix/admission-pr-freshness-source21-20261203",
  baseSHA: "1469c7495d8418939a3d098840418d0cad641721",
  mechanismCommitSHA: "bef12033b5c03588f8b7bf085daa6f225526c263",
  mechanismTreeSHA: "eaea2b9f5970ca9f3a67345a8fc95f9eb53b387e",
  changes: [
    {
      path: ".github/workflows/docs-admission-evidence.yml",
      before: {
        blob: "5cf5fc72b1fd9568bf371215566b4c73f046822d",
        size: 23550,
      },
      after: {
        blob: "c1bc083343cbd5985187e0f6df3d094cd10d4534",
        size: 23532,
      },
    },
    {
      path: "scripts/docs-b304-policy-transition.ts",
      before: {
        blob: "26d4b1889dacec7031ea42d9977488d72429816a",
        size: 91982,
      },
      after: {
        blob: "82cb539d9c4c465486e16d27535cccb6efe80074",
        size: 91971,
      },
    },
    {
      path: "scripts/docs-admission-workflow.test.mjs",
      before: {
        blob: "44464557b790ea9046aab1b3b832f84446b6ba58",
        size: 26675,
      },
      after: {
        blob: "0a725d2d7baff6f19673c186203c89f857da9637",
        size: 29057,
      },
    },
    {
      path: "scripts/docs-b304-policy-transition.test.ts",
      before: {
        blob: "e66e6d874882eb348690af96caebefe0d4489f60",
        size: 80466,
      },
      after: {
        blob: "1c01581a9015fb51fea505ab0bb1ffe4c1802dc7",
        size: 83430,
      },
    },
  ],
};
