-- CANDIDATE (Coach Plus V6, wave W6, decision OD-8): staff access is never given by e-mail address. Apply after 202612051560, 202611300079 and 202612161020.
-- Why: e-mail confirmation is off until launch, so anyone can register any address. grant_staff_role and grant_assistant looked the person up by address
-- alone, so a stranger who registered the address first received the academy. Now a person joins with the private invite link (create_coach_invite,
-- create_assistant_invite: a random token, stored as a hash, works once) and the owner then sets their role on that existing member.
-- No table, row or existing grant changes. The two old functions keep their names and always refuse, so an older app gets a plain answer.
--   set_staff_role   owner only; an active member of the owner's academy, named by the id of their staff row: admin, or coach with 1 to 50 classes
-- ROLLBACK (re-opens the hole): re-run grant_staff_role from 202612051560 and grant_assistant from 202611300079; drop function public.set_staff_role(uuid,text,uuid[]).
create or replace function public.grant_staff_role(target_academy uuid, email_in text, role_in text, batches_in uuid[]) returns uuid language plpgsql security definer set search_path = '' as $$
begin raise exception 'Invite this person with a private link' using errcode = '42501'; end $$;
create or replace function public.grant_assistant(target_academy uuid, assistant_email text, batch_ids uuid[], valid_days integer default 90) returns uuid language plpgsql security definer set search_path = '' as $$
begin raise exception 'Invite this person with a private link' using errcode = '42501'; end $$;

create or replace function public.set_staff_role(target_id uuid, role_in text, batches_in uuid[]) returns uuid language plpgsql security definer set search_path = '' as $$
declare s public.academy_staff; ids uuid[]; n integer; new_id uuid;
begin
  if auth.uid() is null then raise exception 'Not available' using errcode = '42501'; end if;
  select * into s from public.academy_staff x where x.id = target_id and x.revoked_at is null for update;
  if s.id is null or public.staff_role(s.academy_id) is distinct from 'owner' then raise exception 'Not available' using errcode = '42501'; end if;
  if role_in is null or role_in not in ('admin','coach') then raise exception 'Choose admin or coach' using errcode = '22023'; end if;
  if role_in = 'coach' then
    select pg_catalog.array_agg(distinct b.id) into ids from public.batches b where b.id = any(coalesce(batches_in, '{}')) and b.academy_id = s.academy_id and b.archived_at is null;
    n := coalesce(pg_catalog.array_length(batches_in, 1), 0);
    if n not between 1 and 50 or coalesce(pg_catalog.array_length(ids, 1), 0) <> n then raise exception 'Choose 1 to 50 batches of this academy' using errcode = '22023'; end if;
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
revoke all on function public.grant_staff_role(uuid,text,text,uuid[]), public.grant_assistant(uuid,text,uuid[],integer), public.set_staff_role(uuid,text,uuid[]) from public, anon;
grant execute on function public.grant_staff_role(uuid,text,text,uuid[]), public.grant_assistant(uuid,text,uuid[],integer), public.set_staff_role(uuid,text,uuid[]) to authenticated;
