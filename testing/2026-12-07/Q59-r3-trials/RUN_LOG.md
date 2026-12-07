# Q59 round 3 trials: run log

Start: 2026-12-07 12:40 UTC (date -u at setup).
Target check: https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app returned HTTP 200, page title "Coach Plus"; the sign-in screen ("Welcome back. Sign in to keep your classes and parent feedback together.") shows on first load. Load average at start 1.4.
Shared Verified coach (qa-r3-shared-coach@example.test) signed in; Profile screen shows "Provider profile - Verified - Verified on 7 Dec 2026" with ID and qualification documents listed, so the shared-coach rows can run.

End: see git log for the last commit time. Load average 1.4 at start, 3.5-5.8 during runs (shared host); timings noted with their load.

## Accounts created (e-mails only)
- qa-r3-q59-coach2@example.test (own coach, academy "Fictional R3 Q59 Studio", profile Pending; used as the other academy/other coach and for profile verification rows)
- Existing shared Verified coach and shared parent from shared.json were used as given (writes start with "q59"): batch "q59 Trials Batch", page shared by link, listing, many "q59 ..." trial requests and visitor requests (fictional).
- Large academy (big.json) was only read (sign-in, opened Listing, Profile, Batch 08 trial card); nothing written.

## What the scripts do (scripts/)
driver.mjs keeps one signed-in browser per role in memory (sessions live in sessionStorage); run.sh sends one module to it. g1a-g1e trial card validation, flow, faults, concurrency; f1-f3 seat offer, offline decide, keyboard, eight accepted, proposal limits, reply failure; v1-v4 visitor page (signed out) validation, probes, burst of 100; i1-i2 page-request inbox and the QA-DEF-2407 coach step; e1-e2 enrol journey; l1-l7 listing; p1-p4 profile and documents; s1-s3 API authorization probes; a1 axe and keyboard; b1 big academy timing on Fast 3G.

## Counts per status (results.csv)
PASS 119, FAIL 26, BLOCKED 18, NOT APPLICABLE 3, NOT RUN 12 (8 carry rows plus 4 rows left at the end of budget: 23:59/00:01 IST and past-midnight tests).

## QA-DEF-2407 coach step
Page-request inbox (Menu > Trials): "Move q59 PN1 to Trial requests" worked: notice "q59 PN1 is now in Trial requests. Propose a time there."; the request appeared in the batch card as "New request". Visitor v4 form (batch, kind, age, parent first name) also works. The coach step is now PASS; QA-DEF-2407 can be closed on this build. Remaining v4 gaps on the coach card are QA-DEF-5902.

## Method notes
- Route faults (page.route abort/fulfill 401/500, delayed responses) were used for offline, 500, lost answer (server saved, reply aborted), rejected session (401 injected; no real sign-out, to protect the shared sessions) and load failure.
- Read-only SQL (project zcgcnycnanqkbdlwojln, SELECT only): provider_profiles status/doc counts for the two q59-owned accounts; provider_listings row for the shared coach (status published); counts of q59 trial requests (26 at that time), "q59 Twin" 2 rows, "q59 Double Tap" 1 row, "q59 Offline Save"+"q59 Lost Reply" 1 row each; function signatures of decide_trial_request/enrol_trial_child; storage object names for the shared coach (for the sign-URL probe). Counts are in results actual_result.
- API probes used the page's own session token (never printed) and the public anon key, not a service key.
- Vitest: unit 39/39 (tests/trial-requests, trial-enrolment, trial-guards, trial-phone-whatsapp), disposable-DB candidates and provider DB tests 102/102, component 38/38 (vitest/*.json).
- Rows judged against TEST_DATA literally: limits that differ from the documented build rules are FAIL with QA-DEF-5903 so the product owner can decide which side to correct; the profile phone rows follow the fixed QA-DEF-2404 decision.

## Limits and not covered
- No admin account: approval/rejection, review queue, admin listing view, revocation and "who and when" are BLOCKED. No coach-facing batch capacity: last-seat, places-left and full-batch rows are BLOCKED. Two-tab profile edit not set up after submit. No pre-release data for the old-data rows.
- Visitor submissions hit the server caps (20 new, 10 per hour, 3 per phone per day) so some cases were rerun after marking inbox entries as seen.
- Host load stayed above 3 (shared by all lanes), so timings are upper bounds. A real phone, Safari/Firefox, screen reader and real WhatsApp delivery were not available.
- Observed intermittent "Your workspace could not be loaded" after page reload (Retry recovers) and one failed roster load on a second sign-in (known QA-DEF-2414/4101 family); not counted against rows.
