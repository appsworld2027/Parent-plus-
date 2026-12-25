# Joining V6 branches into one batch

Helpers of the V6 orchestrator (P125). Run them in a clean worktree on the batch branch, after `git fetch origin`, with `export J=$PWD/scripts/v6-join`.

| File | Use |
|---|---|
| `seq.sh` | `bash $J/seq.sh <branch> <branch>`: merges origin branches one after the other, solves the generated copy seed, the V6 list and the decisions file, stops at the first real conflict and prints it |
| `qj.sh` | after a merge that stopped only on QA files: `(. $J/qj.sh) && git commit`; it refuses when any other file is in conflict |
| `both.py`, `theirs.py` | keep both sides, or the incoming side, of a conflict in one file |
| `bodies.py` | prints name and md5 of every function body in an SQL file, for the guard and the read-back of a hosted change |

After a QA join: `python3 testing/v6/accept3/finish.py`, `scripts/qa_import_lanes.py`, `scripts/qa_report.py --date 2026-12-24`, `scripts/qa_consolidate.py`. After a join with course or copy text: `node scripts/build-copy-seed.mjs`, `node scripts/build-course-seed.mjs`. Then `npx tsc --noEmit` and `npm run -s check:docs`, `check:v6`, `check:library`, `check:qa`, `check:scenarios`. Look at what both sides added: a repair that came in twice was once doubled.
