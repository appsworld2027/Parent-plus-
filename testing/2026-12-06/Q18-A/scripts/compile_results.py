"""Q19 lane A1: build results.csv (full pack columns) and update A1 rows in testing/test-pack/scenarios.csv in place.
Hands-on mapping below; browserless rows PASS on the vitest JSON run at this commit; everything else NOT RUN with a reason."""
import csv, json, os, re, shutil, io
ROOT = '/home/claude/qa-q19'
RUN = f'{ROOT}/testing/2026-12-06/Q18-A'
SS = f'{RUN}/screenshots'
COMMIT = '605aba0f8dd605a63aef99edbc566c8ca751b9f1'
DATE = '2026-12-06'
ENV_H = 'Preview dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa (605aba0f) + parentplus-dev, real auth, headless Chrome 390x844 (and 1280x800 where noted)'
ENV_V = 'Browserless vitest at 605aba0f (QA branch code identical), sandbox'
pack_path = f'{ROOT}/testing/test-pack/scenarios.csv'
raw = open(pack_path, newline='', encoding='utf-8').read()
rows = list(csv.DictReader(io.StringIO(raw)))
cols = list(rows[0].keys())
lane = {r['test_id']: r['lane'] for r in csv.DictReader(open(f'{ROOT}/testing/2026-12-06/Q18-orchestrator/LANE_ROWS.csv'))}
A1 = {t for t, l in lane.items() if l == 'A1'}

