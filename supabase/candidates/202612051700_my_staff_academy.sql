-- CANDIDATE (V1 shell, lane L1): lets an Admin or Coach (who do not own an academy) load the academy they were granted, with their role.
-- Additive only: one read-only function over public.academy_staff (candidate 202612051510). Owners keep loading through their own academies query; assistants have their own screen.
-- Fails closed: no caller, no active grant, or a revoked grant returns no rows. Returns only the academy display columns and the caller's own role. ROLLBACK: drop function public.my_staff_academy().
create or replace function public.my_staff_academy()
returns table (id uuid, name text, timezone text, currency text, role text) language sql stable security definer set search_path = '' as $$
  select a.id, a.name, a.timezone, a.currency, s.role
  from public.academy_staff s join public.academies a on a.id = s.academy_id
  where auth.uid() is not null and s.user_id = auth.uid() and s.revoked_at is null and s.role in ('admin','coach')
  order by s.granted_at desc limit 1;
$$;
revoke all on function public.my_staff_academy() from public, anon;
grant execute on function public.my_staff_academy() to authenticated;
