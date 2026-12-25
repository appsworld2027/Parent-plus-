-- CANDIDATE, NOT APPLIED. Coach Plus V6.4 (V6-R-57; P313, 25 Dec 2026). When, and by which way, each class was set up.
-- docs/product/coach-v6/07-V6.4-CHANGES.md section 4.1. Until now only one word about the last way was kept, without a date (v6_week_came; it stays, the coach type uses it).
-- class_setups: one row per setup and way: who, voice, photo, text or manual, how many classes and weekly sittings, and the server's own time. class_setup_items: which classes it made: class, weekday (0 Monday to 6 Sunday), start.
--   A class, weekday and start stands there once: the first setup keeps it. No row means "before this change"; nothing is filled in afterwards. No name, word, recording or picture has a place in either table.
-- record_class_setup is the only way to write. The owner of the academy only (owns_academy: the rule for adding classes). It answers {classes, sessions}: what this record holds.
--   The same id again changes nothing and gets the same answer. The same id from another person or academy, a class of another academy and an academy that is not the caller's are all refused with the same words (42501).
--   A weekday and start at which the class has no session, in the academy's own time, is left out (a class that failed to save must not stand in the record), and so is one an earlier setup holds. When nothing is left, no row is written.
--   Anything but a list of 1 to 210 {batch, day, start} is 22023. Calls for one academy wait for each other, so two at once cannot both take a class, nor both be the first with an id.
-- A class that was there before: the app sends only the sittings its own save made. As a second guard, lines of one record whose classes were first written more than an hour before the newest of them are left out and not counted.
--   Compared are only the database's own times (class_sessions.created_at, never changed later) with each other, never with the clock: a record that arrives days late is whole, and weeks added in between do not matter.
--   With three dates or more the second oldest counts, so one old date moved to that weekday and hour does not make a new class an old one.
--   Known limit: when every class in a record is old, this looks the same as a late record, so it is taken; then only the app's own rule stands. The date of the record is when it arrived, not when the coach saved.
-- Two classes made one (merge_batches): the old class is archived with merged_into and keeps its sessions; its lines stay on it, so both can still be traced. A class, academy or person that is removed takes its rows along: these tables never hold a removal back.
-- Additive: two new tables, one new function; no existing table, row, policy or function changes. Re-runnable. After 202612070500 and 202612070510 (both applied on parentplus-dev). Before or after the app: without it the app keeps the record on the device and sends it later.
-- Read back: relrowsecurity is true for both tables; has_table_privilege('authenticated', each, 'insert, update, delete') is false; has_function_privilege('anon', 'public.record_class_setup(uuid,uuid,text,jsonb)', 'execute') is false, 'authenticated' true.
-- ROLLBACK: drop function public.record_class_setup(uuid,uuid,text,jsonb); drop table public.class_setup_items; drop table public.class_setups; (what was recorded is lost with them, the classes stay)
create table if not exists public.class_setups (
  id uuid primary key,
  academy_id uuid not null references public.academies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  way text not null check (way in ('voice', 'photo', 'text', 'manual')),
  classes smallint not null check (classes between 1 and 210),
  sessions smallint not null check (sessions between classes and 210),
  created_at timestamptz not null default now(),
  unique (id, academy_id)
);
create index if not exists class_setups_academy_at on public.class_setups(academy_id, created_at);
create index if not exists class_setups_user on public.class_setups(user_id);

create table if not exists public.class_setup_items (
  setup_id uuid not null,
  academy_id uuid not null,
  batch_id uuid not null,
  day smallint not null check (day between 0 and 6),
  starts time not null,
  primary key (batch_id, day, starts),
  foreign key (setup_id, academy_id) references public.class_setups(id, academy_id) on delete cascade,
  foreign key (batch_id, academy_id) references public.batches(id, academy_id) on delete cascade
);
create index if not exists class_setup_items_setup on public.class_setup_items(setup_id, academy_id);
create index if not exists class_setup_items_batch on public.class_setup_items(academy_id, batch_id);

-- The caller's academies are worked out once for a whole read, and the index on academy_id serves it.
alter table public.class_setups enable row level security;
alter table public.class_setup_items enable row level security;
revoke all on public.class_setups, public.class_setup_items from public, anon, authenticated, service_role;
grant select on public.class_setups, public.class_setup_items to authenticated, service_role;
drop policy if exists class_setups_read on public.class_setups;
create policy class_setups_read on public.class_setups for select to authenticated
  using (academy_id = any(array(select coach_private.owned_academy_ids() union select coach_private.staff_admin_academy_ids())));
drop policy if exists class_setup_items_read on public.class_setup_items;
create policy class_setup_items_read on public.class_setup_items for select to authenticated
  using (academy_id = any(array(select coach_private.owned_academy_ids() union select coach_private.staff_admin_academy_ids())));

