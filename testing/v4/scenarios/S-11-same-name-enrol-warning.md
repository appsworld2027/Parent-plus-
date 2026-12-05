# S-11 Same-name enrol warns, never merges

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-11. Features: CP-J3. Level: D B. Phase: V6. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Enrol after trial when a child with the same name exists, then a warning appears and records are never merged by name; parent confirmation is required

## Given / When / Then
- **Given** a trial child named like an enrolled child.
- **When** the coach enrols after the trial.
- **Then** a warning appears, records are never merged by name, and the parent must confirm the link.

## Fixtures (fictional only)
two children named "Aarav" in the academy

## Expected screens (prototype v4 view)
`trials`, `students`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- different parents same name
- same parent two children same name
- merge attempted by API is denied
- enrol twice creates one enrolment

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X3 Safe saving: apply to this scenario (see negatives above).
- X4 Two devices: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/trial-guards.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-11`, written by the lane that builds V6 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v6/`.
