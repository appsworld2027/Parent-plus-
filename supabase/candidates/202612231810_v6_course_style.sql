-- CANDIDATE (P277, V6 lane W4; V6-SCR-20, V6-ACT "style"). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612131800_coach_persona.
-- WHY: the roadmap's "Make it fit your style" has Exam-focused, which the earlier teaching styles (coach_persona_save) do not know.
-- WHAT (additive): one function that keeps the choice in the coach's own prefs as courseStyle. Runs as the caller; row level security decides.
-- ROLLBACK: drop function public.save_course_style(text);
create or replace function public.save_course_style(style text) returns void
language plpgsql security invoker set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if style is null or style not in ('playful','structured','exam') then raise exception 'Choose one of the course styles' using errcode = '22023'; end if;
  insert into public.coach_persona(user_id) values (me) on conflict (user_id) do nothing;
  update public.coach_persona set prefs = prefs || pg_catalog.jsonb_build_object('courseStyle', style) where user_id = me;
end $$;
revoke all on function public.save_course_style(text) from public, anon;
grant execute on function public.save_course_style(text) to authenticated;
