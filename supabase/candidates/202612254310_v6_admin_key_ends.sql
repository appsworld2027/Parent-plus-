-- CANDIDATE, NOT APPLIED. Coach Plus V6, Admin pages for wording and courses (QA-DEF-13748). After 202612231100.
-- A new password ends every other sign-in of the account at the login service, but a key that was handed out before is signed for up to an hour, and the admin functions trusted it that long. Now they also ask whether the sign-in it belongs to is still there.
-- library_require_admin stands before every function of the two Admin pages, so all of them follow. A key without a session number is none that the login service gives to a person; it is judged as before.
-- One small private function more, one changed; no table, no row and no grant. One statement: all or nothing. Re-runnable. Plain ASCII. Reads auth.sessions (id, user_id, not_after), as its owner may.
-- Before anything is changed it looks whether its owner can really read the sign-ins (P316, K1). Row security on auth.sessions would show it none of them, without an error, and every founder would be shut out of both pages. Then it stops: nothing applied.
-- After it is applied: open an Admin page with a real sign-in before anything else.
-- Rollback: library_require_admin of 202612231100, then drop function coach_private.signed_in_still();
do $file$
declare now_is text;
begin
  if to_regclass('auth.sessions') is null then raise exception 'Nothing applied: there is no auth.sessions'; end if;
  if not has_table_privilege(current_user, 'auth.sessions', 'select') or row_security_active('auth.sessions') then raise exception 'Nothing applied: % cannot read auth.sessions', current_user; end if;
  perform s.id, s.user_id, s.not_after from auth.sessions s limit 1;
  if not exists (select 1 from pg_proc p where p.oid = to_regprocedure('coach_private.library_require_admin()') and p.proowner = (select r.oid from pg_roles r where r.rolname = current_user)) then raise exception 'Nothing applied: library_require_admin belongs to another role than %', current_user; end if;
  select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure('coach_private.library_require_admin()');
  if now_is is null or now_is not in ('979d30c11e94499fce16e7d05864c104', 'e7f1cabff2a810d62492e2de8dadcade') then raise exception 'not as 202612231100 leaves it: library_require_admin'; end if;
  create or replace function coach_private.signed_in_still() returns boolean language plpgsql stable security definer set search_path = '' as $f$
declare sign_in text := nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'session_id';
begin
  return sign_in is null or exists (select 1 from auth.sessions s where s.id::text = sign_in and s.user_id = auth.uid() and (s.not_after is null or s.not_after > now()));
end $f$;
  revoke all on function coach_private.signed_in_still() from public, anon, authenticated;
create or replace function coach_private.library_require_admin() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not coach_private.caller_email_verified() or not coach_private.signed_in_still() or not exists (select 1 from coach_private.provider_admins a where a.user_id = auth.uid()) then
    raise exception 'Only a founder admin can change the app wording' using errcode = '42501';
  end if;
  return auth.uid();
end $$;
end $file$;
