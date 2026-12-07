# S-30 Part payment, receipt reversal, reason required

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-30 (CP-I5); prototype v4 views `inv` and `reverse`. Features: CP-I5. Level: D B. Phase: V5. Owners: P36, P40. Status: **PASS** for the oracle tests (5 Dec 2026) and the browser legs B1-B13 under `V4_STRICT=1` (6 Dec 2026, P99).

> Pack text: Part payment and receipt reversal: original kept, balance recalculated, reason required.

## Given / When / Then
- **Given** invoice Rs 1,200, a receipt of Rs 500 recorded on 5 Nov 2026 (balance Rs 700).
- **When** the coach reverses that receipt with the reason "Cheque bounced".
- **Then** the original receipt row stays (amount 50000), a reversal row stores the reason, the coach and the time, the balance is Rs 1,200 again; a blank reason is refused; a second reversal is refused and keeps the first reason.

## Fixtures (fictional only)
Same academy as S-29 (Oracle Studio, Oracle Child, parent, stranger, other owner). Receipts: 500, then 300 (balance 400), reverse 300 (balance 700). Receipt above balance: 70001 paise when 70000 is owed.

## Expected screens (prototype v4)
View `inv`: pills "Balance Rs 700", state Due/Overdue/Paid/Voided; "Receipts" list with each amount, date, mode and, when reversed, "reversed: <reason>" and a "Reversed" pill; "Record a receipt" form (amount, date, How: UPI (outside app) / Cash / Bank transfer, "Save receipt"). View `reverse`: heading "Reverse receipt", line "Rs 500. A reversal is not a refund. The original is kept.", "Reason (required)", button "Reverse". Messages: "A reason is required.", "Already reversed.", "That is more than the balance. Overpayment rules are not decided (D-23).", "Enter an amount above zero with up to 2 decimals.", "The date cannot be empty or in the future.", "Receipt saved.". Offline: "Not saved. Your entry is still here."

## Negative and boundary cases
- N1 part payments add up and the third one is refused once nothing is due: S-30 T1.
- N2 reversal keeps the original, restores the balance, stores reason, actor, time: S-30 T2.
- N3 reason empty, spaces, tab or null is refused and the receipt stays live: S-30 T3.
- N4 second reversal refused, first reason kept, same retry accepted once: S-30 T4.
- N5 reversing one of two receipts recalculates only that part: S-30 T5.
- N6 receipt above the balance, zero, negative, future date refused: S-30 T6.
- N7 parent, stranger and other academy owner cannot reverse: S-30 T7.
- N8 receipts and reversals cannot be edited or deleted directly (append only): S-30 T8.
- N9 reverse screen copy and "reason required": S-30 T9.

## X1 to X10
- X1 Input: amount, date and reason limits (N3, N6).
- X3 Safe saving: a retried reversal records once (N4).
- X5 Access: only the owning coach reverses (N7).
- X9 History: reversal row holds reason, actor, time; originals never change (N2, N8).
- Not applicable: X2, X4, X6, X7, X8, X10 because the scenario has no list state, sharing, media or connection state; the offline message ("Not saved. Your entry is still here.") is NOT RUN: the app keeps the v3 pending-save recovery instead.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-30-T1..T8 | db | `testing/v4/oracle/money/S-30-part-payment-reversal.test.ts` | part payment, reversal, reason, twice, partial, limits, access, append only | PASS |
| S-30-T9 | unit (source copy) | same | reverse screen copy | PASS |
| builder legs | db | `testing/v4/db/money/money-database.test.ts` | builder tests (not independent) | PASS, not counted |
| S-30-B1..B13 | browser | `testing/v4/e2e/S-30-browser.spec.ts` | balances, part payments, reversal, reason, v4 copy (reverse line, plain messages, "reversed: <reason>", Save receipt) | PASS (strict, fixture backend) |
