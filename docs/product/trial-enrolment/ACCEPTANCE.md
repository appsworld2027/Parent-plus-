# Feature Contract: Coach Plus G1 — trial enrolment (propose a time, seat offer, enrol)

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction (30 Nov 2026, "yes" to the prototype gaps); not separately approved. Builds on [trial-requests](../trial-requests/ACCEPTANCE.md). Closes trace steps: Enrol after the trial, Answer a trial (propose a time), Waitlist (seat offer).

## Options and recommendation (reversible)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| When is a student created? | (a) on Accept; (b) separate "Enrol" confirm step | (b): Accept still holds nothing; the coach confirms "Enrol" |
| Seat offer | (a) automatic when a seat opens; (b) coach sends it, family reply logged by the coach | (b) |
| Propose a time | (a) new status; (b) text field on the request, status unchanged | (b) |

## Criteria
| ID | Then |
|---|---|
| TE-01 | Coach can propose a time (1 to 120 characters) for an open request (new, waitlisted or accepted); a ready WhatsApp message names the time and says no place is held |
| TE-02 | Blank or over-long proposal refused; nothing saved; decided (declined or enrolled) requests refuse it |
| TE-03 | Coach can send a seat offer only for a waitlisted request; message says the place is held for the family to confirm; family reply (accepted or declined) is logged by the coach, once |
| TE-04 | Logging a decline on a seat offer closes the request as declined; logging an accept lets the coach enrol |
| TE-05 | Enrol (allowed from accepted, or from waitlisted with an accepted seat offer) creates the student and the enrolment in that batch in one step, saves the guardian from the request phone when a guardian name is given, sets the request to "Enrolled" and offers a WhatsApp welcome message |
| TE-06 | Enrol twice, enrol a new/declined request, or enrol into an archived batch is refused; no duplicate student |
| TE-07 | Failed save shows a readable message and keeps typed text; retry saves once (no double enrolment) |
| TE-08 | Private to the owning coach; parent, stranger and other academy refused; direct table writes refused |
Wording rule: the offer text promises a place only after the coach sends a seat offer; proposal and accept texts never do.
Out: automatic seat opening, capacity limits, parent-facing booking, payments.
Tests: tests/trial-enrolment.test.ts (rules and service), tests/trial-enrolment-candidate.test.ts (disposable database), tests/component/TrialEnrolment.interact.test.tsx. NOT RUN: live signed-in run on the preview; real WhatsApp; device; Cezar.
