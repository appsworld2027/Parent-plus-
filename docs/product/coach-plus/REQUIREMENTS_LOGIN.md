> Copy exported on 28 Nov 2026 from the requirements document; app renamed to Coach Plus on 29 Nov 2026. Its "Now" column is older than the code: use GAP_TABLE.md once created. Where it disagrees with a higher tier, the higher tier wins.
>
> **Order of authority:** (1) the latest founder-approved Coach Plus prototype and explicit founder decisions; (2) product requirements reconciled with that prototype; (3) business rules, architecture and technical specifications that stay compatible with it; (4) existing code, tests and workflows.

COMPLETE True False
# Login module: final specification
This tab replaces sub-module C1.1 on the main tab. It covers what a coach needs to get in, stay in and get out. Provider profile, verification and listing (C1.2, C1.3) are not part of Login.
Status: requirements finalised by Claude on 26 November 2026, under the founder’s delegation of decisions. Nothing has been built or tested for this spec. It has had a self-review only, not an independent review. Code observations come from reading main at commit 30f2f2f and none were reproduced.
## Scope
| In scope | Out of scope for the pilot
| Email and password sign-up, verification, sign-in | Phone OTP, Google or Apple sign-in, magic links
| Password recovery and change | Multi-factor authentication (revisit before staff or payments)
| Session restore, sign-out on one or all devices | Staff invitations and roles (C2)
| First academy setup | Changing the account email
| Account isolation | Account deletion (stays in C11 under D-27; settle before public release)
## How it works
Coach → Sign-in screen → Supabase Auth (checks identity) → session on the device → app asks the server who this is → database access rules (RLS) → academy → Today
Authentication answers who are you? Authorisation answers what may you see? Both must pass.
## Entry states
| State | What the coach sees | Allowed next
| Checking | Opening your workspace… | Wait; a failure goes to Cannot connect
| Signed out | Welcome back. | Sign in, Create an account, Forgot password?
| Awaiting verification | Check your email | Resend, Back to sign in
| Recovery in progress | Choose a new password. | Save or Cancel only
| Verified, no academy | Your academy, your way. | Create workspace, Sign out
| Ready | Today | All Coach modules
| Cannot connect | Let’s reconnect. | Retry, Sign out
| Session ended | Sign-in screen with M18 | Sign in
## Field rules
| Field | Rules
| Email | Required. Trim outer spaces. Must look like name@domain.tld. Up to 320 characters. No automatic capitals or correction. Letter case must not create a second account.
| New password | At least 6 characters (founder FB16-D2, 16 Dec 2026; was 15). Allow at least 64, including spaces and Unicode. No required digits, capitals or symbols. No scheduled expiry. Refuse breached or common values. Never trim or silently cut. Verify the service’s real maximum by test.
| Password at sign-in | Required only. No length rule, so older accounts still work.
| Confirm password | Must match exactly.
| All password fields | Hidden by default, Show password control, paste and password managers allowed, correct autofill hints. Clear on leaving the screen and after success.
| Your name, Academy name | 1 to 100 characters after trimming, checked by app and database.
Every field has a visible label. Enter or the keyboard’s Done key submits. Errors are announced to screen readers and sit next to the form.
Founder decision FB16-D2 (16 Dec 2026) lowered the minimum to 6 characters, the lowest the login service accepts, to keep sign-up easy before launch; the earlier 15-character minimum followed NIST SP 800-63B-4. No composition rules, blocked common passwords and paste support follow NIST SP 800-63B-4 for password-only sign-in.
## Exact messages
Agents must use this wording. Messages that report a failed request carry a reference code behind a small "Details" toggle (collapsed by default); a plain wrong password shows none. (Wording and fold changed 18 Dec 2026, founder contract PR ai/contract-signin-wording.) Raw service errors are never shown.
| ID | When | Text
| M01 | Bad email | Enter a valid email address.
| M02 | Empty password | Enter your password.
| M03 | New password too short | Choose a password with at least 6 characters.
| M04 | Confirmation differs | The passwords do not match.
| M05 | Breached or common password | This password is too easy to guess or has appeared in a data leak. Choose a different one.
| M06 | Project not configured | Sign-in is not available right now. Please contact support.
| M07 | Sign-up accepted | If this email can be registered, a confirmation message will arrive. Open it on this device. Already have an account? Sign in or reset your password.
| M08 | Wrong credentials | Wrong email or password
| M09 | Email not verified | Open your confirmation email before signing in.
| M10 | Rate limited | Too many attempts. Please wait a little before trying again.
| M11 | Network or unknown failure | We could not reach the server, please try again
| M12 | Recovery requested | If an account exists, a recovery email will arrive. Open the newest link in this browser or on this device.
| M13 | Recovery link unusable | This link could not be used. Request a new one from this device, then open the newest email here.
| M14 | Password saved | Your new password was saved. Other devices will need to sign in again.
| M15 | Academy not saved | Your academy could not be saved. Your entries are still here; try again.
| M16 | Confirmation link did not sign in | We could not sign you in from this link. Try signing in. If your email is not confirmed yet, request a new link.
| M17 | Resend requested | If this email still needs confirming, a new message will arrive.
| M18 | Session ended | Your session ended. Please sign in again.
| M19 | Confirm all-device sign-out | Sign out of all devices? You will need to sign in again everywhere. Unsent drafts on this device will be removed.
| M20 | Wrong current password | Your current password was not accepted. Nothing was changed.
## Features, flows and test cases
Now: E = exists, still to be verified. P = partly exists. N = new. Levels: U unit, D database, B browser with simulated backend, S real test services, M manual on a device. X codes are the standard checks on the main tab. Every case is Not run.
### 1.1-F1 Sign up
Now: P. Email, password and confirm fields; 10-character minimum. No show-password control. Standard checks: X1 X2 X3 X5 X8.
- Coach opens /coach/signup or taps Create an account.
- Enters email, password, confirm password. The name is collected at academy setup (F4).
- App checks fields in the order email, password, confirm. First failure shows its message; entries stay.
- While sending, the button shows Please wait… and cannot be tapped again.
- On success show M07 on a Check your email panel with Resend (F5) and Back to sign in. Clear both password fields.
| Case | Scenario and expected result | Level
| 1.1-F1-T1 | Valid new email: M07 shows, one unverified account exists, no academy or student data can be read | S D
| 1.1-F1-T2 | Password of 14 characters refused with M03, 15 accepted; mismatch gives M04 | U B
| 1.1-F1-T3 | The same 14/15 rule is enforced by the service when the app is bypassed | S
| 1.1-F1-T4 | A 64-character passphrase with spaces, and one with Hindi text and emoji, either works at sign-up and sign-in or is refused with a clear message; nothing is silently cut, including pasted over-long values | U S M
| 1.1-F1-T5 | 15 lowercase letters with no digit or symbol is accepted | S
| 1.1-F1-T6 | A password on the breached or common list is refused with M05 by the service | S
| 1.1-F1-T7 | Existing email: same screen and message as a new email, no second account, existing password unchanged | S
| 1.1-F1-T8 | Paste, autofill and a password manager work; Show password reveals and hides each field | B M
### 1.1-F2 Sign in
Now: P. Email and password sign-in; safe errors with a reference code. Standard checks: X1 X2 X3 X5 X8 X10.
- Coach enters email and password.
- App checks email format and that a password is present. It does not apply the minimum-length rule at sign-in.
- On success the app confirms the user with the server, then opens the workspace (F6) or academy setup (F4).
- On failure keep the email, show the mapped message and a reference code.
| Case | Scenario and expected result | Level
| 1.1-F2-T1 | Wrong password and unknown email show the identical M08; no session is created | S
| 1.1-F2-T2 | Unverified account shows M09 with a working Resend action; no workspace opens | S B
| 1.1-F2-T3 | Existing account with a 10 to 14 character password still signs in and is not forced to change it | S
| 1.1-F2-T4 | Offline or timed out (15 seconds) shows M11; entries stay; a retry succeeds once online | B M
| 1.1-F2-T5 | Rate-limited response shows M10 and creates no session | S
| 1.1-F2-T6 | No password, token or email-link code appears in logs, diagnostics, error text or stored page URLs | S
### 1.1-F3 Password recovery
Now: P. Request form, same-browser email link, new password screen. Standard checks: X1 X2 X3 X5 X6 X10.
- Coach taps Forgot password?, enters email, taps Send recovery email.
- App always shows M12 for a well-formed email, whether or not an account exists.
- Coach opens the newest link in the same browser or on the same phone.
- App removes the code from the address bar, then shows Choose a new password.
- Until a new password is saved, or the coach cancels, no workspace screen may open, including after reload or restart.
- On save: update the password, end all other sessions, show M14, open the workspace.
- Cancel signs out this recovery session and returns to sign-in.
| Case | Scenario and expected result | Level
| 1.1-F3-T1 | Real delivered email: link opens the app, new password saves, old one fails, new one works | S M
| 1.1-F3-T2 | Known and unknown email give the same message and screen | S
| 1.1-F3-T3 | Expired, reused, altered or superseded link changes nothing and shows M13 with a request-again button | S
| 1.1-F3-T4 | Link opened in a different browser or device changes nothing and shows M13 | S M
| 1.1-F3-T5 | Reload, back button or app restart on the new-password screen never opens the workspace without a saved password or a cancel | B M
| 1.1-F3-T6 | After reset, a second signed-in device cannot renew its session; record how long its current access token keeps working | S
| 1.1-F3-T7 | Cancel returns to sign-in with no session left | B
| 1.1-F3-T8 | A link carrying a foreign host or a raw access token is ignored | U
### 1.1-F4 Create academy (REPLACED 21 Dec 2026 by ONB-R06 to ONB-R15, plus R25 and R26)
> The create-academy form below is superseded by the 3-step onboarding in `../onboarding-v2/SPEC.md`: wizard frame R06, role R07, name R08, gender R09, subjects R10, phone R11, academy name R12, linking and invites R13, deep link R14, launchpad and Home gate R15, draft auto-save R25, lookup guardrails R26. New sign-up rows: R01 create account, R02 password reveal, R03 FieldError, R04 deterministic next screen, R05 location prompt. The cases T1 to T4 below stay as database-level checks (one own academy, no duplicate on retry, name length, unverified call creates nothing); the screen text is replaced by the spec.
Now: E. Name and academy name form; the server function returns the existing academy on repeat. Standard checks: X1 X3 X5 X6 X8.
- A verified coach with no academy sees Your academy, your way.
- Enters Your name and Academy name, each 1 to 100 characters after trimming.
- Starts with Asia/Kolkata and INR, shown as text.
- Tap Create my workspace. On success open Today with a true empty state.
- On failure keep entries and show M15. Sign out stays available.
| Case | Scenario and expected result | Level
| 1.1-F4-T1 | First verified sign-in shows setup; after save, Today opens empty with that academy name | B S
| 1.1-F4-T2 | Lost response then retry, and two devices saving at once, leave exactly one academy; the screen shows the stored name | D
| 1.1-F4-T3 | Spaces only and 101 characters are refused by app and database; 1 and 100 are accepted | U D
| 1.1-F4-T4 | Unverified or signed-out calls to the create function create nothing | D
### 1.1-F5 Email verification and resend
Now: P. Verification is required. No resend action. Standard checks: X2 X3 X5 X10.
- After sign-up, or after M09 at sign-in, show Resend confirmation email.
- Resend is disabled for 60 seconds after each send and shows the countdown.
- A verified link on the same device signs the coach in and opens academy setup.
- If the app cannot finish sign-in from the link (for example on another device), show M16 and a Sign in button.
| Case | Scenario and expected result | Level
| 1.1-F5-T1 | Real delivered confirmation email on the same device verifies and reaches academy setup | S M
| 1.1-F5-T2 | Link opened on another device: record what the service actually does; the screen never claims the email is unverified when it is verified, and sign-in then works | S M
| 1.1-F5-T3 | Resend delivers a new email; the 60-second wait survives reload and the service also limits repeats | B S
| 1.1-F5-T4 | Resend for unknown or already verified email shows the same neutral M17 | S
| 1.1-F5-T5 | Expired or reused confirmation link offers Resend and Sign in | S B
### 1.1-F6 Session, app entry and restore
Now: P. Web session kept in the browser (founder, 29 Dec 2026; details in `docs/product/fb16-s5-session/ACCEPTANCE.md`); Android secure storage. The workspace check reruns whenever the access token changes. Standard checks: X2 X4 X5 X6 X10.
- On open, show Opening your workspace… until session and user are checked.
- Route by state (see Entry states). Never show workspace content before the check passes.
- Renewing the token for the same user happens quietly: the current screen, typed text and scroll position stay.
- If the service ends the session, show M18 and return to sign-in. Keep unsent drafts locked to that user for up to 7 days.
| Case | Scenario and expected result | Level
| 1.1-F6-T1 | Token renewal for the same user keeps a half-filled form, open dialog and current screen; no full-screen spinner | B S M
| 1.1-F6-T2 | Web reload restores the session, and so does closing the page and opening it again, until sign-out or 30 days without a use (founder, 29 Dec 2026; replaces "closing the tab ends it"); Android restart restores it | B M
| 1.1-F6-T3 | Revoked or expired session shows M18 and no private data, including with Back | S B
| 1.1-F6-T4 | Involuntary sign-out keeps unsent drafts; only the same user can restore them within 7 days; another user never sees them and their sign-in deletes them | B M
| 1.1-F6-T5 | Offline at start shows Let’s reconnect with Retry and Sign out, never an empty workspace or the academy setup form | B M
| 1.1-F6-T6 | A bad email link opened while signed in shows M13 without replacing or ending the working session | B
| 1.1-F6-T7 | A second tab signed in as another coach never shows or changes the first coach’s data. The browser has one sign-in (29 Dec 2026), so the first tab lets go and opens again as the second coach | B S
| 1.1-F6-T8 | Developer preview button and preview data are absent from the production build | B M
### 1.1-F7 Sign out: this device and all devices
Now: P. This-device sign-out with a draft warning. No all-devices option. Standard checks: X2 X5 X6 X10.
- Sign out ends the sign-in on this device at the tap, before the server is asked, and holds if the page is closed at once (29 Dec 2026, S5-A4-13, 14 in `../fb16-s5-session/ACCEPTANCE.md`).
- Sign out ends this device only. If unsent drafts exist, warn first (current wording).
- Sign out of all devices is in Settings, with a confirmation (M19).
- Either chosen sign-out clears private screen data, diagnostics and drafts.
| Case | Scenario and expected result | Level
| 1.1-F7-T1 | Sign out, then Back, reload and reopen: no private data and no session | B M
| 1.1-F7-T2 | Draft warning: Keep editing changes nothing; Remove drafts and sign out deletes them | B
| 1.1-F7-T3 | Sign out of all devices stops other devices renewing; record how long their current access token keeps working | S
| 1.1-F7-T4 | Sign-out while offline either clears this device or says it did not complete; it never claims success while data remains | B M
| 1.1-F7-T5 | Switching coach A to coach B on one device shows none of A’s data, cache, drafts or child selection | B M
### 1.1-F8 Change password while signed in
Now: N. Only recovery can change a password today. Standard checks: X1 X3 X5 X6 X8.
- Settings → Change password: current password, new password, confirm.
- Apply the sign-up password rules.
- On success end other sessions, keep this one, show M14.
- On failure keep this session and show a safe message.
| Case | Scenario and expected result | Level
| 1.1-F8-T1 | Wrong current password changes nothing and shows M20 | S
| 1.1-F8-T2 | Success: old password fails, new works, this device stays in, other devices cannot renew | S
| 1.1-F8-T3 | The service refuses a change without the current password when the app is bypassed | S
### 1.1-F9 Account and workspace isolation
Now: P. Database ownership rules exist; the workspace switcher does not grant access. Standard checks: X5 X6 X9.
- Being signed in proves identity only. The database decides what each account can read or change.
- One account may use Coach and Parent spaces; each shows only the records it is allowed to see.
- A coach address opened by an account with no academy shows academy setup, never another academy.
| Case | Scenario and expected result | Level
| 1.1-F9-T1 | Coach A cannot read or change Coach B’s academy through any screen or direct API call | D S
| 1.1-F9-T2 | A parent-only account gets no coach records from any coach address or API call | D S
| 1.1-F9-T3 | Signed-out and unverified calls to protected tables, files and functions are refused | D S
| 1.1-F9-T4 | Editing user-controlled profile or token metadata grants no extra access | S
## Gaps found by reading the code
These are suspected from the code and need a failing test before any fix.
| Priority | Observation | Case that proves it
| 1 | A new access token makes the app reload the academy and show a full-screen spinner. This would remove the open screen and could lose typed text. | F6-T1
| 2 | The recovery flag lives only in memory, so a reload during reset may open the workspace without a new password. | F3-T5
| 3 | The same sign-out handler deletes drafts whether or not the coach chose to sign out. | F6-T4
| 4 | No resend action for the confirmation email. | F5-T3
| 5 | A bad email link sets an account error that can replace a working signed-in screen. | F6-T6
| 6 | Minimum password is 10 characters; password fields cap input at 200; no show-password control. | F1-T2, T4, T8
| 7 | No change-password screen and no all-devices sign-out. The reset code does not explicitly end other sessions. | F8, F7-T3, F3-T6
## Service settings required before real coaches use it
Live values are Unknown: no hosted settings were read for this spec. Changing them needs access and, for paid items, spend. Neither is done by this document.
| Setting | Required
| Email sending | Own SMTP provider with a verified sending domain. Set the hourly limit for pilot size. Provider and price not yet chosen.
| Email confirmation | On. Anonymous sign-in off.
| Password policy | Minimum 15. No required character types.
| Leaked password protection | On. Needs Supabase Pro or higher.
| Password change | Require current password.
| Redirect addresses | Only the production web origin, the agreed test origin and the two Android app links.
| Rate limits | Record the live values and test the rate-limit message.
| Test environment | Run real-service cases only against a disposable or separate test project with test inboxes.
Sources: Supabase password security; Supabase production checklist on using your own SMTP; a third-party guide reports the built-in mailer allows 2 emails an hour, to team members only.
## Quality targets
- Devices: current and previous major versions of Chrome on Android and Safari on iPhone, plus current desktop Chrome. Android app checks apply on a physical phone only if the app is released.
- Speed (volume check X7 and release check): sign-in to usable Today within 4 seconds for 95 of 100 attempts on a throttled 4G profile.
- Accessibility: WCAG 2.2 level AA for these screens.
- Offline: no offline sign-in. Show an honest state and keep typed entries.
- Public sign-up stays open to any email; the pilot is limited by who gets the link. Before wider promotion, add bot protection and review failed-attempt limits. NIST caps consecutive failed attempts per account; whether the service settings meet that is unverified, so it is a known open risk for the pilot.
## Test accounts
Fictional data, .test addresses, fixed IDs, reset before each run. Passwords come from the test environment and are never written in this document.
| Key | Account state
| L01 | Unverified coach
| L02 | Verified, no academy
| L03 | Ready coach with small academy
| L04 | Second ready coach with a different academy
| L05 | Parent-only account
| L06 | One account with coach and parent records
| L07 | Older account with a 10-character password
| L08 | Coach signed in on two devices
| L09 | Coach with unsent attendance and feedback drafts
| L10 | Inputs: unknown email, mixed-case duplicate, 14, 15 and 64 character and Unicode passwords, breached password
| L11 | Links: valid, expired, used, superseded, altered, wrong device
Build order: add L01 to L09 to the identity seed pack S1; create accounts through the Auth service (create L07 before raising the minimum in the disposable project); capture emails in the local mail catcher; add a command that expires or revokes sessions only on a disposable target. Real delivery and device cases need real inboxes and phones.
## Build order and definition of done
- Write failing tests for gaps 1, 2 and 3.
- Fix session and recovery behaviour (F6, F3).
- Password rules and screens (F1, F2), then resend (F5).
- Sign-out and change password (F7, F8).
- Confirm academy setup and isolation (F4, F9).
- Run real-service and device cases.
- An independent reviewer, preferably a different model, checks results against this spec.
Existing tests that assume a 10-character minimum or the old wording must be updated to this spec, with each change listed for review. Login is Done only when all cases and listed standard checks pass with evidence. Skipped or not run never counts as passed.
## Size and estimate
| Login | Value
| Features | 9
| Specific cases | 51
| Standard checks | 146
| AI tokens, base (range) | about 50 million (25 to 150 million)
| AI cost, base (range) | about $29 ($14 to $86)
Same uncalibrated method as the main tab. It excludes test data build, email provider, devices and people’s time.
## Technical appendix
| Term | What it is and why it is used | Where it fits, PM mental model and example
| Session and tokens | A short-lived access token proves who is calling; a refresh token gets a new one, so people need not keep typing passwords | Between app and server. Like a day pass renewed at the desk. Renewal should be invisible to a coach typing feedback.
| PKCE | A secret kept by the browser or app that started an email-link request, so a stolen link alone is not enough | Recovery and confirmation links. Like a claim ticket torn in two. A reset started on a laptop cannot finish on a phone.
| RLS | Row Level Security: database rules on which rows each account may touch | Behind every API call. A lock on each file, not just the front door. Coach A’s request for Coach B’s students returns nothing.
| SMTP | The standard way an app hands email to a sending service | Auth → email provider → inbox. The courier for confirmation and reset emails.
