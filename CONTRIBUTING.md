# Contributing

Thank you for contributing to Agent Teams projects.

## Before You Start

Read the [Engineering Quality Standard](docs/engineering-quality-standard.md)
for shared practices, then apply the target repository's specific contracts
and verification requirements.

For JavaScript runtimes, follow its
[TypeScript implementation rule](docs/engineering-quality-standard.md#typescript-for-javascript-runtimes)
and identify the owning strict typecheck that covers the changed source.

For a new owned production repository or an explicit older opt-in, complete
[new repository bootstrap](docs/repository-admission.md#new-repository-bootstrap):
full explicit FMS adoption, Foundation quality configuration and real native CI.
Do not claim qualification from the configuration checker alone.

1. Read the target repository's `README.md`, `AGENTS.md`, and architecture
   documentation.
2. Before coding, identify applicable accepted decisions for changes to public
   contracts, bounded-context ownership, security boundaries, persistence
   semantics, or release policy. Resolve new or conflicting decisions through
   the target repository's documented authority.
3. If the repository adopts the organization Feature Module Standard, read its
   local adoption profile for scope, extensions, deviations, and exact gates.
4. Use the assigned delivery route. Where a PR is required, work on a short-lived
   branch with a conventional prefix such as `feat/`, `fix/`, `refactor/`,
   `docs/`, or `chore/`. For owner-authorized documentation, follow
   [prompt documentation delivery](docs/ci-cd-practices.md#prompt-delivery-for-authorized-documentation);
   a direct main push is available only when active repository rules permit it.

## Pull Requests

- Keep one coherent concern per pull request.
- Use a Conventional Commit style pull request title.
- Include the verification commands and results.
- State compatibility, migration, security, and rollback impact when applicable.
- Do not mix generated churn or unrelated refactors into the change.
- Resolve review conversations before merge.
- Do not request or assign reviewers without the user's explicit instruction; perform and document full agent self-review, fix actionable findings, and preserve all independent-approval and branch-protection requirements under the [organization review assignment policy](GOVERNANCE.md#pull-request-review-assignment).

For an executable-specification change, identify the repository-owned schema or
contract and its version, positive and negative fixtures, and the exact command
that gates it. Describe runtime binding and migration impact when either changes.
If the applicability matrix says the change is not applicable, record explicit
`N/A` with the ownership reason. Do not add validation or state-machine packages,
or enable a foundation capability, without a real repository-owned model and a
gate that imports or executes it.

Repository-specific instructions override this baseline where they are stricter.
