-- CANDIDATE (Coach Plus V6, parent page and enquiry: V6-SCR-52 to 54, V6-R-32, V6-R-46). Apply after 202612160912, 202612061530, 202612171000, 202612231000 and 202612231300.
-- Additive: two functions; no table, row or existing function changes. Both answer guests, only for a page the coach has published and still shares.
--   v6_page_extra(ref)     what the V6 parent page needs beyond public_coach_page_v2: the name families use, the main subject, the chosen look (library ids),
--                          and, for the coach's own preview only, the classes ticked "show on page" (as page_timings), and the coach's gender, because it decides the drawn character (V6-R-46). Nothing about a child:
--                          no counts, no ages; a class name that contains a child's name becomes 'Class group', as on the earlier page.
--                          Without a ref a signed-in coach reads their own, for the preview of a draft.
--   submit_page_enquiry    V6 asks a parent for their name, the child's age and a message, not the child's name, so the row is named after the parent
--                          ("Priya's child"). Same table, same limits and same lock as submit_visitor_request_v2. Every refusal is the same false.
-- ROLLBACK: drop function public.v6_page_extra(text); drop function public.submit_page_enquiry(text,text,integer,text,text).
create or replace function public.v6_page_extra(p_ref text default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid; toks text[]; cp public.coach_profile; lk public.coach_look; nm text; pn text;
begin
  if p_ref is null then
    if auth.uid() is null or not coach_private.caller_email_verified() then return null; end if;
    owner := auth.uid();
  else
    select c.user_id into owner from public.coach_pages c where c.status = 'shared' and c.token = coach_private.page_token_for_ref(p_ref);
  end if;
  if owner is null then return null; end if;
  toks := coach_private.learner_tokens(owner);
  -- A profile somebody else prepared is private until the coach confirms it (202612161100).
  select * into cp from public.coach_profile x where x.user_id = owner and (x.set_up_by is null or x.set_up_by = x.user_id or x.confirmed_at is not null);
  if coach_private.public_text_error(btrim(coalesce(cp.call_name, '')), toks) is not null then cp.call_name := null; end if;
  select * into lk from public.coach_look x where x.user_id = owner;
  select btrim(p.name) into pn from public.provider_profiles p where p.user_id = owner;
  select pg_catalog.split_part(btrim(coalesce(p.display_name, '')), ' ', 1) into nm from public.profiles p where p.id = owner;
  return pg_catalog.jsonb_build_object('name', coalesce(nullif(btrim(coalesce(cp.call_name, '')), ''), nullif(pn, ''), nullif(nm, ''), ''),
    'subject', cp.expertise[1], 'gender', cp.gender,
    'look', pg_catalog.jsonb_build_object('theme', lk.theme_id, 'palette', lk.palette_id, 'avatar', lk.avatar_id, 'tone', lk.tone_id, 'font', lk.font_id, 'size', lk.size_id),
    -- Guests: no timetable here. The page itself carries its published timings (public_coach_page_v2), so an already published page shows no more than before.
    'classes', case when p_ref is not null then '[]'::jsonb else coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name', x.label, 'day', x.dow, 'time', x.tm) order by x.dow, x.tm, x.label)
      from (select distinct case when coach_private.public_text_error(b.name, toks) is null then b.name else 'Class group' end as label,
              extract(isodow from s.starts_at at time zone a.timezone)::int as dow, pg_catalog.to_char(s.starts_at at time zone a.timezone, 'HH24:MI') as tm
            from public.academies a join public.batches b on b.academy_id = a.id join public.class_sessions s on s.batch_id = b.id and s.academy_id = a.id
            where a.owner_id = owner and b.show_on_page and b.archived_at is null and s.status = 'scheduled' and s.starts_at >= now() and s.starts_at < now() + interval '14 days'
            limit 60) x), '[]'::jsonb) end);
end $$;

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
  if (select count(*) from public.visitor_requests v where v.coach_user_id = owner and v.status = 'new') >= 20 then return false; end if;
  if (select count(*) from public.visitor_requests v where v.coach_user_id = owner and v.status = 'new' and v.created_at > now() - interval '1 hour') >= 10 then return false; end if;
  if (select count(*) from public.visitor_requests v where v.coach_user_id = owner and v.created_at > now() - interval '1 day'
        and pg_catalog.right(pg_catalog.regexp_replace(v.guardian_phone, '[^0-9]', '', 'g'), 10) = digits) >= 3 then return false; end if;
  insert into public.visitor_requests(coach_user_id, child_name, guardian_phone, note, child_age, parent_first_name, kind)
    values (owner, pa || E'\u2019s child', ph, t, age_in, pa, 'trial');
  return true;
end $$;
revoke all on function public.v6_page_extra(text), public.submit_page_enquiry(text,text,integer,text,text) from public;
grant execute on function public.v6_page_extra(text), public.submit_page_enquiry(text,text,integer,text,text) to anon, authenticated;
