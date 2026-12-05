# PM exception record: Today parity with prototype v4 (G1, lane L1, P61, 5 Dec 2026)

Reference: `docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html`, view `today` (`V.today`, lines about 596-602 and 799-802).
Status: PROVISIONAL decisions by the AI under AGENTS.md A5/C11; open to reversal by the founder. Nothing here is separately approved.

## v4 Today order (prototype), then what the app now does
| # | v4 | App now (branch ai/v4-l1-parity-20261205) | Match |
|---|---|---|---|
| 1 | Run one-minute class card (next unsaved class today, "Attendance, today's topics and a few children, in one flow") | `OneMinuteCard` (src/today/TodayTop.tsx), shown under the tiles whenever a next class exists; button opens that class (attendance first). Test: tests/component/TodayTop.test.tsx | Match on entry point; see D1 |
| 2 | "Timing clash today / Check My Week" row, not for the Coach role | `TimingClashRow`, Owner and Admin only, opens My Week. Fed by `warningsOn` (src/today/myWeek.ts) from P58's `weekWarnings` | Match; see D2 |
| 3 | "A kind check-in may help" row | `CheckinsCard` (G6, already built) moved up to sit here | Match; richer than v4 (editable approved message) |
| 4 | "Speak your feedback" card, then "Families connected" ring row | `SpeakFeedbackCard` (opens the Updates screen, which holds the recorder) and `FamiliesRing` (P56 data, counts only, honest error) | Match |
| 5 | Needs you | unchanged (voice draft rows, safety glance inside) | Match |
| 6 | My Week, Child cards, "I cannot teach today" row of buttons | Spotlight, My week card, "I cannot teach today" card (UnwellCard) stay below Needs-you-adjacent blocks as before; Child cards are reached from the menu | D3 |

## Differences and why
- **D1 One-minute class is a launcher, not the full flow.** v4 runs attendance, topics and up to three children in one 60 second screen. The app has the pieces (attendance screen, Spotlight that now skips absent children via P58's `suggestChildren`, note rule `checkOneMinuteNote`, time model `runOneMinute`) but no single combined screen. Decision: the card opens the class so attendance comes first; the combined screen is a V1 follow-up, tracked as S-18 (owner P58/L4). The locked Spotlight copy stays (decision of P31, unchanged). The note rule `checkOneMinuteNote` has no input to guard until that screen exists: NOT WIRED, NOT RUN.
- **D2 Clash data is batch data only.** (Still open at P70: own-slot source asked from P68.) My week has no private-lesson source, so clashes inside one academy cannot occur and cross-academy clashes need a second academy (one academy per tutor). Real signals today: different rooms with under 30 minutes between classes show "leave time to travel" and the Today row says "Short travel gap today". No private lesson is invented. Needs a source from L4 (asked P59, owner of src/classes) to show private-lesson clashes.
- **D3 Position of Spotlight, My week and the unwell card.** v4 puts My Week and "I cannot teach today" as buttons under Needs you. The app keeps the cards because locked v3 acceptance specs and e2e (today-menu, coach-needs-you) pin them; moving them risks the locked tests for no safety gain. Recorded, not changed.
- **D4 Raw ISO dates in My week** fixed in #228 (`weekDayLabel`, "Mon 30 Nov"); verified here by tests/my-week.test.ts.
- **D5 Families ring on Today and a Families menu row** are additions v4 also has (view `families`); the row is for every role.

- **D6 "I cannot teach today" (P70, G1 review P63 items 1, 2, 5).** Now matches v4 `unwell`: the button and heading read "I cannot teach today", the sub line "One action for every class left today. No reason about your health is shared.", the classes left today are listed, "Cancel today’s classes" says "N classes will be cancelled. No message goes out until you send it.", then "Today is cancelled / Send each notice yourself." with one send per batch. The card is hidden for the Coach role (as in v4). Differences kept: (a) the notice is sent in Parent Plus, not by "Open group in WhatsApp (simulated)" (founder rule: child content in-app only; the notice names no child but one channel keeps it simple); (b) one notice per batch, not per class, so a batch with two classes today gets one message listing both times; (c) the notice text is the existing family notice ("Class update: your coach is unavailable, so <batch> on <day> at <times> is cancelled. We will share a make-up date soon. Reply to this message if you need anything.") instead of v4's "<batch> on <day> is cancelled. I will share a new time soon."; both carry no health reason. The date and note fields were removed (v4 is today only).
- **D7 Schedule single cancel (S-34).** Nothing is sent at cancel time: "Families have not been told about this change." with "Send notice to N families"; after sending, "In-app notice queued once for connected guardians". The class is recorded as told (`mark_class_notice_sent`) only after the notice went out.

## Not run
Screenshots versus v4 for the new Today block: NOT RUN (Playwright browser download and hosted egress are blocked in this workspace; the Vercel preview of the PR is the founder's check).
