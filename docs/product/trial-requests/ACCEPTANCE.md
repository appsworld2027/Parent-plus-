# Feature Contract: Coach Plus item 7 — trial request and waitlist

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction of 29 Nov 2026; not separately approved. Recommended option taken: the **coach logs** a trial request (a family asked by WhatsApp or in person) on the batch screen. A parent-facing request form needs the coach-shared page (item 6, not built) and is out of scope. Reversible.
## Criteria
| ID | Then |
|---|---|
| TR-01 | coach logs a request (child name, optional phone and note); it starts as "New request"; empty state says "No trial requests yet." |
| TR-02 | blank/over-long name, phone or note refused, nothing saved |
| TR-03 | Accept records the decision only: no student, no enrolment, no seat hold; says so |
| TR-04 | Waitlist gives "number N" by oldest first within the batch; Decline works; accepted/declined are final; waitlisted can still be accepted or declined |
| TR-05 | failed save keeps the typed text; retry saves once |
| TR-06 | list load failure is shown with Try again; nothing changed |
| TR-07 | wording of the WhatsApp reply never promises a held place; decline gives no ranking |
| DB-01..09 | owner coach only; parent, stranger, other academy refused; direct writes refused; archived batch refused |
Privacy: private to the coach; never shown to parents or other academies. Out: parent-facing form, automatic seat hold, auto-enrolment, notifications.
Tests: tests/trial-requests-candidate.test.ts (9, disposable DB), tests/trial-requests.test.ts (7), e2e/trial-requests.spec.ts (6). Hosted: additive migration applied to parentplus-dev (see checkpoint). NOT RUN: live signed-in run; real WhatsApp; device.
