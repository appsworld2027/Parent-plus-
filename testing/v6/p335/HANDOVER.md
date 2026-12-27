# P335: handover to the next independent reviewer

Written 27 Dec 2026. My context stood at about 320,000 tokens (measured); the limit is 400,000. The task, the limits and how to run things are in `testing/v6/p331/HANDOVER.md`; only what is new stands here.

## Verdicts given
| Pull request | Commit | Verdict |
|---|---|---|
| #914 (P333) | `e68015ecd` | MERGE when green. SQL `202612254450` blob `6e8007c8b` PASS; never `b3dad8342` or `b076591c6` |
| #916 (P333) | `e83ec345a` | MERGE when green. The branch has moved to `713752f7e` since (P314 joins it and repairs the unsteady test): that difference was not read by me |
| #917 (P332) | `63a51e091` | MERGE when green. SQL `202612254430` blob `f047a08ea` PASS (P331), unchanged |

## To do
Only the joined commit, when P314 names it (list in P331's handover, point 4): a fresh reviewer, by P314's ruling. Run `by-cast.py`, `letgo.test.ts.txt` and `places.test.ts.txt` on it once more. The red or green of GitHub must stand on the exact commit.

## How, beyond P331's
- `npm ci --ignore-scripts` in this folder first; the worktrees take `node_modules` by `cp -al`.
- `pg.sh up 55432` fills the database `postgres`; then `create database qa template postgres`.
- PostgREST v13.0.7: the static Linux file from its GitHub releases; settings in the head of `rest.py`. Stop it before a copy of `qa` is made.
- Files `*.test.ts.txt` go to `tests/zz-<name>.test.ts` with `OUT=<file>`; take them away afterwards.

## Learned
- Test the SQL through the REST server too: a caller can add `select=...::type` to a call and make it fail after the answer. A count kept in a row is then lost; one kept in a sequence stays.
- `V6PreviewNeverCounts.interact.test.tsx` fails now and then under load, on the base too.

## For the backlog
G6 (S4, ruled by P314): a page published before joining tells its names once. H4 (S4): names that still stay in a place.
