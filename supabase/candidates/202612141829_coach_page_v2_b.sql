-- CANDIDATE, NOT APPLIED. Coach Plus V4+ W3.1 (P146, lane L5b, 14 Dec 2026): coaching page v2, part b of 2 (publish, roster re-check, live
-- timings, guest read public_coach_page_v2, slug name check). Then part c (request by ref, private coach-photos storage). Apply AFTER 202612141829_coach_page_v2_a.sql. Full description and rollback:
-- header of part a. ASCII only, sealed (src/coachpage/sqlSeal.mjs).
begin;
-- P137 M2: slug against fused or look-alike learner names (client: slugNamesLearner in src/coachpage/pageV2.ts, same keys and order).
create or replace function coach_private.learner_names(owner uuid) returns text[] language plpgsql stable security definer set search_path = '' as $$
declare names text[]; more text[] := '{}';
begin
  select coalesce(array_agg(s.name), '{}') into names from public.students s join public.academies a on a.id = s.academy_id where a.owner_id = owner;
  if to_regclass('public.academy_staff') is not null then
    execute 'select coalesce(array_agg(s.name), ''{}'') from public.students s join public.academy_staff st on st.academy_id = s.academy_id where st.user_id = $1' into strict more using owner;
  end if;
  return names || more;
end $$;
create or replace function coach_private.slug_names_learner(slug text, names text[]) returns boolean language plpgsql immutable set search_path = '' as $$
declare keys text[]; segs text[]; w text;
begin
  if slug is null or slug = '' then return false; end if;
  select coalesce(array_agg(distinct x), '{}') into keys from (
    select regexp_replace(w0, '[^a-z0-9]', '', 'g') x from unnest(coalesce(names, '{}')) n, regexp_split_to_table(coach_private.name_key(n), '\s+') w0
    union all select p0 from unnest(coalesce(names, '{}')) n, regexp_split_to_table(coach_private.name_key(n), '[^a-z0-9]+') p0
    union all select regexp_replace(coach_private.name_key(n), '[^a-z0-9]', '', 'g') from unnest(coalesce(names, '{}')) n) y where length(x) >= 2;
  -- Two readings: digits as look-alike letters ("kab1r"), and digits as separators ("kabir2015", "riya7").
  foreach segs slice 1 in array array[string_to_array(translate(slug, '013457', 'oieast'), '-')] loop
    for i in 1..cardinality(segs) loop
      w := '';
      for j in i..cardinality(segs) loop
        w := w || segs[j];
        if w = any (keys) or (w like '%s' and left(w, -1) = any (keys)) then return true; end if;
      end loop;
    end loop;
  end loop;
  segs := array(select x from unnest(regexp_split_to_array(slug, '[-0-9]+')) x where x <> '');
  for i in 1..coalesce(cardinality(segs), 0) loop
    w := '';
    for j in i..cardinality(segs) loop
      w := w || segs[j];
      if w = any (keys) or (w like '%s' and left(w, -1) = any (keys)) then return true; end if;
    end loop;
  end loop;
  return false;
end $$;

-- The only writer of a published record. All-or-nothing over V4 and v2 fields; theme and pack come from the persona at publish time.
create or replace function public.publish_coach_page() returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.coach_pages; errs jsonb; ver integer; th text; pk text;
begin
  if not coach_private.caller_email_verified() or not exists (select 1 from public.provider_profiles where user_id = auth.uid() and status = 'verified') then raise exception 'Get verified first' using errcode = '42501'; end if;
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

