# S-10 Propose time, no reply, Expired, closed locks

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-10. Features: CP-J2. Level: U B. Phase: V6. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Propose another time; no reply; then status becomes Expired and no further action is allowed on a closed request

## Given / When / Then
- **Given** a trial request in Proposed.
- **When** nobody replies until expiry; then the coach tries to accept.
- **Then** status becomes Expired and no action is allowed on a closed request (Accepted/Cancelled/Declined/Expired are final).

## Fixtures (fictional only)
request Proposed at T0, expiry window per D-rule

## Expected screens (prototype v4 view)
`trials` ("Sample: it expires"). Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- every action on every closed state refused
- cancel by parent after expiry refused
- stale screen action rejected with reload hint

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X3 Safe saving: apply to this scenario (see negatives above).
- X4 Two devices: apply to this scenario (see negatives above).
- X10 Connection: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X5, X6, X7, X8, X9 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/trial-requests.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-10`, written by the lane that builds V6 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v6/`.
