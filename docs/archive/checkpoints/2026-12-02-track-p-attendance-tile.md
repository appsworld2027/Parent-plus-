# Track P: attendance tile + safety badges (2 Dec 2026)

- Branch: ai/attendance-tile-safety-badges
- Parent: origin/MM/development
- Start SHA: 852581d50fb731a68e95c90351a950557774e94e
- Purpose: real Attendance tile on Today; Safety note badge on assistant attendance and Classes rows; roster flags refresh after a note is saved.
- Rule decision: rate = (present+late)/(present+late+absent) over classes held in the last 30 days, same as the monthly report (excused, cancelled, unmarked excluded). No new DB objects.
- App.tsx edits: two attendanceMetric(header?.attendance ?? null) call sites.

## Slices
1. Attendance tile (real 30-day figure; commit 1).
2. Assistant roster badge (commit 2).
3. Classes screen badges and roster flag refresh after a note save (commit 3; useSafetyFlags refreshKey, SafetyNote onSaved, RosterScreen bumps it).

## Checks run
tsc clean; vitest 149 files / 1655 passed (2 expected fail); test:component 49 files / 423 passed. Not run: Playwright specs, device, Vercel (no hosted actions).
No DB candidate: all reads use existing tables (class_sessions, attendance) and the applied RPC student_safety_flags.

## Review fixes (2 Dec)
- Window: academy-local midnight 30 days before today (academy timezone) up to the instant Today loaded; loader fixes from/to and the tile uses them (one clock). Definition view states the start date. Tested at 19:00 UTC.
- Marks paging sorts by (session_id, student_id) so pages are stable; tested with a tie-shuffling fake.
- Roster refresh wiring tested through the real RosterScreen (tests/component/RosterSafetyRefresh.test.tsx; fails if onSaved is removed).
- e2e: TILE-01/03 updated, TILE-03b failed read, TILE-03c empty; fixture supports starts_at lte.
