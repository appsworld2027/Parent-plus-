-- Coach Plus V6 (QA-DEF-14003, review P266 of 202612252500): the owner says yes in the very moment the coach joins by an invite.
--   Joining locks the academy and then the request; the owner's yes locked the request and then the academy. Each waited for the other and the owner got "deadlock detected".
--   decide_academy_link_request now takes the academy first. The owner then reads "This request is already answered", which is true.
-- Apply after 202612252000 and 202612252500. One function gets a new body: same arguments, answers and grants. No table, row, policy or right changes. Re-runnable.
-- ROLLBACK: run decide_academy_link_request of 202612252000 again. Never run 202612231310 or 202612252000 again on its own after this one.
do $$ begin
  if to_regprocedure('public.decide_academy_link_request(uuid,boolean)') is null or to_regprocedure('coach_private.close_link_request_on_join()') is null
    or pg_catalog.pg_get_functiondef('public.decide_academy_link_request(uuid,boolean)'::regprocedure) not like '%161020%' then
    raise exception '202612252700: apply 202612252000 and 202612252500 first; nothing applied'; end if;
end $$;

create or replace function public.decide_academy_link_request(target_request uuid, p_approve boolean) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare r public.academy_link_requests;
begin
  perform coach_private.fb16_require();
  if p_approve is null then raise exception 'Choose approve or decline' using errcode = '22023'; end if;
  -- The academy first, then the request: the order of joining by invitation. The lock is also the one the limit of 30 is counted under.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(x.academy_id::text, 161020)) from public.academy_link_requests x where x.id = target_request and coach_private.owns_academy(x.academy_id);
  select * into r from public.academy_link_requests x where x.id = target_request and coach_private.owns_academy(x.academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if r.status <> 'pending' then raise exception 'This request is already answered' using errcode = '22023'; end if;
  if p_approve and not exists (select 1 from public.academy_staff g where g.academy_id = r.academy_id and g.user_id = r.coach_user_id and g.revoked_at is null) then
    -- Every coach has one academy of their own; joining before it exists would skip their set-up.
    if not exists (select 1 from public.academies a where a.owner_id = r.coach_user_id) then raise exception 'They have not finished setting up yet. Try again later.' using errcode = 'P0409'; end if;
    if (select count(*) from public.academy_staff g where g.academy_id = r.academy_id and g.revoked_at is null) >= 30 then raise exception 'Your team is full' using errcode = 'P0409'; end if;
    insert into public.academy_staff(academy_id, user_id, role, batch_ids, granted_by) values (r.academy_id, r.coach_user_id, 'coach', '{}'::uuid[], auth.uid());
  end if;
  update public.academy_link_requests set status = case when p_approve then 'approved' else 'declined' end, decided_at = now(), decided_by = auth.uid() where id = r.id;
  return true;
end $$;
revoke all on function public.decide_academy_link_request(uuid,boolean) from public, anon;
grant execute on function public.decide_academy_link_request(uuid,boolean) to authenticated;
