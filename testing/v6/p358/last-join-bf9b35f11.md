# `v6.6/last-join` bf9b35f11 (P359): CHANGES NEEDED, one thing. And my MERGE for #950 at bf08537e5 is taken back for the same thing

P358, 29 Dec 2026.

**The HIGH of 5ebef67d5 is repaired.** Lines about harm stand last; ordinary notes, "Approve and send all" and the owner's saved messages no longer wait behind them; each harm line has its own Remove. My example is a test now.

**HIGH: a second recording in the same class erases the first, without a word.** Shown in the browser, on Voice under To parents:
| said first | Home then | said next, same class | Home then |
|---|---|---|---|
| "Aarav sang the whole song." | 1 update, Aarav | "Diya drew a lovely house." | 1 update, **Diya only** |
| "Kabir fell and hurt his hand." | 1 update | the same | 1 update, **Diya only: the harm line is gone** |
| both | 2 updates | the same | 1 update, **Diya only** |

- The class has one form, and the form one `voice`: `onVoice` puts the new words in the place of the old (`FeedbackScreen.tsx`), and `late` in `formStore.ts` too. On development each recording was a draft of its own on the server, and all of them waited.
- It goes against P314's ruling as well: a harm line ends only by Remove, 24 hours or sign-out. A recording that holds only harm is never "sent", so it always lies where the next recording goes.
- **It is in bf08537e5 too**, by the same code. I had only seen it for words that arrive late, and called it LOW. That was wrong: my MERGE for #950 at bf08537e5 no longer stands.
- Repair: when a voice with another `draftId` comes in (`keep` and `late`), put the old one, whole, under a name of its own first, as `sent` does with harm (`apart`). `waiting`, Home, the bell and Review already read every place, so all of them show there.

**Voice sends only at the coach's own tap: right.** At 3 minutes and in the background it stops, keeps the sound in memory, and the button says "Your recording waits here. Tap to turn it into words." LOW: there is no way to drop such a recording without sending it, but to leave the screen.

**Ran on bf9b35f11:** typecheck clean; unit 860 of 860 (voice, feedback, notifications, today, students, class review, library); browser 151 of 151 (feedback, review, notifications, today-faults); the three of my own above; `harm` 236 and 80, none missed. The small rules and capture in this branch are P357's verdicts. **NOT RUN:** the full suites, the real words service, a real phone, Safari.
