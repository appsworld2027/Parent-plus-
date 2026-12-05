# S-09 48h seat hold, competing accepts, expiry

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-09. Features: CP-J2. Level: D. Phase: V6. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Accept holds one seat for 48 hours; when two accepts compete for the last seat, then the second is refused and offered another time; hold expiry returns the seat

## Given / When / Then
- **Given** one seat left in a batch and two parents who accept a trial.
- **When** both accept; one hold ages past 48 hours.
- **Then** the first accept holds the seat for 48 h, the second is refused and offered another time; on expiry the seat returns.

## Fixtures (fictional only)
capacity 8, 7 enrolled; two trial requests

## Expected screens (prototype v4 view)
`trials`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- accept at 47h59m vs 48h01m
- both accepts in the same second (exactly one wins)
- accept after the batch is archived
- coach declines releases at once
- other academy cannot see the hold

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X3 Safe saving: apply to this scenario (see negatives above).
- X4 Two devices: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/trial-enrolment.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-09`, written by the lane that builds V6 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v6/`.
