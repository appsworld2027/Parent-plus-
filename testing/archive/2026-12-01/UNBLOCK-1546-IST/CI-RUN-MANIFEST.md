# CI execution manifest — Parent Plus QA recovery

- Date: 1 December 2026 (IST)
- Task branch: `qa/unblock-ci-2026-12-01`
- Immediate parent: `MM/development`
- Starting parent SHA: `fc28b15bd6e2583df53dbed4075a1fd3a1694969`
- Intended integration destination: `MM/development`
- Scope: trigger the repository's existing PR validation workflow against the current QA baseline and preserve the resulting CI evidence.
- Application source, test source, expected results, migrations, workflows and credentials are not changed by this branch.

## Expected PR validation jobs

From `.github/workflows/checks.yml` on `MM/development`:

1. `workspace-concurrency` — isolated PostgreSQL 17 workspace concurrency test.
2. `browserless-report` — Coach Plus baseline check, strict prototype trace check, `npm ci`, and `npm run test:report` (typecheck + Vitest suites).
3. `foundation` — `npm ci`, Playwright Chromium install, `npm run test:e2e`, web export and Android export.

The workflow does not run `npm run test:services`; that service harness is a separate manual workflow and requires a local Docker socket or a permitted disposable environment. No test result is asserted in this manifest. The PR run is the evidence source; failures must be investigated rather than ignored.

## Completion rule

Merge this branch into `MM/development` only after the exact PR head has completed its required checks. Verify the merge and post-merge parent state. If checks fail or remain pending, preserve the branch and report the concrete blocker.
