-- CANDIDATE (Coach Plus G6: account closure request). Additive only. Records a request; deletes nothing. Coach-private.
create table if not exists public.account_closure_requests (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  requested_by uuid not null references auth.users(id),
  requested_at timestamptz not null default now(),
  cancelled_at timestamptz
);
create unique index if not exists account_closure_one_open on public.account_closure_requests(academy_id) where cancelled_at is null;
alter table public.account_closure_requests enable row level security;
revoke all on public.account_closure_requests from public, anon, authenticated;
grant select on public.account_closure_requests to authenticated;
drop policy if exists account_closure_read on public.account_closure_requests;
create policy account_closure_read on public.account_closure_requests for select to authenticated using (coach_private.owns_academy(academy_id));

-- DEBT-21 launch switch (founder, 5 Dec 2026): pre-launch, data requests do NOT require a confirmed e-mail. At launch, replace the body with
-- 'select true' (see docs/product/TECH_DEBT.md DEBT-21). Not executable by clients.
create or replace function coach_private.require_confirmed_email() returns boolean language sql stable set search_path = '' as 'select false';
revoke all on function coach_private.require_confirmed_email() from public, anon, authenticated;
create or replace function public.request_account_closure(target_academy uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  -- V8 S-45: a confirmed e-mail is required only when the DEBT-21 launch switch is on (off before launch). Cancelling stays open to every owner.
  if coach_private.require_confirmed_email() and not exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null) then raise exception 'Confirm your e-mail address first' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_academy::text, 9));
  if exists (select 1 from public.account_closure_requests where academy_id = target_academy and cancelled_at is null) then raise exception 'Already requested' using errcode = '22023'; end if;
  insert into public.account_closure_requests(academy_id, requested_by) values (target_academy, auth.uid());
  return true;
end $$;

create or replace function public.cancel_account_closure(target_academy uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  update public.account_closure_requests set cancelled_at = now() where academy_id = target_academy and cancelled_at is null;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'No open request' using errcode = '22023'; end if;
  return true;
end $$;
revoke all on function public.request_account_closure(uuid), public.cancel_account_closure(uuid) from public, anon;
grant execute on function public.request_account_closure(uuid), public.cancel_account_closure(uuid) to authenticated;
