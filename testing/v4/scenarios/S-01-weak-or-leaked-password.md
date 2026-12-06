# S-01 Weak or leaked password refused (CP-A1, v4 view `signup`)
Source: 05-scenarios.md S-01; prototype v4 `badPw`, `A.signupdo`. Status: tests written, see `testing/v4/unit/auth/S-01-signup-password.test.ts`.
Fixtures (fictional): email `meera.sample@creative.test`; passwords `short-pass-14c` (14), `correct horse battery` (21), `my-password-is-long` (contains "password"), `qwerty-qwerty-qwerty`, `Tulip-lantern-orbit` (19).
## Given / When / Then
1. Given the sign-up form, when the password has 14 characters, then M3 "Choose a password with at least 15 characters. A few unrelated words work well." shows and no account request is made.
2. Given 15 characters that contain `password`, `123456` or `qwerty` (any case), when submitted, then M5 "This password is too easy to guess or has appeared in a data leak. Choose a different one." shows; nothing is created.
3. Given a password the service itself rejects (`weak_password`), then the same M5 shows; the form keeps the email; nothing is created.
4. Given different confirm value, then M4 "The passwords do not match." Order: M3, then M5, then M4.
5. Given an invalid email, then M1; empty password, then M2.
6. Given a valid password and no network, then M11 and no account (X-fail/recovery: entries kept).
7. Given a valid password, when submitted, then exactly one account request is made with the trimmed, lower-cased email and the Check-your-email view opens (M7).
Boundary: 15 characters exactly passes; length counts characters not bytes (15 emoji pass the length rule; the 72-byte service limit still refuses over-long, existing rule).
Negative: refusal never calls the service (no account, no email sent). Password never appears in a message.
X-notes: X1 empty/loading n/a; X2 refusal shows once, form values kept; X3 permissions n/a (pre-auth); X5 same neutral M7 for new and existing email; X7 offline = case 6; X9 accessibility: message in an alert/status text, show/hide password toggle keeps value.

## Launch-only tests (DEBT-21)
Pre-launch there is no local banned-word password rule (founder decision, AGENTS.md section 8, '5 Dec 2026 (evening)'). Browser tests T25 (3 passwords containing password, 123456 or qwerty show M5 locally, zero requests) and T26 (M5 before M4) moved verbatim to `testing/v4/launch/S-01-launch.spec.ts`; run `npm run check:v4-launch`; move back at launch. They currently fail by assertion because the rule is off, which is intended.
