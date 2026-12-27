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

## V6 update, 5 Dec 2026 (P69, lane L6, after the first independent G6 review P66). AI-drafted, not separately approved.
Supersedes TR-03 ("no seat hold") and TR-04 ("accepted is final") where they differ; source: PM pack 05 S-09..S-12, 08 trial states, prototype v4 `trial`/`convert`/`waitlist` views. Candidates `202612051500_trial_seat_holds.sql` and `202612051540_trial_fixes.sql`.
| ID | Then |
|---|---|
| V6-T1 | Status set is pack 08: Requested, Proposed, Accepted (seat held 48 h), Waitlisted, Declined, Expired, Cancelled, Enrolled. Proposing a time moves Requested to Proposed with a 7 day reply window; the screen says "Not booked. The parent must confirm." |
| V6-T2 | A refused accept for the last seat reads "The last place is taken. Propose another time." and the request stays Proposed. Accepting on an archived batch is refused and holds nothing. |
| V6-T3 | The coach can cancel a Requested, Proposed, Waitlisted or Accepted request; a held seat is free at once. Declined, Expired, Cancelled and Enrolled are closed: every action is refused; a stale screen is told to reload. |
| V6-T4 | Enrol never reuses an existing child by name, even when the phone matches. A same-name child shows "A child with this name already exists. Records are never merged by name." and "Parent confirmed joining?"; Enrol needs "Yes, confirmed" and then always creates a new child record. Without it the database refuses. |
| V6-T5 | Waitlist: "A free seat is offered to one waiting family at a time, oldest first."; only the oldest waiting family has an "Offer seat" button, and none while an offer is open. |
PROVISIONAL decisions (recommended option, reversible): D-trial-status: implement the pack 08 status model rather than keep the narrower set; a time can still be re-proposed while Proposed (restarts the 7 days) and changed on an Accepted or Waitlisted request without changing its status. D-same-name: a same-name enrol is refused unless the coach records the parent's confirmation; confirmed, a new record is created; the same child is added from the roster instead.
Tests: `testing/v4/db/l6/trial-fixes.test.ts` (14, disposable DB), `testing/v4/db/l6/trial-seats.test.ts`, `tests/component/TrialFixes.interact.test.tsx` (8), `testing/v4/e2e/S-10`, `S-11`, `S-12` journeys (fixture backend).

## Class names in the WhatsApp texts, 23 Dec 2026 (P278, V6 W5; AI-drafted, not separately approved)
| ID | Then |
|---|---|
| TR-PRIV-1 | Every WhatsApp text about a trial (proposed time, seat offer, waitlist place, decision, welcome) says "our class" in place of a class name that names a child of the academy, those who left too. If the list of children cannot be read, is not here yet, or may be cut short, it also says "our class". An ordinary class name stays. The coach's own notices keep the real name. |
| TR-PRIV-2 | The coach's own words (proposed time, message to the family) may not name another child: a child of the academy, one who left, or another family's child on this trial list. They are refused on save and stay on screen. Words saved earlier are checked again before WhatsApp opens: a proposed time opens nothing, a note is left out and the coach is told. While the names cannot be checked, no typed words go out. The trial child's own name is fine. |
Rule: `src/shared/childNames.ts` through `trialClassName` and `trialWordsProblem` in `src/trials/rules.ts`; the check is in the app only. Test: `tests/component/TrialClassNames.test.tsx` (14).
