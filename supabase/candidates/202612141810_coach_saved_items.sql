-- Coach Plus V4+ W2.6 (14 Dec 2026, lane L3; requirements 12.06 Save for later "My ideas", 12.08 Activity feedback).
-- One row per coach and Try This idea holding the latest state; "saved" is remembered after the idea is tried or found
-- useful and cleared by "not relevant" (same rule as markIdea in src/teaching/tryThis.ts). Owner-only RLS; no anon
-- access; no child data. Additive only. Lane L3 migration range 1800-1849. NOT APPLIED to parentplus-dev.
-- ROLLBACK: drop function public.coach_saved_item_mark(text, text, date); drop table public.coach_saved_items.
create table if not exists public.coach_saved_items (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_id text not null check (item_id ~ '^[a-z0-9][a-z0-9_.-]{0,79}$'),
  state text not null check (state in ('shown','saved','tried','useful','not_relevant')),
  state_on date not null,
  saved_on date,
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
-- "My ideas" lists saved ideas newest first, 25 a page (ARCHITECTURE section 17).
create index if not exists coach_saved_items_saved on public.coach_saved_items (user_id, saved_on desc) where saved_on is not null;
alter table public.coach_saved_items enable row level security;
revoke all on public.coach_saved_items from public, anon, authenticated;
grant select, insert, update, delete on public.coach_saved_items to authenticated;
drop policy if exists coach_saved_items_owner on public.coach_saved_items;
create policy coach_saved_items_owner on public.coach_saved_items for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Mark an idea. SECURITY INVOKER: RLS decides; the row is always the caller's own.
create or replace function public.coach_saved_item_mark(item text, new_state text, on_date date) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  insert into public.coach_saved_items(user_id, item_id, state, state_on, saved_on)
    values (auth.uid(), item, new_state, on_date, case when new_state = 'saved' then on_date end)
  on conflict (user_id, item_id) do update set
    state = excluded.state, state_on = excluded.state_on, updated_at = now(),
    saved_on = case when excluded.state = 'saved' then excluded.state_on
                    when excluded.state = 'not_relevant' then null
                    else public.coach_saved_items.saved_on end;
end $$;
revoke all on function public.coach_saved_item_mark(text, text, date) from public, anon;
grant execute on function public.coach_saved_item_mark(text, text, date) to authenticated;
