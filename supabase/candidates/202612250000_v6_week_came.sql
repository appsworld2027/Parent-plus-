-- V6-PER-03, V6-R-36 (P292, 24 Dec 2026). How the coach's week came in: 'voice', 'photo', 'text' or 'manual', kept in their own record (coach_persona.prefs.weekFrom).
-- The app reads it to know a coach who brought an existing timetable. No class, name or picture is stored: only the one word.
-- SECURITY INVOKER: the owner-only policy on coach_persona still decides, and the row is always the caller's own. Additive; can run again. After 202612131800.
-- ROLLBACK: drop function public.v6_week_came(text); update public.coach_persona set prefs = prefs - 'weekFrom' where prefs ? 'weekFrom';
create or replace function public.v6_week_came(p_way text) returns void language plpgsql security invoker set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if p_way is null or p_way not in ('voice', 'photo', 'text', 'manual') then raise exception 'Unknown way' using errcode = '22023'; end if;
  insert into public.coach_persona(user_id, prefs) values (me, pg_catalog.jsonb_build_object('weekFrom', p_way))
    on conflict (user_id) do update set prefs = public.coach_persona.prefs || excluded.prefs;
end $$;
revoke all on function public.v6_week_came(text) from public, anon;
grant execute on function public.v6_week_came(text) to authenticated;
