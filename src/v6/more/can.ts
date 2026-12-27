// Who may open the three screens behind a student, as the database answers (read from supabase/migrations and supabase/candidates, 23 Dec 2026). Pure. This only keeps a dead door away; the database refuses by itself.
// An unknown role, or no academy, opens nothing.
type Academy = { role?: unknown } | null | undefined;
const owner = (a: Academy) => a?.role === 'owner', staff = (a: Academy) => a?.role === 'admin' || a?.role === 'coach';
export const can = {
  /** get_student_safety_card and save_student_safety_card (202612010061, 0062): the owner only, for reading too. */
  safetyNote: owner,
  /** get_coach_families (202612070330): the owner and an Admin see every child, an invited coach the children of their own batches. */
  families: (a: Academy) => owner(a) || staff(a),
  /** end_enrolment (202611290034), pause_enrolment and resume_enrolment (202612020010), add_batch_students (202611150007): the owner only. */
  enrolment: owner,
  /** issue_parent_link_invite, review_parent_connection_request (202611160014) and disconnect_parent_link (202611160012): the owner only. */
  connectFamily: owner,
  /** Updates a parent already got: the owner, and an invited coach for their own children (202612202335). An Admin has no such policy and would read "none", which may be untrue. */
  parentPreview: (a: Academy) => owner(a) || a?.role === 'coach',
} as const;
