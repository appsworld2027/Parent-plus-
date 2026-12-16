-- CANDIDATE, NOT APPLIED. FB16 stage S2 (founder decisions D3 and D5, 16 Dec 2026), part c of 3: public read side 2: slug/token resolution, published photo, FAQ and page-event counters no longer need a Verified owner.
-- Plain English: until now a coach page could only be published, and only be read by the public, while the coach's provider profile was "verified".
--   Verification is parked (D3), so that gate is removed. Everything else stays shut: guests still read ONLY the published snapshot of a page whose status is
--   shared, with a 64-character token or a slug; no child data, contact or address; only the page owner writes (auth.uid(), no user id parameter); the e-mail
--   check stays; unpublish still switches the page off and drops the snapshot. The only change in each function is that the join to provider_profiles and the
--   status = 'verified' test are gone. Functions here: coach_private.page_token_for_ref, coach_photo_published, coach_private.photo_published, publish_coach_faq, get_shared_coach_faq, record_page_event, get_shared_coach_faq_by_ref.
-- Additive: CREATE OR REPLACE only (same names, arguments and return types); no table, column or data change. Apply AFTER 202612160800 and the part before this one.
-- SECURITY DEFINER review (AGENTS C9): every function keeps set search_path = '' and fully qualified names; CREATE OR REPLACE keeps each function's existing
--   EXECUTE grants (no grant is widened; tests/v4plus/fb16-s2-publish-db.test.ts compares proacl before and after). Guest functions stay anon-executable only
--   where they already were.
-- Residual risk: a page owner with no provider profile has no name for 'coach_name' (null) until stage S3 supplies the lean profile name.
-- ROLLBACK: re-run the create or replace function blocks of: 202612141829_coach_page_v2_c; 202612160300; 202612141840; 202612141875; 202612151910.
begin;
create or replace function coach_private.page_token_for_ref(p_ref text) returns text language sql stable security definer set search_path = '' as $$
  select c.token from public.coach_pages c join public.coach_page_snapshots x using (user_id)
  where c.status = 'shared' and p_ref is not null and char_length(p_ref) between 3 and 64
    and (c.token = p_ref or (p_ref !~ '^[A-Za-z0-9]{64}$' and x.slug = lower(p_ref)))
  limit 1
$$;
create or replace function public.coach_photo_published(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.coach_page_snapshots s join public.coach_pages c using (user_id)
    where s.photo_path = p_name and c.status = 'shared')
