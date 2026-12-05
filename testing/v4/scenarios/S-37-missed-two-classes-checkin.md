# S-37 Missed 2 classes check-in, dismiss hides

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-37. Features: CP-H4. Level: U B. Phase: V4. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Missed the last 2 recorded classes: kind check-in appears with a fact only; sending is in-app; dismiss hides it

## Given / When / Then
- **Given** a child who missed the last 2 recorded classes.
- **When** the coach opens Today.
- **Then** a kind check-in appears with a fact only; sending is in-app; dismiss hides it.

## Fixtures (fictional only)
Aarav absent 2 of last 2; Kiara absent 1

## Expected screens (prototype v4 view)
`today` check-ins. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- 2 absences non-consecutive in records
- excused counts? (record)
- dismissed does not reappear for the same pair
- no WhatsApp button

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X5 Access: apply to this scenario (see negatives above).
- X8 Usability: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X3, X4, X6, X7, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/checkins.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-37`, written by the lane that builds V4 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v4/`.
