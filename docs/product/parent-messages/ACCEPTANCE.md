# Feature Contract: Coach Plus G5b — parent messages (one thread per connected child)

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction (30 Nov 2026); not separately approved. Closes trace step "Parent messages" (REQUIREMENTS 9.1-F1, 9.1-F2).

## Options and recommendation (reversible)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| Channel | (a) WhatsApp/SMS provider; (b) in-app thread only | (b): no provider, no cost; messages are saved in the app and shown to both sides |
| Thread identity | (a) per academy; (b) per connected child (`parent_coach_links` row) | (b): two children's threads can never mix |
| Who may write | server decides the sender from who is signed in; the client cannot choose | as stated |
| Status words | only "saved"; no delivered or read claims | as stated |
| Notification | none yet; the other side sees new messages when they open the app | as stated (push is a later add-on) |

## Criteria
| ID | Then |
|---|---|
| MS-01 | The coach (student profile) and the linked parent (Parent home) each send text (1 to 1000 characters) in the child's thread; messages show in time order, newest 50 loaded; empty state "No messages yet." |
| MS-02 | Blank or over-long text is refused with a message and nothing is saved |
| MS-03 | The sender is set by the server from the signed-in user; anyone who is neither the academy's coach nor the linked parent cannot read or send; threads of two children never mix |
| MS-04 | When the link is no longer active, new messages are refused; earlier messages stay readable to the coach (the coach screen shows the thread read-only). The Parent app lists only active connections, so a parent cannot open an ended thread: NOT covered, needs a parent-side history function |
| MS-05 | Either side can block; while blocked neither side can send; only the side that blocked can unblock; the screen says who blocked |
| MS-06 | Either side can report a conversation with a reason (1 to 300 characters, at most 10 per hour per side); the other side is not told and cannot read reports |
| MS-07 | The screen shows only that a message is saved (time), never delivered or read |
| MS-08 | A failed send keeps the typed text with a readable message; two quick taps send once; a load failure shows Try again |
| MS-09 | At most 60 messages per hour per sender per thread; the 61st is refused with a plain message |
Out: attachments, push or email notification of new messages, delivery or read receipts, a moderation console, group threads, deleting messages.
Tests: tests/parent-messages.test.ts, tests/parent-messages-candidate.test.ts (disposable DB), tests/component/MessageThread.interact.test.tsx. NOT RUN: live run on the preview with a real coach and parent login; device; Cezar.

## Founder-approved independent support triage (DEF-B2)

Source: [Coach Plus decision log](../coach-plus/DECISIONS_LOG.md#founder-approved-decision--independent-triage-for-parent-reports), 1 Dec 2026. The [database candidate](../../../supabase/candidates/202612010001_independent_support_triage.sql) has isolated coverage for restricted queue access and audited state transitions. No operator is provisioned by the migration. The case-review interface, scoped investigation, parent receipt and duplicate-safe submission remain open. The candidate has not been applied to a hosted database.

| ID | Acceptance |
|---|---|
| MS-10 | An authenticated parent can submit a report for their own linked conversation. The report enters the independent Parent Plus support queue with a reference and a recorded submission time. |
| MS-11 | Only explicitly authorized independent Parent Plus support can read and act on a parent’s report about academy staff. The reported academy, its owner and staff, unrelated users, and signed-out users cannot read or update reports or infer their status through app or API responses. |
| MS-12 | Support can record triage and resolution with actor and time. The queue exposes only data needed to review the report. Access is revocable and state changes are auditable. |
| MS-13 | A failed submission preserves the parent’s draft and offers a safe retry. The app confirms independent receipt only after the report is stored in the support queue. |
| MS-14 | Verify handling of existing private parent reports and duplicate retries in an isolated environment with fictional accounts before enabling the workflow. |
