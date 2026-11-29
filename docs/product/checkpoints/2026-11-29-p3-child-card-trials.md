# Checkpoint: P3 child card (item 5) + trial request and waitlist (item 7), 29 Nov 2026
Branch MM/coach-plus-p1p3. Skills used: using-superpowers, session-handover, writing-plans (ACCEPTANCE.md), test-driven-development (tests failing first: child-card 5 fail, trial candidate ENOENT, trial rules missing module), verification-before-completion.
## Hosted change (parentplus-dev), ADDITIVE ONLY
Migration "trial_requests" (= supabase/candidates/202611290035_trial_requests.sql): table trial_requests (RLS on, authenticated SELECT for owning coach only), functions log_trial_request, decide_trial_request (SECURITY DEFINER, anon revoked). Pre-check: absent. Post-check: rls true, 0 rows, anon cannot execute, grants SELECT authenticated only. Rollback: drop 2 functions and the table. No existing data touched.
## Evidence
Child card: tests/child-card.test.ts 9 pass; e2e/monthly-report.spec.ts 5 pass. Trials: candidate 9, rules 7, e2e 6 pass.
## NOT RUN
Independent review of P3 (pending); live signed-in run; real WhatsApp; device; export:android; full browser suite.
