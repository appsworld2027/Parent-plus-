# Checkpoint: P3 child card (item 5) + trial request and waitlist (item 7), 29 Nov 2026
Branch MM/coach-plus-p1p3. Skills used: using-superpowers, session-handover, writing-plans (ACCEPTANCE.md), test-driven-development (tests failing first: child-card 5 fail, trial candidate ENOENT, trial rules missing module), verification-before-completion.
## Hosted change (parentplus-dev), ADDITIVE ONLY
Migration "trial_requests" (= supabase/candidates/202611290035_trial_requests.sql): table trial_requests (RLS on, authenticated SELECT for owning coach only), functions log_trial_request, decide_trial_request (SECURITY DEFINER, anon revoked). Pre-check: absent. Post-check: rls true, 0 rows, anon cannot execute, grants SELECT authenticated only. Rollback: drop 2 functions and the table. No existing data touched.
## Evidence
Child card: tests/child-card.test.ts 9 pass; e2e/monthly-report.spec.ts 5 pass. Trials: candidate 9, rules 7, e2e 6 pass.
## NOT RUN
Independent review of P3 (pending); live signed-in run; real WhatsApp; device; export:android; full browser suite.
## Update (session end)
- trial-requests registered in scripts/build-test-pack.py FEATURES; pack rebuilt (49 features, 1,945 scenarios, all NOT RUN unless evidenced); workbook testing/workbooks/trial-requests.xlsx rebuilt (PASS 8, NOT RUN 43).
- Independent review of P3: the fresh agent FAILED with a usage-limit error (resets 11:30 UTC) before reporting. Status: PENDING, not done. Resume it with a new reviewer; first job of the next session.
- The founder's all-13-categories scenario instruction (relayed by another session) is applied via the test-pack generator for trial-requests; teaching-path and child-card already exist in the pack (child-card via coach-plus-child-card). Hand-written rows for every sub-feature in all 13 categories are NOT done for P1 sub-features.
- A "pending Supabase permission prompt" mentioned by the relaying session did not exist here: all three hosted migrations succeeded and were verified above.
