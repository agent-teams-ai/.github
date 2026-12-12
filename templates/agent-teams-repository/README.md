# Agent Teams repository starter scaffold

This directory is the canonical **language-neutral starter seed** for new
organization-owned repositories. Copy the applicable files into a newly
created repository, then complete the full
[repository admission and bootstrap](../../docs/repository-admission.md#new-repository-bootstrap).

This is not a separate GitHub repository with the **Use this template** feature
enabled. It is a versioned scaffold inside the organization policy repository.

## Maintained TypeScript consumer

For Node/TypeScript projects, use the
[maintained TypeScript starter guide](../../docs/development/maintained-typescript-starter.md)
to inspect the published `agent-teams-ai/typescript-foundation-template` consumer,
its actual qualification and its adaptation/maintenance route. The guide owns
the dated evidence and remaining onboarding steps; read those observations
before treating the remote template action or managed admission as available.

The language-neutral seed stays applicable to other stacks. The TypeScript
consumer owns concrete package/toolchain configuration, a meaningful modular
example and installed-consumer/copy qualification. Both routes still require
the new project's own bootstrap and product gates. Shared component changes
follow the guide's template impact review; versions remain in the owning
manifests and lockfiles.

## Copy and adapt

- Copy AGENTS.md as the required local cross-agent entrypoint.
- Copy GEMINI.md and .github/copilot-instructions.md when those clients are
  used; keep them as routes to AGENTS.md.
- Do not create CLAUDE.md by default: Claude Code 2.1.277+ reads AGENTS.md
  directly when no CLAUDE.md/CLAUDE.local.md is present (some setups require
  2.1.281+; see the [official release note](https://claude.com/changelog/claude-code-reads-agents-md)).
  Add CLAUDE.md only for Claude-specific instructions or legacy compatibility,
  and begin it with `@AGENTS.md`.
- Copy README.template.md to README.md and fill in the repository purpose,
  ownership, scope and documentation map.
- Copy BOOTSTRAP.template.md to BOOTSTRAP.md and record the actual
  classification, architecture, stack, quality, CI and qualification decisions.
- Copy the documentation map templates only where those directories are used.

## Deliberately not included

The seed does not choose a language, package manager, runtime, database, service
framework, FMS/CMS revision, Foundation profile, product authority, release
workflow, CI commands or deployment topology. Those must be selected from the
current central standards and the actual repository purpose. Do not copy a
TypeScript/Node workflow into a Go or Rust repository, and do not treat a
starter file as product qualification.

Before broad implementation, follow the complete central bootstrap sequence,
including explicit repository role/classification, applicable immutable FMS
adoption, Foundation coverage, accepted contracts, security, exact toolchain,
native CI, real feature journeys and the live-update-first review rule.
