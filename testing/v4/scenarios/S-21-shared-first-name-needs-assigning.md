# S-21 Shared first name, needs assigning, approve blocked

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-21; REQUIREMENTS CP-F3 (split by child, no guessing). Features: CP-F3. Level: U D B. Phase: V2. Owner of open gaps: P38.

> Pack text: Two children share a first name: the sentence goes to "needs assigning"; approve is blocked until the coach assigns or discards it

## Given / When / Then
- **Given** the class has Ria Sen and Ria Das (roster RB: s0 Ria Sen, s1 Ria Das, s2 Aarav, s3 Kiara) and the spoken sample P-2: "Everyone enjoyed colour mixing today. Ria made a lovely flower. Aarav was very focused today."
- **When** the coach opens the drafts and taps send before assigning.
- **Then** "Ria made a lovely flower." is not given to either Ria: it waits as one unassigned item, Send is disabled and nothing is saved; assigning it to Ria Sen or Ria Das (saved before anything is sent) or discarding it unblocks Send; the database also refuses to approve an item with no child.

## Fixtures (fictional only)
- P-2 and roster RB from `testing/v4/eval/prototype-samples.json`; pipeline = the splitter output turned into a draft (Aarav note, group note, unassigned sentence).
- Database: extra children Ria Sen (id 81), Ria Das (82) in the batch; a stranger child (83) in another academy.
- Browser: backend roster "Fictional Ria" plus "Fictional Ria Das".

## Expected screens (prototype v4)
- View `speak`, step `drafts`: heading "Needs assigning (1)"; card with the sentence in quotes and the reason "Two children are called Ria. Not guessed."; select "Send to" with "Group note (no names)", the children, "Discard"; button "Assign". Approve with an open item shows "Assign or discard 1 unassigned item first."
- Built app: card "Which child is this for?" with one "Assign note N to <name>" button per child, "Skip this note"; Send disabled with hint "Choose a child or skip this note." (asserted: disabled, nothing sent; prototype heading and sentence are asserted in the BLOCKED tests).

## Negative and boundary cases
- N1 assigning to either child works, in order assign then save: T4, D3, B2.
- N2 discarding works and the item is closed as skipped: T5, D4, B3.
- N3 the full name "Ria Das" auto-assigns: T6.
- N4 a sentence naming two children ("Ria Sen and Aarav built a tower together.") also goes to Needs assigning: T7.

## X1 to X10
- X1 Input: a note with no child is refused even if the screen is bypassed (T8, D2).
- X3 Safe saving: the draft stays open after a refused approve (D2); a closed draft cannot be re-assigned (D6).
- X5 Access: the sentence cannot be assigned to a child of another academy or by another academy's coach (D5).
- Not applicable: X2, X4, X6, X7, X8, X9, X10 because this scenario adds no list, filter, history or connection handling beyond the Speak screen covered in S-20, S-24 and S-25.

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-21-T1 | unit | testing/v4/unit/voice/S-21-needs-assigning.test.tsx | sentence waits unassigned, Send disabled, nothing sent | PASS |
| S-21-T2 | unit | same | heading "Needs assigning (1)" and reason "Two children are called Ria. Not guessed." | BLOCKED-BY P38 |
| S-21-T3 | unit | same | "Assign or discard 1 unassigned item first." shown | BLOCKED-BY P38 |
| S-21-T4 | unit | same | assign to Ria Sen / Ria Das (2 tests): only that child receives it, assignment saved first (N1) | PASS |
| S-21-T5 | unit | same | discard enables Send, item skipped (N2) | PASS |
| S-21-T6 | unit | same | full name auto-assigns (N3) | PASS |
| S-21-T7 | unit | same | two names in one sentence wait unassigned (N4) | PASS |
| S-21-T8 | unit | same | service refuses an approved note with no child | PASS |
| S-21-D1 | db | testing/v4/db/voice/S-21-needs-assigning.test.ts | sentence stored with no child, flagged unclear | PASS |
| S-21-D2 | db | same | finish refused "Choose a child before approving", draft stays open | PASS |
| S-21-D3 | db | same | assign to Ria Sen / Ria Das (2 tests) lets the draft close (N1) | PASS |
| S-21-D4 | db | same | skip lets the draft close (N2) | PASS |
| S-21-D5 | db | same | cannot assign to another academy child or by another coach | PASS |
| S-21-D6 | db | same | closed draft cannot be re-assigned | PASS |
| S-21-B1 | browser | testing/v4/e2e/S-21-needs-assigning.spec.ts | unassigned, Send disabled, nothing queued | PASS |
| S-21-B2 | browser | same | assign to Ria Das, saved first, only Ria Das gets it (N1) | PASS |
| S-21-B3 | browser | same | skip enables Send, one note queued, item skipped (N2) | PASS |
| S-21-B4 | browser | same | "Needs assigning (1)" and "Assign or discard 1 unassigned item first." | BLOCKED-BY P38 |
