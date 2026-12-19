# Lane Q77: Platform QA/support, V4+ (J-SU-7 analytics privacy, J-SU-8 flag and entitlement)

Build under test: MM/development cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0 (worktree HEAD, product code identical). Preview https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app, backend parentplus-dev. Run 17 Dec 2026 09:20 to 10:30 UTC. Fictional data only. Own accounts qa-q77-{owner,coach,solo,other,admin}@example.test were created through the Auth REST signup (no data written beyond the accounts). The 7 founder seed accounts were never signed in or changed; they appear only in aggregate counts (J8-02).

## Result (RESULTS.csv, 27 rows)
PASS 6, FAIL 7 (5 distinct defects), BLOCKED 13, NOT APPLICABLE 1, NOT RUN 0. 6 draft defects in DEFECT_DRAFTS.csv (1 S3 product, 1 S3 environment, 4 S4). No privacy or money exposure found.

## What ran
- Read-only SQL (Supabase MCP) on product_events, coach_page_daily_stats, coach_persona, grants, policies and constraints.
- Local vitest on target code: 6 files, 31 tests passed (flag, entitlements, analytics sink and Today wiring).
- Source reads: src/space/flag.ts, src/analytics/*, src/sharing/entitlements.ts, src/space/mount/*, the 16.11 / 10.14 / 16.01 / 16.09 / 16.10 spec rows and the decision and architecture docs.
- Hosted preview, signed out only: sign-in screen at 390, 360 and 1280px, the slow sign-in state (screenshots).

## Key findings
1. D01 (S3): 8 of the 13 closed analytics events are never recorded (page_published, plan_approved, roadmap_approved, persona_confirmed, page_draft_created, plan_opened, idea_saved, idea_tried). 16 coaches have a published page, none has a page_published row. connectAnalytics() has no caller. Unit tests pass because they test the bridge alone. Confirmed on a re-run.
2. D02 (S4): the database checks pack and card by regex, not by the closed lists the migration header promises; a non-registry card value is already stored.
3. D03 (S4, PLAUSIBLE only): card_shown and today_opened look inflated, and 2 user-days hit the 200 per day cap.
4. D04 (S4): the sign-in wait shows "Save or close your current form before switching spaces.", toggles say Sign up on a sign-in page, 38px targets.
5. D05 (S4): docs still describe the per-coach switch removed by commit d06d9c21; QA-DEF-6328 is moot on this build (V4+ is on for everyone and prefs.space is ignored).
6. D06 (S3, environment): valid sign-ins and create_academy stalled on parentplus-dev (see below).
PASS highlights: schema and RLS of product_events (own insert only, no read, no time forging), page statistics hold daily counts and closed intent keys only, 7 seed markers on the founder accounts only, flag rules and entitlement unit tests.

## What did not run, and why (13 BLOCKED rows)
From about 09:20 to 10:30 UTC the dev Auth service answered valid password sign-ins with 504 after about 38 s (invalid ones in about 1 s); the app aborts the call at its 15 s budget. A few sign-ins succeeded (09:58, 10:02, 10:12) but the browser login never completed in 6 retries per run; the owner account answered 504 on 3 of 3 later tries. Supabase MCP SQL worked intermittently; anon and REST calls mostly timed out. So no authenticated step ran: Today event flush, hostile inserts as an own coach, guest page event with a published page, Insights and 5.08 progressive dashboard, owner versus staff coach versus admin entitlement on screen, kill-switch build, offline behaviour (rows J7-09 to J7-15, J8-05 to J8-09). Each BLOCKED row holds its expected result written before the run; re-run them first when the backend is healthy, with accounts already created: qa-q77-solo (independent coach), qa-q77-owner plus qa-q77-coach and qa-q77-admin (staff test), qa-q77-other (isolation).

## Honest limits
- J7-03 to J7-05 and J7-02 rest on SQL aggregates and source reads, not on a UI run; they were re-run once (same result). J7-05 is not confirmed.
- Expected results for the SQL rows come from the spec text (module specs 16.11, 10.14, 16.09, 16.10, decision D-V4P-L4-05, candidate headers); the SQL was read after the expectation was written, but the aggregate queries were explored first and then recorded.
- Earlier lanes found 6307, 6308 and 6328 on a build with V4+ off; 6328 is addressed in J8-03.
- Founder-owned items (real push, native Hindi review, legal text) were not in scope and not cleared.
