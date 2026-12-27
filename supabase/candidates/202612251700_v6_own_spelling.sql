-- REPLACED by 202612252300_v6_names_joined.sql (P125, 24 Dec 2026: one file). NEVER APPLY THIS ONE; it was never applied to a hosted database. Kept for reading.
-- CANDIDATE, NOT APPLIED. Coach Plus V6, privacy S1 before real families (QA-DEF-13722, 13737, 13739, 13719, 13720; P125's rulings of 24 Dec 2026, provisional; V6-R-27, V6-R-37, AGENTS.md A8; 05-DECISIONS.md section 19).
-- One file: it holds 202612251400 too, which is not applied on its own. After 202612251000 (live) and 202612231950. The live functions are changed in place, piece by piece; every piece must be found once, and at the end every function
-- must have the fingerprint of the tested one, else the whole file fails and changes nothing. Re-runnable.
-- 1. Other spellings of one name are ASKED about: in one script (Riya and Ria), between English letters and an Indian script (Namrata, नम्रता), and names whose English spelling does not follow the sound (John, Mohammed), from a table.
-- 2. "How do you write it in your language?": the coach's own spelling counts like the typed name. New private table child_spellings, null for skipped; only for the name it was given for (name_hash); deleted with the child.
--    v6_save_child_spelling: who may correct the name (v6_rename_student). v6_child_spellings: who may read it; and the scripts the caller themselves wrote to families in. No visitor access.
-- 3. Several names of one family (two children, or two ways to write one) are read in one go, each with its own first name (P266): two children called Riya do not lock each other out, and a parent of two is answered in time.
-- 4. name_check without nested loops and without JIT, always both: with one plan kept, 4,000 letters beside 400 children took 12 to 20 seconds; without nested loops but with JIT every message would (P266, P280).
-- Not covered: the public page and the coach's own name, a child without an answer, nicknames. Rollback: run the functions named below from 202612251000, and child_names from 202612231997, again; the table may stay.
create table if not exists coach_private.child_spellings (student_id uuid not null references public.students(id) on delete cascade, script text not null, written text check (char_length(written) between 2 and 60), name_hash text not null,
  written_by uuid references auth.users(id) on delete set null, written_at timestamptz not null default now(), primary key (student_id, script));
alter table coach_private.child_spellings enable row level security;
revoke all on coach_private.child_spellings from public, anon, authenticated;


create or replace function coach_private.spelling_name_hash(name text) returns text language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(coalesce(name, ''), 'UTF8')), 'hex') $$;
-- The letters of each script, without its digits. Same as LETTERS in src/shared/ownSpelling.ts.
create or replace function coach_private.spelling_letters() returns table(script text, letters text) language sql immutable set search_path = '' as $$
  values ('latin', 'A-Za-z\u00C0-\u024F\u1E00-\u1EFF'),
    ('devanagari', '\u0900-\u0963\u0970-\u097F'),
    ('bengali', '\u0980-\u09E5\u09F0-\u09FF'),
    ('gurmukhi', '\u0A00-\u0A65\u0A70-\u0A7F'),
    ('gujarati', '\u0A80-\u0AE5\u0AF0-\u0AFF'),
    ('odia', '\u0B00-\u0B65\u0B70-\u0B7F'),
    ('tamil', '\u0B80-\u0BE5'),
    ('telugu', '\u0C00-\u0C65\u0C70-\u0C7F'),
    ('kannada', '\u0C80-\u0CE5\u0CF0-\u0CFF'),
    ('malayalam', '\u0D00-\u0D65\u0D70-\u0D7F'),
    ('urdu', '\u0620-\u065F\u066E-\u06D3\u06D5-\u06EF\u06FA-\u06FF')
$$;
-- Same as scriptsOf().
create or replace function coach_private.text_scripts(said text) returns text[] language sql immutable set search_path = '' as $$
  select case when cardinality(o.own) > 0 then o.own when said ~ '[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]{2}' then array['latin'] else '{}' end
    from (select array(select l.script from coach_private.spelling_letters() l where l.script <> 'latin' and said ~ ('[' || l.letters || ']{2}')) own) o
$$;
-- Every child, and how the coach writes them; a child who has left with chr(2) in front.
create or replace function coach_private.child_names(target_academy uuid, except_for uuid[] default '{}') returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(case when s.archived_at is null then n.name else E'\x02' || n.name end), '{}') from public.students s
    cross join lateral (select s.name union all select w.written from coach_private.child_spellings w where w.student_id = s.id and w.written is not null and w.name_hash = coach_private.spelling_name_hash(s.name)) n(name)
   where s.academy_id = target_academy and not (s.id = any(coalesce(except_for, '{}')));
$$;
-- The child a text is about: every way their name is written, chr(3) between them. Same as ownNameOf().
create or replace function coach_private.child_own_name(child uuid) returns text language sql stable security definer set search_path = '' as $$
  select s.name || coalesce((select E'\x03' || string_agg(w.written, E'\x03' order by w.script) from coach_private.child_spellings w where w.student_id = s.id and w.written is not null and w.name_hash = coach_private.spelling_name_hash(s.name)), '')
    from public.students s where s.id = child
$$;

