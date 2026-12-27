-- CANDIDATE (Coach Plus V6, V6-SCR-48 Academy): who teaches in an academy, by name and main subject. Apply after 202612051510, 202611300079 and 202612161100.
-- Additive: one read-only function. list_staff stays as it is (owner and admin, with e-mail addresses); this one never returns an address, a phone or an id.
-- Who may ask: a verified, non-anonymous owner, admin or coach of that academy. Anyone else, an assistant included, gets "Not available".
-- A profile somebody else prepared and the coach has not confirmed is private: its subject is not shown.
-- ROLLBACK: drop function public.v6_academy_members(uuid).
create or replace function public.v6_academy_members(p_academy uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform coach_private.fb16_require();
  if coalesce(public.staff_role(p_academy), '') not in ('owner','admin','coach') then raise exception 'Not available' using errcode = '42501'; end if;
  return coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name', p.display_name, 'role', m.role,
      'subject', (select c.expertise[1] from public.coach_profile c where c.user_id = m.user_id and (c.set_up_by is null or c.set_up_by = c.user_id or c.confirmed_at is not null))) order by m.place, m.since, m.user_id)
    from (select a.owner_id user_id, 'owner'::text as role, 0 place, a.created_at since from public.academies a where a.id = p_academy
      union all select s.user_id, s.role, 1, s.granted_at from public.academy_staff s where s.academy_id = p_academy and s.revoked_at is null
      union all select t.user_id, 'assistant', 2, t.granted_at from public.academy_assistants t where t.academy_id = p_academy and t.revoked_at is null and t.expires_at > now()) m
    left join public.profiles p on p.id = m.user_id), '[]'::jsonb);
end $$;
revoke all on function public.v6_academy_members(uuid) from public, anon;
grant execute on function public.v6_academy_members(uuid) to authenticated;
