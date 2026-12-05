# S-04 Unreadable register photo, no guessing

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-04. Features: CP-C3. Level: B. Phase: V6. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Given an unreadable register photo, then no field is guessed and the coach can type names; blank age stays blank

## Given / When / Then
- **Given** a coach importing a register photo.
- **When** the photo is unreadable, then readable with a blank age column.
- **Then** nothing is guessed from the unreadable photo and the coach can type names; a blank age stays blank, not 0.

## Fixtures (fictional only)
sample register photo and "unreadable photo" stub; vision provider faked

## Expected screens (prototype v4 view)
`import`, `scan`, `badscan`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- file over 20 MB refused with no attach
- non-image refused
- provider timeout shows retry
- rows are saved only after the coach checks every row

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X2 Screen states: apply to this scenario (see negatives above).
- X3 Safe saving: apply to this scenario (see negatives above).
- X10 Connection: apply to this scenario (see negatives above).
- Not applicable: X4, X5, X6, X7, X8, X9 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/roster-scan-model.test.ts`.
- V4 test (independent): `testing/v4/e2e/` named with title prefix `S-04`, written by the lane that builds V6 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v6/`.