# test_id -> (status, actual, [screenshot files], issue, env)
H = {}
def h(tid, st, act, shots=(), issue='', env=ENV_H): H[tid] = (st, act, list(shots), issue, env)
S = lambda *names: [n for n in names]
# --- sign-up (S-01 and generic rows)
h('login-signup-password-rules-V4-S-01', 'PASS', 'Pre-launch rules (DEBT-21, founder 5 Dec): empty and invalid email give M1 "Enter a valid email address.", 14 chars gives M3, mismatch gives M4, each with zero auth requests; Show password reveals and keeps value; valid 23-char password with upper-case, padded email sent exactly one POST /signup (double click) with trimmed lower-case email; workspace setup opened (no check-email panel by founder decision DEBT-21). Banned-word M5 and check-email M7 are launch-only (testing/v4/launch). Each refusal shows twice (banner + inline): remark.', S('login-signup-password-rules-V4-S-01--01-signup-form.png','login-signup-password-rules-V4-S-01--02-empty.png','login-signup-password-rules-V4-S-01--03-invalid-email.png','login-signup-password-rules-V4-S-01--04-14-chars.png','login-signup-password-rules-V4-S-01--05-mismatch.png','login-signup-password-rules-V4-S-01--06-show-password.png','login-signup-password-rules-V4-S-01--07-after-valid-submit.png'))
h('login-signup-password-rules-X-002', 'PASS', 'M3 "Choose a password with at least 15 characters..." for 14 chars; entries stay; no request.', S('login-signup-password-rules-V4-S-01--04-14-chars.png'))
h('login-signup-password-rules-X-003', 'PASS', '23-character password accepted (account qa-q19-a1 created).', S('login-signup-password-rules-V4-S-01--07-after-valid-submit.png'))
h('login-signup-password-rules-X-004', 'PASS', 'M4 "The passwords do not match." no request.', S('login-signup-password-rules-V4-S-01--05-mismatch.png'))
h('login-signup-password-rules-X-005', 'PASS', 'M1 "Enter a valid email address." for empty and "not-an-email"; no request.', S('login-signup-password-rules-V4-S-01--03-invalid-email.png'))
h('login-signup-password-rules-X-006', 'PASS', '87-character password: "Choose a password up to 72 bytes long..." shown, field keeps all 87 characters, no request, no account.', S('login-signup-password-rules-X-006--01-87-char-password.png'))
h('login-signup-password-rules-X-007', 'PASS', 'Pasted/filled 87 characters kept in full (no silent cut).', S('login-signup-password-rules-X-006--01-87-char-password.png'))
h('login-signup-password-rules-X-008', 'FAIL', 'Sign-up with the existing address qa-q19-a1: service 422, app shows "This request could not finish. Check your connection and try again. Reference: PP-7K3GZL-1" instead of the same neutral screen as a new email; reveals the account exists and blames the connection. (Pre-launch DEBT-21 has no M07 panel; the neutral-wording rule still applies.)', S('login-signup-password-rules-X-008--01-existing-email.png'), 'QA-DEF-1909')
h('login-signup-password-rules-X-009', 'PASS', 'Existing address refused by service (422); no second account (one auth user per address in parentplus-dev).', S('login-signup-password-rules-X-008--01-existing-email.png'))
h('login-signup-password-rules-X-011', 'PASS', 'Show password reveals (type=text) and keeps the value; toggles back.', S('login-signup-password-rules-V4-S-01--06-show-password.png'))
h('login-signup-password-rules-X-013', 'PASS', 'Sign-up screen loads in about 1.1 s; no page errors; only console item is the GoTrue "lock option deprecated" warning.', S('login-signup-password-rules-V4-S-01--01-signup-form.png'))
h('login-signup-password-rules-X-015', 'PASS', 'Invalid emails (empty, "not-an-email") refused with M1, typed values kept, nothing sent.', S('login-signup-password-rules-V4-S-01--03-invalid-email.png'))
h('login-signup-password-rules-X-017', 'PASS', 'Email with surrounding spaces and capitals accepted; sent trimmed and lower-cased.', S('login-signup-password-rules-V4-S-01--07-after-valid-submit.png'))
h('login-signup-password-rules-X-019', 'PASS', 'Invalid passwords (14 chars, 87 chars/over 72 bytes, mismatch) refused with plain messages, values kept, no request.', S('login-signup-password-rules-V4-S-01--04-14-chars.png','login-signup-password-rules-X-006--01-87-char-password.png'))
h('login-signup-password-rules-X-028', 'PASS', 'Double click on Create account sent exactly one POST /signup.', S('login-signup-password-rules-V4-S-01--07-after-valid-submit.png'))
h('login-signup-password-rules-X-030', 'PASS', 'Offline: "This request could not finish. Check your connection and try again. Reference: PP-IC0LOR-1", email kept, no request, success not claimed.', S('login-signup-password-rules-X-030--01-offline.png'))
h('login-signup-password-rules-X-014', 'NOT APPLICABLE', 'Pre-launch founder decision DEBT-21 (AGENTS.md 5 Dec evening): no e-mail confirmation, so sign-up opens workspace setup instead of a check-your-email message. Re-test at launch.', S('login-signup-password-rules-V4-S-01--07-after-valid-submit.png'))
h('login-signup-password-rules-X-001', 'NOT APPLICABLE', 'DEBT-21: no "Check your email" panel before launch; sign-up opens workspace setup.', S('login-signup-password-rules-V4-S-01--07-after-valid-submit.png'))
# --- sign-in
h('login-signin-verification-X-001', 'PASS', 'Correct credentials open the workspace (a1) or academy setup (new account b1/c1 before setup).', S('login-signin-verification-X-015--upper-click.png'))
h('login-signin-verification-X-002', 'PASS', 'Wrong password and unknown account both show "Check your email and password, then try again." with a reference (PP-XNZEWQ-1/-2); POST /token 400; no session.', S('login-signin-verification-X-012--01-wrong-password.png','login-signin-verification-X-012--02-unknown-account.png'))
h('login-signin-verification-X-005', 'PASS', 'Empty password: "Enter your password." no request.', S('login-signin-verification-X-017--01-empty-password.png'))
h('login-signin-verification-X-006', 'PASS', 'Offline sign-in: "This request could not finish. Check your connection and try again. Reference: PP-FRA0ST-1", email kept; retry online signs in once.', S('login-signin-verification-X-006--01-offline.png','login-signin-verification-X-006--02-retry-online.png'))
h('login-signin-verification-X-008', 'PASS', 'Errors show a PP- reference; no raw service error (no invalid_credentials/AuthApiError text).', S('login-signin-verification-X-012--01-wrong-password.png'))
h('login-signin-verification-X-012', 'PASS', 'Wrong password: M08 with reference, stays on sign-in, typed values kept.', S('login-signin-verification-X-012--01-wrong-password.png'))
h('login-signin-verification-X-013', 'PASS', 'Sign-in screen loads in 1.1 s, no page error, no failed request.', S('EXPLORE--signin.png'))
h('login-signin-verification-X-014', 'PASS', 'Sign in opens Today in 3.5-4.9 s (signed-in toast then workspace).', S('login-signin-verification-X-015--upper-click.png'))
h('login-signin-verification-X-015', 'PASS', 'Empty and "qa-q19-a1-coach" (no domain) refused with M1, no request.', S('login-signin-verification-X-013--01-invalid-email.png'))
h('login-signin-verification-X-017', 'PASS', 'Email with surrounding spaces and capitals accepted: request body carries trimmed lower-case address, workspace opens.', S('login-signin-verification-X-015--upper-click.png'))
h('login-signin-verification-X-019', 'PASS', 'Empty password refused ("Enter your password."), wrong password gives neutral M08; nothing else revealed.', S('login-signin-verification-X-017--01-empty-password.png'))
h('login-signin-verification-X-027', 'FAIL', 'Pressing Enter in the Password field does nothing: no auth request and no message after 30 s (plain-enter probe). Clicking Sign in works. Keyboard users cannot submit from the field.', S('login-signin-verification-X-015--plain-enter.png'), 'QA-DEF-1907')
h('login-signin-verification-X-029', 'PASS', 'Offline then online retry: plain message, input kept, one successful sign-in.', S('login-signin-verification-X-006--01-offline.png','login-signin-verification-X-006--02-retry-online.png'))
h('login-signin-verification-X-041', 'PASS', 'Failed sign-in: console shows only the browser "400" resource line; no password/token in console; reference PP-XNZEWQ-1 shown to coach.', S('login-signin-verification-X-012--01-wrong-password.png'))
h('login-signin-verification-X-025', 'PASS', 'After sign-in, reload keeps the same workspace (8 s to Today); sign out and back in shows same academy.', S('login-session-stability-X-024--01-after-reload-390.png'))
for t in ['login-signin-verification-X-003','login-signin-verification-X-009','login-signin-verification-X-010','login-signin-verification-X-011','login-signin-verification-X-012x','login-signin-verification-V4-S-02']:
    pass
