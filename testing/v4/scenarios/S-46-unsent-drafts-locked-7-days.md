# S-46 Unsent drafts locked 7 days, sign-out warnings

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-46. Features: CP-A4. Level: B. Phase: V1. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Session ends with unsent drafts: drafts stay locked to that coach up to 7 days; sign out of this device warns; sign out everywhere requires confirm

## Given / When / Then
- **Given** a session ending with unsent drafts.
- **When** the coach signs out of this device, or everywhere.
- **Then** drafts stay locked to that coach up to 7 days; sign out of this device warns; sign out everywhere requires confirm.

## Fixtures (fictional only)
two unsent drafts; second device signed in

## Expected screens (prototype v4 view)
`more` sign out. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- day 7 vs 8
- other coach cannot read the draft
- confirm cancelled changes nothing

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X5 Access: apply to this scenario (see negatives above).
- X6 Navigation: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X3, X4, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `e2e/auth.spec.ts`.
- V4 test (independent): `testing/v4/e2e/` named with title prefix `S-46`, written by the lane that builds V1 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v1/`.
