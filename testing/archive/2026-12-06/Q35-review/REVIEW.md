# Q35 independent evidence review

Reviewer under Q30. Started after lanes Q31–Q34. This reviewer did not produce their test evidence. Review basis is the approved prototype, V4 scenarios, and applicable PRD contract. Experimental reruns use a fixture export at `b92bfa8fbfdbcd7546d090139a5d98556232e2e6` and are supplemental. The current tip `ef53a71c2ce7b13c5b84d865692b34d0a2f36cde` needs a separate exact-preview execution and is excluded from any PASS judgment here.

## Independent verdict

**NOT READY for founder testing.** Three S2 findings reproduce on the pinned `b92bfa8f` export under fictional transport. Parent Save child is unreachable at 1280×800 (QA-DEF-502), the Parent child tablist fails a critical axe rule (QA-DEF-503), and two owner menu entries reach Students instead of their promised views (QA-DEF-902). The first also appears on the archived exact deployed bundle. The end-to-end Dev flow is unverified. The later `ef53a71c` tip contains product changes and has no readiness verdict from this run. This review made no writes to Dev and asserts no physical-device coverage.

## Evidence reviewed

- Opened screenshots for 35 recorded PASS rows across Coach, Parent, the hosted read-only archive, and the exact-source fixture fallback. Outcome of the evidence review was 26 supported within the recorded scope and nine insufficient or contradictory. [Per-row PASS evidence verdicts](PASS_SAMPLE.csv)
- Checked 104 FAIL rows from the imported Q14–Q17 and Q30 lane files. The check resolved nonempty artifacts or decoded image files for 103. Historical `login-signup-password-rules-X-012` (QA-DEF-1405) has no linked evidence and stays disputed. Also checked all 157 FAIL rows in the Q18 snapshot merged at `ef53a71c`. Each has an evidence path in that Git tree. Q23's review is the historical authority for the assertion-level Q18 review. [FAIL path audit](FAIL_AUDIT.csv)
- Opened each of the four Q30 FAIL screenshots. The two Q32 menu routes show Students, Q32 waitlist shows “Not built yet,” and the Q34 Schedule reminder action is clipped at 390 px on the deployed fixture bundle. No Q30 FAIL was overturned. The FAIL path audit validates artifact availability and does not establish correctness for the other historical FAIL rows.
- The four Q30 lane files use the required status vocabulary, carry date, commit, environment, and recorded outcomes, and contain all six remark categories for each of the 28 listed screen states. All 168 remark rows link evidence. The findings about route names, verification copy, and clipping are appropriately scoped. Keep fixture-only load and reliability remarks out of production defect counts.

## Corrections and retest order

1. Keep `login-signup-password-rules-X-007` NOT RUN for the exact hosted pin. Its archived 101-character fill cannot confirm a paste above 200 or detect truncation at 200. The older masked screenshot cannot prove the exact pasted length either.
2. Keep the supplemental route/render results under their own IDs. In particular a Parent entry render does not prove working signup or OTP behavior, and report navigation does not prove complete reporting. Q32 `S-44-T11` asserted the emergency message, but its own two captures show the lower diagnostics panel. Both adjacent fixture cases do show the notice. Link a direct capture of the notice or label the T11 screenshot gap.
3. For older Q16 family results, locate and add the second-family evidence to X-002 and the fresh-context/Coach readback evidence to X-014 before counting the complete assertions. The after-revoke screenshot for X-034 still shows an approved request for the selected child. Home has no coach content above the fold. Retest child-scoped revocation and stale status independently, including the lower Explore content. This evidence does not show a private-data leak.
4. Q16 X-007 confirms the rejected invalid name but shows a misleading Retry family connection button, which belongs to QA-DEF-601. Keep the validity result scoped to refusal. Correct the broad plain-validation PASS if it covers the quality of the retry action.
5. QA-DEF-507 is an older false failure for the month labels alone. V4 uses October, November and December on the November example, and November, December and January on the December invoice example. The pack asks for relative previous/current/next months. Separate that from the unverified chip selection and invoice-loading behavior.

## S1/S2 disposition

