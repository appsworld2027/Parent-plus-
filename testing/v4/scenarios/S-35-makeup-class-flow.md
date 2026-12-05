# S-35 Make-up request/propose/accept, full class refused

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-35. Features: CP-D10. Level: D B. Phase: V4. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Make-up: eligible, parent requests, coach proposes, parent accepts; a full class refuses; original absence never changes

## Given / When / Then
- **Given** a missed class marked eligible.
- **When** the parent requests, the coach proposes, the parent accepts; then a full class is proposed.
- **Then** the flow completes; a full class is refused; the original absence never changes.

## Fixtures (fictional only)
absent Ria on 21 Nov; make-up slot with capacity 8/8 and 7/8

## Expected screens (prototype v4 view)
`makeups`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- accept after slot filled refused
- expired proposal
- two requests for one absence
- other child cannot accept

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X3 Safe saving: apply to this scenario (see negatives above).
- X4 Two devices: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/makeup-classes.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-35`, written by the lane that builds V4 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v4/`.
