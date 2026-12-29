# Independent review of #970, the V6.6 shared picture (P429, 29 Dec 2026)

**Verdict: MERGE**, exact head `0e3cbfe4f76675e3af73c619acb537ad6ee87ffd`, against `pilot/development`. No blocking finding.
P429 wrote none of this code and changed no product code. Compared with the merge base `1fe13d378`; joined locally with `pilot/development` at `de4efbafc` without a conflict.

What the PR changes in the product: one rule in `src/v6/picture/model.ts` (a caption word that is a listed child's name with a longer or shorter vowel is asked about). It only adds questions; nothing that was stopped before goes now. The rest is evidence and TRACE.

## The questions

| Question | Answer | Proof |
|---|---|---|
| Wrong child, more than one child, no agreement, withdrawn | PASS | `server.probe.test.ts`, 9 checks through the app's own service on the real SQL: only that parent reads feed and file; phone names another child, or says nobody: refused; withdrawn between upload and the last step: nothing goes; withdrawn later: gone at once, a new yes does not bring it back. A second parent, another academy, an invited coach, an Admin and nobody signed in read no feed card and no file. Two children: the switch goes (component test), the server refuses (Q361-C03, not repeated) |
| Leaves the app | PASS | No link, download or menu on `shr1` (browser). Only one JPEG and the caption are sent |
| The question holds everything | PASS | `hold.probe.test.tsx`, 10 of 10 on the head, 10 of 10 fail on the base: many taps, double tap on No and on Save, Yes and back, other words, offline and online, going back before and after the answer, another child or the class, lost answer, two like names, the suggested caption. `hold.app.ts` in Chromium at 390 and 320: nothing is sent before the answer, then exactly once |
| Taking back | PASS | Gone for the parent at once, twice is once; coach, Admin, other academy and parent cannot. A refusal is said and can be tried again. See L3 for a lost answer |
| Invited coach and Admin | PASS | No switch, `shr1` says it is the owner's; the server refuses both sharing and taking back |
| Screens at 390 px | PASS | `shr1` measured against the locked prototype for four subjects, also the question before taking back; the pictures looked at beside the reference. The "Simulated" mark of the prototype is left out on purpose |

A picture with **no** child in it goes to all connected parents of the class, also to one who said no to sharing. That is the written rule (10-V6.6-CHANGES 4.6; DATABASE_CHANGES, 28 Dec, point 6), not a finding.

## The rows

| Row | Set to | Honest? |
|---|---|---|
| V6-SCR-63, V6-ACT-207, V6-ACT-217 | Done | Yes. The tests named were run here and the evidence shows what it says |
| V6.6-CHG-42 | Done | Yes, because the row itself says NOT RUN for deleting the file on a real file store. That part is not proved |
| V6-R-87 | In progress | Right. Its note should also name the activity line (L1) |
| V6-GAP-26 | In progress | Right |

## Safe for a pilot with these two open?

- **V6-R-87, the server lets the spelling pass (15162): yes, for pictures.** Only the owner can share, and the app asks first. The server alone does not stop "Reehan", so an older copy of the app would send it. The rule for ordinary messages is unchanged and does not ask about it: 15162 stays open there.
- **V6-GAP-26, no approval for an invited coach's picture: yes.** It fails closed: no switch and a refusal by the server.

## Later list (none blocks; all are as on the base)

- **L1. The activity line is not asked about.** An own activity called "Reehan jump" is on another family's card in full ("Rehan jump" is left out). The coach sees it in the preview but gets no question. Case: last lines of `evidence/970-printed.txt`. Same family as 15162.
- **L2. Spellings that still pass without a question,** with Rehan on the list: Reehans, Reehanji, Reehanbhai, Ree-han, Reeehan, Réehan, #TeamReehan, रीहान, Rihan; with Neil: Neal, Niel; with Om: Oom. "-ji" and "-bhai" are everyday forms, so they come first.
- **L3. Taking back with a lost answer** says "Not taken back yet. Please try again." although the parent has already lost it. Safe side, and a second try puts it right.
- **L4. `v66-shr1-parent.webp`** shows a red line, "We could not check your earlier reaction". I take it for the test's stand-in server; not examined further.

## Runs

| What | Result |
|---|---|
| Own probes, `npx vitest run -c testing/v6/p429/vitest.config.mts` | PASS, 20 of 20 on the head |
| Own browser probe, 390 and 320 | PASS, 2 of 2 |
| `shr1`, `parent-shared-picture`, `check-step`, `picture-jpeg` specs in Chromium | PASS, 61 of 61 |
| Joined with `de4efbafc`: typecheck, `check:v6`, `check:docs`, 249 unit and database tests, 26 component tests | PASS |

**NOT RUN:** a real phone, Safari; deleting the file and its old address on a real file store; anything hosted; the full `npm run check` and the full browser suite (GitHub skipped `v6-screens` on this draft). The probes print to files named by `OUT` and `OUT2`; the lines of `hold.probe.test.tsx` before `LIKE` are the stand-ins of the builder's component test, the checks are P429's.
