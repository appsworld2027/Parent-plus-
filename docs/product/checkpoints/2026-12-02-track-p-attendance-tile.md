# Track P: attendance tile + safety badges (2 Dec 2026)

- Branch: ai/attendance-tile-safety-badges
- Parent: origin/MM/development
- Start SHA: 852581d50fb731a68e95c90351a950557774e94e
- Purpose: real Attendance tile on Today; Safety note badge on assistant attendance and Classes rows; roster flags refresh after a note is saved.
- Rule decision: rate = (present+late)/(present+late+absent) over classes held in the last 30 days, same as the monthly report (excused, cancelled, unmarked excluded). No new DB objects.
- App.tsx edits: two attendanceMetric(header?.attendance ?? null) call sites.