-- Roster/staff re-check over V4 and v2 published fields. Failing text is blanked, a failing slug is cleared (the token link keeps working),
-- a failing programme name drops that programme, a failing outcome drops that outcome; a failing Activity takes the page down (W3.0).
create or replace function coach_private.recheck_published_page(owner uuid, tokens text[]) returns integer language plpgsql security definer set search_path = '' as $$
declare s public.coach_page_snapshots; errs jsonb; k text;
begin
  perform 1 from public.coach_pages where user_id = owner for update;
  select * into s from public.coach_page_snapshots where user_id = owner for update;
  if not found then return 0; end if;
  errs := coach_private.page_field_errors(jsonb_build_object('activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note)
    || coach_private.flatten_v2(s.experience, s.qualifications, s.philosophy, s.slug, s.programmes), tokens);
  if s.slug is not null and not errs ? 'slug' and coach_private.slug_names_learner(s.slug, coach_private.learner_names(owner)) then
    errs := errs || jsonb_build_object('slug', coach_private.page_field_message('child')); end if;
  if errs = '{}'::jsonb then return 0; end if;
  for k in select jsonb_object_keys(errs) loop
    insert into public.coach_page_removals (user_id, field, reason) values (owner, k, errs->>k) on conflict (user_id, field) do update set reason = excluded.reason, removed_at = now();
  end loop;
  update public.coach_page_snapshots set activity = case when errs ? 'activity' then '' else activity end, about = case when errs ? 'about' then '' else about end,
    age_group = case when errs ? 'age_group' then '' else age_group end, area = case when errs ? 'area' then '' else area end, price_note = case when errs ? 'price_note' then '' else price_note end,
    experience = case when errs ? 'experience' then '' else experience end, qualifications = case when errs ? 'qualifications' then '' else qualifications end,
    philosophy = case when errs ? 'philosophy' then '' else philosophy end, slug = case when errs ? 'slug' then null else slug end,
    programmes = coalesce((select jsonb_agg(jsonb_build_object('name', e->>'name', 'outcomes', coalesce((select jsonb_agg(o order by j) from jsonb_array_elements(e->'outcomes') with ordinality u(o, j)
          where not errs ? ('programmes.' || (i - 1) || '.outcomes.' || (j - 1))), '[]'::jsonb)) order by i)
        from jsonb_array_elements(programmes) with ordinality t(e, i) where not errs ? ('programmes.' || (i - 1) || '.name')), '[]'::jsonb)
  where user_id = owner;
  if errs ? 'activity' then update public.coach_pages set status = 'off', token = null, shared_at = null where user_id = owner; end if;
  return (select count(*) from jsonb_object_keys(errs));
end $$;

-- 8.07 / 8.13: live timings. Upcoming (next 14 days) scheduled classes of the owner's batches ticked "show on page", as day, time and length in the
-- academy's time zone. The label passes the public validator or reads "Class group". Seats only when entered. No enrolment or child count.
create or replace function coach_private.page_timings(owner uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare toks text[] := coach_private.learner_tokens(owner);
begin
  return coalesce((select jsonb_agg(jsonb_build_object('label', x.label, 'day', x.day, 'time', x.tm, 'minutes', x.mins, 'seats', x.seats) order by x.dow, x.tm, x.label)
    from (select distinct case when coach_private.public_text_error(b.name, toks) is null then b.name else 'Class group' end as label,
            to_char(cs.starts_at at time zone a.timezone, 'Dy') as day, extract(isodow from cs.starts_at at time zone a.timezone)::int as dow,
            to_char(cs.starts_at at time zone a.timezone, 'HH24:MI') as tm, (extract(epoch from cs.ends_at - cs.starts_at) / 60)::int as mins, b.page_seats as seats
          from public.batches b join public.academies a on a.id = b.academy_id join public.class_sessions cs on cs.batch_id = b.id and cs.academy_id = b.academy_id
          where a.owner_id = owner and b.show_on_page and b.archived_at is null and cs.status = 'scheduled' and cs.starts_at >= now() and cs.starts_at < now() + interval '14 days'
          limit 50) x), '[]'::jsonb);
end $$;

-- Guests: by 64-character token (unlisted) or by slug (D-V4P-03). Snapshot only; unknown, unpublished, unverified-owner and draft-only refs -> null.
create or replace function public.public_coach_page_v2(p_ref text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid; s public.coach_page_snapshots; nm text;
begin
  if p_ref is null or char_length(p_ref) not between 3 and 64 then return null; end if;
  if p_ref ~ '^[A-Za-z0-9]{64}$' then
    select c.user_id into owner from public.coach_pages c join public.coach_page_snapshots x using (user_id) join public.provider_profiles pp using (user_id)
    where c.status = 'shared' and pp.status = 'verified' and c.token = p_ref;
  else
    select x.user_id into owner from public.coach_page_snapshots x join public.coach_pages c using (user_id) join public.provider_profiles pp using (user_id)
    where c.status = 'shared' and pp.status = 'verified' and x.slug = lower(p_ref);
  end if;
  if owner is null then return null; end if;
  select * into s from public.coach_page_snapshots where user_id = owner;
  select name into nm from public.provider_profiles where user_id = owner;
  return jsonb_build_object('coach_name', nm, 'activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note,
    'experience', s.experience, 'qualifications', s.qualifications, 'philosophy', s.philosophy, 'teaching_modes', to_jsonb(s.teaching_modes), 'programmes', s.programmes,
    'contact_channels', to_jsonb(s.contact_channels), 'photo_path', s.photo_path, 'theme_key', s.theme_key, 'pack', s.pack, 'slug', s.slug,
    'timings', coach_private.page_timings(owner));
end $$;



revoke all on function coach_private.recheck_published_page(uuid, text[]), coach_private.page_timings(uuid), coach_private.learner_names(uuid), coach_private.slug_names_learner(text, text[]) from public, anon, authenticated;
revoke all on function public.publish_coach_page(), public.public_coach_page_v2(text) from public, anon, authenticated;
grant execute on function public.publish_coach_page() to authenticated;
grant execute on function public.public_coach_page_v2(text) to anon, authenticated;
-- SELF-CHECK (generated by src/coachpage/sqlSeal.mjs; re-run it after any edit of this file)
do $chk$ begin
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.learner_names(uuid)'::regprocedure) is distinct from '567d30168e8ee1a79706a39eba9660b7' then
    raise exception '202612141829_coach_page_v2_b: body of coach_private.learner_names differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.slug_names_learner(text, text[])'::regprocedure) is distinct from '32bb0295b5adab58bfc2770ec57bddee' then
    raise exception '202612141829_coach_page_v2_b: body of coach_private.slug_names_learner differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.publish_coach_page()'::regprocedure) is distinct from 'f6cbcb4455fdaf39193f19f35c3d8457' then
    raise exception '202612141829_coach_page_v2_b: body of public.publish_coach_page differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.recheck_published_page(uuid, text[])'::regprocedure) is distinct from '618a8f9a2a800c60f4f92690a765795e' then
    raise exception '202612141829_coach_page_v2_b: body of coach_private.recheck_published_page differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.page_timings(uuid)'::regprocedure) is distinct from '94670fa0ea7add335481a0558526e64d' then
    raise exception '202612141829_coach_page_v2_b: body of coach_private.page_timings differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.public_coach_page_v2(text)'::regprocedure) is distinct from '79e1fb57026f302eef190025ea97b830' then
    raise exception '202612141829_coach_page_v2_b: body of public.public_coach_page_v2 differs from the reviewed file (transcription error); nothing applied';
  end if;
end $chk$;
commit;
