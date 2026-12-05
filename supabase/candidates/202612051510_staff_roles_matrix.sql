-- CANDIDATE (V6 growth, lane L6, S-40): the four-role capability matrix (Owner, Admin, Coach, Assistant) enforced in the database.
-- Additive only. It does NOT change coach_private.owns_academy or any existing owner-only function (high blast radius, see staff-roles ACCEPTANCE option A rejected);
-- new and future role-aware functions call public.staff_can(academy, capability). Assistant powers stay in 202611300079. ROLLBACK: drop the objects named here.
create table if not exists coach_private.role_capabilities (role text not null check (role in ('owner','admin','coach','assistant')), capability text not null, primary key (role, capability));
insert into coach_private.role_capabilities(role, capability)
  select r, c from (values
    ('owner','attendance_first'),('owner','attendance_correct'),('owner','roster_view'),('owner','roster_edit'),('owner','fees_view'),('owner','fees_edit'),('owner','message_parents'),('owner','trials_manage'),('owner','class_page_publish'),('owner','profile_edit'),('owner','staff_assistants'),('owner','staff_admins_coaches'),('owner','export_data'),('owner','transfer_ownership'),
    ('admin','attendance_first'),('admin','attendance_correct'),('admin','roster_view'),('admin','roster_edit'),('admin','fees_view'),('admin','fees_edit'),('admin','message_parents'),('admin','trials_manage'),('admin','class_page_publish'),('admin','profile_edit'),('admin','staff_assistants'),('admin','export_data'),
    ('coach','attendance_first'),('coach','attendance_correct'),('coach','roster_view'),('coach','message_parents'),('coach','trials_manage'),
    ('assistant','attendance_first')) v(r, c) on conflict do nothing;
revoke all on coach_private.role_capabilities from public, anon, authenticated;

create table if not exists public.academy_staff (
  id uuid primary key default gen_random_uuid(), academy_id uuid not null references public.academies(id), user_id uuid not null references auth.users(id),
  role text not null check (role in ('admin','coach')), batch_ids uuid[] not null default '{}', granted_by uuid not null references auth.users(id),
  granted_at timestamptz not null default now(), revoked_at timestamptz
);
create unique index if not exists academy_staff_one_active on public.academy_staff(academy_id, user_id) where revoked_at is null;
alter table public.academy_staff enable row level security;
revoke all on public.academy_staff from public, anon, authenticated;
grant select on public.academy_staff to authenticated;
drop policy if exists academy_staff_read on public.academy_staff;
create policy academy_staff_read on public.academy_staff for select to authenticated using (coach_private.owns_academy(academy_id) or user_id = auth.uid());

-- The caller's role in one academy: owner, admin, coach, assistant (active grant only) or null. Never raises, so a stranger learns nothing.
create or replace function public.staff_role(target_academy uuid) returns text language sql stable security definer set search_path = '' as $$
  select case
    when auth.uid() is null then null
    when coach_private.owns_academy(target_academy) then 'owner'
    else coalesce((select s.role from public.academy_staff s where s.academy_id = target_academy and s.user_id = auth.uid() and s.revoked_at is null),
      case when to_regclass('public.academy_assistants') is not null and exists (select 1 from public.academy_assistants a where a.academy_id = target_academy and a.user_id = auth.uid() and a.revoked_at is null and a.expires_at > now()) then 'assistant' end) end;
$$;
create or replace function public.staff_can(target_academy uuid, capability_in text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select true from coach_private.role_capabilities c where c.role = public.staff_role(target_academy) and c.capability = capability_in), false);
$$;
-- Owner grants admin or coach; admin grants coach only (never an admin). The target must be a verified, non-anonymous account and not the owner.
create or replace function public.grant_staff_role(target_academy uuid, email_in text, role_in text, batches_in uuid[]) returns uuid language plpgsql security definer set search_path = '' as $$
declare actor text := public.staff_role(target_academy); target uuid; new_id uuid; n integer;
begin
  if auth.uid() is null or actor is null or actor in ('coach','assistant') then raise exception 'Not available' using errcode = '42501'; end if;
  if role_in not in ('admin','coach') then raise exception 'Choose admin or coach' using errcode = '22023'; end if;
  if actor = 'admin' and role_in <> 'coach' then raise exception 'Not available' using errcode = '42501'; end if;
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
  select * into s from public.academy_staff where id = target_id and revoked_at is null for update;
  if s.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  actor := public.staff_role(s.academy_id);
  if actor is null or actor in ('coach','assistant') or (actor = 'admin' and s.role <> 'coach') then raise exception 'Not available' using errcode = '42501'; end if;
  update public.academy_staff set revoked_at = now() where id = s.id; return true;
end $$;
revoke all on function public.staff_role(uuid), public.staff_can(uuid,text), public.grant_staff_role(uuid,text,text,uuid[]), public.revoke_staff_role(uuid) from public, anon;
grant execute on function public.staff_role(uuid), public.staff_can(uuid,text), public.grant_staff_role(uuid,text,text,uuid[]), public.revoke_staff_role(uuid) to authenticated;
