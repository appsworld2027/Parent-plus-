# Q14 Coach V1-V4: defects (6 Dec 2026)

Target: `MM/development` @ 4ad87d4e, preview https://parent-plus-varcel-cdj7uzp24-appsworld2027.vercel.app, backend parentplus-dev. Headless Chrome (`/usr/bin/google-chrome`), 390x844 unless noted. Fictional `@example.test` coaches only. Screenshots are under `screenshots/`.

## New defects

| ID | Sev | Title | Rows |
|---|---|---|---|
| QA-DEF-1401 | S3 | Enter does not submit sign-in or sign-up | login-signin-verification-X-035, login-signup-password-rules-X-036 |
| QA-DEF-1402 | S2 | Sign-up with an existing email shows "check your connection" and reveals that the account exists | login-signup-password-rules-X-008, X-023 (X-009, X-018 message) |
| QA-DEF-1403 | S3 | My Week has no "Add your own slot"; S-16 private-lesson clash cannot be set up; same-academy overlaps not flagged | coach-w4-business-SC-017 (S-16) |
| QA-DEF-1404 | S3 | Colour contrast: "Completed" pill 1.48:1; native "Upload a recording" input 1.16:1 and under 24 px | core-classes-attendance-X-029, coach-v3-schedule-post-Q7-009, coach-w1-voice-feedback-Q7-008 |
| QA-DEF-1405 | S2 | Service accepts a 14-character password when the app is bypassed (SU-12) | login-signup-password-rules-X-012 |
| QA-DEF-1406 | S4 | Attendance can be saved for a class hours before it starts; the class shows "Completed" and feeds student attendance % | core-classes-attendance-V4-S-17 (remark) |
| QA-DEF-1407 | S4 | Wording errors in Schedule, repeat preview and menu | coach-v3-schedule-post-Q7-014 |
| QA-DEF-1408 | S4 | Academy name over 100 characters is silently cut and saved | core-academy-onboarding-X-004 |
| QA-DEF-1409 | S3 | Needs you "N voice note drafts to review" opens the Post form, not the pending drafts | Today (layer 2) |
| QA-DEF-1410 | S3 | One-minute class close: after "Preview update" there is no way to share the group update | coach-spotlight-V4-S-18 |

### QA-DEF-1401 (S3, accessibility) Enter does not submit sign-in or sign-up
- Steps: open the preview; type a valid email, Tab, type the password, press Enter (sign-in). Same on Create an account in Confirm password.
- Expected: REQUIREMENTS_LOGIN "Enter or the keyboard's Done key submits" (also Q11 recorded Enter submits on 5 Dec).
- Actual: 0 `/auth/v1/token` (or `/signup`) requests; coach stays on the form. Enter on the focused Sign in button does work.
- Evidence: `screenshots/login-signin-verification-X-035--01-enter-in-password-no-submit.png`, `screenshots/login-signup-password-rules-X-036--01-enter-does-not-submit.png`.
- Suspected file: `src/auth/AuthGate.tsx` line 37 (`TextInput` has no `onSubmitEditing`; no `onSubmitEditing` anywhere in `src`).

### QA-DEF-1402 (S2, trust/privacy) Existing email at sign-up: wrong message and account enumeration
- Steps: Create an account with `qa-coach-q14a-a@example.test` (already registered) and any valid 23-character password.
- Expected (SU-08, X-023): same screen and message as a new email; no response reveals whether an account exists.
- Actual: service returns 422 `user_already_exists`; the app shows M11 "This request could not finish. Check your connection and try again. Reference: PP-8EDRDS-1". A new email returns 200 and signs straight in. The difference reveals the account; the message blames the connection. The same M11 appears when the service refuses an invalid email (`<script>alert(1)</script>@example.test`). No second account; the original password still works.
- Evidence: `screenshots/login-signup-password-rules-X-008--01-existing-email.png`, `...X-008--02-original-password-still-works.png`, `...X-023--02-new-email-signed-in.png`.
- Suspected: sign-up error mapping in `src/auth/` (422 user_already_exists and 400 email_address_invalid fall into M11). With "Confirm email" off (DEBT-21) the service itself answers differently; at minimum map it to the neutral M07-style result, and re-check at launch.

### QA-DEF-1403 (S3, parity/functional) My Week cannot hold a private lesson; S-16 not reachable
- Steps: ☰ → My Week. Separately create two classes of the same batch on Tue 8 Dec at 17:00-18:00 and 17:30-18:30.
- Expected (v4 `myweek`, S-16): "Only you see this..." line, "Add your own slot" form, clash note "Clash: overlaps <place>." for overlapping items.
- Actual: heading "My Week" plus a card "My week" listing the classes; no add-slot control, no privacy line, no clash note for the overlap.
- Evidence: `screenshots/coach-w4-business-SC-017--01-my-week.png`, `screenshots/EXP-schedule--overlap-same-batch.png`.
- Suspected files: `src/today/MyWeekCard.tsx` (loads own slots, no add UI; `src/classes/ownSlots.ts` has the add rules), `src/today/myWeek.ts` line 19 (clash only when `y.a.id !== x.a.id`, so same-academy overlaps never clash).

### QA-DEF-1404 (S3, accessibility) Colour contrast and small target
- axe-core 4.x (serious): Schedule "Completed" status text white `#ffffff` on `#aedfc8`, 8.3 pt, ratio 1.48:1. Speak feedback: native `<input type=file aria-label="Upload a recording">` black on `#0c1722`, 1.16:1, and smaller than 24 px. (Q11 reported no contrast violations on 5 Dec: these appear on screens Q11 did not reach.)
- Evidence: `screenshots/coach-v3-schedule-post-Q7-009--01-completed-pill-contrast.png`, `screenshots/coach-w1-voice-feedback-Q7-008--01-contrast-file-input.png`.
- Suspected files: Schedule status pill style (classes list), `src/voice/SpeakScreen.tsx` (file input).

