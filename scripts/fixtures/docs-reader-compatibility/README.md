# Retained shared-data reader regressions

These compressed JSON files contain data and schemas only. Tests do not execute
historical source, fetch schemas, or depend on a branch continuing to exist.
`manifest.json` records the exact Central commit, commit tree, path, ordinary Git
blob identity, uncompressed length and SHA-256 for each file. The tests verify
those bytes before using them. Gzip timestamps are zero for reproducibility.

| Source                                     | Purpose                                                                            |
| ------------------------------------------ | ---------------------------------------------------------------------------------- |
| `d17901e6975fdb4388b1f75cad901e7f448aebbe` | Historical complete policy and registry compatible with the then-observed readers. |
| `5a6f97e4caac1bf16ef6360298ed0047be10ece5` | Complete policy and registry from the actual B304 incident.                        |
| `757122cb08ed15aba6c9eef1b1f655b77d1ac54b` | Older reader still observed by the historical disposable canary.                   |
| `b30455e32cf5d54ade6d8301637701347e4ce57c` | Deployed reader whose schemas reject generation-3 shared data.                     |
| `1abb3d62e359b93920360b664bbcc43975954ca1` | Qualified Runtime/Token target supporting generation 3 but only policy 3.0/3.1.    |
| `3312954a5cb94624917bb59810ffa4731ea5bfa6` | Later reader whose schemas accept both the existing data and policy 3.2.           |
| `dd3a8a7df424f89e0e2eaf41ff86d7f10f9875d3` | Exact proposed PR #508 registry; stable38 at index 53 requires policy 3.2.         |

The tests isolate policy failure from registry failure by replacing only the
Orchestrator row with its retained historical row in an in-memory test copy.
They also construct hypothetical observed-reader adoption to compare the two
generation-3 readers against the unchanged complete registry bytes. Those test
copies are neither a recovery proposal nor evidence of consumer adoption,
semantic qualification, or installed authority. Existing semantic and evidence
checks remain necessary.
