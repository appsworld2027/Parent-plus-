-- CANDIDATE (Coach Plus parent messages, remediation DEF-B2/B3/B4/B12). Additive and replace-only: NOT applied to any hosted database.
-- Needs, in order: 202611270022 (verified email), 202611290034 (end_enrolment), 202611300074 (parent messages), 202612010001 (support queue).
-- Rollback notes are at the end of this file.

-- 1. Who may READ a thread. Parents must still be connected (DEF-B12); the coach reads history even after the link ends (MS-04).
create or replace function coach_private.message_read_side(target_link uuid) returns text language sql stable security definer set search_path = '' as $$
  select case when coach_private.owns_academy(l.academy_id) then 'coach'
              when l.active and l.parent_user_id = auth.uid() and coach_private.owns_family(l.family_id) then 'parent' end
  from public.parent_coach_links l where l.id = target_link
$$;
revoke all on function coach_private.message_read_side(uuid) from public, anon;
grant execute on function coach_private.message_read_side(uuid) to authenticated;

drop policy if exists family_messages_read on public.family_messages;
create policy family_messages_read on public.family_messages for select to authenticated using (coach_private.message_read_side(link_id) is not null);
drop policy if exists family_thread_states_read on public.family_thread_states;
create policy family_thread_states_read on public.family_thread_states for select to authenticated using (coach_private.message_read_side(link_id) is not null);

-- 2. Messaging ends with the enrolment (DEF-B4). Closed only when the child HAS enrolments and none is current or future (or the student is archived)
--    (academy time zone). A child never enrolled stays messageable, so existing connect-then-enrol flows keep working.
create or replace function coach_private.message_open(target_link uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select l.active and (
      not exists (select 1 from public.enrolments e where e.academy_id = l.academy_id and e.student_id = l.student_id)
      or exists (select 1 from public.enrolments e where e.academy_id = l.academy_id and e.student_id = l.student_id
        and (e.ends_on is null or e.ends_on >= (pg_catalog.now() at time zone a.timezone)::date)))
      and st.archived_at is null
    from public.parent_coach_links l join public.academies a on a.id = l.academy_id
    join public.students st on st.id = l.student_id and st.academy_id = l.academy_id where l.id = target_link), false)
$$;
revoke all on function coach_private.message_open(uuid) from public, anon;
grant execute on function coach_private.message_open(uuid) to authenticated;

