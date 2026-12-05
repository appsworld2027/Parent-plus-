# S-20 Voice feedback happy path, four updates

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-20; REQUIREMENTS CP-F1..F5 (speak, split, review, approve, in-app delivery). Features: CP-F1 CP-F2 CP-F3 CP-F4 CP-F5. Level: U D B. Phase: V2. Owner of open gaps: P38.

> Pack text: Happy path: coach speaks about Ria, Aarav, Kiara and Vihaan; drafts show one note each; approve publishes four in-app updates, each visible only to its family

## Given / When / Then
- **Given** the class Clay Juniors with Ria, Aarav, Kiara and Vihaan, and the spoken sample P-1: "Everyone worked hard on pinch pots today. Ria rolled her coil all by herself. Aarav needed a little help but kept trying. Kiara finally touched the clay without hesitation. Vihaan shaped a tiny bowl."
- **When** the coach reviews the drafts (the splitter output) and taps send.
- **Then** the review shows four editable child notes (one sentence each) plus one group note "Everyone worked hard on pinch pots today."; approve saves 4 single-child notes (recipients = that child only) and 1 group note (recipients = the four children), queues each for exactly its recipients, closes the draft once, sends nothing by WhatsApp; the push text is content-free ("New update from your coach").

## Fixtures (fictional only)
- Sample P-1 and roster RA (s0 Ria, s1 Aarav, s2 Kiara, s3 Vihaan) from `testing/v4/eval/prototype-samples.json` (the 60-case splitter eval in `testing/v4/eval/splitter.eval.test.ts` is reused, not repeated).
- Database: academy "Fictional Clay Studio" (owner owner@example.test), second academy with coach other@example.test, parent parent@example.test, batch Clay Juniors, four enrolled children with ids 71..74.
- Browser: shared fictional backend plus extra students Aarav, Kiara, Vihaan, and the drafts the splitter returns for P-1.

## Expected screens (prototype v4)
- View `speak`, step `drafts`: sections "Notes by child" (one card per child with "Note for <name>'s family") and "Group note" ("No child names"); buttons "Approve and send in app", "Discard all"; note "Approving sends one update per child, inside Parent Plus only. Parents see only their own child. Audio is deleted."
- Step `done`: "Approved. The audio was deleted. Nothing went to WhatsApp."
- Built app (accepted wording differences, not asserted): "Review your voice note", "Send to parents", "Sent to each child's parent in the app."; asserted: "Nothing is sent by WhatsApp", one textbox per child named "Note for <name>", "Note for Whole class note".
- States: empty draft "No notes were found in this recording."; Send disabled while any note is undecided; busy "Working…".

## Negative and boundary cases
- N1 an empty draft, or one where every note is skipped, cannot be approved ("There is nothing to send."): T6, T7, T8.
- N2 a double tap on Send publishes once: T5, D4, B2.
- N3 another academy's coach, a parent and anon cannot read the drafts, notes or handoffs: D5.
- N4 an edit before approve is what is sent: T4, B1.
- N5 audio is deleted on approve (marked deleted and queued for removal): D1, D3.

## X1 to X10
- X3 Safe saving: the retry and the double tap create no second note or handoff (T5, D4); the draft closes once (T2, D6).
- X5 Access: each family receives only its own child's note plus the group note, never another child's name (T3, D2, D5); `save_voice_draft` is not callable from the app (D7).
- X9 History: one recorded observation and one handoff per child stay in history after approve (D2, D3).
- Not applicable: X1 (no free-text form is added here, input rules are in S-21 to S-25), X2 (the screen states are in S-21 and S-24), X4 and X6 (no list or filter), X7 and X8 (no touch target or reading level change), X10 (connection loss is S-24 and S-25).

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-20-T1 | unit | testing/v4/unit/voice/S-20-voice-happy-path.test.tsx | review shows one note per child and one group note, in-app only | PASS |
| S-20-T2 | unit | same | approve: 4 single-child notes + 1 group note, queued only for own recipients, draft closes once | PASS |
| S-20-T3 | unit | same | no child note names another child; group note names nobody | PASS |
| S-20-T4 | unit | same | an edit before approve is what is sent (N4) | PASS |
| S-20-T5 | unit | same | a second tap while sending publishes once (N2) | PASS |
| S-20-T6 | unit | same | empty draft: message shown, Send disabled, nothing sent (N1) | PASS |
| S-20-T7 | unit | same | all notes skipped: Send disabled (N1) | BLOCKED-BY P38 |
| S-20-T8 | unit | same | approveVoiceDraft with nothing to send is refused "There is nothing to send." (N1) | BLOCKED-BY P38 |
| S-20-T9 | unit | same | push body is content-free | PASS |
| S-20-D1 | db | testing/v4/db/voice/S-20-voice-approve.test.ts | draft holds one note per child plus a group note; audio queued for deletion (N5) | PASS |
| S-20-D2 | db | same | approve gives each family only its own note plus the group note | PASS |
| S-20-D3 | db | same | draft closed, note approved, audio marked deleted (N5) | PASS |
| S-20-D4 | db | same | approving twice creates nothing new (N2) | PASS |
| S-20-D5 | db | same | other coach, parent, anon see nothing (N3) | PASS |
| S-20-D6 | db | same | other coach cannot close the draft; undecided item refused | PASS |
| S-20-D7 | db | same | save_voice_draft not callable by a coach | PASS |
| S-20-B1 | browser | testing/v4/e2e/S-20-voice-happy-path.spec.ts | speak, review five notes, approve: five in-app updates, no WhatsApp | PASS |
| S-20-B2 | browser | same | a double tap on Send publishes once (N2) | PASS |
