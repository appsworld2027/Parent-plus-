# Feature Contract: Coach Plus G9 — pilot polish (slice 1: your own holidays)

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction (30 Nov 2026); not separately approved. Slice 1 of G9 closes "holidays beyond fixed dates" (REQUIREMENTS 2.x). Later slices (visitor trial form, fee plan versions, My Week for several academies, voice) are listed under "Not built in this slice".

## Options and recommendation (reversible)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| Where own holidays live | (a) device only; (b) database table `academy_holidays`, one row per academy per date | (b), so every device and the repeat planner agree |
| Effect | (a) auto-cancel classes; (b) only planning: repeat planner skips the date and the list shows it; the existing "Mark this day as a holiday" button still cancels and notifies | (b), nothing is cancelled automatically |
| Removal | (a) delete row; (b) function-only delete by owner | (b), no direct table writes |
| Caps | none vs 100 per academy, name 1..60 | 100 and 60 |

## Criteria
| ID | Then |
|---|---|
| HD-01 | The coach adds a holiday with a real date YYYY-MM-DD and a name; it appears in date order |
| HD-02 | Blank or over-60-char name, impossible date (2026-02-30) or a duplicate date are refused with a readable reason, before and inside the database; the 101st is refused |
| HD-03 | The coach removes a holiday; it disappears and a second removal says it is already gone |
| HD-04 | The repeat planner skips the academy's own holiday dates ("holiday") in the preview and creates nothing on them |
| HD-05 | If own holidays cannot be loaded the planner still works and says own holidays could not be checked |
| HD-06 | Only the academy owner can read or change holidays; parents, other coaches, anon and direct table writes are refused |
| HD-07 | Failure or double tap changes nothing or acts once; load failure shows Try again |
Not built in this slice: fee packs and plan versions, My Week for several academies (needs unapplied candidates 015-021), real voice capture (needs a provider key), automatic cancellation, parent-visible holidays.
Tests: tests/holidays.test.ts, tests/holidays-candidate.test.ts (disposable DB), tests/component/HolidaysCard.interact.test.tsx, plus the planner case in tests/repeat-classes.test.ts if present. NOT RUN: live preview, device, hosted RLS check until applied, Cezar.

## Slice 2: visitor trial form (VT)
Options: (a) visitor writes straight into trial_requests; (b) separate table `visitor_requests` that only an anon-safe function can fill and only the owning coach can read. Taken: (b), because trial_requests needs a batch and a signed-in creator. Limits taken: 20 unseen per coach, 5 per coach per hour, 3 per phone per day; every refusal returns the same generic "could not be sent".
| ID | Then |
|---|---|
| VT-01 | On a shared coach page, a visitor can send child first name, a phone number and an optional note without signing in; the family is told the coach will contact them |
| VT-02 | Missing name, a phone not of 10 to 13 digits, a note over 200 characters, or an email, link or second phone number in name or note is refused before and inside the database; nothing is stored |
| VT-03 | The coach sees requests, new first then oldest, with Call and WhatsApp (10-digit Indian mobile gets +91) as the next action; WhatsApp opens only after a tap |
| VT-04 | The coach marks a request seen once; only the owner can read or mark; direct table writes are refused |
| VT-05 | An unshared, unknown or unverified-coach page accepts nothing |
| VT-06 | Anon can execute only the submit function |
| VT-07 | A refusal shows one generic message and keeps what the visitor typed; failure to load the list offers Try again; double tap sends once |
Tests: tests/visitor-requests.test.ts, tests/visitor-requests-candidate.test.ts (disposable DB), tests/component/VisitorRequests.interact.test.tsx. NOT RUN: hosted RLS and anon limits until 078 is applied, live preview, device, Cezar. Review 30 Nov: the list shows unseen requests first (never hidden by old seen rows); the hourly limit counts only unseen requests so marking them seen reopens the form; the per-phone limit ignores how the number is written. Remaining known limit: the page link is public, so a determined attacker can still fill a coach's 20 unseen slots until the coach marks them seen, and the visitor only sees a generic message; a captcha or edge rate limit would be the next step (needs a service, founder decision). No retention or delete path yet. Known: spam limits are per coach, not per visitor (no IP is available to the database); a determined attacker can fill a coach's 20 unseen slots until the coach marks them seen.

