# S-42 Camp with kit fee separate lines, cancel notifies

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-42. Features: CP-J7 CP-J8. Level: D B. Phase: V7. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Camp with kit fee: capacity, fee and kit appear as separate invoice lines; cancellation notifies enrolled families

## Given / When / Then
- **Given** a camp with capacity, fee and a kit fee.
- **When** a family enrols and the camp is later cancelled.
- **Then** capacity, fee and kit appear as separate invoice lines; cancellation notifies enrolled families.

## Fixtures (fictional only)
camp cap 10, fee 2000, kit 300

## Expected screens (prototype v4 view)
`camp`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- capacity exceeded refused
- kit optional
- refund is not automatic
- notification in-app only

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X3 Safe saving: apply to this scenario (see negatives above).
- Not applicable: X2, X4, X5, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `none yet`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-42`, written by the lane that builds V7 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v7/`.
