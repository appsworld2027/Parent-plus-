# P316: the V6.5 follow-up and the faster checks, last two verdicts

Reviewed 26 Dec 2026. A verdict counts only for the commit named. Fictional data only; nothing hosted was touched.

## 1. `v6/v65-follow` = `a03e87be4`: **MERGE, with `f23a09672` on top**
| Item | Verdict |
|---|---|
| P325 `bb504bfb7`: files ready before the tap, 15013, 15014, "Keep link working" in the app | MERGE |
| SQL `202612254120`, blob `6eb45633ce67cd43a47747bbf07a5b8d3f2a9894` | PASS, unchanged (`sql-4120-verdict.md`) |
| SQL `202612254330`, blob `e37956adf11f5a5f0746a0450666176c61eaa66d` | PASS, unchanged |
| P317 `c5256487b` (15012): the button in a field goes under it at very large text | MERGE |

**Does the app take exactly what the SQL gives? Yes.** `own-name-joint.test.ts.txt` gives the app the real answers of PostgreSQL 16 with 4120, in 15 states: made, child joins, published again, off, on again, another address typed in the draft, off with that draft, typed and child joins, emptied, title taken down, second coach of the name, a child called Chess.
- The app vouches for exactly the address the server names, and for no other. Every link it gives out opens and may be shared. After Unpublish the coach is told the truth.
- Without 4120 the app gives the long link, which opens too. So either may go first; the founder's decision holds only with both.
- S4: `validatePageV2` of the editor before V6 still asks about the children's names without the exception. I found no way to that editor from the V6 screens.

Ran on `a03e87be4`: type check clean; browser 343 of 343 (11 names); component 3,131 pass; unit 11,522 pass, 2 expected failures, **one file did not load**: `v6-screens-side-by-side.test.ts`, "Requiring @playwright/test second time" (15015). It is a fault of the test setup, repaired in `f23a09672`: the 11 files that name Playwright or the V6 tests, in one process, fail before (1 file) and pass after (11 of 11). On `bb504bfb7`: unit 11,496 and component 3,131 pass, browser 204 of 204.

## 2. `ci/fast-checks` = `f23a09672` (#908): **MERGE**
**Corrected later the same day:** I missed T3, a cold start that the split brings to the earlier browser tests; see `909-verdict.md`.

| Finding | Now |
|---|---|
| G1 | Closed. Only `.md` and `.csv` under `docs/` and test results leave the browsers out; the prototype and SQL bring them (asked of `plan`) |
| G2 | Closed. Left out only into `main`, `MM/development` or `v6/integration`; `base-changed.yml` starts everything when the base changes. The old green stays on the commit until that run ends, so wait for it, as 04-BUILD-PLAN says |
| G3 | Written down; not a required check |
| G4 | Closed: both scripts stand in `.github/workflows/` |
| G5 | Closed: with `TEST_PART=3/3` set, 18 of 18 pass |
| G6 | Older, open: `.ai-org/manifest.json` does not name the V6 screens or `ready-to-merge`. The founder's file |

- `compare.ts`: V6's cards do not blur while the bar stands. Right: the app does the same since `88eda63d5`, and only blur is taken out.
- `qa-lab.yml`: only the look at Vercel is left out for working branches; the lab's own tests run.
- GitHub on `f23a09672`: every check green, `ready-to-merge` too; `touched-screens` skipped, as it should be on a pull request that is ready.

## NOT RUN
A real draft; a real change of base (`base-changed.yml` was read, not seen running); real Safari; a real phone; anything hosted.

## Handover
- Nothing is in progress. All verdicts are in this folder; `907-verdict.md` is the one for V6.5.
- To do for whoever comes next: compare the hosted fingerprints before 4120 and 4330 are applied; apply 4120 before real families come.
- Open and not blocking: more wordings for the course check (`joined-a001dd2f1-verdict.md`); `schedule.spec.ts:14` may be unsteady (`907-verdict.md`); G6.
- All my disposable databases are stopped. Their folders `/var/lib/postgresql/p318-<port>` go with this machine.
