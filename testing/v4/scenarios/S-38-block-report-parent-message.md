# S-38 Block/report parent message, private case

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-38. Features: CP-H2 CP-M6 (9.1-F2). Level: D B. Phase: V4. Owner lane: P42 (support queue touches P44/V8 safeguarding). Tests written independently by the P45 test lane.

> Pack text: Parent message: coach can block or report; report opens a private case triaged independently of the academy

## Given / When / Then
- **Given** an in-app thread between the coach of "Fictional Studio" and the parent of Fictional Asha (link A), a second family (link B), and an independent support operator who owns no academy.
- **When** the coach blocks the thread, unblocks it, and reports a parent message.
- **Then** while blocked neither side can send and nothing is stored; only the coach who blocked can unblock; the report returns a reference "PP-XXXXXXXX" and the same request key again returns the same reference without a second row; the report text cannot be read by the coach, the other academy's coach or either parent; the independent operator sees the case and the academy owner never does; blocking one family leaves other threads alone.

## Fixtures (fictional only)
Users coach, parent, otherParent, otherCoach, support (all `*.example.test`); academy "Fictional Studio" (owner coach) and "Other Studio"; students Fictional Asha, Fictional Bala; links A and B; reports "Fictional message pressured me to waive the fee", "Fictional coach report: abusive tone from parent", "Fictional parent report: pressure to pay"; request keys `...9001`, `...9201`, `...9202`.

## Expected screens (prototype v4)
`thread`: title the parent, "About <child>"; actions "Block" (confirm "No new messages either way."), "Report" then pill "Reported · case opened" and message "Reported privately."; blocked state note "This conversation is blocked." with "Unblock"; case created as "Reported conversation": "Reported from messages. The other person is not told who reported." Product states: "You blocked this conversation. Unblock it to send messages." / "This conversation is blocked."; receipt text with the reference. Offline: "You are offline. Nothing was changed or sent."

## Negative and boundary cases
- N1 blocked parent cannot send, and the coach cannot either (T1).
- N2 parent cannot lift the coach's block (T2).
- N3 reported text hidden from academy staff and parents (T5).
- N4 owner cannot read the triage case or open the queue (T6).
- N5 double report with the same key is one case (T4); blank and 301 characters refused, 300 accepted, a stranger cannot report another thread (T7).
- N6 a coach report reaches the independent operator (T9, BLOCKED); a parent report does (T10).
- N7 report never deletes the thread (T8); blocking one family does not block another (T3).

## X1 to X10
- X3 Safe saving: a report is stored once per request key and the receipt only appears after it is stored (T4).
- X5 Access: report table has no read grant for academy users; triage needs an operator who does not own the academy (T5, T6).
- X9 History: messages and the report remain after a block or report (T8); triage states are recorded by the operator functions (builder tests).
- Not applicable: X1 beyond the reason bounds (T7), X2, X4, X6, X7, X8, X10 because this scenario is the permission and privacy path of two actions on one thread.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-38 T1-T8, T10 | db | testing/v4/db/classday/S-38-block-report.test.ts | block both ways, only blocker unblocks, other family unaffected, report reference and duplicate key, report hidden from staff and parents, owner cannot triage, reason bounds and strangers, thread kept, parent report reaches operator | PASS (9) |
| S-38 T9 | db | same | a COACH report opens a case the independent operator sees | BLOCKED-BY P42 (list_parent_support_reports filters reporter = 'parent') |
