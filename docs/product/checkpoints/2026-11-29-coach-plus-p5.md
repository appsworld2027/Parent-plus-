# Checkpoint: Coach Plus P5 gap-table fixes (29 Nov 2026)
- Branch: MM/coach-plus-p5 (merged into MM/development often). Status: Saved, Synced to GitHub; Verified = no (needs a fresh session read-back).
- Plan: docs/product/coach-plus-p5/PLAN.md. Database candidate: supabase/candidates/202611290034_coach_plus_p5.sql (additive, idempotent).
- Skills used: using-superpowers, anuman-operating-system, session-handover, writing-plans, test-driven-development (database + unit tests shown failing first; excused mutation check shown), verification-before-completion, requesting-code-review.
- Built: excused status; attendance correction with reason + versioned history + view history; restore student/batch (+ archive batch); leave one batch with end date; instructor on batch and class; cancel with reason + affected-students confirmation. GAP_TABLE.md updated. Scenarios + workbooks + founder rows 33-38 for six slugs.
- Evidence (local, fictional data): npm run check: 83 unit files / 865 tests pass (+2 expected fail), 6 component files / 31 pass, tsc clean. Full browser suite on fixture backend: 367 passed, 1 skipped, 0 failed (run on the commit before the docs commit). SQL: tests/p5-database.test.ts 37 pass on in-memory Postgres with migrations 001-014 + candidate.
- Known gaps kept on purpose (existing tests/behaviour unchanged): older "Save attendance to class" can still change a saved mark with no reason; Edit class > status cancelled and the holiday button cancel with no reason; instructor not shown to parents.
- NOT RUN: real device, hosted app, concurrency on real Postgres, screen reader, export:android, Cezar (not installed).
- Hosted DB: see "Hosted change" below once applied.
- Next: independent review by a fresh agent; fix findings; apply candidate to parentplus-dev (additive) and record here.
