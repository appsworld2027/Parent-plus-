# Feature Contract: Coach Plus G9 — pilot polish (slice 1: your own holidays)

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
Not built in this slice: visitor trial form (needs an anon-safe function with spam caps), fee packs and plan versions, My Week for several academies (needs unapplied candidates 015-021), real voice capture (needs a provider key), automatic cancellation, parent-visible holidays.
Tests: tests/holidays.test.ts, tests/holidays-candidate.test.ts (disposable DB), tests/component/HolidaysCard.interact.test.tsx, plus the planner case in tests/repeat-classes.test.ts if present. NOT RUN: live preview, device, hosted RLS check until applied, Cezar.
