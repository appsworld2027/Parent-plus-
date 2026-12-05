# S-09 48h seat hold, competing accepts, expiry

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-09; PRD R-J2 (`07-prd.md` section 6); rules `08-rules-states-data.md` (Trial request states, capacity rule 2); decision D-07 (`10-roadmap-risks-decisions.md`: accept holds a seat 48 hours). Features: CP-J2. Level: D (database). Phase: V6. Owner: P41.

> Pack text: Accept holds one seat for 48 hours; when two accepts compete for the last seat, then the second is refused and offered another time; hold expiry returns the seat

## Given / When / Then
- **Given** batch "Weekend Makers" with capacity 8 and 7 children enrolled (one seat left), and two trial requests that each have a proposed time: Aditya (age 5) and Ishita (age 7).
- **When** the coach accepts Aditya, then tries to accept Ishita; later Aditya's accept is 47 h 59 m old, then 48 h 01 m old.
- **Then** Aditya's accept holds the one seat; Ishita's accept is refused with "The last place is taken. Propose another time." and she stays Requested; at 47 h 59 m the seat is still held (Ishita still refused); at 48 h 01 m the seat returns, Aditya reads Expired and Ishita's accept now works. Capacity counts accepted trials as held seats (rule 2).

## Fixtures (fictional only)
- Academy "The Creative Room" (owner meera@creative.test), batch "Weekend Makers" capacity 8, 7 enrolled "Fictional Child 1..7"; second academy "Other Studio" (rohan@creative.test).
- Requests: Aditya (+910000000001), Ishita; created 1 Dec 2026 09:00; time proposed "Thu 3 Dec 5 pm" on both before accept.
- The hold starts at the accept time, stored in `trial_requests.decided_at` (the test back-dates that column to age a hold). Capacity lives in `public.batches.capacity`.

## Expected screens (prototype v4)
View `trial` (and `trials` list). Exact copy: pill "N places left"; button "Accept (holds a place)"; refusal "The last place is taken. Propose another time."; "That change is not allowed now."; closed request text "This request is closed. No further action is allowed."; list empty "No requested requests." States: Expired filter chip "Expired N".
- Offline: the screen refuses with the offline banner and holds nothing (prototype `online()` check); not testable at database level.

## Negative and boundary cases
- N1 accept at 47h59m vs 48h01m -> S-09 T2.
- N2 both accepts in the same instant, exactly one wins -> S-09 T3.
- N3 accept after the batch is archived -> S-09 T5.
- N4 coach declines an accepted request, the seat is released at once -> S-09 T4 (open question: the pack state machine lists Accepted -> Expired/Cancelled/Enrolled only, while the original spec says "coach declines releases at once"; the test uses `decide_trial_request(..., 'declined')`, the closest existing API).
- N5 other academy cannot see or act on the hold -> S-09 T6.
- N6 accepting the same request twice leaves one accepted request -> S-09 T7.
- Main path (second accept refused with the exact message) -> S-09 T1.

## X1 to X10
- X3 Safe saving: T3 and T7 prove a double or simultaneous accept saves exactly one hold and a failed accept changes nothing (T1 request stays Requested).
- X4 Two devices: T3 (two accepts in the same instant, one wins) and T2 (hold ages out while another request is accepted).
- X5 Access: T6 proves another academy's coach reads zero rows and cannot decide the request.
- Not applicable: X1, X2, X6, X7, X8, X9, X10 because this scenario is a database seat rule with no free-text field, list, media, undo, history view or screen state of its own (screen copy is covered by S-10 and S-12 browser legs).

## Tests
| Test | Level | File | Title | Status now |
|---|---|---|---|---|
| S-09 T1 | db | testing/v4/db/trials/S-09-seat-hold.test.ts | second accept for the last seat is refused with "The last place is taken. Propose another time." | BLOCKED-BY P41 (no `batches.capacity`) |
| S-09 T2 | db | same | hold lasts 48h: 47h59m held, 48h01m returns, first request Expired | BLOCKED-BY P41 |
| S-09 T3 | db | same | two accepts in the same instant: exactly one wins | BLOCKED-BY P41 |
| S-09 T4 | db | same | coach declines an accepted request: seat released at once | BLOCKED-BY P41 |
| S-09 T5 | db | same | accept after the batch is archived is refused | BLOCKED-BY P41 |
| S-09 T6 | db | same | another academy cannot see or accept the request | PASS |
| S-09 T7 | db | same | accepting the same request twice leaves one accepted request | PASS |

Result recorded in `testing/v4/REGISTER.csv` by the lead; evidence in `testing/v4/runs/<date>-v6/`.
