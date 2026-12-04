/** Exact reviewed PR496 history and product images. F is the later caller-only child of D. */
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
  pullRequest: 496,
  pullId: 5555287232,
  headRef: "fix/independent-docs-cohort-rollouts-20261129",
  baseSHA: "5f9f8b469254657cafa6d2d4f9a5e62ff6f6a480",
  baseTreeSHA: "940949c0ba397a4d4a268f6e4e3c7e77a575dadd",
  mechanismCommitSHA: "a615c6764d0a596b86f6b3aa6201423388269857",
  mechanismTreeSHA: "bf827a8256d0f0dff9e9d6baeeba5acee3146df4",
  prefix: [
    {
      sha: "a978da05e3a28fcb3d5a3232eaf0a3e160016feb",
      parents: ["b83d72c9bf53226700e40af6a167672602390c7c"],
    },
    {
      sha: "d67a35485de1ff2227103f4a54d0ac43fffbd41e",
      parents: ["a978da05e3a28fcb3d5a3232eaf0a3e160016feb"],
    },
    {
      sha: "c5ba1fcf1cf583eb3c7a44f33164e406673811e6",
      parents: [
        "d67a35485de1ff2227103f4a54d0ac43fffbd41e",
        "1784dbe5fcf41e1f3329e8aa0c563fc4346f7f4b",
      ],
    },
    {
      sha: "8302027c3eb5de73385e7a164065cb0044c45e0e",
      parents: ["c5ba1fcf1cf583eb3c7a44f33164e406673811e6"],
    },
    {
      sha: "955f3d0d5151844a2bddd6aaaae3da77010268db",
      parents: ["8302027c3eb5de73385e7a164065cb0044c45e0e"],
    },
    {
      sha: "9a668e29837909bf91e460c465238785efc5739a",
      parents: ["955f3d0d5151844a2bddd6aaaae3da77010268db"],
    },
    {
      sha: "bb5564d8032001a0bc974e33b76616814cf11e11",
      parents: ["9a668e29837909bf91e460c465238785efc5739a"],
    },
    {
      sha: "6f33439adc043c202630d4dd94e656f9efe26c8f",
      parents: ["bb5564d8032001a0bc974e33b76616814cf11e11"],
    },
    {
      sha: "4f4fc98d1264c4da19fefa453ae1b2d0c98e6cad",
      parents: ["6f33439adc043c202630d4dd94e656f9efe26c8f"],
    },
    {
      sha: "e90d41d9ad3c3e9a14400c5b88ab4f78bd4e79ed",
      parents: [
        "4f4fc98d1264c4da19fefa453ae1b2d0c98e6cad",
        "6621fe57f25f4fbb44afb81733b6edaba2495832",
      ],
    },
    {
      sha: "cff4585e25cb25e7c369493d3f39f02b919262da",
      parents: [
        "e90d41d9ad3c3e9a14400c5b88ab4f78bd4e79ed",
        "08d86c8a1764940298cd435d9541ace28ea2e517",
      ],
    },
    {
      sha: "89e9e022e0421c5a5e575eb7efd3976f541af899",
      parents: ["cff4585e25cb25e7c369493d3f39f02b919262da"],
    },
    {
      sha: "44ec0ae552cfa2617e0654ece738a6ad2091c602",
      parents: ["89e9e022e0421c5a5e575eb7efd3976f541af899"],
    },
    {
      sha: "df835d330585838e9c560b5b0a4ce4c541555492",
      parents: ["44ec0ae552cfa2617e0654ece738a6ad2091c602"],
    },
    {
      sha: "fee690db1ea1ac6b57882e140118d372cbea58e3",
      parents: ["df835d330585838e9c560b5b0a4ce4c541555492"],
    },
    {
      sha: "6b10eccfbb813d91ec077909f95bbec07ec26d73",
      parents: ["fee690db1ea1ac6b57882e140118d372cbea58e3"],
    },
    {
      sha: "6987b0d427a7e41f56e324cb6824db7793f53552",
      parents: ["6b10eccfbb813d91ec077909f95bbec07ec26d73"],
    },
    {
      sha: "4442719ade8dd1632015f236291044c1ec7bd51a",
      parents: [
        "6987b0d427a7e41f56e324cb6824db7793f53552",
        "5f9f8b469254657cafa6d2d4f9a5e62ff6f6a480",
      ],
    },
    {
      sha: "a615c6764d0a596b86f6b3aa6201423388269857",
      parents: ["4442719ade8dd1632015f236291044c1ec7bd51a"],
    },
  ],
  changes: [
    {
      path: ".github/workflows/docs-protocol-authoring.yml",
      before: null,
      after: {
        blob: "3e60db973708c8f0edced4c0aabffaa23d555612",
        size: 14439,
      },
    },
    {
      path: "docs/decisions/0001-qualified-docs-cohorts.md",
      before: {
        blob: "a008dd8f0247d4e34f93e74f6341db43ab32547d",
        size: 8396,
      },
      after: {
        blob: "cb73466fba07a012514f2636b57f095d25e3071a",
        size: 8807,
      },
    },
    {
      path: "docs/engineering-quality-profile.json",
      before: {
        blob: "e55a32ad4c956bdf0c9b5e6c0a1bebdb555e96d8",
        size: 3328,
      },
      after: {
        blob: "df5b9a5e0a1076c6921b1231d853822d28ffa9bd",
        size: 3554,
      },
    },
    {
      path: "docs/engineering-quality.md",
      before: {
        blob: "db0e46553cd330681a602a81648df613db1a7e4c",
        size: 45026,
      },
      after: {
        blob: "24aa8ae096e23c17d7ed7f21acfbfc71ddc11c63",
        size: 47858,
      },
    },
    {
      path: "docs/repository-admission.md",
      before: {
        blob: "8706663902dc21e9fcb28d39511fb59285d67e1a",
        size: 38962,
      },
      after: {
        blob: "417bb8d5c5ff93f189127b3857134456a5d3331a",
        size: 43493,
      },
    },
    {
      path: "scripts/check-quality-scope.mjs",
      before: {
        blob: "58168b785536df356a44a02698cffdfbbf31884e",
        size: 31694,
      },
      after: {
        blob: "3dfc9aad805f95f9a521c0891ae5da12acbb8c20",
        size: 32231,
      },
    },
    {
      path: "scripts/check-quality-scope.test.mjs",
      before: {
        blob: "3578463c0f2268e4c2519aeb421521506c3c25ae",
        size: 33330,
      },
      after: {
        blob: "b961fccc920144d0933aa142b743dc27746768f1",
        size: 33661,
      },
    },
    {
      path: "scripts/docs-admission-recovery.test.mjs",
      before: {
        blob: "a8ebae30893ede0ebd06d0f8dd3f2ac7a16079e0",
        size: 18527,
      },
      after: {
        blob: "67db20cd94d290c5e0f880acf4a7ac889710661c",
        size: 23758,
      },
    },
    {
      path: "scripts/docs-b304-policy-transition.test.ts",
      before: {
        blob: "1c01581a9015fb51fea505ab0bb1ffe4c1802dc7",
        size: 83430,
      },
      after: {
        blob: "018708903c5a5030a77476910e973c615b63e297",
        size: 84331,
      },
    },
    {
      path: "scripts/docs-caller-applicability.test.ts",
      before: null,
      after: {
        blob: "459343180abf7f2c81160580693bca3b2c36f37f",
        size: 9814,
      },
    },
    {
      path: "scripts/docs-caller-applicability.ts",
      before: null,
      after: {
        blob: "8eec4c21aa0db58ae755ef5b88d064c5d05a9ef7",
        size: 7662,
      },
    },
    {
      path: "scripts/docs-cohort-policy.mjs",
      before: {
        blob: "95a9b9b50e0d6a648e64e4253b5128b438f88d86",
        size: 55832,
      },
      after: {
        blob: "5523214f1477cfee543c0a3ff152f7d5ce4f0d37",
        size: 57196,
      },
    },
    {
      path: "scripts/docs-cohort-policy.test.mjs",
      before: {
        blob: "a461344a0483a1a2f744f6960586fbc6a5d6c164",
        size: 147767,
      },
      after: {
        blob: "2e35322495d76f3cc3c73381ed4b73fa7c7cfce5",
        size: 155090,
      },
    },
    {
      path: "scripts/docs-data-parsers.ts",
      before: null,
      after: {
        blob: "294783fc21f56c9b785f5fc16f2424b4535c24bf",
        size: 4512,
      },
    },
    {
      path: "scripts/docs-portable-consumer.test.ts",
      before: null,
      after: {
        blob: "bc5c632cdf83b15335afc53929df7034a5b15a7f",
        size: 26712,
      },
    },
    {
      path: "scripts/docs-portable-consumer.ts",
      before: null,
      after: {
        blob: "eda885252b63838b4e7e0554676ad6bd66b5adc2",
        size: 44958,
      },
    },
    {
      path: "scripts/governance-policy.mjs",
      before: {
        blob: "dae3ab8b57933b547d8eb6875899cb6e57226b0f",
        size: 49288,
      },
      after: {
        blob: "6a9c2eb52e1c60a5b70ec9a1c34af10e0f854442",
        size: 48920,
      },
    },
    {
      path: "scripts/governance-policy.test.mjs",
      before: {
        blob: "122d58e1dc4008c0189eb8e714bbb86e3f981acd",
        size: 60438,
      },
      after: {
        blob: "187e3f9ea1849c90f5af34ea4de14c2aa047a902",
        size: 60507,
      },
    },
    {
      path: "scripts/read-docs-portable-authority-r322.test.mjs",
      before: {
        blob: "e1f9bd388fb599471db7b8cc40d80f1263e495a2",
        size: 36839,
      },
      after: {
        blob: "2145bb29bea9f2d9c8ed1e71ded2631d62e63bb3",
        size: 37055,
      },
    },
    {
      path: "scripts/repository-registration.test.ts",
      before: {
        blob: "57d226674416a55260e8e719ce87cb9768753144",
        size: 20364,
      },
      after: {
        blob: "51e0c0ac63fa540a7305af136eee500ca4e9385e",
        size: 20313,
      },
    },
    {
      path: "scripts/verify-docs-cohort-evidence.mjs",
      before: {
        blob: "8757367696563e96fbac4b761f590de2c4beb5ff",
        size: 78587,
      },
      after: {
        blob: "35a38e0e0fee26de3339a764a5cfffd2d368305c",
        size: 82348,
      },
    },
    {
      path: "scripts/verify-docs-consumer-gate.mjs",
      before: {
        blob: "cf62787cee26ea3bda5cb18cc297d1bd09663d63",
        size: 91832,
      },
      after: {
        blob: "a3d9742e2e0bfb7c126c9227ecb6a214f4e5e30d",
        size: 100105,
      },
    },
    {
      path: "scripts/verify-docs-consumer-gate.test.mjs",
      before: {
        blob: "68846c36aa4a8e87be36ed4ae1358899b552be97",
        size: 130549,
      },
      after: {
        blob: "cb1cf70e8276534f033beaeb6d6a31ad80d7d99b",
        size: 153744,
      },
    },
    {
      path: "toolchain.config.json",
      before: {
        blob: "4382281e58962eb7b90b715c208953aa9b3c9466",
        size: 9251,
      },
      after: {
        blob: "36c055c96320febf19fbbb8505bbe498f2a8a823",
        size: 9758,
      },
    },
    {
      path: "tsconfig.tooling.json",
      before: {
        blob: "5353177139a1fa9ff782f6388ac9786af2d5e71f",
        size: 1819,
      },
      after: {
        blob: "68f35dc590e0d97eaaad339ba9b0f3c76a341d29",
        size: 2035,
      },
    },
  ],
};
/** Source-only native coverage is separate from the 25 installer product images. */
export const SOURCE_COVERAGE_IMAGES: readonly {
  readonly path: string;
  readonly blob: string;
  readonly size: number;
}[] = [
  {
    path: "docs/engineering-quality-profile.json",
    blob: "17cbdc2b3cbb9871a783da9d075df76de4944929",
    size: 7618,
  },
  {
    path: "scripts/check-quality-scope.mjs",
    blob: "79dbbca6fd9e67cb0b06049a9269e65ba19dfa0d",
    size: 43097,
  },
  {
    path: "scripts/check-quality-scope.test.mjs",
    blob: "76cffe9b9d4b9618858c4533591bc16875b93959",
    size: 37724,
  },
  {
    path: "scripts/read-docs-portable-authority-r322.test.mjs",
    blob: "9471cf84855672de51cd565579fd4f081cada7d6",
    size: 40525,
  },
  {
    path: "toolchain.config.json",
    blob: "4029e2c04e97dac1a5b6411edb8d1de55e8943c3",
    size: 19080,
  },
  {
    path: "tsconfig.tooling.json",
    blob: "655fd3d656e9cb091d3a65f3715f2eab776053bc",
    size: 5578,
  },
];
/** Existing three-control protocol, generated against the actual immutable preinstall base. */
export const PREINSTALL_CONTROLS = [
  {
    ref: "refs/heads/qualification/runtime-admission-positive-v22",
    path: "README.md",
    suffix: "\n<!-- Source22 preinstallation positive control. -->\n",
    before: {
      blob: "167c92a0287c9b75465406773055061747124060",
      size: 8890,
    },
    after: {
      blob: "22c4383e2cf085a06f77d433732c33b69f19c0e7",
      size: 8943,
    },
  },
  {
    ref: "refs/heads/qualification/runtime-admission-runtime-negative-v22",
    path: "scripts/compiler-floor.ts",
    suffix: "\n// Source22 preinstallation runtime-negative control.\n",
    before: {
      blob: "ad1ea2749bf2f2b86f61ba9cbecd2e26249ba3cd",
      size: 6595,
    },
    after: {
      blob: "1e9e8c0ad4f5de2fb25c34ae33566a2c17743fe0",
      size: 6650,
    },
  },
  {
    ref: "refs/heads/qualification/runtime-admission-admission-negative-v22",
    path: "scripts/docs-b304-policy-transition.ts",
    suffix: "\n// Source22 preinstallation admission-negative control.\n",
    before: {
      blob: "82cb539d9c4c465486e16d27535cccb6efe80074",
      size: 91971,
    },
    after: {
      blob: "69a0559b5503c5acb709bbdbd12966aef2c8b0cf",
      size: 92028,
    },
  },
] as const;
