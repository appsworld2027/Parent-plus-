# S-12 Waitlist offer to oldest, one at a time

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-12; PRD R-J4 ("ordered by request time; a seat is offered to the first waiting family only; decline or no reply releases it; one offer at a time per batch"); `08-rules-states-data.md` (Waitlist: Waiting, Offered, removed; one Offered per batch; accepted trials and waitlist offers count as held seats). Features: CP-J4. Level: U B (unit and browser, plus database). Phase: V6. Owner: P41.

> Pack text: Seat opens; offer goes to the oldest waiting family; decline or no reply removes them; only one offer at a time

## Given / When / Then
- **Given** batch "Weekend Makers" (capacity 8, full) with three waiting families: A Mira (requested 12 Nov), B Veer (20 Nov), C Zoya (25 Nov).
- **When** one seat opens and the coach offers it.
- **Then** only Mira can be offered the seat; while her offer is open nobody else can be offered one; if she declines (or her offer ends with no reply) she is removed and Veer, now first, is the only one who can be offered next.

## Fixtures (fictional only)
Academy "The Creative Room"; waitlist rows Mira, Veer, Zoya with created_at 2026-11-12, 2026-11-20, 2026-11-25 09:00Z; second academy "Other Studio". Offer window for "no reply": 48 hours (assumed from D-07; open question, the pack gives no waitlist offer window). Unit rows use batches b3 and b1.

## Expected screens (prototype v4)
View `waitlist`. Exact copy: heading "Waitlist and seats"; line "A free seat is offered to one waiting family at a time, oldest first."; rows "1. Mira (Anita) · since 12 Nov" with pill "Waiting" or "Offered"; button "Offer seat" only on the first waiting family and only when a seat is free and nothing is Offered; "Declined or no reply"; empty "No one waiting."; full batch "Full. Open roster"; refusal "No free seat to offer."; after decline "Removed. The next family can be offered the seat."

## Negative and boundary cases
- N1 offer out of order is refused -> S-12 T1.
- N2 two seats open at once, still one offer at a time -> S-12 T2 (the rule is independent of how many seats are free).
- N3 no free seat, no offer -> S-12 T3.
- N4 decline removes the family and the next becomes first -> S-12 T4, T10.
- N5 no reply: 47h59m still held, 48h01m removed -> S-12 T5.
- N6 reply after the offer expired is refused -> S-12 T6.
- N7 oldest already enrolled elsewhere is skipped -> S-12 T7.
- N8 other academy cannot offer or read -> S-12 T8.
- N9 positions follow request time, per batch, non-waiting has none -> S-12 T9, T11.
- Browser: only one "Offer seat" button -> S-12 T12.

## X1 to X10
- X3 Safe saving: T2 and T6 a refused offer or reply changes nothing.
- X4 Two devices: T2 a second device cannot create a second open offer.
- Not applicable: X1, X2, X5, X6, X7, X8, X9, X10 because there is no typed input, list paging, media, undo or history view in this rule; academy isolation is S-12 T8 (counted under N8, a plain test).

## Tests
| Test | Level | File | Title | Status now |
|---|---|---|---|---|
| S-12 T1 | db | testing/v4/db/trials/S-12-waitlist-offer.test.ts | cannot offer B or C while A waits | BLOCKED-BY P41 |
| S-12 T2 | db | same | only one offer at a time per batch | BLOCKED-BY P41 |
| S-12 T3 | db | same | no free seat, no offer | BLOCKED-BY P41 |
| S-12 T4 | db | same | A declines, B can be offered | PASS |
| S-12 T5 | db | same | no reply: 47h59m held, 48h01m removed | BLOCKED-BY P41 |
| S-12 T6 | db | same | reply after offer expired refused | BLOCKED-BY P41 |
| S-12 T7 | db | same | oldest enrolled elsewhere is skipped | PASS |
| S-12 T8 | db | same | other academy cannot offer or read | PASS |
| S-12 T9 | unit | testing/v4/unit/trials/S-12-waitlist-order.test.ts | positions follow request time | PASS |
| S-12 T10 | unit | same | decline removes and others move up | PASS |
| S-12 T11 | unit | same | other batch has its own line | PASS |
| S-12 T12 | browser | testing/v4/e2e/S-12-waitlist-oldest-first.spec.ts | oldest-first copy, one Offer seat | BLOCKED-BY P41 (strict run red by expect; default run NOT RUN, see notes) |
