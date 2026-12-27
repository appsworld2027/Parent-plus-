-- CANDIDATE (P125; founder, 24 Dec 2026: "add forget password for admin in admin page itself ... only work for admin email id ... For other email a error to come contact admin"). Applied by P125 to parentplus-dev only.
-- WHAT: public.library_admin_email(email): true when a confirmed account with this address is on the admin list, else false. The admin pages ask it before they send a reset e-mail.
-- NOTE: whoever has the public key can ask whether an address is an admin; that is what the founder's error message says anyway. It answers yes or no only, changes nothing and gives nobody a right.
--   The new password itself is set by the login service, for the owner of the mailbox only. No address stands in this file or in the pages.
-- Additive, no data changed, re-runnable. ROLLBACK: drop function public.library_admin_email(text);
create or replace function public.library_admin_email(p_email text) returns boolean language sql stable security definer set search_path = '' as $$
  select char_length(coalesce(p_email, '')) between 3 and 254 and exists (select 1 from auth.users u join coach_private.provider_admins a on a.user_id = u.id where lower(u.email) = lower(btrim(p_email)) and u.email_confirmed_at is not null)
$$;
revoke all on function public.library_admin_email(text) from public;
grant execute on function public.library_admin_email(text) to anon, authenticated;
notify pgrst, 'reload schema';
