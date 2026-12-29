# `v6.6/last-join` 5ebef67d5 (P359) and `v6.6/ai-2` 6440e2fa5 (P364): CHANGES NEEDED, one thing each

P358, 29 Dec 2026.

## last-join 5ebef67d5: a harm line stays 24 hours; harm by the class review's rule
**HIGH: while a harm line waits, every other note is blocked.** Shown in the browser: say "Aarav kicked the ball well. Kabir fell and hurt his hand.", approve and send; then say "Diya drew a lovely house."
- Home says "2 updates are waiting". "Approve and send all" sends nothing and opens Review (`sendAll` stops at anything that cannot be sent).
- Review shows only Kabir's line, with one button, "Remove". Diya's note comes after it is pressed. So the coach has to delete the harm line within minutes, against the ruling that it stays until they choose.
- By the code (`if (!drafts[0]) return <Saved>`) the messages that coaches saved for the owner cannot be opened either. Not run.
- Repair: drafts with harm only come last in Review, with a way past them that keeps them; `sendAll` leaves them out; Saved opens when only harm is left.

**Right:** the 236 harm notes and the 80 sentences of the list are all held. Ordinary sport held as harm: 10 of 50 (26 before). Every sentence in our own voice tests that only the old list called harm is sport. After 24 hours the line goes; signing out asks first; the forms of two academies stay apart. LOW, still held: "punched the pad with power", "learned the side kick and the punch", "slipped past two defenders".
**Ran:** typecheck clean; unit 2,360 of 2,360; browser 147 of 147 (feedback, review, notifications, walk-back) and one of my own, above.

## ai-2 6440e2fa5: the words of the courses
**MEDIUM, new since 49afb7181: a child on no list called Swara, Surya or Sruti reaches a parent's draft more often**, because the three stand in `courseWords.ts` (music, Surya Namaskar, tuning). The same for Hunter, Chase and Scarlet. Three sentences each:

| | "Played with ..." | "Helped ... finish" | "Got a hug from ..." |
|---|---|---|---|
| Swara, with a capital, 49afb7181 | held | held | held |
| Swara, with a capital, now | held | held | **offered** |
| swara, in small letters, 49afb7181 | held | held | offered |
| swara, in small letters, now | **offered** | **offered** | offered |

36 words of my two name lists pass in at least one of them; most of the rest nobody is called.
- Repair, both: put swara, surya, sruti, hunter, chase, scarlet, harmony into `NAMES` of `tests/v66-course-words.test.ts` and write the list again; and let a capital inside a sentence behind "from" count as a name, as behind "with" and "helped".
**Right:** `par` 0 of 39 names offered (13 before) and 40 of 40 ordinary lines offered; `mate` 0 of 352; `normal` 188 of 196 offered (183 before), questions 4 as before; `khushi`, `cut` and `owner` 0.
**Ran:** unit 2,197 of 2,197 (all v66), typecheck clean. Browser: not run by me.

**NOT RUN, both:** the full suites, the real words service, a real AI, a real phone, Safari.
