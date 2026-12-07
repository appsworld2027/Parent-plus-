# Track K checkpoint: Schedule and Post V3 parity (1 Dec 2026)

- Branch: `ai/v3-schedule-post-parity`
- Immediate parent: `origin/MM/development`
- Start SHA: a374f596379202533ce6b3dbe5256676528adc94
- Purpose: BUILD_LIST items 22-34 (Schedule, Post), test first, against the V3 prototype (authority).
- Destination: merge into `MM/development` (no PR opened by this track).
- Roles: Dev (build), Quinn (tests, evidence). Skills used: test-driven-development, verification-before-completion.

## Decisions (recorded, reversible)
- Schedule: the old date input stays reachable under a "Jump to a date" chip (existing specs use dates far in the future, e.g. 2099, which a strip cannot reach).
- "Mark this day as a holiday" and the "Note to families" field move under the new Holidays chip; behaviour is unchanged.
- Weekly rhythm and Missing attendance use one extra read-only range query on `class_sessions` (no new database function).
- Post: locked acceptance tests click a button named "Write feedback" and use the comboboxes "Feedback batch" and "Student for this feedback", so items 28 and 29 are stopped (listed step by step in docs/product/coach-v3-schedule-post/CONTRACT_NEEDED.md). Item 34 (Coach/Parent toggle) is not locked: it is global (AuthGate, src/ui) and used by the non-locked specs workspace-entry and parent-identity, so it belongs to that owner.

## Result
- Schedule items 22-27 done (see GAPS.md Schedule row). Post items 30-33 done inside the existing form; items 28 and 29 stopped: locked acceptance tests (login-session-stability, login-signout-change-password, coach-needs-you) click "Write feedback" and use the combobox "Student for this feedback" (CONTRACT_NEEDED.md). Item 34 not done and not locked: the space toggle is global (AuthGate, src/ui), outside this track. Audience chips renamed Whole batch / One child.
- Review fixes (PR #109): Milestone/Try at home keep spaces while typing (trim on save); Retry button on Schedule load error; Missing attendance includes classes that ended today; a hand-marked completed class with no attendance shows Not marked; 500-row cap messages; 10,000-character cap message; label-collision limit documented.
- Red-then-green: each test file was run failing first (module missing / controls missing), then passing; mutation checks: strip start offset and missing-attendance filter (SCH-02, SCH-08 failed), holiday panel and missing-attendance section (SCH-UI-07, SCH-UI-10 failed).
- Database change list: none. Existing table read only.
- Checks: tsc clean; vitest 144 files, 1602 passed, 2 expected fail; component 41 files, 363 passed (before the last Post fixes: component PostForm 5 pass); Playwright full suite incl. acceptance: 430 passed, 2 failed, 3 skipped (pre-existing skips); the 2 failures were HC-06 (my spec fixed, now passes) and TP-22 (page load timeout, passes on rerun).
- NOT RUN: hosted/Vercel checks, pixel diff, Post form screenshots, real-device checks.
