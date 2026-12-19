# Q31 Coach V1–V4 follow-up

The exact-tip hosted run covered public Coach auth surfaces. Its diagnostic files record no sign-ins or Auth mutations. Prior authenticated findings remain attached to the original product commits.

| Historical finding | Prior evidence | Exact-tip disposition |
|---|---|---|
| QA-DEF-1401 keyboard submission | [Q14 defect register and captures](https://github.com/appsworld2027/Parent-plus-/blob/qa/run-20261206-coach-v1v4/testing/2026-12-06/Q14-coach-v1v4/DEFECTS.md#qa-def-1401-s3-accessibility-enter-does-not-submit-sign-in-or-sign-up) | Hosted CI used button clicks. Keyboard behavior still needs an exact-tip check. |
| QA-DEF-1402 duplicate signup outcome, QA-DEF-1405 service-side password enforcement | [Q14 defect register](https://github.com/appsworld2027/Parent-plus-/blob/qa/run-20261206-coach-v1v4/testing/2026-12-06/Q14-coach-v1v4/DEFECTS.md) | The archived run blocked account writes. Real Dev revalidation remains pending. |
| QA-DEF-1403 private My Week slot and overlap | [Q14 My Week](https://github.com/appsworld2027/Parent-plus-/blob/qa/run-20261206-coach-v1v4/testing/2026-12-06/Q14-coach-v1v4/screenshots/coach-w4-business-SC-017--01-my-week.png) | My Week changed since Q14. Recheck private slot creation and overlap with authenticated Dev fixtures before judging the fix. |
| QA-DEF-1406 future-class attendance and QA-DEF-1410 class close share | [Q14 defect register](https://github.com/appsworld2027/Parent-plus-/blob/qa/run-20261206-coach-v1v4/testing/2026-12-06/Q14-coach-v1v4/DEFECTS.md) | Pending real Dev write path. Retest attendance before and after class start, then group update preview and in-app delivery. |
| QA-DEF-1408 long academy name, QA-DEF-1409 pending voice draft link | [Q14 defect register](https://github.com/appsworld2027/Parent-plus-/blob/qa/run-20261206-coach-v1v4/testing/2026-12-06/Q14-coach-v1v4/DEFECTS.md) | Pending real Dev onboarding and draft persistence. |
| QA-DEF-501 draft ownership after service-ended session | [QA record](../../../QA_SESSION_STATE.md) | Pending real Dev retest with usable fixture session lifecycle. |
| QA-DEF-201/506 duplicate My Week card | [Q14 defect register](https://github.com/appsworld2027/Parent-plus-/blob/qa/run-20261206-coach-v1v4/testing/2026-12-06/Q14-coach-v1v4/DEFECTS.md) | Q14 recorded a fix on its older deployment. Current production-like load behavior remains pending authenticated verification. |
| QA-DEF-1404 contrast, QA-DEF-1407 wording, and earlier Coach shell observations | [Q14 defect register](https://github.com/appsworld2027/Parent-plus-/blob/qa/run-20261206-coach-v1v4/testing/2026-12-06/Q14-coach-v1v4/DEFECTS.md) | Cross-cutting review is owned by Q34. The signup confirmation wording is visible in the current archive. |

## Test evidence issue

The hosted result marked `login-signup-password-rules-X-007` PASS after filling 101 characters. SU-07 calls for a paste above 200 characters. Credit the captured behavior as partial for the hosted run. This is a harness coverage issue. [Archived screenshot](screenshots/login-signup-password-rules-X-007--overlong-input-retained-1.png)
