-- CANDIDATE (V6 growth, lane L6, S-36): rental end date on the coach-private venue note. Additive only; builds on 202611300072_venue_reschedule.sql.
-- ROLLBACK: alter table public.batch_venue_notes drop column rent_ends_on; drop function public.save_venue_rental_end(uuid,date).
alter table public.batch_venue_notes add column if not exists rent_ends_on date check (rent_ends_on is null or rent_ends_on between date '2020-01-01' and date '2100-01-01');
create or replace function public.save_venue_rental_end(target_batch uuid, ends_on_in date) returns boolean language plpgsql security definer set search_path = '' as $$
declare b record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and coach_private.owns_academy(academy_id);
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if ends_on_in is not null and ends_on_in not between date '2020-01-01' and date '2100-01-01' then raise exception 'Choose a real date' using errcode = '22023'; end if;
  insert into public.batch_venue_notes(academy_id, batch_id, venue, rent_note, rent_ends_on, updated_by) values (b.academy_id, b.id, '', '', ends_on_in, auth.uid())
    on conflict (batch_id) do update set rent_ends_on = excluded.rent_ends_on, updated_by = excluded.updated_by, updated_at = now();
  return true;
end $$;
revoke all on function public.save_venue_rental_end(uuid,date) from public, anon; grant execute on function public.save_venue_rental_end(uuid,date) to authenticated;