# --- recovery
h('login-recovery-X-011', 'PASS', 'Forgot password opens ("Let\'s get you back in.") with no error. Copy defect on the subtitle filed separately.', S('login-recovery-X-011--01-open.png'), 'QA-DEF-1908')
h('login-recovery-X-001', 'FAIL', 'Unknown address: neutral "If an account exists, a recovery email will arrive..." (200). Known address qa-q19-a1: service 400 email_address_invalid (dev auth refuses example.test) and app shows "This request could not finish. Check your connection..." - different screen, so the two cases are distinguishable.', S('login-recovery-X-001--01-unknown-email.png','login-recovery-X-001--02-known-email.png'), 'QA-DEF-1909')
h('login-recovery-X-013', 'PASS', 'Empty and invalid email refused with M1, no request.', S('login-recovery-X-013--01-empty.png','login-recovery-X-013--02-invalid.png'))
h('login-recovery-X-026', 'PASS', 'Double tap on Send recovery email for an unknown address sent one POST /recover.', S('login-recovery-X-001--01-unknown-email.png'))
# --- session
h('login-session-stability-X-003', 'PASS', 'Sign-in: "Signed in · Opening your workspace" toast, Today appears at about 1.5-2 s; no setup screen flash; toast auto-closes at about 5.5 s (QA-DEF-1102 no longer reproduces) at 390 and 1280.', S('login-session-stability-X-032--01-toast-3s-390.png','login-session-stability-X-032--01-toast-3s-1280.png'))
h('login-session-stability-X-005', 'PASS', 'Coach A (b1) unsent attendance draft restored after session loss and coach B sign-in/out: "Unsent attendance draft restored from this device", Mira Test still present.', S('login-signout-change-password-V4-S-46--05-A-back-draft.png'))
h('login-session-stability-X-006', 'PASS', 'Coach B (c1) signed in on the same tab: sees only own academy, not A\'s class or draft; A\'s draft parked under A\'s user id, not deleted; handed back to A. QA-DEF-501 fixed.', S('login-signout-change-password-V4-S-46--03-B-signed-in.png','login-signout-change-password-V4-S-46--05-A-back-draft.png'))
h('login-session-stability-X-007', 'PASS', 'Sign out with draft: "Remove unsent device drafts and sign out?" listing 1 unsent attendance draft; "Remove drafts and sign out" signs out ("Your session and device-only drafts have been cleared.").', S('login-signout-change-password-V4-S-46--06-signout-warning.png','login-signout-change-password-V4-S-46--04-B-signout.png'))
h('login-session-stability-X-008', 'PASS', '"Keep editing" leaves the coach signed in on Settings, no auth request.', S('login-signout-change-password-V4-S-46--06-signout-warning.png'))
h('login-session-stability-X-009', 'NOT RUN', 'Web preview has no offline shell: reloading offline shows the browser ERR_INTERNET_DISCONNECTED page, so the app never runs offline; needs a device build. Remark filed.', S('login-session-stability-X-009--01-offline-reopen.png'))
h('login-session-stability-X-011', 'PASS', 'Second tab signed in as c1; first tab (a1) still shows a1 academy and class, also after reload (sessions are per tab).', S('login-session-stability-X-027--02-tab1-after-tab2-signin-390.png','login-session-stability-X-027--02-tab1-after-tab2-signin-1280.png'))
h('login-session-stability-X-012', 'PASS', 'Production sign-in (read-only, https://parent-plus-varcel.vercel.app) shows no "Explore interface preview" button and no preview text; preview build shows it as intended.', S('login-session-stability-X-041--01-production-signin-readonly.png'))
h('login-session-stability-X-013', 'PASS', 'Sign in, Today opens, no page error or failed request at 390 and 1280.', S('coach-v3-nav-today-X-001--02-today-390.png','coach-v3-nav-today-X-001--02-today-1280.png'))
h('login-session-stability-X-004', 'NOT RUN', 'Server-side session revocation of another device not observed: removing the tab token client-side only returns to plain sign-in (not M18); a true revoke needs sign-out-all from a second signed-in device in parallel; not done in budget.', S('login-signout-change-password-V4-S-46--02-session-ended.png'))
# --- sign out / change password
h('login-signout-change-password-V4-S-46', 'PASS', 'Hosted: A (b1) leaves an unsent attendance draft, session token removed (session ends without sign-out), B (c1) signs in and out on the same tab: B never sees A\'s draft (parked under A id), A signs in again and the draft is restored ("Unsent attendance draft restored from this device"). 7-day / day-8 boundaries are clock-based: not run hosted (browserless suites passed at this commit).', S('login-signout-change-password-V4-S-46--01-A-draft.png','login-signout-change-password-V4-S-46--02-session-ended.png','login-signout-change-password-V4-S-46--03-B-signed-in.png','login-signout-change-password-V4-S-46--04-B-signout.png','login-signout-change-password-V4-S-46--05-A-back-draft.png'))
h('login-signout-change-password-X-001', 'NOT RUN', 'Observed in q19-login2 log: after sign-out, Back and reload showed no academy or child data; screenshot capture failed when the backend slowed at 04:50 UTC, so not PASS (rule: UI PASS needs a screenshot).', S('login-signout-change-password-V4-S-46--04-B-signout.png'))
h('login-signout-change-password-X-002', 'PASS', 'Sign out with 1 unsent attendance draft shows the warning first.', S('login-signout-change-password-V4-S-46--06-signout-warning.png'))
h('login-signout-change-password-X-003', 'PASS', 'Settings shows "Sign out of all devices" with explanation.', S('login-signout-change-password-X-011--03-settings-inner.png'))
h('login-signout-change-password-X-004', 'PASS', 'M19 "Sign out of all devices? You will need to sign in again everywhere. Unsent drafts on this device will be removed." shown; cancel makes no auth request.', S('login-signout-change-password-X-001--01-m19-confirm.png'))
h('login-signout-change-password-X-007', 'PASS', 'B after A on one device sees only B academy; A\'s draft not readable by B.', S('login-signout-change-password-V4-S-46--03-B-signed-in.png'))
h('login-signout-change-password-X-008', 'PASS', 'Settings: Change password with Current password, New password, Confirm password.', S('login-signout-change-password-X-011--03-settings-inner.png'))
h('login-signout-change-password-X-009', 'PASS', 'Wrong current password: "Your current password was not accepted. Nothing was changed."; old password still works afterwards.', S('login-signout-change-password-X-017--01-wrong-current.png'))
h('login-signout-change-password-X-010', 'PASS', 'Valid change: "Your new password was saved. Other devices will need to sign in again."; PUT /user + POST /logout (others); old password then 400, new password signs in.', S('login-signout-change-password-X-012--01-changed.png'))
h('login-signout-change-password-X-012', 'PASS', '14-character new password refused with M03; mismatch refused with M04; no auth request.', S('login-signout-change-password-X-018--01-short-new.png'))
h('login-signout-change-password-X-013', 'PASS', 'Settings opens without error.', S('login-signout-change-password-X-011--02-settings.png','login-signout-change-password-X-011--03-settings-inner.png'))
h('login-signout-change-password-X-014', 'PASS', 'Sign out shows "Signed out · Your session and device-only drafts have been cleared." on the sign-in screen; device draft keys gone from session storage (only parked drafts of another coach remain).', S('login-signout-change-password-V4-S-46--04-B-signout.png'))
h('login-signout-change-password-X-015', 'PASS', 'Invalid new passwords (14 chars, mismatch) refused with plain messages, nothing changed.', S('login-signout-change-password-X-018--01-short-new.png'))
h('login-signout-change-password-X-022', 'PASS', 'Double click on Save password: one PUT /user.', S('login-signout-change-password-X-012--01-changed.png'))
# --- academy isolation
h('login-academy-isolation-X-001', 'PASS', 'First sign-in of a new coach shows "Your academy, your way."', S('login-academy-isolation-SC-001--01-workspace-setup.png'))
h('login-academy-isolation-X-002', 'PASS', 'Create my workspace opens Today, empty, academy name shown, "Starting with INR and Asia/Kolkata", dates in Asia/Kolkata.', S('coach-v3-nav-today-SC-001--01-today.png'))
h('login-academy-isolation-X-004', 'PASS', 'Empty setup: "Enter your name and academy name." entries stay, Sign out still available.', S('login-academy-isolation-SC-001--02-empty-setup.png'))
h('login-academy-isolation-X-007', 'PASS', 'Coach c1 with its own token read a1 academies/students/class_sessions/voice_notes/batches by id: 200 [] each; control read of own academy returns its name. Evidence isolation-c1-reads-a1.json.', S('login-academy-isolation-X-001--01-coach-c1-today.png'))
h('login-academy-isolation-X-012', 'PASS', 'Four coaches (a1, b1, c1, d2) signed in; screens open without page errors.', S('login-academy-isolation-X-001--01-coach-c1-today.png'))
h('login-academy-isolation-X-013', 'PASS', 'Each coach sees only its own academy (two tabs and direct reads).', S('login-session-stability-X-027--02-tab1-after-tab2-signin-390.png'))
h('login-academy-isolation-X-028', 'PASS', 'When the workspace load failed for new coach d2 (backend slow under parallel QA load), the app showed "Let\'s reconnect. Your workspace is not shown as empty while we cannot check it." with Retry and Sign out and reference PP-640990-1, never an empty academy.', S('login-academy-isolation-X-028--01-after-signup-load.png'))
# --- Today / nav / tiles / needs-you / week
h('coach-v3-nav-today-SC-004', 'PASS', 'Hosted: tabs Today, Schedule, Post, Students, Fees in that order for the owner (390x844).', S('coach-v3-nav-today-SC-001--01-today.png'))
h('coach-v3-nav-today-X-001', 'PASS', 'Today opens at 390x844 and 1280x800 with no page error or failed request.', S('coach-v3-nav-today-X-001--02-today-390.png','coach-v3-nav-today-X-001--02-today-1280.png'))
h('coach-v3-nav-today-SC-007', 'PASS', 'Today shows Messages: "No new messages from families." (real backend, no messages).', S('coach-needs-you-SC-001--01-today-390.png'))
h('coach-v3-nav-today-SC-018', 'PASS', 'No messages: honest empty state "No new messages from families."', S('coach-needs-you-SC-001--01-today-390.png'))
h('coach-v3-nav-today-SC-006', 'PASS', 'Menu lists "Profile and verification" and "Listing"; neither is a tab.', S('TOUR-390x844--menu.png'))
h('coach-v3-screens-SC-001', 'PASS', 'Schedule tab: heading "Schedule", subtitle "Class sessions and repeating plans".', S('TOUR-390x844--schedule.png'))
h('coach-v3-screens-SC-003', 'PASS', 'Post tab shows "Post update".', S('TOUR-390x844--post.png'))
h('coach-v3-screens-SC-004', 'PASS', 'Fees tab opens with Fees heading (months, Overdue, Create monthly invoices).', S('TOUR-390x844--fees.png'))
h('coach-v3-topbar-today-tiles-SC-009', 'PASS', 'Hosted: top bar shows Coach Plus, academy and role, bell with count (2-3), menu; no back on Today, back on sub-screens.', S('coach-v3-nav-today-X-001--02-today-390.png'))
h('coach-needs-you-SC-001', 'PASS', '"Needs you" appears above "Your teaching workspace" (real backend).', S('coach-needs-you-SC-001--01-today-390.png'))
h('coach-needs-you-SC-003', 'PASS', 'c1 with two enrolled children and no feedback: "2 children need feedback".', S('coach-needs-you-SC-001--01-today-390.png'))
h('coach-needs-you-SC-004', 'PASS', 'a1: after one approved voice note for Ria Test, Needs you counts the other 2 ("2 children need feedback"; Children updated 33%).', S('TOUR-390x844--today.png'))
h('coach-needs-you-SC-009', 'PASS', 'Tapping "2 children need feedback" opens "Post update".', S('coach-needs-you-SC-009--01-tap-feedback-390.png'))
h('coach-needs-you-SC-010', 'PASS', 'New academy with no students: Needs you "All caught up".', S('coach-v3-nav-today-SC-001--01-today.png'))
h('coach-needs-you-CP7.1-H2', 'FAIL', 'Tapping "2 children need feedback" opens the generic Post form with no batch chosen and no list of those children; expected a list of those children, each starting an update.', S('coach-needs-you-SC-009--01-tap-feedback-390.png'), 'QA-DEF-1912')
h('coach-plus-week-fees-unwell-MW-01', 'PASS', 'My week on Today lists classes tagged with the academy (e.g. "21:00 · Q19 Evening Class · Q19 Fictional Studio c1").', S('coach-plus-week-fees-unwell-MW-01--01-my-week-390.png'))
h('coach-plus-week-fees-unwell-MW-03', 'PASS', 'Cancelled class shown as "· cancelled" in My week.', S('coach-plus-week-fees-unwell-MW-01--01-my-week-390.png'))
h('coach-plus-week-fees-unwell-MW-06', 'PASS', 'No classes: "No classes this week."', S('coach-v3-nav-today-SC-001--01-today.png'))
h('coach-plus-week-fees-unwell-MW-08', 'PASS', 'After "Cancel today\'s classes", My week shows the class as cancelled without reload.', S('cancel-reason-V4-S-33--02-after-first-tap.png'))
h('coach-plus-week-fees-unwell-CP6.1-H', 'FAIL', 'Own slot added ("Added to My Week.") and listed as "18:00 · Q19 Home tuition · Private lesson"; expected the source label "Added by you" (prototype v4 src).', S('coach-plus-week-fees-unwell-CP6.1-H--01-slot-added-390.png'), 'QA-DEF-1911')
h('coach-plus-week-fees-unwell-CP6.1-N', 'PASS', 'End before start: "The end must be after the start."; blank place: "Say where or what (up to 120 characters)."; nothing sent. (Invalid date 2026-02-30 gives no message: QA-DEF-1910.)', S('coach-plus-week-fees-unwell-CP6.1-N--01-end-before-start-390.png','coach-plus-week-fees-unwell-CP6.1-N--02-blank-place-390.png'), 'QA-DEF-1910')
h('coach-plus-week-fees-unwell-CP6.1-B', 'PASS', '29 minutes between places shows "Only 29 minutes to reach the next place."; 30 minutes shows no warning.', S('coach-plus-week-fees-unwell-CP6.1-B--01-29-vs-30-390.png'))
h('coach-plus-week-fees-unwell-UN-04', 'PASS', 'a1 with its only class already attended: "No classes left to cancel today." nothing to cancel.', S('TOUR-390x844--cannot-teach.png'))
h('coach-plus-week-fees-unwell-UN-01', 'PASS', 'c1: "I cannot teach today" lists only the scheduled upcoming class without attendance ("21:00 Q19 Evening Class · 1 class will be cancelled. No message goes out until you send it."); a1 attended class excluded.', S('cancel-reason-V4-S-33--01-open.png'))
h('coach-plus-week-fees-unwell-CP11.1-H', 'NOT RUN', 'Cancel confirmed (class cancelled as "Coach unavailable", verified in parentplus-dev) but group messages not opened (no connected parent). Needs a connected fictional parent.', S('cancel-reason-V4-S-33--02-after-first-tap.png'))
# --- moved rows done before the scope change (kept in results.csv only; not written to the pack)
MOVED = {}
def m(tid, st, act, shots, issue=''): MOVED[tid] = (st, act, shots, issue, ENV_H)
m('core-classes-attendance-V4-S-17', 'FAIL', 'Nobody pre-marked ("0/3 marked"); partial save stores nothing on the server but shows "Draft saved on this device. Not yet saved to your class." instead of "Not marked: Aarav Test, Kiara Test"; full save (double click) one RPC, "Attendance saved... Present 1 Late 1 Absent 1"; second save refused client-side ("Attendance is already saved..."); correction reason disabled at 0-2 chars, accepted at 3; history keeps first marks and reason. Roster-change step not run.', ['core-classes-attendance-V4-S-17--01-open-none-marked.png','core-classes-attendance-V4-S-17--02-partial-save-refused.png','core-classes-attendance-V4-S-17--03-full-save.png','core-classes-attendance-V4-S-17--04-second-save.png','core-classes-attendance-V4-S-17--05-correction-open.png'], 'QA-DEF-1901')
m('cancel-reason-V4-S-33', 'PASS', '"I cannot teach today" then "Cancel today\'s classes": class cancelled in one action; parentplus-dev row cancel_reason "Coach unavailable", notice_state not_sent; "No message goes out until you send it"; attended class on a1 untouched ("No classes left to cancel today"). Scope: 1 remaining class, not 3; tomorrow/already-cancelled cases not set up.', ['cancel-reason-V4-S-33--01-open.png','cancel-reason-V4-S-33--02-after-first-tap.png'])
m('schedule-changes-V4-S-34', 'PASS', 'Cancel with "Heavy rain": "Cancelled: Heavy rain" + "Families have not been told about this change."; nothing sent until "Send notice to 2 families"; double tap sent one announcement and the button went away; Restore returned the same row to scheduled, reason null, 1 row (parentplus-dev). Class date was today 20:00 IST, not 2099.', ['schedule-changes-V4-S-34--01-cancel-open.png','schedule-changes-V4-S-34--02-reason.png','schedule-changes-V4-S-34--03-cancelled.png','schedule-changes-V4-S-34--04-notice-sent.png','schedule-changes-V4-S-34--05-restored.png'])
m('class-announcements-V4-S-39', 'FAIL', 'Audience shown before sending ("0 connected guardians · 2 children have no connected parent and will not receive it: ..."; no "No family sees another."); empty text refused "Write a message first."; {template} refused; double tap posts once; the same text again is refused by the server (409) but the app says "Could not post. Your text is kept. Retry failed only..." instead of "This announcement was already sent." Partial-failure retry not run (no connected families).', ['class-announcements-V4-S-39--01-audience.png','class-announcements-V4-S-39--02-empty.png','class-announcements-V4-S-39--03-template.png','class-announcements-V4-S-39--04-sent.png','class-announcements-V4-S-39--05-same-text-again.png'], 'QA-DEF-1906')
m('coach-w1-voice-feedback-V4-S-20', 'NOT RUN', 'Real recording (Chrome fake mic) uploads, draft in about 10 s; the dev test transcriber returns a fixed sentence, so the four-child split cannot be produced on the preview. Observed: unassigned item, Send disabled, assign then approve (double tap) saved once, "Approved. The audio was deleted. Nothing went to WhatsApp." Count defect QA-DEF-1904.', ['coach-w1-voice-feedback-V4-S-20--04-review-full.png','coach-w1-voice-feedback-V4-S-20--05-assigned.png','coach-w1-voice-feedback-V4-S-20--06-after-approve.png'], 'QA-DEF-1904')
m('coach-w1-voice-feedback-V4-S-22', 'PASS', 'Transcript with no roster name (test transcriber sentence): item not attached to anyone, "No name on this roster. Not guessed.", Send disabled until assigned; assigning saved first (assign_voice_draft_item before save_observation).', ['coach-w1-voice-feedback-V4-S-20--04-review-full.png','coach-w1-voice-feedback-V4-S-20--05-assigned.png'])

