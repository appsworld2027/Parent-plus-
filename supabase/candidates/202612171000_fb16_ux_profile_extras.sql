-- FB16 UX onboarding (founder review 17 Dec). NOT APPLIED to any hosted database; the founder-facing apply is done by the integrator (P125).
-- Scope: three ADDITIVE nullable columns on public.coach_profile (role_kind, call_name, phone_e164) and ONE new function public.save_coach_profile_extras.
-- No existing column, constraint or function is changed. The existing save_coach_profile is still called first by the client.
-- SECURITY: SECURITY INVOKER, search_path = '', owner = auth.uid() (no user id parameter), so the coach_profile RLS update policy is the access rule; anon cannot execute.
-- ROLLBACK: drop function public.save_coach_profile_extras(text,text,text); alter table public.coach_profile drop column role_kind, drop column call_name, drop column phone_e164;
begin;
alter table public.coach_profile add column if not exists role_kind text check (role_kind is null or role_kind in ('teacher','owner','both'));
alter table public.coach_profile add column if not exists call_name text check (call_name is null or char_length(call_name) between 1 and 50);
alter table public.coach_profile add column if not exists phone_e164 text check (phone_e164 is null or phone_e164 ~ '^\+[1-9][0-9]{6,14}$');

create or replace function public.save_coach_profile_extras(p_role_kind text, p_call_name text, p_phone_e164 text)
returns void language plpgsql security invoker set search_path = '' as $$
declare n int;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if p_role_kind is null or p_role_kind not in ('teacher','owner','both') then raise exception 'Choose a role' using errcode = '22023'; end if;
  update public.coach_profile set role_kind = p_role_kind, call_name = nullif(btrim(p_call_name), ''), phone_e164 = nullif(p_phone_e164, ''), updated_at = now()
   where user_id = auth.uid() and (p_role_kind <> 'teacher' or cardinality(expertise) <= 3);
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Profile not found, or a teacher chose more than 3 subjects' using errcode = '22023'; end if;
end;
$$;
revoke all on function public.save_coach_profile_extras(text,text,text) from public, anon;
grant execute on function public.save_coach_profile_extras(text,text,text) to authenticated;
commit;
