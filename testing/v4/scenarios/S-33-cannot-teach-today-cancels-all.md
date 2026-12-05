# S-33 Cannot teach today cancels all, no health reason

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-33 (CP-D7); `04-child-family-journeys.md` row 9 ("Reason about coach health never shared"); prototype v4 view `unwell`. Features: CP-D7. Level: B (plus D and U). Phase: V1. Owners of open gaps: P31 (Today button), P42 (cancel and notice flow). Status: independent database and Today/browser legs added 5 Dec 2026; 10 PASS, 9 BLOCKED-BY P31 or P42, see Tests. (The older builder evidence in `S-33.md` and `testing/v4/unit/g1-scenarios.test.ts` stays; it is not independent.)

> Pack text: "I cannot teach today": every class left today cancels in one action with a reason; no health reason is shared; notices await the coach's send.

## Given / When / Then
- **Given** an academy with 3 classes left today (Clay Club 15:30, Sketch Hour 19:30, Pottery 22:30 India time), one finished class today with attendance saved, one class tomorrow, one class already cancelled today (reason "Venue closed").
- **When** the coach taps "I cannot teach today" and confirms "Cancel today’s classes".
- **Then** the 3 classes left become Cancelled in one action with the stored reason "Coach unavailable"; the finished class, tomorrow's class and the already cancelled class are untouched (the old reason stays); no family notice is sent yet ("No message goes out until you send it"); no notice text and no stored reason names a health condition.

## Fixtures (fictional only)
Academy Oracle Studio, batches Clay Club, Sketch Hour, Pottery, children Oracle Child One and Two. Day 5 Dec 2026 (UTC slots 10:00, 14:00, 17:00; finished 07:00 with attendance; cancelled 08:00); tomorrow 6 Dec 10:00. Coach notes tried: "Down with a migraine", "Stomach bug, back Monday", "Dengue, resting", "Not feeling well today", "Sprained my ankle", and the neutral "Back on Monday". Browser fixture: the single fixture class "Fictional Clay Class" 16:00 India time today with the clock fixed at 00:30 India time.

## Expected screens (prototype v4)
Today tile row button "I cannot teach today". View `unwell`: heading "I cannot teach today", sub line "One action for every class left today. No reason about your health is shared."; each class "15:30 Clay Club" with "<n> children"; empty: "No classes left to cancel today."; confirm button "Cancel today’s classes" with the text "<n> classes will be cancelled. No message goes out until you send it."; after: heading "Today is cancelled", line "Send each notice yourself.", each notice “Clay Club on Sat 5 Dec is cancelled. I will share a new time soon.”, button "Open group in WhatsApp (simulated)" (replaced by in-app sending per the v4 rule). Offline or failed call: nothing cancelled, nothing sent, the screen says so.

## Negative and boundary cases
- N1 a class already finished (attendance saved) stays: S-33 D5 (database) and S-33 U1 (a class that has started is not picked).
- N2 a class already cancelled is untouched, keeps its reason: S-33 D1.
- N3 double tap cancels once, tells at most once: S-33 browser T4.
- N4 failed or offline call cancels nothing and tells nobody: S-33 browser T5.
- N5 notice and stored reason contain no health words, including typed notes: S-33 U3, U5, D7, browser T2.
- N6 nothing left today: plain message, nothing cancelled: S-33 U6, browser T6.
- N7 other academy cannot cancel, reason of 3 to 300 characters is required: S-33 D2.
- N8 one action for the whole day, not a loop of single cancels: S-33 D4.
- N9 notices await the coach's send, with the notice state stored: S-33 D6, browser T3.
- Open product question: for a single-class cancel the prototype offers the reason "Coach unwell"; the pack says a health reason is never shared; S-33 U4 asserts it must not reach the family notice.

## X1 to X10
- X1 Input: reason length 3 to 300 and the note limits (N5, N7).
- X3 Safe saving: all-or-nothing cancel, double tap once (N3, N8).
- X5 Access: only the academy owner cancels (N7).
- X10 Connection: a failed cancel leaves everything unchanged and says so (N4).
- Not applicable: X2, X4, X6, X7, X8, X9 because the scenario has no list filter, sharing, media or approval step.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-33-D1, D2, D3, D7 | db | `testing/v4/db/classday/S-33-cannot-teach-today-cancels-all.test.ts` | single cancel rules, three classes left, neutral reason | PASS |
| S-33-D4 | db | same | one database action cancels the whole day | BLOCKED-BY P42 |
| S-33-D5 | db | same | class with saved attendance cannot be cancelled | BLOCKED-BY P42 |
| S-33-D6 | db | same | notice state stored | BLOCKED-BY P42 |
| S-33-U1, U2 | unit | `testing/v4/unit/classday/S-33-cannot-teach-today-health.test.ts` | only classes not yet started; plain note passes | PASS |
| S-33-U3 | unit | same | typed health detail never reaches families | BLOCKED-BY P42 |
| S-33-U4 | unit | same | reason "Coach unwell" not in single-class notice | BLOCKED-BY P42 |
| S-33-U5 | unit | same | whole-day cancel stores a neutral reason | BLOCKED-BY P42 |
| S-33-U6 | unit | same | empty-day copy | BLOCKED-BY P42 |
| S-33-T1 | browser | `testing/v4/e2e/S-33-cannot-teach-today-cancels-all.spec.ts` | button named "I cannot teach today" | BLOCKED-BY P31 |
| S-33-T2, T4, T5, T6 | browser | same | review sends nothing and has no health word; double tap once; failure; day over | PASS |
| S-33-T3 | browser | same | no notice at cancel time | BLOCKED-BY P42 |
