# S-31 Dispute, credit note cap, void rule

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-31 (CP-I6); prototype v4 view `inv`, section "Corrections" (A.dispute, A.credit, A.void). Features: CP-I6 (and CP-I5 for void). Level: D. Phase: V5. Owners: P36, P40. Status: 10 PASS, 1 BLOCKED-BY P36 (5 Dec 2026).

> Pack text: Dispute opened; credit note of an amount not above balance; void only when all receipts reversed.

## Given / When / Then
- **Given** invoice Rs 1,200 with a live receipt of Rs 500 (balance Rs 700).
- **When** the coach opens a dispute, issues credit notes and tries to void.
- **Then** a dispute needs a reason; a credit note of Rs 700 is accepted and Rs 701 is refused; void is refused while the Rs 500 receipt is live and succeeds with a reason after it is reversed; a voided invoice owes Rs 0.

## Fixtures (fictional only)
Same academy as S-29. Credit amounts 70000 and 70100 paise, 20000 (Goodwill), 100000 (Fee waived). Void reasons "Wrong child", "Issued in error".

## Expected screens (prototype v4)
View `inv`: pills "Dispute Open", "Credit note Rs 700", "Voided"; note "Voided: <reason>"; "Corrections" with "Reason (required)", buttons "Void invoice", "Credit Rs 500" (asks "This lowers what the family owes by Rs 500."), "Open dispute" / "Resolve dispute", "Preview receipt to this family". Messages: "A reason is required.", "Credit cannot exceed the balance.", "Reverse every receipt before voiding." A voided invoice shows no Corrections and balance Rs 0. Offline: the action is refused, nothing recorded.

## Negative and boundary cases
- N1 dispute needs a reason to open and to resolve; money unchanged: S-31 T1.
- N2 credit equal to balance accepted, one rupee over refused: S-31 T2.
- N3 credit needs reason, positive amount, something due: S-31 T3.
- N4 retried credit note counts once: S-31 T4.
- N5 void refused with a live receipt, needs a reason, allowed after reversal: S-31 T5.
- N6 a voided invoice accepts no receipt, credit, dispute or I paid: S-31 T6.
- N7 reconciliation ignores a voided invoice: S-31 T7; the invoice balance of a voided invoice is 0: S-31 T7b (open gap).
- N8 receipts after a credit note cannot exceed what remains: S-31 T8.
- N9 other owner, parent, stranger refused: S-31 T9.

## X1 to X10
- X1 Input: credit amount boundaries and reasons (N2, N3).
- X3 Safe saving: retried credit note once (N4).
- X5 Access: only the owning coach (N9).
- X9 History: void reason and actor stored; dispute state with reason (N1, N5).
- Not applicable: X2, X4, X6, X7, X8, X10 because there is no list, sharing, media or connection state in this scenario.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-31-T1..T6, T7, T8, T9 | db | `testing/v4/oracle/money/S-31-dispute-credit-note-void.test.ts` | dispute, credit cap, void rule, access | PASS |
| S-31-T7b | db | same | balance of a voided invoice is 0 | BLOCKED-BY P36 |
| S-31-T10 | unit (source copy) | same | prototype refusal messages | PASS |
| builder legs | db/unit | `testing/v4/db/money/money-database.test.ts`; `testing/v4/unit/money/money-rules.test.ts` | builder tests (not independent) | PASS, not counted |
