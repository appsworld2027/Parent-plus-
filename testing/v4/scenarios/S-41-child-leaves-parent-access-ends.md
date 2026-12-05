# S-41 Child leaves, parent access ends, restore no re-enable

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-41. Features: CP-C5. Level: D. Phase: V3. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Child leaves with end date: parent access ends; history kept; restore does not re-enable parent access

## Given / When / Then
- **Given** a child with an end date.
- **When** the end date passes and the coach later restores the child.
- **Then** parent access ends; history is kept; restore does not re-enable parent access.

## Fixtures (fictional only)
Ria leaves 30 Nov; restored 5 Dec

## Expected screens (prototype v4 view)
`leave`, `students`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- end date before start refused
- parent token stops working
- restore needs a new invite

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X5 Access: apply to this scenario (see negatives above).
- X9 History: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X3, X4, X6, X7, X8, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/roster-lifecycle.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-41`, written by the lane that builds V3 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v3/`.
