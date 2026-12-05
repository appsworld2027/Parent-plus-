-- CANDIDATE (V6 growth, lane L6, P69): founder decision D-04 (5 Dec 2026): only the owner manages staff.
-- An Admin keeps read-only sight of the staff list (list_staff, unchanged) but can no longer add or remove anyone; coach and assistant as before.
-- Additive (create or replace). Builds on 202612051510. ROLLBACK: re-run the two functions from 202612051510.
-- Validate on a disposable database only; apply to parentplus-dev after a checkpoint.
create or replace function public.grant_staff_role(target_academy uuid, email_in text, role_in text, batches_in uuid[]) returns uuid language plpgsql security definer set search_path = '' as $$
declare actor text := public.staff_role(target_academy); target uuid; new_id uuid; n integer;
begin
  if auth.uid() is null or actor is null or actor in ('coach','assistant') then raise exception 'Not available' using errcode = '42501'; end if;
  if actor <> 'owner' then raise exception 'Only the owner manages staff' using errcode = '42501'; end if;
  if role_in not in ('admin','coach') then raise exception 'Choose admin or coach' using errcode = '22023'; end if;
  select id into target from auth.users where lower(email) = lower(btrim(coalesce(email_in, ''))) and email_confirmed_at is not null and coalesce(is_anonymous, false) = false;
  if target is null or target = auth.uid() or exists (select 1 from public.academies where id = target_academy and owner_id = target) then raise exception 'That person cannot be added' using errcode = '22023'; end if;
  if role_in = 'coach' then
    select count(*) into n from public.batches where id = any(coalesce(batches_in, '{}')) and academy_id = target_academy and archived_at is null;
    if coalesce(array_length(batches_in, 1), 0) not between 1 and 50 or n <> array_length(batches_in, 1) then raise exception 'Choose 1 to 50 batches of this academy' using errcode = '22023'; end if;
  end if;
  if (select count(*) from public.academy_staff where academy_id = target_academy and revoked_at is null) >= 30 then raise exception 'Too many staff' using errcode = '22023'; end if;
  update public.academy_staff set revoked_at = now() where academy_id = target_academy and user_id = target and revoked_at is null;
  insert into public.academy_staff(academy_id, user_id, role, batch_ids, granted_by) values (target_academy, target, role_in, case when role_in = 'coach' then batches_in else '{}' end, auth.uid()) returning id into new_id;
  return new_id;
end $$;
create or replace function public.revoke_staff_role(target_id uuid) returns boolean language plpgsql security definer set search_path = '' as $$
declare s record; actor text;
begin
  select * into s from public.academy_staff where id = target_id and revoked_at is null;
  if s.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  actor := public.staff_role(s.academy_id);
  if actor is null or actor in ('coach','assistant') then raise exception 'Not available' using errcode = '42501'; end if;
  if actor <> 'owner' then raise exception 'Only the owner manages staff' using errcode = '42501'; end if;
  perform 1 from public.academy_staff where id = s.id and revoked_at is null for update;
  update public.academy_staff set revoked_at = now() where id = s.id and revoked_at is null; return true;
end $$;
revoke all on function public.grant_staff_role(uuid,text,text,uuid[]), public.revoke_staff_role(uuid) from public, anon;
grant execute on function public.grant_staff_role(uuid,text,text,uuid[]), public.revoke_staff_role(uuid) to authenticated;
