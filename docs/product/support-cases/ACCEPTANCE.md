# Feature Contract: Coach Plus G8 — support and safety cases, report a problem

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction (30 Nov 2026); not separately approved. Closes trace steps "Support and safety cases" and "Report a problem" (REQUIREMENTS 11.3-F1).

## Options and recommendation (reversible)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| Scope | (a) operations console; (b) simple private case list for the coach | (b) |
| Closing | (a) tick; (b) only with a recorded outcome (Resolved, Family informed, Referred on, No action needed) | (b), same rule as follow-ups |
| Report a problem | (a) stored in database; (b) text built on the device and shared by the coach, refusing emails, phone numbers and keys, carrying the app version | (b), no database |
| Caps | none vs 100 open per academy, summary 300 chars | 100 and 300 |

## Criteria
| ID | Then |
|---|---|
| SC-01 | The coach adds a case with category (fee, attendance, safety, conduct, other), urgency (normal, urgent) and a summary; it starts open |
| SC-02 | Blank or over-300-character summary, unknown category or urgency are refused before and inside the database; 300 is allowed |
| SC-03 | Open cases list urgent first, then oldest; urgent is labelled |
| SC-04 | A case closes only with a listed outcome, once; closed cases show their outcome; the 101st open case is refused |
| SC-05 | Report a problem refuses text containing an email, phone number or key/token-like string; nothing is shared |
| SC-06 | Clean text is shared as a file or share sheet with the app version; nothing is stored; share failure says nothing was sent |
| SC-07 | Load or save failure shows a readable message and changes nothing; double tap acts once; report a problem still works when cases fail to load |
| SC-08 | Only the academy owner can read or change cases; parents, other coaches, anon and direct table writes are refused |
Out: notifying families, attachments, staff assignment, SLA timers.
Tests: tests/support-cases.test.ts, tests/support-cases-candidate.test.ts (disposable DB), tests/component/SupportCasesCard.interact.test.tsx. NOT RUN: live preview, device share sheet, hosted RLS check until applied, Cezar.
