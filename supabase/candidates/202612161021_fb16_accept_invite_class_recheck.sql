-- CANDIDATE (FB16 S4b follow-up, P232 / QA P233): 202612161020 is already applied on parentplus-dev, so this ADDITIVE file replaces only public.accept_coach_invite
-- (same signature and grants). Change: an invite for a class that was archived after it was sent is refused ('Invite not available') and grants nothing.
-- Also revokes direct execute on the pure helper coach_private.fb16_profile_ok(jsonb) from public and anon; it is only used inside a CHECK constraint and by
-- SECURITY DEFINER functions, which run as their owner, so no client role needs it.
-- Apply after 202612161020. Never applied by the build lane.
-- ROLLBACK: re-run the create or replace of public.accept_coach_invite from 202612161020 as first applied (without the 'Class-access re-check' line); grant execute on
-- coach_private.fb16_profile_ok(jsonb) to public only if an observed path needs it (none is known).

create or replace function public.accept_coach_invite(invite_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i public.academy_invites; s public.academy_staff; prof jsonb; own public.academies;
begin
  perform coach_private.fb16_require();
  select * into i from public.academy_invites x where x.token_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(coalesce(invite_token, ''), 'UTF8')), 'hex')
    and x.accepted_at is null and x.declined_at is null and x.revoked_at is null and x.expires_at > now() for update;
  if i.id is null or coach_private.owns_academy(i.academy_id) or not coach_private.fb16_invite_for_me(i.invited_email) then raise exception 'Invite not available' using errcode = '42501'; end if;
  -- Class-access re-check (P232): an invite for a class that was archived or merged after it was sent grants nothing.
  if i.batch_id is not null and not exists (select 1 from public.batches b where b.id = i.batch_id and b.academy_id = i.academy_id and b.archived_at is null) then raise exception 'Invite not available' using errcode = '42501'; end if;
  select * into s from public.academy_staff g where g.academy_id = i.academy_id and g.user_id = auth.uid() and g.revoked_at is null;
  if s.id is not null and s.role <> 'coach' then raise exception 'Invite not available' using errcode = '42501'; end if;
  if s.id is null and (select count(*) from public.academy_staff g where g.academy_id = i.academy_id and g.revoked_at is null) >= 30 then raise exception 'Invite not available' using errcode = '42501'; end if;
  prof := i.proposed_profile;
  own := public.ensure_my_space(null, prof->>'name');
  if s.id is null then
    insert into public.academy_staff(academy_id, user_id, role, batch_ids, granted_by)
      values (i.academy_id, auth.uid(), 'coach', case when i.batch_id is null then '{}'::uuid[] else array[i.batch_id] end, i.created_by);
  elsif i.batch_id is not null and not (i.batch_id = any (s.batch_ids)) then
    update public.academy_staff set batch_ids = pg_catalog.array_append(batch_ids, i.batch_id) where id = s.id;
  end if;
  update public.academy_links set coach_space_id = own.id where academy_id = i.academy_id and coach_user_id = auth.uid() and status = 'active' and coach_space_id is null;
  update public.academy_invites set accepted_at = now(), accepted_by = auth.uid(), proposed_profile = null where id = i.id;
  return pg_catalog.jsonb_build_object('academy_id', i.academy_id, 'academy_name', (select a.name from public.academies a where a.id = i.academy_id), 'class_id', i.batch_id, 'profile', prof);
end $$;

revoke all on function public.accept_coach_invite(text) from public, anon;
grant execute on function public.accept_coach_invite(text) to authenticated;
revoke all on function coach_private.fb16_profile_ok(jsonb) from public, anon;
