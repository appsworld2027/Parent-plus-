-- CANDIDATE (Coach Plus G6: tracked data export and account closure requests). Additive only. Records a request; nothing is exported or deleted.
create table if not exists public.account_requests (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  kind text not null check (kind in ('export','closure')),
  status text not null default 'received' check (status in ('received','verified')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  verified_at timestamptz,
  verified_by uuid references auth.users(id)
);
-- V8 S-45 (5 Dec 2026, additive): a request may move from 'received' to 'verified' (by staff, not by clients); history keeps who and when.
-- Verification deletes nothing: the retention rule (D-27) is still open, so no deletion path exists.
alter table public.account_requests add column if not exists verified_at timestamptz;
alter table public.account_requests add column if not exists verified_by uuid references auth.users(id);
alter table public.account_requests drop constraint if exists account_requests_status_check;
alter table public.account_requests add constraint account_requests_status_check check (status in ('received','verified'));
alter table public.account_requests drop constraint if exists account_requests_verified_fields;
create or replace function coach_private.stamp_account_request_verification() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status = 'verified' and new.status <> 'verified' then raise exception 'A verified request stays verified' using errcode = '22023'; end if;
  if new.status = 'verified' and old.status <> 'verified' then new.verified_at := coalesce(new.verified_at, pg_catalog.now()); new.verified_by := coalesce(new.verified_by, auth.uid()); end if;
  return new;
end $$;
revoke all on function coach_private.stamp_account_request_verification() from public, anon, authenticated;
drop trigger if exists account_requests_verification on public.account_requests;
create trigger account_requests_verification before update on public.account_requests for each row execute function coach_private.stamp_account_request_verification();
create unique index if not exists account_requests_open_idx on public.account_requests(academy_id, kind) where status = 'received';
alter table public.account_requests enable row level security;
revoke all on public.account_requests from public, anon, authenticated;
grant select on public.account_requests to authenticated;
drop policy if exists account_requests_read on public.account_requests;
create policy account_requests_read on public.account_requests for select to authenticated using (coach_private.owns_academy(academy_id));

-- DEBT-21 launch switch (founder, 5 Dec 2026): pre-launch, data requests do NOT require a confirmed e-mail. At launch, replace the body with
-- 'select true' (see docs/product/TECH_DEBT.md DEBT-21). Not executable by clients.
create or replace function coach_private.require_confirmed_email() returns boolean language sql stable set search_path = '' as 'select false';
revoke all on function coach_private.require_confirmed_email() from public, anon, authenticated;
create or replace function public.request_account_action(target_academy uuid, kind_in text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare existing uuid; new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  -- V8 S-45: a confirmed e-mail is required only when the DEBT-21 launch switch is on (off before launch).
  if coach_private.require_confirmed_email() and not exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null) then raise exception 'Confirm your e-mail address first' using errcode = '42501'; end if;
  if kind_in is null or kind_in not in ('export','closure') then raise exception 'Unknown request' using errcode = '22023'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_academy::text, 9));
  select id into existing from public.account_requests where academy_id = target_academy and kind = kind_in and status = 'received';
  if existing is not null then return jsonb_build_object('id', existing, 'already', true); end if;
  insert into public.account_requests(academy_id, kind, created_by) values (target_academy, kind_in, auth.uid()) returning id into new_id;
  return jsonb_build_object('id', new_id, 'already', false);
end $$;
revoke all on function public.request_account_action(uuid,text) from public, anon;
grant execute on function public.request_account_action(uuid,text) to authenticated;
