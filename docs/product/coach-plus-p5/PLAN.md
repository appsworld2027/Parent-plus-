# P5 plan: Coach Plus gap-table fixes (29 Nov 2026)
Roles: Dev (build), Quinn (independent review by a fresh agent). Founder direction of 29 Nov applies: recommended option taken, not separately approved.

## Order and acceptance (observable)
1. **Excused status (7.1-F2).** Coach can mark Present / Late / Absent / Excused; saved, restored from a device draft, shown to the parent as "excused"; excused is not counted as absent in streak alerts, not counted as "held" in the monthly report.
2. **Correction with reason + history (7.2-F1/F2).** On a saved class, changing a mark asks for a reason (3-300 chars); every change is stored as a version (who, when, from, to, reason); a "View history" list shows it newest first; failure keeps the edit and shows a recovery message.
3. **Restore batch / student (3.1-F2, 3.2-F6).** Archived batch can be restored (refused if an active batch has the same name); archived student can be restored; message says how many linked parent connections resume and that revoked invites need re-issuing.
4. **Leave one batch with end date (3.2-F4).** From a student profile, pick a batch and an end date (not before the start date); other batches untouched; past attendance kept; can be undone while the date is in the future.
5. **Instructor (3.1-F1, 4.1-F1, 5.1-F1).** Optional instructor name (max 100) on a batch, optional per-class override; shown on Today's classes and the class card.
6. **Cancel reason + affected-families confirmation (5.2-F1).** Cancelling asks for a reason and shows how many students' families will be told; the reason is saved and goes in the family notice; restoring clears it.

## Schema (one additive candidate: supabase/candidates/202611290034_coach_plus_p5.sql)
attendance status check += excused; attendance_history table + trigger + correct_class_attendance; restore_student / archive_batch / restore_batch; end_enrolment; batches.instructor, class_sessions.instructor, class_sessions.cancel_reason + cancel_class. Validated on a disposable PGlite database first. Hosted parentplus-dev apply only after validation, recorded in the checkpoint.

## Method
Superpowers: writing-plans (this file), test-driven-development (test first, shown failing), verification-before-completion, requesting-code-review (fresh agent).