$$;
create or replace function coach_private.photo_published(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(p_name ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{1,60}\.(jpg|jpeg|png|webp)$', false) and exists (
    select 1 from public.coach_page_snapshots s join public.coach_pages c using (user_id)
    where s.photo_path = p_name and c.status = 'shared')
$$;
create or replace function public.publish_coach_faq() returns jsonb language plpgsql security definer set search_path = '' as $$
declare drafts jsonb; errs jsonb;
begin
  if not coach_private.caller_email_verified() then raise exception 'Get verified first' using errcode = '42501'; end if;
  -- Same row lock as publish_coach_page and the roster re-check, so a learner added during publish is re-checked after it commits.
  perform 1 from public.coach_pages where user_id = auth.uid() and status = 'shared' for update;
  if not found or not exists (select 1 from public.coach_page_snapshots where user_id = auth.uid()) then raise exception 'Publish your page first' using errcode = '22023'; end if;
  select coalesce(jsonb_object_agg(intent, answer), '{}'::jsonb) into drafts from public.coach_faq where user_id = auth.uid() and btrim(answer) <> '';
  errs := coach_private.faq_field_errors(drafts, coach_private.learner_tokens(auth.uid()));
  if errs <> '{}'::jsonb then return public.get_my_coach_faq() || jsonb_build_object('published', false, 'field_errors', errs); end if;
  delete from public.coach_faq_published where user_id = auth.uid();
  insert into public.coach_faq_published (user_id, intent, answer) select auth.uid(), e.key, btrim(e.value #>> '{}') from jsonb_each(drafts) e;
  delete from public.coach_faq_removals where user_id = auth.uid();
  return public.get_my_coach_faq() || jsonb_build_object('published', true, 'field_errors', '{}'::jsonb);
end $$;
create or replace function public.get_shared_coach_faq(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select (select coalesce(jsonb_object_agg(f.intent, f.answer), '{}'::jsonb) from public.coach_faq_published f where f.user_id = c.user_id)
  from public.coach_pages c join public.coach_page_snapshots s using (user_id)
  where c.status = 'shared' and p_token is not null and length(p_token) = 64 and c.token = p_token;
$$;
create or replace function public.record_page_event(p_token text, p_kind text, p_question text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare owner uuid; d date := coach_private.page_stats_today(); k text; qs jsonb;
begin
  if p_kind is null or p_kind not in ('view', 'question') then return; end if;
  select c.user_id into owner
  from public.coach_pages c join public.coach_page_snapshots s using (user_id)
  where c.status = 'shared' and p_token is not null and length(p_token) = 64 and c.token = p_token;
  if owner is null then return; end if;
  insert into public.coach_page_daily_stats(user_id, day) values (owner, d) on conflict (user_id, day) do nothing;
  select questions into qs from public.coach_page_daily_stats where user_id = owner and day = d for update;
  if p_kind = 'view' then
    update public.coach_page_daily_stats set views = least(views + 1, 1000000), updated_at = now() where user_id = owner and day = d;
  else
    k := case when p_question ~ '^[a-z][a-z_]{0,31}$' then p_question else 'other' end;
    if k <> 'other' and not (qs ? k) and (select count(*) from jsonb_object_keys(qs) j where j <> 'other') >= 11 then k := 'other'; end if;
    update public.coach_page_daily_stats
      set questions = jsonb_set(questions, array[k], to_jsonb(least(coalesce((questions ->> k)::integer, 0) + 1, 1000000))), updated_at = now()
      where user_id = owner and day = d;
  end if;
end $$;
create or replace function public.get_shared_coach_faq_by_ref(p_ref text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid;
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
  return (select coalesce(jsonb_object_agg(f.intent, f.answer), '{}'::jsonb) from public.coach_faq_published f where f.user_id = owner);
end $$;
-- SELF-CHECK (generated by src/coachpage/sqlSeal.mjs; re-run it after any edit of this file)
do $chk$ begin
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.page_token_for_ref(text)'::regprocedure) is distinct from '1176a15f7bf45e1fe6c77edf42218e2c' then
    raise exception '202612160912_fb16_s2_c: body of coach_private.page_token_for_ref differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.coach_photo_published(text)'::regprocedure) is distinct from '306bbee206847f019f55cfc262141695' then
    raise exception '202612160912_fb16_s2_c: body of public.coach_photo_published differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.photo_published(text)'::regprocedure) is distinct from '7cc19d61200b4885e45dc08f13ee52a0' then
    raise exception '202612160912_fb16_s2_c: body of coach_private.photo_published differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.publish_coach_faq()'::regprocedure) is distinct from '0f0560a52f6e6597684f356a2f6ec60a' then
    raise exception '202612160912_fb16_s2_c: body of public.publish_coach_faq differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.get_shared_coach_faq(text)'::regprocedure) is distinct from 'a33e61ccd9dbd717482b14408703e33d' then
    raise exception '202612160912_fb16_s2_c: body of public.get_shared_coach_faq differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.record_page_event(text, text, text)'::regprocedure) is distinct from 'e72af8d9da0b2123e6ce20bfd74fac37' then
    raise exception '202612160912_fb16_s2_c: body of public.record_page_event differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.get_shared_coach_faq_by_ref(text)'::regprocedure) is distinct from 'e2a40a4ec480d303f7be5022c99a1b33' then
    raise exception '202612160912_fb16_s2_c: body of public.get_shared_coach_faq_by_ref differs from the reviewed file (transcription error); nothing applied';
  end if;
end $chk$;
commit;
