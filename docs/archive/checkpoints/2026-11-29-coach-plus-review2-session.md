# Checkpoint: review round 3 session (29 Nov 2026)
Product: Parent Plus / Coach Plus. Branch MM/coach-plus-review2 (from MM/development 49485e3). Status: Saved locally; see git for sync.

## Done, with evidence
- Fresh `npm ci` + `npm run check`: 96 unit files, 1114 passed + 2 expected-fail; 12 component files, 73 passed.
- Scenario rows tailored for 22 features that had no PASS row (536 generic NOT RUN rows now carry concrete fictional sample data and the related automated specs): `docs/archive/scripts/tailor-scenarios.py`; workbooks rebuilt for those 22 only via `scripts/scenario-workbook.py`. Statuses unchanged (all still NOT RUN). Test pack not rebuilt.
- Vercel preview for 49485e3 (MM/development) is READY: parent-plus-varcel-dckvqnibp-appsworld2027.vercel.app.

## BLOCKED (not run, no evidence claimed)
- Signed-in hosted checks (verified coach loads classes; 11th broadcast in an hour returns 429; linked parent sees announcements): no verified-email test login exists for me, and a new sign-up needs a mailbox confirmation. Creating an auth user by SQL was not done (hosted data change, not authorised for that).
- FOUNDER_TEST_SCRIPT rows 31-38 and 80-81 on the preview: all need a signed-in coach (and rows 33 and 35 a linked parent) so they are BLOCKED for the same reason.
- Unblock: founder supplies a verified test coach and parent login through the secure credential form (never in chat), or a mailbox for confirmations.

## Independent review of F1/F2 and 202611290061
See the appended section below (written when the fresh reviewer reported).

## Not run
Cezar not run. Browser suite and exports not re-run this session (no app code changed).

## Independent review result (fresh agent Rex, ran 32 tests plus ~130 bypass inputs; changed nothing)
- F2 (push endpoint host allow-list, 700-char cap): good, no bypass found (userinfo, port, trailing dot, subdomain tricks all rejected; 700 accepted, 701 rejected). 061 `page_text_ok`: pure, immutable, empty search_path, no ReDoS.
- MEDIUM finding: F1 left the `area` field without non-ASCII digit screening (fullwidth, Thai, circled, mathematical digits accepted on the public page). FIXED test-first: new candidate `202611290062_area_text_screening.sql` (constraint `coach_pages_area_text`, NOT VALID); 4 new block tests fail without it (4 failed / 19 passed with an empty file) and pass with it (38 passed across the two candidate test files). Applied additively to parentplus-dev (zcgcnycnanqkbdlwojln) as migration `area_text_screening`; coach_pages has 0 rows, no data change. Not re-verified by a second independent reviewer.
- LOW, accepted screening limits (logged): wide-separator phone (4+ spaces) passes in `about`; date ranges like "01/12/2026 to 31/03/2027" blocked (fails closed); spelled digits, letter-for-digit swaps, short-link TLDs (.xyz, .app, bit.ly), "abc dot com", fullwidth ＠ not detected. Suggested cheap follow-up: allow up to 6 separators; add 700/701 boundary test for the push endpoint.

## Full end-to-end run on the merged tip (main 0009771, 29 Nov 2026)
- `npm run check` (before merge, same content): 1114 unit + 73 component passed.
- `npm run test:e2e` (Playwright, mocked backend, Chromium): 408 passed, 1 skipped, 0 failed (5.4 min).
- `npm run export:web` exit 0; `npm run export:android` exit 0.
- Founder test rows 31-38 and 80-81 and the signed-in hosted checks: NOT marked done. The browser suite exercises these journeys against a mock backend, not the hosted app or the Vercel preview with a real sign-in; scenario rows stay NOT RUN until a signed-in run exists.

## Signed-in hosted checks (29 Nov 2026, evening) — founder chose option A
- Created on parentplus-dev (zcgcnycnanqkbdlwojln) only, fictional: coach `fictional.coach@example.test`, parent `fictional.parent@example.test` (email confirmed, passwords random, kept only in the session scratchpad, not in the repository), academy "Fictional Test Academy", batch "Fictional Clay Class", student/child "Fictional Aarav", one class tomorrow 16:30 IST, one announcement. Parent link claimed and approved by the coach. No real data.
- PASS (hosted, real sign-in, REST/RPC): verified coach signs in and loads academy, batches, students and classes; linked parent sees the announcement via `get_parent_announcements`; Edge Function `notify-batch` returns 200 for pushes 1-10 and 429 ("Too many messages to this batch") for the 11th and 12th (rate limit from the security hardening works).
- PASS (Vercel preview 49485e3, headless Chromium at 390 px): the coach signs in and sees Today (Needs you "1 child needs feedback", Announce to a batch, My week listing "16:30 · Fictional Clay Class · Fictional Test Academy" = FOUNDER row 81a), Schedule, Students (Fictional Aarav, guardian Fictional Raj) and Fees (₹1,500 pending) tabs load with the data.
- NOT marked done: the full multi-step founder rows 31-38 and 80-81 (create/edit/cancel/archive/attendance/teaching-path/coach-page flows were NOT click-walked); only the parts above were observed. Parent website screens not driven in the browser. SCENARIOS rows unchanged (NOT RUN).
- Cleanup: the two test users and the fictional academy remain for further testing; retire them when no longer needed (delete the two auth users, which cascades the fictional academy data).

