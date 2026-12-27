-- week-voice usage limit (V6-SCR-05 Voice; review P267 of #732). reserve_voice_note counts voice_notes rows and week-voice adds none,
-- so it needs its own counter: 10 recordings a day and 60 in 30 days per coach. Only the server can count or read it. Safe to run twice.
-- Numbers proposed by the reviewer; not separately approved.
-- ROLLBACK: drop function public.reserve_week_voice(uuid,uuid); drop table public.week_voice_uses;
create table if not exists public.week_voice_uses (
  id bigint generated always as identity primary key,
  academy_id uuid not null references public.academies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists week_voice_uses_user_at on public.week_voice_uses(user_id, at);
alter table public.week_voice_uses enable row level security;
revoke all on public.week_voice_uses from public, anon, authenticated;

create or replace function public.reserve_week_voice(p_academy uuid, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  -- Calls of one coach wait for each other, so two at once cannot both take the last place.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user::text, 202612231500));
  if (select count(*) from public.week_voice_uses u where u.user_id = p_user and u.at > pg_catalog.now() - interval '30 days') >= 60 then
    raise exception 'Monthly limit' using errcode = 'P0002';
  end if;
  if (select count(*) from public.week_voice_uses u where u.user_id = p_user and u.at > pg_catalog.now() - interval '1 day') >= 10 then
    raise exception 'Daily limit' using errcode = 'P0409';
  end if;
  insert into public.week_voice_uses(academy_id, user_id) values (p_academy, p_user);
end $$;
revoke all on function public.reserve_week_voice(uuid, uuid) from public, anon, authenticated;
grant execute on function public.reserve_week_voice(uuid, uuid) to service_role;
