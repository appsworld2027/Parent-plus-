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
