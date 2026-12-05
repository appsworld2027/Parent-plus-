-- CANDIDATE (V4 class day, S-39, fix F1 from the P65 G4 review). Apply AFTER 202611290050_security_hardening.sql and 202612051320_announcement_delivery.sql.
-- Additive (function body replacement only; no table or data change). Validated on a disposable database first.
-- Why: send_batch_announcement (used by the Announce and Unwell cards) skipped coach_private.claim_broadcast, so a coach app (or a script with
-- a coach token) could send unlimited announcements to one class. post_batch_announcement keeps the limit (10 per batch per hour, 30 per day).
-- Rule: a NEW send claims one broadcast slot before any row is written (fail closed: if claim_broadcast is missing the call errors).
-- A repeated request key returns the earlier announcement and claims nothing, so a retry never counts twice and is never refused.
-- ROLLBACK: re-apply the send_batch_announcement body from 202612051320_announcement_delivery.sql.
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
