-- CANDIDATE (P120 item 3, C9, 7 Dec 2026): a Coach-role staff member messages the families of their ASSIGNED live batches
-- (matrix capability message_parents, own batches only). NOT APPLIED. Apply AFTER 202612070600_staff_coach_attendance_writes
-- (coach_private.staff_coach_can_act), 202611290050_security_hardening (claim_broadcast), 202612051860_announcement_send_rate_limit and
-- 202612061900_announcement_post_fails_closed.
-- Rule: the owner path is unchanged; ONE added condition per function lets an active, unrevoked Coach act on an assigned, unarchived
-- batch of the same academy. The broadcast limit (10 per batch per hour, 30 per day) is shared with the owner, so a Coach cannot
-- widen it; deliveries still go only to actively linked families (push carries no child content, A8). Per-family messages
-- (send_family_message) stay owner-only: follow-up.
-- Function bodies are copied from: claim_broadcast (202611290050), post_batch_announcement (202612061900), send_batch_announcement (202612051860).
-- ROLLBACK: re-apply those three bodies from the files above.
-- Test: tests/staff-coach-writes-candidate.test.ts.

create or replace function coach_private.claim_broadcast(target_batch uuid, broadcast_kind text)
returns void language plpgsql security definer set search_path = '' as $$
declare b record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and (coach_private.owns_academy(academy_id) or coach_private.staff_coach_can_act(academy_id, id));
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(target_batch::text || broadcast_kind, 0));
  if (select count(*) from public.broadcast_log where batch_id = b.id and kind = broadcast_kind and created_at > now() - interval '1 hour') >= 10
     or (select count(*) from public.broadcast_log where batch_id = b.id and kind = broadcast_kind and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Too many messages to this batch. Try again later.' using errcode = '54000';
  end if;
  insert into public.broadcast_log(academy_id, batch_id, coach_id, kind) values (b.academy_id, b.id, auth.uid(), broadcast_kind);
end $$;
revoke all on function coach_private.claim_broadcast(uuid, text) from public, anon, authenticated;

create or replace function public.post_batch_announcement(target_batch uuid, message text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare b record; clean text := btrim(coalesce(message, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and (coach_private.owns_academy(academy_id) or coach_private.staff_coach_can_act(academy_id, id));
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(clean) not between 1 and 500 then raise exception 'Message must be 1 to 500 characters' using errcode = '22023'; end if;
  if exists (select 1 from public.batch_announcements x where x.batch_id = b.id and x.body = clean and x.created_at > now() - interval '24 hours') then
    raise exception 'This message was already sent to this class today' using errcode = '23505'; end if;
  if to_regprocedure('coach_private.claim_broadcast(uuid,text)') is null then
    raise exception 'Announcements are paused: the sending limit is not available' using errcode = '55000'; end if;
  perform coach_private.claim_broadcast(b.id, 'announcement');
  insert into public.batch_announcements(academy_id, batch_id, body, created_by) values (b.academy_id, b.id, clean, auth.uid()) returning id into new_id;
  return new_id;
end $$;
revoke all on function public.post_batch_announcement(uuid,text) from public, anon;
grant execute on function public.post_batch_announcement(uuid,text) to authenticated;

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
  select a.id into aid from public.batch_announcements a where a.created_by = auth.uid() and a.request_key = key_in;
  if aid is not null then dup := true;
  else
    perform coach_private.claim_broadcast(b.id, 'announcement');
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
revoke all on function public.send_batch_announcement(uuid,text,uuid) from public, anon;
grant execute on function public.send_batch_announcement(uuid,text,uuid) to authenticated;
