"""Q14 (Coach V1-V4): writes results.csv and REMARKS.csv and fills only Q14's rows in testing/test-pack/scenarios.csv.
Run from the repo root: python3 testing/2026-12-06/Q14-coach-v1v4/scripts/build_results.py"""
import csv, io, os

RUN = 'testing/2026-12-06/Q14-coach-v1v4'
S = RUN + '/screenshots/'
ENV, SHA, DATE, BY = 'preview cdj7uzp24 + parentplus-dev', '4ad87d4e', '2026-12-06', 'Claude Code Q14'

# test_id: (status, actual_result, evidence file names (in screenshots/), issue_id)
R = {
 # ---- sign-up (login-signup-password-rules)
 'login-signup-password-rules-X-001': ('NOT APPLICABLE', 'Pre-launch mode (founder decision 5 Dec, DEBT-21: e-mail confirmation off): a new e-mail and 15-character password create the account and sign the coach straight in to academy setup; no "Check your email" panel. Expected M07 panel is suspended until launch.', ['login-signup-password-rules-X-001--01-signed-in-directly.png'], ''),
 'login-signup-password-rules-X-002': ('PASS', '14-character password: M03 "Choose a password with at least 15 characters. A few unrelated words work well." shown; email and both password fields kept (14/14); no /signup request.', ['login-signup-password-rules-X-002--01-14-chars.png'], ''),
 'login-signup-password-rules-X-003': ('PASS', 'abcdefghijklmno (15 lowercase letters) accepted: POST /signup 200, account created.', ['login-signup-password-rules-X-003--01-15-lowercase-create.png'], ''),
 'login-signup-password-rules-X-004': ('PASS', 'Mismatched confirmation: M04 "The passwords do not match." shown, entries kept, no /signup request.', ['login-signup-password-rules-X-004--01-mismatch.png'], ''),
 'login-signup-password-rules-X-005': ('PASS', 'Malformed email "coach3.example.test": M01 "Enter a valid email address." shown, no /signup request.', ['login-signup-password-rules-X-005--01-malformed-email.png'], ''),
 'login-signup-password-rules-X-006': ('PASS', '73-byte password: M21 "Choose a password up to 72 bytes long. Letters in other scripts use more than one byte each." shown; both fields keep all 73 characters; no /signup request, no account.', ['login-signup-password-rules-X-006--01-73-bytes.png'], ''),
 'login-signup-password-rules-X-007': ('PASS', '300-character value put in the password field: field keeps all 300 characters (no cut at 200).', ['login-signup-password-rules-X-007--01-300-pasted.png'], ''),
 'login-signup-password-rules-X-008': ('FAIL', 'Existing email (different password): service answers 422 user_already_exists and the app shows M11 "This request could not finish. Check your connection and try again. Reference: PP-..." instead of the same result as a new email (a new email signs straight in). No second account; the original password still signs in.', ['login-signup-password-rules-X-008--01-existing-email.png', 'login-signup-password-rules-X-008--02-original-password-still-works.png'], 'QA-DEF-1402'),
 'login-signup-password-rules-X-009': ('PASS', 'Same email in upper case: no second account (service 422 user_already_exists). Same misleading M11 message as X-008 (QA-DEF-1402).', ['login-signup-password-rules-X-009--01-existing-email-upper-case.png'], ''),
 'login-signup-password-rules-X-010': ('NOT APPLICABLE', 'Breached/common password check is off before launch (founder decision 5 Dec, DEBT-21: no local banned-word rule; re-enable at launch).', [], ''),
 'login-signup-password-rules-X-011': ('PASS', 'Show password reveals both fields (type password -> text) and Hide password hides them again; autocomplete hints email / new-password / new-password; paste (fill) works.', ['login-signup-password-rules-X-011--01-shown.png', 'login-signup-password-rules-X-011--02-hidden.png'], ''),
 'login-signup-password-rules-X-012': ('FAIL', 'App bypassed: POST /auth/v1/signup with a 14-character password (fictional qa-coach-q14e-bypass@example.test) returned 200 and created the account. The service does not enforce the 15-character minimum.', [], 'QA-DEF-1405'),
 'login-signup-password-rules-X-013': ('PASS', 'Sign-up screen opens (about 1 s), no page error; only console warning is the Supabase "lock option is deprecated" warning.', ['login-signup-password-rules-X-013--00-open.png', 'login-signup-password-rules-X-013--01-empty-submit.png'], ''),
 'login-signup-password-rules-X-014': ('NOT APPLICABLE', 'Pre-launch mode (DEBT-21): account created and signed in straight to academy setup; no neutral check-your-email message by design until launch.', ['login-signup-password-rules-X-014--01-new-account-b.png'], ''),
 'login-signup-password-rules-X-015': ('PASS', 'All 5 invalid TEST_DATA emails ("", coach01, coach01@, "coach 01@example.test", @example.test): M01 shown, typed values kept, zero /signup requests.', ['login-signup-password-rules-X-015--01-invalid-email.png', 'login-signup-password-rules-X-015--05-invalid-email.png'], ''),
 'login-signup-password-rules-X-018': ('PASS', "Probes in Email: ' OR '1'='1 refused with M01 (no request); <script>alert(1)</script>@example.test sent once, refused by the service, shown as inert text, no script ran (message shown is M11, see QA-DEF-1402).", ['login-signup-password-rules-X-018--01-sql-probe-email.png', 'login-signup-password-rules-X-018--02-script-probe-email.png'], ''),
 'login-signup-password-rules-X-019': ('PASS', 'Invalid passwords: empty -> "Enter your password."; 14 chars -> M03; mismatch -> M04; 73 bytes -> M21; 25 Hindi characters (75 bytes) -> M21. Values kept, zero /signup requests.', ['login-signup-password-rules-X-019--01-empty-password.png', 'login-signup-password-rules-X-019--05-hindi-25-chars-75-bytes.png'], ''),
 'login-signup-password-rules-X-023': ('FAIL', 'Known vs unknown email give different results: new email -> 200 and signed in; existing email -> 422 user_already_exists and M11. The difference reveals that an account exists (pre-launch config, but contract SU-08 unchanged).', ['login-signup-password-rules-X-023--01-existing-email-different-result.png', 'login-signup-password-rules-X-023--02-new-email-signed-in.png'], 'QA-DEF-1402'),
 'login-signup-password-rules-X-028': ('BLOCKED', 'Partial: a double tap on Create account (after reconnect) sent exactly one /signup and opened academy setup once; whether the button shows progress while sending was not observed (request finished too fast to capture).', ['login-signup-password-rules-X-028--01-double-tap-after-reconnect.png'], ''),
 'login-signup-password-rules-X-030': ('PASS', 'Offline: M11 with reference shown, email and both password fields kept, no success claimed; back online the retry created exactly one account.', ['login-signup-password-rules-X-030--01-offline.png', 'login-signup-password-rules-X-028--01-double-tap-after-reconnect.png'], ''),
 'login-signup-password-rules-X-036': ('FAIL', 'Keyboard-only: focus order is logical (Sign up as Coach, Sign up as Parent, Email, Password, Show password, Sign in, Create account, Forgot password); but Enter in the Confirm password field does not submit (0 requests). Requirement: "Enter or the keyboard Done key submits".', ['login-signup-password-rules-X-036--01-enter-does-not-submit.png'], 'QA-DEF-1401'),
 'login-signup-password-rules-V4-S-01': ('PASS', 'Weak password (14 characters) refused with M03 in the app; leaked-password part is suspended before launch (DEBT-21). Note: the service itself accepts 14 characters (QA-DEF-1405, row X-012).', ['login-signup-password-rules-V4-S-01--01-14-chars-refused.png'], ''),
 # ---- sign-in (login-signin-verification)
 'login-signin-verification-X-001': ('PASS', 'Verified coach with no academy signs in and reaches academy setup ("Your academy, your way."); with an academy, Today opens.', ['login-signin-verification-X-001--01-academy-setup-opens.png', 'login-signin-verification-X-014--01-today-opens.png'], ''),
 'login-signin-verification-X-002': ('PASS', 'Wrong password and unknown email both show M08 "Check your email and password, then try again." with a reference (PP-XD5F3O-1 / PP-IKNQ0S-1); /token 400 in both; no session; email kept, timing equal (about 3.6 s).', ['login-signin-verification-X-002--01-wrong-password.png', 'login-signin-verification-X-002--02-unknown-email.png'], ''),
 'login-signin-verification-X-003': ('NOT APPLICABLE', 'No unverified accounts exist before launch (DEBT-21: e-mail confirmation off).', [], ''),
 'login-signin-verification-X-005': ('PASS', 'Empty password: "Enter your password." (M02); no /token request.', ['login-signin-verification-X-005--01-empty-password.png'], ''),
 'login-signin-verification-X-006': ('PASS', 'Offline: M11 "This request could not finish. Check your connection and try again. Reference: PP-JI9F14-1"; email and password kept; back online the same Sign in tap opens Today.', ['login-signin-verification-X-006--01-offline.png', 'login-signin-verification-X-006--02-retry-online.png'], ''),
 'login-signin-verification-X-008': ('PASS', 'Failed requests show a reference code (PP-...-1) and no raw service text (no invalid_credentials / AuthApiError).', ['login-signin-verification-X-008--01-reference-code.png'], ''),
 'login-signin-verification-X-009': ('NOT APPLICABLE', 'No confirmation e-mails before launch (DEBT-21).', [], ''),
 'login-signin-verification-X-010': ('NOT APPLICABLE', 'No confirmation e-mails before launch (DEBT-21).', [], ''),
 'login-signin-verification-X-011': ('NOT APPLICABLE', 'No confirmation links before launch (DEBT-21).', [], ''),
 'login-signin-verification-X-012': ('NOT APPLICABLE', 'No confirmation links before launch (DEBT-21).', [], ''),
 'login-signin-verification-X-013': ('PASS', 'Sign-in screen visible in 0.97 s after navigation, no page errors, no failed requests.', ['login-signin-verification-X-013--01-open.png'], ''),
 'login-signin-verification-X-014': ('PASS', 'Valid sign-in opens Today (1.4-2.4 s typical; one run 18.5 s when DEV reads were slow, see RUN_LOG).', ['login-signin-verification-X-014--01-today-opens.png'], ''),
 'login-signin-verification-X-015': ('BLOCKED', 'Partial: "not-an-email" -> M01, no request, values kept; an upper-case email with spaces signs in (trimmed, case-insensitive). The other TEST_DATA invalid values were run on sign-up only, not on sign-in.', ['login-signin-verification-X-015--01-malformed-email.png', 'login-signin-verification-X-015--02-email-with-spaces.png'], ''),
 'login-signin-verification-X-035': ('FAIL', 'Keyboard-only sign-in: focus order logical and Enter on the focused Sign in button works, but Enter in the Password (or Email) field does nothing: 0 /token requests, coach stays on sign-in.', ['login-signin-verification-X-035--01-enter-in-password-no-submit.png', 'login-signin-verification-X-035--02-still-on-sign-in.png'], 'QA-DEF-1401'),
 'login-signin-verification-V4-S-02': ('NOT APPLICABLE', 'Unconfirmed-account message and 60 s resend do not apply before launch (DEBT-21: confirmation off).', [], ''),
 # ---- academy onboarding
 'core-academy-onboarding-X-001': ('PASS', 'New coach without academy sees "Your academy, your way." setup (390 and 1280); no page errors.', ['core-academy-onboarding-X-001--01-setup-1280.png'], ''),
 'core-academy-onboarding-X-002': ('PASS', 'Create my workspace: one create_academy call, Today opens with "QA-q14a-Academy · Owner"; screen states INR and Asia/Kolkata.', ['core-academy-onboarding-X-002--01-after-create.png'], ''),
 'core-academy-onboarding-X-004': ('FAIL', 'Academy name of 101 characters: field silently keeps 100 (maxLength) and the academy is saved with 100 characters; TEST_DATA expects a plain rejection and nothing saved.', ['core-academy-onboarding-X-004--01-101-chars-saved-as-100.png'], 'QA-DEF-1408'),
 'core-academy-onboarding-X-016': ('PASS', 'Double tap on Create my workspace: exactly one create_academy request, one academy.', ['core-academy-onboarding-X-016--01-double-tap-one-create.png'], ''),
 # ---- Today / nav
 'coach-v3-nav-today-SC-001': ('PASS', 'Owner sees tabs Today, Schedule, Post, Students, Fees in that order (390x844).', ['coach-v3-nav-today-SC-001--01-five-tabs.png'], ''),
 'coach-v3-nav-today-SC-006': ('PASS', 'Profile and verification and Listing are menu rows, not tabs.', ['coach-v3-nav-today-SC-006--01-menu-profile-listing.png'], ''),
 'coach-v3-nav-today-SC-007': ('PASS', 'Messages slot on Today ("Messages · No new messages from families.").', ['coach-v3-nav-today-SC-007--01-messages-slot.png'], ''),
 'coach-v3-nav-today-SC-012': ('PASS', 'Next-class hero "Next class · Sun 6 Dec 16:00 · QA Clay Juniors · Open" and Today\'s classes list shown with real data.', ['coach-v3-nav-today-SC-012--01-next-class-hero.png'], ''),
 'coach-v3-nav-today-SC-018': ('PASS', 'No messages: honest empty state "No new messages from families."', ['coach-v3-nav-today-SC-018--01-messages-empty-state.png'], ''),
 'coach-v3-topbar-today-tiles-Q7-006': ('FAIL', 'axe on Today (390): serious label-content-name-mismatch on 4 controls (the three tiles, e.g. visible "No data Fees collected" vs name "Fees collected: No data. Open definition", and the families row). Screen reader and 200% text not run.', ['coach-v3-topbar-today-tiles-Q7-006--01-axe-tiles.png'], 'QA-DEF-504'),
 # ---- classes, schedule, attendance
 'core-classes-attendance-X-001': ('PASS', 'Schedule opens with day strip, weekly rhythm and the day\'s classes; no page errors.', ['core-classes-attendance-X-001--01-open.png'], ''),
 'core-classes-attendance-X-002': ('PASS', 'Class created (quick start), attendance marked P/L/A/E and saved: one save_class_attendance_checked 200, "Present: 1 · Late: 1 · Absent: 1 · Excused: 1", 4/4 marked.', ['core-classes-attendance-X-002--01-saved-all-four.png'], ''),
 'core-classes-attendance-X-012': ('PASS', 'Location "<img src=x onerror=alert(1)> Studio 1" saved and shown as plain text in Schedule; no dialog fired, no layout break.', ['core-classes-attendance-X-012--01-schedule-tue-probe-inert.png'], ''),
 'core-classes-attendance-X-016': ('PASS', 'After reload and a fresh sign-in in a new browser context, the class shows the same saved marks (4/4, Ria absent).', ['core-classes-attendance-X-016--01-after-reload.png'], ''),
 'core-classes-attendance-X-018': ('PASS', 'Double tap on Save class created exactly one class (one save_class_session).', ['core-classes-attendance-X-018--01-double-tap-save-class.png'], ''),
 'core-classes-attendance-X-020': ('PASS', 'Offline attendance save: "Not saved. You are offline. Your marks are kept as an unsent draft.", zero writes; after reconnect no silent send; deliberate save wrote once.', ['core-classes-attendance-X-020--01-offline-save.png', 'core-classes-attendance-X-020--02-saved-once-after-reconnect.png'], ''),
 'core-classes-attendance-X-029': ('FAIL', 'axe on Schedule: serious color-contrast (white "Completed" pill on mint, 1.48:1) and label-content-name-mismatch (batch row). Screen reader not available in sandbox.', ['core-classes-attendance-X-029--01-axe-schedule.png'], 'QA-DEF-1404'),
 'core-classes-attendance-X-037': ('PASS', 'End before start and end equal to start both refused: "Class end must be after its start."; nothing saved.', ['core-classes-attendance-X-037--01-end-before-start.png', 'core-classes-attendance-X-037--02-zero-length.png'], ''),
 'core-classes-attendance-X-038': ('PASS', 'New class opens with nobody marked ("0/4 marked", no radio checked).', ['core-classes-attendance-X-038--01-none-premarked.png'], ''),
 'core-classes-attendance-X-040': ('PASS', 'Marked 3, went offline, saved (refused, draft kept), reloaded online: "Unsent attendance draft restored from this device. Review and save to your class." with the 3 marks; one save only after a deliberate tap.', ['core-classes-attendance-X-040--01-draft-after-reload.png'], ''),
 'core-classes-attendance-V4-S-17': ('BLOCKED', 'Partial: none pre-marked (0/4); saving with nothing marked and with 2 of 4 marked saved nothing and named the unmarked children ("Not marked: Ria, Vihaan."); full save once. Not executed: roster change during marking (needs a second device adding a child) and saving the same class twice.', ['core-classes-attendance-V4-S-17--01-open-none-premarked.png', 'core-classes-attendance-V4-S-17--03-save-two-of-four.png'], ''),
 'coach-w1-voice-feedback-V4-S-19': ('PASS', 'Offline at save: nothing saved, exact message "Not saved. You are offline. Your marks are kept as an unsent draft.", marks stay, no success text; draft survives reload; no silent send on reconnect; deliberate save once then success.', ['coach-w1-voice-feedback-V4-S-19--01-offline-save.png', 'coach-w1-voice-feedback-V4-S-19--02-saved-after-reconnect.png'], ''),
 'coach-v3-schedule-post-Q7-009': ('FAIL', 'axe: "Completed" status pill white on #aedfc8 at 8.3 pt = 1.48:1 (needs 4.5:1). Screen reader and 200% text not run.', ['coach-v3-schedule-post-Q7-009--01-completed-pill-contrast.png'], 'QA-DEF-1404'),
 'coach-v3-schedule-post-Q7-010': ('PASS', 'Schedule and Post at 390x844 and 1280x800: no horizontal scroll, main actions reachable.', ['coach-v3-schedule-post-Q7-010--01-390.png', 'coach-v3-schedule-post-Q7-010--02-1280.png'], ''),
 'coach-v3-schedule-post-Q7-014': ('FAIL', 'Wording issues: "1 items need you"; class form labels say "YYYY-MM-DD" and "HH:MM, 24 hour" while the pickers show 12/06/2026 and 04:00 PM; repeat preview "Skipped: 2026-12-22 (holiday, Marked as a holiday.)" omits the holiday name; menu shows "Not built yet".', ['coach-v3-schedule-post-Q7-014--01-1-items.png', 'EXP-schedule--add-class-form.png'], 'QA-DEF-1407'),
 # ---- repeating classes
 'repeating-classes-V4-S-15': ('PASS', 'Rule Tue 2026-12-08 17:00-18:00, 4 weeks, holiday 2026-12-22: preview "2 classes will be created" 12-15 and 12-29, skips 12-08 (already scheduled) and 12-22 (holiday); Preview wrote nothing; changing End time hid Create; Create (double tap) saved 2 classes once; preview again: "No classes to create", all 4 skipped. Not executed: offline existing-class check (N5).', ['repeating-classes-V4-S-15--05-preview.png', 'repeating-classes-V4-S-15--06-rule-changed-after-preview.png', 'repeating-classes-V4-S-15--07-created-double-tap.png', 'repeating-classes-V4-S-15--08-retry-nothing-new.png'], ''),
 'repeating-classes-SC-004': ('BLOCKED', 'Partial: weeks 0, 53, 2.5 and -1 refused with "Choose between 1 and 12 weeks.", nothing written. No-batch, bad date/time, end-before-start and room-length variants not executed on the repeat form.', ['repeating-classes-SC-004--01-weeks-invalid.png'], ''),
 'repeating-classes-SC-007': ('PASS', 'Double tap on "Create 2 classes": exactly 2 save_class_session calls, one per date.', ['repeating-classes-SC-007--01-double-tap-creates-once.png'], ''),
 'repeating-classes-SC-010': ('PASS', 'All dates skipped: "No classes to create" with each skip reason; no Create button.', ['repeating-classes-SC-010--01-all-skipped-no-create.png'], ''),
 'repeating-classes-SC-011': ('PASS', 'Whole journey on the preview with parentplus-dev: preview, create, classes appear in Schedule (Tue 15 Dec), retry creates nothing.', ['repeating-classes-SC-011--01-preview-on-hosted.png'], ''),
 # ---- quick start, My Week (traced S-03, S-16)
 'coach-w4-business-SC-018': ('PASS', 'Quick start on Today (class "QA Clay Juniors", 17:00, 4 first names), Create tapped twice: one batch, 4 students, one class (one POST batches, 4 save_student_profile, 1 save_class_session).', ['coach-w4-business-SC-018--04-one-batch-one-class.png'], ''),
 'coach-w4-business-SC-017': ('BLOCKED', 'No control in the app to add a private lesson ("Add your own slot" from v4 My Week is not shown), so the S-16 Given cannot be set up by a coach. Observed: two overlapping classes of the same academy (Tue 17:00-18:00 and 17:30-18:30) show no clash note (same-academy overlaps are excluded by design).', ['coach-w4-business-SC-017--01-my-week.png'], 'QA-DEF-1403'),
 # ---- one-minute class, media
 'coach-spotlight-V4-S-18': ('BLOCKED', 'Partial: Today "Run one-minute class" opens attendance then topics and "Notice today"; only present/late children offered (absent Ria and excused Vihaan never offered); fewer than 3 present gives exactly those 2; a group text naming Aarav is refused ("This update seems to name a child..."); flow took 6 s + 3.4 s. Not executed: ranking of >3 present children by last-noticed date (needs seeded note history). Preview has no share step (QA-DEF-1410).', ['coach-spotlight-V4-S-18--01-step1.png', 'coach-spotlight-V4-S-18--03-topics-notices-tapped.png', 'coach-spotlight-V4-S-18--05-group-text-names-child.png', 'coach-spotlight-V4-S-18--06-group-preview.png'], 'QA-DEF-1410'),
 'core-class-media-V4-S-26': ('PASS', 'No consent recorded: "Choose consented class photo" disabled. Consent recorded for Aarav only, Aarav + Kiara (no consent) selected as pictured: still disabled ("Select students with photo permission to enable photos."). Aarav only: photo saved privately ("Class media saved privately. It has not been sent to parents.").', ['core-class-media-V4-S-26--01-media-panel.png', 'core-class-media-V4-S-26--03-child-without-consent-selected.png', 'core-class-media-V4-S-26--04-consented-photo-added.png'], ''),
 # ---- voice feedback
 'coach-w1-voice-feedback-V4-S-20': ('BLOCKED', 'parentplus-dev runs VOICE_FAKE_TRANSCRIBER (DEBT-20): every recording becomes the same fixed sentence with no child name, so the P-1 four-child split cannot be produced. Verified on the real path: record (fake mic) -> upload -> voice-draft (5-7.5 s) -> review; assigning to Ria and Send (double tap) saved one observation, queued one parent update, finish_voice_draft once; "Approved. The audio was deleted. Nothing went to WhatsApp." and "Held until they connect".', ['coach-w1-voice-feedback-V4-S-20--03-recorder.png', 'coach-w1-voice-feedback-V4-S-20--05-drafts.png', 'coach-w1-voice-feedback-V4-S-20--07-after-approve.png'], ''),
 'coach-w1-voice-feedback-V4-S-21': ('BLOCKED', 'Shared first name sample cannot be produced with the fixed fake transcript (DEBT-20). Observed: with an unassigned item, Send is disabled and nothing is saved.', ['coach-w1-voice-feedback-V4-S-21--01-approve-blocked-unassigned.png'], ''),
 'coach-w1-voice-feedback-V4-S-22': ('BLOCKED', 'P-3 (Chhotu) cannot be spoken to the fake transcriber (DEBT-20). Observed: the fixed no-name sentence goes to "Needs assigning" with "No name on this roster. Not guessed."', ['coach-w1-voice-feedback-V4-S-22--01-unknown-not-guessed.png'], ''),
 'coach-w1-voice-feedback-V4-S-23': ('PASS', 'Note edited to "Ria made a bowl, unlike Aarav who found it hard." and possessive "Ria borrowed Aarav’s brush.": Send refused with "Remove Aarav from Ria’s note. Nicknames are not detected, so please check."; zero writes.', ['coach-w1-voice-feedback-V4-S-23--01-cross-child-send.png', 'coach-w1-voice-feedback-V4-S-23--02-possessive.png'], ''),
 'coach-w1-voice-feedback-V4-S-24': ('BLOCKED', 'Transcription failure/timeout cannot be forced on the hosted fake transcriber. N5 offline executed: stop while offline -> "You are offline. The recording is kept on this phone and waits to send. Nothing is marked as sent." + Try again; nothing sent; online Try again uploaded the same recording once and made the draft; Discard deleted it.', ['coach-w1-voice-feedback-V4-S-24--01-offline-at-stop.png', 'coach-w1-voice-feedback-V4-S-24--02-after-reconnect.png'], ''),
 'coach-w1-voice-feedback-V4-S-25': ('PASS', 'Recording ran to "171s of 180s"; at about 185 s it had stopped by itself ("Recording saved. Making a draft...", no Stop button), uploaded once and produced a draft.', ['coach-w1-voice-feedback-V4-S-25--01-at-171s.png', 'coach-w1-voice-feedback-V4-S-25--02-at-185s.png', 'coach-w1-voice-feedback-V4-S-25--03-after-cap.png'], ''),
 'coach-w1-voice-feedback-SC-030': ('PASS', 'Discard all: discard_voice_note + voice-retention only, "The audio was deleted. Recording and draft discarded.", zero observations; offline draft failure keeps the recording and sends nothing.', ['coach-w1-voice-feedback-SC-030--01-discarded.png', 'coach-w1-voice-feedback-SC-030--02-offline-recording-kept.png'], ''),
 'coach-w1-voice-feedback-SC-035': ('BLOCKED', 'The fixed fake transcript yields only one unassigned note, so the "both notes sent" case cannot be produced (DEBT-20). One-note variant: assigned to Ria and sent, one observation, finish ok.', ['coach-w1-voice-feedback-V4-S-20--06-assigned-ria.png'], ''),
 'coach-w1-voice-feedback-Q7-006': ('PASS', 'Network off at stop: clear offline message with Try again, nothing half-saved, no blank screen; retry works online.', ['coach-w1-voice-feedback-Q7-006--01-offline-retry.png'], ''),
 'coach-w1-voice-feedback-Q7-008': ('FAIL', 'axe on Speak feedback: serious color-contrast on the native "Upload a recording" file input (black on #0c1722, 1.16:1); target under 24 px. Screen reader and 200% text not run.', ['coach-w1-voice-feedback-Q7-008--01-contrast-file-input.png'], 'QA-DEF-1404'),
 'coach-w1-voice-feedback-Q7-009': ('PASS', 'Speak feedback at 390x844 and 1280x800: no horizontal scroll; Start recording and Type instead reachable.', ['coach-w1-voice-feedback-Q7-009--01-390.png', 'coach-w1-voice-feedback-Q7-009--02-1280.png'], ''),
}

