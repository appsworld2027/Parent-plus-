# Handover of the independent reviewer, P371 to its successor, 29 Dec 2026

**Goal:** review every pull request into `pilot/development`; write no product code; never merge.
**Done:** #957 at 89888f5fe: MERGE (`REVIEW-957.md`). #955 at c619e612b: CHANGES, round one of two (`REVIEW-955.md`).
**Pending:** #955 round two, when P370 sends a new SHA: look at what changed, F1 first. #954 (P369, rules), then P372 (names), P373 (first opening).
**For #954:** judge by `docs/session-handover/JOB-3-RULES.md` and by the founder's directive of 29 Dec as P368 passed it on: hand over after 150,000 tokens of work above the first measured call, never past 350,000 in total; up to six sessions when no files are shared; the orchestrator opens every session; no scheduled tasks. It reached P371 only through P368, so check that the repository records it as the founder's decision. A session here starts at about 139,800 tokens; a missing measurement is "not measured", never 0.
**Tool:** `feedback-model-probe.txt` holds the random walks for `formStore.ts`. Copy it to `tests/zz-review-model.test.ts` in a separate worktree, run it with vitest (RUNS, STEPS, SEED, SMALL and OUT by environment), never commit it there. It fails on purpose while F3, F4 and F6 stand, and does not cover Quick.
**F1, F2 and F3 on the screen:** extend `tests/component/v6-feedback-late-answers.test.tsx` in a worktree; its helpers (`go`, `press`, `type`, `tab`, `gate`) are enough for the steps in the review page.
**Traps:** browser tests need `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium`; a run that is stopped leaves its server on port 18082; long output belongs in files.
**NOT RUN by anyone here:** a real phone, a real coach, a real database.
**Next step:** wait for P370's new SHA or P369's final SHA.
