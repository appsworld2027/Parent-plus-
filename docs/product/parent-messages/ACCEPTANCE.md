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
| MS-04 | When the link is no longer active, new messages are refused; earlier messages stay readable to the coach (the coach screen shows the thread read-only). A parent whose link ended can no longer read the thread (DEF-B12 fix, MS-15); a parent-side history function is NOT built |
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

## Inbox, unread state, ended enrolment and report receipt (DEF-B3, B4, B12, B2) — AI-drafted 1 Dec 2026, not separately approved

Candidate: [202612010002_parent_messages_inbox.sql](../../../supabase/candidates/202612010002_parent_messages_inbox.sql) (disposable-test only, NOT applied to parentplus-dev; the controller reviews and applies). Options taken (recommended, reversible): messaging closes when a child has enrolments but none is current today (a child never enrolled stays messageable); the thread is closed by a check at send time, the connection record is not changed.

| ID | Then |
|---|---|
| MS-15 | A parent whose connection has ended cannot read the thread (messages or block state); the coach still reads the history. A disconnected parent may still file a report |
| MS-16 | Once a child has left every batch (none current today in the academy time zone), neither side can send; the coach screen and inbox say messaging has ended; history stays readable to the coach. Undoing a future end date or re-enrolling reopens it |
| MS-17 | The coach has an inbox: one row per connected child with unread count, newest message and next action ("Reply to X's family", or read-only wording when messaging has ended). Opening a thread marks it read for that side only; a new message from the other side makes it unread again. Parents get the same server-side unread state for coach messages |
| MS-18 | Today card `CoachMessagesToday`: unread count, newest 3 items, each with a next action, "and N more", empty state, load failure with Try again, rows of another academy never shown |
| MS-19 | Report submission is duplicate-safe (request key per draft) and returns a reference `PP-XXXXXXXX`; the app confirms receipt only after the database returns the reference; a failed submit keeps the text and retries with the same key |
Open (NOT built, needs the controller or founder): a Parent-side unread badge in the Parent app; a push/email alert for new messages (still out of scope); where a COACH's report about a parent is read (the independent queue lists parent reports only); the independent-support case-review screen; operator provisioning. The parent-side message code only gained mark-read and the receipt wording.
Tests: tests/parent-messages-inbox-candidate.test.ts (disposable DB), tests/messages-inbox.test.ts, tests/component/CoachMessagesToday.test.tsx, tests/component/MessageThread.interact.test.tsx. NOT RUN: preview with real logins, device, Cezar, hosted database.
Changed assertions (old behaviour replaced on purpose): tests/parent-messages.test.ts and the report test in MessageThread.interact.test.tsx now expect `submit_family_thread_report` with a request key (receipt) instead of `report_family_thread`; the double-tap test counts only send calls because opening a thread now also marks it read.