# One remark per touched row (category, remark, suggestion, impact, effort, evidence file).
ROW_REMARK = {
 'login-signup-password-rules-X-013': ('Usability and flow', 'Show password is a full-width button between the fields and the primary action; it competes with "Sign in" and adds a tall row.', 'Use an eye icon inside the password field (standard mobile pattern).', 'Medium', 'Small', 'EXP-signup--01.png'),
 'login-signup-password-rules-X-002': ('Content and wording', 'Every validation message is shown twice: in a toast "! Action needs attention" at the top and again under the form.', 'Show the message once, next to the field it is about.', 'Low', 'Small', 'login-signup-password-rules-X-002--01-14-chars.png'),
 'login-signup-password-rules-X-008': ('Trust, privacy and safety', 'An existing email gets "Check your connection" - wrong cause, and it differs from a new email, so it tells a stranger the address has an account.', 'Map user_already_exists to the same neutral result as a new sign-up (M07 style) and never to M11.', 'High', 'Small', 'login-signup-password-rules-X-008--01-existing-email.png'),
 'login-signup-password-rules-X-001': ('Content and wording', 'Sign-up subtitle still says "Verify your email before setting up your academy." although verification is off before launch.', 'Hide the sentence while DEBT-21 is open, restore it at launch.', 'Medium', 'Small', 'login-signup-password-rules-X-013--00-open.png'),
 'login-signin-verification-X-013': ('Usability and flow', 'The sign-in screen opens with two big pills "Sign up as a Coach / Sign up as a Parent" above "Welcome back." - a returning user reads it as a sign-up page; the dev line "Development preview only. No signed-in records are loaded." is shown to testers.', 'Use "Coach / Parent" as a role switch and move sign-up to the "Create an account" link; hide the dev line.', 'Medium', 'Small', 'login-signin-verification-X-013--01-open.png'),
 'login-signin-verification-X-001': ('Visual and prototype parity', 'The "Signed in · Opening your workspace..." toast stays over the header after the workspace is open (QA-DEF-1102 still reproduces).', 'Auto-dismiss the toast when the workspace has loaded.', 'Low', 'Small', 'login-signin-verification-X-001--01-academy-setup-opens.png'),
 'login-signin-verification-X-035': ('Accessibility', 'Enter in the password field does nothing; keyboard and hardware-keyboard users must Tab to the button.', 'Add onSubmitEditing (Enter/Done submits) to the email and password fields.', 'Medium', 'Small', 'login-signin-verification-X-035--01-enter-in-password-no-submit.png'),
 'core-academy-onboarding-X-002': ('Content and wording', 'Setup says "You can add students and batches in the next module." - "module" is internal jargon.', 'Say "next" or "on the next screen".', 'Low', 'Small', 'EXP-landing--01.png'),
 'core-academy-onboarding-X-004': ('Usability and flow', 'Long academy names are silently cut at 100 characters and then ellipsised in the header with "· Owner" pushed to a second line.', 'Show a counter and a plain message at 100; keep role on the same line.', 'Low', 'Small', 'core-academy-onboarding-X-004--01-101-chars-saved-as-100.png'),
 'coach-v3-nav-today-SC-012': ('Visual and prototype parity', 'Next-class hero, Run one-minute class and Speak feedback match the v4 Today order; the Attendance tile shows "No data" right after a full attendance save (it counts only classes already started), which reads as a bug to a coach.', 'Show "Waiting for today\'s classes" or count saved marks of today.', 'Medium', 'Small', 'coach-v3-nav-today-SC-012--01-next-class-hero.png'),
 'coach-v3-nav-today-SC-001': ('Performance and reliability', 'QA-DEF-201 no longer reproduces: one "My week" card that loads ("No classes this week." / the week list).', 'Keep the pinned regression test.', 'Low', 'Small', 'coach-v3-nav-today-SC-001--01-five-tabs.png'),
 'coach-v3-nav-today-SC-006': ('Content and wording', 'Menu shows "Activity history - Not built yet" to coaches.', 'Hide rows that are not built.', 'Low', 'Small', 'coach-v3-nav-today-SC-006--01-menu-profile-listing.png'),
 'core-classes-attendance-X-002': ('Visual and prototype parity', 'Attendance chips are lower-case "present/late/absent/excused" with no per-child "Not marked" pill and the Save button has no count; v4 shows "Ria Not marked", capitalised chips and "Save attendance (0/8)".', 'Follow v4: Not marked pill, capitalised labels, count in the Save button.', 'Medium', 'Small', 'core-classes-attendance-X-002--01-saved-all-four.png'),
 'core-classes-attendance-V4-S-17': ('Trust, privacy and safety', 'Attendance for a class 9 hours in the future could be saved; the class then shows "Completed" and the children get attendance percentages from a class that has not happened.', 'Allow marking only from class start (or ask "Class has not started - save anyway?") and keep status Scheduled until the end time.', 'High', 'Medium', 'core-classes-attendance-V4-S-17--03-save-two-of-four.png'),
 'core-classes-attendance-X-018': ('Usability and flow', '"Add a class" opens with batch, today, 16:00-17:00 prefilled, so one accidental tap on Save class creates a real class with no location.', 'Leave time empty or ask for confirmation of the prefilled slot.', 'Medium', 'Small', 'EXP-schedule--add-class-defaults-one-tap.png'),
 'core-classes-attendance-X-037': ('Content and wording', 'Field labels say "YYYY-MM-DD" and "HH:MM, 24 hour" but the native pickers show 12/06/2026 and 04:00 PM.', 'Drop the format hints from labels when a picker is used.', 'Low', 'Small', 'EXP-schedule--add-class-form.png'),
 'core-classes-attendance-X-001': ('Usability and flow', 'Each class card shows four full-width pills with long labels ("Remind families about QA Clay Juniors at 16:00"); the card becomes very tall and the pill touches the card edge at 390 px.', 'Short visible labels (Attendance, Edit, Remind, Cancel) with the full text kept as accessibility labels; v4 uses compact chips.', 'Medium', 'Small', 'core-classes-attendance-X-001--01-open.png'),
 'core-classes-attendance-X-012': ('Trust, privacy and safety', 'Two classes of the same batch at overlapping times (17:00-18:00 and 17:30-18:30) were saved without any warning.', 'Warn on overlap within the same batch before saving.', 'Medium', 'Small', 'EXP-schedule--overlap-same-batch.png'),
 'repeating-classes-V4-S-15': ('Accessibility', 'The four repeat inputs (first date, start, end, weeks) have no visible labels once filled; only the values show.', 'Add visible labels above each field.', 'Medium', 'Small', 'repeating-classes-V4-S-15--05-preview.png'),
 'repeating-classes-SC-010': ('Content and wording', 'Skip reason reads "holiday, Marked as a holiday." instead of the holiday name ("QA Holiday").', 'Show "holiday: QA Holiday".', 'Low', 'Small', 'repeating-classes-SC-010--01-all-skipped-no-create.png'),
 'coach-spotlight-V4-S-18': ('Usability and flow', 'After Preview update there is no Share or Send button; the group update cannot leave this screen. When every present child was already noticed today the card says "No one to notice today." which sounds like nobody came.', 'Add "Share in app" after preview; say "Everyone here was noticed today."', 'High', 'Small', 'coach-spotlight-V4-S-18--06-group-preview.png'),
 'core-class-media-V4-S-26': ('Content and wording', 'Saved item reads "photo · 0.0 MB · Aarav" and needs a separate "Prepare private preview" tap; the consent card is long but clear.', 'Show KB for small files and a thumbnail by default.', 'Low', 'Small', 'core-class-media-V4-S-26--04-consented-photo-added.png'),
 'coach-w1-voice-feedback-V4-S-20': ('Usability and flow', 'Today "Speak feedback" opens the Post form, where the coach must choose the batch (even with one batch) and tap Speak feedback again before recording; v4 starts recording in one tap.', 'Preselect the only/next batch and open the recorder directly.', 'High', 'Small', 'coach-w1-voice-feedback-V4-S-20--02-batch-chosen.png'),
 'coach-w1-voice-feedback-V4-S-22': ('Content and wording', 'Header says "Needs assigning (2)" and the hint "Assign or discard 2 unassigned items first" while only one card is shown (it counts sentences).', 'Count cards, or say "2 sentences".', 'Medium', 'Small', 'coach-w1-voice-feedback-V4-S-22--01-unknown-not-guessed.png'),
 'coach-w1-voice-feedback-V4-S-23': ('Trust, privacy and safety', 'Cross-child mention, including the possessive, is refused before anything is saved; message matches v4 exactly.', 'No change.', 'Low', 'Small', 'coach-w1-voice-feedback-V4-S-23--01-cross-child-send.png'),
 'coach-w1-voice-feedback-V4-S-24': ('Visual and prototype parity', 'Offline state shows both "kept on this phone and waits to send" and "The recording could not be saved. Try again." plus a raw browser "Choose File / No file chosen" control.', 'One message; hide the native file input behind a styled "Upload a recording" button.', 'Medium', 'Small', 'coach-w1-voice-feedback-V4-S-24--01-offline-at-stop.png'),
 'coach-w1-voice-feedback-V4-S-25': ('Performance and reliability', 'Auto-stop at 180 s works; the draft then takes 5-7.5 s (voice-draft function) with only "Making a draft..." text.', 'Show a progress indicator and expected wait.', 'Low', 'Small', 'coach-w1-voice-feedback-V4-S-25--03-after-cap.png'),
 'coach-w1-voice-feedback-SC-030': ('Usability and flow', 'After an emptied note, Approve is disabled but the hint still says "Send 1 note to parents when you approve." with no reason.', 'Say "Write a note or skip this child."', 'Medium', 'Small', 'coach-w1-voice-feedback-V4-S-20--08-empty-note-send.png'),
}

