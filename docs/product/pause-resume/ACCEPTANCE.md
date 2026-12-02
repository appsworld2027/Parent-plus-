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
