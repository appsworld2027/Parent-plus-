# Q18 lane brief (common to every Q18 helper agent)

Read AGENTS.md, qa/ai-qa/README.md section 0 (0.1-0.9) and testing/QA_SESSION_STATE.md (section "Q18 QA Orchestrator") first. Report only to Q18 (your final message). Work autonomously; never ask questions; decide and record in one line.

## Setup (own clone; never touch /home/user/Parent-plus-)
```
git clone /home/user/Parent-plus- /home/claude/qa-q<n> && cd /home/claude/qa-q<n>
git remote set-url origin https://github.com/appsworld2027/Parent-plus-
git fetch origin ccr-864109a0-wy4gpp && git checkout -b <your branch> origin/ccr-864109a0-wy4gpp
ln -s /home/user/Parent-plus-/node_modules node_modules
```
Parent branch: `ccr-864109a0-wy4gpp` (Q18 integration branch; PR into MM/development). Record parent, purpose and starting SHA in RUN_LOG.md.

## Target
Commit `605aba0f8dd605a63aef99edbc566c8ca751b9f1` (MM/development tip). Preview READY `dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa` (githubCommitSha verified): https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app . Backend Supabase Dev parentplus-dev (config/public-client.json). Never touch production (https://parent-plus-varcel.vercel.app, read-only comparison at most). Browser: Playwright headless Chromium, `executablePath: '/usr/bin/google-chrome'`, `args: ['--no-sandbox']`. Hosted specs: `PLAYWRIGHT_BASE_URL=<preview> npx playwright test -c qa/hosted/playwright.config.ts <spec>`. Ad-hoc Playwright scripts are fine (keep them in your run folder, or pin them as specs).

## Scope
Exactly the rows whose `owner` is your Q index in `testing/archive/2026-12-06/Q18-orchestrator/LANE_ROWS.csv`. Never set other rows. Priority order: V4 S-xx rows (testing/test-pack/S_TRACE.csv), then P0, then P1, then the rest.

## Baseline (no assumptions)
1. V4 prototype `docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html` + founder decisions (AGENTS.md, governance/DECISIONS.md); Parent UI: `founders/prototypes/Parent_Plus_Aurora.html`.
2. V4 contracts `testing/v4/scenarios/S-xx-*.md`.
3. PRD.md, docs/product/PRD_STATUS_MAP.md, founders/product/PARENT_PRD.md, feature ACCEPTANCE.md.
4. Code = evidence only, never the oracle.
The pack row's expected_result is fixed before the run. If the baseline does not settle a point: NOT RUN with "ORACLE-MISSING: <what>".

## Testing (like a human, real backend first)
Sign up your own fictional accounts through the app on the preview (no email confirmation until launch, DEBT-21): `qa-q<n>-<runid>-<role>@example.test`, strong passwords, fictional children ("Ria Test", "Aarav Test"), fictional UPI ids. Click every screen in scope; fill and submit forms; go back; retry; double-submit; invalid values; empty states; two sizes (390x844 and 1280x800). Fixture transport only with a stated reason (in RUN_LOG and the row). Capture console errors, failed network calls and timings.

## Layer 1: status
tester_status is exactly PASS, FAIL, BLOCKED, NOT APPLICABLE or NOT RUN; every non-PASS has a reason in actual_result. Fill actual_result, tester_evidence, issue_id, environment, commit_sha (605aba0f8dd605a63aef99edbc566c8ca751b9f1), date (2026-12-06). No UI PASS without `testing/archive/2026-12-06/Q18-<lane>/screenshots/<test_id>--<step>.png` (before, after and failure states). Browserless rows (Unit/Database/Component) may PASS only on a vitest run executed now at this commit, with JSON output saved in your folder. Unreachable rows: NOT RUN with a specific reason.

## Layer 2: expert review (mandatory)
For every screen you visit, write `testing/archive/2026-12-06/Q18-<lane>/REMARKS.csv` (columns `test_id,screen,remark_category,remark,suggestion,impact,effort,remark_evidence,remark_by`). Write one line per category for all 6 categories: Usability and flow; Visual and prototype parity; Content and wording; Accessibility; Performance and reliability; Trust, privacy and safety. Each line is a real remark (what could be better and the concrete suggestion) or "no issue found". Quality bar: "Show password is a full-width button; the standard pattern is an eye icon inside the field" (Usability and flow, Medium, Small). Impact High/Medium/Low, effort Small/Medium/Large, remark_evidence = a screenshot path, remark_by = "Claude Code Q<n>". Also fill the remark columns on matching pack rows. Remarks never change status.

## Explore, then pin
Each defect or important behaviour becomes a read-only spec `e2e/qa-hosted/q<n>-*.spec.ts` (known defects pinned with `test.fail` and the QA-DEF id in the title). Write journeys go as scripts in your folder for `qa-hosted-write-journeys.yml`.

## Defects
`testing/archive/2026-12-06/Q18-<lane>/DEFECTS.md`: ids `QA-DEF-<n>xx` (e.g. QA-DEF-2401), severity S1-S4 (any cross-account/cross-family leak is S1), steps, expected vs actual, screenshot path, suspected file, commit seen on. Re-check previously open defects in your area (testing/QA_SESSION_STATE.md defect register) and record reproduces / fixed, with evidence. Never change product code; fixes belong to the P28 fix track.

## Files you may write
`testing/archive/2026-12-06/Q18-<lane>/**` (results.csv in full pack columns, your rows only; REMARKS.csv; DEFECTS.md; RUN_LOG.md with screens reviewed, timings, console/network failures, permission notes, leftovers; screenshots/). Your rows in `testing/test-pack/scenarios.csv`: edit them in place with a csv script, keep every other row byte-identical, never run build-test-pack.py. New `e2e/qa-hosted/q<n>-*.spec.ts`.
**Do not touch:** product code (src/, app/, supabase/ …), e2e/acceptance/**, .github/workflows/**, .ai-org/**, CODEOWNERS, docs/product/**, testing/QA_SESSION_STATE.md, testing/PROTOTYPE_PARITY.md, other lanes' rows or folders.

## Cleanup
Delete your fictional data where the app allows; list every leftover (emails, names, ids) in RUN_LOG.md under "Leftover fictional data".

## Done condition
results.csv, REMARKS.csv (6 categories per screen), DEFECTS.md, RUN_LOG.md, screenshots, pack rows updated, `npm run check` passed (read the output; base f413e615 passed). Commit (message ends `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`) and `git push -u origin <your branch>`, retrying network errors up to 4 times. First push within about 25 minutes (liveness check at 30). Never force-push. Budget about 1.5-2 h; rows left after that stay NOT RUN with a reason.

## Final message to Q18 (concise)
Branch + SHA; status counts of your rows; screens reviewed; defects (id, severity, one line); old-defect re-checks; NOT RUN reasons grouped; leftovers; npm run check result.
