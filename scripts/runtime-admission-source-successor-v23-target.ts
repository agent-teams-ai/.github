/** Exact reviewed PR559 history and product images. Unqualified candidate; F is a later canonical caller-only child of D. */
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
  readonly baseTreeSHA: string;
  readonly mechanismCommitSHA: string;
  readonly mechanismTreeSHA: string;
  readonly prefix: readonly { readonly sha: string; readonly parents: readonly string[] }[];
  readonly changes: readonly InstallationChange[];
}
export const INSTALLATION_BINDING: InstallationBinding = {
  pullRequest: 559,
  pullId: 5664167109,
  headRef: "feat/admission-foundation-4.2.2-sdk-20261205",
  baseSHA: "7bcfb8a94cf3ff0f35cb962c3a26bbc856a4cc13",
  baseTreeSHA: "d1b732b83edc85049dfb10f064d253b3394c2e9e",
  mechanismCommitSHA: "ff99fb68b18ceb4bddcbca04e32b2dcb2ca474d0",
  mechanismTreeSHA: "ce188adf6607648c3111190d9457978f06bb3fbd",
  prefix: [
    {
      sha: "6d400f68eea8f879ba7f2fcc90f8eb4309a84fa6",
      parents: ["7bcfb8a94cf3ff0f35cb962c3a26bbc856a4cc13"],
    },
    {
      sha: "ff99fb68b18ceb4bddcbca04e32b2dcb2ca474d0",
      parents: ["6d400f68eea8f879ba7f2fcc90f8eb4309a84fa6"],
    },
  ],
  changes: [
    {
      path: "scripts/check-repository-admission.test.ts",
      before: {
        blob: "d564e0a771239a58aefd93f481b9d6dfb86fa9e0",
        size: 39857,
      },
      after: {
        blob: "5a27cd2e930396dae5f6ac4dc56c2e8113bdb2b7",
        size: 40491,
      },
    },
    {
      path: "scripts/check-repository-admission.ts",
      before: {
        blob: "e92b12986ac364922052bf99328f34d477d0de93",
        size: 40123,
      },
      after: {
        blob: "4382e6079ce2d172339215263090344a8a08bb78",
        size: 40356,
      },
    },
  ],
};

/** Source-only native coverage is separate from the two installer product images. */
export const SOURCE_COVERAGE_IMAGES: readonly {
  readonly path: string;
  readonly blob: string;
  readonly size: number;
}[] = [
  {
    path: "docs/engineering-quality-profile.json",
    blob: "49362a62fb137fbe1b844d74497f914d03f51115",
    size: 8365,
  },
  {
    path: "scripts/check-quality-scope.mjs",
    blob: "cf569d2cf6454083d1d65d690346877246fe994a",
    size: 44942,
  },
  {
    path: "scripts/check-quality-scope.test.mjs",
    blob: "e1b6eb0d9f40045bc1ca3d1c8e250c0dbe417d6f",
    size: 38449,
  },
  {
    path: "scripts/read-docs-portable-authority-r322.test.mjs",
    blob: "fe497846d0337bcb32bf51d2e17afd275d9baff5",
    size: 41250,
  },
  {
    path: "toolchain.config.json",
    blob: "ef2df669137ad79e40e1fd187d6e4fb44f0831ed",
    size: 20855,
  },
  {
    path: "tsconfig.tooling.json",
    blob: "8292942791e6aee8f996f280c0b1e2ba880ebbc9",
    size: 6303,
  },
];

/** Exact controls against the actual preinstallation base; no general exception. */
export const PREINSTALL_CONTROLS = [
  {
    ref: "refs/heads/qualification/runtime-admission-positive-v23",
    path: "README.md",
    suffix: "\n<!-- Source23 preinstallation positive control. -->\n",
    before: {
      blob: "1520d22c47cca4d2442c20fc0a9bdeae6e3b8705",
      size: 8976,
    },
    after: {
      blob: "38d2278ed1286c6903299605408316887f95c760",
      size: 9029,
    },
  },
  {
    ref: "refs/heads/qualification/runtime-admission-runtime-negative-v23",
    path: "scripts/compiler-floor.ts",
    suffix: "\n// Source23 preinstallation runtime-negative control.\n",
    before: {
      blob: "ad1ea2749bf2f2b86f61ba9cbecd2e26249ba3cd",
      size: 6595,
    },
    after: {
      blob: "60cfa89d3b8323048cb1045795f3a4c383762a80",
      size: 6650,
    },
  },
  {
    ref: "refs/heads/qualification/runtime-admission-admission-negative-v23",
    path: "scripts/docs-b304-policy-transition.ts",
    suffix: "\n// Source23 preinstallation admission-negative control.\n",
    before: {
      blob: "82cb539d9c4c465486e16d27535cccb6efe80074",
      size: 91971,
    },
    after: {
      blob: "9d22c34e3f9d6df846daf0da9cbccdf34ea65751",
      size: 92028,
    },
  },
] as const;
