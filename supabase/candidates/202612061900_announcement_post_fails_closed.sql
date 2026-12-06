-- CANDIDATE (V4 class day, G4 third review finding 7, P97). Apply AFTER 202612051850_announcement_preview_once.sql. Additive (replaces one function body); validated on a disposable database only.
-- Why: 1850 skipped coach_private.claim_broadcast when it was missing, so a database without the limiter sent announcements with no rate limit.
-- Rule: fail closed. If claim_broadcast is missing the post raises 55000 and writes nothing; otherwise it claims one broadcast slot before the row is written.
-- ROLLBACK: re-apply post_batch_announcement from 202612051850_announcement_preview_once.sql.
create or replace function public.post_batch_announcement(target_batch uuid, message text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare b record; clean text := btrim(coalesce(message, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and coach_private.owns_academy(academy_id);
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
