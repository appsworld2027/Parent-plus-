# S-29 UPI amount, I paid, single receipt on double confirm

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-29. Features: CP-I3 CP-I4. Level: U D. Phase: V5. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: UPI link opens with the right amount; parent taps "I paid"; coach confirms once; double confirm creates one receipt

## Given / When / Then
- **Given** an invoice of a known amount.
- **When** the parent opens the UPI link, taps I paid, and the coach confirms twice.
- **Then** the link carries the right amount; one receipt exists after a double confirm.

## Fixtures (fictional only)
invoice Rs 1,200; VPA coach@upi (fictional)

## Expected screens (prototype v4 view)
`upi`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- bad VPA
- zero or negative amount
- long note truncated
- amount tampered in URL (server value wins)
- double confirm
- no card or bank data stored

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X3 Safe saving: apply to this scenario (see negatives above).
- Not applicable: X2, X4, X5, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/fee-receipts.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-29`, written by the lane that builds V5 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v5/`.
