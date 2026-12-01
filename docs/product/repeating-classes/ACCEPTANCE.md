# Feature Contract: Coach Plus G2 — repeating classes (weekly pattern with preview)

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction (30 Nov 2026); not separately approved. Closes trace step "Repeating classes" (REQUIREMENTS 5.1-F2).

## Options and recommendation (reversible)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| Horizon | (a) open-ended; (b) fixed weeks, default 8, max 12 | (b) |
| Holidays | (a) ignore; (b) skip national fixed-date holidays and list them | (b); lunar festivals stay a manual choice (existing holiday button) |
| Where it is created | (a) new database function; (b) existing `save_class_session` called per class after a preview | (b): no database change; duplicates are blocked by the batch and start-time unique key and by the planner |
| Families | Created classes appear in the Parent schedule as any class does; no message is sent for new classes (existing behaviour) | as stated |

## Criteria
| ID | Then |
|---|---|
| RC-01 | A weekly pattern (batch, first date, start and end time, weeks 1 to 12, default 8) plans one class per week at the same wall time in the academy timezone; the preview lists them and creates nothing |
| RC-02 | National fixed-date holidays (and any holiday dates passed in) are skipped and listed with the holiday name |
| RC-03 | A class already scheduled for the same batch at the same start is skipped and listed; the plan never creates a duplicate |
| RC-04 | Invalid input (no batch, bad date or time, end not after start, weeks outside 1 to 12, location over 100 characters) is refused with a plain message and nothing is planned |
| RC-05 | A time skipped or repeated by a clock change is skipped and listed, never guessed |
| RC-06 | Create saves each planned class; if some fail, the coach sees how many were created and how many failed; planning again skips the created ones, so retry never duplicates |
| RC-07 | Nothing is created until the coach taps Create; Create is unavailable when 0 classes would be created; two quick taps create each class once |
| RC-08 | If every date is skipped the coach is told so (empty state) |
Out: open-ended series, editing a whole series at once, lunar-festival calendar, sending a message for new classes.
Tests: tests/repeating-classes.test.ts (planner and service), tests/component/RepeatClassesCard.interact.test.tsx. NOT RUN: live run on the preview; device; Cezar.