## Slice 2b: visitor v4 flow (VT4), QA-DEF-2407, 6 Dec 2026
AI-drafted by P106 under the founder decision of 6 Dec 2026 (all QA defects are fixed); not separately approved. Target: v4 prototype visitor view (`pageBody(true)`, `A.vsend`): per batch "Ask for a trial" when seats are open, "Join the waitlist" when full; child first name, child age, parent first name; the request continues into propose / accept / enrol.
Options considered: (a) visitor writes straight into `trial_requests` (no coach step; but anon would write into a coach table that drives seat holds, and spam would land in the live queue); (b) keep `visitor_requests` as the anon-safe inbox and add one coach tap that moves a request into `trial_requests` ('requested' or 'waitlisted'); (c) coach retypes the request (today's behaviour, the defect). **Taken: (b)**, because it keeps the anon surface small, keeps v1 limits and screening, and the coach's one tap is also the spam filter. Further calls (recommended, reversible): the phone number stays required (the v4 mock has none, but the coach needs it to reach a family with no account); the page shows only "Seats open" or "Full", never counts or fees (the coach's own price note stays the only price); a visitor may choose either button only as offered, but the coach still decides (trial accept stays seat-guarded); a repeat of the same child for the same batch from the same phone within a day is recognised silently (true, nothing stored), instead of the mock's "already on the waitlist" refusal, so the page never confirms what is stored; age and parent name go into the trial note ("Age 6 · Parent Fictional Anita") so no column is added to the trial lane's table; a page with no batches, or whose batch list fails to load, keeps the simple v1 form.
| ID | Then |
|---|---|
| VT4-01 | The shared page lists the coach's own unarchived batches (at most 50) with "Seats open" or "Full" only; other academies, archived batches, counts and fees are never shown; an unknown, unshared or unverified page lists nothing; with no list the simple form shows |
| VT4-02 | Choosing a batch opens a form for child first name, child age, parent first name, phone and an optional note; it sends once (double tap safe) with the batch and kind; the family is thanked (waitlist: told they are on that batch's waitlist and will be contacted if a seat opens) |
| VT4-03 | Age outside 2 to 17, blank or over-40 parent name, contact details in any text, another coach's, archived or missing batch, unknown kind or bad token are refused in the app and in the database; one generic message; what was typed is kept; "Choose another class" goes back |
| VT4-04 | Limits stay as v1 and count v1 and v2 together (3 per phone per day, 10 unseen per hour, 20 unseen); a repeat of the same child, batch and phone in a day stores nothing |
| VT4-05 | The v1 form and function keep working unchanged |
| VT4-06 | The coach sees kind, batch, age and parent on each request and moves it in one tap: a trial becomes a Requested trial (then Propose time, Accept, Enrol work as for any trial), a waitlist request becomes Waitlisted on that batch; the request is marked seen and shows "Moved to Trial requests"; each alert says what to do next; a second move is refused |
| VT4-07 | An old request without a batch asks the coach to choose one; only the owner can move; another academy's or an archived batch is refused; a refused move shows a plain message and keeps the request |
| VT4-08 | Anon may run only the batch list and the two submit functions; the move function is for signed-in owners; all three are SECURITY DEFINER with an empty search_path; direct table writes stay refused |
Tests: tests/visitor-v4.test.ts, tests/visitor-v4-candidate.test.ts (disposable DB), tests/component/VisitorV4.interact.test.tsx; existing VT tests still pass. NOT RUN: hosted RLS, grants and anon limits until 202612061530 is applied; Vercel preview; real device. Inbox move into Trial requests needs no change to TrialRequestsCard (it reads trial_requests); P105 (trials lane) was told.

