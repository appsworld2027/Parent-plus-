# Feature Contract: Coach Plus G5a — follow-up queue

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction (30 Nov 2026); not separately approved. Closes trace step "Follow-ups" (REQUIREMENTS 9.3-F1: "closes only on a recorded outcome"). G5b (parent messages) is a separate slice.

## Options and recommendation (reversible)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| How items are created | (a) automatic from fees, trials and make-ups; (b) the coach adds them, optionally tied to a student | (b) now; automatic creation is a later add-on |
| Closing | (a) tick box; (b) a recorded outcome chosen from a short list | (b): Paid, recorded / Parent replied / Done / No longer needed |
| Where | (a) own tab; (b) a card on the Today screen | (b) |

## Criteria
| ID | Then |
|---|---|
| FU-01 | The coach adds a follow-up (title 1 to 120 characters, optional due date; the card offers title and due date, and kind and student can be set by other features); it appears in the open list; empty state "No follow-ups." |
| FU-02 | A blank or over-long title, a student from another academy, or a 201st open item is refused; nothing is saved |
| FU-03 | An item closes only with an outcome from the list; a blank or unknown outcome is refused; a closed item cannot be closed again |
| FU-04 | Open items are ordered overdue first, then by due date, then undated by creation; overdue items say "Overdue" |
| FU-05 | The last 5 closed items are shown with their outcome |
| FU-06 | Private to the owning coach: parents, strangers, other academies and direct table writes are refused |
| FU-07 | Failures show a readable message and keep typed text; double tap acts once; a load failure shows Try again |
Out: automatic creation, reminders or push for follow-ups, sharing with staff.
Tests: tests/followups.test.ts, tests/followups-candidate.test.ts (disposable DB), tests/component/FollowupsCard.interact.test.tsx. NOT RUN: live run on the preview; device; Cezar.
