# S-32 Follow-up cannot close with balance

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-32 (CP-I7); prototype v4 view `followups`, A.close. Features: CP-I7. Level: U (plus D). Phase: V5. Owners: P36, P40. Status: 10 PASS, 1 BLOCKED-BY P36 (5 Dec 2026).

> Pack text: Follow-up "Paid, recorded" cannot close while a balance remains.

## Given / When / Then
- **Given** a fee follow-up for the Nov 2026 invoice (Rs 1,200) with receipts of 119700 paise recorded, so 300 paise (Rs 3) is still owed.
- **When** the coach picks "Paid, recorded".
- **Then** it is refused and the follow-up stays open; after the last 300 paise is recorded it closes with outcome "Paid, recorded".

## Fixtures (fictional only)
Same academy as S-29. Receipts 119700 then 300; variants 119999 plus 1; credit note 30000 after a receipt of 90000.

## Expected screens (prototype v4)
View `followups`: heading "Follow-up queue", sub line "An item closes only when you record an outcome."; each item shows "Open record" and the outcome buttons "Paid, recorded", "Parent replied", "No longer needed" (product also offers "Done"); a closed item shows "Closed: <outcome>"; empty list "No follow-ups."; refusal message "The invoice still has a balance. Record the receipt first." Offline: nothing closes.

## Negative and boundary cases
- N1 balance 300 refuses, zero accepts: S-32 T1.
- N2 Rs 1 owed refuses, zero accepts: S-32 T2.
- N3 other outcomes close with a balance: S-32 T3.
- N4 a credit note that clears the balance lets it close: S-32 T4.
- N5 receipt reversed before closing refuses again: S-32 T5.
- N6 follow-up without an invoice closes: S-32 T6.
- N7 unknown or blank outcome refused: S-32 T7; closed item cannot close again: S-32 T8.
- N8 direct table write, stranger, other owner, parent refused: S-32 T9.
- N9 the coach sees the prototype refusal message, not a generic error: S-32 T11 (open gap).
- Open product question (not tested): a closed follow-up whose receipt is reversed later stays closed in the builder; the pack is silent.

## X1 to X10
- X3 Safe saving: refusal leaves the item open, no half state (N1, N5, N8).
- X5 Access: only the owning coach closes (N8).
- Not applicable: X1, X2, X4, X6, X7, X8, X9, X10 because outcomes are a fixed list, there is no free text or history screen here; the offline case belongs to the follow-up screen leg NOT RUN.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-32-T1..T9 | db | `testing/v4/oracle/money/S-32-followup-cannot-close-with-balance.test.ts` | close rules and access | PASS |
| S-32-T10 | unit | same | outcomes offered | PASS |
| S-32-T11 | unit | same | refusal message shown to the coach | BLOCKED-BY P36 |
| builder legs | db | `testing/v4/db/money/money-database.test.ts` | builder tests (not independent) | PASS, not counted |
