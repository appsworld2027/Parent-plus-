# S-29 UPI amount, I paid, single receipt on double confirm

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-29 (CP-I3, CP-I4); prototype v4 view `upi`. Features: CP-I3 CP-I4. Level: U D. Phase: V5. Owners of open gaps: P36, P40. Status: **PASS** for every oracle test below (run 5 Dec 2026); phone UPI app and Vercel screenshots NOT RUN.

> Pack text: UPI link opens with the right amount; parent taps "I paid"; coach confirms once; double confirm creates one receipt.

## Given / When / Then
- **Given** invoice Nov 2026 of Rs 1,200 (120000 paise) for batch Pottery, payee address coach@examplebank, payee name Oracle Studio.
- **When** the parent opens the pay screen and taps "I have paid", then the coach taps "Confirm receipt" three times (different request ids).
- **Then** the link is `upi://pay?pa=coach@examplebank&pn=Oracle%20Studio&am=1200.00&tn=Pottery%202026-11`; tapping "I have paid" changes no balance and creates no receipt; after the coach confirms there is exactly one receipt of 120000 paise (method upi), the balance is 0, and the other two confirms return the same receipt.

## Fixtures (fictional only)
Academy Oracle Studio (owner coach@oracle.test), child Oracle Child, parent parent@oracle.test (linked, approved), stranger and other-academy owner. Invoice 1,200 due 10 Nov 2026. Part payment variant: receipt of Rs 500 first, so the pay target is Rs 700 (70000 paise, `am=700.00`).

## Expected screens (prototype v4)
View `upi`. Heading "Pay by UPI · <child>" and sub line "Rs 1,200 due". Exact copy: "Plain UPI link. The app never moves money and never marks anything paid on its own."; parent button `Parent: “I have paid”` (product: "I have paid"); coach block "You check your bank" with "Confirm only when the money arrived. Tapping twice records one receipt." and button "Confirm receipt"; after confirm "Receipt recorded once."; second confirm "Already recorded. One receipt only."; when nothing is due "Nothing is due.". Parent sees "Sent. The coach will check and confirm." Offline: confirm is refused with nothing recorded. Empty: no pay button until the coach saved a UPI id.

## Negative and boundary cases
- N1 bad payee address (no @, spaces, empty) gives no link: S-29 T3.
- N2 zero or negative amount, blank payee gives no link: S-29 T3.
- N3 note or payee containing `&am=1&pa=thief@bank` cannot add or replace amount or payee: S-29 T4.
- N4 note longer than 50 characters is shortened, amount intact: S-29 T5.
- N5 amount comes from the server (Rs 700 after a part payment), note holds no child name: S-29 T7.
- N6 tapping "I paid" creates no receipt: S-29 T8; second tap is the same claim: S-29 T10.
- N7 double and triple confirm give one receipt: S-29 T9.
- N8 parent, stranger and other academy owner cannot confirm: S-29 T11; stranger and other family cannot claim or read the target: S-29 T12.
- N9 coach already recorded the full amount by hand, then confirms the claim: no second receipt: S-29 T13.
- N10 old claim confirmed again after its receipt was reversed: no new receipt: S-29 T14.
- N11 nothing due blocks another I paid; no card or bank columns exist: S-29 T15.

## X1 to X10 (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: the VPA, amount, payee and note limits (N1 to N4) are tested.
- X3 Safe saving: a double or triple confirm and a repeated "I paid" tap save once (N6, N7).
- X5 Access: only the linked parent can claim, only the owner can confirm (N8).
- X9 History: the receipt records method upi and the confirming coach (T9).
- Not applicable: X2, X4, X6, X7, X8, X10 because the scenario has no list, no sharing, no media and no schedule; the offline refusal is a screen leg NOT RUN.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-29-T1..T5 | unit | `testing/v4/oracle/money/S-29-upi-link-i-paid-single-receipt.test.ts` | link format, decimals, bad input, injection, 50 characters | PASS |
| S-29-T6 | unit (source copy) | same | prototype copy on UpiPayCard | PASS |
| S-29-T7..T15 | db | same | pay target, I paid, single receipt, access, stale claim, reversal, no card data | PASS |
| builder legs | unit/db | `testing/v4/unit/money/upi-link.test.ts`; `testing/v4/db/money/money-database.test.ts`; `tests/component/UpiPayCard.test.tsx` | builder tests (not independent) | PASS, not counted |
| S-29-B1 | browser | none yet | phone UPI app opens with the amount; Vercel screenshot of `upi` | NOT RUN (needs a real phone and a preview) |
