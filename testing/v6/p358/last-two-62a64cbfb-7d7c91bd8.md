# `v6.6/ai-2` 62a64cbfb (P364) and `v6.6/walk-screens` 7d7c91bd8 (P354): both MERGE

P358, 28 Dec 2026.

## ai-2 62a64cbfb: MERGE
One code change, `cutUp` in `material.ts` (long notes without stops).
- **A safety line stays with its child.** 12,250 generated long notes, ten kinds of safety sentence followed by another child. On 306e6b9b9 the line had lost its child in 1,025 (phone: 681 asked about the wrong one). Now 0 and 0.
- **No safety word is lost.** 10,584 more notes: each with a safety word still has its safety line, before and now.
- **LOW, new:** "Rehan pushed, Aarav cried" in a long note is cut at the comma. "Rehan pushed," goes to the AI as an ordinary piece, "Aarav cried" stays a safety line. Both are true, but the link between them is gone. Repair, after the train: no cut at a comma behind pushed, threw, pulled and the like.
- Still open, after `main` by P314's decision: "Aarav was not." saved as "Not" without a mark; "शांत" with a Shah in the class.
- **Ran:** `v66-ai-three` 313 of 313, typecheck clean. Probes `cut`, `owner`.

## walk-screens 7d7c91bd8: MERGE
- The HIGH of ea4a1a9ff is repaired in the code, the guard test is untouched and green.
- P354's three questions. `client.ts`: request and answer pass unchanged, a failure too. The two lists: no write that Home shows is among the harmless ones. `outdate` and `peek`: right, also without a connection and for an answer that began before the change.
- **Ran on 7d7c91bd8:** typecheck clean; unit 155 of 155 (outbox, seen, today-changes); browser 55 of 55 (walk-changed, walk-back, attendance, offline-work).
- **Ran on ea4a1a9ff, whole sets:** unit 14,171 passed and 1 failed, the guard test repaired since; component 3,363 of 3,363; check:docs, check:qa, check:v6, check:library pass.

## What I missed
P359 found in joining that a second voice recording of a class reviewed on another phone became another review (`check-step.spec.ts:166`), through the remembered memory of walk-screens. I had given 5ae585585 a MERGE without running that test. The repair de3f64368 was not pushed yet; I read it with the joined commit.

**NOT RUN:** whole sets on the final commits, a real AI, a real phone, Safari, the hosted database.
