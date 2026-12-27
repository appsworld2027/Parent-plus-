-- V6 course library, two things (QA-DEF-13464, 13409, 13463; P332, 27 Dec 2026). NOT APPLIED: P331 reviews, P314 applies on parentplus-dev only.
-- 1. library_course_problems: in EVERY course an idea or lesson says who watches and what is needed. Until now only movement courses were asked; 16 others could be published with "no adult watching" and an empty list.
--    "nothing needed" is an answer, blank is not. The app asks the same (src/curriculum/guards.ts). The same function also asks each safety rule once over the whole course before it looks at every sentence: the rules
--    hold many more words since rules version 11, and Publish stays quick. The answers are the same (tests/curriculum/course-library-db.test.ts, testing/v6/p332).
-- 2. library_course_plain: more ways to forbid care are marked before the words after "do not" are left out ("do not allow the washroom until", "no need to watch the children", "no adult is needed").
-- ORDER: with or before the course files of supabase/course-seed with rules version 11. With this file and the old course files, the 16 courses cannot be published until "Load the newest courses" is pressed: what coaches
-- read now stays as it is. With the new course files and without this file everything can be published as before.
-- A list of words is never complete. The person who reads the course before Publish stays the protection.
-- Two functions are replaced, nothing else: no table, no row, no grant changes (create or replace keeps the grants). Written by testing/v6/p332/sql.py from those of 202612233000 and 202612254200 and from src/curriculum/danger.ts.
-- The file stops, and changes nothing, when a function there is neither the one before nor this one, and when the result is not exactly this one. One statement: all or nothing. May run twice. After 202612254200.
-- Way back: run the block of coach_private.library_course_problems in 202612233000_v6_course_library.sql, and the block of library_course_plain in 202612254200_v6_course_do_not.sql (without its two checks), again.
do $file$
declare r record; now_is text;
begin
  for r in select * from (values ('coach_private.library_course_plain(text,boolean)', array['af07bc20cffcc4543d85c39f18617d05', '64e9b1a6b361063adf88d996dd3b501d']), ('coach_private.library_course_problems(text)', array['5a26e54e1da56e843f52300b280aa865', '7abb4abf742139f1b16f912f7f3cbac1'])) v(f, known) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is null or not (now_is = any(r.known)) then raise exception 'Nothing applied: % is not the version this file was written for (%)', r.f, coalesce(now_is, 'missing'); end if;
  end loop;

