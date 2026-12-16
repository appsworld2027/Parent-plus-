-- CANDIDATE, NOT APPLIED. FB16 stage S2 (founder decisions D3 and D5, 16 Dec 2026), part b of 3: public read side 1: guests read a shared page, its batches and send a request when the page is shared, whatever the coach verification status.
-- Plain English: until now a coach page could only be published, and only be read by the public, while the coach's provider profile was "verified".
--   Verification is parked (D3), so that gate is removed. Everything else stays shut: guests still read ONLY the published snapshot of a page whose status is
--   shared, with a 64-character token or a slug; no child data, contact or address; only the page owner writes (auth.uid(), no user id parameter); the e-mail
--   check stays; unpublish still switches the page off and drops the snapshot. The only change in each function is that the join to provider_profiles and the
--   status = 'verified' test are gone. Functions here: get_shared_coach_page, submit_visitor_request, get_shared_page_batches, submit_visitor_request_v2, public_coach_page_v2.
-- Additive: CREATE OR REPLACE only (same names, arguments and return types); no table, column or data change. Apply AFTER 202612160800 and the part before this one.
-- SECURITY DEFINER review (AGENTS C9): every function keeps set search_path = '' and fully qualified names; CREATE OR REPLACE keeps each function's existing
--   EXECUTE grants (no grant is widened; tests/v4plus/fb16-s2-publish-db.test.ts compares proacl before and after). Guest functions stay anon-executable only
--   where they already were.
-- Residual risk: a page owner with no provider profile has no name for 'coach_name' (null) until stage S3 supplies the lean profile name.
-- ROLLBACK: re-run the create or replace function blocks of: 202612141826_coach_page_snapshot_c; 202612061410; 202612141827; 202612061530; 202612141829_coach_page_v2_b.
begin;
create or replace function public.get_shared_coach_page(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('coach_name', pp.name, 'activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note)
  from public.coach_pages c join public.coach_page_snapshots s using (user_id) left join public.provider_profiles pp using (user_id)
  where c.status = 'shared' and p_token is not null and length(p_token) = 64 and c.token = p_token;
$$;
create or replace function public.submit_visitor_request(p_token text, child_in text, phone_in text, note_in text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare owner uuid; n text := btrim(coalesce(child_in, '')); t text := nullif(btrim(coalesce(note_in, '')), ''); ph text := btrim(coalesce(phone_in, '')); pn text;
begin
  if p_token is null or length(p_token) <> 64 then return false; end if;
  select c.user_id into owner from public.coach_pages c where c.status = 'shared' and c.token = p_token;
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
create or replace function public.get_shared_page_batches(p_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid; toks text[];
begin
  if p_token is null or length(p_token) <> 64 then return '[]'::jsonb; end if;
  select c.user_id into owner from public.coach_pages c join public.coach_page_snapshots s using (user_id)
  where c.status = 'shared' and c.token = p_token;
  if owner is null then return '[]'::jsonb; end if;
  toks := coach_private.learner_tokens(owner);
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', case when coach_private.public_text_error(x.name, toks) is null then x.name else 'Class group' end,
      'seats', case when coach_private.trial_seats_free(x.id, null) > 0 then 'open' else 'full' end) order by x.name, x.id)
    from (select b.id, b.name from public.batches b join public.academies a on a.id = b.academy_id where a.owner_id = owner and b.archived_at is null order by b.name, b.id limit 50) x), '[]'::jsonb);
