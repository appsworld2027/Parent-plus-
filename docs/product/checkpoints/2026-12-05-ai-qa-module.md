# Checkpoint: AI QA module

Product: Parent Plus. Feature: independent AI QA role (L9). Stage: built and verified locally; PR pending merge. Agent: Quinn (AI QA). Repository: appsworld2027/Parent-plus-. Branch: `qa/ai-qa-module`, parent `MM/development`, start SHA 7e95465a76437d916c075749d21d8d6f9ba20147. Checkpoint status: Saved locally, then synced to GitHub on push; **not yet Verified** (needs a fresh session to read it back).

## 1. Objective
Founder request 5 Dec 2026: an AI QA module that writes full scenarios (types, data, preconditions), may mutate any dev tool, knows which branch to test, uses V4 as its baseline so it does not invent pass/fail, runs browserless with screenshots and numbers as evidence, and starts from what Parent Plus already has.

## 2. Decisions (all reversible; founder blanket authority for engineering decisions)
- Build on existing assets (`testing/v4`, `qa/lab`, `qa/hosted`) instead of a new framework. Reason: reuse first.
- Baseline order: V4 prototype and founder decisions, then V4 scenario contracts, then requirements, then code (code is evidence, never the oracle).
- Authority is full inside `parentplus-dev` and disposable backends. Production, `main` merges, paid services and secrets stay gated by platform and repo rules. PROVISIONAL: none needed.
- Orphan scenario files were kept, not deleted (preservation; one is cited by V1-privacy.md).
- Workflow edit kept report-only but made truthful, rather than turning exploratory checks into a hard gate. Reversible.

## 3. Done, with evidence
- `tests/ai-qa-module.test.ts`: 19 tests, written first (failed: modules missing), then passing; mutation check (disabled the screenshot rule) turned one test red.
- Full `testing/v4` plus new tests: 11 files, 138 passed, 31 expected-fail, 1 todo (local run).
- `npm run qa:ai:gate` on the real register: 46 rows, all NOT RUN, gate OK. `qa:ai:lint`: 46 referenced specs complete, 7 orphans listed. `qa:ai:target` verified on a sample READY and a stale case.
- Doc link check: 505 files, 0 broken. `qa-lab.yml` parses as YAML.

## 4. Files
`qa/ai-qa/{README.md,bin/qa.mjs,lib/*.mjs,templates/*}`, `tests/ai-qa-module.test.ts`, `docs/quality/PARENT_PLUS_PERMANENT_QA_BLOCKER_REGISTER.md`, `.github/workflows/qa-lab.yml` (+16 lines, protected path, human-requested), `package.json` (3 scripts), `BRANCH_REGISTER.md` (one row).

## 5. NOT RUN
`npm run check` (typecheck and component tests: dependencies other than vitest not installed in this session), CI on the PR, `qa-lab.yml` on GitHub, any hosted or browser run, live Vercel or Supabase calls. The module has not yet been used on a real QA run.

## 6. Known traps
Blocker-register positions are from the founder's 4 Dec summary and are unverified today. Branch limit exceeded (6 of 5). `qa-lab.yml` change needs the protected-paths PR route.

## 6b. CI on PR #185 (read 5 Dec)
contract-lock, guard, workspace-concurrency, validate, mirror: success. `lab` (qa-lab.yml): **failure at its first gate step**, "Verify Vercel commit status for the exact base commit": base 7e95465 has no Vercel status. Not caused by this diff; it is blocker QA-04. foundation and browserless-report still running when last read. Status: IN PROGRESS, not merged.

## 7. Open decisions
Founder: allow the sixth branch (recommended yes). Product: none.

## 8. Resources
Model: Sonnet 5.5. Token metrics: not measured here (Unknown).

## 9. Next action
PR #185 is open. Get a Vercel preview for the MM/development tip (or accept the `lab` failure as the pre-existing QA-04 blocker), wait for foundation and browserless-report, merge, update register with merge SHA. Then first real run: V1 gate scenarios S-01, S-02, S-33, S-34, S-46 against the exact-SHA preview, using `templates/QA_AGENT_PROMPT.md` in a fresh session.
