-- CANDIDATE, NOT APPLIED. Coach Plus V4+ 10.14 (P163, 15 Dec 2026): count a guest page view or question on a page reached by SLUG or token.
-- The V4+ public page never holds the unlisted token (P137 LOW), so record_page_event(token) from 202612141875 cannot be called by it.
-- This wrapper resolves a published ref with coach_private.page_token_for_ref (202612141829_coach_page_v2_c) and calls record_page_event.
-- Apply AFTER 202612141829_coach_page_v2_c.sql and 202612141875_page_daily_stats.sql. Unknown, unpublished or unverified refs count nothing and say nothing.
-- Rollback: drop function public.record_page_event_by_ref(text,text,text). Additive; no data touched. ASCII only (not sealed: the seal tool does not parse default arguments).
begin;
create or replace function public.record_page_event_by_ref(p_ref text, p_kind text, p_question text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare t text;
begin
  t := coach_private.page_token_for_ref(p_ref);
  if t is null then return; end if;
  perform public.record_page_event(t, p_kind, p_question);
end $$;
revoke all on function public.record_page_event_by_ref(text, text, text) from public;
grant execute on function public.record_page_event_by_ref(text, text, text) to anon, authenticated;
commit;
