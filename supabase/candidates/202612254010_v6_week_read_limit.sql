-- CANDIDATE, NOT APPLIED. Coach Plus V6.4 (P313, 25 Dec 2026). How often AI may read a coach's words into classes: the same numbers as for hearing a recording (202612231500), 10 a day and 60 in 30 days per coach.
-- docs/product/coach-v6/07-V6.4-CHANGES.md section 4.1. One count for voice, photo and text together; hearing keeps its own. Over the limit the fixed rules read and the coach is not stopped. Numbers: Claude's default, not separately approved.
-- Who and when, never what. Only the server can count or read it; the Edge Function week-read calls it after it has checked who asks and that the academy is theirs.
-- P0409: the day's limit. P0002: the month's. Additive: one new table and function. Re-runnable. Before the function week-read: without it week-read reads nothing with AI.
-- ROLLBACK: drop function public.reserve_week_read(uuid,uuid); drop table public.week_read_uses;
create table if not exists public.week_read_uses (
  id bigint generated always as identity primary key,
  academy_id uuid not null references public.academies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists week_read_uses_user_at on public.week_read_uses(user_id, at);
create index if not exists week_read_uses_academy on public.week_read_uses(academy_id);
alter table public.week_read_uses enable row level security;
revoke all on public.week_read_uses from public, anon, authenticated, service_role;

create or replace function public.reserve_week_read(p_academy uuid, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  -- Calls of one coach wait for each other, so two at once cannot both take the last place.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user::text, 202612254010));
  if (select count(*) from public.week_read_uses u where u.user_id = p_user and u.at > pg_catalog.now() - interval '30 days') >= 60 then
    raise exception 'Monthly limit' using errcode = 'P0002';
  end if;
  if (select count(*) from public.week_read_uses u where u.user_id = p_user and u.at > pg_catalog.now() - interval '1 day') >= 10 then
    raise exception 'Daily limit' using errcode = 'P0409';
  end if;
  insert into public.week_read_uses(academy_id, user_id) values (p_academy, p_user);
end $$;
revoke all on function public.reserve_week_read(uuid, uuid) from public, anon, authenticated;
grant execute on function public.reserve_week_read(uuid, uuid) to service_role;
notify pgrst, 'reload schema';
