-- QA-DEF-2408 (P102, 6 Dec 2026): an identical visitor request is recognised instead of stored again.
-- Additive: replaces the body of public.submit_visitor_request(text,text,text,text) from 202611300078 (same signature,
-- same grants: anon and authenticated execute). New step after the per-coach lock: if a request for the same coach with
-- the same phone (last 10 digits), child name and note (trimmed, spaces collapsed, case-insensitive; no note = empty
-- note) was stored in the last 24 hours, return true without inserting. Same answer for the visitor, no duplicate row.
-- All earlier checks and limits are unchanged. Rollback: re-apply the function from 202611300078.
create or replace function public.submit_visitor_request(p_token text, child_in text, phone_in text, note_in text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare owner uuid; n text := btrim(coalesce(child_in, '')); t text := nullif(btrim(coalesce(note_in, '')), ''); ph text := btrim(coalesce(phone_in, '')); pn text;
begin
  if p_token is null or length(p_token) <> 64 then return false; end if;
  select c.user_id into owner from public.coach_pages c join public.provider_profiles pp using (user_id) where c.status = 'shared' and pp.status = 'verified' and c.token = p_token;
  if owner is null then return false; end if;
  if char_length(n) not between 1 and 80 or ph !~ '^\+?[0-9]{10,13}$' or (t is not null and char_length(t) > 200) then return false; end if;
  if n !~ '[^\s\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]' or not coach_private.page_text_ok(n) or (t is not null and not coach_private.page_text_ok(t)) then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text, 11));
  pn := right(regexp_replace(ph, '[^0-9]', '', 'g'), 10);
  if exists (select 1 from public.visitor_requests v where v.coach_user_id = owner and v.created_at > now() - interval '1 day'
             and right(regexp_replace(v.guardian_phone, '[^0-9]', '', 'g'), 10) = pn
             and lower(regexp_replace(btrim(v.child_name), '\s+', ' ', 'g')) = lower(regexp_replace(n, '\s+', ' ', 'g'))
             and lower(regexp_replace(btrim(coalesce(v.note, '')), '\s+', ' ', 'g')) = lower(regexp_replace(coalesce(t, ''), '\s+', ' ', 'g'))) then
    return true; -- already received: same answer, nothing stored twice
  end if;
  if (select count(*) from public.visitor_requests where coach_user_id = owner and status = 'new') >= 20 then return false; end if;
  if (select count(*) from public.visitor_requests where coach_user_id = owner and status = 'new' and created_at > now() - interval '1 hour') >= 10 then return false; end if;
  if (select count(*) from public.visitor_requests where coach_user_id = owner and right(regexp_replace(guardian_phone, '[^0-9]', '', 'g'), 10) = pn and created_at > now() - interval '1 day') >= 3 then return false; end if;
  insert into public.visitor_requests(coach_user_id, child_name, guardian_phone, note) values (owner, n, ph, t);
  return true;
end $$;
revoke all on function public.submit_visitor_request(text,text,text,text) from public, anon, authenticated;
grant execute on function public.submit_visitor_request(text,text,text,text) to anon, authenticated;
