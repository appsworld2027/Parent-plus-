# Review of #955 (messages to parents are sent safely), by P414

## Verdict: MERGE. Repair judged at edb65f62f91e02628a18a9498399b276cbd7e325, update at b80d21523605e1986839c9922a6f3c2e73e73b5d
**The update, b80d21523605e1986839c9922a6f3c2e73e73b5d: MERGE for exactly this SHA, once `ready-to-merge` is green on it.** It joins edb65f62f with pilot/development 589a0ed3f (#958, #962).
- Only `docs/product/coach-v6/05-DECISIONS.md` differs from what git makes by itself; that was the one conflict. Every row of both sides is there, no line is new, no conflict mark is left. One row ("Changed words in the feedback form after a lost answer") has the newer text of #955; the other side had not touched it.
- Run again on this SHA: type check; 68 unit tests in 3 files; all 38 screen tests; my 12 screen probes (one message each); 12,000 walks, no message twice, only H2 (1) and H3 (5).
- GitHub's run on this SHA had only just been queued.

Judged: only the difference after 0f1dedbe3 (one commit). No blocking finding. H1 of P407 and the reversed order H1b below are repaired, by the rule and not by a patch for one case: a send counts as "did not go" only when no earlier try under its number was left without an answer. That is kept on the phone.

| What | Before (0f1dedbe3) | Head |
|---|---|---|
| Real screens R1 to R4: both orders, typed and Quick, with and without a restart (8 cases) | 2 messages in each | 1 message in each, and the coach is told |
| R5 refused, restarted, approved; R6 two quick taps | 1 | 1 |
| Own random walks: the same words twice to the same recipients in the same class | 15 in 100,000 walks | **0 in 112,000 walks** |
| Lost words, the wrong child, words of another coach, "Sent" for what did not go | none | none |

**Tests.** With the old `formStore.ts` put back, all 7 new tests fail (6 screen tests, 1 store test). No test was changed to ask for less; the pretend server only learned "no connection".

**Two copied windows (asked by P405), 15084:** 64,000 walks, 3 doubles; each time the same words to the same child. Nothing lost, never another child, never "Sent" for what did not go. With one window: 0 in 16,000. That is the accepted limit.

**The wider allowance of the committed walk for Quick words turned to another child:** harmless. My walk does not have that allowance and finds no such double.

## Later, not blocking; all of it was there before this change
1. **The same words to other recipients**, for example to one child without an answer and then to the whole group: that parent reads them twice, without a warning (7 in 112,000 walks). The builder names it OPEN in `05-DECISIONS.md`; it needs a defect number.
2. **H2 of P407**, "already gone" though nothing went (3 in 112,000). The words stay and can be sent. It can also be said on the screen, not only in a toast.
3. **H3 of P407**, words that were sent stay in the form (51 in 112,000). Only another Approve would send them again.
4. The committed walk still counts words that are written again as the coach's own wish, so it cannot find H1. The 7 new tests do.

## What ran on edb65f62f
- **Robot-tested:** type check; 68 unit tests in 3 files; all 38 screen tests of `v6-feedback-late-answers`; 12 own screen probes; the walks above.
- **Phone-tested:** NOT RUN. **Coach-tested:** NOT RUN.
- **NOT RUN here:** the whole suite and the browser tests (GitHub), a real server, an invited coach in the walks.

Probes: `probe-955-order.txt`, `probe-955-walk.txt` (P407's walk; it now says whether a double had the same recipients), `probe-955-windows.txt`.

---

## Early finding, before P411's repair (state judged: 0f1dedbe3f3140aae51654e082e4dc29dcf32a9b)
**H1b, blocking, the same kind as H1 of P407: the message goes to the parent twice and the app says "Sent".** The order is reversed, and the repair that P407 tried does not stop it.
- Steps (typed words and Quick): (1) Approve: it reaches the parent, the answer is lost, "We don't know yet if this was sent". (2) Approve again without a connection: "Could not save the notes". (3) Edit, clear, write the same words again, Approve.
- Expected: "Your first message has already gone". Actual: the Sent screen, and the parent has it twice. The same after the app was closed and opened before step 3.
- Cause: `failed(known)` in `src/v6/students/formStore.ts` marks the send `refused` because the last try certainly did not go. An earlier try under the same number may have gone. `tidy` then deletes the open send, and `open` skips it.
- **The rule to build:** a send counts as "did not go" only when no try under its number was ever left without an answer. The server's word also settles it.

| Probe (real screens, pretend server after the SQL) | 0f1dedbe3 | A: `approve` drops `refused` | B: A, and a kept mark "an earlier try has no answer" that `failed` respects |
|---|---|---|---|
| R1 refused, then answer lost, same words again | 2 messages | 1, told | 1, told |
| R3 the same, app closed and opened | 2 | 1, told | 1, told |
| R2 answer lost, then refused, same words again | 2 | **2** | 1, told |
| R4 the same, app closed and opened | 2 | **2** | 1, told |
| R5 refused, app closed and opened, approved | 1 | 1 | 1 |
| R6 two quick taps | 1 | 1 | 1 |

R1 to R5 were run typed and with Quick. A and B were tried in throwaway copies; B is a direction, not reviewed code: the whole suite and the random walks were not run on it.

**Later, not blocking:** after step 2 the screen says "Nothing is sent yet" although the parent has the message.

**Why the committed walk does not find it:** it counts the same words written again as the coach's own wish (`allow`), also when the coach was never told that the first had gone.

Probe: `probe-955-order.txt` (copy to `tests/component/zz-p414.test.tsx`, run with `vitest.component.config.mts` and OUT). It writes down what the parents got; it does not judge.

**NOT RUN:** a real phone, a real coach, a real server; the whole suite.
