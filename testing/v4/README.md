# testing/v4 : independent V4 tests (owner: test-author lane, P30)

Written by a session that does not write product code. Plan: `docs/product/coach-build/V4-ROADMAP-WITH-GATES.md` section 5.

| Folder | What |
|---|---|
| `REGISTER.csv` | One row per scenario S-01 to S-46: spec, test file, phase, blocked-by lane, result (`not run` until a real run). |
| `scenarios/` | Given/When/Then, fixtures, screens, negative cases and X1 to X10 notes per scenario. |
| `eval/` | 60-case voice-split set, five prototype samples, `known-red.json`, and the runnable harness `splitter.eval.test.ts`. |
| `unit/` | Gate checks: `g1-privacy` (push body, no WhatsApp link with child content), `g1-scenarios` (S-01, S-33, S-34), `g2-voice-privacy`. |
| `db/`, `e2e/` | Reserved for the lane that builds the phase (database and browser journeys). Wired into vitest and playwright. |
| `runs/<date>-<phase>/` | Result summaries and evidence per run. |

## How to run
- `npm run check` (and CI) runs this folder: vitest (`unit`, `db`, `eval`), component tests, and `npm run check:v4-register`.
- A known product gap is written with `blocked('P<n>', title, fn, '<phase>')` (browser: `blockedTest` in `e2e/blocked.ts`). In a normal run it must fail **by assertion** (right reason); a crash, wrong-reason failure or unexpected pass is red. Nothing is skipped: `it.fails`, `.skip`, `.todo`, `fixme` are refused by the register check.
- A phase whose gate is `passed` in `gates.json` runs its blocked tests as plain tests inside `npm run check`, with no environment switch.
- Reviewer's gate run: `npm run gate:v4` (everything strict, then the register report).
- Register refresh: `node testing/v4/tools/derive-register.mjs --run` runs the three strict suites (vitest, component, Playwright), counts pass/red per scenario and leg, and rewrites `REGISTER.csv` plus `runs/<date>-register/results.csv` with the real commit (rules in the script header; legs a scenario must have are in `tools/register-required-legs.json`). Review the diff before committing.
- `npm run check:v4-register` prints counts per status and phase and fails if a PASS row has no evidence: `evidence_path` must be a folder `runs/<date>-<phase>/` whose `results.csv` has the row id, result and the exact command.
- Browser journeys: `npx playwright test testing/v4/e2e` (included by `playwright.config.ts`).
