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

## Part 2: where it stands (P418, 29 Dec 2026; branch `job3/part-2`)

**Built**
- End gate (`.claude/hooks/quality-gate.mjs`, by hand `npm run check:gate`): content that passed is not checked twice; only text changed means the check scripts and the tests that read files; the rest runs in parts at the same time. Reached through a linked folder it used to do nothing and let the turn end; it looks there now. From 330,000 tokens, where the token hook refuses repairs, it says "NOT PASSED, write it in the handover" once instead of five times. A turn let go with failed content says so aloud, and a missing or full temporary folder no longer locks a session in. It never remembers failed content as passed.
- Token hook: from 330,000 a reviewer may still write `.md` files directly in `testing/v6/pNNN/`.
- AGENTS.md: from 5,987 to about 1,200 words. Every row moved to [RULES-DETAIL.md](RULES-DETAIL.md) under its old number, which lists the sentences that were corrected.
- `check:docs`, which GitHub runs as DG-01 on every push: fails when a core rule or a numbered rule is missing, when AGENTS.md passes 1,600 words, or when a raw result or daily report after 29 Dec is added. `check:qa` asks for no new daily report.
- GitHub plan: reads the draft mark when the run starts, so "ready" and a push within seconds no longer leave a quick run as the last one. A draft that touches everything is cut into 13 parts like the full run; with 8 one part ran into its 25 minutes (#969).
- Rules: `ready-to-merge` must be `success` of the newest full run; a cancelled run holds the next one back; a red parent is repaired first; the repository address with the capital P.

**Dropped, not worth its cost**
- No full validation for a push of records only: the newest run of the branch would then be green without browsers and could hide a red one before it.
- Browsers for documents-only pull requests while the parent is red: the plan would have to wait for the parent's run, about 20 minutes after every merge. It is a rule for the one who merges instead.

**OPEN, owed from the founder's order (a successor builds them)**
- Start hook: the NOW block at start, resume, clear and compaction. The core rules load already, through CLAUDE.md.
- End hook: refuse an outdated record. Unpushed work is refused on the cloud machine by its own hook (`~/.claude/stop-hook-git-check.sh`), on no other machine.
- Later, from the review: points 3 to 10 of `testing/v6/p428/REVIEW-969.md` (branch `review/p428`).

**Still to do:** second review (P431); a fresh session answers 10 questions on the rules with sources; then the founder's /approve for `main`.