create or replace function public.v6_save_child_spelling(target_student uuid, was text, script_in text, written_in text) returns void language plpgsql security definer set search_path = '' as $$
declare s public.students; clean text := btrim(regexp_replace(normalize(written_in, NFC), '\s+', ' ', 'g')); allowed text;
begin
  select * into s from public.students where id = target_student and archived_at is null for update;
  if auth.uid() is null or s.id is null or not (coach_private.owns_academy(s.academy_id) or exists(
      select 1 from public.enrolments e join public.academies a on a.id = e.academy_id
       where e.academy_id = s.academy_id and e.student_id = s.id and e.starts_on <= (now() at time zone a.timezone)::date and (e.ends_on is null or e.ends_on >= (now() at time zone a.timezone)::date)
         and coach_private.staff_coach_can_act(e.academy_id, e.batch_id))) then raise exception 'Student unavailable' using errcode = '42501'; end if;
  select l.letters into allowed from coach_private.spelling_letters() l where l.script = script_in;
  if allowed is null or (clean is not null and (char_length(clean) not between 2 and 60 or clean !~ ('^[' || allowed || '][' || allowed || '\u0300-\u036F\u200C\u200D .''’-]*$') or clean !~ ('[' || allowed || ']{2}')))
    then raise exception 'Write the name in letters of that script, 2 to 60' using errcode = '22023'; end if;
  if s.name is distinct from was then raise exception 'The name was changed meanwhile' using errcode = 'P0409'; end if;
  insert into coach_private.child_spellings(student_id, script, written, name_hash, written_by) values (s.id, script_in, clean, coach_private.spelling_name_hash(s.name), auth.uid())
    on conflict (student_id, script) do update set written = excluded.written, name_hash = excluded.name_hash, written_by = excluded.written_by, written_at = now();
end $$;
revoke all on function public.v6_save_child_spelling(uuid, text, text, text) from public, anon;
grant execute on function public.v6_save_child_spelling(uuid, text, text, text) to authenticated;

create or replace function public.v6_child_spellings(target_academy uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare mine boolean := coach_private.owns_academy(target_academy);
begin
  if auth.uid() is null or not (mine or cardinality(coach_private.staff_coach_batches(target_academy)) > 0) then raise exception 'Not available' using errcode = '42501'; end if;
  return jsonb_build_object(
    'scripts', (select coalesce(jsonb_agg(distinct x.script), '[]') from (
        (select a.body from public.batch_announcements a where a.academy_id = target_academy and a.created_by = auth.uid() order by a.created_at desc limit 30)
        union all (select o.note from public.observations o where o.academy_id = target_academy and o.author_id = auth.uid() and o.status = 'recorded' order by o.created_at desc limit 30)
        union all (select m.body from public.family_messages m where m.academy_id = target_academy and m.sender = 'coach' and m.sender_user = auth.uid() order by m.created_at desc limit 30)) t(body), unnest(coach_private.text_scripts(t.body)) x(script)),
    'said', (select coalesce(jsonb_agg(jsonb_build_object('student', w.student_id, 'script', w.script, 'written', w.written) order by w.student_id, w.script), '[]')
        from coach_private.child_spellings w join public.students s on s.id = w.student_id
       where s.academy_id = target_academy and w.name_hash = coach_private.spelling_name_hash(s.name) and (mine or (s.archived_at is null and coach_private.staff_coach_sees_student(target_academy, s.id)))));
end $$;
revoke all on function public.v6_child_spellings(uuid) from public, anon;
grant execute on function public.v6_child_spellings(uuid) to authenticated;

-- The usual other spellings of one name, from how it sounds. Same as speltOf() and speltAlike().
create or replace function coach_private.name_spelt(a text) returns text language sql immutable set search_path = '' as $$
  select case when a ~ '[\u0900-\u109F\u1780-\u17FF]' then replace(a, U&'\094D', '')
    else regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(a, 'aye(?=[^aeiou])', 'ai', 'g'), '[ei]y(?=a)', 'i', 'g'), 'ay(?=a)', 'ai', 'g'), '([aeiou])h(?=[^aeiou])', '\1', 'g'), '^(.{3,})ah$', '\1a'), '([bdgkmpt])ru(?=[dkst])', '\1ri', 'g'), '([a-z])\1+', '\1', 'g') end
$$;
create or replace function coach_private.name_spelt_alike(a text, b text) returns boolean language sql immutable set search_path = '' as $$
  select x = coach_private.name_spelt(b) and case when a ~ '[\u0900-\u109F\u1780-\u17FF]' then char_length(x) >= 4 else char_length(x) >= 3 and greatest(char_length(a), char_length(b)) >= 4 end from (select coach_private.name_spelt(a) x) s
