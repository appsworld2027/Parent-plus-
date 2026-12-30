# Review of #969, rules that enforce themselves, part 2 (P428, 29 Dec 2026)

**Verdict: CHANGES** at d34c45b4623f395ac7fc2b08a8c8ba9caedf0ac4 (`job3/part-2`, parent `pilot/development`, base 1fe13d378).
Measured against `JOB-3-RULES.md` and the founder's directives in the NOW block on `claude/trusting-hawking-2kmh8f`. The reviewer wrote none of this code.

## Blocking
**B1. A rule the founder has withdrawn is back as core rule 1, and GitHub now protects it.** `AGENTS.md:7` says "V6.6 is frozen. Build only faults from a real phone or a real coach ...". The founder lifted the freeze on 29 Dec: NOW block ("replaces the V6.6 freeze"), `JOB-3-RULES.md:6`, `RULES-DETAIL.md` section 8, row 29 Dec, point 3. The old AGENTS.md had no such sentence, so this change adds it. The core rules say they "win over everything below", and the detail says AGENTS.md wins where the two differ, so every new session would refuse the approved V6.6 work. `scripts/check-docs.mjs` lists the sentence as compulsory.
Proof: put the founder's newest words in rule 1 and `check:docs` answers `CORE RULE MISSING in AGENTS.md: V6.6 is frozen`. Right text is red, wrong text is green.
Repair: rule 1, the list in `check-docs.mjs` and DG-10 say "Build only what V6.6 and the approved documents describe; new ideas go on a list for the founder."

**B2. "Never give the founder a prompt to paste" is no longer in the file every session loads.** It stood in A14 of the old AGENTS.md and is a founder directive of 29 Dec. Now it stands only in the detail, the handover skill, PROMPTS.md and the token warning. Repair: one sentence in A14 or a core rule, and in the list of the check.

**B3. The GitHub check does not do what the order asks ("fail if a core rule is missing").** Each sentence was taken out in turn. These can go and the check stays green:
- never pay, delete a branch or data, or close a pull request without the founder
- no passwords, keys or model names
- no scheduled tasks
- only a merged pull request is done
- the whole text of A8 (privacy), when the cell is left empty: only the number is looked for

Repair: add a phrase for each to the list, and one for A8.

## In the same round if possible (not blocking)
1. **The gate can let failed content go in silence.** Refused at 325,000 tokens (round 1 of 5), then at 331,000: exit 0, no word. The session never hears "NOT PASSED, write it in the handover" and can take the silence for a pass. Cause: the count of the earlier rounds is compared with the new limit of 1 (`quality-gate.mjs`, `round > max`). QG-17 starts above 330,000 and does not see it. It is not remembered as passed, and GitHub still tests it.
2. **Locked in for ever when the folder for temporary files is full or missing.** The count cannot be written, so every round is refused, 7 of 7, without a limit. The old gate did the same. From 330,000 tokens the token hook also refuses the clean-up.

## Later
3. Packages missing: refused even when nothing was changed. A session that only reads needs `npm ci` or five rounds. The look at known content could come first.
4. An empty `running` file (machine stopped while writing it) counts as somebody at work: waits the whole 45 minutes, then refuses.
5. A check that leaves a helper behind holding its output is waited for past the time limit (6 s limit, 26 s taken). If that passes 50 minutes Claude Code cuts the hook off and the turn ends.
6. Text checks: a chosen `testing/v4/**/*.test.tsx` would go to the runner that does not know it. None is chosen today.
7. The raw-report check knows only `testing/results/<date>/`: other folders, a changed `CONSOLIDATED_RESULTS.xlsx` and raw results saved as `.md` pass.
8. A file marked skip-worktree in Git is not seen by the gate. Only on purpose.
9. `.claude/settings.json` allows `git push origin --delete` without asking (old, not from this change), against "never delete a branch".

10. On a machine without the 8 GB memory setting the typecheck fails, and the gate reports it as a failed check. The gate could set it itself.

## For the orchestrator to decide
The founder ordered a start hook that loads the core rules **and the NOW block**, and an end hook that refuses an outdated record. The builder dropped both, with reasons in JOB-3-RULES.md. The core rules do load through CLAUDE.md. The NOW block does not load by itself, and unpushed work is guarded only on the cloud machine. This is a departure from an order in the founder's own words, so it belongs in the report to the founder.

## The four questions
- **Was a rule lost in the shortening?** The detail holds every old row; compared line by line, only the header, A7, A9, A15, 30 Nov and section 10 differ. In the short file main with /approve, no deleting, no force-push, no real child data and privacy (A8) are all there. Lost: B2. Wrong: B1.
- **Does the gate fail closed?** Yes for: failed content, open merge conflict, good copy staged over a bad one, damaged gate file, unreadable input, too little time, missing packages. It ends after five rounds, except in point 2.
- **Can it be passed by accident?** Point 1, and point 5 in theory. Two ends at once: checked once, both answered.
- **Is a required GitHub check weaker?** None found. The live draft mark can only turn a quick run into a full one; no answer leaves it quick, and then `ready-to-merge` is skipped, which the rules do not count as a pass. The new permission is read only. A failed plan makes `ready-to-merge` fail (`ci-verdict.mjs`).

## Run
- Rule tests (gate, token hook, documents, GitHub plan, workflows, skills): 73 of 73 passed. `check:docs` and `check:qa`: 0 problems.
- Own probes: `probe-969-gate.sh`, `probe-969-rules.mjs` in this folder (run them from a checkout of the pull request).
- The whole gate on this commit, 779 s on 4 processors with other work beside it: every part passed except the typecheck, which ran out of memory. **That was the reviewer's doing:** a logger had replaced the machine's `NODE_OPTIONS` (8 GB). Typecheck alone with the normal setting: passed, 63 s. So each part passed, but not in one gate run.
- The same run logged every test that reads an `.md` file: none is missing from the gate's choice for text-only changes.
- GitHub, draft run 52542299660: `fast-tests` 1 to 3 and `plan` passed; `touched-screens (8)` was cancelled after 25 minutes; `ready-to-merge` skipped, so there is no full run yet.

**NOT RUN:** the full GitHub run; the live draft mark turning a quick run into a full one; 10 questions to a fresh session; phone and coach (no app code).
