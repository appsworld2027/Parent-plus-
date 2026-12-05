-- CANDIDATE (V6 growth, lane L6, S-40): list active admins and coaches for the Admin/Coach staff screen. Additive only; builds on 202612051510_staff_roles_matrix.sql.
-- academy_staff is readable by the owner only and holds no email, so the screen needs this reader. Owner and admin only; everyone else gets the same refusal as a stranger.
-- ROLLBACK: drop function public.list_staff(uuid);
create or replace function public.list_staff(target_academy uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare actor text;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  actor := public.staff_role(target_academy);
  if actor is null or actor not in ('owner','admin') then raise exception 'Not available' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'email', u.email, 'role', s.role, 'granted_at', s.granted_at,
      'batches', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name) order by b.name) from public.batches b where b.id = any(s.batch_ids) and b.academy_id = target_academy), '[]'::jsonb)) order by s.granted_at, s.id)
    from public.academy_staff s join auth.users u on u.id = s.user_id where s.academy_id = target_academy and s.revoked_at is null), '[]'::jsonb);
end $$;
revoke all on function public.list_staff(uuid) from public, anon; grant execute on function public.list_staff(uuid) to authenticated;
