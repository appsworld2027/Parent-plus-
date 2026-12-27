-- Coach Plus V6 course library (founder, 23 Dec 2026; docs/product/coach-v6/06-CONTENT-LIBRARY.md section 9). Lessons, activities, month plans, tips and values, one course per
-- subject ('course:cricket') and one per coach type ('coach:home_tutor'):
--   library_course          the course itself: name, whether it is movement, everything that is not a list; founders' working copy (draft)
--   library_course_item     one row per lesson, activity, month plan, tip and so on, with its tags inside the body; also a draft
--   library_course_rule     safety rules per movement course and specialisation (what needs which age and equipment). Loaded, never edited by an admin
--   library_course_release  what the app reads: one full copy per course and version; never changed after it is written
-- Coaches read published copies only, and nothing without signing in. Only the app's platform admins (coach_private.library_require_admin) write drafts and publish. A course that fails a safety
-- check, or that no named admin has read as it stands, cannot be published; the phone checks it again when it loads. No child data: the only people here are the admin who edited and the named reader of a published copy.
-- Content is loaded by supabase/course-seed/*.sql (scripts/build-course-seed.mjs) as the database owner. A load never overwrites an admin's edit.
-- A word list cannot tell a safe lesson from an unsafe one, so Publish asks for a person: the admin gets the full reading list with a mark (library_course_review), and publishes with their name and that
-- mark. If anything changed after they read it, Publish is refused. The database owner cannot publish without an admin either.
-- NOT APPLIED. Run after 202612231000 (library_picture) and 202612231100 (library_require_admin). Additive, re-runnable.
-- ROLLBACK: drop function public.library_course_list(), public.library_course_get(text), public.library_course_save(text,text,jsonb,timestamptz), public.library_course_item_save(text,text,text,jsonb,int,timestamptz),
--   public.library_course_item_remove(text,text,text,timestamptz), public.library_course_check(text), public.library_course_review(text), public.library_course_publish(text,text,text,text), public.library_course_history(text), coach_private.library_course_mark(jsonb), coach_private.library_course_plain(text,boolean),
--   coach_private.library_course_load(jsonb), coach_private.library_course_problems(text), coach_private.library_course_content(text), coach_private.library_course_lists(text);
--   drop table public.library_course_release, public.library_course_rule, public.library_course_item, public.library_course; drop function public.library_course_release_fixed();

create table if not exists public.library_course (
  id text primary key check (id ~ '^(course|coach):[a-z][a-z_]{1,39}$'),
  label text not null check (char_length(btrim(label)) between 1 and 60),
  physical boolean not null default false,
  body jsonb not null check (jsonb_typeof(body) = 'object' and octet_length(body::text) <= 32768),
  shipped jsonb not null,
  shipped_version int not null check (shipped_version >= 1),
  rules_version int not null check (rules_version >= 1),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
create table if not exists public.library_course_item (
  course_id text not null references public.library_course(id) on delete cascade,
  list text not null check (list in ('sessionTemplates','activities','roadmaps','feedbackWords','parentQuestions','tips','growthIdeas','nextActions','emptyStates')),
  item_id text not null check (item_id ~ '^[a-z0-9][a-z0-9-]{1,59}$'),
  body jsonb not null check (jsonb_typeof(body) = 'object' and octet_length(body::text) <= 16384),
  shipped jsonb,                               -- the wording that came with the app; null = an admin added this item
  removed boolean not null default false,      -- an admin took it out; a later load does not bring it back
  sort int not null default 0,
  shipped_sort int,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  primary key (course_id, list, item_id),
  constraint library_course_item_same_id check (body ->> 'id' is not distinct from item_id)
);
create table if not exists public.library_course_rule (
  course_id text not null references public.library_course(id) on delete cascade,
  specialisation text not null default '',     -- '' = the whole course; '*' = the dangers no subject may ask for (src/curriculum/danger.ts); '-' = the same, read only in what children do; '+' = kit that never stands alone: with the first of `needs` in the kit, the others must be there too
  n int not null,
  pattern text not null,
  label text not null,
  min_age int not null check (min_age between 0 and 99),
  needs jsonb not null check (jsonb_typeof(needs) = 'array'), -- one list of accepted equipment words per thing needed
  unless text,                                 -- not a danger when the words also match this
  primary key (course_id, specialisation, n)
);
create table if not exists public.library_course_release (
  course_id text not null references public.library_course(id) on delete restrict,
  version int not null check (version > 0),
  content jsonb not null check (jsonb_typeof(content) = 'object' and octet_length(content::text) <= 524288),
  note text not null default '' check (char_length(note) <= 300),
  published_at timestamptz not null default now(),
  published_by uuid references auth.users(id) on delete set null,
  read_by_name text not null check (char_length(btrim(read_by_name)) between 3 and 80), -- the person who confirmed having read this copy; stays when the account goes
  read_mark text not null,
  primary key (course_id, version)
);
alter table public.library_course enable row level security;          -- drafts: no policy and no grant, reached only through the functions below
alter table public.library_course_item enable row level security;
alter table public.library_course_rule enable row level security;
alter table public.library_course_release enable row level security;
revoke all on public.library_course, public.library_course_item, public.library_course_rule, public.library_course_release from public, anon, authenticated;
grant select (course_id, version, content, published_at) on public.library_course_release to authenticated;
drop policy if exists library_course_release_read on public.library_course_release;
create policy library_course_release_read on public.library_course_release for select to authenticated using (true);

-- A published copy is what coaches approved plans from: it never changes. Only "who published" may be emptied, when that account is deleted.
create or replace function public.library_course_release_fixed() returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.course_id, new.version, new.content, new.note, new.published_at, new.read_by_name, new.read_mark) is distinct from (old.course_id, old.version, old.content, old.note, old.published_at, old.read_by_name, old.read_mark) then
    raise exception 'A published course never changes. Publish a new version.' using errcode = '55000';
  end if;
  return new;
end $$;
drop trigger if exists library_course_release_fixed on public.library_course_release;
create trigger library_course_release_fixed before update on public.library_course_release for each row execute function public.library_course_release_fixed();

create or replace function coach_private.library_course_lists(p_id text) returns text[] language sql immutable set search_path = '' as $$
  select case when p_id like 'coach:%' then array['nextActions','tips','growthIdeas','emptyStates']
    else array['sessionTemplates','activities','roadmaps','feedbackWords','parentQuestions','tips','growthIdeas'] end
$$;

-- The draft as the app will read it: the same shape as a course file in src/curriculum/packs, or a coach-type file.
create or replace function coach_private.library_course_content(p_id text) returns jsonb language sql stable set search_path = '' as $$
  select c.body || (case when p_id like 'coach:%' then jsonb_build_object('coachType', split_part(c.id, ':', 2), 'nextActions', '[]'::jsonb, 'tips', '[]'::jsonb, 'growthIdeas', '[]'::jsonb, 'emptyStates', '[]'::jsonb)
      else jsonb_build_object('code', split_part(c.id, ':', 2), 'physical', c.physical, 'sessionTemplates', '[]'::jsonb, 'activities', '[]'::jsonb, 'roadmaps', '[]'::jsonb) end)
    || jsonb_build_object('label', c.label, 'version', c.shipped_version)
    || coalesce((select jsonb_object_agg(l.list, l.items) from (select i.list, jsonb_agg(i.body order by i.sort, i.item_id) as items
         from public.library_course_item i where i.course_id = c.id and not i.removed group by i.list) l), '{}'::jsonb)
  from public.library_course c where c.id = p_id
$$;

-- The words as they are checked: written another way (full-width letters, hidden characters, long dashes) they are still the same words, and what is forbidden is not asked for.
-- p_said: for words that are read, not done, where a plain "no" forbids too. The same three steps as src/curriculum/danger.ts.
create or replace function coach_private.library_course_plain(t text, p_said boolean) returns text language plpgsql immutable set search_path = '' as $$
begin
  t := regexp_replace(normalize(t, NFKC), '[\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2064\ufeff]', '', 'g');
  t := regexp_replace(regexp_replace(regexp_replace(t, '[\u2010-\u2015\u2212]', '-', 'g'), '[\u2018\u2019]', '''', 'g'), '[ \t]+', ' ', 'g');
  t := regexp_replace(t, '\y(?:never|do not|does not|don''t|must not|no child|no one)\y[^.,;:!?]*|[^.,;:!?\n]*\ynot (?:part of|allowed|offered)\y|\ythe coach\y[^.;!?\n]*\ybefore (?:the )?class\y|\yblades? of grass\y', ' ', 'gi');
  if p_said then t := regexp_replace(t, '\y(?:no|not|nobody)\y[^.,;:!?]*', ' ', 'gi'); end if;
  return t;
end $$;
create or replace function coach_private.library_course_mark(p_content jsonb) returns text language sql immutable set search_path = '' as $$ select md5((p_content - 'version')::text) $$;

-- What stops this draft from being published, in plain words; empty = fit. The same rules as src/curriculum/check.ts, which runs again on the phone.
create or replace function coach_private.library_course_problems(p_id text) returns text[] language plpgsql stable set search_path = '' as $$
declare c jsonb := coach_private.library_course_content(p_id); bad text[] := '{}'; lst text; i jsonb; t text; k text; v jsonb; r record; need jsonb; ids text[]; specs text[]; kit text[]; bands jsonb;
  young int; words text; plain text; is_course boolean := p_id like 'course:%'; general boolean := p_id = 'course:general'; physical boolean; launch boolean := p_id in ('course:drawing','course:phonetics','course:gymnastics');
  watched constant text := '\y(coach|adult|supervis\w+|spotter|helper)\y';
begin
  if c is null then return array['This course does not exist']; end if;
  physical := is_course and coalesce((c ->> 'physical')::boolean, true);
  specs := array(select jsonb_object_keys(case when jsonb_typeof(c -> 'specialisations') = 'object' then c -> 'specialisations' else '{}'::jsonb end));
  -- Words: no selling, no promise, no contact details or link.
  for t in select x #>> '{}' from jsonb_path_query(c - array['keywords','specialisations'], 'strict $.**') x where jsonb_typeof(x) = 'string' loop
    if t ~* '\y(marketing|sales|funnel|lead generation|generate leads|business setup|moneti[sz](e|ation)|upsell)\y' then bad := bad || ('uses sales language: ' || left(t, 80)); end if;
    if t ~* '\y(high demand|in[- ]demand|guarantee[ds]?|certified|certificated|accredited|best in|top[- ]rated|rated|students love|parents love|limited seats|hurry|only \d+ seats|number one)\y' then bad := bad || ('claims something we cannot know: ' || left(t, 80)); end if;
    if t ~* '@|https?:|www\.|\y(wa|t)\.me\y|\y[[:alnum:]_-]+\.(com|in|me|net|org|io|co)\y|\d([^[:alpha:]\d]{0,6}\d){9,}' then bad := bad || ('contains contact details or a link: ' || left(t, 80)); end if;
  end loop;

  -- Everything that is read but not done: tips, answers to parents, feedback words, names of weeks, offers. Nobody knows there how old the child is,
  -- so what only older children may do is refused too, unless the same words name an adult or say from which age, and that age is not below the rule (dangersSaid in src/curriculum/danger.ts).
  -- The title of a parents' question is what the parent asks ("Do they skate without a helmet?"); the answer is ours and is read.
  for t in select x #>> '{}' from jsonb_path_query(c - array['parentQuestions','keywords','specialisations','sessionTemplates','activities','observationDimensions','theme','avatarProps','review'], 'strict $.**') x where jsonb_typeof(x) = 'string'
    union all select x #>> '{}' from jsonb_path_query(c, 'lax $.parentQuestions[*].text') x where jsonb_typeof(x) = 'string' loop
    plain := coach_private.library_course_plain(t, true);
    for r in select * from public.library_course_rule x where x.course_id = p_id and x.specialisation = '*' and plain ~* x.pattern and (x.unless is null or plain !~* x.unless)
        and (x.min_age >= 99 or plain !~* '\y(coach|adult|supervis\w+|spotter|helper)\y'
          and (plain !~* '\yfrom (?:age |the age of )?\d+\y|\y(?:age|aged|ages) \d+ (?:and|or) (?:up|over|older|above)\y|\y\d+ ?\+|\ywaits? until (?:age |they are )?\d+\y'
            or exists (select 1 from regexp_matches(plain, '\yfrom (?:age |the age of )?(\d+)\y|\y(?:age|aged|ages) (\d+) (?:and|or) (?:up|over|older|above)\y|\y(\d+) ?\+|\ywaits? until (?:age |they are )?(\d+)\y', 'gi') as n(a)
              where coalesce(n.a[1], n.a[2], n.a[3], n.a[4])::numeric < x.min_age))) loop
      bad := bad || case when r.min_age >= 99 then format('%s, which is never offered to children: %s', r.label, left(t, 80)) else format('%s is for %s and over; name the adult, or an age of at least that: %s', r.label, r.min_age, left(t, 80)) end; end loop;
  end loop;

  foreach lst in array coach_private.library_course_lists(p_id) loop
    for i in select x from jsonb_array_elements(coalesce(c -> lst, '[]'::jsonb)) x loop
      if i ? 'tags' and jsonb_typeof(i -> 'tags') <> 'object' then bad := bad || format('%s: tags must be an object', i ->> 'id'); continue; end if;
      for k, v in select * from jsonb_each(coalesce(i -> 'tags', '{}'::jsonb)) loop
        if k = 'pictureId' then
          if not exists (select 1 from public.library_picture p where p.id = v #>> '{}' and p.offered) then bad := bad || format('%s: picture %s is not on the picture list', i ->> 'id', v); end if;
        elsif jsonb_typeof(v) <> 'array' or v = '[]'::jsonb then bad := bad || format('%s: %s must be a list with something in it', i ->> 'id', k);
        elsif not (case k when 'specialisations' then is_course and v <@ to_jsonb(specs)
          when 'coachTypes' then v <@ '["independent","invited","existing_timetable","new_no_students","multi_batch","home_tutor","part_time","full_time","academy_owner","academy_admin","assistant","multi_location","returning"]'
          when 'stages' then v <@ '[1,2,3,4,5,6,7,8,9,10,11,12]' when 'placeTypes' then v <@ '["at_home","learner_home","studio","school","hall","ground","court","pool","rink","online"]'
          when 'courses' then not exists (select 1 from jsonb_array_elements(v) e where jsonb_typeof(e) <> 'string' or not exists (select 1 from public.library_course q where q.id = 'course:' || (e #>> '{}'))) else false end)
          then bad := bad || format('%s: %s has a value the app does not know', i ->> 'id', k);
        end if;
      end loop;
      if lst in ('parentQuestions','tips','growthIdeas','nextActions','emptyStates') and (coalesce(btrim(i ->> 'title'), '') = '' or coalesce(btrim(i ->> 'text'), '') = '') then bad := bad || format('%s: needs a title and a text', i ->> 'id'); end if;
      if lst = 'feedbackWords' and (not coalesce(c -> 'observationDimensions', '[]'::jsonb) @> jsonb_build_array(i -> 'dimension') or jsonb_typeof(i -> 'words') is distinct from 'array' or i -> 'words' = '[]'::jsonb) then
        bad := bad || format('%s: needs words for something this course observes', i ->> 'id'); end if;
    end loop;
  end loop;
  if not is_course then
    if jsonb_array_length(c -> 'nextActions') = 0 then bad := bad || 'needs at least one next action'::text; end if;
    return bad;
  end if;

  if not general then
    if jsonb_array_length(c -> 'sessionTemplates') < (case when launch then 6 else 4 end) then bad := bad || 'needs more lessons'::text; end if;
    if jsonb_array_length(c -> 'activities') < (case when launch then 15 else 8 end) then bad := bad || 'needs more activities'::text; end if;
    if jsonb_array_length(c -> 'roadmaps') < 1 then bad := bad || 'needs a month plan'::text; end if;
    if jsonb_typeof(c -> 'observationDimensions') is distinct from 'array' then bad := bad || 'needs 4 to 6 things to observe'::text;
    elsif jsonb_array_length(c -> 'observationDimensions') not between 4 and 6 then bad := bad || 'needs 4 to 6 things to observe'::text; end if;
  end if;
  foreach k in array array['copy','theme','faqDefaults','opportunities','welcomeKit','review','specialisations'] loop
    if jsonb_typeof(c -> k) is distinct from 'object' then bad := bad || (k || ' is missing'); end if;
  end loop;
  if jsonb_typeof(c -> 'keywords') is distinct from 'array' or jsonb_typeof(c -> 'observationDimensions') is distinct from 'array' then bad := bad || 'keywords and things to observe must be lists'::text; end if;
  if exists (select 1 from public.library_course_rule x where x.course_id = p_id and x.specialisation = '') and not physical then bad := bad || 'has safety rules, so it must stay a movement course'::text; end if;
  if physical and not exists (select 1 from public.library_course_rule x where x.course_id = p_id and x.specialisation = '') then bad := bad || 'is a movement course without safety rules'::text; end if;
  if c ? 'held' and (jsonb_typeof(c -> 'held') <> 'string' or btrim(c ->> 'held') = '') then bad := bad || 'held needs the reason in words'::text; end if;
  if physical and c #> '{review,safetyChecked}' is distinct from 'true'::jsonb then bad := bad || 'must be marked as safety checked'::text; end if;

  if c ? 'basicKit' and (jsonb_typeof(c -> 'basicKit') <> 'array' or (c ->> 'basicKit') ~* 'pool|water|adult|spotter|skate|helmet|guard|pads|trampoline|beam|\yhard\y|leather|goal|bars?\y|rings?\y|vault') then
    bad := bad || 'basicKit holds something that is not to be taken for granted'::text; end if;

  ids := array(select x ->> 'id' from jsonb_array_elements(c -> 'sessionTemplates') x);
  for i in select x from jsonb_array_elements(c -> 'roadmaps') x loop
    if coalesce(jsonb_typeof(i -> 'ageBands'), '') <> 'array' or i -> 'ageBands' = '[]'::jsonb or not i -> 'ageBands' <@ '["3-5","6-8","9-12","13+"]' then bad := bad || format('%s: needs a known age band', i ->> 'id'); continue; end if;
    if jsonb_typeof(i -> 'title') is distinct from 'string' or btrim(i ->> 'title') = '' then bad := bad || format('%s: needs a title', i ->> 'id'); end if;
    if jsonb_typeof(i -> 'weeks') is distinct from 'array' then bad := bad || format('%s: needs exactly 4 weeks', i ->> 'id'); continue; end if;
    if jsonb_array_length(i -> 'weeks') <> 4 then bad := bad || format('%s: needs exactly 4 weeks', i ->> 'id'); end if;
    if exists (select 1 from jsonb_path_query(i, 'lax $.weeks[*].templateIds[*]') x where not coalesce((x #>> '{}') = any(ids), false)) then bad := bad || format('%s: points at a lesson that does not exist', i ->> 'id'); end if;
    if exists (select 1 from jsonb_array_elements(i -> 'weeks') w where jsonb_typeof(w -> 'theme') is distinct from 'string' or btrim(w ->> 'theme') = '' or jsonb_typeof(w -> 'templateIds') is distinct from 'array') then
      bad := bad || format('%s: every week needs a name and its lessons', i ->> 'id'); continue; end if;
    -- Every week holds a lesson for each age the plan is for.
    if exists (select 1 from jsonb_array_elements(i -> 'weeks') w cross join jsonb_path_query(i, 'lax $.ageBands[*]') b where not exists (
        select 1 from jsonb_path_query(w, 'lax $.templateIds[*]') y join jsonb_array_elements(c -> 'sessionTemplates') s on s ->> 'id' = y #>> '{}' where s -> 'ageBands' @> jsonb_build_array(b)))
      then bad := bad || format('%s: a week has no lesson for one of its ages', i ->> 'id'); end if;
  end loop;

  foreach lst in array array['sessionTemplates','activities'] loop
    for i in select x from jsonb_array_elements(c -> lst) x loop
      bands := i -> 'ageBands';
      if jsonb_typeof(bands) is distinct from 'array' or bands = '[]'::jsonb or not bands <@ '["3-5","6-8","9-12","13+"]' then bad := bad || format('%s: needs a known age band', i ->> 'id'); continue; end if;
      -- Each part has the kind of value the screens and the picker expect.
      for k in select unnest(case lst when 'activities' then array['title','objective','easier','harder'] else array['title','objective'] end) loop
        if jsonb_typeof(i -> k) is distinct from 'string' or btrim(i ->> k) = '' then bad := bad || format('%s: %s is missing', i ->> 'id', k); end if;
      end loop;
      if exists (select 1 from unnest(case lst when 'activities' then array['equipment','preparation','steps'] else array['equipment','materials','observe','levels','stages'] end) q where jsonb_typeof(i -> q) is distinct from 'array') then
        bad := bad || format('%s: equipment, steps and the other lists must be lists', i ->> 'id'); continue; end if;
      if exists (select 1 from unnest(array['equipment','preparation','steps','materials','observe']) q cross join jsonb_array_elements(case when jsonb_typeof(i -> q) = 'array' then i -> q else '[]'::jsonb end) e where jsonb_typeof(e) <> 'string' or btrim(e #>> '{}') = '') then
        bad := bad || format('%s: a list holds something that is not words', i ->> 'id'); continue; end if;
      if not coalesce(i -> 'levels', '["beginner"]'::jsonb) <@ '["beginner","intermediate","advanced"]' or i -> 'levels' = '[]'::jsonb then bad := bad || format('%s: has an unknown level', i ->> 'id'); end if;
      if lst = 'activities' and coalesce(jsonb_typeof(i -> 'supervised'), '') <> 'boolean' then bad := bad || format('%s: must say whether an adult supervises', i ->> 'id'); end if;
      kit := array(select lower(btrim(x)) from jsonb_array_elements_text(i -> 'equipment') x);
      if lst = 'sessionTemplates' then
        if not (i @> '{"stages":[{"kind":"warmup"}]}' and i @> '{"stages":[{"kind":"close"}]}') then bad := bad || format('%s: needs a warm-up and a close', i ->> 'id'); end if;
        if coalesce(jsonb_typeof(i -> 'observe'), '') <> 'array' or i -> 'observe' = '[]'::jsonb then bad := bad || format('%s: needs something to observe', i ->> 'id'); end if;
        if exists (select 1 from jsonb_path_query(i, 'lax $.stages[*]') x where coalesce(jsonb_typeof(x -> 'weight'), '') <> 'number' or (x -> 'weight') <= '0'::jsonb or coalesce(jsonb_typeof(x -> 'steps'), '') <> 'array' or x -> 'steps' = '[]'::jsonb
            or coalesce(x ->> 'kind', '') not in ('warmup','main','explore','close') or coalesce(btrim(x ->> 'title'), '') = '')
          then bad := bad || format('%s: every part needs steps and a share of the time', i ->> 'id'); end if;
        words := concat_ws(E' \n ', i ->> 'title', i ->> 'objective', (select string_agg(x #>> '{}', E' \n ') from jsonb_path_query(i, 'lax $.stages[*].title') x), (select string_agg(x #>> '{}', E' \n ') from jsonb_path_query(i, 'lax $.stages[*].steps[*]') x));
        if physical and exists (select 1 from jsonb_path_query(i, 'lax $.materials[*]') m where lower(m #>> '{}') <> all(kit)) then bad := bad || format('%s: lists a material that is not in its equipment', i ->> 'id'); end if;
      else
        if jsonb_typeof(i -> 'minutes') is distinct from 'number' or (i ->> 'minutes')::numeric not between 1 and 30 then bad := bad || format('%s: minutes must be 1 to 30', i ->> 'id'); end if;
        if coalesce(jsonb_typeof(i -> 'steps'), '') <> 'array' or i -> 'steps' = '[]'::jsonb then bad := bad || format('%s: needs steps', i ->> 'id'); end if;
        words := concat_ws(E' \n ', i ->> 'title', i ->> 'objective', (select string_agg(x #>> '{}', E' \n ') from jsonb_path_query(i, 'lax $.preparation[*]') x), (select string_agg(x #>> '{}', E' \n ') from jsonb_path_query(i, 'lax $.steps[*]') x), i ->> 'easier', i ->> 'harder');
        if physical and i -> 'supervised' is distinct from 'true'::jsonb then bad := bad || format('%s: must be supervised', i ->> 'id'); end if;
      end if;
      if physical and cardinality(kit) = 0 then bad := bad || format('%s: must list its equipment, or "open floor space"', i ->> 'id'); end if;
      if physical and words !~* watched then bad := bad || format('%s: must say in words that the coach watches', i ->> 'id'); end if;
      for r in select * from public.library_course_rule x where x.course_id = p_id and x.specialisation = '+' loop
        if exists (select 1 from jsonb_array_elements_text(r.needs -> 0) w where w = any(kit)) then
          for need in select x.value from jsonb_array_elements(r.needs) with ordinality x where x.ordinality > 1 loop
            if not exists (select 1 from jsonb_array_elements_text(need) w where w = any(kit)) then bad := bad || format('%s: %s needs %s beside it', i ->> 'id', r.label, need ->> 0); end if;
          end loop;
        end if;
      end loop;
      plain := coach_private.library_course_plain(words, false);
      young := (select min((regexp_match(x, '^\d+'))[1]::int) from jsonb_array_elements_text(bands) x);
      for r in select * from public.library_course_rule x where x.course_id = p_id and (x.specialisation in ('', '*', '-') or coalesce(i #> '{tags,specialisations}', '[]'::jsonb) ? x.specialisation) and (case when x.specialisation in ('*', '-') then plain else words end) ~* x.pattern and (x.unless is null or plain !~* x.unless) loop
        if r.min_age >= 99 then bad := bad || format('%s: %s is never offered to children', i ->> 'id', r.label); continue; end if;
        if young < r.min_age then bad := bad || format('%s: %s needs age %s or more', i ->> 'id', r.label, r.min_age); end if;
        for need in select x from jsonb_array_elements(r.needs) x loop
          if not exists (select 1 from jsonb_array_elements_text(need) w where w = any(kit)) then bad := bad || format('%s: %s needs %s', i ->> 'id', r.label, need ->> 0); end if;
        end loop;
      end loop;
    end loop;
  end loop;
  return bad;
end $$;

-- Loads one course from the app's own files. Run by the database owner (supabase/course-seed/*.sql). Returns how many rows it changed; the same file twice returns 0.
-- An item an admin edited, added or removed stays as the admin left it. Safety rules always follow the file.
create or replace function coach_private.library_course_load(p jsonb) returns int language plpgsql set search_path = '' as $$
declare cid text := p ->> 'id'; changed int := 0; n int; old public.library_course; same_rules boolean;
begin
  if cid is null or jsonb_typeof(p -> 'items') is distinct from 'array' or jsonb_typeof(p -> 'rules') is distinct from 'array' then raise exception 'Not a course file' using errcode = '22023'; end if;
  if exists (select 1 from jsonb_array_elements(p -> 'items') x where not (x ->> 'list') = any(coach_private.library_course_lists(cid))) then raise exception 'That list does not belong to %', cid using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('library_course:' || cid));
  -- An older file never replaces a newer course, and other content or rules under a known number is a mistake in the file: raise its number first.
  select * into old from public.library_course c where c.id = cid;
  same_rules := (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('specialisation', r.specialisation, 'n', r.n, 'pattern', r.pattern, 'label', r.label, 'minAge', r.min_age, 'needs', r.needs, 'unless', r.unless)) order by r.specialisation collate "C", r.n), '[]'::jsonb)
      from public.library_course_rule r where r.course_id = cid)
     is not distinct from (select coalesce(jsonb_agg(x order by (x ->> 'specialisation') collate "C", (x ->> 'n')::int), '[]'::jsonb) from jsonb_array_elements(p -> 'rules') x);
  if old.id is not null then
    if (p ->> 'version')::int < old.shipped_version or (p ->> 'rulesVersion')::int < old.rules_version then
      raise exception '%: this file is older than what is loaded (version % and rules %, loaded % and %)', cid, p ->> 'version', p ->> 'rulesVersion', old.shipped_version, old.rules_version using errcode = '22023'; end if;
    if (p ->> 'version')::int = old.shipped_version and ((old.physical, old.shipped) is distinct from ((p ->> 'physical')::boolean, jsonb_build_object('label', p -> 'label', 'body', p -> 'body', 'items', p -> 'items'))) then
      raise exception '%: version % is loaded with other content. Raise the version of the course.', cid, p ->> 'version' using errcode = '22023'; end if;
    if (p ->> 'rulesVersion')::int = old.rules_version and not same_rules then raise exception '%: the safety rules changed. Raise RULES_VERSION in src/curriculum/danger.ts.', cid using errcode = '22023'; end if;
  end if;
  insert into public.library_course as c (id, label, physical, body, shipped, shipped_version, rules_version)
  values (cid, p ->> 'label', (p ->> 'physical')::boolean, p -> 'body', jsonb_build_object('label', p -> 'label', 'body', p -> 'body', 'items', p -> 'items'), (p ->> 'version')::int, (p ->> 'rulesVersion')::int)
  on conflict (id) do update set physical = excluded.physical, shipped = excluded.shipped, shipped_version = excluded.shipped_version, rules_version = excluded.rules_version, updated_at = clock_timestamp(),
    label = case when c.label = c.shipped ->> 'label' then excluded.label else c.label end, body = case when c.body = c.shipped -> 'body' then excluded.body else c.body end
  where (c.physical, c.shipped, c.shipped_version, c.rules_version) is distinct from (excluded.physical, excluded.shipped, excluded.shipped_version, excluded.rules_version);
  get diagnostics n = row_count; changed := changed + n;
  insert into public.library_course_item as i (course_id, list, item_id, body, shipped, sort, shipped_sort)
  select cid, x.value ->> 'list', x.value #>> '{body,id}', x.value -> 'body', x.value -> 'body', x.ordinality::int * 10, x.ordinality::int * 10 from jsonb_array_elements(p -> 'items') with ordinality x
  on conflict (course_id, list, item_id) do update set shipped = excluded.shipped, shipped_sort = excluded.shipped_sort,
    body = case when i.body = i.shipped then excluded.body else i.body end, sort = case when i.sort = i.shipped_sort then excluded.sort else i.sort end, updated_at = clock_timestamp()
  where i.shipped is not null and (i.shipped, i.shipped_sort) is distinct from (excluded.shipped, excluded.shipped_sort);
  get diagnostics n = row_count; changed := changed + n;
  -- Gone from the file and never edited: gone from the draft. Published copies keep it.
  delete from public.library_course_item i where i.course_id = cid and i.shipped is not null and i.body = i.shipped and i.sort = i.shipped_sort and not i.removed
    and not exists (select 1 from jsonb_array_elements(p -> 'items') x where x ->> 'list' = i.list and x #>> '{body,id}' = i.item_id);
  get diagnostics n = row_count; changed := changed + n;
  if not same_rules then
    delete from public.library_course_rule r where r.course_id = cid;
    insert into public.library_course_rule(course_id, specialisation, n, pattern, label, min_age, needs, unless)
    select cid, x ->> 'specialisation', (x ->> 'n')::int, x ->> 'pattern', x ->> 'label', (x ->> 'minAge')::int, x -> 'needs', x ->> 'unless' from jsonb_array_elements(p -> 'rules') x;
    changed := changed + 1;
  end if;
  return changed;
end $$;

create or replace function public.library_course_list() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform coach_private.library_require_admin();
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'label', c.label, 'physical', c.physical, 'published', (select max(r.version) from public.library_course_release r where r.course_id = c.id),
    'items', (select count(*) from public.library_course_item i where i.course_id = c.id and not i.removed)) order by c.id) from public.library_course c), '[]'::jsonb);
end $$;
create or replace function public.library_course_get(p_id text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform coach_private.library_require_admin();
  return (select jsonb_build_object('id', c.id, 'label', c.label, 'physical', c.physical, 'body', c.body, 'at', c.updated_at, 'items', coalesce((select jsonb_agg(jsonb_build_object('list', i.list, 'id', i.item_id, 'body', i.body,
    'sort', i.sort, 'removed', i.removed, 'edited', i.body is distinct from i.shipped, 'at', i.updated_at) order by i.list, i.sort, i.item_id) from public.library_course_item i where i.course_id = c.id), '[]'::jsonb))
    from public.library_course c where c.id = p_id);
end $$;
create or replace function public.library_course_save(p_id text, p_label text, p_body jsonb, p_seen timestamptz) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := coach_private.library_require_admin(); c public.library_course;
begin
  perform pg_advisory_xact_lock(hashtext('library_course:' || p_id));
  select * into c from public.library_course where id = p_id for update;
  if not found then raise exception 'That course does not exist' using errcode = '22023'; end if;
  if c.updated_at is distinct from p_seen then raise exception 'Someone else changed this course. Reload to see it.' using errcode = 'P0409'; end if;
  if jsonb_typeof(p_body) is distinct from 'object' or coalesce(btrim(p_label), '') = '' then raise exception 'A course needs a name and its details' using errcode = '22023'; end if;
  if p_body ?| (coach_private.library_course_lists(p_id) || array['code','coachType','label','physical','version']) then raise exception 'Lessons, the code, the version and the movement mark are not changed here' using errcode = '22023'; end if;
  update public.library_course set label = btrim(p_label), body = p_body, updated_at = clock_timestamp(), updated_by = me where id = p_id returning * into c;
  return jsonb_build_object('at', c.updated_at);
end $$;
-- Adds an item (p_seen null) or changes one.
create or replace function public.library_course_item_save(p_course text, p_list text, p_item text, p_body jsonb, p_sort int, p_seen timestamptz) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := coach_private.library_require_admin(); i public.library_course_item; there boolean;
begin
  perform pg_advisory_xact_lock(hashtext('library_course:' || p_course));
  if not exists (select 1 from public.library_course c where c.id = p_course) then raise exception 'That course does not exist' using errcode = '22023'; end if;
  if not coalesce(p_list = any(coach_private.library_course_lists(p_course)), false) then raise exception 'That list does not belong to this course' using errcode = '22023'; end if;
  if jsonb_typeof(p_body) is distinct from 'object' or p_body ->> 'id' is distinct from p_item or coalesce(p_item, '') !~ '^[a-z0-9][a-z0-9-]{1,59}$' then raise exception 'The item needs its own id' using errcode = '22023'; end if;
  select * into i from public.library_course_item x where x.course_id = p_course and x.list = p_list and x.item_id = p_item for update; there := found;
  if (there and i.updated_at is distinct from p_seen) or (not there and p_seen is not null) then raise exception 'Someone else changed this item. Reload to see it.' using errcode = 'P0409'; end if;
  insert into public.library_course_item as x (course_id, list, item_id, body, sort, updated_at, updated_by) values (p_course, p_list, p_item, p_body, coalesce(p_sort, 100000), clock_timestamp(), me)
  on conflict (course_id, list, item_id) do update set body = excluded.body, sort = coalesce(p_sort, x.sort), removed = false, updated_at = excluded.updated_at, updated_by = me returning * into i;
  return jsonb_build_object('at', i.updated_at);
end $$;
create or replace function public.library_course_item_remove(p_course text, p_list text, p_item text, p_seen timestamptz) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := coach_private.library_require_admin(); i public.library_course_item;
begin
  perform pg_advisory_xact_lock(hashtext('library_course:' || p_course));
  select * into i from public.library_course_item x where x.course_id = p_course and x.list = p_list and x.item_id = p_item for update;
  if not found then raise exception 'That item does not exist' using errcode = '22023'; end if;
  if i.updated_at is distinct from p_seen then raise exception 'Someone else changed this item. Reload to see it.' using errcode = 'P0409'; end if;
  update public.library_course_item x set removed = true, updated_at = clock_timestamp(), updated_by = me where x.course_id = p_course and x.list = p_list and x.item_id = p_item;
end $$;
create or replace function public.library_course_check(p_id text) returns text[] language plpgsql stable security definer set search_path = '' as $$
begin perform coach_private.library_require_admin(); return coach_private.library_course_problems(p_id); end $$;
-- The reading list for the person who will publish: every item as the app would show it, what changed since the last published copy, what still stops it, and the mark of exactly this content.
create or replace function public.library_course_review(p_id text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c jsonb; last jsonb; l text[] := coach_private.library_course_lists(p_id);
begin
  perform coach_private.library_require_admin();
  c := coach_private.library_course_content(p_id);
  if c is null then raise exception 'That course does not exist' using errcode = '22023'; end if;
  select r.content into last from public.library_course_release r where r.course_id = p_id order by r.version desc limit 1;
  return jsonb_build_object('id', p_id, 'label', c -> 'label', 'mark', coach_private.library_course_mark(c), 'problems', to_jsonb(coach_private.library_course_problems(p_id)),
    'details', c - l, 'detailsChanged', last is null or (last - l - 'version') is distinct from (c - l - array['version','held']),
    'removed', coalesce((select jsonb_agg(coalesce(o.value ->> 'title', o.value ->> 'id')) from unnest(l) k cross join jsonb_array_elements(coalesce(last -> k, '[]'::jsonb)) o
      where not exists (select 1 from jsonb_array_elements(coalesce(c -> k, '[]'::jsonb)) n where n.value ->> 'id' = o.value ->> 'id')), '[]'::jsonb),
    'items', coalesce((select jsonb_agg(jsonb_build_object('list', k.k, 'item', e.value, 'changed', last is null or not coalesce(last -> k.k, '[]'::jsonb) @> jsonb_build_array(e.value)) order by k.n, e.ordinality)
      from unnest(l) with ordinality k(k, n) cross join jsonb_array_elements(coalesce(c -> k.k, '[]'::jsonb)) with ordinality e), '[]'::jsonb));
end $$;
-- p_read_by: the name of the person who read the list. p_read_mark: the mark that came with it. The version never falls behind the course file in the app, so a phone always knows which copy is newer.
create or replace function public.library_course_publish(p_id text, p_read_by text, p_read_mark text, p_note text default '') returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := coach_private.library_require_admin(); now_content jsonb; last public.library_course_release; bad text[]; v int; reader text := btrim(coalesce(p_read_by, ''));
begin
  perform pg_advisory_xact_lock(hashtext('library_course:' || p_id));
  now_content := coach_private.library_course_content(p_id);
  if now_content is null then raise exception 'That course does not exist' using errcode = '22023'; end if;
  if char_length(reader) not between 3 and 80 or reader !~ '[[:alpha:]]' then raise exception 'Write the name of the person who read this course' using errcode = '22023'; end if;
  if p_read_mark is distinct from coach_private.library_course_mark(now_content) then raise exception 'This course changed after it was read. Read the list again.' using errcode = 'P0409'; end if;
  bad := coach_private.library_course_problems(p_id);
  if cardinality(bad) > 0 then raise exception 'Not published. %', array_to_string(bad[1:5], '; ') || case when cardinality(bad) > 5 then format('; and %s more', cardinality(bad) - 5) else '' end using errcode = '22023'; end if;
  select * into last from public.library_course_release r where r.course_id = p_id order by r.version desc limit 1;
  -- A course file can be held back until a person has read it. This person now has: what is published is no longer held.
  now_content := now_content - 'held';
  if last.content - 'version' = now_content - 'version' and last.version >= (now_content ->> 'version')::int then raise exception 'The app already has this course' using errcode = '22023'; end if;
  v := greatest(coalesce(last.version, 0) + 1, (now_content ->> 'version')::int);
  insert into public.library_course_release(course_id, version, content, note, published_by, read_by_name, read_mark) values (p_id, v, now_content || jsonb_build_object('version', v), left(coalesce(p_note, ''), 300), me, reader, p_read_mark);
  return v;
end $$;
create or replace function public.library_course_history(p_id text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform coach_private.library_require_admin();
  return coalesce((select jsonb_agg(x) from (select r.version, r.note, r.published_at as at, r.read_by_name as "readBy" from public.library_course_release r where r.course_id = p_id order by r.version desc limit 30) x), '[]'::jsonb);
end $$;

revoke all on function public.library_course_release_fixed(), coach_private.library_course_lists(text), coach_private.library_course_content(text), coach_private.library_course_problems(text), coach_private.library_course_load(jsonb),
  coach_private.library_course_mark(jsonb), coach_private.library_course_plain(text, boolean) from public, anon, authenticated;
revoke all on function public.library_course_list(), public.library_course_get(text), public.library_course_save(text, text, jsonb, timestamptz), public.library_course_item_save(text, text, text, jsonb, int, timestamptz),
  public.library_course_item_remove(text, text, text, timestamptz), public.library_course_check(text), public.library_course_review(text), public.library_course_publish(text, text, text, text), public.library_course_history(text) from public, anon, authenticated;
grant execute on function public.library_course_list(), public.library_course_get(text), public.library_course_save(text, text, jsonb, timestamptz), public.library_course_item_save(text, text, text, jsonb, int, timestamptz),
  public.library_course_item_remove(text, text, text, timestamptz), public.library_course_check(text), public.library_course_review(text), public.library_course_publish(text, text, text, text), public.library_course_history(text) to authenticated;
