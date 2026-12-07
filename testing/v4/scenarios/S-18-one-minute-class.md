# S-18 One-minute class, 3 longest-unnoticed, absent excluded

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-18. Features: CP-E3 CP-E4. Level: U B. Phase: V4 (gate G4: timed under 60 seconds). Owner lane: P42 (topics step also touches P44 Teaching Path). Tests written independently by the P45 test lane.

> Pack text: One-minute class: topics tapped, 3 suggested children are those noticed longest ago, absent children cannot be noticed, a note naming another child is refused

## Given / When / Then
- **Given** attendance saved for 6 children: Aarav present, Dev absent, Esha present, Farid excused, Kiara late, Ria present; last noticed: Dev 2026-10-01, Farid 2026-10-15, Ria 2026-11-01, Aarav 2026-11-10, Esha 2026-11-20, Kiara never.
- **When** the coach goes on to the one-minute class.
- **Then** the 3 suggestions are Kiara (never), Ria, Aarav in that order; Dev (absent) and Farid (excused) are never offered even though they were noticed longest ago; Esha is the 4th and not shown; a group text naming a child is refused; the scripted run from attendance to "Saved 2 private notes" takes under 60 seconds.

## Fixtures (fictional only)
Names "Fictional Aarav, Dev, Esha, Farid, Kiara, Ria" (+ Bela for the tie case); recorded notes seeded as observations with the dates above; academy timezone Asia/Kolkata; "now" 2026-12-05.

## Expected screens (prototype v4)
`wrap` four steps "1. Attendance, 2. Today we did, 3. Notice, 4. Check". Step 1: "What did the class do?" / "Tap what applies." / "A class topic is never counted as any child’s achievement." Step 2: "Notice a few children" / "Suggested: those not noticed for longest. It is a turn list, not a judgement. Skip anyone." with "last noticed <day>" or "not noticed yet", "Skip", "+ <name>" to add another who was here. Check: "Check and save", "No child notes today. That is fine." Saved: "Class saved". Messages: "A class topic goes to the group. Remove <names>.", "Remove <names> from the note for <child>." Product screen under test: "One-minute class close" with "Notice today", "No one to notice today.", chips "<name>: Joined in", "Save notes", "Saved 2 private notes", "Class update text" with "seems to name a child".

## Negative and boundary cases
- N1 fewer than 3 present: exactly those children, no filler (unit U4, browser B2).
- N2 nobody present: "No one to notice today." (browser B3).
- N3 ties: never-noticed children and same-day ties come in name order and repeat identically (unit U5, U6, browser B4).
- N4 absent, excused and unmarked children cannot be noticed (unit U2, browser B1); late counts as here (unit U3).
- N5 text naming another child refused, whole word only (unit U7, browser B6); the per-child free-text note of the prototype does not exist in the product yet (open question for P44/P42; chips cannot name anyone).
- N6 timed run under 60 s (browser B5).
- N7 topics step missing (browser B7, B8).

## X1 to X10
- X1 Input: group text 1 to 500 characters, child names refused, whole-word match (unit U7, U8).
- X3 Safe saving: Save notes saves once per child; a failed save keeps taps (builder tests).
- X8 Usability: the whole run is under 60 seconds and suggestions are a "turn list" with a skip (browser B5, unit U1).
- Not applicable: X2 (max 3 rows), X4 (notes are private per coach), X5 (the box shows only this class's present children), X6, X7, X9, X10 because the screen has no list navigation, search, history or offline path of its own (offline is S-19).

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-18 U1-U8 | unit | testing/v4/unit/classday/S-18-notice-rules.test.ts | longest-unnoticed 3, absent and excused excluded, late counts, fewer than 3, ties, names in text, length | PASS (8) |
| S-18 B1 | browser | testing/v4/e2e/S-18-one-minute-class.spec.ts | Kiara, Ria, Aarav in order; Dev, Farid, Esha not offered | PASS |
| S-18 B2 | browser | same | fewer than 3 eligible | PASS |
| S-18 B3 | browser | same | nobody present | PASS |
| S-18 B4 | browser | same | stable ties | PASS |
| S-18 B5 | browser | same | scripted run under 60 s | PASS |
| S-18 B6 | browser | same | group text naming a child refused | PASS |
| S-18 B7 | browser | same | "What did the class do?" / "Tap what applies." after attendance | BLOCKED-BY P42 |
| S-18 B8 | browser | same | "A class topic is never counted as any child’s achievement." | BLOCKED-BY P42 |