### QA-DEF-1405 (S2, security) Service-side 15-character minimum not enforced
- Steps: `POST https://zcgcnycnanqkbdlwojln.supabase.co/auth/v1/signup` with the publishable key, email `qa-coach-q14e-bypass@example.test`, password of 14 characters.
- Expected (SU-12): the service refuses it.
- Actual: 200, account created (user 038fce99-424d-4e4c-96a8-1e678dfc1359). Its password was then rotated to a random value and all sessions revoked.
- Suspected: Supabase Auth "Minimum password length" on parentplus-dev (free setting) is below 15. DEBT-21 suspends the banned-word rule only, not the length rule.

### QA-DEF-1406 (S4, data integrity) Future class marked "Completed"
- Steps: create a class today at 17:00 (at 08:35 IST), mark and save attendance.
- Actual: allowed; Schedule shows "Completed" 9 hours before the class; Students shows "Vihaan 67% attendance" counted from classes that have not happened; the Today Attendance tile still says "No data" (it counts only started classes), so two screens disagree.
- Evidence: `screenshots/EXP-schedule--390.png`, `screenshots/EXP-students--390.png`, `screenshots/core-classes-attendance-X-002--01-saved-all-four.png`.
- Suspected: `save_class_attendance_checked` status change and the Students attendance calculation.

### QA-DEF-1407 (S4, content) Wording
- "1 items need you" (bell label and menu); class form labels "Start date (YYYY-MM-DD)" / "Start time (HH:MM, 24 hour)" while the pickers show 12/06/2026 and 04:00 PM; repeat preview "Skipped: 2026-12-22 (holiday, Marked as a holiday.)" without the holiday name "QA Holiday"; "Activity history · Not built yet" in the menu; "Needs assigning (2)" with one card (counts sentences); sign-up subtitle "Verify your email before setting up your academy." while verification is off.
- Evidence: `screenshots/coach-v3-schedule-post-Q7-014--01-1-items.png`, `screenshots/EXP-schedule--add-class-form.png`, `screenshots/repeating-classes-V4-S-15--08-retry-nothing-new.png`, `screenshots/coach-w1-voice-feedback-V4-S-22--01-unknown-not-guessed.png`.

### QA-DEF-1408 (S4) Academy name silently cut at 100
- Steps: setup, Academy name of 101 "B", Create my workspace.
- Expected (TEST_DATA core-academy-onboarding, 101 chars): rejected with a plain message, nothing saved.
- Actual: field keeps 100 (maxLength) and the academy is saved with 100 characters.
- Evidence: `screenshots/core-academy-onboarding-X-004--01-101-chars-saved-as-100.png`. Suspected: `src/auth/AuthGate.tsx` line 39 `maxLength={... : 100}`.

### QA-DEF-1409 (S3) Pending voice drafts cannot be reopened from Needs you
- Steps: start two voice notes and leave them at review (navigate away); Today shows "2 voice note drafts to review · Review and send to parents"; tap it.
- Actual: the Post update form opens; no pending draft or review appears there. The coach has no path back to those drafts from Needs you (the drafts were left in place; 24 h purge not verified).
- Evidence: RUN_LOG (s-cleanup run, 03:5x UTC); Today text in `screenshots/EXP-today--390.png`.

### QA-DEF-1410 (S3) One-minute class close has no share step
- Steps: Today → Run one-minute class → mark attendance → topics → Save notes → type a group update → Preview update.
- Expected (v4 `wrap` step 4 "Check", S-18): the coach can share the group update in the app.
- Actual: preview text and "Class updates stay inside the app" only; no Share/Send button. `shareMsg` state in `src/classshare/ClassCloseKit.tsx` is never set by any action.
- Evidence: `screenshots/coach-spotlight-V4-S-18--06-group-preview.png`.

## Re-checks of open defects (this area)

| ID | Result | Evidence |
|---|---|---|
| QA-DEF-201/506 (duplicate "My week" stuck loading) | **Fixed**: one "My week" card on Today; it shows "No classes this week." or the week list within the first load; Today headings contain one "My week". | `screenshots/coach-v3-nav-today-SC-001--01-five-tabs.png`, `screenshots/EXP-today--390.png` |
| QA-DEF-1102 ("Signed in · Opening your workspace" toast stays over the header) | **Reproduces** on every sign-in (also "Workspace created" toast). | `screenshots/coach-v3-nav-today-SC-012--01-next-class-hero.png` |
| QA-DEF-504 (label-content-name-mismatch) | **Reproduces**: Today 4, Schedule 1, Students 4, Menu 11 nodes. | `screenshots/coach-v3-topbar-today-tiles-Q7-006--01-axe-tiles.png` |
| QA-DEF-509 (targets under 24 px, Coach Today) | **No longer reproduces** on Today, Schedule, Attendance, Post, Students, Menu (390 and 1280); only the native file input on Speak feedback (QA-DEF-1404). | RUN_LOG sweep |
| QA-DEF-501 (second coach sign-in deletes first coach's drafts) | **NOT RUN**: needs a service-ended session (SS-04) with drafts on the device; the hosted app cannot be made to expire a session without admin access, and a voluntary sign-out is a different path. | - |
