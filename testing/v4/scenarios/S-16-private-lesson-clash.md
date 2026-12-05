# S-16 Private lesson clash / venue travel warning

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-16. Features: CP-N1. Level: U B. Phase: V4. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: A private lesson overlaps a batch, or two venues are under 30 minutes apart; then My Week shows a clash or a warning; no student data is shown for other academies

## Given / When / Then
- **Given** a private lesson overlapping a batch, or two venues under 30 minutes apart.
- **When** the coach opens My Week.
- **Then** a clash or a travel warning shows; other academies' student data never appears.

## Fixtures (fictional only)
batch Sat 5 to 6; lesson 5:30; venues A and B 20 min apart

## Expected screens (prototype v4 view)
`myweek`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- exactly 30 min apart (no warning) vs 29
- all-day events
- coach in two academies sees each separately
- no child names for other academies

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X5 Access: apply to this scenario (see negatives above).
- X8 Usability: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X3, X4, X6, X7, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/my-week.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-16`, written by the lane that builds V4 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v4/`.
