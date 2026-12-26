-- CANDIDATE, NOT APPLIED. Coach Plus V6, staff (QA-DEF-13547). After 202612232100, and only on it.
-- An owner could not take the only class away from a coach ("Choose 1 to 50 batches"), although a coach may join without a class (202612231600) and every screen knows that state. Now set_staff_role takes 0 to 50 classes for a coach; a missing list (null) is refused as before.
-- Without a class a coach sees and writes nothing of the academy: every rule asks academy_staff.batch_ids. Who may change a role, and every other refusal, stay as they are. An app that does not know it never sends an empty list.
-- One function changes; no table, no row and no grant. One statement: all or nothing. Re-runnable. Plain ASCII.
-- Rollback: set_staff_role of 202612232100. A coach who was left without a class by then stays so until the owner gives one.
do $file$
declare now_is text;
begin
  select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure('public.set_staff_role(uuid, text, uuid[])');
  if now_is is null or now_is not in ('f5bcdd1a42863817b9f5493ffb190800', '6cbf7f82058ed687613586d78429e294') then raise exception 'not as 202612232100 leaves it: set_staff_role'; end if;
create or replace function public.set_staff_role(target_id uuid, role_in text, batches_in uuid[]) returns uuid language plpgsql security definer set search_path = '' as $$
declare s public.academy_staff; ids uuid[]; n integer; new_id uuid;
begin
  if auth.uid() is null then raise exception 'Not available' using errcode = '42501'; end if;
  select * into s from public.academy_staff x where x.id = target_id and x.revoked_at is null for update;
  if s.id is null or public.staff_role(s.academy_id) is distinct from 'owner' then raise exception 'Not available' using errcode = '42501'; end if;
  if role_in is null or role_in not in ('admin','coach') then raise exception 'Choose admin or coach' using errcode = '22023'; end if;
  if role_in = 'coach' then
    select pg_catalog.array_agg(distinct b.id) into ids from public.batches b where b.id = any(coalesce(batches_in, '{}')) and b.academy_id = s.academy_id and b.archived_at is null;
    ids := coalesce(ids, '{}'); n := coalesce(pg_catalog.array_length(batches_in, 1), 0);
    if batches_in is null or n > 50 or coalesce(pg_catalog.array_length(ids, 1), 0) <> n then raise exception 'Choose 0 to 50 batches of this academy' using errcode = '22023'; end if;
  end if;
  if role_in = s.role then
    if role_in = 'coach' then update public.academy_staff set batch_ids = ids where id = s.id; end if;
    return s.id;
  end if;
  -- A new row, as grant_staff_role did: the old one stays as history and the academy_links trigger keeps the coach's link in step.
  update public.academy_staff set revoked_at = now() where id = s.id;
  insert into public.academy_staff(academy_id, user_id, role, batch_ids, granted_by) values (s.academy_id, s.user_id, role_in, coalesce(ids, '{}'), auth.uid()) returning id into new_id;
  return new_id;
end $$;
end $file$;