create or replace function public.send_family_message(target_link uuid, body_in text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare side text; l record; b text := btrim(coalesce(body_in, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  side := coach_private.message_side(target_link); if side is null then raise exception 'Not available' using errcode = '42501'; end if;
  select id, academy_id, active into l from public.parent_coach_links where id = target_link for update;
  if not l.active then raise exception 'This connection has ended' using errcode = '22023'; end if;
  if not coach_private.message_open(l.id) then raise exception 'Messaging has ended for this child' using errcode = '22023'; end if;
  if exists (select 1 from public.family_thread_states where link_id = l.id) then raise exception 'This conversation is blocked' using errcode = '22023'; end if;
  if char_length(b) not between 1 and 1000 then raise exception 'Message must be 1 to 1000 characters' using errcode = '22023'; end if;
  if (select count(*) from public.family_messages where link_id = l.id and sender = side and created_at > now() - interval '1 hour') >= 60 then raise exception 'Too many messages this hour' using errcode = '22023'; end if;
  insert into public.family_messages(link_id, academy_id, sender, sender_user, body) values (l.id, l.academy_id, side, auth.uid(), b) returning id into new_id;
  return new_id;
end $$;
revoke all on function public.send_family_message(uuid,text) from public, anon;
grant execute on function public.send_family_message(uuid,text) to authenticated;

-- 3. Unread state per thread per side (DEF-B3). Written only through mark_family_thread_read.
create table if not exists public.family_thread_reads (
  link_id uuid not null references public.parent_coach_links(id),
  side text not null check (side in ('coach','parent')),
  last_read_at timestamptz not null default now(),
  primary key (link_id, side)
);
alter table public.family_thread_reads enable row level security;
revoke all on public.family_thread_reads from public, anon, authenticated;

create or replace function public.mark_family_thread_read(target_link uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare who text;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  who := coach_private.message_read_side(target_link); if who is null then raise exception 'Not available' using errcode = '42501'; end if;
  insert into public.family_thread_reads(link_id, side, last_read_at) values (target_link, who, pg_catalog.clock_timestamp())
    on conflict (link_id, side) do update set last_read_at = excluded.last_read_at;
  return true;
end $$;
revoke all on function public.mark_family_thread_read(uuid) from public, anon;
grant execute on function public.mark_family_thread_read(uuid) to authenticated;

-- One row per thread the caller can read: unread count, newest message (140 characters), and whether messaging is still open.
create or replace function public.list_message_inbox()
returns table (link_id uuid, student_id uuid, student_name text, side text, last_sender text, last_body text, last_at timestamptz, unread_count bigint, thread_open boolean)
language sql stable security definer set search_path = '' as $$
  select t.id, t.student_id, t.student_name, t.side, m.sender, left(m.body, 140), m.created_at,
         (select count(*) from public.family_messages x where x.link_id = t.id and x.sender <> t.side
            and x.created_at > coalesce((select r.last_read_at from public.family_thread_reads r where r.link_id = t.id and r.side = t.side), '-infinity'::timestamptz)),
         coach_private.message_open(t.id)
  from (
    select l.id, l.student_id, s.name as student_name,
           case when coach_private.owns_academy(l.academy_id) then 'coach' else 'parent' end as side
    from public.parent_coach_links l join public.students s on s.id = l.student_id and s.academy_id = l.academy_id
    where auth.uid() is not null and (coach_private.owns_academy(l.academy_id)
       or (l.active and l.parent_user_id = auth.uid() and coach_private.owns_family(l.family_id)))
  ) t
  left join lateral (select f.sender, f.body, f.created_at from public.family_messages f where f.link_id = t.id order by f.created_at desc, f.id desc limit 1) m on true
  order by m.created_at desc nulls last, t.id
  limit 100
$$;
revoke all on function public.list_message_inbox() from public, anon;
grant execute on function public.list_message_inbox() to authenticated;

-- 4. Reports: duplicate-safe submission with a receipt (MS-10, 13, 14). Parent reports reach the independent support queue
--    (202612010001); academy staff cannot read them. A disconnected parent may still report.
alter table public.family_thread_reports add column if not exists request_key uuid;
create unique index if not exists family_thread_reports_request_key on public.family_thread_reports(reporter_user, request_key) where request_key is not null;

create or replace function public.submit_family_thread_report(target_link uuid, reason_in text, request_key_in uuid)
returns table (reference text, created_at timestamptz, duplicate boolean)
language plpgsql security definer set search_path = '' as $$
declare side text; r text := btrim(coalesce(reason_in, '')); rep public.family_thread_reports;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if request_key_in is null then raise exception 'A request key is required' using errcode = '22023'; end if;
  side := coach_private.message_side(target_link); if side is null then raise exception 'Not available' using errcode = '42501'; end if;
  select * into rep from public.family_thread_reports x where x.reporter_user = auth.uid() and x.request_key = request_key_in;
  if rep.id is not null then
    if rep.link_id <> target_link then raise exception 'Not available' using errcode = '42501'; end if;
    return query select 'PP-' || upper(substr(replace(rep.id::text, '-', ''), 1, 8)), rep.created_at, true; return;
  end if;
  if char_length(r) not between 1 and 300 then raise exception 'Reason must be 1 to 300 characters' using errcode = '22023'; end if;
  if (select count(*) from public.family_thread_reports x where x.link_id = target_link and x.reporter = side and x.created_at > now() - interval '1 hour') >= 10 then raise exception 'Too many reports this hour' using errcode = '22023'; end if;
  insert into public.family_thread_reports(link_id, reporter, reporter_user, reason, request_key) values (target_link, side, auth.uid(), r, request_key_in)
    on conflict (reporter_user, request_key) where request_key is not null do nothing returning * into rep;
  if rep.id is null then
    select * into rep from public.family_thread_reports x where x.reporter_user = auth.uid() and x.request_key = request_key_in;
    return query select 'PP-' || upper(substr(replace(rep.id::text, '-', ''), 1, 8)), rep.created_at, true; return;
  end if;
  return query select 'PP-' || upper(substr(replace(rep.id::text, '-', ''), 1, 8)), rep.created_at, false;
end $$;
revoke all on function public.submit_family_thread_report(uuid,text,uuid) from public, anon;
grant execute on function public.submit_family_thread_report(uuid,text,uuid) to authenticated;


-- ROLLBACK NOTES (manual, only if needed; nothing is deleted by this file):
--  * restore policies: create policy family_messages_read ... using (coach_private.message_side(link_id) is not null); same for family_thread_states_read.
--  * restore send_family_message from 202611300074 (drops the message_open check).
--  * drop function public.submit_family_thread_report(uuid,text,uuid), public.list_message_inbox(), public.mark_family_thread_read(uuid);
--    drop function coach_private.message_open(uuid), coach_private.message_read_side(uuid);
--  * request_key column, its index and public.family_thread_reads may stay (harmless) or be dropped after confirming no data is needed.
