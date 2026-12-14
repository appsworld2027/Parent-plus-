-- CANDIDATE, NOT APPLIED. Coach Plus V4+ W3.1 (P146, lane L5b, 14 Dec 2026): coaching page v2 (8.02, 8.05, 8.06, 8.07, 8.09, 8.13, 10.12, 16.07;
-- D-V4P-03 readable slug; D-V4P-13 the coach's own photo, never children's). Builds on W3.0 (202612141826 snapshot): every new public field is
--  (a) saved to the draft row only (public.coach_pages, new columns), (b) validated by publish_coach_page through page_field_errors (all-or-nothing,
--  field errors keyed per field: experience, qualifications, philosophy, slug, programmes.<i>.name, programmes.<i>.outcomes.<j>), (c) copied into the
--  snapshot (public.coach_page_snapshots, new columns), (d) re-checked by recheck_published_page after a roster or staff change, and (e) read by
--  guests only through public_coach_page_v2, from the snapshot. Timings (8.07, 8.13) stay live: upcoming scheduled classes of batches the coach
--  ticked "show on page"; seats only when the coach entered them; never an enrolment or child count.
-- Slug (D-V4P-03): 3-40 lower-case letters/digits with single hyphens, not reserved, unique across drafts and snapshots, validated as words by
--  the public validator at publish (no child names, contact details or claims). Served only while the page is shared (snapshot row exists).
-- Contact channels (10.12): only flags ("whatsapp", "call"); no phone number or handle leaves the server; the in-app request is always offered.
-- Photo (D-V4P-13): a path in the coach's own folder of storage bucket coach-photos, set only with the explicit "no children in this photo"
--  confirmation; published only through the snapshot. Bucket and storage policies are created only where storage.buckets exists.
-- Additive: new columns, functions and an index. One constraint is widened: coach_page_removals.field also accepts the new field keys.
-- Depends on 202612131800_coach_persona (read when present, for theme and pack), 202612141825..1828. Validated on PGlite only
-- (tests/v4plus/coach-page-v4plus-db.test.ts). Must apply AFTER 1825-1828.
-- Rollback: re-create get_my_coach_page, publish_coach_page, page_field_errors and recheck_published_page from 202612141826 FIRST, then drop
-- public.public_coach_page_v2(text), public.save_coach_page_v2(jsonb), public.set_batch_on_page(uuid,boolean,integer),
-- public.set_coach_page_photo(text,boolean), coach_private.page_timings(uuid), coach_private.flatten_v2(text,text,text,text,jsonb),
-- coach_private.programmes_ok(jsonb), then the new columns. Draft text is never deleted by this candidate.
begin;

