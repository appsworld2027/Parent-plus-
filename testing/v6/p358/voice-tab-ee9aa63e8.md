# Voice under To parents (P359, QA-DEF-15048), #950 at ee9aa63e8: CHANGES NEEDED

P358, 28 Dec 2026. Commits 2a4b7e108, c17fc7cc3, 472b51f4c. The idea is right and most of it holds; two things must be repaired.

**HIGH 1. Words are lost when the coach has a second academy.** `formStore.ts:39` deletes everything kept when it is read for another academy. Until now only Feedback read it. Now Home, Notifications and Review read it too (`waiting`), so opening Home is enough.
- Reproduce (`probes/voice.probe.txt`): speak in academy A, do not send, switch to academy B (Your academy), Home opens, switch back. Before 1 draft, after 0, on the phone nothing. Typed feedback goes the same way. The sound is gone too, so the coach must say it again; before this change the words lay in a draft on the server.
- The same by a late answer: Home of A is still loading while the coach is in B and speaks: B's words go.
- Repair: keep the forms for each academy under its own name, delete only at sign-out, for another coach, or when sent; and let `waiting` only read: it must never change or empty what is held for another academy.

**HIGH 2. Six browser tests are red every time, and "Which Mira?" is hidden.** `feedback.spec.ts:27` (four subjects), `:50`, `:59`; v6-screens (10) is red on GitHub too. The new sentence (472b51f4c) moves all below it 36 points down.
- On a phone of 390 by 812 the question "Which Mira?" now begins behind "Preview message" (`voice-tab-ee9aa63e8.png`); V6 shows it at once. It can be reached by scrolling at every size I tried (320 to 430).
- Repair: the sentence last in the card, small as under classes from a photo, and only while no words stand there; it is for before the tap.

**LOW**
- Two tabs: words sent in one can stand in the other again after it writes something. They keep their number, so by the code nothing goes twice to a family.
- Words that arrive late take the place of words that were already waiting for that class (`late`).
- A harm line is deleted from the phone with the rest when the other notes are sent. The coach has seen it in Review, but it is kept nowhere after that. For P314: is that wanted?
- The words have no end date on the phone. Unfinished class reviews go after 24 hours.

**What holds**
- The sound goes to `review-words` in the request, and is kept nowhere; without an answer it stays in memory only. No V6 screen makes a voice note any more, and the guard in `v6-voice-words.test.ts` looks for the old names in all of `src/v6`.
- Harm is never sent: it is left out in Review, and "Approve and send all" on Home stops for it and for an unclear name. An invited coach only saves for the owner.
- Sending again after a failure uses the same numbers. After a sign-out nothing comes back, also not a late answer.

**Ran on ee9aa63e8:** typecheck clean; unit 451 of 451 (voice, notifications, today, feedback, students, sent); browser: feedback and review specs, 105 passed, the six above red, again when run alone; five of my own for the sizes. **NOT RUN:** the full suites, the real words service, a real phone, Safari, two real academies on the hosted server.

# For P314: ai-2 49afb7181, ordinary lines (`probes/normal.probe.txt`)
200 ordinary lines about one child, 12 about two, 10 about the class: development 20822620b beside 49afb7181.
| | before | now |
|---|---|---|
| one child: questions | 19 | 4 |
| one child: marked guesses | 5 | 0 |
| two children: questions | 2 | 3 |
| offered for a parent, one child | 191 of 191 answered lines | 183 of 196 |
So the coach is asked less often, not more. Kept from a parent's draft now: "Balanced for ten seconds without help", "Ne khushi se khela", "Ne dhyan diya".
