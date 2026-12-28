# P344 on #929 `v6.6/lock` at da3806548c2685dbefbbd04c855085724a90e192: MERGE

28 Dec 2026. Independent: P344 wrote nothing of it. `ready-to-merge` is green on this commit.

| Asked | Result |
|---|---|
| Prototype byte for byte | PASS: sha256 8dab90efa81bede3c513e765cc6f688788c5c4aff03af0fc48b6906c90dde980; the V6.5 copy is 8d615b66...b3ce67, the file of `main` |
| All actions found | PASS: 216. My own scan of the prototype's code (`case`, `k===`, `data-a`, `act(`, `btn(`, `includes`, tests by pattern) finds nothing more. The seven names it leaves (`d h m n p s t`) and `hero` are no actions |
| Can the list hide a difference | No. All 56 earlier screens, 12 stages, 4 subjects, both bars, V6.5 against V6.6: words, places and names differ on the 10 listed screens only. (On Students a row sends `rvgo:` in V6.6; nothing to see) |
| Can it grow | No. `classes` added by hand: `check:v6` passes, `not-yet-v66.spec.ts` turns red |
| Can a line stay after the screen is built | No. With the list off, 55 tests turn red, on all 9 listed screens I ran (Home was not in that run); a line taken out too early (`menu`) turns red |
| Sabotage | Listed screen (Plan, 8 points) and unlisted screen (Classes, 6 points): both red |
| Documents against the master | V6-R-75 to 89 word for word; screens of 3.2 are "In progress"; no row of TRACE.csv lost; `check:docs`, `check:v6`, `check:scenarios`, `check:library`: 0 problems |

| Severity | Finding |
|---|---|
| LOW | `testing/v6/compare.ts`:38 writes "The big picture on Today follows your subject." into V6. When the bar says Home, the app is still held to "Today" |
| LOW | `scripts/check-v6.mjs`: the list is tied to screen rows only. V6.6-CHG-47 set to Done while `plan` is listed: 0 problems |
| LOW | README: "What the app does not have yet stands in the list". CHG-51 (Classes), CHG-52 on Sent, the seven new screens and the sheet states are only in TRACE.csv |

NOT RUN: the whole `test:v6` here (GitHub ran it on this commit); the reference pictures were not looked at one by one.