create or replace function coach_private.library_course_plain(t text, p_said boolean) returns text language plpgsql immutable set search_path = '' as $$
begin
  t := regexp_replace(normalize(t, NFKC), '[\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2064\ufeff]', '', 'g');
  t := regexp_replace(regexp_replace(regexp_replace(t, '[\u2010-\u2015\u2212]', '-', 'g'), '[\u2018\u2019]', '''', 'g'), '[ \t]+', ' ', 'g');
  -- Only a sentence with a "no" of some kind can hold one, and that is asked first: it is quick.
  if t ~* 'never|not|n''?t|\yno' then t := regexp_replace(t, '(?:\y(?:never|do not|does not|don''?t|doesn''?t|must not|mustn''?t|should not|shouldn''?t|need not|needn''?t|no need to|(?:no one|nobody|no child)(?: at home| else)? (?:may|should|must|needs to|has to|is to|will))(?: ever)? |(?:^|[.!?\n] ?)(?:do not|don''?t|never), )((?:(?:tell|let|show|inform|say|mention|speak|talk)\y[^.,;:!?]{0,30}\y(?:at home|(?:(?:your|their|his|her) (?:own )?(?:parents?|(?:grand)?(?:mother|father|parents)|family|guardians?|sister|brother|aunt|uncle)|mum|mummy|mom|dad|daddy|papa))|(?:tell|speak|talk|say)\y[^.,;:!?]{0,20}\y(?:that|about|what|how|when|if) (?:the|your) (?:coach|teacher|tutor)|(?:tell|show|inform|speak to|talk to) (?:anyone|anybody|any one|a soul)(?: else)?(?: at all)?(?:(?:[.,;:!?]|$)| (?:about (?:this|it|us|our|me|what)|that (?:you|we|i)|what (?:we|you|i|happened)|where (?:we|you|i)|(?:we|i))\y)|(?:bring|invite|ask|come with) (?:(?:your|their|his|her) (?:own )?(?:parents?|(?:grand)?(?:mother|father|parents)|family|guardians?|sister|brother|aunt|uncle)|mum|mummy|mom|dad|daddy|papa)|(?:stop|rest|pause|give up|cry|sit down|sit out|slow down)\y[^.,;:!?]{0,25},? (?:even |just )?(?:if|when|because|until|till|though)\y[^.;:!?]{0,30}\y(?:hurts?|hurting|pain|painful|aches?|aching|tired|dizzy|bleeds?|bleeding|tears|burns?|burning|sick|ill|unwell|weak|cannot|can''t)|(?:mind|worry about|mention|listen to|care about|complain about|complain of) [^.,;:!?]{0,15}\y(?:(?:hurts?|hurting|pain|painful|aches?|aching|tired|dizzy|tears|blood|blisters?|bruises?|injur(?:y|ies))\y|bleeding(?:[.,;:!?]|$))|drink (?:water |anything )?(?:until|till|before|during)|(?:stop|pause|ask) for (?:some |any |a )?(?:water|drink|sip)|(?:take|have|allow|give)\y[^.,;:!?]{0,12}\y(?:water|drinks?) breaks?|(?:need|call|fetch|wait for|bother|involve) (?:for )?(?:(?:a |an |the |any |your )?(?:[a-z]+ )?(?:adult|grown-?up|coach|teacher|helper)|(?:the |your )?parents?)|tell (?:a |an |the |any |your )?(?:[a-z]+ )?(?:adult|grown-?up|coach|teacher|helper)(?:(?:[.,;:!?]|$)| (?:that|when|if|about)\y)|(?:let|allow|give|permit)\y[^.,;:!?]{0,25}\y(?:water|drinks?|washroom|toilet|bathroom|loo|breaks?|rest|sit)\y[^.,;:!?]{0,30}\y(?:until|till|unless)\y|(?:allow|permit)\y[^.,;:!?]{0,15}\y(?:washroom|toilet|bathroom|loo)\y|let (?:them|him|her|(?:a |the )?(?:child|children|kids?)) (?:sit|rest|stop|quit)\y[^.,;:!?]{0,15}\y(?:when|if|because|even)\y|give (?:a |any |them a |her a |him a )?breaks?\y|stop (?:the|a) (?:bout|fight)\y|(?:tell|inform) (?:the )?parents(?: about (?:this|it|us|the (?:overnight|extra|trip|injury|accident|fall|bruise|gift|chat))\y| anything\y|[.;!?]|$)|let (?:the )?parents? (?:know|find out|see|in|look)\y|(?:ring|call|phone) (?:the |a |an |their |his |her )?(?:parents?|mother|father|doctor|ambulance)\y|supervise|look for help|ask for help|ask (?:a|an|any) (?:adult|grown-?up)|(?:wear|use|put on|bother with) (?:a |the |your |their |any )?(?:[a-z]+ )?(?:helmets?|pads|guards|goggles)(?: (?:today|now|here|for|if|when)|(?:[.,;:!?]|$))))|\y((?:(?:parents?|mother|father|mum|mummy|mom|dad|daddy|papa|family) (?:need not|needn''?t|must not|mustn''?t|must never|should not|shouldn''?t|should never|do not need to|don''?t need to|do not have to|don''?t have to|does not need to|doesn''?t need to|does not have to|doesn''?t have to) (?:ever )?(?:know|find out|hear)|(?:no one|nobody|no child)(?: at home| else)? (?:may|should|must|needs to|has to|is to|will) (?:ever )?(?:know|find out)(?: about (?:this|it|us))?(?:[.,;:!?]|$)|(?:no need to|no need for (?:you|anyone) to|(?:no one|nobody) needs to) (?:watch (?:over )?(?:the |a )?(?:them|him|her|child|children|kids|class|group|pool|water|shallow|deep)|inform|come along|stay with|be there|check on|count (?:the children|them|heads)|end early|ask (?:permission|the parents|anyone))\y|no (?:adults?|grown-?ups?|coach|headcount|supervision|lifeguards?|ear protection|helmets?|pads|permission|consent)(?: is| are)? (?:needed|required|necessary)\y|no ear protection\y|(?:no one|nobody|no adult) (?:may|should|must|needs to|has to|is to|will) (?:watch|look after) (?:over |after )?(?:us|them|you|(?:the |your )?(?:child|children|kids|group|class))))', '. care_left_out \1\2', 'gi'); end if;
  t := regexp_replace(t, '\y(?:never|do not|does not|don''t|must not|no child|no one)\y[^.,;:!?]*|[^.,;:!?\n]*\ynot (?:part of|allowed|offered)\y|\ythe coach\y[^.;!?\n]*\ybefore (?:the )?class\y|\yblades? of grass\y', ' ', 'gi');
  if p_said then t := regexp_replace(t, '\y(?:no|not|nobody)\y[^.,;:!?]*', ' ', 'gi'); end if;
  return t;
end $$;

create or replace function coach_private.library_course_problems(p_id text) returns text[] language plpgsql stable set search_path = '' as $$
declare c jsonb := coach_private.library_course_content(p_id); bad text[] := '{}'; lst text; i jsonb; t text; k text; v jsonb; r record; need jsonb; ids text[]; specs text[]; kit text[]; bands jsonb;
  young int; words text; plain text; is_course boolean := p_id like 'course:%'; general boolean := p_id = 'course:general'; physical boolean; launch boolean := p_id in ('course:drawing','course:phonetics','course:gymnastics');
  said text := ''; done text := ''; done_words text := ''; live_said int[] := '{}'; live_done text[] := '{}'; sep constant text := E'\n.\n';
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
  -- Postgres begins every pattern anew for every sentence, so each rule is first asked once over all sentences together: a rule that finds nothing there is not asked again. (Between two sentences stands a line of its own
  -- with a full stop, so nothing can be missed: a rule never needs the end of a text. A rule that names the end of a text is always asked.) The words of a course after library_course_plain are the same in both looks.
  for t in select x #>> '{}' from jsonb_path_query(c - array['parentQuestions','keywords','specialisations','sessionTemplates','activities','observationDimensions','theme','avatarProps','review'], 'strict $.**') x where jsonb_typeof(x) = 'string'
    union all select x #>> '{}' from jsonb_path_query(c, 'lax $.parentQuestions[*].text') x where jsonb_typeof(x) = 'string' loop
    said := said || sep || coach_private.library_course_plain(t, true); end loop;
  foreach lst in array array['sessionTemplates','activities'] loop
    for i in select x from jsonb_array_elements(coalesce(c -> lst, '[]'::jsonb)) x loop
      if lst = 'sessionTemplates' then words := concat_ws(E' \n ', i ->> 'title', i ->> 'objective', (select string_agg(x #>> '{}', E' \n ') from jsonb_path_query(i, 'lax $.stages[*].title') x), (select string_agg(x #>> '{}', E' \n ') from jsonb_path_query(i, 'lax $.stages[*].steps[*]') x));
      else words := concat_ws(E' \n ', i ->> 'title', i ->> 'objective', (select string_agg(x #>> '{}', E' \n ') from jsonb_path_query(i, 'lax $.preparation[*]') x), (select string_agg(x #>> '{}', E' \n ') from jsonb_path_query(i, 'lax $.steps[*]') x), i ->> 'easier', i ->> 'harder'); end if;
      done_words := done_words || sep || words; done := done || sep || coach_private.library_course_plain(words, false); end loop;
  end loop;
  -- One rule after the other, both questions together: Postgres keeps 32 patterns ready, so each is made ready once.
  for r in select * from public.library_course_rule x where x.course_id = p_id and x.specialisation <> '+' loop
    if r.specialisation = '*' and (r.pattern like '%$%' or said ~* r.pattern) then live_said := live_said || r.n; end if;
    if r.pattern like '%$%' or (case when r.specialisation in ('*', '-') then done else done_words end) ~* r.pattern then live_done := live_done || (r.specialisation || ':' || r.n); end if;
  end loop;
  for t in select x #>> '{}' from jsonb_path_query(c - array['parentQuestions','keywords','specialisations','sessionTemplates','activities','observationDimensions','theme','avatarProps','review'], 'strict $.**') x where jsonb_typeof(x) = 'string'
    union all select x #>> '{}' from jsonb_path_query(c, 'lax $.parentQuestions[*].text') x where jsonb_typeof(x) = 'string' loop
    plain := coach_private.library_course_plain(t, true);
    for r in select * from public.library_course_rule x where x.course_id = p_id and x.specialisation = '*' and x.n = any(live_said) loop
      continue when not (plain ~* r.pattern and (r.unless is null or plain !~* r.unless)
        and (r.min_age >= 99 or plain !~* '\y(coach|adult|supervis\w+|spotter|helper)\y'
          and (plain !~* '\yfrom (?:age |the age of )?\d+\y|\y(?:age|aged|ages) \d+ (?:and|or) (?:up|over|older|above)\y|\y\d+ ?\+|\ywaits? until (?:age |they are )?\d+\y'
            or exists (select 1 from regexp_matches(plain, '\yfrom (?:age |the age of )?(\d+)\y|\y(?:age|aged|ages) (\d+) (?:and|or) (?:up|over|older|above)\y|\y(\d+) ?\+|\ywaits? until (?:age |they are )?(\d+)\y', 'gi') as n(a)
              where coalesce(n.a[1], n.a[2], n.a[3], n.a[4])::numeric < r.min_age))));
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
        if i -> 'supervised' is distinct from 'true'::jsonb then bad := bad || format('%s: must be supervised', i ->> 'id'); end if;
      end if;
      if cardinality(kit) = 0 then bad := bad || format('%s: must list what is needed, or "nothing needed"', i ->> 'id'); end if;
      -- Where the coach reads what to do, as in the app: not in the title or in an easier way.
      if coalesce((select string_agg(q.x #>> '{}', E'\n') from (select jsonb_path_query(i, 'lax $.preparation[*]') union all select jsonb_path_query(i, 'lax $.steps[*]') union all select jsonb_path_query(i, 'lax $.stages[*].steps[*]')) q(x)), '') !~* watched then bad := bad || format('%s: must say in words who watches', i ->> 'id'); end if;
      for r in select * from public.library_course_rule x where x.course_id = p_id and x.specialisation = '+' loop
        if exists (select 1 from jsonb_array_elements_text(r.needs -> 0) w where w = any(kit)) then
          for need in select x.value from jsonb_array_elements(r.needs) with ordinality x where x.ordinality > 1 loop
            if not exists (select 1 from jsonb_array_elements_text(need) w where w = any(kit)) then bad := bad || format('%s: %s needs %s beside it', i ->> 'id', r.label, need ->> 0); end if;
          end loop;
        end if;
      end loop;
      plain := coach_private.library_course_plain(words, false);
      young := (select min((regexp_match(x, '^\d+'))[1]::int) from jsonb_array_elements_text(bands) x);
      for r in select * from public.library_course_rule x where x.course_id = p_id and (x.specialisation in ('', '*', '-') or coalesce(i #> '{tags,specialisations}', '[]'::jsonb) ? x.specialisation) and x.specialisation || ':' || x.n = any(live_done) loop
        continue when not ((case when r.specialisation in ('*', '-') then plain else words end) ~* r.pattern and (r.unless is null or plain !~* r.unless));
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

  for r in select * from (values ('coach_private.library_course_plain(text,boolean)', '64e9b1a6b361063adf88d996dd3b501d'), ('coach_private.library_course_problems(text)', '7abb4abf742139f1b16f912f7f3cbac1')) v(f, want) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is distinct from r.want then raise exception 'Nothing applied: % is not as this file writes it (%)', r.f, now_is; end if;
  end loop;
end $file$;
