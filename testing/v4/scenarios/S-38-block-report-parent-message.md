# S-38 Block/report parent message, private case

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-38. Features: CP-H2 CP-M6. Level: D B. Phase: V4. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Parent message: coach can block or report; report opens a private case triaged independently of the academy

## Given / When / Then
- **Given** a parent message to the coach.
- **When** the coach blocks or reports it.
- **Then** block stops further messages; report opens a private case triaged independently of the academy.

## Fixtures (fictional only)
thread with parent P1

## Expected screens (prototype v4 view)
`thread`, support cases. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- blocked parent cannot send
- reported text hidden from academy staff
- owner cannot read the triage case
- double report once

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X3 Safe saving: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- X9 History: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X4, X6, X7, X8, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/parent-messages.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-38`, written by the lane that builds V4 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v4/`.
