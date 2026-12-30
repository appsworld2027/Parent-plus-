# Review of #955 (messages to parents are sent safely), round three, by P407

**Verdict: CHANGES, for exactly 0f1dedbe3f3140aae51654e082e4dc29dcf32a9b.** One blocking finding (H1), with a small repair that was tried here and works. G1, G2 and G3 of round two are repaired.

## Blocking
**H1. A message goes to the parent twice and the app says "Sent".**
- Steps, the same with typed words and with Quick: (1) Approve without a connection: "Could not save the notes". (2) Approve again: it reaches the parent, the answer is lost: "We don't know yet". (3) Edit, clear the words, write the same words again, Approve.
- Expected: "Your first message has already gone". Actual: the Sent screen; the parent has the message twice. Without step 1 the coach is told correctly.
- Cause: `failed(known)` in `src/v6/students/formStore.ts` marks the send `refused`. The second Approve goes under the same number, `numberFor` gives the send back with that mark on it, and `approve` stores it again. An open send then counts as refused: `tidy` deletes it when the words are cleared, and `open` skips it.
- Tried here in a throwaway copy: `approve` stores the send without `refused`. The coach is then told in both ways of writing, and 14,000 walks find no double. The repair needs its own test, shown failing first.

## Not blocking
Both need several approvals that the coach leaves within seconds on a slow line. Same likely cause: an approval the coach has left goes on working in `oneNumber`, and may end the number of a newer one.
- **H2, low.** "Your first message has already gone", but nothing went: Approve while the save hangs, back, turn to another child, Approve, back, Approve again. `wait` says "ended" also for a send that was only replaced or stopped, and `oneNumber` reads that as "went". The words stay, and "Approve as a correction" sends them. About 1 in 5,000 walks.
- **H3, low.** The message went and the app said Sent, but its words stay in the form. The parent has it once; only another Approve would send it again. About 1 in 1,500 walks.

## Tests
- Not weakened, read line by line. The pretend server is stricter than before. The one changed assertion ("earlier words are still known") asks for the open send of that child; that is named in the PR text.
- The committed walk does not find H1.
- The walk of P386 reported doubles because it called `numberFor` itself. That was the probe. H1 is another matter: it is in the app.
- The PR text and `05-DECISIONS.md` name the accepted limit of the copied window (QA-DEF-15084).

## Conflict
With #958, only in `docs/product/coach-v6/05-DECISIONS.md`. None with the other open pull requests (merge tried at af5ba39a8).

## What ran
- **Robot-tested, on this SHA:** type check; 67 unit tests in 3 files; 44 screen tests in 2 files; own steps R0 and R1 in the real screens with a pretend server that follows the SQL; about 32,000 own random walks (real store, real `oneNumber`, real `sendApproved`, late and lost requests, restarts, sign-outs): no lost word, no wrong child, nothing of another coach.
- **Phone-tested:** NOT RUN. **Coach-tested:** NOT RUN.
- **NOT RUN:** the whole suite and browser tests here; GitHub's screen tests were still queued; two windows; an invited coach in the walks; a real server.

Probes: `probe-955-walk.txt` (copy to `tests/zz-p407-walk.test.ts`; RUNS, SEED, OUT) and `probe-955-refused-mark.txt` (copy to `tests/component/zz-p407.test.tsx`, run with `vitest.component.config.mts` and OUT; it writes what the parents got, it does not judge).
