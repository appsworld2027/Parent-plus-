# S-16 Private lesson clash / venue travel warning

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-16. Features: CP-N1. Level: U B. Phase: V4 (gate G6 also lists S-16). Owner lane: P42. Tests written independently by the P45 test lane.

> Pack text: A private lesson overlaps a batch, or two venues are under 30 minutes apart; then My Week shows a clash or a warning; no student data is shown for other academies

## Given / When / Then
- **Given** Saturday 2026-12-05: batch "Clay Saturday" at academy "Fictional Arts" 17:00-18:00; the coach's own private lesson 17:30-18:00; a class at "Fictional Sports" starting 20 minutes after the batch ends.
- **When** the coach opens My Week.
- **Then** the lesson and the batch are both marked as a clash ("Clash: overlaps <place>."); the second place shows "Only 20 minutes to reach the next place."; a gap of exactly 30 minutes shows no warning, 29 does; an item from another academy carries time, place and academy name only.

## Fixtures (fictional only)
- Academy A "Fictional Arts" batch b1 "Clay Saturday" 11:30Z-12:30Z (17:00-18:00 IST). Academy B "Fictional Sports" batch c1 "Cricket Nets". Own slot `{id:'x1', date:'2026-12-05', start:'17:30', end:'18:00', place:'Fictional home visit'}`.
- Travel gaps tested: 20, 29, 30 minutes between the end of the batch and the start of the next class in the other academy.
- All-day class: 2026-12-04T18:30Z to 2026-12-05T18:30Z (00:00-24:00 IST).

## Expected screens (prototype v4)
View `myweek`: heading "My Week", sub "Only you see this. From other academies it shows time and place only: no children or fees."; clash note "Clash: overlaps <place>."; travel note "Only <n> minutes to reach the next place." (shown when the gap is under 30 minutes and the places differ); section "Add your own slot" (date, start, end, "Where or what", "Add to My Week"); empty week "No classes this week."; a failed academy is named and the week never reads as empty.

## Negative and boundary cases
- N1 gap exactly 30 minutes: no warning; 29 minutes: warning (S-16 T8).
- N2 all-day class overlaps any class that day; a cancelled class never clashes (S-16 T5).
- N3 coach in two academies sees each separately, tagged and in time order (S-16 T3).
- N4 other academies expose no student data: item fields are exactly academy, batch, cancelled, clash, date, id, time (S-16 T2).
- N5 failed academy is flagged and not shown as empty (S-16 T4).
- N6 same place and a short gap gives no travel warning: NOT TESTED, because the product has no place model for a class; open product question (the prototype compares the venue part of "<batch> . <venue>").

## X1 to X10
- X5 Access: items carry no student, fee or note data; a cross-academy item shows time and place only (T2).
- X8 Usability: clash and travel notes use fixed sentences from the prototype (T8, T9) and an empty week says "No classes this week." (T6).
- Not applicable: X1 (add-own-slot input is not built; it will need its own boundary tests when it is), X2, X3, X4, X6, X7, X9, X10 because My Week is read-only today.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-16 T1 | unit | testing/v4/unit/classday/S-16-my-week.test.ts | other-academy overlap is a clash on both items | PASS |
| S-16 T2 | unit | same | items carry time and place only | PASS |
| S-16 T3 | unit | same | two academies shown separately in time order | PASS |
| S-16 T4 | unit | same | failed academy named, week not empty | PASS |
| S-16 T5 | unit | same | all-day clash, cancelled never clashes | PASS |
| S-16 T6 | unit | same | empty week message | PASS |
| S-16 T7 | unit | same | private lesson 17:30-18:00 over the batch is an item and a clash | BLOCKED-BY P42 (buildWeek has no own-slot input) |
| S-16 T8 | unit | same | 20 and 29 minute gaps warn with the exact sentence, 30 does not | BLOCKED-BY P42 |
| S-16 T9 | unit | same | clash text "Clash: overlaps <place>." | BLOCKED-BY P42 |
| S-16 B1 | browser | none | My Week screen | NOT RUN: My Week needs a second academy in the fixture backend, which e2e/support does not offer |
