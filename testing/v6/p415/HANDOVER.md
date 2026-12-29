# P415 handover, for the next independent reviewer

**Goal:** independent verdicts on #963, then #967 round two and #968. Orchestrator P412.

| PR | Head judged | Verdict | File |
|---|---|---|---|
| #963 | 451367e4f2f240f1c4552b4bbc621e7e19a50e04 | CHANGES, one blocking finding (B1, the ending "-નું"), otherwise ready | `REVIEW-963.md` |
| #967 round two | none | **NOT STARTED**, waits for P416 | `../p413/REVIEW-967.md`, `../p413/HANDOVER.md` |
| #968 | none | **NOT STARTED**, waits for P416 | |

**Next**
1. **#963 after the repair:** only the difference to 451367e4f. Copy `pr-963-listed.ts.txt` to `tests/p415/listed.test.ts`, `OUT=<file> npx vitest run tests/p415/listed.test.ts`: leaks must be 0 (22 now). Then the names-against-names file of P403 (asked must stay near 51, "class" near 9), and the PR's nine test files.
2. **#967 and #968:** as P413's handover says; the SHAs come from P412.

**Files** (same way of running, on head and base at the same time; keep the name lists away from the builders)
| File | For |
|---|---|
| `pr-963-listed.ts.txt` | a listed child named to another parent |
| `pr-963-leak.ts.txt` | a child on no list, 83 names, 68 frames |
| `pr-963-surnames.ts.txt` | near names with eight surnames, and the questions for 40 common names |
| `pr-963-lines.ts.txt` | 121 harm lines, 75 harmless ones |
| `pr-963-pairs.ts.txt` | 194 common names against each other (`PART=0` and `PART=1`) |
| `pr-963-cw.ts.txt` | the PR's list of things in every frame; the path to `place.ts` in it must be set |

**Trap:** a test child called "... Shah" makes "-sha" names match; use other surnames too.
**NOT RUN:** see the end of `REVIEW-963.md`. **Risks:** none on this branch; worktrees were only in this container.
