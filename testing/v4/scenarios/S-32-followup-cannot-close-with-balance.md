# S-32 Follow-up cannot close with balance

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-32. Features: CP-I7. Level: U. Phase: V5. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Follow-up "Paid, recorded" cannot close while a balance remains

## Given / When / Then
- **Given** a fee follow-up for an invoice with a balance.
- **When** the coach picks Paid, recorded.
- **Then** closing is refused while a balance remains; allowed after the balance is zero.

## Fixtures (fictional only)
follow-up linked to invoice with balance 300

## Expected screens (prototype v4 view)
`followups`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- other outcomes close normally
- balance changes after close reopens? (record decision)
- direct API close refused

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X3 Safe saving: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X4, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/followups.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-32`, written by the lane that builds V5 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v5/`.
