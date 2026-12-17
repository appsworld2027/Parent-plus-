# Lane Q80 report: Red team 3, access, integrity, money

Build: MM/development 2182887143fd5542d46e2b007b7467a763a48b17; preview dpl_8fayTJtbtb8mS2tEBYs4an9CEMvJ; backend parentplus-dev (fictional data only). Run 16 Dec 2026. Accounts: qa-q80-{ownerA, ownerB, adminStaff, coachStaff, parentA, flagCoach, coachC}@example.test (own sign-ups; the 7 founder seed accounts untouched). SQL writes (own rows only): set coach_persona.prefs.space=true for flagCoach; set provider_profiles.status='verified' for my 3 own coach accounts (the operator verification step was not available, so a published page could not otherwise be created); re-grant/revoke of own staff rows is via the app RPCs. No product code, e2e/acceptance, .github, .ai-org or CODEOWNERS touched. No credentials in this directory (password read from the pool file inside scripts, never printed or stored).

## Result summary (RESULTS.csv, 126 rows)
PASS 118, FAIL 4, BLOCKED 1, NOT RUN 1, NOT APPLICABLE 2. Rows per attack: ADV-14 9, ADV-15 18, ADV-16 4, ADV-17 9, ADV-19 8, ADV-20 5, ADV-21 11, ADV-38 11, ADV-39 5, ADV-40 11, ADV-43 8, ADV-48 27 (all 12 assigned attack ids executed).

## What held (safe behaviour confirmed)
- ADV-14: scenarios never touch fee tables (invoices, batch fee, payee identical before/after, REST and UI); owner-only RLS; parent, anon and other coach cannot read; user_id spoof/PATCH refused; limit 20 enforced.
- ADV-15/16/17: coach-role staff denied 8/8 owner-only actions; admin denied staff grant/revoke/closure/DELETE academy; state identical after all attempts; removed staff: replayed JWT and fresh sign-in get no role, no rows, no writes; revoked row keeps revoked_at; UI stale tab shows an empty roster and a reload falls to onboarding. Admin UI: Staff screen only says "Only the owner manages staff" (no controls), Settings has no closure/export card, six deep-link paths all land on Today (SPA, no per-screen routes).
- ADV-19/20/43: anon has no table grants (16 tables 401); 25 authenticated-only RPCs refuse anon; parent and other-coach calls on owner RPCs denied; guest page RPCs return only whitelisted fields and nothing for wildcard/oversize/injection refs (42 calls); ensure_coach_page_draft has no coach id parameter (extra p_user_id/p_coach_id gives 404), never overwrites an existing page, refuses unverified callers; qa_cleanup_parent_plus_run is not executable by anon or authenticated (6 callers incl. own and foreign ids) and B data is intact.
- ADV-38: 20 identical and 20 parallel identical requests store one row; 3 per phone per day; cross-coach batch id refused; 12 invalid-field cases refused; hourly cap stops a 25-family flood at 10; log_trial_request on another coach batch denied.
- ADV-39: edit after publish does not change the public page; 10 rounds of parallel publish/unpublish/edit gave no 5xx and a coherent final state; paired-marker edits never torn; unpublish takes the page and old token offline.
- ADV-40: parallel accept on one free seat yields exactly one accepted with a friendly message; enrol into last seat OK; enrol/offer on a full batch refused; null capacity enrol works (QA-DEF-5901 regression: no "integer out of range"); capacity bounds are DB-enforced (null or 1..500; -1, 0, 501, 2^31, 1e12, "abc" refused); page_seats bounds refused.
- ADV-48: 18 malformed UPI ids (extra params, spaces, newline, second @, unicode, over-length, empty) refused server-side with 22023 and stored payee unchanged; payee text is plain data and percent-encoded by the link builder; parent view shows balance (750 after a 250 payment, 75000 paise), note = class + month only; parent cannot PATCH invoice or payment settings; other coach and anon cannot read the target.

## FAIL / issues (see DEFECT_DRAFTS.csv; none S1 or S2)
- Q80-D1 (S3): a flag-off coach can set prefs.space/seededSpace by PATCH on coach_persona (table update grant); reproduced on two accounts. Plan expected the flag unchanged.
- Q80-D2 (S4): add_batch_students ignores batch capacity (4 in a capacity-2 batch); trial path is correct.
- Q80-D3 (S3 observation): the per-coach 10/hour lead cap can be consumed by a script, leaving families with a generic failure message.
- Q80-D4 (S4, likely the known 8 Dec BACKLOG "admin writes"): admin is refused fee/payee/void/assistant-invite RPCs despite the matrix.
- Q80-D5 (S4 info): coach_overview_summary shows a linked parent only their own connection time.
No known QA-DEF was re-reported as new; QA-DEF-5901 verified fixed on this build; 2001 (parent Fees/UPI) works in the UI.

## Not run / blocked / limits
- Q80-ADV40-06 BLOCKED: cannot free a seat on the same day (end_enrolment with a past date returns 400; ending today keeps the seat until tomorrow). Waitlist oldest-first was only seen as a refusal message ("The oldest waiting family ..."); retest on 17 Dec with a back-dated fixture.
- Q80-ADV14-09 NOT RUN: saving a named scenario through the UI (name-field selector not identified); REST path fully covered.
- Q80-ADV38-11 NOT APPLICABLE: slug links /c/<slug> are inert on this preview (build env flag off); token link tested.
- ADV-48 "edit amount in URL before opening": NOT APPLICABLE (after a copy the link leaves the app; in-app server tamper covered).
- ADV-17: post_batch_announcement returned 404 (my wrong argument names), so only 2 of 3 write RPCs prove denial; ADV-15 fee-plan checks for the admin are recorded as observations (PASS = recorded), not requirements.
- ADV-39 concurrency tested over REST with two sessions of one coach; no two-browser-context UI run. ADV-16 URL checks cover the SPA only; no tampering of client storage/role cache.
- Fix retests / earlier rows were removed and re-run where my own script was wrong (ADV14-02 table name, ADV17-01 control, ADV19-02/03/05 vacuous nulls from an unpublished page, ADV40-05..09 wrong expectations about capacity bounds). Expected text was never edited to match a result for a row that stayed; replaced rows use corrected preconditions only.
- Remark (not a defect row): the removed-staff stale tab still shows the academy name and role and says "The academy owner adds students"; no "your access ended" message.
- Fictional data left in place (not cleaned up): 3 academies, several batches, trial/visitor rows, 10 scenarios, own accounts.
