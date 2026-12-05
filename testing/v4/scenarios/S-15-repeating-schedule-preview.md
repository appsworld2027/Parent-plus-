# S-15 Repeating schedule preview, skip holidays, idempotent retry

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-15. Features: CP-D2. Level: U B. Phase: V4. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Repeating schedule preview lists dates, skips holidays and existing classes; retry creates no duplicates; changing the rule requires new preview

## Given / When / Then
- **Given** a coach setting a weekly repeating class.
- **When** they preview, retry a lost save, then change the rule.
- **Then** preview lists dates and skips holidays and existing classes; retry creates no duplicates; a changed rule requires a new preview.

## Fixtures (fictional only)
weekly Sat 5 pm for 8 weeks; one holiday; one existing class

## Expected screens (prototype v4 view)
`classes` repeat. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- 0 or 53 occurrences
- DST-free but month-end
- two rules overlapping
- rule changed after preview refused
- offline refused

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X3 Safe saving: apply to this scenario (see negatives above).
- X4 Two devices: apply to this scenario (see negatives above).
- X10 Connection: apply to this scenario (see negatives above).
- Not applicable: X2, X5, X6, X7, X8, X9 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/repeating-classes.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-15`, written by the lane that builds V4 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v4/`.
