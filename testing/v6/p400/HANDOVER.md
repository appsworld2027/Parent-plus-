# P400 handover, for the next independent reviewer

**Verdicts, all CHANGES:** #963 at c3b4b4cc7 (`PR-963-names-2.md`), #961 at 3608f5842 (`PR-961-names.md`), #960 at 15ce80f19 (`PR-960-voice.md`).

**Next**
1. **#960 after P408's push:** only the difference to 15ce80f19. Repeat: record, reload, "add more"; earlier unsure words, the other wording, a guessed name and harm must still be unsure and unticked. Then the files below.
2. **#963, new, with #961 inside** (another rule: the place in the sentence decides). All findings of both pages must be gone. Then the Gujarati harm lines with two listeners, with #960 joined.

**Files** (copy to `tests/p400/*.test.ts` in a worktree with `node_modules` linked, `OUT=<file> npx vitest run ...`; keep the name lists away from the builders)
| File | For |
|---|---|
| `../p395/word-names.ts.txt`, `../p393/pr-961-names.ts.txt` | newly offered lines, base against PR. Now 77 and 0 |
| `../p393/pr-961-harm.ts.txt`, `../p375/own-cases.ts.txt` | base 58 of 113 right and 22 failing; #961 100 and 14; #963 110 and 1 |
| `pr-963-lines.ts.txt` | harm, sport and names. Put `pr-963-punch-lines.txt` or `pr-961-harm-lines.txt` into its HARM text |
| `pr-963-endings.ts.txt` | 59 names against each other: 177 wrong on the base, 117 in #963, 7 of them new; new must be 0 |
| `pr-963-two-names.ts.txt`, `pr-961-edit.ts.txt`, `pr-961-uday.ts.txt` | "-ને" and the longer name; a line the coach edits; Uday |
| `pr-960-more.ts.txt` | 36 pairs of listeners, class review (R) and To parents (P) |

**NOT RUN in any of the three:** full check by the reviewer, browser, live functions, database guard, phone, coach, native speaker.
