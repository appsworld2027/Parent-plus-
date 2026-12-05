# S-12 Waitlist offer to oldest, one at a time

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-12. Features: CP-J4. Level: U B. Phase: V6. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Seat opens; offer goes to the oldest waiting family; decline or no reply removes them; only one offer at a time

## Given / When / Then
- **Given** a full batch with three waiting families.
- **When** a seat opens.
- **Then** the offer goes to the oldest waiting family only; decline or no reply removes them; the next family is offered only then.

## Fixtures (fictional only)
waitlist A (oldest), B, C

## Expected screens (prototype v4 view)
`trials`, waitlist section. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- two seats open at once
- oldest already enrolled elsewhere
- reply after offer expired is refused
- coach cannot offer out of order without reason

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X3 Safe saving: apply to this scenario (see negatives above).
- X4 Two devices: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X5, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/trial-enrolment.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-12`, written by the lane that builds V6 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v6/`.
