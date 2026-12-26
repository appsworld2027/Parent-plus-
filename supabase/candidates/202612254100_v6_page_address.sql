-- CANDIDATE, NOT APPLIED. Coach Plus V6.5 (P318, 26 Dec 2026; V6-R-71, section 5.1 of docs/product/coach-v6/09-V6.5-CHANGES.md; design and rulings: docs/engineering/DATABASE_CHANGES.md).
-- WHY: a page without a chosen address had only a random link of 64 characters. Unpublish deleted it and Publish made another, so every printed QR code died.
-- WHAT: 1. coach_private.page_addresses, the record of every address that was ever public: a hash and whose it is. Nobody else gets it, also after the account is deleted. The addresses public today are entered.
--   2. free_page_slug(user): the first name parents read and the subject ("ananya-drawing", then -2 to -99); without a usable name, or if it names a child, "coach-drawing-" and four consonants, then "coach-" and eight; else null.
--   3. give_page_address(user): writes a free one. The unique indexes decide between two coaches at the same moment; the loser asks again.
--   4. publish_coach_page: a page without an address, or with one that may not be shown or that another coach has or had, gets one before the snapshot. A good one is never touched. No address found: the token link, as before.
-- unpublish_coach_page keeps the address already and is only checked. A child who joins with the coach's name closes the address as before, and the next publish gives another (P314, ruling B).
-- Additive: one table, two triggers, five private functions, one new body with the same arguments, answer and rights. No page changes when this runs. After 202612252800 and 202612232010. The app works with either version.
-- One statement: all or nothing. It stops if a function is not as expected. Plain ASCII. Re-runnable. Test: tests/v6-page-address-db.test.ts, testing/v6/p318/race.mjs (real connections).
-- ROLLBACK: run the publish_coach_page block of 202612232010 (not the whole file), then the lines marked with ">". The table stays: addresses already given stay stored and keep working.
--   > drop trigger if exists page_address_wanted on public.coach_pages;
--   > drop trigger if exists page_address_public on public.coach_page_snapshots;
--   > drop function if exists coach_private.page_address_wanted(), coach_private.page_address_public(), coach_private.give_page_address(uuid), coach_private.free_page_slug(uuid), coach_private.page_address_held(uuid, text);
do $file$
declare r record; now_is text;
begin
  for r in select * from (values
    ('public.publish_coach_page()', array['21efb678ab8f95c7817033297e7d7683', 'f9b4de1dcdf419830579cd6c016f7981']),
    ('public.unpublish_coach_page()', array['d48560e9e2c757939e3e0681a1325992']),
    ('coach_private.page_token_for_ref(text)', array['1176a15f7bf45e1fe6c77edf42218e2c']),
    ('coach_private.recheck_published_page(uuid,text[])', array['618a8f9a2a800c60f4f92690a765795e']),
    ('coach_private.slug_names_learner(text,text[])', array['32bb0295b5adab58bfc2770ec57bddee']),
    ('coach_private.learner_names(uuid)', array['567d30168e8ee1a79706a39eba9660b7']),
    ('coach_private.learner_tokens(uuid)', array['3cd2e29a896f1e84016a4b4e83af4ef6']),
    ('coach_private.page_field_errors(jsonb,text[])', array['21dfc2414102381f56274fbfb8aa321e'])) v(f, known) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is null or not (now_is = any(r.known)) then raise exception 'Nothing applied: % is not the version this file was written for (%)', r.f, coalesce(now_is, 'missing'); end if;
  end loop;

  create table if not exists coach_private.page_addresses (
    address_hash bytea primary key, -- SHA-256 of the address: no name in readable form
    user_id uuid references auth.users(id) on delete set null, -- empty after the account is deleted: then nobody gets it
    given_at timestamptz not null default now()
  );
  create index if not exists page_addresses_user on coach_private.page_addresses(user_id);
  alter table coach_private.page_addresses enable row level security;
  revoke all on coach_private.page_addresses from public, anon, authenticated, service_role;

  -- Has or had another coach this address: a draft, a public page or the record.
  create or replace function coach_private.page_address_held(p_user uuid, p_slug text) returns boolean language sql volatile security definer set search_path = '' as $f$
    select p_slug is not null and (exists (select 1 from public.coach_pages c where c.slug = p_slug and c.user_id <> p_user)
      or exists (select 1 from public.coach_page_snapshots s where s.slug = p_slug and s.user_id <> p_user)
      or exists (select 1 from coach_private.page_addresses a where a.address_hash = pg_catalog.sha256(pg_catalog.convert_to(p_slug, 'UTF8')) and a.user_id is distinct from p_user))
  $f$;

  -- Volatile on purpose: a stable function would not see an address that another coach has just taken.
  create or replace function coach_private.free_page_slug(p_user uuid) returns text language plpgsql volatile security definer set search_path = '' as $f$
  declare toks text[] := coach_private.learner_tokens(p_user); kids text[] := coach_private.learner_names(p_user); said text; w text; nm text; sub text; try text; refused boolean;
    letters constant text := 'bcdfghjkmnpqrstvwxz'; -- no vowels, so chance spells no word and no name
  begin
    -- The name parents read, as v6_page_extra chooses it; a profile somebody else prepared counts only once the coach has confirmed it.
    select btrim(x.call_name), x.expertise[1] into said, sub from public.coach_profile x where x.user_id = p_user and (x.set_up_by is null or x.set_up_by = x.user_id or x.confirmed_at is not null);
    if coalesce(said, '') = '' or coach_private.public_text_error(said, toks) is not null then
      select btrim(p.name) into said from public.provider_profiles p where p.user_id = p_user;
      if coalesce(said, '') = '' then select pg_catalog.split_part(btrim(coalesce(p.display_name, '')), ' ', 1) into said from public.profiles p where p.id = p_user; end if;
    end if;
    -- Its first word that is no title and no initial. Accents are taken off; a word with any other letter is not used, and nothing is transliterated.
    for w in select t.word from pg_catalog.regexp_split_to_table(btrim(coalesce(said, '')), '\s+') with ordinality t(word, place) order by t.place loop
      w := pg_catalog.regexp_replace(pg_catalog.lower(pg_catalog.regexp_replace(normalize(w, NFKD), '[\u0300-\u036f]', '', 'g')), '[.,''`\u2018\u2019-]', '', 'g');
      continue when pg_catalog.char_length(w) < 2 or w = any (array['coach', 'sir', 'maam', 'madam', 'mam', 'miss', 'mr', 'mrs', 'ms', 'dr', 'prof', 'professor', 'teacher', 'guru', 'shri', 'smt']);
      if w ~ '^[a-z]+$' then nm := pg_catalog.left(w, 20); end if;
      exit;
    end loop;
    -- A subject of the app (the codes of 202612233010), never another word: save_coach_profile stores any.
    sub := case when sub = any (array['drawing','phonetics','gymnastics','football','dance','music','chess','maths','storytelling','yoga','handwriting','tuition','skating','martial_arts',
      'painting','craft','calligraphy','sketching','spoken_english','hindi','singing','swimming','cricket','badminton','tennis','basketball']) then pg_catalog.replace(sub, '_', '-') else 'classes' end;
    for n in 1..139 loop
      if n <= 99 then
        continue when nm is null; try := nm || '-' || sub || case when n = 1 then '' else '-' || n end;
      else
        select case when n < 120 then 'coach-' || sub || '-' else 'coach-' end || pg_catalog.string_agg(pg_catalog.substr(letters, 1 + pg_catalog.floor(pg_catalog.random() * 19)::int, 1), '')
          into try from pg_catalog.generate_series(1, case when n < 120 then 4 else 8 end);
      end if;
      continue when coach_private.page_address_held(p_user, try);
      -- The same two checks as at publishing.
      refused := coach_private.slug_names_learner(try, kids) or coach_private.page_field_errors(pg_catalog.jsonb_build_object('slug', pg_catalog.replace(try, '-', ' ')), toks) <> '{}'::jsonb;
      if not refused then return try; end if;
      if n <= 99 then nm := null; end if; -- the name itself is refused, so no number helps
    end loop;
    return null;
  end $f$;

  -- The caller holds the coach's own page (for update). Two coaches at the same moment: the second waits for the first, is refused by the index or the record, and asks again.
  create or replace function coach_private.give_page_address(p_user uuid) returns text language plpgsql volatile security definer set search_path = '' as $f$
  declare got text;
  begin
    for i in 1..20 loop
      got := coach_private.free_page_slug(p_user);
      exit when got is null;
      begin
        update public.coach_pages set slug = got where user_id = p_user;
        insert into coach_private.page_addresses(address_hash, user_id) values (pg_catalog.sha256(pg_catalog.convert_to(got, 'UTF8')), p_user) on conflict (address_hash) do nothing;
        if coach_private.page_address_held(p_user, got) then raise exception 'Taken' using errcode = '23505'; end if;
        return got;
      exception when unique_violation then null; -- only this step is undone
      end;
    end loop;
    return null;
  end $f$;

  -- Every address that becomes public is entered, whoever writes it; one that another coach had is refused.
  create or replace function coach_private.page_address_public() returns trigger language plpgsql security definer set search_path = '' as $f$
  begin
    if new.slug is null then return null; end if;
    insert into coach_private.page_addresses(address_hash, user_id) values (pg_catalog.sha256(pg_catalog.convert_to(new.slug, 'UTF8')), new.user_id) on conflict (address_hash) do nothing;
    if coach_private.page_address_held(new.user_id, new.slug) then raise exception 'That link name is taken. Try another.' using errcode = '23505'; end if;
    return null;
  end $f$;
  -- The earlier editor says "That link name is taken" for this refusal. An address that does not change is not asked about, so an old draft can still be saved.
  create or replace function coach_private.page_address_wanted() returns trigger language plpgsql security definer set search_path = '' as $f$
  begin
    if new.slug is not null and (tg_op = 'INSERT' or new.slug is distinct from old.slug)
      and exists (select 1 from coach_private.page_addresses a where a.address_hash = pg_catalog.sha256(pg_catalog.convert_to(new.slug, 'UTF8')) and a.user_id is distinct from new.user_id) then
      raise exception 'That link name is taken. Try another.' using errcode = '23505'; end if;
    return new;
  end $f$;
  revoke all on function coach_private.page_address_held(uuid, text), coach_private.free_page_slug(uuid), coach_private.give_page_address(uuid), coach_private.page_address_public(), coach_private.page_address_wanted() from public, anon, authenticated, service_role;

  insert into coach_private.page_addresses(address_hash, user_id) select pg_catalog.sha256(pg_catalog.convert_to(s.slug, 'UTF8')), s.user_id from public.coach_page_snapshots s where s.slug is not null on conflict (address_hash) do nothing;
  drop trigger if exists page_address_public on public.coach_page_snapshots;
  create trigger page_address_public after insert or update of slug on public.coach_page_snapshots for each row execute function coach_private.page_address_public();
  drop trigger if exists page_address_wanted on public.coach_pages;
  create trigger page_address_wanted before insert or update of slug on public.coach_pages for each row execute function coach_private.page_address_wanted();

  -- The body of 202612232010 with the address before the snapshot; nothing else differs.
  create or replace function public.publish_coach_page() returns jsonb language plpgsql security definer set search_path = '' as $f$
  declare p public.coach_pages; errs jsonb; ver integer; th text; pk text;
  begin
    if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
    select * into p from public.coach_pages where user_id = auth.uid() for update;
    if not found then raise exception 'Save a page first' using errcode = '22023'; end if;
    errs := coach_private.page_field_errors(jsonb_build_object('activity', p.activity, 'about', p.about, 'age_group', p.age_group, 'area', p.area, 'price_note', p.price_note)
      || coach_private.flatten_v2(p.experience, p.qualifications, p.philosophy, p.slug, p.programmes), coach_private.learner_tokens(auth.uid()));
    if p.slug is not null and not errs ? 'slug' and coach_private.slug_names_learner(p.slug, coach_private.learner_names(auth.uid())) then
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
  revoke all on function public.publish_coach_page() from public, anon;
  grant execute on function public.publish_coach_page() to authenticated;

  -- What was written is what was tested.
  for r in select * from (values
    ('public.publish_coach_page()', 'f9b4de1dcdf419830579cd6c016f7981'),
    ('coach_private.page_address_held(uuid,text)', '8fd1cebb26feff2c5f39e826846374f2'),
    ('coach_private.free_page_slug(uuid)', '68d4dad2049558993a5ec759dc63a6bc'),
    ('coach_private.give_page_address(uuid)', '3d92ed9be0e03fbe14c3fcc409cf8754'),
    ('coach_private.page_address_public()', 'a8a08ae740b76abc7739f3bc1bc720e8'),
    ('coach_private.page_address_wanted()', 'fc8cbc54350c55652cb152a73a07f169')) v(f, want) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is distinct from r.want then raise exception 'Nothing applied: % differs from the tested text (%)', r.f, now_is; end if;
  end loop;
end $file$;
notify pgrst, 'reload schema';