# --- browserless: map rows with test-file evidence to the vitest JSON
vt = {}
for f in ['vitest-unit.json', 'vitest-component.json']:
    d = json.load(open(f'{RUN}/{f}'))
    for t in d['testResults']:
        rel = os.path.relpath(t['name'], ROOT) if t['name'].startswith('/') else t['name']
        rel = re.sub(r'^.*?/(tests/)', r'\1', rel)
        vt[rel] = (t['status'], f, [a['title'] for a in t['assertionResults']])
BROWSER = re.compile(r'browser|e2e|playwright|preview|manual|^E2E', re.I)
def browserless(r):
    if BROWSER.search(r['test_type']): return None
    files = re.findall(r'tests/[\w./-]+\.test\.tsx?', r['prior_evidence'])
    if not files: return None
    res = [(f, vt.get(f)) for f in files]
    if all(v and v[0] == 'passed' for f, v in res):
        return ('PASS', 'Browserless: ' + '; '.join(f'{f} passed ({len(v[2])} tests)' for f, v in res) + ' in vitest run at 605aba0f (unit 2,956/2,956, component 790/790).', [], '', ENV_V, 'testing/2026-12-06/Q18-A/' + ('vitest-component.json' if 'component' in files[0] else 'vitest-unit.json'))
    return None

