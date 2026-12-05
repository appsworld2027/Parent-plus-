# S-40 Assistant limited to first-time attendance

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-40. Features: CP-L2. Level: D. Phase: V6. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Assistant can take first-time attendance only; cannot correct, see fees, or message parents

## Given / When / Then
- **Given** a user with the Assistant role.
- **When** they try to correct attendance, open fees, or message parents.
- **Then** only first-time attendance is allowed; the rest is denied in the UI and by the database.

## Fixtures (fictional only)
roles Owner, Admin, Coach, Assistant

## Expected screens (prototype v4 view)
`staff`, `attendance`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- direct API calls denied
- role change takes effect after refresh
- assistant sees only assigned batches

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X5 Access: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X3, X4, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/staff-assistant-rules.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-40`, written by the lane that builds V6 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v6/`.
