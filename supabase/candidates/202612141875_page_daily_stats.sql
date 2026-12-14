-- CANDIDATE, NOT APPLIED. Coach Plus V4+ requirement 10.14 (P138, lane L4b, 14 Dec 2026): webpage engagement insights.
-- Aggregate counters only, one row per coach per day (India date): page views, join requests and FAQ question intents. No visitor
-- identity of any kind is stored (no IP, device, name, phone, token or free text), and only the owner reads the rows.
-- Additive only:
--  1. public.coach_page_daily_stats (user_id, day, views, requests, questions jsonb {intent: count}, updated_at). RLS: owner select only;
--     nobody inserts, updates or deletes directly (only the two writers below).
--  2. public.record_page_event(p_token, p_kind, p_question): guests add one view or one question to a PUBLISHED page only (snapshot exists,
--     page shared, coach verified: the same rule as get_shared_coach_page in 202612141826). Anything else counts nothing and returns nothing,
--     so it cannot be used to probe tokens. A question key that is not a plain intent slug is stored as 'other'; at most 12 keys a day.
--     'request' is not accepted here: requests come from the trigger below, so guests cannot inflate them.
--  3. Trigger count_page_request AFTER INSERT on public.visitor_requests: +1 request for that coach's day; copies nothing from the request;
--     skips a coach with no coach_pages row, so it never blocks a request.
-- Residual risk (recorded in the PR): views and questions can be inflated by repeated guest calls (no identity is kept by design, so no
-- per-visitor dedupe); counters are capped at 1,000,000. Depends on 202611290040 (coach_pages), 202611300078 (visitor_requests),
-- 202612141826 (coach_page_snapshots). Validated on PGlite only (tests/v4plus/page-aggregates-db.test.ts).
-- Rollback: drop trigger count_page_request on public.visitor_requests; drop function coach_private.count_page_request();
-- drop function public.record_page_event(text,text,text); drop table public.coach_page_daily_stats. No other data is touched.
begin;

create table public.coach_page_daily_stats (
  user_id uuid not null references public.coach_pages(user_id) on delete cascade,
  day date not null,
  views integer not null default 0 check (views between 0 and 1000000),
  requests integer not null default 0 check (requests between 0 and 1000000),
  questions jsonb not null default '{}'::jsonb check (jsonb_typeof(questions) = 'object'),
  updated_at timestamptz not null default now(),
  primary key (user_id, day));
alter table public.coach_page_daily_stats enable row level security;
revoke all on public.coach_page_daily_stats from public, anon, authenticated;
grant select on public.coach_page_daily_stats to authenticated;
create policy own_only on public.coach_page_daily_stats for select to authenticated using (coach_private.caller_email_verified() and user_id = auth.uid());

create function coach_private.page_stats_today() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Kolkata')::date;
$$;

create function public.record_page_event(p_token text, p_kind text, p_question text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare owner uuid; d date := coach_private.page_stats_today(); k text; qs jsonb;
begin
  if p_kind is null or p_kind not in ('view', 'question') then return; end if;
  select c.user_id into owner
  from public.coach_pages c join public.coach_page_snapshots s using (user_id) join public.provider_profiles pp using (user_id)
  where c.status = 'shared' and pp.status = 'verified' and p_token is not null and length(p_token) = 64 and c.token = p_token;
  if owner is null then return; end if;
  insert into public.coach_page_daily_stats(user_id, day) values (owner, d) on conflict (user_id, day) do nothing;
  select questions into qs from public.coach_page_daily_stats where user_id = owner and day = d for update;
  if p_kind = 'view' then
    update public.coach_page_daily_stats set views = least(views + 1, 1000000), updated_at = now() where user_id = owner and day = d;
  else
    k := case when p_question ~ '^[a-z][a-z_]{0,31}$' then p_question else 'other' end;
    if k <> 'other' and not (qs ? k) and (select count(*) from jsonb_object_keys(qs) j where j <> 'other') >= 11 then k := 'other'; end if;
    update public.coach_page_daily_stats
      set questions = jsonb_set(questions, array[k], to_jsonb(least(coalesce((questions ->> k)::integer, 0) + 1, 1000000))), updated_at = now()
      where user_id = owner and day = d;
  end if;
end $$;
revoke all on function public.record_page_event(text, text, text) from public;
grant execute on function public.record_page_event(text, text, text) to anon, authenticated;

create function coach_private.count_page_request() returns trigger language plpgsql security definer set search_path = '' as $$
declare d date := coach_private.page_stats_today();
begin
  if exists (select 1 from public.coach_pages where user_id = new.coach_user_id) then
    insert into public.coach_page_daily_stats(user_id, day, requests) values (new.coach_user_id, d, 1)
    on conflict (user_id, day) do update set requests = least(public.coach_page_daily_stats.requests + 1, 1000000), updated_at = now();
  end if;
  return null;
end $$;
revoke all on function coach_private.count_page_request() from public;
create trigger count_page_request after insert on public.visitor_requests for each row execute function coach_private.count_page_request();

commit;
