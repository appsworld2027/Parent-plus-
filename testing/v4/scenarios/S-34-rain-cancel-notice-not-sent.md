# S-34 Rain cancel, notice not yet sent, restore no duplicate

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-34. Features: CP-D8. Level: B. Phase: V1. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Heavy rain cancels a class: status Cancelled, notice "not yet sent" until sent in app once; restore creates no duplicate

## Given / When / Then
- **Given** a scheduled class.
- **When** the coach cancels for heavy rain, then restores it.
- **Then** status Cancelled, notice shows "not yet sent" until sent in app once; restore creates no duplicate class.

## Fixtures (fictional only)
one class Sat 5 pm

## Expected screens (prototype v4 view)
`classes` cancel. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- send twice sends once
- restore after the class time
- cancel a past class refused
- notice is in-app only

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X3 Safe saving: apply to this scenario (see negatives above).
- X9 History: apply to this scenario (see negatives above).
- X10 Connection: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X4, X5, X6, X7, X8 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/cancel-reason.test.ts`.
- V4 test (independent): `testing/v4/e2e/` named with title prefix `S-34`, written by the lane that builds V1 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v1/`.