No S1 items were present in the source registers reviewed. The table covers the S2 records in the Q30 handover and the merged Q18 register, including previously fixed or downgraded items. A PASS here means the evidence supports the limited disposition in the last column.

| Defect | Evidence verdict | Disposition and provenance |
|---|---|---|
| QA-DEF-502 | PASS | Reproduced in the archived deployed fixture screenshot and Q35-R07. Keep S2. [Archived capture](../Q34-crosscut/screenshots/QA-DEF-502--hosted-1280x800.png) |
| QA-DEF-503 | PASS | Reproduced in Q35-R08 with axe critical `aria-required-children` across two elements. Keep S2. [Rerun data](RERUN.json) |
| QA-DEF-902 | PASS | Teaching Path and Child cards route to Students in Q32 and Q35-R03/R04. My Class Page and Packs have distinct headings in the fixture. Keep the remaining routes S2. [Q32 retest](../Q32-coach-v5-v8/DEFECTS.md) |
| QA-DEF-501 | PASS | Q18 original hosted evidence reports the draft still present when the first coach returns. Keep the historical fix and do the current-tip same-device retest. [Q18 fix and retest](https://github.com/appsworld2027/Parent-plus-/blob/ef53a71c2ce7b13c5b84d865692b34d0a2f36cde/testing/QA_SESSION_STATE.md#re-check-of-earlier-defects-6-dec) |
| QA-DEF-201/506 | PASS | Q18 has a loaded single My week card on its run. Keep the historical fix and retest the current pin if the UI or call path changes. [Q18 capture](https://github.com/appsworld2027/Parent-plus-/blob/ef53a71c2ce7b13c5b84d865692b34d0a2f36cde/testing/2026-12-06/Q18-A/screenshots/coach-plus-week-fees-unwell-MW-01--01-my-week-390.png) |
| QA-DEF-301 | PASS | Q23’s revised S3 QA tooling disposition stands. Controlled run-owned cleanup is still required. [Q23 review](https://github.com/appsworld2027/Parent-plus-/blob/ef53a71c2ce7b13c5b84d865692b34d0a2f36cde/testing/2026-12-06/Q18-E/REVIEW.md) |
| QA-DEF-1402 | PASS | The historical screenshot supports misleading signup error wording. The privacy classification relies on the original differential request/response observation. Treat as an open historical S2 risk until ordinary authorized sign-up retest. [Q14 evidence](../Q14-coach-v1v4/DEFECTS.md) |
| QA-DEF-1405 | FAIL | Q14 canonical FAIL row has no linked artifact. Preserve the historical concern for an approved development-side validation. Do not count it as reproduced. [Q14 evidence](../Q14-coach-v1v4/DEFECTS.md) |
| QA-DEF-1504 / QA-DEF-2001 | PASS | Earlier linked Parent home views show attendance and no payment action. Q18 considered the full Parent path and S-29, so retain the historical S2 and retest an invoice-backed account after changes. [Q15 evidence](../Q15-coach-v5v8/DEFECTS.md) |
| QA-DEF-1507 | PASS | Historical Coach-role screen shows empty tiles and unavailable families. Keep the role-scope S2 for real assigned-batch retest. [Q15 evidence](../Q15-coach-v5v8/DEFECTS.md) |
| QA-DEF-1512 | PASS | Historical Coach screenshot shows cancelled camp and the run describes missing Parent notice. New parent-notice source changes require a fresh two-family exact-preview retest. [Q15 evidence](../Q15-coach-v5v8/DEFECTS.md) |
| QA-DEF-1903 | PASS | Q18 screenshot shows Post update with no batch/draft selected after the task shortcut. Keep the historical S2 until authenticated draft retest. [Q18 evidence](https://github.com/appsworld2027/Parent-plus-/blob/ef53a71c2ce7b13c5b84d865692b34d0a2f36cde/testing/QA_SESSION_STATE.md) |
| QA-DEF-2101 | PASS | Q18 capture shows create-family after the forced feed failure. Keep historical S2; retest existing family with a failed feed and prove that the child remains visible. [Q18 evidence](https://github.com/appsworld2027/Parent-plus-/blob/ef53a71c2ce7b13c5b84d865692b34d0a2f36cde/testing/2026-12-06/Q18-C/screenshots/Q21-forced--feed-top.png) |
| QA-DEF-2410 | PASS | Q18 capture shows Accepted, an active seat hold, and the enrolment refusal. Keep historical S2 until exact-tip held-seat retest. [Q18 evidence](https://github.com/appsworld2027/Parent-plus-/blob/ef53a71c2ce7b13c5b84d865692b34d0a2f36cde/testing/2026-12-06/Q18-B2/screenshots/Q24-TR--42-enrol-blank-Ishita.png) |
| QA-DEF-2701 | PASS | Q18 image establishes the request failure and “recording kept” promise. The archived run log supplies the timeout, stored draft and deletion outcomes needed for the S2. Keep historical, no current-tip retest. [Q18 voice evidence](https://github.com/appsworld2027/Parent-plus-/blob/ef53a71c2ce7b13c5b84d865692b34d0a2f36cde/testing/2026-12-06/Q18-A3/DEFECTS.md) |
| QA-DEF-2702 | PASS | Q18 screenshot establishes the deletion assurance. The archived storage observation supplies the retention contradiction. Keep historical S2 for exact-tip storage verification. [Q18 voice evidence](https://github.com/appsworld2027/Parent-plus-/blob/ef53a71c2ce7b13c5b84d865692b34d0a2f36cde/testing/2026-12-06/Q18-A3/DEFECTS.md) |
| QA-DEF-2802 | PASS | Preserve Q23’s S3 launch-hardening disposition; that evidence did not establish the original S2 assertion. [Q23 review](https://github.com/appsworld2027/Parent-plus-/blob/ef53a71c2ce7b13c5b84d865692b34d0a2f36cde/testing/2026-12-06/Q18-E/REVIEW.md) |

## Critical browser reruns

Headless Chromium used `/usr/bin/chromium --no-sandbox`. The loopback server reused the lane's exact-source Expo export. Existing Coach and Parent in-browser fixtures supplied fictional accounts and data. The runner blocked external traffic, and observed no external token request, failed request, or console error. The captures and measurements are linked per result. [Rerun measurements and assertions](RERUN.json)

| Item | Result | Actual |
|---|---|---|
| Q35-R01 Coach empty password, 390×844 | PASS | Plain validation before authentication. [Screenshot](screenshots/Q35-R01--pass.png) |
| Q35-R02 Coach Forgot password, 390×844 | PASS | Recovery email field and send action appear. [Screenshot](screenshots/Q35-R02--pass.png) |
| Q35-R03 Coach My Teaching Path, 390×844 | FAIL | Menu opens Students instead. [Screenshot](screenshots/Q35-R03--fail.png) |
| Q35-R04 Coach Child cards, 1280×800 | FAIL | Menu opens Students instead. [Screenshot](screenshots/Q35-R04--fail.png) |
| Q35-R05 Parent signup copy, 390×844 | FAIL | Copy asks for verification despite the prelaunch decision. [Screenshot](screenshots/Q35-R05--fail.png) |
| Q35-R06 Parent Add Child, 390×844 | PASS | Save child opens the new child chooser. [Screenshot](screenshots/Q35-R06--pass.png) |
| Q35-R07 Parent Add Child, 1280×800 | FAIL | Save child begins at y=846.8 px and ends at y=893 px. Wheel inside the sheet did not change its position and clicking could not reach it. [Screenshot after scroll](screenshots/Q35-R07--after-wheel.png) |
| Q35-R08 Parent child tablist accessibility, 390×844 | FAIL | axe reported critical `aria-required-children` violations on two DOM nodes. [Screenshot](screenshots/Q35-R08--fail.png) |

Latest-tip hosted sign-in, authorization and role scoping, isolation between families, writes and cleanup, delivery integrations, accessibility with a screen reader, and real devices remain NOT RUN by Q35. The report should show this verdict as a dated fixture-backed continuation on the earlier pin while preserving the previously merged Q18 report.
