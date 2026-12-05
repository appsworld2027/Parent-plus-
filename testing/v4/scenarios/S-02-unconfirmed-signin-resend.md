# S-02 Unconfirmed sign-in message, 60s resend

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-02. Features: CP-A2. Level: B. Phase: V1. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Given an unconfirmed account, when signing in, then "Open your confirmation email" appears; resend is limited to once per 60 seconds; a link opened on another device does not sign in

## Given / When / Then
- **Given** an account whose email is not confirmed.
- **When** the owner signs in, taps Resend twice within 60 s, then opens the confirmation link on another device.
- **Then** "Open your confirmation email" appears; the second resend within 60 s is refused with the wait shown; the other device does not sign this device in.

## Fixtures (fictional only)
account unverified@creative.test (password "unverified" in prototype)

## Expected screens (prototype v4 view)
`welcome`, `checkmail` ("Resend in 60 s"). Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- resend at 59 s refused, at 61 s allowed
- wrong password gives the generic message (no account hint)
- offline sign-in refused, no false success

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X3 Safe saving: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- X10 Connection: apply to this scenario (see negatives above).
- Not applicable: X2, X4, X6, X7, X8, X9 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `e2e/acceptance/login-signin-verification.spec.ts`.
- V4 test (independent): `testing/v4/e2e/` named with title prefix `S-02`, written by the lane that builds V1 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v1/`.
