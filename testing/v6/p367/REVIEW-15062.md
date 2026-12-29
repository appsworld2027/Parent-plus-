# Independent review, rounds one and two, of the wrong-child repair (QA-DEF-15062), 29 Dec 2026

By a fresh sub-agent of P367 that wrote none of the code; shortened by P367. Pull request #953 into `main`. **Verdict on 5d1cd629d: MERGE, nothing blocking.**

| Way into Feedback | Result | How |
|---|---|---|
| Child page; Edit after Preview; Back through several openings; reload; two children with one first name | PASS | ran |
| Class review "Write to parent": words untouched, changed, cleared | PASS | ran |
| Home and Classes, which name no child; whole group; two classes | PASS | ran |
| "Write it again" on a message the owner gave back | PASS | ran in the store, screen read |
| Voice words that arrive after leaving, or after a tap on another name | PASS | ran; the second failed in round one, repaired |
| Leaving while a message is being sent, owner and staff | PASS | ran; failed in round one and on `main`, repaired |
| A child who left or is paused; data saved by the version on `main` | PASS | read only |

Random test: 8,000 and, with late sends, 5,000 runs of 40 steps: no lost word, no wrong child. No test was weakened; the regression tests fail on the code of `main`.

**Not blocking, on the list**
- 15063 (new with #953): a transcript that arrives while a typed message is being sent leaves the sent text in its form. Cause: `forget` in `formStore.ts` compares the mode too.
- 15064 (on `main` too): untouched review words whose send got no answer lose their message number when another child is opened first, so the parent could get the message twice. Cause: `untouched()` ignores `sendId`.
- 15065 (on `main` too, read): a coach signs out during a send and another signs in on that phone before the answer: `forget` could clear the second one's begun words. `late` guards against this.
- 15066 (on `main` too): review words the coach cleared come back when another child was opened in between.
- 15067 (on `main` too): words begun for a child who has since left or is paused stand under "Whole group"; Preview then says nothing is waiting, so nothing is sent wrongly.

**NOT RUN:** a real phone, native Back, a real microphone, a real parent receiving a message.
