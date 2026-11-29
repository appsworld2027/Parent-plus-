-- CANDIDATE ONLY (security review M1, M2, M3, L2). Validated on a disposable in-memory database
-- (tests/security-hardening-candidate.test.ts); NOT applied to any hosted project. Apply AFTER
-- 202611270026_class_announcements.sql and 202611280030_web_push.sql. Replaces function bodies only; no data is changed.

-- M1: one eligibility rule for every parent-facing read, aligned with the attendance read:
-- approved link + guardian email still verified for the signed-in parent + family owner + student not archived.
create or replace function coach_private.parent_link_ok(who uuid, target_academy uuid, target_student uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select who is not null and exists (
    select 1 from public.parent_coach_links l
      join public.parent_families f on f.id = l.family_id and f.owner_id = who
      join public.students s on s.id = l.student_id and s.academy_id = l.academy_id and s.archived_at is null
     where l.academy_id = target_academy and l.student_id = target_student and l.parent_user_id = who
       and l.active and l.coach_approved_at is not null
       and l.guardian_email = coach_private.verified_guardian_email(who))
$$;
revoke all on function coach_private.parent_link_ok(uuid, uuid, uuid) from public, anon, authenticated;

create or replace function public.send_parent_signal(target_session uuid, target_student uuid, signal text)
returns void language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if signal is null or signal not in ('running_late','missing_today','dropped_off') then raise exception 'Unknown signal' using errcode = '22023'; end if;
  select cs.id, cs.academy_id into s from public.class_sessions cs
    join public.batches b on b.id = cs.batch_id and b.academy_id = cs.academy_id and b.archived_at is null
    join public.enrolments e on e.batch_id = cs.batch_id and e.academy_id = cs.academy_id and e.student_id = target_student
   where cs.id = target_session and cs.status = 'scheduled'
     and coach_private.parent_link_ok(auth.uid(), cs.academy_id, target_student)
     and e.starts_on <= (now() at time zone 'Asia/Kolkata')::date and (e.ends_on is null or e.ends_on >= (now() at time zone 'Asia/Kolkata')::date)
     and (cs.starts_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date
     -- L2: not after the class has ended.
     and now() < cs.ends_at;
  if s.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  insert into public.parent_signals(academy_id, session_id, student_id, parent_user_id, kind)
    values (s.academy_id, target_session, target_student, auth.uid(), signal)
  on conflict (session_id, student_id) do update set kind = excluded.kind, changed_at = now()
    where public.parent_signals.parent_user_id = auth.uid();
end $$;

create or replace function public.get_parent_today_signals()
returns table(session_id uuid, student_id uuid, child_id uuid, batch_name text, starts_at timestamptz, kind text, changed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select distinct on (cs.id, l.student_id) cs.id, l.student_id, l.child_id, b.name, cs.starts_at, ps.kind, ps.changed_at
    from public.parent_coach_links l
    join public.enrolments e on e.academy_id = l.academy_id and e.student_id = l.student_id
    join public.class_sessions cs on cs.batch_id = e.batch_id and cs.academy_id = e.academy_id
    join public.batches b on b.id = cs.batch_id and b.academy_id = cs.academy_id and b.archived_at is null
    left join public.parent_signals ps on ps.session_id = cs.id and ps.student_id = l.student_id
   where l.parent_user_id = auth.uid() and coach_private.parent_link_ok(auth.uid(), l.academy_id, l.student_id)
     and cs.status = 'scheduled'
     and e.starts_on <= (now() at time zone 'Asia/Kolkata')::date and (e.ends_on is null or e.ends_on >= (now() at time zone 'Asia/Kolkata')::date)
     and (cs.starts_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date
   order by cs.id, l.student_id, cs.starts_at
$$;

-- Announcements: only while enrolled, and never ones posted before the child joined.
create or replace function public.get_parent_announcements()
returns table(id uuid, child_id uuid, batch_name text, body text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select distinct on (a.id, l.child_id) a.id, l.child_id, b.name, a.body, a.created_at
    from public.parent_coach_links l
    join public.enrolments e on e.academy_id = l.academy_id and e.student_id = l.student_id
    join public.batch_announcements a on a.batch_id = e.batch_id and a.academy_id = e.academy_id
    join public.batches b on b.id = a.batch_id and b.academy_id = a.academy_id and b.archived_at is null
   where l.parent_user_id = auth.uid() and coach_private.parent_link_ok(auth.uid(), l.academy_id, l.student_id)
     and a.created_at > now() - interval '7 days'
     and (a.created_at at time zone 'Asia/Kolkata')::date >= e.starts_on and (e.ends_on is null or (a.created_at at time zone 'Asia/Kolkata')::date <= e.ends_on)
   order by a.id, l.child_id
$$;

create or replace function public.push_targets(target_batch uuid)
returns table(endpoint text, p256dh text, auth text) language sql stable security definer set search_path = '' as $$
  select distinct s.endpoint, s.p256dh, s.auth
    from public.batches b
    join public.enrolments e on e.academy_id = b.academy_id and e.batch_id = b.id
      and e.starts_on <= (now() at time zone 'Asia/Kolkata')::date and (e.ends_on is null or e.ends_on >= (now() at time zone 'Asia/Kolkata')::date)
    join public.parent_coach_links l on l.academy_id = e.academy_id and l.student_id = e.student_id
    join public.push_subscriptions s on s.user_id = l.parent_user_id
   where b.id = target_batch and b.archived_at is null
     and coach_private.parent_link_ok(l.parent_user_id, l.academy_id, l.student_id)
$$;

-- M2 (+L1): only the named browser push services, endpoint path length capped, subscriptions per parent capped,
-- and an endpoint already registered to another account cannot be taken over.
create or replace function public.save_push_subscription(push_endpoint text, push_p256dh text, push_auth text)
returns void language plpgsql security definer set search_path = '' as $$
declare owner uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if push_endpoint !~* '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/[A-Za-z0-9._~:/?#@!$&''()*+,;=%-]+$' or char_length(push_endpoint) > 700 then
    raise exception 'Unsupported push service' using errcode = '22023';
  end if;
  if push_p256dh !~ '^[A-Za-z0-9_-]{80,100}={0,2}$' or push_auth !~ '^[A-Za-z0-9_-]{16,40}={0,2}$' then
    raise exception 'Invalid push keys' using errcode = '22023';
  end if;
  select user_id into owner from public.push_subscriptions where endpoint = push_endpoint;
  if owner is not null and owner <> auth.uid() then raise exception 'Not available' using errcode = '42501'; end if;
  if owner is null and (select count(*) from public.push_subscriptions where user_id = auth.uid()) >= 10 then
    raise exception 'Too many devices' using errcode = '54000';
  end if;
  insert into public.push_subscriptions(user_id, endpoint, p256dh, auth) values (auth.uid(), push_endpoint, push_p256dh, push_auth)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth where public.push_subscriptions.user_id = auth.uid();
end $$;

-- M3: audit log + rate limit for coach broadcasts (announcements and pushes). Per batch and kind: at most
-- 10 per hour and 30 per day. The log is readable by the owning coach only.
create table if not exists public.broadcast_log (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  batch_id uuid not null,
  coach_id uuid not null references auth.users(id),
  kind text not null check (kind in ('announcement','push')),
  created_at timestamptz not null default now(),
  foreign key (batch_id, academy_id) references public.batches(id, academy_id)
);
create index if not exists broadcast_log_batch_idx on public.broadcast_log(batch_id, kind, created_at desc);
alter table public.broadcast_log enable row level security;
revoke all on public.broadcast_log from public, anon, authenticated;
grant select on public.broadcast_log to authenticated;
drop policy if exists broadcast_log_read on public.broadcast_log;
create policy broadcast_log_read on public.broadcast_log for select to authenticated using (coach_private.owns_academy(academy_id));

create or replace function coach_private.claim_broadcast(target_batch uuid, broadcast_kind text)
returns void language plpgsql security definer set search_path = '' as $$
declare b record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and coach_private.owns_academy(academy_id);
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(target_batch::text || broadcast_kind, 0));
  if (select count(*) from public.broadcast_log where batch_id = b.id and kind = broadcast_kind and created_at > now() - interval '1 hour') >= 10
     or (select count(*) from public.broadcast_log where batch_id = b.id and kind = broadcast_kind and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Too many messages to this batch. Try again later.' using errcode = '54000';
  end if;
  insert into public.broadcast_log(academy_id, batch_id, coach_id, kind) values (b.academy_id, b.id, auth.uid(), broadcast_kind);
end $$;
revoke all on function coach_private.claim_broadcast(uuid, text) from public, anon, authenticated;

create or replace function public.claim_push_broadcast(target_batch uuid) returns void
language sql security definer set search_path = '' as $$ select coach_private.claim_broadcast(target_batch, 'push') $$;
revoke all on function public.claim_push_broadcast(uuid) from public, anon;
grant execute on function public.claim_push_broadcast(uuid) to authenticated;

create or replace function public.post_batch_announcement(target_batch uuid, message text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare b record; clean text := btrim(coalesce(message, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and coach_private.owns_academy(academy_id);
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(clean) not between 1 and 500 then raise exception 'Message must be 1 to 500 characters' using errcode = '22023'; end if;
  perform coach_private.claim_broadcast(b.id, 'announcement');
  insert into public.batch_announcements(academy_id, batch_id, body, created_by) values (b.academy_id, b.id, clean, auth.uid()) returning id into new_id;
  return new_id;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Second review (Part B). Apply AFTER 202611290034_teaching_path.sql and 202611290040_coach_page.sql.
-- B-M1: get_parent_teaching_paths skipped the shared parent rule (approval, verified guardian email, family owner,
-- student not archived). Same rule as every other parent read, and IST dates for enrolment bounds (A-L4).
create or replace function public.get_parent_teaching_paths()
returns table(batch_id uuid, child_id uuid, batch_name text, version integer, stages jsonb, approved_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select distinct on (p.batch_id, l.child_id) p.batch_id, l.child_id, b.name, p.version, p.stages, p.created_at
    from public.parent_coach_links l
    join public.enrolments e on e.academy_id = l.academy_id and e.student_id = l.student_id
    join public.batch_teaching_paths p on p.batch_id = e.batch_id and p.academy_id = e.academy_id
    join public.batches b on b.id = p.batch_id and b.academy_id = p.academy_id
   where l.parent_user_id = auth.uid() and coach_private.parent_link_ok(auth.uid(), l.academy_id, l.student_id) and b.archived_at is null
     and (e.starts_on is null or e.starts_on <= (now() at time zone 'Asia/Kolkata')::date)
     and (e.ends_on is null or e.ends_on >= (now() at time zone 'Asia/Kolkata')::date)
   order by p.batch_id, l.child_id, p.version desc
$$;

-- B-M2: the public coach page must not carry contact details. The existing rule skipped age_group and area for the
-- @ and phone checks, only knew ASCII digits and only space/hyphen separators. Applies to ALL five text fields. (Digit/phone screening stays in page_text_ok; see 060/061.)
-- Screening aid, not a guarantee (words like "DM me" cannot be detected). NOT VALID: checks every new or changed row.
alter table public.coach_pages drop constraint if exists coach_pages_no_contact_all;
alter table public.coach_pages add constraint coach_pages_no_contact_all check (
  (activity || ' ' || about || ' ' || age_group || ' ' || area || ' ' || price_note) !~ '@'
  and (activity || ' ' || about || ' ' || age_group || ' ' || area || ' ' || price_note) !~* '(https?:|www\.|wa\.me|\.com|\.in\y|\.org|t\.me|instagram|whatsapp)'
  -- Phone numbers and street addresses are screened by coach_private.page_text_ok (constraint coach_pages_no_contact); a blunt digit-run rule here blocked honest text like 'Ages 10 - 15 years'.
) not valid;
