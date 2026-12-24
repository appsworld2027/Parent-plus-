-- CANDIDATE (P277, V6 lane W4; V6-R-38). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612141810_coach_saved_items.
-- WHY: an idea put aside once may come back later, put aside twice it is not offered again. The table keeps only the latest state, so nobody could count.
-- WHAT (additive): one column, and the same function (same name, arguments, grants) that also counts. Once a day at most; saving the idea starts the count afresh. The coach's own rows only; no child data.
--   Ideas put aside before this count as once.
-- ROLLBACK: run 202612141810_coach_saved_items.sql again (it restores the function); alter table public.coach_saved_items drop column times_aside;
alter table public.coach_saved_items add column if not exists times_aside integer not null default 0 check (times_aside >= 0);
update public.coach_saved_items set times_aside = 1 where state = 'not_relevant' and times_aside = 0;

create or replace function public.coach_saved_item_mark(item text, new_state text, on_date date) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  insert into public.coach_saved_items as c (user_id, item_id, state, state_on, saved_on, times_aside)
    values (auth.uid(), item, new_state, on_date, case when new_state = 'saved' then on_date end, case when new_state = 'not_relevant' then 1 else 0 end)
  on conflict (user_id, item_id) do update set
    state = excluded.state, state_on = excluded.state_on, updated_at = now(),
    saved_on = case when excluded.state = 'saved' then excluded.state_on when excluded.state = 'not_relevant' then null else c.saved_on end,
    times_aside = case when excluded.state = 'saved' then 0 when excluded.state = 'not_relevant' and not (c.state = 'not_relevant' and c.state_on = excluded.state_on) then c.times_aside + 1 else c.times_aside end;
end $$;
revoke all on function public.coach_saved_item_mark(text, text, date) from public, anon;
grant execute on function public.coach_saved_item_mark(text, text, date) to authenticated;
