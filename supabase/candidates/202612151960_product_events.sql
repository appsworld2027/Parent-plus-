-- CANDIDATE, NOT APPLIED. Coach Plus V4+ requirement 16.11 (lane L1b, 15 Dec 2026): free in-app product-event sink.
-- Additive only: one table public.product_events (user_id, event, pack, card, at). Closed lists enforced by check constraints; no
-- free content, no child data. RLS: a verified coach may INSERT rows for themselves only; nobody selects, updates or
-- deletes through the API (founder counts are read with the service role). Bound: 200 rows per coach per day by trigger.
-- The trigger also forces at = now() and an index on (user_id, at) keeps the cap count cheap.
-- Rollback: drop index product_events_user_at; drop trigger product_events_cap on public.product_events; drop function coach_private.product_events_cap();
-- drop table public.product_events. Nothing else is touched.
begin;
create table public.product_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event text not null check (event in ('first_batch_saved','persona_confirmed','page_draft_created','card_shown','card_opened',
    'card_dismissed','plan_opened','plan_approved','idea_saved','idea_tried','roadmap_approved','page_published','today_opened')),
  pack text check (pack is null or pack ~ '^[a-z_]{2,30}$'),
  card text check (card is null or card ~ '^[A-Za-z]{2,30}$'),
  at timestamptz not null default now());
alter table public.product_events enable row level security;
revoke all on public.product_events from public, anon, authenticated;
grant insert (user_id, event, pack, card) on public.product_events to authenticated;   -- column grant: `at` is always the server clock
create policy own_insert on public.product_events for insert to authenticated
  with check (coach_private.caller_email_verified() and user_id = auth.uid());

create index product_events_user_at on public.product_events(user_id, at);

create function coach_private.product_events_cap() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.at := now();
  if (select count(*) from public.product_events where user_id = new.user_id and at > now() - interval '1 day') >= 200 then return null; end if;
  return new;
end $$;
create trigger product_events_cap before insert on public.product_events for each row execute function coach_private.product_events_cap();
commit;
