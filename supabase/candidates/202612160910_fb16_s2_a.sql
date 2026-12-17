-- CANDIDATE, NOT APPLIED. FB16 stage S2 (founder decisions D3 and D5, 16 Dec 2026), part a of 3: publish side: the coach can save, draft and publish a page without a Verified profile; losing Verified no longer switches the page off.
-- Plain English: until now a coach page could only be published, and only be read by the public, while the coach's provider profile was "verified".
--   Verification is parked (D3), so that gate is removed. Everything else stays shut: guests still read ONLY the published snapshot of a page whose status is
--   shared, with a 64-character token or a slug; no child data, contact or address; only the page owner writes (auth.uid(), no user id parameter); the e-mail
--   check stays; unpublish still switches the page off and drops the snapshot. The only change in each function is that the join to provider_profiles and the
--   status = 'verified' test are gone. Functions here: coach_private.unshare_page_on_unverify() (now a no-op; trigger kept), get_my_coach_page, save_coach_page, ensure_coach_page_draft, publish_coach_page.
-- Additive: CREATE OR REPLACE only (same names, arguments and return types); no table, column or data change. Apply AFTER 202612160800 and the part before this one.
-- SECURITY DEFINER review (AGENTS C9): every function keeps set search_path = '' and fully qualified names; CREATE OR REPLACE keeps each function's existing
--   EXECUTE grants (no grant is widened; tests/v4plus/fb16-s2-publish-db.test.ts compares proacl before and after). Guest functions stay anon-executable only
--   where they already were.
-- Why an insert: coach_pages and its snapshot tables reference provider_profiles(user_id), so a coach who never filled the (now hidden) profile has no row to point at.
--   save_coach_page and ensure_coach_page_draft therefore create an EMPTY draft profile row (status draft, all defaults, nothing public) for the caller only, if missing.
-- Residual risk: a page owner with no provider profile has no name for 'coach_name' (null) until stage S3 supplies the lean profile name.
-- ROLLBACK: re-run the create or replace function blocks of: 202611290040 (unshare_page_on_unverify, save_coach_page); 202612141829_coach_page_v2_a (get_my_coach_page); 202612160800 (ensure_coach_page_draft); 202612141829_coach_page_v2_b (publish_coach_page).
begin;
create or replace function coach_private.unshare_page_on_unverify() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  return new;
end $$;
create or replace function public.get_my_coach_page() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.coach_pages; s public.coach_page_snapshots; vals jsonb; snap jsonb; d2 jsonb; s2 jsonb;
begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  select * into p from public.coach_pages where user_id = auth.uid();
  select * into s from public.coach_page_snapshots where user_id = auth.uid();
  vals := jsonb_build_object('activity', coalesce(p.activity, ''), 'about', coalesce(p.about, ''), 'age_group', coalesce(p.age_group, ''), 'area', coalesce(p.area, ''), 'price_note', coalesce(p.price_note, ''));
  snap := jsonb_build_object('activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note);
  d2 := jsonb_build_object('slug', coalesce(p.slug, ''), 'experience', coalesce(p.experience, ''), 'qualifications', coalesce(p.qualifications, ''), 'philosophy', coalesce(p.philosophy, ''),
    'teaching_modes', to_jsonb(coalesce(p.teaching_modes, '{}')), 'programmes', coalesce(p.programmes, '[]'::jsonb), 'contact_channels', to_jsonb(coalesce(p.contact_channels, '{}')), 'photo_path', p.photo_path);
  s2 := jsonb_build_object('slug', coalesce(s.slug, ''), 'experience', s.experience, 'qualifications', s.qualifications, 'philosophy', s.philosophy,
    'teaching_modes', to_jsonb(s.teaching_modes), 'programmes', s.programmes, 'contact_channels', to_jsonb(s.contact_channels), 'photo_path', s.photo_path);
  return jsonb_build_object('eligible', true,
    'photo_folder', p.photo_key,
    'status', coalesce(p.status, 'off'), 'token', p.token, 'shared_at', p.shared_at, 'values', vals, 'v2', d2,
    'published', case when s.user_id is null then null else snap || s2 || jsonb_build_object('version', s.version, 'published_at', s.published_at, 'theme_key', s.theme_key, 'pack', s.pack) end,
    'unpublished_changes', s.user_id is not null and (vals is distinct from snap or d2 is distinct from s2),
    'removed', coalesce((select jsonb_agg(jsonb_build_object('field', r.field, 'reason', r.reason, 'removed_at', r.removed_at) order by r.field) from public.coach_page_removals r where r.user_id = auth.uid()), '[]'::jsonb));
end $$;
create or replace function public.save_coach_page(p_activity text, p_about text, p_age_group text, p_area text, p_price_note text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  insert into public.provider_profiles (user_id) values (auth.uid()) on conflict (user_id) do nothing;
  insert into public.coach_pages (user_id, activity, about, age_group, area, price_note) values (auth.uid(), btrim(coalesce(p_activity, '')), btrim(coalesce(p_about, '')), btrim(coalesce(p_age_group, '')), btrim(coalesce(p_area, '')), btrim(coalesce(p_price_note, '')))
  on conflict (user_id) do update set activity = excluded.activity, about = excluded.about, age_group = excluded.age_group, area = excluded.area, price_note = excluded.price_note, updated_at = now();
  return public.get_my_coach_page();
exception when check_violation then raise exception 'Invalid page' using errcode = '22023';
end $$;
create or replace function public.ensure_coach_page_draft(p_activity text, p_about text, p_age_group text, p_area text, p_price_note text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare made integer;
begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  insert into public.provider_profiles (user_id) values (auth.uid()) on conflict (user_id) do nothing;
  if btrim(coalesce(p_activity, '')) = '' and btrim(coalesce(p_about, '')) = '' then raise exception 'Nothing to draft' using errcode = '22023'; end if;
  begin
    insert into public.coach_pages (user_id, activity, about, age_group, area, price_note)
    values (auth.uid(), btrim(coalesce(p_activity, '')), btrim(coalesce(p_about, '')), btrim(coalesce(p_age_group, '')), btrim(coalesce(p_area, '')), btrim(coalesce(p_price_note, '')))
    on conflict (user_id) do nothing;
    get diagnostics made = row_count;
  exception when check_violation then raise exception 'Invalid page' using errcode = '22023';
  end;
  return public.get_my_coach_page() || jsonb_build_object('created', made = 1);
end $$;
create or replace function public.publish_coach_page() returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.coach_pages; errs jsonb; ver integer; th text; pk text;
begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  select * into p from public.coach_pages where user_id = auth.uid() for update;
  if not found then raise exception 'Save a page first' using errcode = '22023'; end if;
  errs := coach_private.page_field_errors(jsonb_build_object('activity', p.activity, 'about', p.about, 'age_group', p.age_group, 'area', p.area, 'price_note', p.price_note)
    || coach_private.flatten_v2(p.experience, p.qualifications, p.philosophy, p.slug, p.programmes), coach_private.learner_tokens(auth.uid()));
  if p.slug is not null and not errs ? 'slug' and coach_private.slug_names_learner(p.slug, coach_private.learner_names(auth.uid())) then
    errs := errs || jsonb_build_object('slug', coach_private.page_field_message('child')); end if;
  if errs <> '{}'::jsonb then return public.get_my_coach_page() || jsonb_build_object('published', false, 'field_errors', errs); end if;
  if to_regclass('public.coach_persona') is not null then
    execute 'select theme_key, expertise[1] from public.coach_persona where user_id = $1' into th, pk using auth.uid();
  end if;
  if p.status = 'off' then
    update public.coach_pages set status = 'shared', token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), shared_at = now() where user_id = auth.uid();
  end if;
  insert into public.coach_page_snapshots as s (user_id, activity, about, age_group, area, price_note, slug, experience, qualifications, philosophy, teaching_modes, programmes, contact_channels, photo_path, theme_key, pack)
  values (auth.uid(), p.activity, p.about, p.age_group, p.area, p.price_note, p.slug, p.experience, p.qualifications, p.philosophy, p.teaching_modes, p.programmes, p.contact_channels, p.photo_path, th, coalesce(pk, 'general'))
  on conflict (user_id) do update set activity = excluded.activity, about = excluded.about, age_group = excluded.age_group, area = excluded.area, price_note = excluded.price_note,
    slug = excluded.slug, experience = excluded.experience, qualifications = excluded.qualifications, philosophy = excluded.philosophy, teaching_modes = excluded.teaching_modes,
    programmes = excluded.programmes, contact_channels = excluded.contact_channels, photo_path = excluded.photo_path, theme_key = excluded.theme_key, pack = excluded.pack,
    version = s.version + 1, published_at = now()
  returning version into ver;
  delete from public.coach_page_removals where user_id = auth.uid();
  return public.get_my_coach_page() || jsonb_build_object('published', true, 'version', ver, 'field_errors', '{}'::jsonb);
end $$;
-- SELF-CHECK (generated by src/coachpage/sqlSeal.mjs; re-run it after any edit of this file)
do $chk$ begin
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.unshare_page_on_unverify()'::regprocedure) is distinct from 'c557bae29cb665384877acdd6c55df92' then
    raise exception '202612160910_fb16_s2_a: body of coach_private.unshare_page_on_unverify differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.get_my_coach_page()'::regprocedure) is distinct from '42eb49411a20abc3472bb5ba55b14b97' then
    raise exception '202612160910_fb16_s2_a: body of public.get_my_coach_page differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.save_coach_page(text, text, text, text, text)'::regprocedure) is distinct from '59b0f64e7eea4aa568418902e84fbc02' then
    raise exception '202612160910_fb16_s2_a: body of public.save_coach_page differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.ensure_coach_page_draft(text, text, text, text, text)'::regprocedure) is distinct from 'ddaf1bb71e36b2fabef8a876c77a8fdb' then
    raise exception '202612160910_fb16_s2_a: body of public.ensure_coach_page_draft differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.publish_coach_page()'::regprocedure) is distinct from '6b327e76215f57cd8eed3866b35e33df' then
    raise exception '202612160910_fb16_s2_a: body of public.publish_coach_page differs from the reviewed file (transcription error); nothing applied';
  end if;
end $chk$;
commit;
