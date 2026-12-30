# P475, handover of the page repairs (30 Dec 2026)

Branch `voice-lab/page`, `feat/voice-lab` of 934c02d4d merged in. Robot-tested only, not reviewed (P473 does). Points 1, 2, 3, 5, 6 and 7 are done; **4 and 8 are open**.

**Done, each with a test**
- 1: tab d without a second engine has the button "Open the tab Live transcript" (`doubt/tab.ts`, `doubt.spec.ts`).
- 2: tabs c and d stop their sound in the same moment as 'leave', also at Sign out and pagehide (`review/player.ts`, `review.spec.ts`).
- 3: tab b loads the recording part when it opens (`hear/tab.ts`, `hear-joined.spec.ts`).
- 5: was right already: Standard, Voice focus, Raw and Sound file have their names in the list and in the CSV. Only a test was added (`results.spec.ts`), so it was never red.
- 6: the prompt field states the limit (`feedback/editor.ts`, `feedback-prompt.spec.ts`).
- 7, VL-H-04: a fault of the test, not of the page. The page asks five things when Results opens. On a busy machine one was still on its way when the test ended the session; it was refused, the page closed as it should, and `#refresh` was gone. Made to happen by holding back `choice` for 0.7 s: the same click timeout. The test now waits until the five have arrived; no timeout was raised.
- 7, by eye at 320 and 390, tabs a to e: "Transcript in use" cut the engine's name off at 320, now written out below the picker under 600 wide; three places where a button or box touched its neighbour (Start talking, Take for my choice, Compare recorders). `page.spec.ts` measures them.

**Open, in order**
1. Point 4, microphone in use by another app. Needs a word of its own in `contract.ts` (not our file). Asked of P470, no answer yet: `MIC_BUSY: { status: 0, say: 'The microphone could not be opened. Another app or a call may be using it. Close it and try again.' }`, also in `PHONE_ERRORS`. Then `record/microphone.ts`, the catch of `getUserMedia`: `NotReadableError`, `TrackStartError` and `AbortError` give `MIC_BUSY`. `record.spec.ts`, "Record with Voice focus" after `refuse('NotReadableError')`, expects the wrong sentence today: change it to the new one first and see it fail.
2. Point 8, IndicConformer Hindi: not begun. Start with `testing/voice-lab/hear-MEASURED.md` and `testing/voice-lab/hear-indic/`.

**Not looked at by eye:** the page again after the spacing repairs (measured only), the ONE_LISTENER banner with its button, a recording while it runs, 390 of tabs a, c and e.

**Tests on this content:** browser 189 of 189, typecheck clean, unit 658 of 659: `page-built.test.ts` is red until P470 builds at the join.
**NOT RUN:** a real phone, Safari, a screen reader by ear, the real server, `npm run check:gate`.
