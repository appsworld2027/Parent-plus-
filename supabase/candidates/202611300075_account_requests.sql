-- CANDIDATE (Coach Plus G6: tracked data export and account closure requests). Additive only. Records a request; nothing is exported or deleted.
create table if not exists public.account_requests (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  kind text not null check (kind in ('export','closure')),
  status text not null default 'received' check (status in ('received')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create unique index if not exists account_requests_open_idx on public.account_requests(academy_id, kind) where status = 'received';
alter table public.account_requests enable row level security;
revoke all on public.account_requests from public, anon, authenticated;
grant select on public.account_requests to authenticated;
drop policy if exists account_requests_read on public.account_requests;
create policy account_requests_read on public.account_requests for select to authenticated using (coach_private.owns_academy(academy_id));

create or replace function public.request_account_action(target_academy uuid, kind_in text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare existing uuid; new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  if kind_in is null or kind_in not in ('export','closure') then raise exception 'Unknown request' using errcode = '22023'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_academy::text, 9));
  select id into existing from public.account_requests where academy_id = target_academy and kind = kind_in and status = 'received';
  if existing is not null then return jsonb_build_object('id', existing, 'already', true); end if;
  insert into public.account_requests(academy_id, kind, created_by) values (target_academy, kind_in, auth.uid()) returning id into new_id;
  return jsonb_build_object('id', new_id, 'already', false);
end $$;
revoke all on function public.request_account_action(uuid,text) from public, anon;
grant execute on function public.request_account_action(uuid,text) to authenticated;
