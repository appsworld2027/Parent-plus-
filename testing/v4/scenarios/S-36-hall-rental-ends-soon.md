# S-36 Hall rental ends within 45 days warns

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-36. Features: CP-N2. Level: U. Phase: V6. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Hall rental ends within 45 days: venue note warns

## Given / When / Then
- **Given** a venue with a rental end date.
- **When** the end date is within 45 days.
- **Then** the venue note warns; at 46 days no warning.

## Fixtures (fictional only)
end dates today+44, +45, +46

## Expected screens (prototype v4 view)
`venues`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- past end date
- no end date
- two venues

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- Not applicable: X2, X3, X4, X5, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/venue-reschedule.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-36`, written by the lane that builds V6 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v6/`.
