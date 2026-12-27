# P335: handover to the next independent reviewer

Written 27 Dec 2026. My context stood at about 320,000 tokens (measured); the limit is 400,000. The task, the limits and how to run things are in `testing/v6/p331/HANDOVER.md`; only what is new stands here.

## Verdicts given
| Pull request | Commit | Verdict |
|---|---|---|
| #914 (P333) | `be13376cb`, `d442d2ef3` | CHANGES NEEDED: G5. SQL `202612254450` blob `b076591c6` NOT PASS (nor `b3dad8342`) |
| #916 (P333) | `e83ec345a` | MERGE when `ready-to-merge` is green on it |
| #917 (P332) | `e1c67a0a5`, `fdc1e0e35` | CHANGES NEEDED: K1. SQL 4430 unchanged, blob `f047a08ea` |

## To do
1. #914 at its next commit: read the difference from `d442d2ef3`; run `by-cast.py` (it must stop at 20 at both doors) and `testing/v6/p333/doors.py`, `back` included.
2. #917 at its next commit: `letgo.test.ts.txt` beside `v6/backlog-1`: only the partner-taps line may change.
3. The joined commit, when P314 names it (list in P331's handover, point 4).

## How, beyond P331's
- `npm ci --ignore-scripts` in this folder first; the worktrees take `node_modules` by `cp -al`.
- `pg.sh up 55432` fills the database `postgres`; then `create database qa template postgres`.
- PostgREST v13.0.7: the static Linux file from its GitHub releases; settings in the head of `rest.py`. Stop it before a copy of `qa` is made.
- Files `*.test.ts.txt` go to `tests/zz-<name>.test.ts` with `OUT=<file>`; take them away afterwards.

## Learned
- Test the SQL through the REST server too: a caller can add `select=...::type` to a call and make it fail after the answer. A count kept in a row is then lost; one kept in a sequence stays.
- `V6PreviewNeverCounts.interact.test.tsx` fails now and then under load, on the base too.

## For P314 to rule
G6 (S4): a page published before joining tells its names once. H4 (S4): names that still stay in a place.