$$;
-- Names whose English spelling does not follow the sound, in the form of name_canon. Same as ENGLISH_NAMES in src/shared/englishNames.ts; a test compares them.
create or replace function coach_private.name_english_list() returns text language sql immutable set search_path = '' as $$ select replace($table$|aaron आरोन എയ്റണ് ஆரோன்|abdullah अब्दूल्ला അബ്ദുള്ള அப்துல்லா আব্দূল্লাহ|abigail एबीगेल|abraham अब्राहम എബ്രഹാം ஆபிரகாம் আব্রাহাম|adam एडम ആദം ஆதாம் অ্যাডাম|agnes एग्नेस|ahamed अहमद അഹമ്മദ് அகமது আহমেদ|ahmad अहमद അഹമ്മദ് அகமது আহমেদ|
ahmed अहमद അഹമ്മദ് அகமது আহমেদ|albert अल्बर्ट|alex एलेक्स अलेक्स അലക്സ് அலெக்ஸ் অ্যালেক্স|alexander अलेक्जेंडर അലക്സാണ്ടര് அலெக்சாண்டர் আলেকজান্ডার|alice एलीस ऐलीस ആലീസ് ஆலிஸ் অ্যালীস ਐਲੀਸ|alis एलीस ऐलीस ആലീസ് ஆலிஸ் অ্যালীস ਐਲੀਸ|amy एमी|andrea एंड्रीया|
andrew एंड्रयू ആന്ഡ്രൂ ஆண்ட்ரூ অ্যান্ড্রূ|angel एंजेल एंजल എയ്ഞ്ചല് ஏஞ்சல் অ্যাঞ্জেল|angela एंजेला ആഞ്ചല ஏஞ்சலா অ্যাঞ্জেলা|ann ऐन ആന് ஆன் অ্যান एन|anne ऐन ആന് ஆன் অ্যান|annie एनी ആനി ஆனி অ্যানী|anthony एंथनी एंथोनी ആന്റണി அந்தோணி অ্যান্থনী|antony एंटनी ആന്റണി அந்தோணி|
arthur आर्थर|austin आॅस्टीन|avan आवां|banteidor बानतेइदोर|benjamin बेंजामीन ബെഞ്ചമിന് பெஞ்சமின் বেঞ্জামীন|blessy ब्लेसी ബ്ലെസി பிளெஸ்ஸி|brian ब्रायन ബ്രയാന് பிரையன் ব্রাযান|caleb केलेब|
carol कैरल|caroline कैरोलीन കരോളിന് கரோலின் ক্যারোলীন|catharine कैथरीन കാതറിന് கேத்தரின் ক্যাথরীন ਕੈਥਰੀਨ|catherine कैथरीन കാതറിന് கேத்தரின் ক্যাথরীন ਕੈਥਰੀਨ|cathy कैथी|cecilia सेसीलीया|celine सेलीन സെലിന് செலின் সেলীন|chaoba चाओबा|
charles चार्ल्स ചാള്സ് சார்லஸ் চার্লস ਚਾਰਲਸ|charlotte शार्लोट ഷാര്ലറ്റ് சார்லட் শার্লট शार्लट|chloe क्लोई ക്ലോയി குளோயி ক্লোযী|chris क्रीस ക്രിസ് கிறிஸ் ক্রীস|christeena क्रीस्टीना ക്രിസ്റ്റീന கிறிஸ்டினா ক্রীস্টীনা ਕ੍ਰੀਸਟੀਨਾ|christian क्रीश्चीयन ക്രിസ്റ്റ്യന് கிறிஸ்டியன் ক্রীশ্চীযান|christina क्रीस्टीना ക്രിസ്റ്റീന கிறிஸ்டினா ক্রীস্টীনা ਕ੍ਰੀਸਟੀਨਾ|christopher क्रीस्टोफर ക്രിസ്റ്റഫര് கிறிஸ்டோபர் ক্রীস্টোফার|
christy क्रीस्टी ക്രിസ്റ്റി கிறிஸ்டி ক্রীস্টী|claire क्लेयर|clara क्लारा ക്ലാര கிளாரா ক্লারা|cynthia सींथीया സിന്തിയ சிந்தியா সীনথীযা|cyrus साइरस|daisy डेजी|danial डेनीयल डैनीयल ഡാനിയേല് டேனியல் ড্যানীযেল ਡੈਨੀਅਲ|daniel डेनीयल डैनीयल ഡാനിയേല് டேனியல் ড্যানীযেল ਡੈਨੀਅਲ|
darius डेरीयस दारीयस|david डेवीड ഡേവിഡ് டேவிட் ডেভীড ਡੇਵੀਡ|dawid डेवीड ഡേവിഡ് டேவிட் ডেভীড ਡੇਵੀਡ|denise डेनीस|diana डायना ഡയാന டயானா ডাযানা|dinshaw दीनशॉ|dylan डीलन|edward एडवर्ड എഡ്വേര്ഡ് எட்வர்ட் এডওযার্ড|
edwin एडवीन എഡ്വിന് எட்வின் এডউইন|elaine एलेन|elizabeth एलीजाबेथ എലിസബത്ത് எலிசபெத் এলীজাবেথ ਐਲੀਜਾਬੈਥ|esther एस्थर एस्तेर|evelyn एवलीन|florence फ्लोरेंस|francis फ्रांसीस ഫ്രാന്സിസ് பிரான்சிஸ் ফ্রান্সীস|gabriel गैब्रीयल|
geoffrey जेफ्री|george जॉर्ज ജോര്ജ് ஜார்ஜ் জর্জ ਜਾਰਜ|gerald जेराल्ड|grace ग्रेस ഗ്രേസ് கிரேஸ் গ্রেস ਗ੍ਰੇਸ|gregory ग्रेगरी|hamza हमजा ഹംസ ஹம்சா হামজা|harold हेरोल्ड|harry हैरी ഹാരി ஹாரி হ্যারী|
helen हेलेन हेलन|hishey हीशे|husain हूसैन ഹുസൈന് உசேன் হোসাইন|hussain हूसैन ഹുസൈന് உசேன் হোসাইন|hussein हूसैन ഹുസൈന് உசேன் হোসাইন|irene आइरीन|isaac आइजक ഐസക് ஐசக் আইজ্যাক आइजैक|issac आइजक ഐസക് ஐசக் আইজ্যাক|
ivy आइवी|jack जैक|jackson जैक्सन|jacob जेकब जैकब ജേക്കബ് ஜேக்கப் জ্যাকব ਜੈਕਬ|jakob जेकब जैकब ജേക്കബ് ஜேக்கப் জ্যাকব ਜੈਕਬ|james जेंस ജെയിംസ് ஜேம்ஸ் জেমস ਜੇਮਸ|jane जेन|janet जेनेट|
jasmine जैस्मीन|jason जेसन ജെയ്സണ് ஜேசன் জেসন|jean जीन|jeffrey जेफरी ജെഫ്രി ஜெப்ரி জেফ্রী|jehangir जहांगीर|jennifer जेनीफर ജെന്നിഫര് ஜெனிபர் জেনীফার|jhon जॉन जोन ജോണ് ஜான் জন ਜੌਨ|joan जोआन|
joel जोएल ജോയല് ஜோயல் জোযেল|john जॉन जोन ജോണ് ஜான் জন ਜੌਨ|johnson जॉनसन|johny जॉन जोन ജോണ് ஜான் জন ਜੌਨ|jon जॉन जोन ജോണ് ஜான் জন ਜੌਨ|jose जोस ജോസ് ஜோஸ்|joseph जोसेफ जोसफ ജോസഫ് ஜோசப் জোসেফ ਜੋਸਫ|josephine जोसेफीन|
joshua जोशूआ ജോഷ്വ யோசுவா জোশূযা ਜੋਸੂਆ|joyce जॉयस|jude जूड ജൂഡ് ஜூட் জূড|julie जूली ജൂലി ஜூலி জূলী|karen कैरन करेन|kate केट|katherine कैथरीन കാതറിന് கேத்தரின் ক্যাথরীন ਕੈਥਰੀਨ|kathryn कैथरीन കാതറിന് கேத்தரின் ক্যাথরীন ਕੈਥਰੀਨ|
keith कीथ|khurshed खूर्शीद|kristina क्रीस्टीना ക്രിസ്റ്റീന கிறிஸ்டினா ক্রীস্টীনা ਕ੍ਰੀਸਟੀਨਾ|lalrinpuii लालरीनपूई|lawrence लॉरेंस ലോറന്സ് லாரன்ஸ் লরেন্স|leah लीआ लीया ലിയ லியா|lekshmi लक्ष्मी ലക്ഷ്മി|leksmi लक्ष्मी ലക്ഷ്മി|
leo लीयो|louis लूइस|lucy लूसी ലൂസി லூசி লূসী|luke ल्यूक ലൂക്ക് லூக் লূক|malsawma मालसोमा|mark मार्क മാര്ക്ക് மார்க் মার্ক|mary मैरी मेरी മേരി மேரி মেরী ਮੈਰੀ|maryam मरीयम|
mason मेसन|mathew मैथ्यू മാത്യു மேத்யூ ম্যাথীউ ਮੈਥੀਊ|mathews मैथ्यू മാത്യു மேத்யூ ম্যাথীউ ਮੈਥੀਊ|matthew मैथ्यू മാത്യു மேத்யூ ম্যাথীউ ਮੈਥੀਊ|max मैक्स|mehernaz मेहरनाज|michael माइकल മൈക്കിള് மைக்கேல் মাইকেল ਮਾਈਕਲ|micheal माइकल മൈക്കിള് மைக்கேல் মাইকেল ਮਾਈਕਲ|
michelle मीशेल മിഷേല് மிஷல் মীশেল|mitchell मीशेल മിച്ചല് மிட்செல் মীচেল|mohamad मोहंमद മുഹമ്മദ് முகமது মোহাম্মদ|mohamed मोहंमद മുഹമ്മദ് முகமது মোহাম্মদ|mohammad मोहंमद മുഹമ്മദ് முகமது মোহাম্মদ|mohammed मोहंमद മുഹമ്മദ് முகமது মোহাম্মদ|muhammad मूहंमद മുഹമ്മദ് முகம்மது মূহাম্মদ|muhammed मोहंमद മുഹമ്മദ് முகமது মোহাম্মদ|
nancy नैंसी നാന്സി நான்சி ন্যান্সী|naomi नाओमी नेओमी|natalie नताली നതാലി நடாலி নাটালী|nathan नेथन|neiphiu नेफीयू|nelson नेल्सन|nergish नरगीस|nichole नीकोल നിക്കോള് நிக்கோல் নীকোল ਨੀਕੋਲ|
nicole नीकोल നിക്കോള് நிக்கோல் নীকোল ਨੀਕੋਲ|noah नोआ നോഹ நோவா নোযা|oliver ओलीवर ഒലിവര് ஆலிவர் অলীভার|olivia ओलीवीया ഒലിവിയ ஒலிவியா অলীভীযা|omar उमर ഒമര് உமர் ওমর|patrick पैट्रीक പാട്രിക് பேட்ரிக் প্যাট্রীক|paul पॉल പോള് பால் পল ਪੌਲ|pervez परवेज|
peter पीटर പീറ്റര് பீட்டர் পীটার ਪੀਟਰ|pheroze फीरोज|rachel रेचल റേച്ചല് ரேச்சல் রেচেল|reuben रूबेन റൂബന് ரூபன்|robert रॉबर्ट റോബര്ട്ട് ராபர்ட் রবার্ট|roger रोजर|rohinton रोहींटन|rose रोज रोज റോസ് ரோஸ் রোজ ਰੋਜ|
ruben रूबेन റൂബന് ரூபன்|rustom रूस्तम|samuel सैमूअल सैमूएल സാമുവല് சாமுவேல் স্যামূযেল|sean शॉन ഷോണ് ஷான் শন|sebastian सेबेस्टीयन|shane शेन|sharon शेरोन शैरन|shaun शॉन ഷോണ് ஷான் শন|
sheryl शेरील|shirley शर्ली|simon साइमन സൈമണ് சைமன் সাইমন ਸਾਈਮਨ|sophie सोफी സോഫി சோபி সোফী|sreelekshmi श्रीलक्ष्मी ശ്രീലക്ഷ്മി|stanley स्टेनली|stephan स्टीफन സ്റ്റീഫന് ஸ்டீபன் স্টীফেন ਸਟੀਫਨ|stephen स्टीफन സ്റ്റീഫന് ஸ்டீபன் স্টীফেন ਸਟੀਫਨ|
steve स्टीव|steven स्टीवन സ്റ്റീവന് ஸ்டீவன் স্টীভেন|susan सूजन|sylvia सील्वीया|teresa टेरेसा തെരേസ தெரசா তেরেসা|theresa टेरेसा ത്രേസ്യ தெரசா তেরেসা|thomas थॉमस തോമസ് தாமஸ் থমাস ਥਾਮਸ|thresia टेरेसा ത്രേസ്യ தெரசா তেরেসা|
tomas थॉमस തോമസ് தாமஸ் থমাস ਥਾਮਸ|tracy ट्रेसी|tyler टायलर|umar उमर ഒമര് உமர் ওমর|vanessa वैनेसा|victor वीक्टर വിക്ടര് விக்டர் ভীক্টর|vijayalekshmi वीजयलक्ष्मी വിജയലക്ഷ്മി|vincent वींसेंट വിന്സെന്റ് வின்சென்ட் ভীনসেন্ট|
walter वाल्टर|william वीलीयम വില്യം வில்லியம் উইলীযাম|wilson वील्सन|xavier जेवीयर സേവ്യര് சேவியர் জেভীযার|yousef यूसूफ യൂസുഫ് யூசுப் ইউসূফ|yousuf यूसूफ യൂസുഫ് யூசுப் ইউসূফ|yusuf यूसूफ യൂസുഫ് யூசுப் ইউসূফ|zoe जोई സോയി சோயி জোযী|$table$, E'\n', '') $$;
-- How they begin, and with which other sounds their spellings do (George, जॉर्ज): the table is opened only for a name that can be in it.
create or replace function coach_private.name_english_heads() returns text language sql immutable set search_path = '' as $$ select $heads$|aar |abd |abi |abr |ada |agn |aha |ahm |alb |ale |ali |amy |and |ang |ann |ant |art |aus |ava |ban |ben |ble |bri |cal |car |cat |cec s|cel s|cha |chl k|chr k|cla |cyn s|cyr s|dai |dan |dar |dav |daw |den |dia |din |dyl |edw |ela |eli |est |eve |flo |fra |gab |geo s|ger s|gra |gre |ham |har |hel |his |hus a|ire |isa |iss |ivy |jac |jak |jam |jan |jas |jea |jef |jeh |jen |jho |joa |joe |joh |jon |jos a|joy |jud |jul |kar |kat |kei |khu |kri |lal |law |lea |lek |leo |lou |luc |luk |mal |mar |mas |mat |max |meh |mic |mit |moh |muh |nan |nao |nat |nei |nel |ner |nic |noa |oli |oma |pat |pau |per |pet |phe |rac |reu |rob |rog |roh |ros |rub |rus |sam |sea |seb |sha |she |shi |sim |sop |sre |sta |ste |sus |syl |ter |the |tho |thr |tom |tra |tyl |uma m|van |vic |vij |vin |wal |wil a|xav s|you |yus |zoe |$heads$ $$;
create or replace function coach_private.name_english(k text) returns text[] language sql immutable set search_path = '' as $$
  select case when strpos(coach_private.name_english_heads(), '|' || left(k, 3) || ' ') > 0 then array_remove(string_to_array(split_part(split_part(coach_private.name_english_list(), '|' || k || ' ', 2), '|', 1), ' '), '') end
