# S-34 Rain cancel, notice not yet sent, restore no duplicate

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-34 (CP-D8, CP-D5); `03-coach-journeys.md` stage 12 ("A change that affects families always has a notice not yet sent state until the coach sends it"); prototype v4 view `class`. Features: CP-D8. Level: B (plus D). Phase: V1. Owner of open gaps: P42. Status: independent database and browser legs added 5 Dec 2026; 8 PASS, 3 BLOCKED-BY P42. (The older builder evidence in `S-34.md` and `testing/v4/unit/g1-scenarios.test.ts` stays; it is not independent.)

> Pack text: Heavy rain cancels a class: status Cancelled, notice "not yet sent" until sent in app once; restore creates no duplicate.

## Given / When / Then
- **Given** one scheduled class on Saturday 3 Jan 2099 at 5 pm India time (11:30 UTC), batch with 1 enrolled child.
- **When** the coach cancels it with the reason "Heavy rain", then later restores it.
- **Then** the class shows Cancelled with "Heavy rain" and the note "Families have not been told about this change."; nothing is sent until the coach taps "Send notice to 1 families"; sending twice records one in-app notice; restoring returns the same class to Scheduled with no reason and no second class row.

## Fixtures (fictional only)
Browser: fixture class "Fictional Clay Class" moved to 2099-01-03 11:30 to 12:30 UTC. Database: Oracle Studio, batches Clay Club, Sketch Hour, Pottery, classes on 5 Dec 2026 at 10:00, 14:00, 17:00 UTC (see S-33 fixtures).

## Expected screens (prototype v4)
View `class`: pill Cancelled and the reason pill "Heavy rain"; reason list "Heavy rain, Coach unwell, Venue closed, Other"; confirm text "<n> children are affected. Nothing is sent until you choose to notify."; note "Families have not been told about this change." with button "Send notice to <n> families"; after sending "In-app notice queued once for connected guardians: <n>. Others (<m>) still need to be told by you. Read status is not shown."; restore button "Restore class" then "Restored. No duplicate class was created."; a class with saved attendance: "Attendance exists. This class cannot be cancelled." Failure: "was not cancelled" and the reason stays typed.

## Negative and boundary cases
- N1 cancel stores status and reason; restore clears it and adds no row: S-34 D1, browser T1, T4.
- N2 repeated cancel and restore keep one row: S-34 D2.
- N3 cancelling twice and cancelling by plain save are refused: S-34 D3.
- N4 other owner and parent refused: S-34 D4.
- N5 notice state "not told yet" is stored and sending flips it once: S-34 D5, browser T2, T3.
- N6 send twice sends once: browser T3.
- N7 notice is in the app only, no WhatsApp: browser T5.
- N8 failed cancel changes nothing, sends nothing, keeps the typed reason: browser T6.
- Open product questions (not tested): cancelling a class whose start time is already past (the pack says "no attendance may exist" only); restoring after the class time.

## X1 to X10
- X1 Input: reason 3 to 300 characters (D3, browser T6).
- X3 Safe saving: send twice sends once, restore adds no row (N2, N6).
- X5 Access: only the academy owner changes classes (N4).
- X9 History: the notice state and cancel reason stay on the class (N5).
- X10 Connection: failed cancel keeps the draft reason (N8).
- Not applicable: X2, X4, X6, X7, X8 because there is no list filter, sharing, media or approval step here.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-34-D1..D4 | db | `testing/v4/db/classday/S-34-rain-cancel-notice-not-sent.test.ts` | cancel, restore without duplicate, double cancel, access | PASS |
| S-34-D5 | db | same | notice state stored, sent once | BLOCKED-BY P42 |
| S-34-T1, T4, T5, T6 | browser | `testing/v4/e2e/S-34-rain-cancel-notice-not-sent.spec.ts` | cancel stored, restore no duplicate, in app only, failure | PASS |
| S-34-T2 | browser | same | "Families have not been told" note | BLOCKED-BY P42 |
| S-34-T3 | browser | same | nothing sent at cancel time, one send once | BLOCKED-BY P42 |
