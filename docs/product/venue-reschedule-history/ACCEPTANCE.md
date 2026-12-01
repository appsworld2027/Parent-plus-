# Feature Contract: Coach Plus G4 — venue notes and reschedule history

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction (30 Nov 2026); not separately approved. Closes trace steps "Venue notes" and "Reschedule" (keeps old and new times).

## Options and recommendation (reversible)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| Recording a reschedule | (a) change the save function and the app; (b) a database trigger on class start/end changes | (b): every path that moves a class is recorded, including the existing edit screen; no app change needed to write it |
| Venue note | (a) extend the batch room field; (b) separate coach-only note (venue 200, rent/booking note 300) | (b): the existing room text is shown to families; rent and booking notes must not be |
| History shown | last 10 moves per batch, newest first, in the batch screen | as stated |

## Criteria
| ID | Then |
|---|---|
| VR-01 | The coach can save a venue (up to 200 characters) and a rent or booking note (up to 300) for a batch; saving again replaces it; both blank removes it |
| VR-02 | Over-long text is refused and nothing is saved; an archived batch cannot be changed |
| VR-03 | Venue and rent notes are private to the owning coach: parents, strangers, other academies and direct table writes are refused; the Parent app never reads them |
| VR-04 | When a class's start or end time changes, the old and new times are recorded once, with who changed it and when; changing only the room or status records nothing |
| VR-05 | The batch screen lists the last 10 moves (old time to new time, newest first); empty state "No rescheduled classes." |
| VR-06 | History is private to the owning coach and cannot be edited or deleted by the app |
| VR-07 | Failed save or load shows a readable message and keeps typed text; Try again recovers; double tap saves once |
Out: rent approvals and payments, notifying families of venue notes (existing schedule-change notices are unchanged), editing history.
Tests: tests/venue-reschedule-candidate.test.ts (disposable DB), tests/venue-reschedule.test.ts, tests/component/VenueCards.interact.test.tsx. NOT RUN: live run on the preview; device; Cezar.
