# Shared development workflow

This repository is the shared destination for AM and MM. The source repository remains read-only for this consolidation.

## Branches and reviews

**Current MM rule (26 November 2026):** `MM/development` has full AI development authority. The authoritative text is the MM branch rule in [AGENTS.md](../../../AGENTS.md).

1. For MM, fetch, verify the working tree and synchronize without force-pushing. AM continues under its own agreed branch rules.
2. Keep each pull request focused. State the user-facing change, affected Coach/Parent journey, data/security impact, validation performed, and any follow-up.
3. Run existing checks on MM work. A release to main goes through a PR with founder approval; do not merge owner branches directly into each other or overwrite another person's branch.
4. Coordinate shared architecture, authentication, authorization, schema, and release decisions with both owners before implementation reaches the live project.
5. Keep secrets and personal data out of commits, logs, screenshots, and test fixtures. Use fictional data for tests.

Branch prefixes are a team convention; available GitHub metadata did not establish that they are enforced by repository rules. The baseline checks have passed, but maintainers must confirm required-check and review settings in GitHub.

## MM consolidation and branch deletion

The18November cleanup covers only inventoried MM refs. All10old local names/8remote names were already ancestors of main`f858aad`; the canonical branch preserves that full history without artificial merges or content changes. [Inventory, backup and verification gates](../../records/MM_BRANCH_CONSOLIDATION.md) record the concrete evidence. Preserve main, AM, codex and build-status refs. Verify the current remote tip before deletion and use a lease so concurrent work cannot be removed. Keep the workspace and application files. The 18 November feature pause ended on 26 November 2026.

Pushes to `MM/development` do not run the app checks (`checks.yml` runs on pull requests, pushes to `main` and manual runs): open a pull request or run the checks yourself. This adds no new test gate and changes no deployment/provider setting. Branch previews may be built automatically by the existing Git integration; they are not a production promotion.

## Database changes

- Preserve the destination's applied migration history. Never copy source migration numbers or mark source migrations as applied in the destination.
- Develop SQL as a new destination migration or isolated candidate, validate on disposable/staging data, and review rollback and access effects before any live application.
- A committed candidate is not a deployed migration. Record the exact target environment and migration status in the pull request.
- Do not use production data for tests. Preserve IDs and tenant boundaries where a migration is eventually authorized.

## Verification

Run the repository's relevant checks and include results in the pull request. Existing app checks include `npm run check`, `npm run test:e2e`, `npm run export:web`, and `npm run export:android`. A reviewer should verify GitHub Actions results before merging. Vercel and GitLab checks are outside the current consolidation scope.
