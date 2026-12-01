# Track J checkpoint: V3 Students parity (1 Dec 2026, Dev/Quinn)

- Branch: `ai/v3-students-parity`; immediate parent `origin/MM/development`; start SHA a374f596379202533ce6b3dbe5256676528adc94; destination: MM/development after independent review (no PR opened).
- Purpose: BUILD_LIST items 12-21 (Students list and profile), test-first. Skills used: test-driven-development, verification-before-completion.
- Done: 12, 13, 14 (existing fees read), 15, 16, 17, 19, 20, 21, and 18 except Pause.
- Not done: Pause/Resume (no paused enrolment state in the database; needs an additive candidate and roster changes in attendance and fees).
- Database changes: none. Hosted: nothing applied.
- Files: src/roster/RosterScreen.tsx, src/roster/ProfileCards.tsx, src/roster/service.ts (three read/write helpers on existing tables and RPC), tests/component/RosterStudents.interact.test.tsx, tests/roster-student-profile-service.test.ts, non-acceptance e2e specs updated to the V3 flow, GAPS.md Students rows, SCENARIOS.csv, workbook, FOUNDER_TEST_SCRIPT rows 120-121. No App.tsx change.
- Evidence: component spec red first (5 failed list, then 19 profile tests), green after; mutation checks (overdue condition, transfer order) fail 4 tests, restored.
