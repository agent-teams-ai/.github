/** Local unqualified Source24 preparation. Actual PR566/D coordinates are reviewed. S24/F24 and hosted qualification remain unresolved. */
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
/** Current reviewed product base and exact images; package/source qualification remain separate. */

export const INSTALLATION_BASE = {
  commit: "d0a65c6c702e1783dd5ab606371b6ce3797f850b",
  tree: "5f35d46d59cd2e4e0ed0d2050280db603680a39a",
} as const;
export const INSTALLATION_CHANGES: readonly InstallationChange[] = [
  {
    path: "scripts/check-repository-admission.ts",
    before: {
      blob: "4382e6079ce2d172339215263090344a8a08bb78",
      size: 40356,
    },
    after: {
      blob: "a1c7339a6d9000b1cf8842956d5d5cc2ebc8eb0e",
      size: 40590,
    },
  },
  {
    path: "scripts/check-repository-admission.test.ts",
    before: {
      blob: "5a27cd2e930396dae5f6ac4dc56c2e8113bdb2b7",
      size: 40491,
    },
    after: {
      blob: "a17bb34a0153a4a5f88130e2503ee44a7a8bc5fc",
      size: 43218,
    },
  },
  {
    path: "docs/repository-admission.md",
    before: {
      blob: "97cbf6acd7da073947090a8d76614c9c6c032d23",
      size: 55143,
    },
    after: {
      blob: "329743b448b9d00c7ac9361868fe466aac3ec98c",
      size: 55222,
    },
  },
];

export const INSTALLATION_BINDING: InstallationBinding = {
  pullRequest: 566,
  pullId: 5669209596,
  headRef: "fix/admission-stack-0.5.0-sdk-20261206",
  baseSHA: "d0a65c6c702e1783dd5ab606371b6ce3797f850b",
  baseTreeSHA: "5f35d46d59cd2e4e0ed0d2050280db603680a39a",
  mechanismCommitSHA: "d46b7e54619810cc11e3723c220ebde0f2cc0dd8",
  mechanismTreeSHA: "00292d6b6a760f8879a7b572e709028ab554ab4e",
  prefix: [
    {
      sha: "d46b7e54619810cc11e3723c220ebde0f2cc0dd8",
      parents: ["d0a65c6c702e1783dd5ab606371b6ce3797f850b"],
    },
  ],
  changes: INSTALLATION_CHANGES,
};

/** Source-only native coverage is separate from the three installer product images. */
export const SOURCE_COVERAGE_IMAGES: readonly {
  readonly path: string;
  readonly blob: string;
  readonly size: number;
}[] = [
  {
    path: "docs/engineering-quality-profile.json",
    blob: "e3cd2e0e2990e9cd8036d10a172b21d09eed58e1",
    size: 9112,
  },
  {
    path: "scripts/check-quality-scope.mjs",
    blob: "435fe86499fc8d5829d7b0875e3dee1b0a2338ac",
    size: 46787,
  },
  {
    path: "scripts/check-quality-scope.test.mjs",
    blob: "6d9cbd71b2798128c613ff5f15569ada601177d3",
    size: 39174,
  },
  {
    path: "scripts/read-docs-portable-authority-r322.test.mjs",
    blob: "9860cf40001a5e9feb35e846ea9df259d368667a",
    size: 41975,
  },
  {
    path: "toolchain.config.json",
    blob: "0c6bc67da2381dd72d6496092fcc44599b343d9f",
    size: 22630,
  },
  {
    path: "tsconfig.tooling.json",
    blob: "a4cdb242f7b9282097a098a429d1303e755cc203",
    size: 7028,
  },
];

/** Exact controls against the actual preinstallation base; no general exception. */
export const PREINSTALL_CONTROLS = [
  {
    ref: "refs/heads/qualification/runtime-admission-positive-v24",
    path: "README.md",
    suffix: "\n<!-- Source24 preinstallation positive control. -->\n",
    before: {
      blob: "20d607cd03a41f1010393f37bdec02c6da3ffea0",
      size: 9199,
    },
    after: {
      blob: "85c26e5e195bee6899f591ce8575d313b359d51b",
      size: 9252,
    },
  },
  {
    ref: "refs/heads/qualification/runtime-admission-runtime-negative-v24",
    path: "scripts/compiler-floor.ts",
    suffix: "\n// Source24 preinstallation runtime-negative control.\n",
    before: {
      blob: "ad1ea2749bf2f2b86f61ba9cbecd2e26249ba3cd",
      size: 6595,
    },
    after: {
      blob: "ad775625b925608121283e25e4416e692159a494",
      size: 6650,
    },
  },
  {
    ref: "refs/heads/qualification/runtime-admission-admission-negative-v24",
    path: "scripts/docs-b304-policy-transition.ts",
    suffix: "\n// Source24 preinstallation admission-negative control.\n",
    before: {
      blob: "82cb539d9c4c465486e16d27535cccb6efe80074",
      size: 91971,
    },
    after: {
      blob: "32110b875475c1b5f2b544860090e42a48432413",
      size: 92028,
    },
  },
] as const;