create or replace function public.record_class_setup(p_id uuid, p_academy uuid, p_way text, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid(); had public.class_setups; zone text; line jsonb; n_classes integer; n_sessions integer;
  batches uuid[] := '{}'; days smallint[] := '{}'; hours time[] := '{}';
begin
  if me is null or not coalesce(coach_private.owns_academy(p_academy), false) then raise exception 'Not available' using errcode = '42501'; end if;
  if p_id is null or p_way is null or p_way not in ('voice', 'photo', 'text', 'manual') or p_items is null or pg_catalog.jsonb_typeof(p_items) <> 'array'
    or pg_catalog.jsonb_array_length(p_items) not between 1 and 210 then raise exception 'Unknown setup' using errcode = '22023'; end if;
  -- Every line is looked at before it is turned into an id, a number or a time: nothing malformed reaches a cast.
  for line in select e from pg_catalog.jsonb_array_elements(p_items) e loop
    if pg_catalog.jsonb_typeof(line) <> 'object' or line - array['batch', 'day', 'start'] <> '{}'::jsonb
      or pg_catalog.jsonb_typeof(line -> 'batch') is distinct from 'string' or pg_catalog.jsonb_typeof(line -> 'day') is distinct from 'number' or pg_catalog.jsonb_typeof(line -> 'start') is distinct from 'string'
      or line ->> 'batch' !~* '\A[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\Z' or line ->> 'day' !~ '\A[0-6]\Z' or line ->> 'start' !~ '\A([01][0-9]|2[0-3]):[0-5][0-9]\Z'
    then raise exception 'Unknown setup' using errcode = '22023'; end if;
    batches := batches || (line ->> 'batch')::uuid; days := days || (line ->> 'day')::smallint; hours := hours || (line ->> 'start')::time;
  end loop;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_academy::text, 202612254000));
  select * into had from public.class_setups s where s.id = p_id;
  if found then
    if had.user_id <> me or had.academy_id <> p_academy then raise exception 'Not available' using errcode = '42501'; end if;
    return pg_catalog.jsonb_build_object('classes', had.classes, 'sessions', had.sessions);
  end if;
  if exists (select 1 from pg_catalog.unnest(batches) x(id) where not exists (select 1 from public.batches b where b.id = x.id and b.academy_id = p_academy)) then
    raise exception 'Not available' using errcode = '42501'; end if;
  select a.timezone into zone from public.academies a where a.id = p_academy;
  -- What is new: said, there as a class in the academy's own time, made in the same hour as the newest class of this record (see "A class that was there before"), and in no earlier setup.
  select pg_catalog.array_agg(w.b), pg_catalog.array_agg(w.d), pg_catalog.array_agg(w.h), count(*), count(distinct (w.b, w.h)) into batches, days, hours, n_sessions, n_classes
  from (
    select x.b, x.d, x.h, m.made, max(m.made) over () newest
    from (select distinct r.b, r.d, r.h from rows from (pg_catalog.unnest(batches), pg_catalog.unnest(days), pg_catalog.unnest(hours)) r(b, d, h)) x
    join (
      select t.b, t.d, t.h, (pg_catalog.array_agg(t.created_at order by t.created_at))[case when count(*) > 2 then 2 else 1 end] made
      from (select s.batch_id b, (extract(isodow from s.starts_at at time zone zone) - 1)::smallint d, (s.starts_at at time zone zone)::time h, s.created_at
        from public.class_sessions s where s.academy_id = p_academy and s.batch_id = any(batches)) t
      group by t.b, t.d, t.h
    ) m on m.b = x.b and m.d = x.d and m.h = x.h
  ) w
  where w.made > w.newest - interval '1 hour'
    and not exists (select 1 from public.class_setup_items i where i.batch_id = w.b and i.day = w.d and i.starts = w.h);
  if n_sessions = 0 then return pg_catalog.jsonb_build_object('classes', 0, 'sessions', 0); end if;
  insert into public.class_setups(id, academy_id, user_id, way, classes, sessions) values (p_id, p_academy, me, p_way, n_classes, n_sessions) on conflict (id) do nothing;
  if not found then raise exception 'Not available' using errcode = '42501'; end if; -- another academy took this id in the same moment
  insert into public.class_setup_items(setup_id, academy_id, batch_id, day, starts) select p_id, p_academy, w.b, w.d, w.h from rows from (pg_catalog.unnest(batches), pg_catalog.unnest(days), pg_catalog.unnest(hours)) w(b, d, h);
  return pg_catalog.jsonb_build_object('classes', n_classes, 'sessions', n_sessions);
end $$;
revoke all on function public.record_class_setup(uuid, uuid, text, jsonb) from public, anon, service_role;
grant execute on function public.record_class_setup(uuid, uuid, text, jsonb) to authenticated;
notify pgrst, 'reload schema';
