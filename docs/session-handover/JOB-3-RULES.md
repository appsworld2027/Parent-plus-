# Job 3: make the rules enforce themselves (the founder's order, 29 Dec 2026, word for word)

Status: APPROVED by the founder as an order, IN PROGRESS (P369). When it is done this page is closed by the change that does it.

**Later founder directive, 29 Dec 2026 (08:10, 08:11 and 08:50 UTC). It wins over the text below:**
- Rule 1: the V6.6 freeze is lifted. Build only what V6.6 and the approved documents describe; new ideas go on a list for the founder.
- Rule 2 and the token hook: hand over after 150,000 tokens of work **above the starting size**; no session passes 350,000 in total. The old pair of numbers below is history.
- Rule 3 (09:12 UTC, "Remove 6 limits pls in any global instruction and open up as many needed to move fast"): no fixed number. As many sessions as have work of their own and share no files; one owner per file; every change is reviewed by a session that did not write it; idle sessions are closed.
- New: never give the founder a prompt to paste; the orchestrator opens and closes sessions with `create_session`.

The first order, word for word:

> JOB 3: MAKE THE RULES ENFORCE THEMSELVES
> Do this in a fresh session if you are near your token limit. I authorize changes to AGENTS.md, CLAUDE.md, docs, .claude/, scripts, the tests that lock old rule text, and .github/workflows, for this job only.
> Keep C7 and C12, with these founder rules winning where they differ:
> 1. V6.6 is frozen. Build only faults from a real phone or real coach, launch safety, or what I name.
> 2. Every session, the orchestrator included: hand over at 150,000 measured tokens; 200,000 is the ceiling, only to finish a fix or test under way.
> 3. At most four sessions at once: two builders, one reviewer, one joiner.
> 4. Before a change, read that feature's full requirements, acceptance criteria and decisions, even if that is more than five files. If unclear, search. Never guess.
> 5. Raw test results and daily reports are not committed; only a one-page summary. Change check:qa, which demands them today.
> 6. Report robot-tested, phone-tested and coach-tested separately.
> 7. Never skip, delete or weaken a test to get green.
> 8. Release to main only on my explicit /approve.
> 9. Quality wins over saving tokens.
>
> Build:
> - Start hook: load the core rules and the NOW block at start, resume, clear and compaction.
> - Token hook: read the measured tokens; warn at 150,000; at 200,000 allow only commit, push and handover. Set the compaction window to match. If something cannot be measured, say so.
> - End hook: refuse to close with unpushed work or an outdated record. Keep the existing quality gate.
> - GitHub check: fail if a core rule is missing or raw reports are added.
> - Shorten AGENTS.md to about 1,500 words by moving detail, never deleting it. List where every rule went. Remove contradictions, including A5, A6 and A7 (main without /approve), A14 (ten sessions) and C11.
>
> Prove it: show each hook and check blocking a deliberate violation. Then a fresh session answers 10 questions on the rules, all correct with sources. Get an independent review, then ask me for /approve.
>
> NEVER: delete a branch, use real child data, spend money, or touch MM/development.
>
> Report after each job, max 10 lines: result, proof, NOT RUN, what you need from me.
