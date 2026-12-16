-- CANDIDATE (FB16 S4a, D1 and CP-A7): every user owns a space (the existing public.academies row, shown as "teaching business profile") and can list every space they can open.
-- Additive only: two functions, no table or policy change, no data touched. Apply after 202612051510 (academy_staff). Never applied by the build lane.
-- Fails closed: no sign-in, anonymous accounts, revoked grants and strangers get nothing. Execute revoked from public and anon.
-- ROLLBACK: drop function public.ensure_my_space(text, text); drop function public.my_spaces();
create or replace function public.ensure_my_space(space_name text default null, owner_name text default null)
returns public.academies language plpgsql security definer set search_path = '' as $$
declare result public.academies; who text; nm text;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  -- Standing rule (FB16 S4): a SECURITY DEFINER write skips RLS, so it repeats the verified-email gate that create_academy gets from the restrictive policy.
  if not coach_private.caller_email_verified() or exists (select 1 from auth.users u where u.id = auth.uid() and coalesce(u.is_anonymous, false)) then raise exception 'Not available' using errcode = '42501'; end if;
  if (space_name is not null and length(trim(space_name)) not between 1 and 100) or (owner_name is not null and length(trim(owner_name)) not between 1 and 100) then
    raise exception 'Enter a name of 1 to 100 characters' using errcode = '22023';
  end if;
  select * into result from public.academies where owner_id = auth.uid();
  if result.id is not null then return result; end if;
  who := coalesce(nullif(trim(owner_name), ''), (select display_name from public.profiles where id = auth.uid()), 'Teacher');
  nm := coalesce(nullif(trim(space_name), ''), 'My teaching space');
  insert into public.profiles(id, display_name) values (auth.uid(), who) on conflict (id) do nothing;
  insert into public.academies(owner_id, name) values (auth.uid(), nm) on conflict (owner_id) do nothing returning * into result;
  if result.id is null then select * into result from public.academies where owner_id = auth.uid(); end if;
  return result;
end;
$$;
revoke all on function public.ensure_my_space(text, text) from public, anon;
grant execute on function public.ensure_my_space(text, text) to authenticated;

-- Own space first, then every active admin or coach grant (newest first). Returns display columns and the caller's own role only.
create or replace function public.my_spaces()
returns table (id uuid, name text, timezone text, currency text, role text, is_own boolean) language sql stable security definer set search_path = '' as $$
  select s.id, s.name, s.timezone, s.currency, s.role, s.is_own from (
    select a.id, a.name, a.timezone, a.currency, 'owner'::text as role, true as is_own, 0 as ord, a.created_at as at
      from public.academies a where a.owner_id = auth.uid()
    union all
    select a.id, a.name, a.timezone, a.currency, g.role, false, 1, g.granted_at
      from public.academy_staff g join public.academies a on a.id = g.academy_id
      where g.user_id = auth.uid() and g.revoked_at is null and g.role in ('admin','coach') and a.owner_id <> auth.uid()
  ) s
  where auth.uid() is not null and coach_private.caller_email_verified() and not exists (select 1 from auth.users u where u.id = auth.uid() and coalesce(u.is_anonymous, false))
  order by s.ord, s.at desc;
$$;
revoke all on function public.my_spaces() from public, anon;
grant execute on function public.my_spaces() to authenticated;
