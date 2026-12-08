# Q52 login lane, QA round 3 run log

Start: 2026-12-07 11:50 UTC. Target: https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app (Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8, MM c29fc28f), backend parentplus-dev. Coach app at "/", Parent app at "/parent". Fictional data only; the moving branch alias and production were never used.
Target check: HTTP 200, page title "Coach Plus", sign-in screen at 390x844; load average at start 0.77.

## Result counts (220 rows, exactly one line each in results.csv)
PASS 118 | FAIL 24 | BLOCKED 46 | NOT APPLICABLE 1 | NOT RUN 31
NOT RUN rows: carry rows (first-time participant, physical phone, real push delivery) and rows left at budget end ("round 3 budget: not reached by Q52").
Defects: DEFECTS.csv QA-DEF-5201 to 5213 (13 new, all Open). Existing defects hit (issue_id in results.csv): QA-DEF-2906, QA-DEF-2513. Other known ids met in passing and not re-filed: QA-DEF-2110 and 2801 (sign-up with an existing e-mail) look fixed here (neutral Check your email screen); QA-DEF-2402 (101-character academy name) fixed.
REMARKS.csv holds 15 remarks.

## Accounts created through app sign-up (e-mails only, all @example.test, prefix qa-r3-q52-)
coach (owner, Fictional R3 Q52 Studio), coach2 (owner, Fictional R3 Q52 Rival Studio), parent (parent app; also owns Parent Academy Q52 through an RPC probe), pw (owner, Fictional R3 Q52 Pw Studio; password changed several times), staff (assistant, removed), staff2 (assistant by invite link), closure (owner, closure request), acad1 to acad4 (academy setup cases: 100-character, 1-character, Hindi name, two tabs), acad5 (no academy; setup screen widths and 429), su15, su72, suuni (sign-up password boundaries), lost1 and dup3 (sign-up lost response and two tabs). Passwords live only outside the repository (driver memory and a mode 600 file).
Read only: the big academy (Q44 Big Batch 01) was opened for counts and timing; nothing written there.

## What each script does (scripts/, all driven through one long-lived local browser driver because the auth session is per-tab storage)
lib.mjs and driver.mjs (browser, auth header capture, RPC helper); run.sh (call a module); mk.mjs (sign-up through the app); auth1 (sign-in, sign-up, recovery inputs, probes, console and URL secret scan); gen1 to gen16 (widths 320/390/768/1440 and 200 percent zoom, axe, tab order, 429/500/offline forcing, password boundaries, lost responses, two tabs, unicode passwords, onboarding widths); rc1 and rc3 (recovery failure modes); cp1, cp2, gen10 (change password); so1, ss1 (sign-out, renewals, session end, offline open); acad, acad4, gen6, gen7 (academy setup, 101 characters, two tabs, 429, database refusals); iso1, fn1, gen3 (isolation, notify-batch, metadata); st1, st2, as1 to as9, inv1 to inv3, win, win2 (staff, assistant, invite, window, removal); hd1 to hd5 (holidays); sc1 to sc6, dg1 (support cases, report a problem); ex1, ex2, cl1 (export, closure); wp1 to wp6 (alerts card with an injected push stand-in); gen11 (empty states); proof.mjs (renders log text to PNG where the evidence is an API answer, files screenshots/*proof-*.png).
vitest/: full unit run (139 tests, 0 failed) and component run (104 tests, 0 failed) of the repository at the lane checkout, JSON and text.

## Method notes
- Route faults: page.route forced 429, 500, 503, 401 and aborted or lost responses on auth/v1/token, signup, recover, user, rest/v1/rpc/create_academy, assistant_my_access, create_assistant_invite, open_support_case, support_cases, academy_holidays, save_push_subscription. Hosted auth was never hammered; each fault was one request.
- Fake clock (page.clock) used for the 90-minute renewal check; CDP Fast 3G for the slow sign-in timing.
- Web push: headless Chrome has no Push API, so an init script supplied a stand-in service worker and subscription (fcm.googleapis.com style fictional endpoint, random keys). The server accepted it (204) and removed it on Turn off; real delivery stays a carry row.
- Read-only SQL (scoped to this lane's ids and e-mails, results counted): (1) accounts and academy count per owner: 15 users, one academy each for acad1-4, closure, coach, coach2, parent, pw; none for acad5, staff, staff2, su15, su72, suuni; (2) academy_assistant_log for the lane academy: granted (days 365, 1 batch), attendance_saved (marked 3, revision 1) by the assistant, granted via invite (days 30) and attendance_saved by the invitee; (3) account_requests for the closure account: 1 row, status received; (4) push_subscriptions for the parent after Turn off: 0 rows; (5) failed attempt on a wrong column name (no data).
- Defect search: the defect registers in testing/QA_SESSION_STATE.md were searched for each symptom; QA-DEF-2906 and 2513 matched, the rest are new. 4101 (hangs) is related to 5204 but a different call.
- Data side effects, all fictional: 100 open cases in the coach2 academy (cap test), 27 holidays added to coach2 (cap), 20 open invites for the main academy (cap), a parent-only account that created Parent Academy Q52 through the RPC, the main coach holidays reached 100 earlier so later holiday checks moved to coach2.
- Corrections during the run: the recovery 500/429 result was re-run to prove the app (not my mock) shows the success text; a holiday load failure first looked stuck on Loading and was re-run for 25 s, it shows the error and Try again (PASS); the first push turn-on attempt failed because my stand-in endpoint and keys were rejected by the server (Unsupported push service, Invalid push keys), a correct-shaped fictional one worked.

## Rows not covered
BLOCKED rows name their precondition: e2e specs not run (regression rows), no data older than the build, diagnostics screen absent in this build, recovery mail refused for example.test addresses, no verified provider profile for the visitor rows, closure account already used, limits needing 20 to 100 extra accounts or 51 batches, expiry of a grant.

## Limits
Headless Chrome only (no Safari or Firefox, no real phone, no screen reader, no real WhatsApp or push delivery). Timings come from a shared host (load average 2 to 3) and one measurement each. Closure and account rows used single-purpose accounts.