create function coach_private.programmes_ok(p jsonb) returns boolean language plpgsql immutable set search_path = '' as $$
declare e jsonb; o jsonb;
begin
  if p is null or jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 6 then return false; end if;
  for e in select x from jsonb_array_elements(p) x loop
    if jsonb_typeof(e) <> 'object' or (select count(*) from jsonb_object_keys(e)) <> 2 or jsonb_typeof(e->'name') is distinct from 'string'
       or char_length(btrim(e->>'name')) not between 1 and 60 or jsonb_typeof(e->'outcomes') is distinct from 'array' or jsonb_array_length(e->'outcomes') > 5 then return false; end if;
    for o in select y from jsonb_array_elements(e->'outcomes') y loop
      if jsonb_typeof(o) <> 'string' or char_length(btrim(o #>> '{}')) not between 1 and 80 then return false; end if;
    end loop;
  end loop;
  return true;
end $$;

alter table public.coach_pages
  add column slug text check (slug is null or (char_length(slug) between 3 and 40 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and slug <> all (array['admin','api','app','auth','c','coach','coaches','help','login','logout','new','page','parent','parents','settings','signup','support','www']))),
  add column experience text not null default '' check (char_length(experience) <= 300),
  add column qualifications text not null default '' check (char_length(qualifications) <= 300),
  add column philosophy text not null default '' check (char_length(philosophy) <= 400),
  add column teaching_modes text[] not null default '{}' check (teaching_modes <@ array['online','offline','home']::text[]),
  add column programmes jsonb not null default '[]'::jsonb check (coach_private.programmes_ok(programmes)),
  add column contact_channels text[] not null default '{}' check (contact_channels <@ array['whatsapp','call']::text[]),
  add column photo_path text check (photo_path is null or photo_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{1,60}\.(jpg|jpeg|png|webp)$'),
  add column photo_confirmed_at timestamptz;
create unique index coach_pages_slug_key on public.coach_pages (slug) where slug is not null;

alter table public.coach_page_snapshots
  add column slug text, add column experience text not null default '', add column qualifications text not null default '', add column philosophy text not null default '',
  add column teaching_modes text[] not null default '{}', add column programmes jsonb not null default '[]'::jsonb, add column contact_channels text[] not null default '{}',
  add column photo_path text, add column theme_key text, add column pack text not null default 'general';
create unique index coach_page_snapshots_slug_key on public.coach_page_snapshots (slug) where slug is not null;

alter table public.coach_page_removals drop constraint coach_page_removals_field_check,
  add constraint coach_page_removals_field_check check (field ~ '^(activity|about|age_group|area|price_note|experience|qualifications|philosophy|slug|programmes\.[0-5]\.(name|outcomes\.[0-4]))$');

-- 8.07: the coach ticks which batches appear on the page; seats only if entered.
alter table public.batches add column show_on_page boolean not null default false, add column page_seats integer check (page_seats is null or page_seats between 0 and 99);

-- Every v2 public text as one key per field (client: flattenV2 in src/coachpage/pageV2.ts). The slug is read as words.
create function coach_private.flatten_v2(experience text, qualifications text, philosophy text, slug text, programmes jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object('experience', nullif(btrim(experience), ''), 'qualifications', nullif(btrim(qualifications), ''), 'philosophy', nullif(btrim(philosophy), ''),
      'slug', replace(nullif(slug, ''), '-', ' ')))
    || coalesce((select jsonb_object_agg(k, v) from (
        select 'programmes.' || (i - 1) || '.name' k, to_jsonb(btrim(e->>'name')) v from jsonb_array_elements(coalesce(programmes, '[]'::jsonb)) with ordinality t(e, i)
        union all
        select 'programmes.' || (i - 1) || '.outcomes.' || (j - 1), to_jsonb(btrim(o)) from jsonb_array_elements(coalesce(programmes, '[]'::jsonb)) with ordinality t(e, i),
          jsonb_array_elements_text(e->'outcomes') with ordinality u(o, j)) x), '{}'::jsonb)
$$;

-- Field errors over EVERY key of v (W3.0 passed the five V4 fields; v2 adds its keys). Same messages; cross-field phone check over all keys.
create or replace function coach_private.page_field_errors(v jsonb, tokens text[]) returns jsonb language plpgsql immutable set search_path = '' as $$
declare errs jsonb; k text;
begin
  select coalesce(jsonb_object_agg(x.f, coach_private.page_field_message(e->>'kind')), '{}'::jsonb) into errs
  from jsonb_each_text(v) x(f, val), coach_private.public_text_error(x.val, tokens) e where e is not null;
  for k in
    with runs as (select x.f, array_to_string(g, '') d from jsonb_each_text(v) x(f, val),
        coach_private.digit_runs(coach_private.normalise_public_text(lower(coach_private.fold_text(x.val)))) g)
    select distinct y.f from runs a join runs b on a.f <> b.f and length(a.d) between 3 and 7 and length(b.d) between 3 and 7 and (a.d || b.d) ~ '^(91|0)?[6-9][0-9]{9}$',
      lateral (values (a.f), (b.f)) y(f)
  loop
    if not errs ? k then errs := errs || jsonb_build_object(k, coach_private.page_field_message('contact')); end if;
  end loop;
  return errs;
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
  return jsonb_build_object('eligible', exists (select 1 from public.provider_profiles where user_id = auth.uid() and status = 'verified'),
    'status', coalesce(p.status, 'off'), 'token', p.token, 'shared_at', p.shared_at, 'values', vals, 'v2', d2,
    'published', case when s.user_id is null then null else snap || s2 || jsonb_build_object('version', s.version, 'published_at', s.published_at, 'theme_key', s.theme_key, 'pack', s.pack) end,
    'unpublished_changes', s.user_id is not null and (vals is distinct from snap or d2 is distinct from s2),
    'removed', coalesce((select jsonb_agg(jsonb_build_object('field', r.field, 'reason', r.reason, 'removed_at', r.removed_at) order by r.field) from public.coach_page_removals r where r.user_id = auth.uid()), '[]'::jsonb));
end $$;

-- Draft only. Structure is enforced by the column checks (22023); text content is checked at publish (field errors).
create function public.save_coach_page_v2(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare new_slug text;
begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  if p is null or jsonb_typeof(p) <> 'object' then raise exception 'Invalid page' using errcode = '22023'; end if;
  perform 1 from public.coach_pages where user_id = auth.uid() for update;
  if not found then raise exception 'Save a page first' using errcode = '22023'; end if;
  new_slug := nullif(btrim(coalesce(p->>'slug', '')), '');
  if new_slug is not null and (exists (select 1 from public.coach_pages where slug = new_slug and user_id <> auth.uid())
      or exists (select 1 from public.coach_page_snapshots where slug = new_slug and user_id <> auth.uid())) then
    raise exception 'That link name is taken. Try another.' using errcode = '23505';
  end if;
  begin
    update public.coach_pages set slug = new_slug, experience = btrim(coalesce(p->>'experience', '')), qualifications = btrim(coalesce(p->>'qualifications', '')),
      philosophy = btrim(coalesce(p->>'philosophy', '')),
      -- Unknown values fail the column check (22023); known values are stored once each, in a fixed order.
      teaching_modes = coalesce((select array_agg(m order by array_position(array['online','offline','home','?'], case when m in ('online','offline','home') then m else '?' end), m)
        from (select distinct m from jsonb_array_elements_text(coalesce(p->'teaching_modes', '[]'::jsonb)) m) d), '{}'),
      contact_channels = coalesce((select array_agg(m order by array_position(array['whatsapp','call','?'], case when m in ('whatsapp','call') then m else '?' end), m)
        from (select distinct m from jsonb_array_elements_text(coalesce(p->'contact_channels', '[]'::jsonb)) m) d), '{}'),
      programmes = case when jsonb_typeof(coalesce(p->'programmes', '[]'::jsonb)) <> 'array' then null else coalesce((select jsonb_agg(case when jsonb_typeof(e) = 'object' and jsonb_typeof(e->'outcomes') = 'array'
          then jsonb_build_object('name', btrim(e->>'name'), 'outcomes', (select coalesce(jsonb_agg(case when jsonb_typeof(o) = 'string' then to_jsonb(btrim(o #>> '{}')) else o end order by j), '[]'::jsonb)
            from jsonb_array_elements(e->'outcomes') with ordinality u(o, j))) else e end order by i) from jsonb_array_elements(coalesce(p->'programmes', '[]'::jsonb)) with ordinality t(e, i)), '[]'::jsonb) end,
      updated_at = now()
    where user_id = auth.uid();
  exception
    when check_violation or not_null_violation then raise exception 'Invalid page' using errcode = '22023';
    when unique_violation then raise exception 'That link name is taken. Try another.' using errcode = '23505';
  end;
  return public.get_my_coach_page();
end $$;

-- 8.07: tick a batch for the page, with optional seats. Owner of the batch's academy only.
create function public.set_batch_on_page(p_batch uuid, p_show boolean, p_seats integer) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not coach_private.caller_email_verified() or not exists (select 1 from public.batches b join public.academies a on a.id = b.academy_id where b.id = p_batch and a.owner_id = auth.uid()) then
    raise exception 'Not allowed' using errcode = '42501'; end if;
  begin
    update public.batches set show_on_page = coalesce(p_show, false), page_seats = p_seats where id = p_batch;
  exception when check_violation then raise exception 'Seats must be 0 to 99' using errcode = '22023';
  end;
end $$;

-- D-V4P-13: the coach's own photo, only with the explicit "no children in this photo" confirmation; draft only (publish copies it).
create function public.set_coach_page_photo(p_path text, p_no_children boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  if p_path is null then
    update public.coach_pages set photo_path = null, photo_confirmed_at = null, updated_at = now() where user_id = auth.uid();
  else
    if not coalesce(p_no_children, false) then raise exception 'Confirm there are no children in this photo' using errcode = '22023'; end if;
    if p_path !~ ('^' || auth.uid()::text || '/[A-Za-z0-9_-]{1,60}\.(jpg|jpeg|png|webp)$') then raise exception 'Invalid photo' using errcode = '22023'; end if;
    update public.coach_pages set photo_path = p_path, photo_confirmed_at = now(), updated_at = now() where user_id = auth.uid();
  end if;
  if not found then raise exception 'Save a page first' using errcode = '22023'; end if;
  return public.get_my_coach_page();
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
create function coach_private.page_timings(owner uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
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

-- Guests: by 64-character token (unlisted) or by slug (D-V4P-03). Snapshot only; unknown, unpublished, unverified-owner and draft-only refs → null.
create function public.public_coach_page_v2(p_ref text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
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
    'timings', coach_private.page_timings(owner),
    -- The visitor request form (V4 visitor_v4) is keyed by the page token; a slug page carries it so guests can still send a request.
    'request_ref', (select token from public.coach_pages where user_id = owner));
end $$;

-- D-V4P-13 storage: a public-read bucket (guests see a published photo), writes only into the coach's own folder; images up to 2 MB.
do $$ begin
  if to_regclass('storage.buckets') is not null then
    execute $q$insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('coach-photos', 'coach-photos', true, 2097152, array['image/jpeg','image/png','image/webp'])
      on conflict (id) do nothing$q$;
    execute 'drop policy if exists coach_photos_own_write on storage.objects';
    execute $q$create policy coach_photos_own_write on storage.objects for insert to authenticated with check (bucket_id = 'coach-photos' and split_part(name, '/', 1) = auth.uid()::text)$q$;
    execute 'drop policy if exists coach_photos_own_delete on storage.objects';
    execute $q$create policy coach_photos_own_delete on storage.objects for delete to authenticated using (bucket_id = 'coach-photos' and split_part(name, '/', 1) = auth.uid()::text)$q$;
  end if;
end $$;

revoke all on function coach_private.programmes_ok(jsonb), coach_private.flatten_v2(text, text, text, text, jsonb), coach_private.page_field_errors(jsonb, text[]),
  coach_private.recheck_published_page(uuid, text[]), coach_private.page_timings(uuid) from public, anon, authenticated;
revoke all on function public.get_my_coach_page(), public.publish_coach_page(), public.save_coach_page_v2(jsonb), public.set_batch_on_page(uuid, boolean, integer),
  public.set_coach_page_photo(text, boolean), public.public_coach_page_v2(text) from public, anon, authenticated;
grant execute on function public.get_my_coach_page(), public.publish_coach_page(), public.save_coach_page_v2(jsonb), public.set_batch_on_page(uuid, boolean, integer),
  public.set_coach_page_photo(text, boolean) to authenticated;
grant execute on function public.public_coach_page_v2(text) to anon, authenticated;
commit;
