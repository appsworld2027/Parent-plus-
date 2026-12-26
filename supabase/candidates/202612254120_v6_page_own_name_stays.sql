-- CANDIDATE, NOT APPLIED. Coach Plus V6.5 (P318, 26 Dec 2026; V6-R-71). Founder, 26 Dec 2026, 18:01 UTC, "Keep link working": an address made from the coach's own name stays open when a child with that first name joins later.
-- WHY: until now such a child closed the address at once, and every printed code died, although the name in it was the coach's own, given before the child was there.
-- WHAT: 1. page_addresses.made: true only for an address that give_page_address makes from now on, from the coach's own name. One the coach typed, one of letters ("coach-drawing-bcdf") and one given before this file: false. It never turns true later.
--   2. recheck_published_page (a child joins or is renamed) and publish_coach_page pass over an address that is made. Everything else on the page is checked as before.
--   3. get_my_coach_page tells the coach's own app: "address_made". The app has the same check and would go back to the 64-character link without it.
-- Not changed: free_page_slug, so a NEW address still never names a child on the list; the three readers for visitors, which read the published address; every right.
-- Additive: one column, one private function, four new bodies. After 202612254100, and only on it; that file cannot run again afterwards (it stops and changes nothing). The app works with either version.
-- One statement: all or nothing. Plain ASCII. Re-runnable. Test: tests/v6-page-own-name-stays-db.test.ts.
-- ROLLBACK, by block and never the whole file: recheck_published_page of 202612141829_coach_page_v2_b, get_my_coach_page of 202612161050, publish_coach_page and give_page_address of 202612254100; then the line marked with ">". The column stays.
--   > drop function if exists coach_private.page_address_made(uuid, text);
do $file$
declare r record; now_is text;
begin
  for r in select * from (values
    ('public.publish_coach_page()', array['f9b4de1dcdf419830579cd6c016f7981', '7410916666acfe79bedb636d0505d9b7']),
    ('coach_private.give_page_address(uuid)', array['3d92ed9be0e03fbe14c3fcc409cf8754', '9764bfe7df3c6cf48d9dc49e32d14e23']),
    ('coach_private.recheck_published_page(uuid,text[])', array['618a8f9a2a800c60f4f92690a765795e', 'e66a2058b5313b470b4d99277c767bcf']),
    ('public.get_my_coach_page()', array['ea3372a03b169f16268ab6e78ec79525', '0589c2e7dbdd028002b96f02ddcecac7']),
    ('coach_private.free_page_slug(uuid)', array['68d4dad2049558993a5ec759dc63a6bc']),
    ('coach_private.slug_names_learner(text,text[])', array['32bb0295b5adab58bfc2770ec57bddee'])) v(f, known) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is null or not (now_is = any(r.known)) then raise exception 'Nothing applied: % is not the version this file was written for (%)', r.f, coalesce(now_is, 'missing'); end if;
  end loop;

  alter table coach_private.page_addresses add column if not exists made boolean not null default false;

  -- Did the server make this address from this coach's own name.
  create or replace function coach_private.page_address_made(p_user uuid, p_slug text) returns boolean language sql stable security definer set search_path = '' as $f$
    select p_slug is not null and exists (select 1 from coach_private.page_addresses a where a.address_hash = pg_catalog.sha256(pg_catalog.convert_to(p_slug, 'UTF8')) and a.user_id = p_user and a.made)
  $f$;
  revoke all on function coach_private.page_address_made(uuid, text) from public, anon, authenticated, service_role;

  create or replace function coach_private.give_page_address(p_user uuid) returns text language plpgsql volatile security definer set search_path = '' as $f$
  declare got text;
  begin
    for i in 1..20 loop
      got := coach_private.free_page_slug(p_user);
      exit when got is null;
      begin
        update public.coach_pages set slug = got where user_id = p_user;
        -- Made from the coach's own name, unless it begins with "coach-": "Coach" is a title and never a name here. One that is on record already keeps what the record says.
        insert into coach_private.page_addresses(address_hash, user_id, made) values (pg_catalog.sha256(pg_catalog.convert_to(got, 'UTF8')), p_user, got !~ '^coach-') on conflict (address_hash) do nothing;
        if coach_private.page_address_held(p_user, got) then raise exception 'Taken' using errcode = '23505'; end if;
        return got;
      exception when unique_violation then null; -- only this step is undone
      end;
    end loop;
    return null;
  end $f$;

  create or replace function public.publish_coach_page() returns jsonb language plpgsql security definer set search_path = '' as $f$
  declare p public.coach_pages; errs jsonb; ver integer; th text; pk text; made boolean;
  begin
    if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
    select * into p from public.coach_pages where user_id = auth.uid() for update;
    if not found then raise exception 'Save a page first' using errcode = '22023'; end if;
    made := coach_private.page_address_made(auth.uid(), p.slug); -- then it was checked when it was made, and a child who joined since does not close it
  errs := coach_private.page_field_errors(jsonb_build_object('activity', p.activity, 'about', p.about, 'age_group', p.age_group, 'area', p.area, 'price_note', p.price_note)
      || coach_private.flatten_v2(p.experience, p.qualifications, p.philosophy, case when made then null else p.slug end, p.programmes), coach_private.learner_tokens(auth.uid()));
    if p.slug is not null and not made and not errs ? 'slug' and coach_private.slug_names_learner(p.slug, coach_private.learner_names(auth.uid())) then
      errs := errs || jsonb_build_object('slug', coach_private.page_field_message('child')); end if;
    -- V6 shows library wording only, and no V6 screen can change the older free text. A failing optional part is therefore
    -- left out of what guests read, and stays stored as the coach typed it. The page's own words are still refused.
    if errs - array(select k from jsonb_object_keys(errs) k where k in ('experience', 'qualifications', 'philosophy', 'slug') or k like 'programmes%') <> '{}'::jsonb then
      return public.get_my_coach_page() || jsonb_build_object('published', false, 'field_errors', errs); end if;
    if errs ? 'experience' then p.experience := ''; end if;
    if errs ? 'qualifications' then p.qualifications := ''; end if;
    if errs ? 'philosophy' then p.philosophy := ''; end if;
    -- V6-R-71: a page keeps its address. Without one, or with one that may not be shown or that another coach has or had, it gets a free one now.
    if errs ? 'slug' or coach_private.page_address_held(auth.uid(), p.slug) then p.slug := null; end if;
    if p.slug is null then p.slug := coach_private.give_page_address(auth.uid()); end if;
    select coalesce(jsonb_agg(x.e order by x.n), '[]'::jsonb) into p.programmes from jsonb_array_elements(p.programmes) with ordinality x(e, n)
      where not exists (select 1 from jsonb_object_keys(errs) k where k like 'programmes.' || (x.n - 1) || '.%');
    if errs ? 'programmes' then p.programmes := '[]'::jsonb; end if;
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
  end $f$;

