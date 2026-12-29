# `v6.6/last-join` f94892a99 (P359): MERGE for Voice under To parents

P358, 29 Dec 2026. The difference to bf9b35f11 in `formStore.ts`. (`src/v6/week`, Class setup in the background, came in with it and is not mine; it goes to its own reader.)

- **HIGH, repaired: a second recording leaves the first waiting.** Not only my example: 4,000 random runs of ten steps each (`probes/keepall.probe.txt`): say, words that come late, type, send the typed one, turn to another child, open for a child, send, remove, reload, Home, two classes, two academies. The rule: heard words go only when they are sent or removed.

| | words lost | words back, or twice |
|---|---|---|
| bf9b35f11 | 2,779 of 4,000 | 0 |
| **f94892a99** | **0** | **0** |

- As before: harm 236 and 80, none missed; two academies apart; 10 of 50 sport lines held (the rule of `safe.ts` for all of V6.6). My earlier LOW, late words over waiting ones, is gone too.
- Still open, LOW: a recording that waits at the button can only be sent, or lost by leaving the screen. Ordinary words have no end date; in a browser they go with the tab.

**Ran on f94892a99:** typecheck clean; unit 1,458 of 1,458 (voice, feedback, notifications, today, students, class review, class setup); browser 142 of 142 (feedback, review, notifications, walk-changed). **NOT RUN:** the full suites, the real words service, a real phone, Safari.

#950 was still at bf08537e5 when I looked: my MERGE is for f94892a99, not for that head.
