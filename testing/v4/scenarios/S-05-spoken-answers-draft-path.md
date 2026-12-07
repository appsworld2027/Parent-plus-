# S-05 Spoken answers to draft path, hidden until approved

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-05; `08-rules-states-data.md` (Teaching path states); `09-ai-privacy-safeguarding.md`. Features: CP-F10. Level: B (unit and database here). Phase: V7. Owner of open gaps: P44.

> Pack text: Given 4 spoken answers, when the draft path is made, then stages and signs use the coach's words and nothing is visible to parents until approved

## Given / When / Then
- **Given** a tutor with batch "Pinch pots" answering the four Teaching Path questions (voice transcribed, or typed).
- **When** the draft path is made.
- **Then** the stages and the signs they look for use the coach's own words (the Roman Hindi line "Jab bachcha khud bole “main yeh banaunga”." appears under signs); the path is Draft, and no parent (linked, stranger, other academy) can read it until the coach approves; editing an approved path creates a new Draft while parents keep seeing the last approved version.

## Fixtures (fictional only)
- Answers: 1 "Pehle mahine mein bachche ko mitti se dosti karne dete hain." 2 "Jab bachcha khud bole “main yeh banaunga”." 3 "They love painting. Joining two pieces is hard for them." 4 "They sit with the clay longer and make something they can name."
- Database: coach `…0001`, linked parent `…0002`, stranger `…0003`, other academy coach `…0004`; batch "Fictional Batch".

## Expected screens (prototype v4)
- View `talk`: heading "Tell us how you teach", "<batch> · about 5 minutes · question n of 4", the four questions (QS), "Speak in English, Hindi or a mix. You can also type.", "🎙 Record answer (simulated)", "Your words (check and correct)", "Next question", "Skip", "I would rather start from a sample", end card "n of 4 answered" / "The draft uses your words. Nothing is official until you approve it." / "Create my draft path (simulated AI)".
- View `path`: note "Draft. Parents cannot see it. Edit anything that does not sound like you." (or "Parents still see version N until you approve this."), button "This sounds like me: approve".
- Errors: "Record or type an answer, or tap Skip." / "Answer at least one question, or start from a sample." States: transcription failure leaves typing possible; offline refuses with the standard connection message.

## Negative and boundary cases
- N1 fewer than 4 answers still makes a draft (1 answer is enough, as in the prototype): T8.
- N2 zero or blank answers refused and one blank stage is offered to type into: T7.
- N3 transcription or AI draft fails, coach can type: T9.
- N4 parent opens the path before approval and sees nothing; stranger and other academy likewise: T4, D1, D2, D3.
- N5 edit after approve creates a new draft, parents keep the last approved version; approving again makes v2 and keeps v1: T5, D4.
- N6 approving with no draft is refused: T6.
- N7 sending the same approved stages twice (lost reply) adds no copy: D4.

## X1 to X10
- X1 Input: empty answers, one answer, Roman Hindi text (T1b, T7, T8).
- X5 Access: linked parent sees only approved versions; stranger, signed-out and other academy coach see or change nothing (D1 to D3).
- X9 History: versions are kept (v1, v2) and parents see the latest approved only (T5, D4).
- Not applicable: X2, X3, X4, X6, X7, X8, X10 for this lane because voice capture, offline holding and the screen states belong to the voice scenarios (S-20 to S-25) and the existing TeachingPathCard component tests.

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-05-T1 | unit | testing/v4/unit/teachingpath/S-05-spoken-answers-draft-path.test.ts | prototype answers (mention "clay") quote the coach words, not the clay sample | BLOCKED-BY P44 |
| S-05-T1b | unit | same | without a keyword the draft quotes the coach words | PASS |
| S-05-T2 | unit | same | "Jab bachcha khud bole" appears under signs | BLOCKED-BY P44 |
| S-05-T3 | unit | same | the four questions exist in the app | BLOCKED-BY P44 |
| S-05-T4 | unit | same | draft invisible to parents | PASS |
| S-05-T5 | unit | same | approve v1, edit, approve v2 | PASS |
| S-05-T6 | unit | same | approve with no draft refused | PASS |
| S-05-T7 | unit | same | zero answers refused, blank stage offered | PASS |
| S-05-T8 | unit | same | fewer than four answers still drafts | PASS |
| S-05-T9 | unit | same | transcription failure fallback | PASS |
| S-05-D1 | db | testing/v4/db/teaching-path/S-05-S-06-teaching-path.test.ts | parent, stranger, other coach see zero before sharing | PASS |
| S-05-D2 | db | same | linked parent sees exactly v1 after approval | PASS |
| S-05-D3 | db | same | other academy cannot publish; signed-out refused | PASS |
| S-05-D4 | db | same | v2 for parents; retry adds no copy | PASS |
