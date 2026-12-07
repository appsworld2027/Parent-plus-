# S-40 Assistant limited to first-time attendance

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-40. Features: CP-L2 (decision D-15). Level: D. Phase: V6. Owner lane: P41 (staff and roles). Tests written independently by the P45 test lane.

> Pack text: Assistant can take first-time attendance only; cannot correct, see fees, or message parents

## Given / When / Then
- **Given** an Assistant (verified email, granted 90 days on batch "Art Basics" only) in academy "Fictional Studio" that also has batch "Chess", an invoice of Rs 1,200, a connected parent, and the Owner.
- **When** the assistant tries to take attendance, correct it, open fees, message the parent, post an announcement, and call owner functions directly.
- **Then** only first-time attendance for the assigned batch succeeds (revision 0 to 1); a second save, a correction, fee reads and writes, family messages, announcements, class edits and direct table writes are all refused by the database; Chess is invisible; after the owner removes the assistant the very next call fails; signed-out callers and parents get nothing.

## Fixtures (fictional only)
Users owner, assistant (assistant@example.test), parent, stranger; academy "Fictional Studio"; batches "Art Basics" (assigned) and "Chess" (not); students Fictional Tara (Art) and Fictional Ravi (Chess); invoice of 120000 paise; parent link and family; sessions in progress now-1h to now+30min.

## Expected screens (prototype v4)
`staff` ("Staff and roles", owner only, role chips Owner, Admin, Coach, Assistant, "Each change records who made it."), `attview` note "Only the coach can correct attendance (decision D-15). The sample lets Coach and Owner, who teaches, do so.", `attendance` for the assistant. Product copy: "Attendance is already saved. Ask the coach to correct it." Error states: generic "Your classes could not be loaded." / "This class could not be opened." with no database text. Open question: Admin and Coach rows of the role-by-action matrix (prototype decision D-04) are not part of this scenario.

## Negative and boundary cases
- N1 direct API calls denied: owner save function (42501), cancel, class edit, direct insert (T5).
- N2 role change takes effect on the next request (T9).
- N3 assistant sees only assigned batches; unassigned roster and save refused (T6).
- N4 assistant cannot read students, enrolments, family links or classes directly (T7).
- N5 assistant cannot grant or remove assistants (T8); signed-out and unrelated users get nothing (T10).
- N6 the UI imports and calls nothing but assistant functions (unit U1, U2); a saved class is refused on the device before any request (U4).

## X1 to X10
- X5 Access: every denial above is enforced in the database, not only hidden in the UI (T2-T10) and the UI offers nothing else (U1, U2).
- Not applicable: X1 (grant input bounds are builder-tested and repeated in U5 only for emails and days), X2, X3, X4, X6, X7, X8, X9, X10 because this scenario is a permission matrix for one role.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-40 T1-T10 | db | testing/v4/db/classday/S-40-assistant-limits.test.ts | first-time save, no correction, no fees, no messages or announcements, owner paths refused, assigned batch only, no direct reads, no granting, removal effective at once, signed-out and strangers | PASS (10) |
| S-40 U1-U5 | unit | testing/v4/unit/classday/S-40-assistant-ui.test.ts | assistant screens import and call assistant functions only; saved class refused on device; grant bounds | PASS (5) |