# Layer-2 review per screen: category -> (remark, suggestion, impact, effort, evidence) or None = no issue found.
CATS = ['Usability and flow', 'Visual and prototype parity', 'Content and wording', 'Accessibility', 'Performance and reliability', 'Trust, privacy and safety']
SCREENS = [
 ('login-signin-verification-X-013', 'Sign in', 'EXP-signin--01.png', {
   'Usability and flow': ('Top pills say "Sign up as a Coach / Sign up as a Parent" on the sign-in page; Show password is a full-width button.', 'Role switch "Coach / Parent"; eye icon inside the password field.', 'Medium', 'Small'),
   'Visual and prototype parity': ('v4 sign-in has no role pills and no "Explore interface preview" block; app adds both.', 'Match v4 or hide the preview block outside QA.', 'Low', 'Small'),
   'Content and wording': ('"Development preview only. No signed-in records are loaded." is confusing next to a real sign-in.', 'Hide on previews used by founders.', 'Low', 'Small'),
   'Accessibility': ('Enter in Email/Password does not submit (QA-DEF-1401); focus order otherwise logical and visible.', 'Enter submits.', 'Medium', 'Small'),
   'Performance and reliability': None,
   'Trust, privacy and safety': ('Wrong password and unknown email give the same M08 with reference and same timing.', 'No change.', 'Low', 'Small')}),
 ('login-signup-password-rules-X-013', 'Sign up', 'EXP-signup--01.png', {
   'Usability and flow': ('Errors appear twice (toast + inline).', 'Inline only.', 'Low', 'Small'),
   'Visual and prototype parity': ('v4 step 2 shows a "Check your email" panel; app signs straight in (pre-launch DEBT-21).', 'Restore at launch (DEBT-21).', 'Low', 'Small'),
   'Content and wording': ('"Verify your email before setting up your academy." is false before launch.', 'Hide until launch.', 'Medium', 'Small'),
   'Accessibility': ('Enter in Confirm password does not submit (QA-DEF-1401).', 'Enter submits.', 'Medium', 'Small'),
   'Performance and reliability': None,
   'Trust, privacy and safety': ('Existing email shows "check your connection" and differs from a new email (enumeration, QA-DEF-1402); service accepts 14-character passwords (QA-DEF-1405).', 'Neutral M07-style result; set Auth minimum length 15.', 'High', 'Small')}),
 ('core-academy-onboarding-X-001', 'Academy setup', 'EXP-landing--01.png', {
   'Usability and flow': None,
   'Visual and prototype parity': ('v4 shows "Time zone Asia/Kolkata · Currency INR" under the title; app shows "Starting with INR and Asia/Kolkata." under the fields - acceptable.', 'None needed.', 'Low', 'Small'),
   'Content and wording': ('"in the next module" is jargon.', 'Say "next".', 'Low', 'Small'),
   'Accessibility': None,
   'Performance and reliability': ('Toast "Signed in · Opening your workspace..." stays on top of the setup form.', 'Dismiss when the screen is ready.', 'Low', 'Small'),
   'Trust, privacy and safety': ('Name and academy probe text stored as plain text; 101-character name silently cut (QA-DEF-1408).', 'Plain message at 100.', 'Low', 'Small')}),
 ('coach-v3-nav-today-SC-012', 'Today', 'EXP-today--390.png', {
   'Usability and flow': ('Today is a very long scroll (tiles, one-minute class, speak, My week, Needs you, Messages, Quick start, Follow-ups, Announce, I cannot teach today, Today\'s classes, Parent connections, Teaching workspace, Set up batch).', 'Collapse set-up cards once done; keep v4 order and length.', 'Medium', 'Medium'),
   'Visual and prototype parity': ('Top block now matches v4 (Next class hero, Run one-minute class, Speak feedback); duplicate My week fixed.', 'No change.', 'Low', 'Small'),
   'Content and wording': ('Attendance tile says "No data" right after saving today\'s attendance.', 'Explain the 30-day/started-classes rule on the tile.', 'Medium', 'Small'),
   'Accessibility': ('axe serious label-content-name-mismatch on the 3 tiles and families row (QA-DEF-504 still reproduces).', 'Start accessible names with the visible text.', 'Medium', 'Small'),
   'Performance and reliability': ('Reads usually 0.3-0.5 s; at 03:47-03:52 UTC DEV reads took 11-15 s and sign-in 18.5 s, with no loading hint on the bell ("Checking what needs you").', 'Show skeletons; investigate DEV latency.', 'Medium', 'Medium'),
   'Trust, privacy and safety': ('Needs you "2 voice note drafts to review" opens the Post form, not the drafts (QA-DEF-1409).', 'Open the pending draft review.', 'Medium', 'Small')}),
 ('core-classes-attendance-X-001', 'Schedule', 'EXP-schedule--390.png', {
   'Usability and flow': ('Re-tapping the Schedule tab while on the class form does not return to the list.', 'Tab re-tap pops to the tab root.', 'Medium', 'Small'),
   'Visual and prototype parity': ('Four full-width action pills per class instead of v4 compact chips.', 'Compact chips.', 'Medium', 'Small'),
   'Content and wording': ('Status "Completed" for a class that starts later today.', 'Keep "Scheduled" until the end time.', 'Medium', 'Small'),
   'Accessibility': ('"Completed" pill contrast 1.48:1 (QA-DEF-1404).', 'Dark text on mint.', 'Medium', 'Small'),
   'Performance and reliability': None,
   'Trust, privacy and safety': ('Overlapping classes of the same batch saved without a warning.', 'Warn before saving.', 'Medium', 'Small')}),
 ('core-classes-attendance-X-018', 'Class details (add class)', 'EXP-schedule--add-class-form.png', {
   'Usability and flow': ('Prefilled batch/date/16:00-17:00 means one tap creates a class.', 'Empty time or confirm.', 'Medium', 'Small'),
   'Visual and prototype parity': None,
   'Content and wording': ('Format hints contradict the native pickers.', 'Remove hints.', 'Low', 'Small'),
   'Accessibility': None,
   'Performance and reliability': ('Double tap saves once.', 'No change.', 'Low', 'Small'),
   'Trust, privacy and safety': ('Location probe text shown as plain text.', 'No change.', 'Low', 'Small')}),
 ('repeating-classes-V4-S-15', 'Repeating schedule', 'repeating-classes-V4-S-15--05-preview.png', {
   'Usability and flow': ('Preview-first flow is clear; Create is hidden after a rule change.', 'No change.', 'Low', 'Small'),
   'Visual and prototype parity': ('v4 copy "Preview first. Retrying creates no duplicates." not shown; "<n> classes to create" wording differs ("2 classes will be created").', 'Align copy with v4.', 'Low', 'Small'),
   'Content and wording': ('Holiday skip omits the holiday name.', 'Show the name.', 'Low', 'Small'),
   'Accessibility': ('Inputs have no visible labels once filled.', 'Visible labels.', 'Medium', 'Small'),
   'Performance and reliability': None,
   'Trust, privacy and safety': None}),
 ('repeating-classes-SC-010', 'Holidays', 'EXP-schedule--390.png', {
   'Usability and flow': ('One screen mixes "Mark this day as a holiday" (cancels classes, tells families) and "Your holidays" (cancels nothing) - easy to pick the wrong one.', 'Separate the two with clear titles or one guided choice.', 'High', 'Small'),
   'Visual and prototype parity': None,
   'Content and wording': None,
   'Accessibility': None,
   'Performance and reliability': ('Add and remove holiday each one call, confirmed with "Holiday added." / "Removed QA Holiday."', 'No change.', 'Low', 'Small'),
   'Trust, privacy and safety': None}),
 ('core-classes-attendance-X-002', 'Attendance', 'core-classes-attendance-X-002--01-saved-all-four.png', {
   'Usability and flow': ('Clear: unmarked names listed, unsent device draft shown, correction with reason.', 'No change.', 'Low', 'Small'),
   'Visual and prototype parity': ('No "Not marked" pill, lower-case chips, no count in Save.', 'Follow v4.', 'Medium', 'Small'),
   'Content and wording': None,
   'Accessibility': ('Status chips are role=radio without a radiogroup per child.', 'Wrap each child\'s chips in a radiogroup named with the child.', 'Low', 'Small'),
   'Performance and reliability': ('Save 0.5 s; offline keeps draft and restores after reload.', 'No change.', 'Low', 'Small'),
   'Trust, privacy and safety': ('Future class can be marked and becomes "Completed".', 'Guard by start time.', 'High', 'Medium')}),
 ('coach-spotlight-V4-S-18', 'One-minute class close', 'coach-spotlight-V4-S-18--06-group-preview.png', {
   'Usability and flow': ('No share step after Preview update (QA-DEF-1410).', 'Add "Share in app".', 'High', 'Small'),
   'Visual and prototype parity': ('v4 numbered steps "1. Attendance, 2. Today we did, 3. Notice, 4. Check" are not shown; the kit is appended under attendance.', 'Show the 4-step header.', 'Medium', 'Medium'),
   'Content and wording': ('"No one to notice today." when everyone was already noticed.', '"Everyone here was noticed today."', 'Medium', 'Small'),
   'Accessibility': None,
   'Performance and reliability': ('Topics to preview in 3.4 s; well inside 60 s.', 'No change.', 'Low', 'Small'),
   'Trust, privacy and safety': ('Group text naming a child is refused; absent/excused never offered.', 'No change.', 'Low', 'Small')}),
 ('core-class-media-V4-S-26', 'Class media and consent', 'core-class-media-V4-S-26--01-media-panel.png', {
   'Usability and flow': ('Consent capture is long (student, guardian, evidence, 4 checkboxes) inside the attendance screen.', 'Move consent to the child profile; keep only "who appears" here.', 'Medium', 'Medium'),
   'Visual and prototype parity': None,
   'Content and wording': None,
   'Accessibility': None,
   'Performance and reliability': ('Upload of a small photo about 1 s.', 'No change.', 'Low', 'Small'),
   'Trust, privacy and safety': ('Photo blocked until every pictured child has photo consent; saved privately, not sent.', 'No change.', 'Low', 'Small')}),
 ('coach-w1-voice-feedback-V4-S-20', 'Speak feedback (recorder)', 'EXP-speak--390.png', {
   'Usability and flow': ('Two extra steps (choose batch, Speak feedback again) before recording.', 'Open recorder directly.', 'High', 'Small'),
   'Visual and prototype parity': ('v4 offers 40/90/180 s length chips and a sample transcript; app has Start/Stop and an "x s of 180s" counter (fine for real use).', 'No change.', 'Low', 'Small'),
   'Content and wording': ('Retention sentence is clear: "Audio is deleted when you approve or discard, and within 24 hours."', 'No change.', 'Low', 'Small'),
   'Accessibility': ('Native file input 1.16:1 contrast and under 24 px (QA-DEF-1404).', 'Styled button.', 'Medium', 'Small'),
   'Performance and reliability': ('voice-draft 5-7.5 s; notify-batch 4.2 s on approve.', 'Progress indicator.', 'Low', 'Small'),
   'Trust, privacy and safety': None}),
 ('coach-w1-voice-feedback-V4-S-22', 'Voice review and approve', 'coach-w1-voice-feedback-V4-S-20--05-drafts.png', {
   'Usability and flow': ('Disabled Approve has no reason when a note is empty.', 'Say why.', 'Medium', 'Small'),
   'Visual and prototype parity': ('Matches v4 sections (Needs assigning, Notes by child, Group note, Not mentioned today, Approve and send in app, Discard all).', 'No change.', 'Low', 'Small'),
   'Content and wording': ('"Needs assigning (2)" counts sentences, one card shown.', 'Count cards.', 'Medium', 'Small'),
   'Accessibility': None,
   'Performance and reliability': ('Double tap on Send published once.', 'No change.', 'Low', 'Small'),
   'Trust, privacy and safety': ('"Held until they connect" and "Nothing went to WhatsApp" are explicit.', 'No change.', 'Low', 'Small')}),
 ('coach-v3-schedule-post-Q7-010', 'Post update', 'EXP-post--390.png', {
   'Usability and flow': ('"Type instead" from the recorder returns to this long manual form, not to a transcript box.', 'Offer a typed transcript that goes through the same split and review.', 'Medium', 'Medium'),
   'Visual and prototype parity': None,
   'Content and wording': ('Two save buttons ("Save draft to workspace", "Save feedback") plus "Review and share" wording is hard to tell apart.', 'One primary action per step.', 'Medium', 'Small'),
   'Accessibility': None,
   'Performance and reliability': None,
   'Trust, privacy and safety': ('States plainly that feedback is never sent by WhatsApp.', 'No change.', 'Low', 'Small')}),
 ('coach-v3-nav-today-SC-001', 'Students', 'EXP-students--390.png', {
   'Usability and flow': ('Separate "Search" button below the search field.', 'Search as you type.', 'Low', 'Small'),
   'Visual and prototype parity': None,
   'Content and wording': None,
   'Accessibility': ('axe serious label-content-name-mismatch (4).', 'Names start with visible text.', 'Low', 'Small'),
   'Performance and reliability': None,
   'Trust, privacy and safety': ('Attendance % includes a class that has not happened yet (Vihaan 67%).', 'Count only held classes.', 'Medium', 'Small')}),
 ('coach-v3-nav-today-SC-006', 'Menu', 'EXP-menu--390.png', {
   'Usability and flow': None,
   'Visual and prototype parity': ('Menu rows route to existing tabs (QA-DEF-902, not re-checked in depth).', 'See QA-DEF-902.', 'Low', 'Small'),
   'Content and wording': ('"1 items need you"; "Not built yet" visible.', 'Pluralise; hide unbuilt rows.', 'Low', 'Small'),
   'Accessibility': ('axe serious label-content-name-mismatch (11).', 'Names start with visible text.', 'Low', 'Small'),
   'Performance and reliability': None,
   'Trust, privacy and safety': None}),
 ('coach-w4-business-SC-017', 'My Week', 'coach-w4-business-SC-017--01-my-week.png', {
   'Usability and flow': ('No "Add your own slot", no venues, no "I cannot teach today" here (v4 has them).', 'Add the v4 controls.', 'High', 'Medium'),
   'Visual and prototype parity': ('Heading "My Week" followed by a card titled "My week" (duplicate).', 'One heading.', 'Low', 'Small'),
   'Content and wording': ('v4 privacy line "Only you see this..." missing.', 'Add it.', 'Medium', 'Small'),
   'Accessibility': None,
   'Performance and reliability': None,
   'Trust, privacy and safety': ('Overlapping same-academy classes show no clash.', 'Flag overlaps.', 'Medium', 'Small')}),
 ('login-signin-verification-X-014', 'Settings and account', 'EXP-settings--390.png', {
   'Usability and flow': ('Settings mixes holidays and sign out; no account close/export entry visible to the owner.', 'Group account items; show data export/closure.', 'Low', 'Small'),
   'Visual and prototype parity': None, 'Content and wording': None, 'Accessibility': None,
   'Performance and reliability': ('Sign-in before opening Settings took 18.5 s (academies read 11 s) once.', 'Investigate DEV latency.', 'Medium', 'Medium'),
   'Trust, privacy and safety': None}),
]


