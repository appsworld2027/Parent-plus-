# Independent review of #955: Feedback safety (QA-DEF-15063 to 15067, 15050), 29 Dec 2026

By P371 with a fresh helper; neither wrote the code. Judged on c619e612b into `pilot/development` (base ad7ceaf80). **Round one: CHANGES.** One new fault loses typed words. A new SHA needs a new look.

"Checked twice" = found by the helper and run again by P371 in the real screens with a pretend server, on this code and on the old code.

**Blocking**
- **F1, new with this change, checked twice: words that were never sent are lost.** For one child type "My typed words"; tap Quick, Growing, Preview, Approve; while the send runs leave, open the child again and tap Type (the words are there), leave; the answer comes. The typed words are gone. The old code keeps them. Cause: `forget` in `src/v6/students/formStore.ts` no longer compares `mode` and drops the whole form. It should drop only the part that was sent.

**On the old code too: not made worse here**
- F2, checked twice, same cause: type words, send a Quick message without any interruption: the typed words are deleted silently. The repair of F1 should cover it.
- F3, checked twice: a send without an answer, then the words are cleared, another child is opened, the same words are typed and approved: a second message number, so the parent can get it twice. `markCleared` and `park` drop `sendId`. The helper also reached it with two reviews of one child (`startFrom` in `fromReview.ts`).
- F4, run by the helper, cause read by P371: after a message from a review was sent and the app is started again, "Write to parent" offers the same words again under a new number. `used()` lives only in memory.
- F5, helper: a transcript that comes while Preview is open turns it into "Nothing is waiting". No word is lost.
- F6, helper: cleared words of one review come back when another review of the same child was opened in between.
- F7, helper: words of a review whose child has left do not go to the name the coach taps, though 05-DECISIONS says so. They wait under the child who left. Safe; the text is wrong.

| Asked | Result | How |
|---|---|---|
| 15063, 15064, 15065, 15066, 15067 exactly as reported | PASS | tests; 14 of them fail on the old code |
| Same words opened again during the send | PASS | helper: same number, nothing left after the answer |
| Two sends at once; one coach's words and another's; wrong child or group | PASS | helper: about 40,000 random walks of 45 steps; the same walks find 15063 to 15066 on the old code |
| 15050, Your page over the menu | PASS | browser, 26 of 26; its new test fails on the old code |
| Three fixtures ask a GET again after ECONNRESET | PASS | read: no wrong answer is asked again, no test is weakened |

**Robot-tested:** type check; 34 unit; 140 component; the GitHub check on this SHA is green, and has no test for F1 to F4.
**Phone-tested:** NOT RUN. **Coach-tested:** NOT RUN.
**NOT RUN:** a real server's answer to a second try; two browser tabs; an invited coach; a paused child on the screen; the random walks do not cover Quick.

**On the approach:** the faults share one cause. One form holds Quick, Type and Voice together, and the message number belongs to that form. If round two finds another of this kind, keep each way of writing apart, and keep the number with the child until the server has answered.