## Founder test rows walked on the Vercel preview (49485e3), signed in, 29 Nov 2026 (headless Chromium, 430 px, fictional data, parentplus-dev)
Driven by scripted browser steps (not a person); results read from the page text.
- Row 31 (quick start + safety card): PASS. New fictional coach with empty academy sees "Start your first class"; time "4pm" gives "Enter the start time as hours and minutes"; 16:30 creates the class, attendance opens 0/2 marked, form gone on Today; safety note saved on Fictional Aarav appears on that class's attendance as "Safety notes for this class (private to you)" and Bela is not listed.
- Row 32 (teaching path): PASS with one gap. Empty box message, "Template draft", rename + "Approved version 1", still there after reload, "Only you can see this for now. Parents do not see it yet." shown. NOT confirmed: the blank-stage-name message "Give every stage a name" did not appear in my scripted step. Needs a manual look.
- Row 33 (class close): PASS. Box absent before save, appears after save; notes saved; draft "Fictional Test Academy · Fictional Clay Class (2026-11-30). 1 child joined today. See you next class!"; Preview; empty disables Preview; naming a child shows "seems to name a child". The WhatsApp tap itself was not opened (external app). Used Aarav (Ria was absent so not offered for notes).
- Row 33 (attendance, second row 33) and 34: PASS. "Attendance saved to your class. Present: 1 · Late: 0 · Absent: 0 · Excused: 1."; correction box, "Ab" blocked, "Parent called: fever" saved "Correction saved: 1 mark changed"; history shows "Fictional Ria: Excused → Absent".
- Row 35: PASS for student archive/restore; batch with an upcoming class correctly refused ("still has upcoming classes"). NOT run: batch archive then restore success path (needs the class cancelled first).
- Row 36: PASS (empty date, 2020 date, valid date -> "Fictional Ria will leave Fictional Clay Class after 2026-12-04. Other batches are not affected."). NOT run: leaving before an already-marked class.
- Row 37: PASS (class override "Guest Ravi" shown; batch instructor "Coach Meera" shown). The clear-override-returns-to-Meera step was not re-read after clearing.
- Row 38: PASS (empty reason refused, "Coach unwell" cancels and shows "Cancelled: Coach unwell", Restore removes it). Families' notice text not read on the parent side.
- Row 80: PASS. Unverified coach sees "Get verified first"; after a fictional verified profile (inserted on parentplus-dev for the test coach), street address, 560001, a phone number, a child's name and a fullwidth-digit phone are all refused; "Draft saved. Nothing is shared yet."; Preview only; Share gives a 64-character link; the signed-out tab shows only coach name, activity, about, age group, area, price note; after Stop sharing: "This page is not available. Ask the coach for a new link." (The exact wording "Use your area or city only, not a street address." was matched as present.)
- Row 81: PASS. (a) My week line "16:30 · Fictional Clay Class · Fictional Test Academy"; (b) a date with no unsaved classes shows "No classes that day." and no cancel button; Review shows "your coach is unwell … We will share a make-up date soon…"; Cancel gave "1 class cancelled and every affected family was notified." and Schedule shows Cancelled; (c) fee helper: Monthly 1500 + 10% gives ₹1,500 / ₹1,350; per class 200 gives ₹1,600; -5 gives "Enter an amount above 0". Note: a class whose attendance is already saved is (correctly) not offered for unwell cancellation.
- Not driven: parent website screens (e.g. teaching path on the parent card, row 33 parent side), real WhatsApp/device share, push on a real phone.
- Test data added on parentplus-dev (fictional): users fictional.coach/ fictional.coach2/ fictional.parent @example.test; academies "Fictional Test Academy" and "Fictional Empty Academy"; a verified provider profile for the test coach. Retire when done.
- SCENARIOS.csv rows were not flipped to PASS (the scripted steps do not map one-to-one to scenario IDs); the founder-script row results above are the evidence.
