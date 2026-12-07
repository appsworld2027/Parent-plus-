# Feature Contract: Coach Plus G6 — kind check-in, reports, settings export and closure

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction (30 Nov 2026); not separately approved. Closes trace steps "Kind check-in", "Reports", "Settings, export, closure" (REQUIREMENTS 11.1-F1, 11.1-F2, 11.2-F2, 12 "kind check-in").

## Options and recommendation (reversible)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| Check-in trigger | (a) reuse the 3-absence alert; (b) a separate, gentler card after the last 2 recorded classes were absences | (b). The 3-absence "Attendance alerts" card stays unchanged |
| Check-in wording | (a) free text; (b) one fixed fact-only message the coach reviews and sends herself | (b). Never a prediction or a reason |
| Dismiss | (a) database; (b) on this device, tied to the latest missed class so a new absence brings it back | (b), no database change |
| Reports | (a) new tab; (b) card on More/Support with 3 reports and a definition each | (b): Attendance, Enrolment, Collection. Communication report waits for message history reporting |
| Export file | (a) server file; (b) built in the app from rows the coach can already read, shared as a CSV | (b). Cells starting with = + - @ tab or CR are neutralised |
| Data export and closure | (a) automatic; (b) a tracked request: "Received, awaiting verification"; nothing is exported or deleted by the click | (b) for closure (history kept per retention note, D-27). Data export gives the coach her own data file now and records the request |

## Criteria
| ID | Then |
|---|---|
| CK-01 | A child whose last 2 recorded, non-cancelled, past classes in a batch were both "absent" (exactly 2: a 3rd absence belongs to the Attendance alerts card only, so the cards never overlap) appears in "Worth a kind check-in"; 1 absence, a present/late/excused latest mark, or an unmarked class in the run does not |
| CK-02 | The message is fixed fact-only text naming the child and batch, with "No reply needed if you are busy"; it never contains a guess about why, leaving, scores or comparison |
| CK-03 | The coach reviews the message; nothing opens or sends until she taps "Open in WhatsApp"; with no valid phone, the card says so and offers Share message only |
| CK-04 | "Dismiss" hides that child for that latest missed class on every device of the academy owner (kept on the server; this device's copy is the offline fallback); a newer absence brings the card back; corrupt storage is ignored. PROVISIONAL wording change, 6 Dec 2026 (QA-DEF-2502, S-37; AI-drafted, not separately approved): was "on this device". |
| CK-05 | Only the coach's own academy data is read; archived, ended or future enrolments are excluded; load failure shows nothing alarming and a Try again |
| RP-01 | Reports shows Attendance, Enrolment, Collection with a one-line definition each; counts equal the rows listed |
| RP-02 | Attendance counts one row per saved mark per child per class; excused is listed as excused, never as absent |
| RP-03 | Collection counts paid and balance in rupees from invoices and payments; nothing negative; empty shows "No data" |
| RP-04 | Export builds a CSV; cells starting with = + - @ tab or CR are prefixed with an apostrophe; quotes, commas and newlines are escaped; only the first 40 rows are previewed but all rows are exported (cap 5,000) |
| RP-05 | Failure to load, or to share, shows a readable message and changes nothing |
| ST-01 | Settings shows "Your data": "Download my data" builds a file of the coach's own students, enrolments and batches; "Request account closure" needs a confirm tap and records a request |
| ST-02 | A request is recorded once per kind while open ("Received · awaiting verification"); a second tap shows the existing request; nothing is deleted |
| ST-03 | Only the academy owner can create or read requests; parents, other coaches, anon and direct table writes are refused |
| ST-04 | Failure keeps the screen usable and says nothing was changed; double tap acts once |
Known limits (review 30 Nov): the data file is the roster only (students, enrolments, batches), not attendance, notes, messages or payments; a closure request cannot be withdrawn yet; phone is the first valid contact, not the primary guardian; 45-day window. Out: server-side verification of requests, real deletion, Communication report, scheduled exports, push notifications.
Tests: tests/checkins.test.ts, tests/reports-export.test.ts, tests/data-requests.test.ts, tests/data-requests-candidate.test.ts (disposable DB), tests/component/CheckinsCard.interact.test.tsx, tests/component/ReportsCard.interact.test.tsx, tests/component/DataRequestsCard.interact.test.tsx. NOT RUN: live preview run; device; real WhatsApp; Cezar.

## Independent review (30 Nov 2026, fresh agent, tests run: 29/29 node, 16/16 component, tsc clean)
Fixed with tests: HIGH attendance read used a column that does not exist (`attendance` has no `id`; key is session_id, student_id), CSV now starts with a UTF-8 byte-order mark, attendance definition says "last 90 days", cancelled classes are left out, "Download my data" no longer logs a server request and its message says what the file lacks (contacts, fees, attendance).
Known limits, accepted: a class that has started but is not yet marked ends a check-in run, so the card can reappear after marking (design choice, unmarked data never alerts); dismissals keep the newest 200; Collection "Paid ₹" total includes overpayments while row balances are floored at 0; `account_requests` has one status ("received") until a fulfilment step is built; an invalid academy time zone fails the Attendance report; leading-space formula text is not neutralised (spreadsheets do not run it). The concurrent-request race relies on the advisory lock and partial unique index by inspection, not a test.
Live path: reads were proven against a fake client plus a real-column check, not against the live database. Scenarios SC-001, 002, 006-010, 013 are PASS for rules and components only; the live read path is NOT RUN until the preview is walked.
