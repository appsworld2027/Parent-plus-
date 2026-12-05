# S-06 Promise language refused on stage approval

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-06. Features: CP-F11. Level: U. Phase: V7. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Given a stage that says "will master by age 6", when approving, then it is refused: "reads as a promise"

## Given / When / Then
- **Given** a stage titled "will master by age 6".
- **When** the coach approves the stage.
- **Then** approval is refused with "reads as a promise" and the stage stays Draft.

## Fixtures (fictional only)
stage texts: "will master by age 6", "will be fluent by June", "best in class", neutral "Rolls a coil"

## Expected screens (prototype v4 view)
`paths` approve action. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- mixed case "WILL MASTER"
- Hindi equivalent
- promise inside a sign line
- neutral wording approves
- the guard cannot be bypassed by direct call

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- Not applicable: X2, X3, X4, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `none yet`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-06`, written by the lane that builds V7 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v7/`.