def main():
    path = 'testing/test-pack/scenarios.csv'
    raw = open(path, newline='').read()
    rows = list(csv.reader(io.StringIO(raw)))
    hdr = rows[0]; ix = {h: i for i, h in enumerate(hdr)}
    seen = set()
    for r in rows[1:]:
        tid = r[0]
        if tid in R:
            st, act, ev, iss = R[tid]
            r[ix['tester_status']] = st; r[ix['actual_result']] = act
            r[ix['tester_evidence']] = ';'.join(S + e for e in ev); r[ix['issue_id']] = iss
            r[ix['environment']] = ENV; r[ix['commit_sha']] = SHA; r[ix['date']] = DATE
            seen.add(tid)
        if tid in ROW_REMARK:
            c, rm, sg, im, ef, evf = ROW_REMARK[tid]
            for k, v in zip(['remark_category', 'remark', 'suggestion', 'impact', 'effort', 'remark_evidence', 'remark_by'], [c, rm, sg, im, ef, S + evf, BY]):
                r[ix[k]] = v
    missing = (set(R) | set(ROW_REMARK)) - {r[0] for r in rows[1:]}
    assert not missing, missing
    for tid, (st, _, ev, _) in R.items():
        for e in ev: assert os.path.exists(S + e), e
        if st == 'PASS': assert ev, tid
    for v in ROW_REMARK.values(): assert os.path.exists(S + v[5]), v[5]
    o = io.StringIO(); csv.writer(o, lineterminator='\n').writerows(rows); open(path, 'w', newline='').write(o.getvalue())
    with open(RUN + '/results.csv', 'w', newline='') as f:
        w = csv.writer(f, lineterminator='\n'); w.writerow(['test_id', 'tester_status', 'actual_result', 'tester_evidence', 'environment', 'commit_sha', 'date', 'issue_id'])
        for tid, (st, act, ev, iss) in R.items(): w.writerow([tid, st, act, ';'.join(S + e for e in ev), ENV, SHA, DATE, iss])
    with open(RUN + '/REMARKS.csv', 'w', newline='') as f:
        w = csv.writer(f, lineterminator='\n'); w.writerow(['test_id', 'screen', 'remark_category', 'remark', 'suggestion', 'impact', 'effort', 'remark_evidence', 'remark_by'])
        n = 0
        for tid, screen, evf, cats in SCREENS:
            assert os.path.exists(S + evf), evf
            for c in CATS:
                v = cats.get(c)
                if v: w.writerow([tid, screen, c, v[0], v[1], v[2], v[3], S + evf, BY])
                else: w.writerow([tid, screen, c, 'No issue found', '', '', '', S + evf, BY])
                n += 1
    from collections import Counter
    print('rows updated', len(seen), Counter(v[0] for v in R.values()), 'remark rows', n, 'screens', len(SCREENS))


if __name__ == '__main__':
    main()
