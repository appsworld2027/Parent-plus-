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
