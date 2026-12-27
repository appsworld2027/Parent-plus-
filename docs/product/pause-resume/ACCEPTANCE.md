# Pause / Resume enrolment: acceptance (AI-drafted, not separately approved; V3 3.2-F5)
Prototype authority: Student screen, Enrolments card, "Pause". Design recorded in DECISIONS_LOG (2 Dec 2026, Track O).

## Options (recommended marked)
1. Columns `paused_from/paused_until` on `enrolments`: rejected. `enrolments` is revoked for writes and each change would overwrite history.
2. **Recommended: small table `enrolment_pauses` (additive, rows never deleted), two owner-only SECURITY DEFINER functions `pause_enrolment` and `resume_enrolment`, and a private day predicate.** Reversible: inert without the functions.

## Rules
- A paused child stays enrolled (no end date; parent link and fee history untouched) and shows a "Paused" chip with the dates.
- Paused days are excluded from the attendance roster, the "mark every enrolled student" count, direct saves, the assistant roster and save, absence-streak alerts, and the batch member list.
- A month in which EVERY day is paused gets no new monthly invoice (the database refuses it; the Fees list leaves the child out). A part-paused month is billed in full (known limit; the coach may void).
- Pause: owner only; start today to a year ahead (blank = today); optional last paused day on/after the start and within a year. Refused for an archived student, a child not in the batch, an ended enrolment, an overlapping pause, or attendance already recorded in the span.
- Resume ends a running pause yesterday (days already paused stay paused) and cancels a future pause; with no pause it is refused. Rows are never deleted.
- Fails closed: anon, other academy, parent and assistant cannot pause, resume or read pauses. If the client cannot load pauses, the roster shows nothing paused and the database still enforces every rule.

## Criteria and tests
- PA-DB-01..23: tests/enrolment-pause-database.test.ts (disposable PGlite).
- PA-R-*: tests/enrolment-pause-rules.test.ts (pure rules and reads).
- PA-C-*: tests/component/EnrolmentPause.interact.test.tsx (Enrolments card).
- Nothing paused: every existing roster, attendance and fee test is unchanged (full suite run).

## Review fixes (2 Dec 2026, independent review of PR #114: approve with fixes)
- No payment bypass: collecting a payment for a month paused on every day with no invoice is refused by the database (22023). The coach sees: "This child is paused for the whole month. Resume the enrolment or record the payment another way." (PA-R-13)
- Pausing does not silence an existing concern: an absence streak (3+) that existed before the pause start still alerts, tagged "paused". Only classes on or after the pause start are ignored (PA-R-15..17). Day comparison uses the UTC date of the class start (approximation near midnight).
- A save refused because someone paused or resumed a child (not enrolled / roster changed) says "The class roster changed (a child was paused, resumed, added or removed). Reload the class and try again." (PA-R-14)
- Component guard: the Batches list "active students" count drops a paused child (PA-C-12), shown failing when the batchStudents predicate is removed.
- Decision: a pause is REFUSED (22023) when a class in the span has already ended and has no mark for the child (mark it first or start tomorrow), so no mark is silently lost (PA-DB-24, PA-C-13).

## Coming back, and what a paused family receives, 23 Dec 2026 (P278, found by P280; AI-drafted, not separately approved)
| ID | Then |
|---|---|
| PA-BACK-1 | A child whose last day in a class has passed can be added to it or moved back to it. They are in from today on the same record; the days away count as a pause (no attendance, no invoice for a month away on every day) and the history stays. A child whose last day is still to come is not added: the coach uses "Undo leaving". |
| PA-BACK-2 | The parent's access ended when the child left and does not return by itself: the family is connected again. |
| PA-PAUSED-1 | While a child is paused in a class, Today does not count them in it, Feedback does not offer them there, and feedback for the whole class does not go to their family. A note that was already written about them stays theirs. Another class they are in is not affected. |
| PA-PAUSED-2 | PROVISIONAL: class messages (moved, cancelled, reminders) sent on a paused day are not shown to that family, and no alert is sent, until the child is back; then the ones of the last 7 days are there. Chosen over dropping them for good, because a message may be about a day after the pause. |
| PA-BACK-3 | PROVISIONAL (P125, 24 Dec 2026): a family whose child had left and came back does not read the class messages of the days away. |
| PA-BACK-4 | The parent's old access also ends when the child comes back through another class, however the child is added. A child who is still in a class keeps it. |
| PA-AWAY-1 | The parent is shown no class of a day the child was paused or away, unless a mark was given. No make-up is offered to, or can be asked for by, that family for a class cancelled on such a day. |
| PA-PAUSED-3 | Whole-class feedback an invited coach saved also leaves a paused family out when the owner sends it; the database does the same for every other screen. If everyone is paused it cannot be sent, and the screen says so. A class message is counted only for children who are in the class today and not paused. Every day is the academy's own. |

PA-BACK-1 to PA-BACK-4, PA-AWAY-1, PA-PAUSED-2 and PA-PAUSED-3 need `supabase/candidates/202612231980_v6_back_and_paused.sql`. Tests: `tests/v6-back-and-paused-db.test.ts` (21), `tests/v6-saved-paused.test.ts`, `tests/makeup-classes.test.ts`, `tests/v6-students-model.test.ts`, `tests/v6-today-load.test.ts`, `tests/voice-batch-safety.test.ts`, `testing/v6/student.spec.ts`.
Second review, 24 Dec 2026 (`202612231996_v6_days_followup.sql`, `tests/v6-days-followup-db.test.ts`): the messages of a finished pause stay when a new pause starts (two pauses that touch count as one); a parent cannot say "running late" for a class their child is paused in; a note held for a parent who never connected ends when a child who had left returns, through any class.
