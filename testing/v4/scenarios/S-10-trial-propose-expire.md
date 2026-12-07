# S-10 Propose time, no reply, Expired, closed locks

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-10; PRD R-J2 ("Propose time sends a proposal; the parent must confirm. Closed states allow no actions"); `08-rules-states-data.md` (Trial request: Requested, Proposed, Accepted, Declined, Expired, Cancelled, Enrolled; Proposed goes to Accepted, Expired or Cancelled). Features: CP-J2. Level: U B (unit and browser, plus database). Phase: V6. Owner: P41.

> Pack text: Propose another time; no reply; then status becomes Expired and no further action is allowed on a closed request

## Given / When / Then
- **Given** a trial request for Aditya (age 5) that is Proposed ("Thu 3 Dec 5 pm") and nobody replies.
- **When** the proposal window passes (the window length is an open decision, see below), then the coach tries to accept.
- **Then** status reads Expired, the accept is refused, and no action at all (accept, decline, waitlist, propose, offer, family reply, enrol) is allowed on any closed request: Declined, Expired, Cancelled, Enrolled.

## Fixtures (fictional only)
Academy "The Creative Room", batch "Weekend Makers", request Aditya created 1 Dec 2026 09:00, proposed "Thu 3 Dec 5 pm". Unit rows use child "Aditya", batch b1, family reply "accepted" to prove closed beats everything. The test ages every timestamp column of the row by 60 days, so it does not depend on the unspecified window or column name.

## Expected screens (prototype v4)
View `trial`. Exact copy: pill statuses "Requested / Proposed / Accepted / Declined / Expired / Cancelled / Enrolled"; "Not booked. The parent must confirm."; "Send proposal"; "Sample: it expires"; "Sample: parent cancels"; refusal "That change is not allowed now."; closed text "This request is closed. No further action is allowed."; empty list "No expired requests." Offline: write refused with the offline banner, never a false success.

## Negative and boundary cases
- N1 every action on every closed state refused -> S-10 T6 (Declined, Enrolled today) and S-10 T7 (Expired, Cancelled) at database level; S-10 T2 and T3 at the coach screen helper level.
- N2 cancel by parent after expiry refused -> S-10 T7 (a Cancelled or Expired row accepts no action; the parent cancel API is part of the same closed-state rule; no separate parent cancel function exists yet, open question for P41/P43 naming).
- N3 stale screen action rejected with a reload hint -> S-10 T4 (copy must tell the coach to reload; the pack gives no exact wording, the test requires the word "reload"; open question).
- N4 the status set itself: Proposed, Expired, Cancelled exist -> S-10 T1, T8.
- N5 failed or offline decision is a readable refusal, no crash -> S-10 T5.
- Main path: Proposed with no reply expires -> S-10 T9; browser copy -> S-10 T10.

## X1 to X10
- X3 Safe saving: T5 offline/throw gives a readable refusal, T6/T7 prove a refused action leaves the row unchanged.
- X4 Two devices: T4 a stale screen action on a closed request is refused with a reload hint.
- X10 Connection: T5 a thrown network error and a null client both refuse with exact copy.
- Not applicable: X1, X2, X5, X6, X7, X8, X9 because the scenario has no typed field beyond the 1..120 char proposal (covered by existing tests/trial-enrolment.test.ts), no list, media, undo or history screen of its own, and academy isolation is proved in S-09 T6.

## Tests
| Test | Level | File | Title | Status now |
|---|---|---|---|---|
| S-10 T1 | unit | testing/v4/unit/trials/S-10-trial-propose-expire.test.ts | status set has Proposed, Expired, Cancelled | BLOCKED-BY P41 |
| S-10 T2 | unit | same | canAccept false on every closed request | BLOCKED-BY P41 (defect: canAccept(declined with time) is true) |
| S-10 T3 | unit | same | closed request can never be enrolled | PASS |
| S-10 T4 | unit | same | stale-screen action tells the coach to reload | BLOCKED-BY P41 |
| S-10 T5 | unit | same | failed decision is a readable refusal | PASS |
| S-10 T6 | db | testing/v4/db/trials/S-10-trial-closed.test.ts | Declined and Enrolled closed: every action refused | PASS |
| S-10 T7 | db | same | Expired and Cancelled exist and are closed | BLOCKED-BY P41 |
| S-10 T8 | db | same | proposing moves Requested to Proposed | BLOCKED-BY P41 |
| S-10 T9 | db | same | Proposed with no reply expires; accept refused | BLOCKED-BY P41 |
| S-10 T10 | browser | testing/v4/e2e/S-10-trial-propose-expire.spec.ts | proposed time shows "Not booked. The parent must confirm." | BLOCKED-BY P41 (red by expect in the strict run; default run NOT RUN, see notes) |
