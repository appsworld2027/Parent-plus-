-- CANDIDATE ONLY (V4 S-39, lane L4). Apply AFTER 202611270026_class_announcements.sql. Additive. Validated on a disposable database only; NOT applied to hosted.
-- Adds: send-once idempotency key, per-child delivery rows (queued/sent/failed/read), audience preview (count + unconnected children, coach only),
-- failed-only retry. The in-app inbox row (batch_announcements) is always created first; push state never decides whether the parent can read it.
alter table public.batch_announcements add column if not exists request_key uuid;
create unique index if not exists batch_announcements_request_key_uq on public.batch_announcements(created_by, request_key) where request_key is not null;

create table if not exists public.announcement_deliveries (
  announcement_id uuid not null references public.batch_announcements(id) on delete cascade,
  academy_id uuid not null references public.academies(id),
  student_id uuid not null,
  state text not null default 'queued' check (state in ('queued','sent','failed','read')),
  attempts int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (announcement_id, student_id)
);
alter table public.announcement_deliveries enable row level security;
revoke all on public.announcement_deliveries from public, anon, authenticated;
grant select on public.announcement_deliveries to authenticated;
drop policy if exists announcement_deliveries_read on public.announcement_deliveries;
create policy announcement_deliveries_read on public.announcement_deliveries for select to authenticated using (coach_private.owns_academy(academy_id));

-- Coach only: how many families will be told and which children have no connected parent. Names go to the owning coach, nobody else.
create or replace function public.announcement_audience(target_batch uuid)
returns table(student_id uuid, student_name text, connected boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not exists (select 1 from public.batches b where b.id = target_batch and b.archived_at is null and coach_private.owns_academy(b.academy_id)) then
    raise exception 'Not available' using errcode = '42501'; end if;
  return query select s.id, s.name, exists (select 1 from public.parent_coach_links l where l.academy_id = e.academy_id and l.student_id = s.id and l.active)
    from public.enrolments e join public.students s on s.id = e.student_id and s.academy_id = e.academy_id
   where e.batch_id = target_batch and s.archived_at is null order by s.name;
end $$;

-- Send once: the same request_key from the same coach returns the same announcement and creates no second set of rows.
create or replace function public.send_batch_announcement(target_batch uuid, message text, key_in uuid)
returns table(announcement_id uuid, duplicate boolean, recipients int)
language plpgsql security definer set search_path = '' as $$
declare b record; clean text := btrim(coalesce(message, '')); aid uuid; dup boolean := false;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if key_in is null then raise exception 'Request key required' using errcode = '22023'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and coach_private.owns_academy(academy_id);
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(clean) not between 1 and 500 or clean ~ '\{[^{}]*\}' then raise exception 'Message must be 1 to 500 characters with no {placeholder}' using errcode = '22023'; end if;
  select a.id into aid from public.batch_announcements a where a.created_by = auth.uid() and a.request_key = key_in;
  if aid is not null then dup := true;
  else
    insert into public.batch_announcements(academy_id, batch_id, body, created_by, request_key) values (b.academy_id, b.id, clean, auth.uid(), key_in)
      on conflict (created_by, request_key) where request_key is not null do nothing returning id into aid;
    if aid is null then select a.id into aid from public.batch_announcements a where a.created_by = auth.uid() and a.request_key = key_in; dup := true;
    else
      insert into public.announcement_deliveries(announcement_id, academy_id, student_id)
        select aid, b.academy_id, e.student_id from public.enrolments e
         where e.batch_id = b.id and e.academy_id = b.academy_id
           and exists (select 1 from public.parent_coach_links l where l.academy_id = e.academy_id and l.student_id = e.student_id and l.active)
        on conflict do nothing;
    end if;
  end if;
  return query select aid, dup, (select count(*)::int from public.announcement_deliveries d where d.announcement_id = aid);
end $$;

-- The push worker (or the coach app reporting the push result) records one child's outcome. A 'sent' or 'read' row never goes backwards.
create or replace function public.record_announcement_delivery(announcement uuid, student uuid, new_state text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if new_state not in ('sent','failed','read') then raise exception 'Bad state' using errcode = '22023'; end if;
  update public.announcement_deliveries d set state = new_state, attempts = d.attempts + 1, updated_at = now()
   where d.announcement_id = announcement and d.student_id = student and coach_private.owns_academy(d.academy_id)
     and (d.state in ('queued','failed') or (d.state = 'sent' and new_state = 'read'));
  if not found then raise exception 'Not available' using errcode = '42501'; end if;
end $$;

-- Retry: only failed rows go back to queued; sent and read rows are never touched. Returns how many were re-queued.
create or replace function public.retry_failed_announcement(announcement uuid)
returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not exists (select 1 from public.batch_announcements a where a.id = announcement and coach_private.owns_academy(a.academy_id)) then raise exception 'Not available' using errcode = '42501'; end if;
  update public.announcement_deliveries d set state = 'queued', updated_at = now() where d.announcement_id = announcement and d.state = 'failed';
  get diagnostics n = row_count; return n;
end $$;

revoke all on function public.announcement_audience(uuid), public.send_batch_announcement(uuid,text,uuid), public.record_announcement_delivery(uuid,uuid,text), public.retry_failed_announcement(uuid) from public, anon;
grant execute on function public.announcement_audience(uuid), public.send_batch_announcement(uuid,text,uuid), public.record_announcement_delivery(uuid,uuid,text), public.retry_failed_announcement(uuid) to authenticated;
