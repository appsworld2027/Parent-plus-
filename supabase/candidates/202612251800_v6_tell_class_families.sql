-- CANDIDATE (P292, V6; QA-DEF-13751, S2). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612251600_v6_back_on_untold and the newest send_batch_announcement (202612231980 or later). Before or after the app: an app that does not find it does it in two steps, as before.
-- WHY: telling families about a cancelled, moved or restored class took two requests: send the message, then mark the class as told. Where the second one, or an answer, got lost, families had read "cancelled" and the database
--   did not know. Put back on, the class owed them nothing, and they went on believing that it is cancelled.
-- WHAT (additive): one function that does both in one step, so that the class is marked exactly when a message is stored that reaches somebody.
--   It says which change the message is about (`became`, `begins`). If the class is something else by now, a new message is refused (P0409): families never hear what is no longer true. One that was stored earlier under the same
--   key is answered as a duplicate and marks nothing.
--   The message itself goes through send_batch_announcement with all its checks (who may send, names, length, limit, paused children, one message for one key). Only the owner, as for mark_class_notice_sent.
--   Where no family is connected the message reaches nobody (`recipients` 0): the class is then not marked as told (QA-DEF-14600).
--   No table, no policy change, no child data in the answer. send_batch_announcement and mark_class_notice_sent stay as they are.
-- ROLLBACK: drop function public.tell_class_families(uuid, text, timestamptz, text, uuid);
create or replace function public.tell_class_families(target_session uuid, became text, begins timestamptz, message text, key_in uuid)
returns table(duplicate boolean, recipients int, told boolean)
language plpgsql security definer set search_path = '' as $$
declare session public.class_sessions; same boolean; dup boolean; n int;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  -- The class is held until the end, so nobody changes it between the message and its mark.
  select * into session from public.class_sessions s where s.id = target_session and coach_private.owns_academy(s.academy_id) for update;
  if session.id is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  same := session.status is not distinct from became and session.starts_at is not distinct from begins;
  if not same and not exists (select 1 from public.batch_announcements a where a.created_by = auth.uid() and a.request_key = key_in) then
    raise exception 'This class changed meanwhile' using errcode = 'P0409'; end if;
  select a.duplicate, a.recipients into dup, n from public.send_batch_announcement(session.batch_id, message, key_in) a;
  if same and n > 0 then update public.class_sessions s set notice_state = 'sent', notice_sent_at = now() where s.id = session.id and s.notice_state = 'not_sent'; end if;
  return query select dup, n, same and n > 0;
end $$;
revoke all on function public.tell_class_families(uuid, text, timestamptz, text, uuid) from public, anon;
grant execute on function public.tell_class_families(uuid, text, timestamptz, text, uuid) to authenticated;
notify pgrst, 'reload schema';
