# Q41 (R2, lane RB2) defects — found on preview dpl_EWbeB35HCjg37HooM7o2tdiR3T8n, commit df501d01

| id | severity | title | steps | expected | actual | screenshot | suspected file |
|---|---|---|---|---|---|---|---|
| QA-DEF-3601 | S3 | Lost response on "Save trial request" makes the retry create a duplicate request | Batch "Q41 Pinch pots" > Add a trial request: Rohan Test, 9000000203, "Age 6" > Save while the response is lost after the server saved (server 200, browser network failure) > tap Save trial request again | One request; the screen shows the stored truth (trial-requests-X-021) | "Could not save the request. Try again." although it was saved; the retry adds a second identical "Rohan Test · New request" (DB: 2 rows, status requested, academy aed3afea…) | testing/archive/2026-12-06/Q18-R2-B2/screenshots/trial-requests-X-021--02-duplicate-after-retry.png | log_trial_request has no client-generated id / idempotency key; src/trials/TrialRequestsCard.tsx save path |
| QA-DEF-3602 | S4 | Class update in the one-minute class close accepts an unfilled template and gives no message for empty text | Attendance saved > One-minute class close > Class update text: "" / "     " / "Bring {item} on {day}." | Announcement TEST_DATA handling: empty and spaces refused with a plain message; template placeholder refused ("Fill in the missing template value") | Empty/spaces: Preview disabled, no message; template: Preview enabled, text accepted as is. (Phone number "Call 98765 43210" also accepted.) | testing/archive/2026-12-06/Q18-R2-B2/screenshots/coach-plus-class-share-X-003--1-template.png | src/classshare (validateUpdate) |

## Known defects re-seen
- QA-DEF-2403 header " · Owner": seen again; register says closed (V4 design), not re-filed.
- QA-DEF-2406 (My Class Page banner shows requirement id "1.3-F2"): still visible for an unverified coach (testing/archive/2026-12-06/Q18-R2-B2/screenshots/coach-plus-coach-page-X-030--02-online-retry.png).
- QA-DEF-2201/2202 class (☰ named "Open support and diagnostics"): still the accessible name of ☰ (controls dump, logs/s3b.log).
- QA-DEF-2601 (attendance saved before the class starts; class shows Completed): reproduced incidentally — 21:30 class saved at ~21:00 IST shows "Completed" (testing/archive/2026-12-06/Q18-R2-B2/screenshots/quick-start-safety-card-X-017--01-second-device-schedule.png).

## Retest of QA-DEF-2410 (Q18 request): fixed on the hosted backend
Capacity 4, 3 enrolled, accepted trial holding the last seat, family yes, Enrol -> enrolled (enrol_trial_child 200; DB 4 enrolments). Screenshot testing/archive/2026-12-06/Q18-R2-B2/screenshots/QA-DEF-2410--03-after-enrol.png. QA-DEF-2412 (roster not refreshed after enrol) still reproduces in the same run.
