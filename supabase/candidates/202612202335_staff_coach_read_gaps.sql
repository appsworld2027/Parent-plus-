-- CANDIDATE (Q134 Lane 3, #107 / QA-DEF-1507): close remaining SELECT-only RLS read gaps for assigned Coach-role staff.
-- Builds on 202612070320_staff_coach_read.sql (uses coach_private.staff_coach_batches & staff_coach_sees_student).
-- Zero fee exposure; writes remain owner-only.
-- ROLLBACK: drop policy staff_coach_read on public.parent_coach_links, public.parent_feedback_handoffs, public.enrolment_pauses;

drop policy if exists staff_coach_read on public.parent_coach_links;
create policy staff_coach_read on public.parent_coach_links
  for select to authenticated
  using (coach_private.staff_coach_sees_student(academy_id, student_id));

drop policy if exists staff_coach_read on public.parent_feedback_handoffs;
create policy staff_coach_read on public.parent_feedback_handoffs
  for select to authenticated
  using (coach_private.staff_coach_sees_student(academy_id, student_id));

drop policy if exists staff_coach_read on public.enrolment_pauses;
create policy staff_coach_read on public.enrolment_pauses
  for select to authenticated
  using (exists (
    select 1 from public.enrolments e
    where e.id = enrolment_pauses.enrolment_id
      and e.batch_id = any(coach_private.staff_coach_batches(e.academy_id))
  ));
