# Feature Contract: Coach Plus G6c — settings data export and account closure request

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction (30 Nov 2026); not separately approved. Closes trace step "Settings, export, closure" (F21).

## Options and recommendation (reversible)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| Export format | (a) PDF; (b) one JSON file of the coach's own tables | (b) |
| Closure | (a) delete now; (b) record a request that deletes nothing, can be cancelled, records kept | (b): history is kept; actual deletion is a later, founder-run step |
| Native | (a) native share; (b) download in the web app, a message elsewhere | (b) |

## Criteria
| ID | Then |
|---|---|
| EX-01 | "Export my data" reads students, contacts, batches, enrolments, class sessions, attendance and observations of this academy only and saves one dated file with counts |
| EX-02 | If a table cannot be read nothing is saved and a message says so; where downloads are not supported a message says to use the web app |
| CL-01 | Closure needs a second confirmation, says nothing is deleted, and records one open request |
| CL-02 | An open request shows "Closure requested." with a Cancel button; a second open request is refused |
| CL-03 | Cancelling works once |
| CL-04 | Only the owning coach can read, request or cancel; parents, other coaches, anon and direct table writes are refused |
Out: actual deletion, retention schedule, export of parent-side data, email confirmation.
Tests: tests/g6-rules.test.ts, tests/component/G6.interact.test.tsx, tests/account-closure-candidate.test.ts (disposable DB). Candidate: supabase/candidates/202611300075_account_closure.sql. NOT RUN: hosted apply (see DATABASE_CHANGES.md), live preview, device, Cezar.
