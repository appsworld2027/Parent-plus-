# Lane Q114: residual sweep, V4 features (J-RES-V4), wave 2

Build: MM/development cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0, preview dpl_2CTuvjZBKF6sTHaSFGkNpK1BaeCe, backend parentplus-dev. Run 17 Dec 2026. Accounts: qa-q114-coach@example.test (3 children plus 1 duplicate, 1 batch), qa-q114-parent@example.test (family, child Meera, not yet connected). Fictional data left in place.

## Outcome: PARTIAL (34 rows: 10 executed, 24 not run)
Executed 10 rows: PASS 3, FAIL 6, BLOCKED 1. NOT RUN 24 (one unreproduced lead plus 23 feature rows (one per mapped V4 feature that no persona journey covered) rows).

## Why most of the sweep did not run
After about 12 early runs the Supabase auth service (auth/v1, including /health) stopped answering (30 s timeouts for 15+ minutes, from this sandbox and from the browser; REST answered 401 in 0.3 s; project status ACTIVE_HEALTHY). Probably load from the parallel W2 lanes. No new signed-in session could be created, so schedule, attendance, pause/resume, leave-batch, safety, follow-ups, kind check-ins, class share, week/fees, spotlight, menu, post contract, topbar tiles and business screens were not reached. Needs a rerun lane (Q114b) once auth answers; the coach and parent accounts and a batch with children already exist.

## Findings (DEFECT_DRAFTS.csv, 6 drafts: 1 S3, 5 S4)
Internal wording ("next/later module"), guardian phone unvalidated, internal record id and "1 items" plural on child card, silent 9 s invitation creation, slow silent parent set-up with stale onboarding card, 63 s sign-in wait. Known ids not re-reported: Q110-ND-2 (list_pending_changes 404 seen on every load), ND-7 (M/F gender), QA-DEF-6335 (duplicate child warning exists but still allows duplicates).

## Honest limits
Lead not filed: coach tabs once showed "Please wait for the save to finish." for Students, Fees and Menu without any save; not reproduced in 4 sequences. Parent connection approval, coach reply path and all money/attendance flows were not reached. No product code or acceptance tests touched; no secrets stored in scripts.
