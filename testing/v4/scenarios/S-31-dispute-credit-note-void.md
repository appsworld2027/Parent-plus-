# S-31 Dispute, credit note cap, void rule

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-31. Features: CP-I6. Level: D. Phase: V5. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Dispute opened; credit note of an amount not above balance; void only when all receipts reversed

## Given / When / Then
- **Given** an invoice with a dispute.
- **When** the coach issues a credit note and tries to void.
- **Then** a credit note cannot exceed the balance; void is allowed only when all receipts are reversed.

## Fixtures (fictional only)
invoice 1,200 with receipt 500

## Expected screens (prototype v4 view)
`invoice` dispute. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- credit note equal to balance ok, one rupee over refused
- void with a live receipt refused
- dispute needs a reason

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X9 History: apply to this scenario (see negatives above).
- Not applicable: X2, X3, X4, X5, X6, X7, X8, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/fee-disputes-candidate.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-31`, written by the lane that builds V5 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v5/`.
