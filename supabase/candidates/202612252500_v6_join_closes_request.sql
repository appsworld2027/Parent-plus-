-- Coach Plus V6 (QA-DEF-14003): a coach who asked to join an academy and then joined it another way, by an invite, waits for nobody.
--   Joining left the request open: the owner was still asked to approve someone who was in the team, and "Requested" came back after Unlink.
--   When a place at an academy starts, that coach's open request there is closed as approved, by the person who gave the place.
-- Needs 202612051510_staff_roles_matrix and 202612231310_v6_academy_link_requests. Additive: one trigger and its function. No table, policy, right or existing function changes. Re-runnable.
-- ONE CHANGE TO ROWS: requests still open for coaches who are in that academy already are closed the same way, once.
-- ROLLBACK: drop trigger academy_staff_close_request on public.academy_staff; drop function coach_private.close_link_request_on_join(). (Requests closed meanwhile stay closed.)

create or replace function coach_private.close_link_request_on_join() returns trigger language plpgsql volatile security definer set search_path = '' as $$
begin
  -- The lock request_academy_link takes: a request sent in the same moment is either seen here or answered "linked" there.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text, 231310));
  update public.academy_link_requests set status = 'approved', decided_at = now(), decided_by = new.granted_by
    where academy_id = new.academy_id and coach_user_id = new.user_id and status = 'pending';
  return null;
end $$;
revoke all on function coach_private.close_link_request_on_join() from public, anon, authenticated;

drop trigger if exists academy_staff_close_request on public.academy_staff;
create trigger academy_staff_close_request after insert or update of revoked_at on public.academy_staff
  for each row when (new.revoked_at is null) execute function coach_private.close_link_request_on_join();

update public.academy_link_requests r set status = 'approved', decided_at = now(), decided_by = g.granted_by
  from public.academy_staff g where g.academy_id = r.academy_id and g.user_id = r.coach_user_id and g.revoked_at is null and r.status = 'pending';
