-- CANDIDATE (Q134 Lane 4, #119): let a connected parent read ONLY the makeup_slots row proposed for their own child's makeup_requests row.
-- Builds on 202612051310_makeup_request_accept.sql. Fail-closed: never exposes other families or unproposed slots.
-- ROLLBACK: drop policy makeup_slots_parent_read on public.makeup_slots;

drop policy if exists makeup_slots_parent_read on public.makeup_slots;
create policy makeup_slots_parent_read on public.makeup_slots
  for select to authenticated
  using (exists (
    select 1
    from public.makeup_requests r
    join public.parent_coach_links l
      on l.academy_id = r.academy_id
     and l.student_id = r.student_id
    where r.slot_id = makeup_slots.id
      and r.academy_id = makeup_slots.academy_id
      and l.active
      and l.parent_user_id = auth.uid()
      and coach_private.owns_family(l.family_id)
  ));
