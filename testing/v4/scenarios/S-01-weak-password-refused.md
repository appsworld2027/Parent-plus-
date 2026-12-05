# S-01 Weak/leaked password refused

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-01. Features: CP-A1. Level: U B. Phase: V1. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Given sign-up, when the password is under 15 characters or leaked, then it is refused with the exact message and nothing is created

## Given / When / Then
- **Given** a visitor on Sign up with a fresh email.
- **When** they submit a password under 15 characters, then a known-leaked one (for example "password123456789").
- **Then** each is refused with the exact copy and no account row, session or email is created.

## Fixtures (fictional only)
email meera@creative.test (fictional); passwords: 14 chars, 15 chars valid, leaked list entry, spaces only, emoji-only

## Expected screens (prototype v4 view)
prototype `welcome` > sign up; message M[1]. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- exactly 15 characters accepted
- 14 refused
- 128+ characters
- paste with trailing space
- leaked check offline fails closed (refuse, say why)
- double tap on Create creates one account

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X3 Safe saving: apply to this scenario (see negatives above).
- X10 Connection: apply to this scenario (see negatives above).
- Not applicable: X2, X4, X5, X6, X7, X8, X9 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/auth.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-01`, written by the lane that builds V1 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v1/`.
