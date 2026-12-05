# S-35 Make-up request/propose/accept, full class refused

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-35. Features: CP-D10 (5.3-F1). Level: D B. Phase: V4. Owner lane: P42 (the parent side screens touch P43). Tests written independently by the P45 test lane.

> Pack text: Make-up: eligible, parent requests, coach proposes, parent accepts; a full class refuses; original absence never changes

## Given / When / Then
- **Given** Ria excused on the 21 Nov class (here: a completed class 14 days ago), a cancelled class 7 days ago, Kiara absent, Aarav present; a later make-up class with capacity 8.
- **When** the parent requests, the coach proposes a class, the parent accepts; then the coach proposes a class that already has 8 of 8.
- **Then** the status path is Eligible, Requested, Proposed, Accepted, Completed; accepting a full class is refused with "The last place is taken. Propose another class."; a class with 7 of 8 accepts; an expired proposal cannot be accepted; the original absence, the class and the enrolment are byte-identical before and after; another child's parent cannot accept.

## Fixtures (fictional only)
Academy "Fictional Studio" (owner coach) and "Other Studio" (other coach); batch "Clay Saturday"; Fictional Ria (excused), Fictional Kiara (absent), Fictional Aarav (present); offer text "Saturday 12 Dec, 5 pm". Capacity 8/8 and 7/8 for the make-up slot.

## Expected screens (prototype v4)
`makeups` "Make-up classes" / "Only eligible missed classes. The original absence never changes."; status pills Eligible, Requested, Proposed, Accepted, Completed, Expired; buttons "Propose <day>", "Mark completed", "Expire"; empty "No missed class is eligible."; error "That class is no longer available." and "The last place is taken. Propose another class.". Open decision D-11 (who is eligible): the product allows an excused child or any child of a cancelled class; absent is not asserted either way.

## Negative and boundary cases
- N1 accept after the slot filled refused (T9, needs capacity).
- N2 expired proposal (T10).
- N3 two requests for one absence: second refused, one offer (T4).
- N4 other child's parent cannot accept: not testable until accept_makeup exists (T8 covers the function; the permission leg goes into T8 once built).
- N5 present child not eligible (T3).
- N6 original absence unchanged (T2).
- N7 blank or 121-character proposed time refused (T7).
- N8 other academy cannot offer or reply (T6).

## X1 to X10
- X3 Safe saving: one offer per absence, a reply is logged once, completion only after yes (T4, T5).
- X4 Two devices: two coaches or a parent and a coach acting on the same offer get one outcome (unique key and single reply, T4, T5); the last-seat race is part of T9.
- X5 Access: another academy's coach sees no offers and cannot act (T6).
- Not applicable: X1 (only a short time text, T7), X2, X6, X7, X8, X9, X10 because the make-up list is small and read only through the coach.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-35 T1 | db | testing/v4/db/classday/S-35-makeup-flow.test.ts | coach offer, yes, completed | PASS |
| S-35 T2 | db | same | original absence, class and enrolment unchanged | PASS |
| S-35 T3 | db | same | present child not eligible | PASS |
| S-35 T4 | db | same | two requests for one absence | PASS |
| S-35 T5 | db | same | completion only after yes, reply once | PASS |
| S-35 T6 | db | same | other academy cannot offer or reply | PASS |
| S-35 T7 | db | same | proposed time 1 to 120 characters | PASS |
| S-35 T8 | db | same | parent-callable request_makeup, propose_makeup, accept_makeup exist | BLOCKED-BY P42 |
| S-35 T9 | db | same | classes carry a capacity (8/8 refuses, 7/8 accepts) | BLOCKED-BY P42 |
| S-35 T10 | db | same | an offer can expire | BLOCKED-BY P42 |
| S-35 B1 | browser | none | make-up screens | NOT RUN: no screen path to a parent request exists yet; browser leg to be written when the lane builds it |
