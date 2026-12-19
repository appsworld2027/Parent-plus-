# Q34 cross-cutting quality evidence

- Lane Codex QA | Q34 | Cross-cutting. Branch `qa/q30-crosscut` from `MM/development` at `b92bfa8fbfdbcd7546d090139a5d98556232e2e6` on 6 Dec 2026.
- Hosted target is the exact-SHA preview. The Actions archive `qa/reports:testing/archive/2026-12-06/HEADLESS-47607962735-1` records the matching commit via the verified branch alias and parentplus-dev source configuration. An immutable preview ID is pending. Q34 does not make hosted writes.
- Historical evidence is kept under its original run and revision. Q17 used real parentplus-dev on `4ad87d4e8995c72cd610d97208bcf52c0425ecf9` on `qa/run-20261206-crosscut`. Q22 (D1) used real parentplus-dev on `605aba0f8dd605a63aef99edbc566c8ca751b9f1` on `qa/q18-lane-d`. Q29 (D2) on `qa/q18-lane-d2` used the same older preview and records its first checkpoint as in progress.

## Expected results before executing

Basis is PRD section 9 accessibility and compatibility, Coach prototype V4 and applicable V4 scenario contracts, Parent Aurora and Parent PRD, and specific cross-cutting pack rows where the oracle establishes a measurable expectation.

- Keyboard can reach the sign-in fields and action on both entry forms, with visible focus and unambiguous labels. Interactive controls expose accessible names and correct role/state. Parent child chooser tablist contains tabs. A screen-reader claim requires actual screen-reader evidence.
- At 360×640, 390×844, 768×1024 and 1280×800, core screens and form actions can be reached without horizontal clipping. Parent can reach Add Child’s Save action. Record reachability, overflow, and interactive target measurements separately from accessibility compliance. Check applicable WCAG 2.2 AA exceptions before classifying small target measurements as defects.
- Coach screen order, labels and controls follow the V4 prototype and explicit decisions. Parent comparisons use the Aurora prototype. Record each difference and any requirement conflict. Screenshots from different runs retain their original commit and environment.
- Record navigation timings, request counts, loaded bundle, failed requests and console errors. Measure normal and throttled network separately. Only judge performance PASS or FAIL where the feature contract supplies a threshold. Network loss during an action must not falsely confirm a save or create duplicates on retry.
- Fixture transport covers browser-rendered evidence when the hosted preview or DEV backend is unavailable. It leaves real backend, hosted timing, device and live network recovery requirements open.

## Exact-tip archive review

- The archive was recovered from the Git repository rather than the blocked artifact download. It declares 63 Playwright executions and 101 screenshots for this pin. The QA-X5 sweep captured 11 screens × four sizes with fixture transport. Signed-in fixture states do not prove real Dev data access.
- Reviewed 390×844 images for Coach sign-in, signup, Today, Schedule, Students, Fees and Post, and Parent sign-in, signup, Home and Explore. Reviewed the separate 1280×800 failing state for Parent Add Child and the 390×844 reachable control. The exact run archive lacks the QA-X5 per-screen raw axe and timing JSON, so screenshot presence alone does not certify accessibility, timing or all controls.
- Parent Add Child has no matching desktop-responsive row in the master pack. The only Parent Responsive row covers Welcome and account entry. Keep QA-DEF-502 as a supplemental defect retest and add a source scenario in the existing feature catalog in a later coverage pass. No unrelated scenario was failed.
- The Coach Schedule reminder clipping supplies a decisive counterexample to the canonical responsive expectation at 390×844. Mark that row FAIL with the actual hosted fixture environment. Leave other archived partial scenarios NOT RUN for Q34 and retain their original archive status.
- Across the 388 assigned test types, the Actions archive listed 282 BLOCKED, 106 NOT RUN and zero fully certified PASS. Coach signup keyboard validation, axe and responsive sweep each had partial evidence; their missing legs were focus styling/dialog return, screen-reader announcements and landscape respectively.
