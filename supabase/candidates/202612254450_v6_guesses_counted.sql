-- CANDIDATE, NOT APPLIED. Coach Plus V6, names of children (QA-DEF-13709, the rest; V6-R-24, V6-R-27, AGENTS.md A8). P333, 27 Dec 2026. After 202612254300; before or after 202612254400 and 202612254410.
-- WHY: an invited coach sees the children of their own classes only. A note with a child's name is refused and any other word is accepted, so 300 guesses in 17 seconds read out the other classes. The coach's page, its answers
--   (what to bring, fees, seats) and the name of the coach answered in the same way, and v6_words_to_ask stopped asking about a word of the own class as soon as another word was a child.
-- WHAT (ruling of P314, provisional): the rule stays as strict as it is, and the answers are counted, together with the words v6_words_to_ask has told. After 20 in 24 hours for children this coach does not teach, a text with a word that
--   is not on the list of everyday words gets one same answer, a name or not. Everyday texts go on working; five more refusals of such texts, and every text gets that answer. It ends by itself, 24 to 28 hours after the refusals.
--   Children the coach teaches cost nothing. The owner, an Admin and the server itself are not counted. The app needs no change: it says "A word in this may be a child's name. Use other words, or a shorter text."
-- HOW: a refusal is an error, and an error takes back every row written with it. A sequence is not taken back, so each member of staff has one, made when they join. It holds seven counts of four hours each, and no word.
-- Additive: five private functions, one word list, seven triggers, one sequence for each member of staff, two new bodies. No public function gets another shape.
-- One statement: all or nothing. Re-runnable. Plain ASCII. Test: tests/names-guesses-counted-db.test.ts; parallel connections: testing/v6/p333/race.py.
-- ROLLBACK, by block and never the whole file: v6_words_to_ask of 202612254300, assert_note_names_no_other_child of 202612251000 with "coach_private.child_own_name(s.id)" for "s.name" (as 202612252300 leaves it); then the lines marked with ">". The sequences may stay.
--   > drop trigger if exists a_guesses_counted on public.coach_pages; drop trigger if exists a_guesses_counted_more on public.coach_pages; drop trigger if exists a_guesses_counted on public.coach_faq; drop trigger if exists a_guesses_counted on public.coach_persona;
--   > drop trigger if exists a_guesses_counted on public.coach_profile; drop trigger if exists a_guesses_counted on public.provider_profiles; drop trigger if exists a_guesses_counted on public.profiles; drop trigger if exists a_name_counter on public.academy_staff;
--   > drop function if exists coach_private.page_guesses_counted(); drop function if exists coach_private.page_text_names(text, text[], boolean); drop function if exists coach_private.name_counter(); drop function if exists coach_private.name_guesses(int); drop function if exists coach_private.name_unsure(text, text[]); drop function if exists coach_private.note_words();
do $file$
declare r record; now_is text;
begin
  for r in select * from (values
    ('public.v6_words_to_ask(uuid,uuid,text)', array['113c0820548345495045f25a4fe14cf8', 'f736705e7575ec94354dea163a846ae4']),
    ('coach_private.assert_note_names_no_other_child(uuid,text,uuid[],text)', array['c386fbe350b55158faf5a7deb799dc6d', '7a18e2031c8690047ae2093f727b37e0'])) v(f, known) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is null or not (now_is = any(r.known)) then raise exception 'Nothing applied: % is not the version this file was written for (%)', r.f, coalesce(now_is, 'missing'); end if;
  end loop;

  -- Words of the app's lessons and of notes to families that are no child's name. One that is a name (Joy, Rose, Swara) is left out on purpose. Used only after the limit.
  create or replace function coach_private.note_words() returns text[] language sql immutable set search_path = '' as $f$ select string_to_array($w$about absent academies accept accepted access account across act action active activity add added adding address adds adjust admin adventures after afterwards again against ago agree agreed ahead aid aim air allergies allow allowed alone along alongside aloud already also alternate always amount angle animal animals ankle ankles another answer answered answers any anyone anything anyway anywhere apart app appear appears approval approve approved apron arches area around arrange arrive arrived arriving arrow aside ask asked asking asks assistant attacked attacker attendance attended attending attends attention audience available await awaiting awaits awareness away back background backhand backs backward backwards bad bag bags balanced ball balloon balls band bands bar bare base basket bat bats batter beads beanbag beans bear beat beats beautiful beautifully because become becomes bed been before began begin beginning begins behind being belong belongs below belt bend bends bent beside better between bigger bird birds bit blank blanket block blocks blow blunt boards boat body book bookmark books border both bottle bottom bounce bounces bowl bowls box boxes brake branches brave break breakfall breakfast breaks breath breathe breathless breaths bridge bright brighter brightest bring brings brother brought brown brushes build building bump bus busy butterfly button buy buying cake calculation calf call calling calls calm calmly calmness calves came camera cancel canceled cancelled cannot cap capital capitals caps capture car card cards care careful carefully carry cars cartons cases cash castling catch catcher catches catching category caught centre certificate chain chair chalk challenge change changed changes changing chapter character characters charge chart chat check checked checking checks chest chin chisel choice choices choose chooses choosing chord chosen circle circles clap clapping claps clean clear clearly clever climb clock close closed closely closer closes closing cloth clothes clue clues coach coaches code coins cold collect collector colored colors coloured colours column columns comb combine come comes comfort comfortable comfortably comic coming common compare complete compose concept concert conductor cone cones confident confirm confirmation confirmed connect connected consonants contact contains content continue continues control controlled cool coordination copied copies copy cord core corner corners correct corrected correction corrections correctly corridor costume costumes cotton could count counted counters counting counts court cover covers cow crab crane cream created creating creativity creature credit cross crossing crouch crow crumpled cry cup cups curiosity curl curve curved curves cut cuts cutting dab damp danced dances danger dark darker darkest darks date dates dear decide decorate deep delete deleted describe describes design detail details detective dice dictation difference different dig digit dinner dip direction directions disagree discover distance divide dizzy doctor does dog doing done door dotted double doubt doubts dough down download draft drafts drawings drawn draws dribble dries drink drive drone drop dropped drops drum dry duck due during each ear earlier ears ease easier easily easy eat eaten edge edges effort egg either elbow elbows else email emails empty end ended ending endings ends enjoy enjoyed enjoying enjoys enough enquiries enter entrance entry envelope equal equally eraser estimate even evenly event every everybody everyday everyone everything everywhere exact example examples excellent except existing expected expired explain explaining explains explore expression extra eye eyes face faces facing fact facts fades failed fair fall falling falls false familiar families fan far fast faster father favourite feather fee feed feedback feeder feeds feel feeling feelings feels fees feet felt festival fetch fetches few fewer field fifteen figure file fill film find finding finds fine finger fingers fingertips finish finished finishes finishing firm firmly fish fist fit fits fix fixed flat flexible flies float floor flow flower flowers fly focus focused focuses focussed fold folded folder folds follow following follows food foot footwork forearm forearms forehand forehead fork form formation former forms forty forward found foundations fractions frame free freely freeze fresh friend friendly friends frog front fruit fruits full fuller fun funny furniture further future game games gap gaps garden gate gates gave gentle gently get gets getting giant gift give given gives giving glance glass glide glue goal goals goat goes going golden gone good goodbye got gradual grandfather grandmother graph gravel great greet greeting grid grip groove ground grow grown grows growth guard guardian guardians guards guess guesses guest guests guide habits hair half halfway hall halves handed handle hands handshake handshakes hang hanging hangs happen happened happens happy hard harder hardest harm harmonium hat hatching head heading headings headline health hear heard hears heart heavy heel heels height held hello helmet helped helper helping helps hen here hidden hide hides higher hills hint hips hit hits hitter hitting hold holding holds hole holes hoop hops hot house household houses hug hum hunt hurt hurts ice idea ideas ill imagination imagine important improved improvement improves improving inbox include including independence independent indoors informed ink inside instead instructions instrument instruments interest internet interrupted into introduce invent invitation invite invited invoice invoices item itself jar jewellery job jobs jog jogging join joining joins joint judge jump jumped jumping jumps just keep keeps kept key keys kicked kicking kicks kind kindly kinds kitchen kite knee kneel knees knew knock knot knots know known knows lab label labels laces ladder laid lamp land landing lands lantern lap large larger last lasts later laughed lay layer layers layout lead leader leads leaf lean leans learned learner learning learns learnt least leave leaves leaving left leg legs lemon lemons length lengths less lets letting library lid lids lie lies life lift lifted lifting lifts light lighter lightly like liked likes limit line lines link links lip lips list listen listened listener listeners listening listens live living loaded loading location lone long longer look looked looking looks loop loops loose loosen loses lost lot lots loud louder loudly loved lovely loves loving low lower lunch lunge lying made main make makes making manage mango many map march marching marked marker markers mask mat matched matches mate materials mats matters meal mean meaning means meanwhile measure medal medals meet meeting member memory mend mention menu message messages metres microphone might mind mine minor minute mirror missed misses missing mistake mistakes mix mixes mixing model moment moments money month monthly months mood more most mother motion mountain mountains mouse mouth move moved movement movements moves moving much mud multi must mystery name names naming narrow natural near nearby nearest neat neatest neatly neatness neck need needed needing needle needles needs negative neither net nets never newest news newspaper next nib nice nickname nobody non none nor normal normally north nose note notebook notebooks noted notes nothing notice notices now number numbers nut object objects observation observe odd offer offline often oil okay older once ones only onto open opened opening opens opposite opps optional order ordinary organisation original other others outline outside ovals over overarm overdue overhead overlap owes own owner pace pack pad pads page paid pain painted paintings paints pair pairs pale palm palms papers paragraph parent park parrot part participation partner partners parts pass passage passes passing password past paste patch path paths patience patient pattern patterns pause pawn pawns pay payment payments pencils pending pens people per percent perform period permission person personal pet phone photo photos phrase phrases pick picks pickup picture pictures piece pieces pinch pitch place placed places plain plan plank planned planning plans plant plastic plate plates played player playing plays please plop plough poem point pointing points polite politely pose poses position positions possible post posted postponed posture pot practiced practicing practise practised practising praise prep prepare present press pressure pretend prevent preview prices printed prints privacy private privately prize prizes problem profile progress project promise proportion protect proud provide publish published pull pulled pulse punch punches puppet purpose push pushed pushes pushing put puts putting puzzle quality quarter quarters question questions quick quicker quickly quiet quietly race racket rackets rail rainbow raining rainy raise raises rally ran range raw reach reached reaches reaching react read reader reads ready real really reason reasoning reasons rebound recall recap receipt receipts receive received recognise recognition record recorded recording records rectangle reference reflection refund regards register rehearsal rehearse relax relaxed relay reload remember remembers remind reminder reminders reminds remove removed reopen reopens repeat repeating repeats replaced replay replies reply report request requests required reschedule rescheduled respect rest restart resting restore rests result results retell return returning reuse review revise revision rewrite rhyme rhymes ribbon ribbons right rim ring rings rink rinse rise rising road roadmap roads robot rocking rod role roles roll rolled rolling rolls room rope rough round rounds routine row rows rub rubber rubbing rug rule ruled ruler rules run running runs rupees sad safe safely said salt same sample sand sang save saved saves saving saw say saying says scale scarf scarves scene schedule scissors scoop score scrap scraps screen search seat seated seconds secure see seeing seen sees select send sending sends sense sent sentence sentences separate sequence serve server serves set sets settings settle settles sew shade shades shadow shadows shake shaker shakers shall shape shaped shapes share shared shares sharing shark sharp sheet sheets shelf shield shin shirt shoe shoes shoot shop short shorter shot shots should shoulder shoulders shout show showed showing shown shows shuffle shuffles shut shuttle shuttles shy side sides sideways sigh sign signal signals signs silence silent silently silly simple since sing single sings sink sip siren sister site sitting sixteen size sized sizes sketchbook skewer ski skill slant slanting slap sleep sleepy slide slides slip slips slits slope slow slower slowly smaller smile smiled smiles smooth smoothly snack snake snakes sob sock socks soft softer softly sole solve solved solves solving some someone something sometimes sore sorry sort space spaced spaces spacing spare speak speaks speech speeches speed spin split spoke sponge spoon spoons sport sports spot spots spotter spotting spread spy square squared squares squat squiggle squirrel stamp stance stances stand standing stands start started starting starts stations statue statues stay staying stays steadily steady steering stem step steps stick sticks sticky still stitch stop stopped stopping stops straight strap straw stray street strength stretch stretched stretches stretching string strings strip strips strong stronger strongest structure strum stuck student study stumps style subject such suggest suit suits summary sums supervise surprise surprised swap sway sweep sweets swing swings switch syllabus tables tabletop tags tail take taken takes taking tale talk talking talks tall tap tape taped tapping taps target targets task tasks taster taught tea teach teacher teaches teaching teammate teams teamwork tear technique teeth tell tells tens test tests text texture thank thanks their theirs theme themselves there these thick thigh thighs thin thing things think thinking thinks thirty those thought threes threw throat through throughout throw thrower throwing throws thumb tick tidy tie tied tiffin tight tilt times timetable timings tip tiptoe tired tissue title today toe toes together told tomorrow tone tones tongue took tools top topic topics torch torn toss tosses total touch touches touching tour towards towel tower toy trace tracing trade traditional traffic train travel tray treasure tree trees triangle triangles tricky tried tries trip trips trophy true try trying tub tubes tuck tucked tug tummy tune turn turned turning turns twelve twenty twice twist twists type typed umbrella unavailable unchanged unclear underarm underfoot underline understand understanding undo unknown unsure until unwell update updated updates upright ups upset upside urgent use used useful uses using usual valid value values vegetables vehicle venue very view village visible vocabulary voice voices volley vowel vowels waist wait waited waiting waits wake walk walking walks wall walls want wanted wants warm warmup warrior wash washable washed watch watches watching watery wave waves wax way ways wear wearing weather weave week weeks weight welcome well went wet wheels whenever where whether which while whisper whoever whole whose wide wider width widths wiggle wind windmill window windows wings winner winners wipe wish within without won wonderful wording work worked working works workspace worry worth would wrap wrist wrists write writes written wrong wrote yesterday yet younger yours yourself zero zigzag zigzags zip zone ca wo hi ok a i$w$, ' ') $f$;

  -- Is there a word in it that the rule might stop at for some child? It never looks at the children, so its answer tells nothing. `known`: the names of the child the note is about.
  create or replace function coach_private.name_unsure(said text, known text[]) returns boolean language sql stable set search_path = '' as $f$
    with own as materialized (select distinct coach_private.name_key(p) k, coach_private.name_canon(lower(normalize(p, NFC))) c from unnest(coalesce(known, '{}')) n, regexp_split_to_table(coalesce(n, ''), '[' || coach_private.name_separators() || ']+') p where p <> ''),
      word as materialized (select distinct coach_private.name_key(w) k, coach_private.name_canon(lower(normalize(w, NFC))) c, w ~ '[\u0900-\u109F\u1780-\u17FF]' indian
        from regexp_split_to_table(coach_private.name_readable(regexp_replace(coalesce(said, ''), '(n[''' || U&'\2019' || ']t|[''' || U&'\2019' || '](s|m|d|ll|re|ve))(?![A-Za-z0-9])', '', 'gi')), '[' || coach_private.name_separators() || ']+') w where w <> '' and strpos(w, E'\x01') = 0)
    select exists (select 1 from word x where not case when x.indian then coach_private.name_ordinary(x.c) or x.c = any (coach_private.class_words()) or exists (select 1 from own o where o.c = x.c)
      else x.k = any (coach_private.note_words()) or x.k = any (coach_private.class_words()) or x.k = any (coach_private.small_words()) or exists (select 1 from own o where x.k = o.k or x.k = o.k || 's') end)
  $f$;

  -- How often this person was told, in the last 24 hours, that a word is a child they do not teach: refusals (the counter) and words of v6_words_to_ask. `more`: add to it first.
  -- One at a time for each person, until the end of the request. The counter is written before anything is looked at, so a request that may only read stops here, whatever its text.
  create or replace function coach_private.name_guesses(more int default 0) returns int language plpgsql volatile security definer set search_path = '' as $f$
  declare seq text := format('coach_private.%I', 'name_refused_' || replace(auth.uid()::text, '-', '')); v bigint; at_now bigint := floor(extract(epoch from clock_timestamp()) / 14400)::bigint; at_then bigint; counts bigint; all_counts constant bigint := (1::bigint << 35) - 1;
  begin
    perform pg_advisory_xact_lock(hashtextextended('name_questions' || auth.uid()::text, 0));
    if to_regclass(seq) is null then return 99; end if; -- no counter: nothing is told
    execute 'select last_value from ' || seq into v;
    at_then := v >> 35; at_now := greatest(at_now, at_then);
    -- Seven counts of five bits, the newest last: this stretch of four hours and the six before it.
    counts := case when at_now - at_then >= 7 then 0 else ((v & all_counts) << (5 * (at_now - at_then))::int) & all_counts end;
    counts := counts - (counts & 31) + least(31, greatest(0, (counts & 31) + more));
    perform setval(seq::regclass, (at_now << 35) | counts);
    return (select sum((counts >> (5 * i)) & 31) from generate_series(0, 6) i)
      + (select count(distinct w) from coach_private.name_questions q, unnest(q.words) w where q.user_id = auth.uid() and q.asked_at >= now() - interval '24 hours');
  end $f$;

  -- One counter for each member of staff, made when they join: it must be there before the first refusal, which would take it back.
  create or replace function coach_private.name_counter() returns trigger language plpgsql security definer set search_path = '' as $f$
  declare seq text := format('coach_private.%I', 'name_refused_' || replace(new.user_id::text, '-', ''));
  begin
    if to_regclass(seq) is not null then return null; end if;
    perform pg_advisory_xact_lock(hashtextextended('name_counter' || new.user_id::text, 0));
    begin execute 'create sequence if not exists ' || seq; execute 'revoke all on sequence ' || seq || ' from public, anon, authenticated, service_role';
    exception when duplicate_table or unique_violation then null; -- made at the same moment by another request, which has finished
    end;
    return null;
  end $f$;
  drop trigger if exists a_name_counter on public.academy_staff;
  create trigger a_name_counter after insert or update of user_id on public.academy_staff for each row execute function coach_private.name_counter();
  for r in select distinct 'coach_private.name_refused_' || replace(g.user_id::text, '-', '') as seq from public.academy_staff g where g.user_id is not null loop
    if to_regclass(r.seq) is null then execute 'create sequence ' || r.seq; execute 'revoke all on sequence ' || r.seq || ' from public, anon, authenticated, service_role'; end if;
  end loop;

  -- Notes and messages to a class: every door calls this one (save_observation, both functions for a class message).
  create or replace function coach_private.assert_note_names_no_other_child(target_academy uuid, audience_kind text, recipients uuid[], note_text text) returns void language plpgsql volatile security definer set search_path = '' as $f$
  declare others text[]; own text; owns text[]; whom uuid; named text; unanswered constant text := 'A word may be a child''s name. Say whether it is, or use another word.'; spent int; why text; said text; again text;
  begin
    others := coach_private.child_names(target_academy, case when audience_kind = 'batch' then '{}' else recipients end);
    if audience_kind <> 'batch' and cardinality(recipients) = 1 then select coach_private.child_own_name(s.id) into own from public.students s where s.id = recipients[1] and s.academy_id = target_academy; end if;
    owns := array_remove(array[own], null); whom := case when audience_kind = 'batch' then target_academy else recipients[1] end;
    named := case when audience_kind = 'batch' then 'A message to a class cannot name a child. Take the name out.' else 'This note names another child. Take that name out. Nicknames are not detected, so please check.' end;
    -- The owner, an Admin and the server itself: as before.
    if auth.uid() is null or coach_private.owns_academy(target_academy) or coach_private.staff_is_admin(target_academy) or not exists (select 1 from public.academy_staff g where g.academy_id = target_academy and g.user_id = auth.uid() and g.revoked_at is null) then
      perform coach_private.assert_names(note_text, others, owns, note_text, whom, named, unanswered); return;
    end if;
    spent := coach_private.name_guesses();
    if spent >= 25 or (spent >= 20 and coach_private.name_unsure(note_text, owns)) then raise exception '%', unanswered using errcode = 'P0409'; end if;
    begin
      perform coach_private.assert_names(note_text, others, owns, note_text, whom, named, unanswered); return;
    exception when sqlstate '22023' or sqlstate 'P0409' then get stacked diagnostics why = returned_sqlstate, said = message_text;
    end;
    -- Counted first, and given back when the children this coach teaches lead to the same answer by themselves.
    perform coach_private.name_guesses(1);
    begin
      others := coach_private.child_names(target_academy, case when audience_kind = 'batch' then '{}' else recipients end || array(select s.id from public.students s where s.academy_id = target_academy and not coach_private.staff_coach_sees_student(target_academy, s.id)));
      perform coach_private.assert_names(note_text, others, owns, note_text, whom, named, unanswered);
    exception when sqlstate '22023' or sqlstate 'P0409' then get stacked diagnostics again = returned_sqlstate;
    end;
    if again = why then perform coach_private.name_guesses(-1); end if;
    if spent >= 20 then raise exception '%', unanswered using errcode = 'P0409'; end if;
    raise exception '%', said using errcode = why;
  end $f$;

  -- The words of the coach's page, its answers and the coach's own names. The rules that refuse them stay where they are; this counts what they would tell, one for each text that was changed.
  -- First argument: "refused" when the rule stops the save itself, "told" when the words are kept and the answer comes later. The others are the columns.
  create or replace function coach_private.page_guesses_counted() returns trigger language plpgsql security definer set search_path = '' as $f$
  declare j jsonb := to_jsonb(new); was jsonb; me uuid := auth.uid(); col text; one text; every text[]; seen text[]; texts text[]; old_texts text[]; spent int; no constant text := case when tg_table_name = 'coach_pages' and tg_argv[0] = 'refused' then 'Do not name children on this page' else 'Do not name children on anything parents or the public see.' end;
  begin
    if me is null or me is distinct from coalesce(j ->> 'user_id', j ->> 'id')::uuid or not exists (select 1 from public.academy_staff g join public.academies a on a.id = g.academy_id where g.user_id = me and a.owner_id <> me and (g.role <> 'admin' or g.revoked_at is not null)) then return new; end if;
    if tg_op = 'UPDATE' then was := to_jsonb(old);
    else
      -- "insert ... on conflict do update": the row that is there. What is only told later is counted by the update that follows.
      execute format('select to_jsonb(t) from %I.%I t where t.%I = $1', tg_table_schema, tg_table_name, case tg_table_name when 'profiles' then 'id' else 'user_id' end) || case tg_table_name when 'coach_faq' then ' and t.intent = $2' else '' end into was using me, j ->> 'intent';
      if was is not null and tg_argv[0] <> 'refused' then return new; end if;
    end if;
    foreach col in array tg_argv[1:] loop
      continue when j -> col is not distinct from was -> col or jsonb_typeof(j -> col) = 'null';
      old_texts := array(select btrim(v #>> '{}') from jsonb_path_query(coalesce(was -> col, 'null'), 'strict $.**') v where jsonb_typeof(v) = 'string');
      texts := array(select distinct btrim(v #>> '{}') from jsonb_path_query(j -> col, 'strict $.**') v where jsonb_typeof(v) = 'string' and btrim(v #>> '{}') <> '' and btrim(v #>> '{}') <> all (old_texts));
      foreach one in array texts loop
        if spent is null then
          spent := coach_private.name_guesses(); every := coach_private.learner_names(me);
          seen := array(select s.name from public.students s where s.academy_id in (select a.id from public.academies a where a.owner_id = me union select g.academy_id from public.academy_staff g where g.user_id = me)
            and (coach_private.owns_academy(s.academy_id) or coach_private.staff_is_admin(s.academy_id) or coach_private.staff_coach_sees_student(s.academy_id, s.id)));
        end if;
        if spent >= 25 or (spent >= 20 and coach_private.name_unsure(case when col = 'slug' then replace(one, '-', ' ') else one end, '{}')) then raise exception '%', no using errcode = '22023'; end if;
        continue when not coach_private.page_text_names(one, every, col = 'slug');
        spent := coach_private.name_guesses(1);
        if coach_private.page_text_names(one, seen, col = 'slug') then spent := coach_private.name_guesses(-1); end if;
        if spent > 20 then raise exception '%', no using errcode = '22023'; end if;
      end loop;
    end loop;
    return new;
  end $f$;
  -- Would the rules of the page say that this names one of these children?
  create or replace function coach_private.page_text_names(said text, names text[], address boolean) returns boolean language sql stable set search_path = '' as $f$
    select coach_private.text_names_child(x.t, names) or coalesce(coach_private.public_text_error(x.t, coach_private.roster_tokens(names)) ->> 'kind' = 'child', false) or (address and coach_private.slug_names_learner(said, names))
      from (select case when address then replace(said, '-', ' ') else said end) x(t)
  $f$;
  for r in select * from (values
    ('a_guesses_counted', 'coach_pages', 'insert or update of activity, about, age_group, area, price_note', '''refused'', ''activity'', ''about'', ''age_group'', ''area'', ''price_note'''),
    ('a_guesses_counted_more', 'coach_pages', 'insert or update of slug, experience, qualifications, philosophy, programmes', '''told'', ''slug'', ''experience'', ''qualifications'', ''philosophy'', ''programmes'''),
    ('a_guesses_counted', 'coach_faq', 'insert or update of answer', '''told'', ''answer'''),
    ('a_guesses_counted', 'coach_persona', 'insert or update of display_name', '''refused'', ''display_name'''),
    ('a_guesses_counted', 'coach_profile', 'insert or update of call_name', '''told'', ''call_name'''),
    ('a_guesses_counted', 'provider_profiles', 'insert or update of name', '''told'', ''name'''),
    ('a_guesses_counted', 'profiles', 'insert or update of display_name', '''told'', ''display_name''')) v(trg, tab, evt, args) loop
    execute format('drop trigger if exists %I on public.%I', r.trg, r.tab);
    execute format('create trigger %I before %s on public.%I for each row execute function coach_private.page_guesses_counted(%s)', r.trg, r.evt, r.tab, r.args);
  end loop;

  -- As 202612254300, with the shared count, and a question counts when a child of another class changes the answer about the own words.
  create or replace function public.v6_words_to_ask(target_batch uuid, target_student uuid, said text) returns text[] language plpgsql volatile security definer set search_path = '' as $f$
declare home uuid; own text; found record; near record; guest boolean; told text[]; far text[] := '{}'; spent int;
begin
  select b.academy_id into home from public.batches b where b.id = target_batch and (coach_private.owns_academy(b.academy_id) or coach_private.staff_can_write_feedback(b.academy_id, b.id));
  if auth.uid() is null or home is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(coalesce(said, '')) > 10000 then raise exception 'Check the words' using errcode = '22023'; end if;
  guest := not coach_private.owns_academy(home);
  if guest then
    if char_length(coalesce(said, '')) > 1000 then raise exception 'Too many words to check. Shorten the text.' using errcode = '22023'; end if;
    perform pg_advisory_xact_lock(hashtextextended('name_questions' || auth.uid()::text, 0));
    delete from coach_private.name_questions q where q.asked_at < now() - interval '24 hours';
    if (select count(*) from coach_private.name_questions q where q.user_id = auth.uid() and q.asked_at >= now() - interval '10 minutes') >= 30 then raise exception 'Too many questions. Try again in ten minutes.' using errcode = '22023'; end if;
    told := array(select distinct w from coach_private.name_questions q, unnest(q.words) w where q.user_id = auth.uid());
    spent := coach_private.name_guesses();
    if spent >= 20 and not coach_private.staff_is_admin(home) then raise exception 'Too many questions. Try again tomorrow.' using errcode = '22023'; end if;
  end if;
  if target_student is not null then
    select coach_private.child_own_name(s.id) into own from public.students s where s.id = target_student and s.academy_id = home and exists (select 1 from public.enrolments e where e.student_id = s.id and e.batch_id = target_batch);
    if own is null then raise exception 'Not available' using errcode = '42501'; end if;
  end if;
  select * into found from coach_private.name_check(said, coach_private.child_names(home, array_remove(array[target_student], null)), array_remove(array[own], null));
  if not guest then return found.ask; end if;
  if (found.certain or cardinality(found.ask) > 0) and not coach_private.staff_is_admin(home) then
    -- Which of these words would not be asked about for the children this coach sees?
    select * into near from coach_private.name_check(said, coach_private.child_names(home, array(select s.id from public.students s where s.academy_id = home and (s.id = target_student or not coach_private.staff_coach_sees_student(home, s.id)))), array_remove(array[own], null));
    far := array(select distinct coach_private.name_word_hash(auth.uid()::text, w) from unnest(found.ask) w where w <> all(near.ask));
    -- A name for certain is asked about no more, and nothing else in the text is: that silence is an answer too.
    if found.certain and not near.certain then far := array[coach_private.name_word_hash(auth.uid()::text, E'\x01' || said)]; end if;
  end if;
  insert into coach_private.name_questions(user_id, asked_at, words) values (auth.uid(), now(), far);
  -- No error: an error would take back the count of this call.
  if cardinality(found.ask) > 5 or (cardinality(far) > 0 and spent - cardinality(told) + cardinality(array(select unnest(told) union select unnest(far))) > 20) then return null; end if;
  return found.ask;
end $f$;

  revoke all on function coach_private.note_words(), coach_private.name_unsure(text, text[]), coach_private.name_guesses(int), coach_private.name_counter(), coach_private.page_guesses_counted(), coach_private.page_text_names(text, text[], boolean) from public, anon, authenticated, service_role;
  revoke all on function coach_private.assert_note_names_no_other_child(uuid, text, uuid[], text) from public, anon, authenticated;
  revoke all on function public.v6_words_to_ask(uuid, uuid, text) from public, anon;
  grant execute on function public.v6_words_to_ask(uuid, uuid, text) to authenticated;

  -- What was written is what was tested.
  for r in select * from (values
    ('public.v6_words_to_ask(uuid,uuid,text)', 'f736705e7575ec94354dea163a846ae4'),
    ('coach_private.assert_note_names_no_other_child(uuid,text,uuid[],text)', '7a18e2031c8690047ae2093f727b37e0'),
    ('coach_private.note_words()', 'fa3b3d23b29888e63da701b868b55908'),
    ('coach_private.name_unsure(text,text[])', '8793cf373b23de4e998b7ac6b0bd94f3'),
    ('coach_private.name_guesses(integer)', '7c46eb66844f5483f09a547086a78b2a'),
    ('coach_private.name_counter()', 'f81468d2d1672d7f583a61ed910f2d46'),
    ('coach_private.page_guesses_counted()', 'f0fe72d2cc899960808925e4e1924c73'),
    ('coach_private.page_text_names(text,text[],boolean)', 'ae3f8077c0aab1549f77e228c5e090f9')) v(f, want) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is distinct from r.want then raise exception 'Nothing applied: % differs from the tested text (%)', r.f, now_is; end if;
  end loop;
end $file$;
notify pgrst, 'reload schema';