$$;
create or replace function coach_private.name_ways(w text) returns text[] language sql immutable set search_path = '' as $$ select case when w ~ '[\u0B80-\u0BFF]' then array['tamil'] when w ~ '[\u0980-\u09FF]' then array['bengali'] else array['indian', 'loose'] end $$;
-- The forms a word is compared in, with the way 'loose' (a nasal in front of a consonant, au as o) and the table.
create or replace function coach_private.name_forms(k text, endings boolean) returns table(way text, form text, ends_a boolean, lvl int) language sql immutable set search_path = '' as $$
  -- Not for everyday words that sound like a name in English letters. Same as NOT_ACROSS.
  with script as (select coach_private.name_script(k) s where not endings or k <> all('{आणी,અને,आने,सबने,સૌને,நடனம்,लीए,लीये,ध्यान}'::text[])),
    ways as (select w from script x, unnest(case x.s when 'latin' then array['indian', 'loose', 'tamil', 'bengali', 'urdu', 'bare'] when 'urdu' then array['urdu', 'bare'] when 'indian' then coach_private.name_ways(k) end) w),
    stems as (select k stem, 3 lvl from script union all select v.stem, 2 from unnest(case when endings and k ~ '[\u0900-\u109F\u1780-\u17FF]' then coach_private.name_endings() || coach_private.name_tails() || string_to_array('ിന്റെ ന്റെ ിനെ നെ ിന് ിനോട് ും ின் வின் ிடம் ுடைய ும்', ' ') end) e,
      lateral (values (left(k, -char_length(e))), (case when left(k, -char_length(e)) ~ '\u0947$' then left(k, -char_length(e) - 1) || U&'\093E' end)) v(stem) where right(k, char_length(e)) = e and char_length(k) - char_length(e) >= 2 and v.stem is not null),
    plain as materialized (select ways.w, coach_private.name_rough(stems.stem, ways.w) f, coach_private.name_ends_a(stems.stem) a, stems.stem ~ '[ाাਾાாాಾാआআਆઆஆఆಆആ]$|[యಯയ]$' long_a, max(stems.lvl) lvl from ways, stems group by 1, 2, 3, 4)
  select w, f, a, max(lvl) from plain group by 1, 2, 3
  union all select 'table ' || w, f || case when char_length(f) <= 3 and long_a then 'A' else '' end || '$', null::boolean, max(lvl) from plain, script where script.s = 'indian' and char_length(f) >= 2 group by 1, 2
  union select 'table ' || y.w, y.f || case when char_length(y.f) <= 3 and y.long_a then 'A' else '' end || '$', null::boolean, 3 from (select u.w, coach_private.name_rough(e.o, u.w) f, e.o ~ '[ाাਾાாాಾാआআਆઆஆఆಆആ]$|[యಯയ]$' long_a
    from script, unnest(case when script.s = 'latin' then coach_private.name_english(k) end) e(o), unnest(coach_private.name_ways(e.o)) u(w)) y where char_length(y.f) >= 2
