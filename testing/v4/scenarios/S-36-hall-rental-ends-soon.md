# S-36 Hall rental ends within 45 days warns

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-36. Features: CP-N2. Level: U. Phase: V6. Owner lane: P42. Tests written independently by the P45 test lane.

> Pack text: Hall rental ends within 45 days: venue note warns

## Given / When / Then
- **Given** venues with a rental end date and today 2026-12-05.
- **When** the coach opens Venue notes.
- **Then** a venue ending 44 or 45 days ahead (2027-01-18, 2027-01-19) shows "Ends within 45 days"; one ending in 46 days (2027-01-20) shows nothing; no end date shows nothing; only the venue that ends soon is flagged.

## Fixtures (fictional only)
Today 2026-12-05; end dates today+44, +45, +46; a past end date today-3; "Society hall (rented)" ends today+26, "Home studio" no end date, "Community room" ends today+120. Seam in the spec: `venueEndWarning(endsOn: string | null | undefined, today: string): string | null` exported from `src/classes/venue.ts`, returning exactly `Ends within 45 days` or null.

## Expected screens (prototype v4)
`venues` "Venue notes" / "Your private notes. The app does not say what a society or venue allows." Each card: venue name, slot, "Rent: ₹3,000 a month" or "Rent: none recorded", approval note, "Ends <day>" and the pill "Ends within 45 days" when ends <= today + 45 days (a past date also shows it in the prototype; recorded here as the rule under test). Product card today: "venue note" and rent note only.

## Negative and boundary cases
- N1 44, 45 warn; 46 does not (T2).
- N2 past end date still shows the pill, as in the prototype (T3).
- N3 no end date, empty string or undefined: no warning (T3).
- N4 two or more venues: flags are per venue (T4).
- N5 the screen renders the pill text (T5).
- N6 existing note limits: venue 200 and rent 300 characters (T1).

## X1 to X10
- X1 Input: the venue and rent note limits (T1) and an end date that is empty or malformed is not a warning (T3).
- Not applicable: X2 to X10 because the rule is a pure date comparison on a private coach screen with no list, history, access split or connection behaviour of its own.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-36 T1 | unit | testing/v4/unit/classday/S-36-venue-ends.test.ts | venue note limits | PASS |
| S-36 T2 | unit | same | 44 and 45 days warn, 46 does not | BLOCKED-BY P42 |
| S-36 T3 | unit | same | no end date none; past date warns | BLOCKED-BY P42 |
| S-36 T4 | unit | same | two venues, per-venue flag | BLOCKED-BY P42 |
| S-36 T5 | unit | same | venue screen renders the pill text | BLOCKED-BY P42 |
