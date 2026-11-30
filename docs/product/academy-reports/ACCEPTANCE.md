# Feature Contract: Coach Plus G6b — academy attendance report

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction (30 Nov 2026); not separately approved. Closes the trace gap "Reports: definitions page or other reports" for attendance.

## Options and recommendation (reversible)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| Scope | (a) many reports; (b) one monthly attendance report with written definitions | (b) |
| Rate with no marks | (a) show 0%; (b) say there is not enough data | (b) |
| Where | (a) own tab; (b) Support screen | (b) |

## Criteria
| ID | Then |
|---|---|
| AR-01 | For the chosen month the card shows classes held (not cancelled, already started), cancelled count, present, late, absent, excused and the rate |
| AR-02 | An empty month says "No classes were scheduled this month."; a month with classes but no marks shows "not enough marks yet", never 0% |
| AR-03 | Previous and Next month move the view (Next hidden at the current month); a load failure shows Try again and changes nothing |
| AR-04 | Every figure has a plain definition on the card |
Out: per-batch or per-child reports, fees report, export of the report.
Tests: tests/g6-rules.test.ts, tests/component/G6.interact.test.tsx. NOT RUN: live preview; device; Cezar.
