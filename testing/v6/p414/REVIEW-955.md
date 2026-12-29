# Review of #955 (messages to parents are sent safely), by P414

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
