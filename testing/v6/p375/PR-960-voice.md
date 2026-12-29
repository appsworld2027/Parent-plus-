# PR #960, voice to correct notes (P380): round one

**SHA a6ecab458** into `pilot/development` ad7ceaf80. Independent reviewer 2 (P375), 29 Dec 2026. Wrote none of the code.

**Verdict: CHANGES. Two findings are blocking.** The idea is good: invented sentences in noise go away when two listeners differ. But "the listeners differ" is read as "nobody spoke", also where the first one heard the coach well.

## Blocking
1. **A clear note is thrown away: lost words, new with this PR.** Real handler, answers written in the test. The base gives the words back; the PR answers 422 `NO_WORDS`:

   | First listener | Second listener | Base | PR |
   |---|---|---|---|
   | A clear Hindi sentence | The same in Urdu letters | words | no words |
   | A clear Hindi sentence | The same, put into English | words | no words |
   | A note of five sentences | Stops after the first sentence | words | no words |
   | One sentence | Five sentences | not run | no words (in `twoEars`) |

   None of it is far-fetched. Urdu letters for Hindi are why `hearHindi` exists, but only the first listener is asked again with `hi`. The contract itself says a service "may leave words out without a sign, above all in long recordings". `ears.ts` divides by the **longer** answer, so one short answer deletes a long one.
   In a review of several recordings, or one sent in parts, it is **silent**: `prepare.ts` turns `NO_WORDS` into an empty text, and the coach is not told that a part is missing.
   Asked for: words are only dropped when nothing speaks for a voice. Compare within the shorter answer or by part; ask the second again in Hindi too, or do not count an answer in other letters. In doubt keep the words, all unsure and unticked: that is already built.
2. **The marks vanish when words were there before: a wrong child can stand without a mark.** `sorted` uses `doubted` only when the parts are the whole text. After "add more" (4.3, step 1) the earlier words come in as `typed`, so the text is longer than the parts. "Rehan was shy today.", all unsure: alone it is unticked and a marked guess; behind "Mats were wet." it is **ticked and sure on Rehan**. With Karan heard for Kiran that is the wrong child, sure. Asked for: find the place of the parts behind the earlier words, and keep the marks of the first recording.

## Not blocking
3. **What only the second heard is lost without a sign.** First "Rehan was brave today", second "Rehan was not brave today": ticked, sure, no mark. The same in Hindi (नहीं). If the first leaves out "Aarav hit Mira", nothing says so. The base has the same fault, but now the app holds the proof. Advice, same PR: mark the line where the other heard more words, above all "not", "nahi", "नहीं", "નથી" and safety words.
4. **Marathi may come back in Gujarati letters.** "पण" is an everyday Marathi word, and `looksGujarati` counts the words of both listeners together, so one "पण" heard twice is enough. In the test the note then stands in Gujarati letters, without a word marked as unsure. What the service really answers to Marathi asked as Gujarati: NOT RUN. Advice: take "पण" out, count one answer at a time.
5. "He held the balance" behind a child whose name is unsure keeps its guess, but nothing says the name was unclear.
6. Two listeners of the same family can invent the same sentence: "This is the end of the day" twice stays, sure. A known limit, written in the builder's SUMMARY.
7. The sound of a video uses the same function, but `src/v6/record/check/notes.ts` reads only the text: no marks there.
8. The limit of a third rests on 19 recordings and only three rooms with noise.

## Attacked as the builder asked
- **Very short real notes:** "Aarav hit Mira." against "Our of hit mirror." is dropped whole, and it is harm. The coach reads that no words were heard, so it is not silent when it is the only recording.
- **An unsure name in a harm line:** right. It stays a question, never a guess.
- **The changed old test:** fair. It now has both services, and one service alone has its own test. Nothing was weakened.

## What ran (robot)
| Check | Result |
|---|---|
| New tests on the PR | PASS: 113 unit (with the older ones in those files), 3 component |
| New tests on the base | FAIL as they should: `v66-two-ears` cannot load, the one-service test, 2 of 3 component tests |
| My 595 cases (names, harm, sport) | The same result on the PR and on the base: 22 fail on both |
| Typecheck | PASS |
| Privacy | No name or class word is sent as a hint; a service without confirmed zero retention is still never asked |
| `copy-seed.json` (170 lines) | Order numbers and the two new texts; nothing lost in the lines I compared |

**NOT RUN:** the live function; real answers of either service; the browser walk; `npm run check` by me; the full GitHub run was still going. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.** No native speaker read the Hindi, Marathi or Gujarati.

To repeat: `pr-960-handler.ts.txt` and `pr-960-ears.ts.txt` (print, no pass or fail) go to `tests/p375/`; the handler one needs `OUT=<file>`.
