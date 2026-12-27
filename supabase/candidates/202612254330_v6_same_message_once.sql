-- CANDIDATE, NOT APPLIED. Coach Plus V6, messages to a class (QA-DEF-6207). After 202612231980; before or after 202612252200 and the app.
-- Two phones that send a class the same words at the same moment stored two messages, and families read it twice: each opened sheet has a key of its own.
-- send_batch_announcement: the same words to the same class within a minute, from anybody of the academy who may write to it, are one message. The second phone gets the answer of the first (its id, how many children it reached, duplicate), never an error, and uses nothing of the hourly limit.
--   A new message all the same: after a minute; when the first one reached nobody (QA-DEF-14600); when the class got other words since (cancelled, back on, cancelled again).
-- post_batch_announcement, the door of the screens before V6: it already refused the same words within a day, but looked before it waited. It now waits first; its refusal stays as it is.
-- Known limit: the key of the second phone is not kept. If that phone loses the answer and tries again after more than a minute, it is a new message.
-- Who may write, every other refusal, the name check and the limits stay. Two functions change; no table, row or grant. One statement: all or nothing. Re-runnable. Plain ASCII.
-- Rollback: only send_batch_announcement of 202612231980 and only post_batch_announcement of 202612070610.
do $file$
declare send_is text; post_is text;
begin
  select md5(p.prosrc) into send_is from pg_proc p where p.oid = to_regprocedure('public.send_batch_announcement(uuid, text, uuid)');
  select md5(p.prosrc) into post_is from pg_proc p where p.oid = to_regprocedure('public.post_batch_announcement(uuid, text)');
  if send_is is null or send_is not in ('29599dab6ec8533dcd712046814418b4', 'b35c76c20cfeace645eb99c905acdf08') then raise exception 'not as 202612231980 leaves it: send_batch_announcement'; end if;
  if post_is is null or post_is not in ('b321e0fe35c9a39008f8f57f62bd5224', '960067ee8d8ea409a0dfa5635148c137') then raise exception 'not as 202612070610 leaves it: post_batch_announcement'; end if;
create or replace function public.send_batch_announcement(target_batch uuid, message text, key_in uuid)
returns table(announcement_id uuid, duplicate boolean, recipients int)
language plpgsql security definer set search_path = '' as $$
declare b record; clean text := btrim(coalesce(message, '')); aid uuid; dup boolean := false;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if key_in is null then raise exception 'Request key required' using errcode = '22023'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and (coach_private.owns_academy(academy_id) or coach_private.staff_coach_can_act(academy_id, id));
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(clean) not between 1 and 500 or clean ~ '\{[^{}]*\}' then raise exception 'Message must be 1 to 500 characters with no {placeholder}' using errcode = '22023'; end if;
  -- One sender at a time for a class (the lock of claim_broadcast, taken a step earlier): whoever waited sees what the first one stored.
  perform pg_advisory_xact_lock(hashtextextended(target_batch::text || 'announcement', 0));
  select a.id into aid from public.batch_announcements a where a.created_by = auth.uid() and a.request_key = key_in;
  -- The same words from another phone within a minute: the message that is there. Not when nobody has it, and not when the class has got other words since.
  if aid is null then
    select a.id into aid from public.batch_announcements a
     where a.batch_id = b.id and a.academy_id = b.academy_id and a.body = clean and a.created_at > now() - interval '1 minute'
       and exists (select 1 from public.announcement_deliveries d where d.announcement_id = a.id)
       and not exists (select 1 from public.batch_announcements x where x.batch_id = b.id and x.body <> clean and x.created_at >= a.created_at)
     order by a.created_at, a.id limit 1;
  end if;
  if aid is not null then dup := true;
  else
    perform coach_private.claim_broadcast(b.id, 'announcement');
    insert into public.batch_announcements(academy_id, batch_id, body, created_by, request_key) values (b.academy_id, b.id, clean, auth.uid(), key_in)
      on conflict (created_by, request_key) where request_key is not null do nothing returning id into aid;
    if aid is null then select a.id into aid from public.batch_announcements a where a.created_by = auth.uid() and a.request_key = key_in; dup := true;
    else
      insert into public.announcement_deliveries(announcement_id, academy_id, student_id)
        select aid, b.academy_id, e.student_id from public.enrolments e join public.academies a on a.id = e.academy_id cross join lateral (select (now() at time zone a.timezone)::date as today) d
         where e.batch_id = b.id and e.academy_id = b.academy_id and e.starts_on <= d.today and (e.ends_on is null or e.ends_on >= d.today) and not coach_private.enrolment_paused_on(e.id, d.today)
           and exists (select 1 from public.parent_coach_links l where l.academy_id = e.academy_id and l.student_id = e.student_id and l.active)
        on conflict do nothing;
    end if;
  end if;
  return query select aid, dup, (select count(*)::int from public.announcement_deliveries d where d.announcement_id = aid);
end $$;
create or replace function public.post_batch_announcement(target_batch uuid, message text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare b record; clean text := btrim(coalesce(message, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and (coach_private.owns_academy(academy_id) or coach_private.staff_coach_can_act(academy_id, id));
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(clean) not between 1 and 500 then raise exception 'Message must be 1 to 500 characters' using errcode = '22023'; end if;
  -- One sender at a time, before the look: the second phone reads that the message was already sent.
  perform pg_advisory_xact_lock(hashtextextended(target_batch::text || 'announcement', 0));
  if exists (select 1 from public.batch_announcements x where x.batch_id = b.id and x.body = clean and x.created_at > now() - interval '24 hours') then
    raise exception 'This message was already sent to this class today' using errcode = '23505'; end if;
  if to_regprocedure('coach_private.claim_broadcast(uuid,text)') is null then
    raise exception 'Announcements are paused: the sending limit is not available' using errcode = '55000'; end if;
  perform coach_private.claim_broadcast(b.id, 'announcement');
  insert into public.batch_announcements(academy_id, batch_id, body, created_by) values (b.academy_id, b.id, clean, auth.uid()) returning id into new_id;
  return new_id;
end $$;
end $file$;
