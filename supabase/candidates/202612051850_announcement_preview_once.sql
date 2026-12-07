-- CANDIDATE (V4 class day, S-39 T6/T7). Apply AFTER 202612051320_announcement_delivery.sql. Additive; validated on a disposable database only.
-- ROLLBACK: drop function public.preview_batch_announcement(uuid); re-apply the post_batch_announcement body from 202611270026_class_announcements.sql.
-- Preview: counts for the coach before sending (children in the group, how many have a connected parent). Names stay in announcement_audience.
create or replace function public.preview_batch_announcement(target_batch uuid)
returns table(children integer, connected integer, unconnected integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not exists (select 1 from public.batches b where b.id = target_batch and b.archived_at is null and coach_private.owns_academy(b.academy_id)) then
    raise exception 'Not available' using errcode = '42501'; end if;
  return query select count(*)::int, (count(*) filter (where a.connected))::int, (count(*) filter (where not a.connected))::int from public.announcement_audience(target_batch) a;
end $$;
-- Send once: the same text to the same batch within 24 hours is refused (a double tap or a retry never tells families twice).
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
  -- Keep the broadcast rate limit added after the first candidate (present on the hosted project; absent on a bare disposable database).
  if to_regprocedure('coach_private.claim_broadcast(uuid,text)') is not null then execute 'select coach_private.claim_broadcast($1,$2)' using b.id, 'announcement'; end if;
  insert into public.batch_announcements(academy_id, batch_id, body, created_by) values (b.academy_id, b.id, clean, auth.uid()) returning id into new_id;
  return new_id;
end $$;
revoke all on function public.preview_batch_announcement(uuid), public.post_batch_announcement(uuid,text) from public, anon;
grant execute on function public.preview_batch_announcement(uuid), public.post_batch_announcement(uuid,text) to authenticated;
