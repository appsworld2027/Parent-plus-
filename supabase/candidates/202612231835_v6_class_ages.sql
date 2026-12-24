-- CANDIDATE (P277, V6 lane W4; V6-R-37). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612051510_staff_roles_matrix and 202612070600_staff_coach_attendance_writes; before 202612231840_v6_class_teaching.
-- WHY: where neither a class's name nor its children's ages say how old they are, only lessons for the youngest are offered. The app asks once, on the plan of that class, and it can be skipped.
-- WHAT (additive): one table with the age group of a class, and one function that writes it. No row = not answered. It is about the class, never about a child.
--   Written by the owner or the class's own coach; read by them and the academy's admin.
-- ROLLBACK: drop function public.save_class_ages(uuid, text); drop table public.class_ages; (after dropping public.class_teaching, which reads it)
create table if not exists public.class_ages (
  batch_id uuid primary key,
  academy_id uuid not null,
  band text not null check (band in ('3-5', '6-8', '9-12', '13+')),
  answered_by uuid,
  answered_at timestamptz not null default now(),
  foreign key (batch_id, academy_id) references public.batches(id, academy_id) on delete cascade
);
alter table public.class_ages enable row level security;
revoke all on public.class_ages from public, anon, authenticated;
grant select on public.class_ages to authenticated;
drop policy if exists class_ages_read on public.class_ages;
create policy class_ages_read on public.class_ages for select to authenticated
  using (coach_private.owns_academy(academy_id) or batch_id = any(coach_private.staff_coach_batches(academy_id)) or public.staff_role(academy_id) = 'admin');

create or replace function public.save_class_ages(target_batch uuid, new_band text) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.batches;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select * into b from public.batches where id = target_batch and archived_at is null and (coach_private.owns_academy(academy_id) or coach_private.staff_coach_can_act(academy_id, id));
  if b.id is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  if new_band is null or new_band not in ('3-5', '6-8', '9-12', '13+') then raise exception 'Choose an age group' using errcode = '22023'; end if;
  insert into public.class_ages(batch_id, academy_id, band, answered_by) values (b.id, b.academy_id, new_band, auth.uid())
    on conflict (batch_id) do update set band = excluded.band, answered_by = excluded.answered_by, answered_at = now();
end $$;
revoke all on function public.save_class_ages(uuid, text) from public, anon;
grant execute on function public.save_class_ages(uuid, text) to authenticated;
