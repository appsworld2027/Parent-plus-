# S-41 Child leaves, parent access ends, history kept, restore does not re-enable

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-41; `08-rules-states-data.md` (Enrolment: Active or Paused to Exited with an end date not before the start and not before the last recorded attendance; Parent link: "Approved to Not invited by disconnect; restore of child never re-approves"); `09` section 4 (parents see only their approved child). Features: CP-C5. Level: D (database) with a unit leg for the coach wording. Phase: V3. Owner of the open part: P43 (families lane).

> Pack text: Child leaves with end date: parent access ends; history kept; restore does not re-enable parent access

## Given / When / Then
- **Given** Ria Test, enrolled in "Clay Juniors" from 2026-10-01, marked present on 2026-11-20, with her guardian (ria.parent@example.test) connected: the coach invited that e-mail, the parent claimed, the coach approved, so the parent link is active.
- **When** the coach sets the end date 2026-11-30 on her only enrolment; later (5 Dec 2026) the coach restores her.
- **Then** (a) after the end date has been set and has passed the parent link is inactive and the parent's connection list is empty; (b) her mark, enrolment row and student record all remain; (c) restoring does not turn access back on: the old invitation is unusable, a new invitation is required, and a new claim is only a pending request until the coach approves.

## Fixtures (fictional only)
Academy "Fictional Clay Studio" (owner coach), other academy "Other Studio" (other coach). Student Ria Test; batches "Clay Juniors" (id ...31) and "Painting" (id ...32); class 2026-11-20 10:00 to 11:00 with Ria present; guardian "Ria Parent" with confirmed e-mail ria.parent@example.test; child "Ria Test" in the family. Fixed end dates: 2026-11-30 (past), 2099-01-31 (future), 2026-09-30 (before start), 2026-11-19 (before a marked class).

## Expected screens (prototype v4)
Views `leave` and `student`. Exact copy: title "Leave Clay Juniors", sub "<name> stays in other batches. Past records stay.", field "Last day in this batch", button "Save end date", failures "The end date cannot be before the start date." and "Attendance is recorded after this date. Choose a later date.", success "End date saved." Existing app wording: "Ria left Clay Juniors on 2026-11-30. Earlier attendance is kept." Empty, loading and offline: the save is refused with the offline banner and the end date is unchanged (no false success). Student screen after leaving: the enrolment row shows "From 1 Oct to 30 Nov" and state Exited.

## Negative and boundary cases
- N1 end date before start (2026-09-30 vs 2026-10-01) refused, nothing changes -> S-41 T2, T12.
- N2 end date before a marked class (2026-11-19 vs mark on 11-20) refused -> S-41 T3.
- N3 parent link stops working once the only enrolment ended (the "parent token") -> S-41 T6.
- N4 leaving one of two batches keeps access -> S-41 T7.
- N5 a future end date has not ended access yet -> S-41 T8.
- N6 restore does not re-enable; restore reports 0 active connections -> S-41 T9.
- N7 restore needs a new invite; old code refused; new claim only pending -> S-41 T10.
- N8 another coach cannot end her enrolment; another account sees no connection -> S-41 T5, T11.
- N9 empty, malformed or impossible date text refused -> S-41 T13.

## X1 to X10
- X1 Input: T13 empty, wrong-format and impossible dates refused; T2 and T12 the boundary one day before the start.
- X5 Access: T5 another academy's coach is refused (42501); T11 another account sees no connection; T6 the parent loses access.
- X9 History: T4 mark, enrolment and student remain after the end date; T9 restoring does not rewrite links.
- Not applicable: X2 (no list screen is introduced), X3 (end date is an idempotent update), X4, X6, X7, X8, X10 because the scenario is a database rule; the offline refusal on the leave screen is a builder screen concern (see Expected screens).

## Tests
| Test | Level | File | Title | Status now |
|---|---|---|---|---|
| S-41 T1 | db | testing/v4/db/families/S-41-child-leaves-parent-access-ends.test.ts | end date stored on that enrolment only | PASS |
| S-41 T2 | db | same | end before start refused | PASS |
| S-41 T3 | db | same | end before a marked class refused | PASS |
| S-41 T4 | db | same | history kept after leaving | PASS |
| S-41 T5 | db | same | other coach cannot end her enrolment | PASS |
| S-41 T6 | db | same | parent link inactive and connection list empty after the end date | BLOCKED-BY P43 (defect: end_enrolment leaves parent_coach_links.active true) |
| S-41 T7 | db | same | leaving one of two batches keeps access | PASS |
| S-41 T8 | db | same | future end date has not ended access | PASS |
| S-41 T9 | db | same | restore does not re-enable access | PASS |
| S-41 T10 | db | same | restore needs a new invite, claim only pending | PASS |
| S-41 T11 | db | same | another account sees no connection | PASS |
| S-41 T12 | unit | testing/v4/unit/families/S-41-leave-date-rules.test.ts | end date not before start | PASS |
| S-41 T13 | unit | same | empty and impossible dates refused | PASS |
| S-41 T14 | unit | same | leave message for 30 Nov | PASS |

Open question: with several enrolments, access ends only when none remains (T7 pins that reading of the pack; the pack text does not say). A browser two-device leg is not written (needs the families lane's parent screens).
