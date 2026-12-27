-- CANDIDATE (P292, V6; reviews P266 and P267 of #874). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612251800_v6_tell_class_families. Before or after the app.
-- WHY: four small cases in tell_class_families, all found in review.
-- WHAT: the same function, with the same arguments, answer and rights:
--   1. Two phones tell families the same change, each with its own key: families read it twice. Where the class is marked as told about this very change, a new message is not sent any more.
--      The answer is then `duplicate` and `told`, with `recipients` null: another message told them.
--   2. Cancelled and told, back on and told, cancelled again: the first message, tried again, marked the second cancellation as told. An older message now marks the class only while nothing newer has gone to it.
--   3. The key of a message to another class was accepted. It is refused (P0409) and marks nothing.
--   4. `recipients` counted the children the message went to today. It now counts those who are in the class on its own day and whose parents have it: a child who leaves does not stand in for one who starts.
--   No table, policy, grant or data changes; no child data in the answer. Re-runnable.
-- ROLLBACK: run 202612251800_v6_tell_class_families again.
create or replace function public.tell_class_families(target_session uuid, became text, begins timestamptz, message text, key_in uuid)
returns table(duplicate boolean, recipients int, told boolean)
language plpgsql security definer set search_path = '' as $$
declare session public.class_sessions; old record; sent uuid; same boolean; dup boolean; n int;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  -- The class is held until the end, so nobody changes it between the message and its mark, and two phones come one after the other.
  select * into session from public.class_sessions s where s.id = target_session and coach_private.owns_academy(s.academy_id) for update;
  if session.id is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  same := session.status is not distinct from became and session.starts_at is not distinct from begins;
  select a.id, a.batch_id, a.created_at into old from public.batch_announcements a where a.created_by = auth.uid() and a.request_key = key_in;
  if (old.id is null and not same) or old.batch_id <> session.batch_id then raise exception 'This class changed meanwhile' using errcode = 'P0409'; end if;
  if old.id is null and session.notice_state = 'sent' then return query select true, null::int, true; return; end if;
  same := same and (old.id is null or not exists (select 1 from public.batch_announcements a where a.batch_id = session.batch_id and a.id <> old.id and a.created_at > old.created_at));
  select a.announcement_id, a.duplicate into sent, dup from public.send_batch_announcement(session.batch_id, message, key_in) a;
  select count(distinct e.student_id)::int into n from public.announcement_deliveries d
    join public.enrolments e on e.academy_id = d.academy_id and e.student_id = d.student_id and e.batch_id = session.batch_id
    join public.students k on k.id = e.student_id and k.archived_at is null
    join public.academies c on c.id = e.academy_id cross join lateral (select (session.starts_at at time zone c.timezone)::date as day) x
   where d.announcement_id = sent and e.starts_on <= x.day and (e.ends_on is null or e.ends_on >= x.day) and not coach_private.enrolment_paused_on(e.id, x.day);
  if same and n > 0 then update public.class_sessions s set notice_state = 'sent', notice_sent_at = now() where s.id = session.id and s.notice_state = 'not_sent'; end if;
  return query select dup, n, same and n > 0;
end $$;
revoke all on function public.tell_class_families(uuid, text, timestamptz, text, uuid) from public, anon;
grant execute on function public.tell_class_families(uuid, text, timestamptz, text, uuid) to authenticated;
notify pgrst, 'reload schema';
