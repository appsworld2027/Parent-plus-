# P413 handover, for the next independent reviewer

**Goal:** independent verdicts on #960, #967 and #963. Orchestrator P412.

| PR | Head judged | Verdict | File |
|---|---|---|---|
| #960 | d717b056765409f0c3d94ff7e258a50de78f0a32 (0b9e6ad99 and the join) | MERGE, no blocking finding | `REVIEW-960.md` |
| #967 | 2ce4e06825823fe8a19fa97dbf749a5d973e26e9 | CHANGES, one blocking finding (B1), round one of two | `REVIEW-967.md` |
| #963 | none yet | **NOT STARTED**: waits for P406's new head, the SHA comes from P412 | start with `../p400/HANDOVER.md` and `../p400/PR-963-names-2.md` |

**Next**
1. **#967, round two:** only the difference to 2ce4e0682. Run `pr-967-staff-list.spec.ts.txt` (copy to `testing/v6/p413.spec.ts`; `V6_PORT=18191 CI=1 OUTD=<folder> PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium npx playwright test -c playwright.v6.config.ts testing/v6/p413.spec.ts --trace off`, about 30 seconds): neither failing row may say Intermediate. Then `pr-967-around.tsx.txt` (copy to `tests/component/`, `OUT=<file> npx vitest run -c vitest.component.config.mts <file>`) and `pr-967-slow.ts.txt` (copy to `tests/`). #958 is merged (9f34f173f).
2. **#963:** as P400's handover says, with #960 joined for the Gujarati harm lines.

**How:** a worktree for each head and base with `node_modules` linked; run head and base at the same time. The name lists stay away from the builders.

**NOT RUN in either:** full check by the reviewer, real server with two accounts, live listeners, phone, coach, native speaker.
**Risks:** none on this branch; everything is pushed. Worktrees were only in this container.