def reason(r):
    tt, st, src = r['test_type'], r['steps'], r['feature']
    if re.search(r'browser|e2e|playwright|E2E', tt, re.I): return 'NOT RUN: repo browser spec (fixture backend) not executed in this lane; hands-on equivalent not reached in the 2 h budget.'
    if re.search(r'Database|Data integrity|Integrity', tt, re.I): return 'NOT RUN: needs row inspection after create/edit/remove with a disposable database or the QA service key (not in sandbox).'
    if re.search(r'Concurrency', tt, re.I): return 'NOT RUN: two-device conflict for this feature not exercised in budget.'
    if re.search(r'Localization|Time', tt, re.I): return 'NOT RUN: needs clock control around 23:59/00:01 Asia/Kolkata on the hosted app (not possible on the shared preview).'
    if re.search(r'Observability', tt, re.I): return 'NOT RUN: diagnostics/log review for this feature not done in budget (sign-in failure console checked separately).'
    if re.search(r'Regression', tt, re.I): return 'NOT RUN: neighbour regression rerun not done in budget; browserless suites all passed at this commit.'
    if 'Repeat the main flow with data created before' in st: return 'NOT RUN: needs records created before the latest migration (none for run-scoped accounts).'
    if re.search(r'Lose the response', st): return 'NOT RUN: needs response-drop fault injection.'
    if re.search(r'End the session while', st): return 'NOT RUN: needs a server-side revoke during an open form.'
    if re.search(r'fail or time out', st): return 'NOT RUN: needs injected load failure for this feature.'
    if r['feature'] == 'login-recovery': return 'BLOCKED-ENV: parentplus-dev auth refuses to send recovery e-mail to example.test addresses (400 email_address_invalid) and there is no QA mailbox; recovery links cannot be opened. Needs a QA mailbox domain (README 3) or the service key to mint a link.'
    if r['feature'] == 'login-signin-verification' and re.search(r'SI-0?(3|9)|SI-1[0-2]|S-02|Unconfirmed|resend', st + r['test_id'], re.I): return 'NOT APPLICABLE: pre-launch DEBT-21 (no e-mail confirmation); unconfirmed/resend/link states return at launch.'
    if re.search(r'coach-plus-week-fees-unwell-(FP|CP10)', r['test_id']): return 'NOT RUN: fee plan / class pack journeys on the Fees tab not reached in the 2 h budget.'
    if re.search(r'UN-|unwell', r['test_id']): return 'NOT RUN: unwell notice journeys need connected fictional parents to verify delivery.'
    if 'Permissions' in tt or 'Role' in tt: return 'NOT RUN: needs a second role (assistant coach / parent) in the academy; staff invite not exercised.'
    return 'NOT RUN: not reached in the 2 h budget after the A1 scope change; no hosted evidence yet.'

