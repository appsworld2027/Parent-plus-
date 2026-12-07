# S-02 Unconfirmed account and resend (CP-A2, v4 views `welcome`, `checkmail`)
Source: 05-scenarios.md S-02; prototype `A.signin`, `V.checkmail`, `A.resend`, `A.otherdev`. Tests: `testing/v4/unit/auth/S-02-unconfirmed-resend.test.ts`.
Fixtures: `asha.sample@creative.test` unconfirmed; clock fixed at T0.
## Given / When / Then
1. Given an unconfirmed account, when signing in, then M9 "Open your confirmation email before signing in." shows with the resend control.
2. Given a confirmation email was just sent (T0), then Resend is disabled and reads "Resend confirmation email in 60 s"; at T0+59 s still disabled (1 s left); at T0+60 s enabled.
3. Given resend is allowed, when pressed, then M17 "If this email still needs confirming, a new message will arrive." and the 60 s wait restarts.
4. Given the service answers over_email_send_rate_limit on resend, then the same neutral M17 shows (no hint that the account exists) and the wait restarts.
5. Given the confirmation link is opened on another device, then this device is not signed in; it shows "We could not sign you in from this link. Try signing in. If your email is not confirmed yet, request a new link."
6. Given wrong password, then M8 "Check your email and password, then try again." (never says which part was wrong).
7. Given a reload during the wait, the wait persists (stored until-time, capped at now+60 s so a bad stored value cannot lock out).
Boundary: remaining seconds round up; stored until-time in the far future is capped; negative/NaN ignored.
Failure/recovery: no network on resend gives M11, wait not started. X-notes: X2 repeated taps while busy send once; X5 neutral wording; X9 disabled state announced via accessibilityState.