create or replace function coach_private.recheck_published_page(owner uuid, tokens text[]) returns integer language plpgsql security definer set search_path = '' as $f$
declare s public.coach_page_snapshots; errs jsonb; k text; made boolean;
begin
  perform 1 from public.coach_pages where user_id = owner for update;
  select * into s from public.coach_page_snapshots where user_id = owner for update;
  if not found then return 0; end if;
  made := coach_private.page_address_made(owner, s.slug); -- the coach's own name in an address the server made stays
  errs := coach_private.page_field_errors(jsonb_build_object('activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note)
    || coach_private.flatten_v2(s.experience, s.qualifications, s.philosophy, case when made then null else s.slug end, s.programmes), tokens);
  if s.slug is not null and not made and not errs ? 'slug' and coach_private.slug_names_learner(s.slug, coach_private.learner_names(owner)) then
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
end $f$;

create or replace function public.get_my_coach_page() returns jsonb language plpgsql stable security definer set search_path = '' as $f$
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
    'removed', coalesce((select jsonb_agg(jsonb_build_object('field', r.field, 'reason', r.reason, 'removed_at', r.removed_at) order by r.field) from public.coach_page_removals r where r.user_id = auth.uid()), '[]'::jsonb),
    'academy', coach_private.page_academy(auth.uid(), now()),
    'address_made', coach_private.page_address_made(auth.uid(), coalesce(s.slug, p.slug)));
end $f$;

  revoke all on function coach_private.give_page_address(uuid), coach_private.recheck_published_page(uuid, text[]) from public, anon, authenticated;
  revoke all on function public.publish_coach_page(), public.get_my_coach_page() from public, anon;
  grant execute on function public.publish_coach_page(), public.get_my_coach_page() to authenticated;

  -- What was written is what was tested.
  for r in select * from (values
    ('public.publish_coach_page()', '7410916666acfe79bedb636d0505d9b7'),
    ('coach_private.give_page_address(uuid)', '9764bfe7df3c6cf48d9dc49e32d14e23'),
    ('coach_private.recheck_published_page(uuid,text[])', 'e66a2058b5313b470b4d99277c767bcf'),
    ('public.get_my_coach_page()', '0589c2e7dbdd028002b96f02ddcecac7'),
    ('coach_private.page_address_made(uuid,text)', 'c3e875578252c5577a48b6a3021e7250')) v(f, want) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is distinct from r.want then raise exception 'Nothing applied: % differs from the tested text (%)', r.f, now_is; end if;
  end loop;
end $file$;
notify pgrst, 'reload schema';
