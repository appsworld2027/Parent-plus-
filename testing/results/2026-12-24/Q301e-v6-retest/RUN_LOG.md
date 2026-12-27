# Q301e: retest of QA-DEF-14019 to 14022 (session P301, 25 Dec 2026 India time)

**Build:** `d7da6230d` (`v6/batch-dec24k`), local, fictional data, nothing hosted. **Expected results:** `EXPECTED.md`, committed before the first run.
**Result:** 5 rows, all PASS: 14019, 14020, 14021 and 14022 are fixed, 14017 still holds. 14018 is not repaired in this build: Kothrud Juniors still get "One-foot moments" on day 4.

- What stays, by decision (05-DECISIONS, "A family's own zone is a later step"): the parent page keeps India's day. On Wednesday evening in New York it says "Good morning" and Thursday's date, with Thursday's class as today's.
- Where a child is called India, the notice leaves the zone out, as decided (function called directly).
- Runs: `ruw-online` (its Schedule step looked for a button that is not there, and its last cancel gave no reason, so nothing was cancelled there; both are covered by `rur-4`), `ruw-parent`, `ruw-skate`, `rur-4`, one after another on one clock.
- NOT RUN: the make-up class card with its new time zone, an academy outside India on the screen, unit, component and browser suites, a real phone, the live preview. The candidate SQL files are applied only in the local database.