$$;
create or replace function coach_private.name_first(k text) returns text[] language sql immutable set search_path = '' as $$
  select array[translate(left(coach_private.name_rough(k, 'tamil'), 1), 'eiouyghdbjcv', 'aaaaakktpssp'), translate(left(coach_private.name_rough(k, 'bengali'), 1), 'eiouyghdbjcv', 'aaaaakktpssp')]
    || array_remove(string_to_array(split_part(split_part(coach_private.name_english_heads(), '|' || left(k, 3) || ' ', 2), '|', 1), ' '), '')
$$;

do $patch$
declare g record; r record; f text;
begin
  for g in select * from (values
    ('coach_private.name_sound(text)', 'a59fb043875b1580cfedc6acfe914fcf'),
    ('coach_private.name_rough(text, text)', '1371272fc88d7a754760d49436859c66'),
    ('coach_private.name_looks(text, text, boolean, text, text, boolean, boolean)', 'a455df42cec5d20ef5e84144a56cf186'),
    ('coach_private.name_check(text, text[], text[])', '46dd1eb3e9c55e18a38f01c98a5a050a'),
    ('coach_private.assert_note_names_no_other_child(uuid, text, uuid[], text)', 'c386fbe350b55158faf5a7deb799dc6d'),
    ('coach_private.message_children(uuid)', '7d0aa1552b21b751dabf30ae8851adbc'),
    ('public.v6_words_to_ask(uuid, uuid, text)', 'd17302549d885de16185a95d1673755a'),
    ('coach_private.names_at(text, text[], text, integer)', 'b35e1abc44459cab927494dee973d4de')) d(fn, md5) loop
    continue when (select md5(p.prosrc) from pg_proc p where p.oid = g.fn::regprocedure) = g.md5; -- done already
    f := pg_get_functiondef(g.fn::regprocedure);
    for r in select * from (values
    (1, 'coach_private.name_sound(text)', $q$replace(w, 'ph'$q$, $q$replace(regexp_replace(w, '^rhea', 'riya'), 'ph'$q$),
    (2, 'coach_private.name_rough(text, text)', $q$text := w;
begin$q$, $q$text := w; loose boolean := way = 'loose';
begin$q$),
    (3, 'coach_private.name_rough(text, text)', $q$
    x := replace(replace(regexp_replace(replace$q$, $q$
    x := regexp_replace(replace(replace(replace$q$),
    (4, 'coach_private.name_rough(text, text)', $q$'[\u0901\u0902]$', ''), U$q$, $q$U$q$),
    (5, 'coach_private.name_rough(text, text)', $q$\093F');
    x$q$, $q$\093F'), '^ह\u094Dर', case when way = 'bare' then 'ह' || U&'\094D' || 'र' else 'र' end);
    x := case when loose then regexp_replace(replace(regexp_replace(regexp_replace(x, '(?:[\u0901\u0902]|म\u094D?)$', 'M'), '[\u0901\u0902]', 'M', 'g'), U&'\094C', U&'\094B'), '^औ', 'ओ') else regexp_replace(x, '[\u0901\u0902]$', '') end;
    x$q$),
    (6, 'coach_private.name_rough(text, text)', $q$x := regexp_replace(replace(regexp_replace(x, '^(.{3,})ah$', '\1a'), 'x', 'ks'), 'chh?', 'C$q$, $q$if loose then x := regexp_replace(x, '[ao]u(?![aeiou])', 'o', 'g'); end if;
    x := regexp_replace(replace(regexp_replace(regexp_replace(x, '^rhea', 'riya'), '^(.{3,})ah$', '\1a'), 'x', 'ks'), 'chh?', 'C', 'g'); x := regexp_replace(x, 'nder(?![aeiou])', 'ndr$q$),
    (7, 'coach_private.name_rough(text, text)', $q$ 'ay', 'g');
    x := regexp_replace$q$, $q$ 'ay', 'g'); x := replace(x, 'oi', 'oy');
    x := regexp_replace$q$),
    (8, 'coach_private.name_rough(text, text)', $q$'\1i');
    x$q$, $q$'\1i');
    if loose then x := regexp_replace(regexp_replace(regexp_replace(x, '([mn])\1', '\1', 'g'), '[mn](?=[b-df-hj-np-tv-z])', 'M', 'g'), 'm$', 'M'); end if;
    x$q$),
    (9, 'coach_private.name_rough(text, text)', $q$'([nml])h(?=$q$, $q$'([nmlM])h(?=$q$),
    (10, 'coach_private.name_rough(text, text)', $q$x := regexp_replace(regexp_replace(replace(replace(x, 'yi', 'y$q$, $q$if loose then x := regexp_replace(x, 'M([mn])', '\1', 'g'); end if;
  x := regexp_replace(regexp_replace(replace(regexp_replace(replace(x, 'yi', 'y'), 'ye(?=[b-df-hj-np-tv-zM])', 'y', 'g$q$),
    (11, 'coach_private.name_looks(text, text, boolean, text, text, boolean, boolean)', $q$and f = 2; end if$q$, $q$and f = 2; end if;
    if coach_private.name_spelt_alike(a, b) then return true; end if$q$),
    (12, 'coach_private.name_looks(text, text, boolean, text, text, boolean, boolean)', $q$
  if (char_length$q$, $q$
  if coach_private.name_spelt_alike(a, b) then return true; end if;
  if (char_length$q$),
    (13, 'coach_private.name_check(text, text[], text[])', $q$owns := coalesce(owns, '{}$q$, $q$o := array_to_string(coalesce(owns, '{}'), E'\x03'); owns := string_to_array(o, E'\x03$q$),
    (14, 'coach_private.name_check(text, text[], text[])', $q$ A family with several children: whichever of them it is read for.
  if coach_private.names_beyond(said, others, owns) then
    if cardinality(owns) < 2 then certain := coach_private.names_at(said, others, owns[1], 2);
    else certain := exists (select 1 from unnest(others) c where not exists (select 1 from unnest(owns) x where not coach_private.names_at(said, array[c], x, 2))); end if;
 $q$, $q$
  if coach_private.names_beyond(said, others, array[o]) then certain := coach_private.names_at(said, others, o, 2);$q$),
    (15, 'coach_private.name_check(text, text[], text[])', $q$p) b, x.gone$q$, $q$p) b, left(coach_private.name_spelt(coach_private.name_sound(x.p)), 2) b2, x.gone$q$),
    (16, 'coach_private.name_check(text, text[], text[])', $q$u.k) a, coach_private$q$, $q$u.k) a, left(coach_private.name_spelt(coach_private.name_sound(u.k)), 2) a2, coach_private$q$),
    (17, 'coach_private.name_check(text, text[], text[])', $q$2) or strpos(s$q$, $q$2) or s.a2 = p.b2 or strpos(s$q$),
    (18, 'coach_private.name_check(text, text[], text[])', $q$   and not (starts_with(l$q$, $q$   and not (l.rnk = 0 and coach_private.name_spelt_alike(l.a, l.b)) and not (starts_with(l$q$),
    (19, 'coach_private.names_at(text, text[], text, integer)', $q$own_words text$q$, $q$own_words text[] := '{}'; own_firsts text$q$),
    (20, 'coach_private.names_at(text, text[], text, integer)', $q$own := coach_private.name_tidy(own);
  if coalesce(own, '') <> '' then
    own_words := coach_private.name_words(own); own_whole := ' ' || array_to_string(own_words, ' ') || ' ';
    own_parts$q$, $q$alone := words;
  foreach p in array string_to_array(coalesce(own, ''), E'\x03') loop
    p := coach_private.name_tidy(p); own_words := coach_private.name_words(p); continue when cardinality(own_words) = 0;
    own_whole := own_whole || E'\x03 ' || array_to_string(own_words, ' ') || ' '; parts$q$),
    (21, 'coach_private.names_at(text, text[], text, integer)', $q$own) || coach_private.name_joins(own_words)); alone := coach_private.words_without_own(words, own_words);
  end if$q$, $q$p) || coach_private.name_joins(own_words));
    own_parts := own_parts || parts; own_firsts := array_remove(own_firsts || parts[1], null); alone := coach_private.words_without_own(alone, own_words);
  end loop$q$),
    (22, 'coach_private.names_at(text, text[], text, integer)', $q$own_parts[1]$q$, $q$all(own_firsts)$q$),
    (23, 'coach_private.assert_note_names_no_other_child(uuid, text, uuid[], text)', $q$select s.name into own$q$, $q$select coach_private.child_own_name(s.id) into own$q$),
    (24, 'coach_private.message_children(uuid)', $q$select s.name from public$q$, $q$select coach_private.child_own_name(s.id) from public$q$),
    (25, 'public.v6_words_to_ask(uuid, uuid, text)', $q$select s.name into own$q$, $q$select coach_private.child_own_name(s.id) into own$q$)
    ) v(n, fn, was, now) where v.fn = g.fn order by v.n loop
      if char_length(f) - char_length(replace(f, r.was, '')) <> char_length(r.was) then raise exception 'piece % of % is not there once', r.n, r.fn; end if;
      f := replace(f, r.was, r.now);
    end loop;
    execute f;
  end loop;
end $patch$;
alter function coach_private.name_check(text, text[], text[]) set enable_nestloop = off;
alter function coach_private.name_check(text, text[], text[]) set jit = off;

do $sums$
declare wrong text;
begin
  select string_agg(d.fn, ', ') into wrong from (values
    ('coach_private.spelling_name_hash(text)', 'a28c9bf2756106f87026c17a8d3ecf5c'),
    ('coach_private.spelling_letters()', '1efc13b39961287e4ccf500479dfeb66'),
    ('coach_private.text_scripts(text)', 'e5c7c735dd96609537583a7b345ec9d0'),
    ('coach_private.child_names(uuid, uuid[])', 'ff8cbcf409a2bf03f1d4b293436097e1'),
    ('coach_private.child_own_name(uuid)', 'daeacb7f118929a0c978af5695156cd1'),
    ('public.v6_save_child_spelling(uuid, text, text, text)', 'e90a9fedff2809cdbea8fc6bb08177cb'),
    ('public.v6_child_spellings(uuid)', '6710b5098ca02a2faf846a538f8ca965'),
    ('coach_private.name_spelt(text)', 'cd646632947c3c3f8247b3b317d9ad5e'),
    ('coach_private.name_spelt_alike(text, text)', '71e5c4634d686c0f3f238e352b6c9746'),
    ('coach_private.name_english_list()', '6f220cb7ed21509fc02b8adf7345674c'),
    ('coach_private.name_english_heads()', '8590d7acff1639a6cf80376086b5eae8'),
    ('coach_private.name_english(text)', 'd0d0eb1a16c98a1098fefa1471d15f11'),
    ('coach_private.name_ways(text)', 'f3c88a473757f451d1323d7bedc21113'),
    ('coach_private.name_forms(text, boolean)', 'bdf3fd96ef58243c250ae9c4d01f2db1'),
    ('coach_private.name_first(text)', '8112613fc1d6f75f1a3a6a4ac3c39439'),
    ('coach_private.name_sound(text)', 'a59fb043875b1580cfedc6acfe914fcf'),
    ('coach_private.name_rough(text, text)', '1371272fc88d7a754760d49436859c66'),
    ('coach_private.name_looks(text, text, boolean, text, text, boolean, boolean)', 'a455df42cec5d20ef5e84144a56cf186'),
    ('coach_private.name_check(text, text[], text[])', '46dd1eb3e9c55e18a38f01c98a5a050a'),
    ('coach_private.assert_note_names_no_other_child(uuid, text, uuid[], text)', 'c386fbe350b55158faf5a7deb799dc6d'),
    ('coach_private.message_children(uuid)', '7d0aa1552b21b751dabf30ae8851adbc'),
    ('public.v6_words_to_ask(uuid, uuid, text)', 'd17302549d885de16185a95d1673755a'),
    ('coach_private.names_at(text, text[], text, integer)', 'b35e1abc44459cab927494dee973d4de')) d(fn, md5) where (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure(d.fn)) is distinct from d.md5;
  if wrong is not null then raise exception 'not as tested: %', wrong; end if;
end $sums$;

revoke all on function coach_private.spelling_name_hash(text), coach_private.spelling_letters(), coach_private.text_scripts(text), coach_private.child_own_name(uuid), coach_private.child_names(uuid, uuid[]), coach_private.name_spelt(text), coach_private.name_spelt_alike(text, text),
  coach_private.name_english_list(), coach_private.name_english_heads(), coach_private.name_english(text), coach_private.name_ways(text), coach_private.name_forms(text, boolean), coach_private.name_first(text) from public, anon, authenticated;
notify pgrst, 'reload schema';
