-- CANDIDATE (P277, V6 lane W4; V6-R-37). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612051510_staff_roles_matrix and 202612070600_staff_coach_attendance_writes.
-- WHY: lessons that need kit (helmets and guards for skating) stay hidden until somebody can say the kit is there. The app asks once, only where a lesson waits for it, and it can be skipped.
-- WHAT (additive): one table with the answer per class and piece of kit, and one function that writes it. No row = not answered = safe content only. No child data.
--   Written by the owner or the class's own coach; read by them and the academy's admin.
-- ROLLBACK: drop function public.save_class_kit(uuid, text[], boolean); drop table public.class_kit;
create table if not exists public.class_kit (
  batch_id uuid not null,
  academy_id uuid not null,
  item text not null check (item ~ '^[a-z0-9][a-z0-9 ''()-]{0,59}$'),
  have boolean not null,
  answered_by uuid,
  answered_at timestamptz not null default now(),
  primary key (batch_id, item),
  foreign key (batch_id, academy_id) references public.batches(id, academy_id) on delete cascade
);
alter table public.class_kit enable row level security;
revoke all on public.class_kit from public, anon, authenticated;
grant select on public.class_kit to authenticated;
drop policy if exists class_kit_read on public.class_kit;
create policy class_kit_read on public.class_kit for select to authenticated
  using (coach_private.owns_academy(academy_id) or batch_id = any(coach_private.staff_coach_batches(academy_id)) or public.staff_role(academy_id) = 'admin');

create or replace function public.save_class_kit(target_batch uuid, items text[], have_in boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.batches; clean text[];
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select * into b from public.batches where id = target_batch and archived_at is null and (coach_private.owns_academy(academy_id) or coach_private.staff_coach_can_act(academy_id, id));
  if b.id is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  select array_agg(distinct lower(btrim(i))) into clean from unnest(items) i;
  if have_in is null or clean is null or cardinality(clean) > 12 or exists (select 1 from unnest(clean) i where i is null or i !~ '^[a-z0-9][a-z0-9 ''()-]{0,59}$') then
    raise exception 'Choose the kit this class has' using errcode = '22023'; end if;
  insert into public.class_kit(batch_id, academy_id, item, have, answered_by) select b.id, b.academy_id, i, have_in, auth.uid() from unnest(clean) i
    on conflict (batch_id, item) do update set have = excluded.have, answered_by = excluded.answered_by, answered_at = now();
end $$;
revoke all on function public.save_class_kit(uuid, text[], boolean) from public, anon;
grant execute on function public.save_class_kit(uuid, text[], boolean) to authenticated;
