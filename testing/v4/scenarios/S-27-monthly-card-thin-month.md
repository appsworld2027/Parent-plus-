# S-27 Monthly card thin month, approval withdrawn on change

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-27. Features: CP-F14. Level: U B. Phase: V7. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Monthly card on a thin month says little was noted and implies nothing; if records change after approval, approval is withdrawn and recheck is required

## Given / When / Then
- **Given** a month with very few recorded observations.
- **When** the coach drafts, approves, then records change.
- **Then** the card says little was noted and implies nothing; approval is withdrawn when records change and a recheck is required.

## Fixtures (fictional only)
child with 1 observation; later one more attendance edit

## Expected screens (prototype v4 view)
`card`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- zero observations
- promise words
- card visible to parent only after approval
- edit after approve withdraws
- no diagnosis or labels

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X2 Screen states: apply to this scenario (see negatives above).
- X9 History: apply to this scenario (see negatives above).
- Not applicable: X1, X3, X4, X5, X6, X7, X8, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/monthly-report.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-27`, written by the lane that builds V7 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v7/`.
