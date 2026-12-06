# Q33 Parent app evidence and retest log

- Target: `MM/development` @ `b92bfa8fbfdbcd7546d090139a5d98556232e2e6`. Parent branch `qa/q30-parent`; integration owner Q30.
- Oracle: latest founder decisions including DEBT-21, Coach Plus V4 where a Coach action reaches Parent, V4 scenario contracts, Parent PRD PAR-01–09, and Aurora visual prototype. The repository implementation is evidence of behavior.
- Route decision: sandbox GET to the development preview returned a proxy 403. GitHub Actions is the hosted fallback. Its exact-tip archive used the verified read-only branch alias and recorded zero Parent Auth sign-in and account mutations. An immutable SHA-verified Dev preview and the authorized write run are pending Q30 preflight.
- Partial local fallback: run the existing fixture-backed browser spec against the exact source tree because the real preview cannot be reached from this sandbox. The local runner has an example backend URL and in-page fictional fixture transport. Its results are supplemental local observations. The canonical real-backed rows retain their separate status.

## Expectations frozen before the local fixture run

| Checks | Expected behavior | Baseline |
|---|---|---|
| QA-PAR-001–004, 013 | Parent entry offers sign in, signup, and recovery. Incorrect credentials and invalid forms remain at entry with readable feedback. A successful fictional sign-in opens Parent setup. Sign-out and reload keep private feedback hidden. | PAR-01, PAR-02; parent-prd-trace P1.1–P1.2; DEBT-21 pre-launch behavior |
| QA-PAR-005, 006, 007 | Named family profiles and children save into the private workspace. Blank child names remain unsaved with a specific validation message, without misleading connection retry. | PAR-02; parent-prd-trace P1.4/P2.2 |
| QA-PAR-008 | The Save child control is reachable at 1280×800. Lane D owns the canonical accessibility/responsive disposition, Q33 records the supplemental fixture check. | PAR-02, PAR-08 |
| QA-PAR-009–011 | Home shows current family summary and tools, Explore exposes plans, reminders, memories and connect-coach, and switching children changes selected context. | PAR-02–04; Aurora Home and Explore |
| QA-PAR-012 | Only reviewed coach feedback for the linked selected child is visible. The fixture checks presentation of one supplied snapshot. A second real account is required for hosted isolation. | PAR-04–05, PAR-09; parent-prd-trace P7.2; V4 S-13/S-14 |

## Archived evidence

- [HEADLESS-47607962735-1](https://github.com/appsworld2027/Parent-plus-/tree/qa/reports/testing/2026-12-06/HEADLESS-47607962735-1) recorded at the exact target commit against the verified branch alias: two supplemental Parent entry and signup navigation checks with screenshots, no Auth write, no sign-in request, zero canonical Parent PASS. Retain the suite's own IDs and scope.
- [Q16 run](https://github.com/appsworld2027/Parent-plus-/tree/qa/run-20261206-parent/testing/2026-12-06/Q16-parent) tested 154 reported rows at `4ad87d4e` against READY deployment `dpl_J4gj5qmikoWb5SJYYZkBmbCdqp2D`, including browser-based signup, family A/B isolation, invitation, coach approval, reviewed feedback, and disconnect. Cleanup of its fictional rows was blocked by Dev service-role access. Retain the original date, SHA and status.
- [Q21 run](https://github.com/appsworld2027/Parent-plus-/tree/qa/q18-lane-c/testing/2026-12-06/Q18-C) contains later screenshots, browserless JSON and isolation observations on `605aba0f` against `dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa`. The branch does not contain a lane results/remarks/defects CSV set. Use source artifacts for reviewer sampling and fresh retest selection.
- No Q33 real account, family, payment, or message has been created. No Q33 hosted cleanup is applicable.

## Local supplemental execution

- Browser: installed `/usr/bin/chromium`, headless with `--no-sandbox`, exact source served on isolated loopback port 18133. No real backend credentials. Manual source checks captured Parent sign-in, signup and empty-form failure at 390×844 and 1280×800. Both sizes reached sign-in and signup, and blank signup displayed “Enter a valid email address.” Cold start to visible sign-in was 13.6 s and 17.2 s under concurrent Cloud loads; this is a development server, without a publishable navigation budget. No page error occurred for the manual sign-in render.
- Existing QA-PAR suite: one fixture check passed (QA-PAR-004, invalid signup without Auth call); QA-PAR-001 hit Metro startup timeout, QA-PAR-002 and QA-PAR-003 hit Chromium renderer crashes, and QA-PAR-005 was interrupted while waiting for the setup field. Stopped the remaining eight tests to release shared Cloud resources. These are infrastructure interruptions, with no finding of an exact-preview product regression. QA-PAR-007 and QA-PAR-008 fixture tests were NOT RUN.
- Local signup shows the same error twice (top alert and inline), with the fixed-height preview frame making the inline treatment harder to see on desktop. Sign-up submission, focus order and scrolling behavior beyond the captured clicks need a separate retest.
- Parent application coverage for this QA lane: 303 canonical rows, all NOT RUN on the exact hosted target. Local and archived entries have supplemental IDs and never convert those 303 rows to PASS.
- Build gates: `npm run check:docs` returned 527 markdown files, 766 relative links and 0 problems before finalizing this evidence. The full check was stopped during typecheck at Q30's request when parallel jobs exhausted Cloud capacity. Q30 will retry the integration check serially. No lane push until that check passes.