STATUS_MAP = {'NOT RUN', 'PASS', 'FAIL', 'BLOCKED', 'NOT APPLICABLE'}
def ensure_shots(tid, shots):
    out = []
    for i, s in enumerate(shots, 1):
        src = f'{SS}/{s}'
        if not os.path.exists(src): raise SystemExit(f'missing screenshot {s} for {tid}')
        if s.startswith(tid + '--'): out.append(s); continue
        dst = f'{tid}--{i:02d}-{re.sub(r"[^A-Za-z0-9.-]+", "-", s.split("--",1)[-1])}'
        shutil.copyfile(src, f'{SS}/{dst}'); out.append(dst)
    return out
results = []
upd = {}
for r in rows:
    tid = r['test_id']
    if tid not in A1 and tid not in MOVED: continue
    new = dict(r)
    if tid in H or tid in MOVED:
        st, act, shots, issue, env = (H.get(tid) or MOVED[tid])
        shots = ensure_shots(tid, shots)
        ev = '; '.join(f'testing/2026-12-06/Q18-A/screenshots/{s}' for s in shots)
    else:
        b = browserless(r)
        if b: st, act, shots, issue, env, ev = b
        else:
            rs = reason(r); st = 'NOT RUN'
            if rs.startswith('BLOCKED-ENV'): st, rs = 'BLOCKED', rs.replace('BLOCKED-ENV: ', '')
            if rs.startswith('NOT APPLICABLE'): st, rs = 'NOT APPLICABLE', rs.replace('NOT APPLICABLE: ', '')
            act, issue, env, ev = rs.replace('NOT RUN: ', ''), '', ENV_H, ''
    assert st in STATUS_MAP
    if st == 'PASS' and not ev: raise SystemExit('PASS without evidence ' + tid)
    new.update(tester_status=st, actual_result=act, tester_evidence=ev, issue_id=issue, environment=env, commit_sha=COMMIT, date=DATE)
    results.append(new)
    if tid in A1: upd[tid] = new