end $$;
create or replace function public.submit_visitor_request_v2(p_token text, batch_in uuid, kind_in text, child_in text, age_in integer, parent_in text, phone_in text, note_in text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare owner uuid; n text := btrim(coalesce(child_in, '')); pa text := btrim(coalesce(parent_in, '')); t text := nullif(btrim(coalesce(note_in, '')), ''); ph text := btrim(coalesce(phone_in, '')); pn text;
begin
  if p_token is null or length(p_token) <> 64 then return false; end if;
  select c.user_id into owner from public.coach_pages c where c.status = 'shared' and c.token = p_token;
  if owner is null then return false; end if;
  if kind_in is null or kind_in not in ('trial','waitlist') or age_in is null or age_in not between 2 and 17 then return false; end if;
  if batch_in is null or not exists (select 1 from public.batches b join public.academies a on a.id = b.academy_id where b.id = batch_in and a.owner_id = owner and b.archived_at is null) then return false; end if;
  if char_length(n) not between 1 and 80 or char_length(pa) not between 1 and 40 or ph !~ '^\+?[0-9]{10,13}$' or (t is not null and char_length(t) > 200) then return false; end if;
  if n !~ '[^\s\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]' or pa !~ '[^\s\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]' then return false; end if;
  if not coach_private.page_text_ok(n) or not coach_private.page_text_ok(pa) or (t is not null and not coach_private.page_text_ok(t)) then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text, 11)); -- same lock as v1, so limits hold across both
  pn := right(regexp_replace(ph, '[^0-9]', '', 'g'), 10);
  if exists (select 1 from public.visitor_requests v where v.coach_user_id = owner and v.batch_id = batch_in and v.created_at > now() - interval '1 day'
             and right(regexp_replace(v.guardian_phone, '[^0-9]', '', 'g'), 10) = pn
             and lower(regexp_replace(btrim(v.child_name), '\s+', ' ', 'g')) = lower(regexp_replace(n, '\s+', ' ', 'g'))) then
    return true; -- already received: same answer, nothing stored twice
  end if;
  if (select count(*) from public.visitor_requests where coach_user_id = owner and status = 'new') >= 20 then return false; end if;
  if (select count(*) from public.visitor_requests where coach_user_id = owner and status = 'new' and created_at > now() - interval '1 hour') >= 10 then return false; end if;
  if (select count(*) from public.visitor_requests where coach_user_id = owner and right(regexp_replace(guardian_phone, '[^0-9]', '', 'g'), 10) = pn and created_at > now() - interval '1 day') >= 3 then return false; end if;
  insert into public.visitor_requests(coach_user_id, child_name, guardian_phone, note, batch_id, child_age, parent_first_name, kind) values (owner, n, ph, t, batch_in, age_in, pa, kind_in);
  return true;
end $$;
create or replace function public.public_coach_page_v2(p_ref text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid; s public.coach_page_snapshots; nm text;
begin
  if p_ref is null or char_length(p_ref) not between 3 and 64 then return null; end if;
  if p_ref ~ '^[A-Za-z0-9]{64}$' then
    select c.user_id into owner from public.coach_pages c join public.coach_page_snapshots x using (user_id)
    where c.status = 'shared' and c.token = p_ref;
  else
    select x.user_id into owner from public.coach_page_snapshots x join public.coach_pages c using (user_id)
    where c.status = 'shared' and x.slug = lower(p_ref);
  end if;
  if owner is null then return null; end if;
  select * into s from public.coach_page_snapshots where user_id = owner;
  select name into nm from public.provider_profiles where user_id = owner;
  return jsonb_build_object('coach_name', nm, 'activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note,
    'experience', s.experience, 'qualifications', s.qualifications, 'philosophy', s.philosophy, 'teaching_modes', to_jsonb(s.teaching_modes), 'programmes', s.programmes,
    'contact_channels', to_jsonb(s.contact_channels), 'photo_path', s.photo_path, 'theme_key', s.theme_key, 'pack', s.pack, 'slug', s.slug,
    'timings', coach_private.page_timings(owner));
end $$;
-- SELF-CHECK (generated by src/coachpage/sqlSeal.mjs; re-run it after any edit of this file)
do $chk$ begin
  if (select md5(prosrc) from pg_proc where oid = 'public.get_shared_coach_page(text)'::regprocedure) is distinct from 'beaf5eade9e537f40d61330ea7a4271c' then
    raise exception '202612160911_fb16_s2_b: body of public.get_shared_coach_page differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.submit_visitor_request(text, text, text, text)'::regprocedure) is distinct from 'ef969e663fc64728fc2605e68aae4201' then
    raise exception '202612160911_fb16_s2_b: body of public.submit_visitor_request differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.get_shared_page_batches(text)'::regprocedure) is distinct from '3218041259f1dacf8e35148a875450be' then
    raise exception '202612160911_fb16_s2_b: body of public.get_shared_page_batches differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.submit_visitor_request_v2(text, uuid, text, text, integer, text, text, text)'::regprocedure) is distinct from 'aacf3c5fe73f3b58cccca622b7c77e30' then
    raise exception '202612160911_fb16_s2_b: body of public.submit_visitor_request_v2 differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.public_coach_page_v2(text)'::regprocedure) is distinct from '11ef3c1be6503c444fbeb8040f3b69ca' then
    raise exception '202612160911_fb16_s2_b: body of public.public_coach_page_v2 differs from the reviewed file (transcription error); nothing applied';
  end if;
end $chk$;
commit;
