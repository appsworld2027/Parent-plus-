# S-28 Home practice suggestions come only from ticked skills

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-28; `09-ai-privacy-safeguarding.md` section 1 (Home idea: input "ticked skills only", human gate "coach approves"); `docs/product/coach-build/wave-5-tutor-extras.md` W5-T3 (rule-based, up to three suggestions, tutor picks or edits, none when no skills). Features: CP-F16. Level: U. Phase: V7. Owner of the open parts: P44.

> Pack text: Home practice suggestions come only from ticked skills; none when no skills

## Given / When / Then
- **Given** a post note where the coach has ticked "Fine motor" (the pack's "coil") and not "Colour mixing" (the pack's "glaze"); and a second note with nothing ticked.
- **When** home ideas are requested for the note.
- **Then** 1 to 3 suggestions come back, every one derived from a ticked skill and none from an unticked or unknown skill; with nothing ticked there are none; ticking never writes a "Try at home" line by itself (the coach approves or types it); unticking removes the skill from the source of ideas.

## Fixtures (fictional only)
Skill tags offered today (`SKILLS` in `src/observations/postForm.ts`): Colour mixing, Fine motor, Focus, Sharing, Confidence, Following steps. Ticked sets: `["Fine motor"]`, `[]`, `["Telepathy"]` (not on the list), `["Fine motor","Telepathy"]`, all six.
Contract proposed by the test author (builder may rename with the reviewer): `src/observations/postForm.ts` exports `homeIdeas(ticked: string[]): { skill: string; text: string }[]` with 0 to 3 items.

## Expected screens (prototype v4)
View `card` (the "One idea for home" block). Exact copy: heading "One idea for home"; field "One idea for home (optional)"; buttons "Use a suggested idea", "Approve card". Prototype sample idea text: "Give a small ball of dough at home and let your child decide what it becomes." States: empty (nothing ticked) shows no suggestion and no heading; the idea is never shown to the parent before the card is Approved.

## Negative and boundary cases
- N1 ticking skills never fills "Try at home" -> S-28 T1.
- N2 unticking removes the skill; zero ticked leaves an empty note -> S-28 T2.
- N3 the offered skill list is fixed and unique (an idea can only come from a listed skill) -> S-28 T3.
- N4 ticked "Fine motor" only: ideas only for Fine motor, 1 to 3 -> S-28 T4.
- N5 nothing ticked: no suggestion -> S-28 T5.
- N6 unknown skill never invented -> S-28 T6.
- N7 no idea reads as a promise, rank, comparison or diagnosis -> S-28 T7.

## X1 to X10
- X1 Input: T6 an unknown skill string and T3 the fixed list stop invented input reaching the generator; the idea text itself is free text edited by the coach.
- X2 Screen states: T5 and T1 cover the empty state (no suggestion, no auto-filled line).
- Not applicable: X3, X4, X5, X6, X7, X8, X9, X10 because the suggestion is a pure function with no save, list, media, history or network call; approval is covered by S-27.

## Tests
| Test | Level | File | Title | Status now |
|---|---|---|---|---|
| S-28 T1 | unit | testing/v4/unit/progress/S-28-home-practice-ticked-skills.test.ts | ticking never writes a "Try at home" line | PASS |
| S-28 T2 | unit | same | unticking removes the skill | PASS |
| S-28 T3 | unit | same | skill list fixed and unique | PASS |
| S-28 T4 | unit | same | ideas only from the ticked skill | BLOCKED-BY P44 |
| S-28 T5 | unit | same | nothing ticked gives no suggestion | BLOCKED-BY P44 |
| S-28 T6 | unit | same | unknown skill never becomes an idea | BLOCKED-BY P44 |
| S-28 T7 | unit | same | ideas pass the promise and label guard | BLOCKED-BY P44 |
