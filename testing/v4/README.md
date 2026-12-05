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
- Normal (`npm run check`, `npm run test:e2e` include this folder): known gaps run as `it.fails`, so the suite stays green and **turns red the moment a builder fixes one**, telling them to remove the id from `eval/known-red.json` or the `blocked(...)` call.
- Gate review (strict, every known gap is a plain red test): `V4_STRICT=1 npx vitest run testing/v4`.
- A test title that ends `[BLOCKED-BY P27]` or `[BLOCKED-BY P29]` is a real product gap owned by that lane. Nothing is skipped.