# remarks into pack columns from REMARKS.csv (one per row where a row-specific remark exists)
rem_path = f'{RUN}/REMARKS.csv'
if os.path.exists(rem_path):
    for rr in csv.DictReader(open(rem_path)):
        t = rr['test_id']
        if t in upd and rr['remark'] != 'no issue found' and not upd[t].get('remark'):
            for k in ['remark_category','remark','suggestion','impact','effort','remark_evidence','remark_by']: upd[t][k] = rr[k]
            for x in results:
                if x['test_id'] == t: x.update({k: rr[k] for k in ['remark_category','remark','suggestion','impact','effort','remark_evidence','remark_by']})
with open(f'{RUN}/results.csv', 'w', newline='', encoding='utf-8') as f:
    w = csv.DictWriter(f, fieldnames=cols + ['lane']); w.writeheader()
    for x in results: w.writerow({**x, 'lane': lane.get(x['test_id'], '') + ('' if x['test_id'] in A1 else ' (moved; done before scope change)')})
# in-place update of the pack: rewrite only A1 lines
lines = raw.splitlines(keepends=True)
header = lines[0]
out = [header]
reader_lines = list(csv.reader(io.StringIO(raw)))
# map physical lines to records robustly by re-serialising only changed records
buf = io.StringIO(); w = csv.DictWriter(buf, fieldnames=cols, lineterminator='\r\n' if header.endswith('\r\n') else '\n')
# find record boundaries
recs = []; cur = ''
for ln in lines[1:]:
    cur += ln
    try:
        parsed = list(csv.reader(io.StringIO(cur)))
        if len(parsed) == 1 and len(parsed[0]) == len(cols): recs.append(cur); cur = ''
    except Exception: pass
assert not cur and len(recs) == len(rows), (len(recs), len(rows))
for rec, r in zip(recs, rows):
    if r['test_id'] in upd:
        b = io.StringIO(); ww = csv.DictWriter(b, fieldnames=cols, lineterminator=('\r\n' if rec.endswith('\r\n') else '\n')); ww.writerow(upd[r['test_id']]); out.append(b.getvalue())
    else: out.append(rec)
open(pack_path, 'w', newline='', encoding='utf-8').write(''.join(out))
from collections import Counter
print('A1', Counter(upd[t]['tester_status'] for t in upd), 'moved', Counter(MOVED[t][0] for t in MOVED), 'A1 total', len(upd))
