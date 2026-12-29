# Coach Plus V6.6 on the live address, 29 Dec 2026, 04:50 to 04:59 UTC (P366, walked by a separate tester)

Address: https://parent-plus-varcel.vercel.app. Vercel: production deployment `dpl_DZ2WKy2i9EeJcyQwTc8CeQHyu41L` of commit 36801b691, READY, the live address points to it. Project name in Vercel: `parent-plus-varcel` (not `parent-plus`).
Bundle seen: `index-101e807955386151650ea97ef0a9541e.js` (not matched to the commit by itself). Database: `parentplus-dev`. Chromium 390 x 812, Asia/Kolkata, pretend microphone. Invented people only: coach p366-live-coach@example.test, children Pia Larkton, Milo Fernby, Zuri. No parent was connected and nothing was sent.
The pictures were in the tester's scratch folder and are not kept in the repository.

**Verdict: one blocking fault, wrong child (QA-DEF-15062 below). The tester stopped there. No words were lost and nothing crashed.**

| Step | Result | What was seen |
|---|---|---|
| 1 Open | PASS | Welcome sharp on the one slide viewed; scripts and fonts 200 |
| 2 Sign up, set up, out, in | PASS | 1 class, 3 children, still there after signing in again |
| 3 Home and four tabs | PASS | All open; see findings 1 and 2 |
| 4 Record a note, Save | PASS | The exact words are there after a reload |
| 5 Class review by writing | PASS | 5 notes saved; each line only on its own child's page; the line about a hurt says "Never sent to parents" and was not in the Quick preview |
| 6 A child's page | PASS | Right child and words on all three; every tab opened for one child only |
| 7 To parents | FAIL | QA-DEF-15062. Voice behaved as expected: "Voice isn't available right now. Type it instead"; recording and typed words kept; typing and preview work |
| 8 Sign out | NOT RUN (part) | Stopped for the fault. The sign-out of step 2 returned to Welcome with no name in the text; an inner address after sign-out was not tried |
| 9 Console and requests | PASS to 04:59 | `start_class` 500 twice (finding 3); `review-sort` CORS once and `review-words` 503 OFF once, both known; no page error; the `class_lessons` timeout did not appear |

## QA-DEF-15062, blocking (wrong child)
1. Students > Pia > "Share feedback for Pia". Pia is chosen: right.
2. Tap the chip of Milo, write nothing, leave by the Students tab.
3. Open Pia's page, "Share feedback for Pia" again: **Milo is chosen**, the box is empty, no warning.
4. Words typed for Pia, Preview message: "Private to Milo Fernby's parent", with "Approve and send" ready.

Seen first at 04:58 (Milo's button opened Zuri), reproduced 04:59:01 to 04:59:13 UTC.
- The coach can see the wrong name before sending: the chosen chip, and the line "Private to Milo Fernby's parent" on the preview. Nothing asks.
- Cause: `src/v6/students/formStore.ts:62` at 36801b691 compares only whom the form was opened for (`openedFor`), not who is chosen (`form.who`).
- Not new in V6.6: 8713d7467 has the same condition and its chips do not change `openedFor` either. Read in the code, not walked there. **So a Vercel rollback is not expected to remove it.**
- Repair: branch `fix/feedback-right-child`, 9afb399cd, tests plus repair, no pull request, not merged.

## Not blocking, seen once by the tester, cause not looked for
1. A class on Mon and Tue, set up on Tuesday 10:22 IST for 10 to 11 AM: Classes says "No class on Tue" and "This week, 0 sessions"; the tile "Mon 28" opens the class of Mon 4 January.
2. A new coach cannot review until a class was run in the app: Home > "Record Feedback" leads to a page with no way to write; Class history > "Review a class" says "Add a class first" although a class exists.
3. Start class too early: the right message is gone in under 3 seconds, and the server answers 500 (P0409).
4. Quick: only "Focus" was ticked, the preview also had "Try at home: Look closely at your cup, then draw it."

## NOT RUN
The rest of step 8; Approve and send; a real parent receiving a message; photo, video and file capture; a real phone.

Left on the database: the invented coach account above with its class and children.
