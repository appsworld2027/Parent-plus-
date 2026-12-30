# Review of PR #969, round two, by P431 (independent), 29 Dec 2026

**Verdict: MERGE** on `3ff8b49bc9413a02c220bdacd51c0f3a179f87bc` (`job3/part-2`, parent `pilot/development` at `de4efbafc4675d3b4ea94dff2bebcffe9eb86d53`), on condition that the full GitHub run on this exact commit ends with `ready-to-merge` = `success`. That run does not exist yet.

Judged: only the repair of B1 to B3 and the two gate faults of `testing/v6/p428/REVIEW-969.md`, against `docs/session-handover/JOB-3-RULES.md`. No blocking finding.

| Point | Result | Proof |
|---|---|---|
| B1, the lifted freeze | PASS | Core rule 1 is the founder's newest text; the old sentence put back makes `check:docs` red; DG-10 forbids the word |
| B2, no prompt to paste | PASS | In core rule 5; taken out, the check is red. A14 in the detail agrees |
| B3, a missing core rule | PASS | Payment, deleting, closing, secrets, scheduled tasks, "merged is done" and A8 (empty, or without "push text"): each is red when taken out |
| Gate fault 1, silent end | PASS | From round 4 of 5, and from round 5 of 5, to above 330,000 tokens: the session is told NOT PASSED first, then the end is said aloud (P1, P2, P8). The failed content is refused again next turn (P1, P6) |
| Gate fault 2, locked in | PASS | Temporary folder missing or full: refused once, then let go aloud; the next turn is refused again (P4, P5) |

Also seen: a context that shrinks again goes back to the five rounds (P3); good content ends quietly above the limit (P7); the check for repaired content works (P6).

## Later list
1. Five sentences of the core rules can still go while the check stays green, because another phrase of the same rule is guarded: "new ideas go on a list for the founder", "After two failed repairs change the approach", "Normally two builders ... share no files", "Before a change read that feature's requirements ...", "If unclear, search". No rule can go as a whole.
2. Without a usable temporary folder good content is refused once too, since the gate cannot read the content there. It fails closed and says so.

## Run
Rule tests (gate, token hook, documents, GitHub plan, workflows, skills): 100 of 100 passed. `check:docs`: 0 problems; `check:qa`: OK. Own probes: `probe-969-round2.sh`, `probe-969-rules2.mjs` in this folder.

## NOT RUN
The whole gate on this commit (the builder reports it passed); GitHub `fast-tests` and `plan` on this head (queued at 16:16 UTC); the 13 draft parts and the live draft mark on GitHub; 10 questions to a fresh session. The two parts marked OPEN in JOB-3-RULES.md (NOW block at start, refusal of an outdated record) come later on purpose and still have to be told to the founder. Phone and coach: not applicable, no app code.
