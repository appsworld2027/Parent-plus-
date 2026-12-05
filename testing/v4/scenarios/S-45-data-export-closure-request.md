# S-45 Data export and closure request verification

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-45. Features: CP-M7. Level: D. Phase: V8. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Data export and closure request: verified, nothing deleted until verification; retention rule applies

## Given / When / Then
- **Given** a data export or closure request.
- **When** it is created and later verified.
- **Then** nothing is deleted until verification; the retention rule applies.

## Fixtures (fictional only)
request by owner; unverified requester

## Expected screens (prototype v4 view)
`data-requests`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- unverified refused
- duplicate request once
- export contains only own academy

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X3 Safe saving: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- X9 History: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X4, X6, X7, X8, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/data-requests.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-45`, written by the lane that builds V8 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v8/`.
