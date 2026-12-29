# Review of #955 (messages to parents are sent safely), round two, by P398

**Verdict: CHANGES, for exactly ef4d9bc88850c31c0760a9c3877dff6f39d88f64** (base 212db82679ad62985c6a6eca53c2ad74187a569b). One blocking finding, new with this change. F1 to F6 of round one are repaired; F7 is settled by a corrected text.

## Blocking
**G1. The app says "Sent", but the message never leaves.** A number is now remembered with its words until the server has answered (`asked` in `src/v6/students/formStore.ts`). It is only forgotten in `forget`, after a good answer under that same number. When the app learns in another way that the first message went, the number stays. The same words written later get the old number back (`numberOf`). The server answers what it already did (`queue_parent_feedback`: an existing request returns its old result), and the app shows Sent.
- Steps (P1): approve "Lovely work" for one child; it reaches the server, the answer is lost. Edit to "Lovely work today", approve: the app says "Your first message has already gone". Approve the correction: sent. Later write "Lovely work" for that child again and approve.
- Expected: the parent gets it, or the coach is told that it does not go. Actual: the Sent screen; the parent got two messages, not three. The base sends all three.
- Same with another child (P4): the first went, the words were turned to the other child and sent there, then written for the first child again: Sent, not delivered. The base delivers.
- It has no end in time: it lasts until sign-out, also after a restart. Quick makes the same words easily: one tap on "Growing" is always "Confidence: growing."
- Direction, for the builder to decide: when a number comes from the memory and not from the form, first ask the server whether it went (`stored`). If it went, say so with the existing "already gone" words and let the coach send again under a new number. At the least, forget a number as soon as the app was told that it went.

## Not blocking
- **G2, same cause, the price of repairing F3.** No answer, words cleared, the same words written later (P2, Type and Quick): Sent, one message. Right for a second try, wrong for a new message a week later; the coach cannot see which it was. The base sends a second one. The first direction under G1 covers this too.
- **G3, read only.** Words the coach cleared stay in the phone's memory with that number until sign-out, without an age. Only this coach's phone, removed at sign-out and for another coach.

## Round one, looked at again
| Finding | Now | How |
|---|---|---|
| F1, F2 typed words lost by a Quick send | PASS | screen tests; fail on round one's code |
| F3 same words twice under two numbers | PASS, but see G1 and G2 | screen tests, also after a restart; walks |
| F4 review words offered again after a restart | PASS | screen test; fails on round one's code |
| F5 a transcript empties Preview | PASS | screen test; fails on round one's code |
| F6 cleared words come back | PASS | unit test; fails on round one's code |
| F7 words of a review whose child left | text corrected in 05-DECISIONS | read |

## Tests
- Not weakened: no test skipped, removed or loosened in the difference to the base. The number maker of the test now gives a new number each time, which is stricter.
- On round one's code 20 of the new tests fail (9 screen, 11 unit); all pass on this SHA.
- The builder's random walks look for doubles and lost words, not for "Sent but never delivered". That is why they do not find G1.

## What ran
- **Robot-tested:** type check; 912 unit tests in 43 files about feedback, voice and review; 124 screen tests in 7 files; 10,000 random walks with new seeds, nothing found; own probes P1 to P4 on this SHA and on the base, in the real screens with a pretend server that follows the SQL.
- **Phone-tested:** NOT RUN. **Coach-tested:** NOT RUN.
- **NOT RUN:** the whole suite here; browser tests here (Your page over the menu, 15050, was judged in round one); GitHub's full run was still queued; a real server; two browser tabs.

Probe: `probe-955-remembered-number.txt`. Copy it to `tests/component/zz-p398.test.tsx`, run with `vitest.component.config.mts` and `OUT=<file>`; it writes what the parents got, it does not judge.
