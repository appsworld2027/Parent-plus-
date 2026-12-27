-- CANDIDATE (Coach Plus V6, P280 finding 18: junk enquiries kept every real parent out). Apply after 202612232120.
-- Additive: one more allowed status, one function, and a new body for submit_page_enquiry (same signature, same grants). No row changes.
--   visitor_requests.status  also 'dismissed': the coach took it off the list. The row stays, so three a day for one phone still holds.
--   submit_page_enquiry      was: 20 waiting or 10 in an hour close the form for everybody, and one phone could cause it within a week.
--                            now: one phone has at most 3 waiting and 3 a day; 30 in an hour and 100 waiting stay as the ceiling against a flood.
--   v6_dismiss_enquiry(id)   the coach the enquiry was sent to, verified e-mail; saying it twice gives the same answer.
-- The two earlier forms (submit_visitor_request and _v2) keep their own limit of 20.
-- Remaining risk: a sender who invents a new phone number each time can still reach 30 in an hour. The database sees no network address.
-- ROLLBACK: drop function public.v6_dismiss_enquiry(uuid); run submit_page_enquiry from 202612232120 again; update dismissed rows to 'seen', then restore the check ('new','seen').
alter table public.visitor_requests drop constraint if exists visitor_requests_status_check;
alter table public.visitor_requests add constraint visitor_requests_status_check check (status in ('new','seen','dismissed'));

create or replace function public.submit_page_enquiry(p_ref text, parent_in text, age_in integer, phone_in text, message_in text) returns boolean language plpgsql security definer set search_path = '' as $$
declare owner uuid; pa text := btrim(coalesce(parent_in, '')); t text := nullif(btrim(coalesce(message_in, '')), ''); ph text := btrim(coalesce(phone_in, '')); digits text;
begin
  if p_ref is null then return false; end if;
  select c.user_id into owner from public.coach_pages c where c.status = 'shared' and c.token = coach_private.page_token_for_ref(p_ref);
  if owner is null then return false; end if;
  if age_in is null or age_in not between 2 and 17 or char_length(pa) not between 1 and 40 or pa !~ '[^\s\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]'
     or ph !~ '^\+?[0-9]{10,13}$' or char_length(coalesce(t, '')) > 200 then return false; end if;
  if not coach_private.page_text_ok(pa) or (t is not null and not coach_private.page_text_ok(t)) then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text, 11)); -- the lock of the other two request functions, so the limits hold across all three
  digits := pg_catalog.right(pg_catalog.regexp_replace(ph, '[^0-9]', '', 'g'), 10);
  if exists (select 1 from public.visitor_requests v where v.coach_user_id = owner and v.created_at > now() - interval '1 day'
             and pg_catalog.right(pg_catalog.regexp_replace(v.guardian_phone, '[^0-9]', '', 'g'), 10) = digits and v.child_age = age_in
             and lower(btrim(coalesce(v.parent_first_name, ''))) = lower(pa) and lower(btrim(coalesce(v.note, ''))) = lower(coalesce(t, ''))) then
    return true; -- the same enquiry again: same answer, nothing stored twice
  end if;
  -- One phone: three waiting for an answer at most, however many days it takes, so a single sender never fills the list.
  if (select count(*) from public.visitor_requests v where v.coach_user_id = owner and v.status = 'new'
        and pg_catalog.right(pg_catalog.regexp_replace(v.guardian_phone, '[^0-9]', '', 'g'), 10) = digits) >= 3 then return false; end if;
  if (select count(*) from public.visitor_requests v where v.coach_user_id = owner and v.status = 'new') >= 100 then return false; end if;
  if (select count(*) from public.visitor_requests v where v.coach_user_id = owner and v.status = 'new' and v.created_at > now() - interval '1 hour') >= 30 then return false; end if;
  if (select count(*) from public.visitor_requests v where v.coach_user_id = owner and v.created_at > now() - interval '1 day'
        and pg_catalog.right(pg_catalog.regexp_replace(v.guardian_phone, '[^0-9]', '', 'g'), 10) = digits) >= 3 then return false; end if;
  insert into public.visitor_requests(coach_user_id, child_name, guardian_phone, note, child_age, parent_first_name, kind)
    values (owner, pa || E'\u2019s child', ph, t, age_in, pa, 'trial');
  return true;
end $$;
create or replace function public.v6_dismiss_enquiry(target_request uuid) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not coach_private.caller_email_verified() then raise exception 'Not available' using errcode = '42501'; end if;
  update public.visitor_requests v set status = 'dismissed' where v.id = target_request and v.coach_user_id = auth.uid();
  if not found then raise exception 'Not available' using errcode = '42501'; end if;
  return true;
end $$;
revoke all on function public.v6_dismiss_enquiry(uuid) from public, anon;
grant execute on function public.v6_dismiss_enquiry(uuid) to authenticated;
revoke all on function public.submit_page_enquiry(text,text,integer,text,text) from public;
grant execute on function public.submit_page_enquiry(text,text,integer,text,text) to anon, authenticated;
