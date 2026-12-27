-- CANDIDATE, NOT APPLIED. Coach Plus V6, privacy S1 before real families (QA-DEF-13722, 13737, 13739, 13719, 13720; P125's rulings of 24 Dec 2026, provisional; V6-R-27, V6-R-37, AGENTS.md A8; 05-DECISIONS.md section 19).
-- One file for 202612251400 and 202612251700, which are replaced by it and never applied. After 202612251000 (live) and 202612231950. What it leaves in the database is, letter for letter, what P266 passed as 202612251700
-- (blob 85ae0460e, readable there); only the way it travels is new: plain ASCII, so that no rare letter is changed by copying. #0930# is the letter U+0930, #093022# are U+0930 and U+0922: two digits for the block, then two for each letter.
-- It is ONE statement: it does all or nothing, also without a transaction. The live functions are changed in place by small pieces, each found once; at the end every function, and every helper it calls, must have the fingerprint of the tested one,
-- else it names the function and takes everything back. Re-runnable.
-- 1. Other spellings of one name are ASKED about: Riya and Ria; Namrata between English letters and Hindi; names whose English spelling does not follow the sound (John, Mohammed), from the table of src/shared/englishNames.ts.
-- 2. "How do you write it in your language?": the coach's own spelling counts like the typed name. New private table child_spellings, null for skipped; only for the name it was given for; deleted with the child.
--    v6_save_child_spelling: who may correct the name. v6_child_spellings: who may read it, and the scripts the caller themselves wrote to families in. No visitor access.
-- 3. The names of one family are read in one go, each with its own first name (P266): two children called Riya do not lock each other out, and a private message to a parent of two is judged in about a second, not in 12 to 40.
-- 4. name_check without nested loops and without JIT, always both (P266, P280).
-- Not covered: the public page and the coach's own name, a child without an answer, nicknames. Rollback: run the functions named in the last list from 202612251000, and child_names from 202612231997, again; the table may stay.
do $file$
declare t text := $text$
create table if not exists coach_private.child_spellings (student_id uuid not null references public.students(id) on delete cascade, script text not null, written text check (char_length(written) between 2 and 60), name_hash text not null,
  written_by uuid references auth.users(id) on delete set null, written_at timestamptz not null default now(), primary key (student_id, script));
alter table coach_private.child_spellings enable row level security;
revoke all on coach_private.child_spellings from public, anon, authenticated;


create or replace function coach_private.spelling_name_hash(name text) returns text language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(coalesce(name, ''), 'UTF8')), 'hex') $$;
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
create or replace function coach_private.text_scripts(said text) returns text[] language sql immutable set search_path = '' as $$
  select case when cardinality(o.own) > 0 then o.own when said ~ '[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]{2}' then array['latin'] else '{}' end
    from (select array(select l.script from coach_private.spelling_letters() l where l.script <> 'latin' and said ~ ('[' || l.letters || ']{2}')) own) o
$$;
create or replace function coach_private.child_names(target_academy uuid, except_for uuid[] default '{}') returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(case when s.archived_at is null then n.name else E'\x02' || n.name end), '{}') from public.students s
    cross join lateral (select s.name union all select w.written from coach_private.child_spellings w where w.student_id = s.id and w.written is not null and w.name_hash = coach_private.spelling_name_hash(s.name)) n(name)
   where s.academy_id = target_academy and not (s.id = any(coalesce(except_for, '{}')));
$$;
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
  if allowed is null or (clean is not null and (char_length(clean) not between 2 and 60 or clean !~ ('^[' || allowed || '][' || allowed || '\u0300-\u036F\u200C\u200D .''#2019#-]*$') or clean !~ ('[' || allowed || ']{2}')))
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

create or replace function coach_private.name_spelt(a text) returns text language sql immutable set search_path = '' as $$
  select case when a ~ '[\u0900-\u109F\u1780-\u17FF]' then replace(a, U&'\094D', '')
    else regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(a, 'aye(?=[^aeiou])', 'ai', 'g'), '[ei]y(?=a)', 'i', 'g'), 'ay(?=a)', 'ai', 'g'), '([aeiou])h(?=[^aeiou])', '\1', 'g'), '^(.{3,})ah$', '\1a'), '([bdgkmpt])ru(?=[dkst])', '\1ri', 'g'), '([a-z])\1+', '\1', 'g') end
$$;
create or replace function coach_private.name_spelt_alike(a text, b text) returns boolean language sql immutable set search_path = '' as $$
  select x = coach_private.name_spelt(b) and case when a ~ '[\u0900-\u109F\u1780-\u17FF]' then char_length(x) >= 4 else char_length(x) >= 3 and greatest(char_length(a), char_length(b)) >= 4 end from (select coach_private.name_spelt(a) x) s
$$;
create or replace function coach_private.name_english_list() returns text language sql immutable set search_path = '' as $$ select replace($table$|aaron #0906304B28# #0D0E2F4D31234D# #0B86B0CBA9CD#|abdullah #09052C4D2642324D323E# #0D052C4D2641334D33# #0B85AACDA4C1B2CDB2BE# #0986ACCDA6C2B2CDB2BEB9#|abigail #090F2C40174732#|abraham #09052C4D303E392E# #0D0E2C4D30393E02# #0B86AABFB095BEAECD# #0986ACCDB0BEB9BEAE#|adam #090F212E# #0D062602# #0B86A4BEAECD# #0985CDAFBEA1BEAE#|agnes #090F174D284738#|ahamed #0905392E26# #0D05392E4D2E264D# #0B8595AEA4C1# #0986B9AEC7A6#|ahmad #0905392E26# #0D05392E4D2E264D# #0B8595AEA4C1# #0986B9AEC7A6#|
ahmed #0905392E26# #0D05392E4D2E264D# #0B8595AEA4C1# #0986B9AEC7A6#|albert #0905324D2C304D1F#|alex #090F3247154D38# #09053247154D38# #0D0532154D384D# #0B85B2C695CDB8CD# #0985CDAFBEB2C795CDB8#|alexander #09053247154D1C47022130# #0D0532154D383E234D1F304D# #0B85B2C695CD9ABEA3CD9FB0CD# #0986B2C7959CBEA8CDA1BEB0#|alice #090F324038# #0910324038# #0D063240384D# #0B86B2BFB8CD# #0985CDAFBEB2C0B8# #0A10324038#|alis #090F324038# #0910324038# #0D063240384D# #0B86B2BFB8CD# #0985CDAFBEB2C0B8# #0A10324038#|amy #090F2E40#|andrea #090F02214D30402F3E#|
andrew #090F02214D302F42# #0D06284D214D3042# #0B86A3CD9FCDB0C2# #0985CDAFBEA8CDA1CDB0C2#|angel #090F021C4732# #090F021C32# #0D0E2F4D1E4D1A324D# #0B8F9ECD9AB2CD# #0985CDAFBE9ECD9CC7B2#|angela #090F021C47323E# #0D061E4D1A32# #0B8F9ECD9AB2BE# #0985CDAFBE9ECD9CC7B2BE#|ann #091028# #0D06284D# #0B86A9CD# #0985CDAFBEA8# #090F28#|anne #091028# #0D06284D# #0B86A9CD# #0985CDAFBEA8#|annie #090F2840# #0D06283F# #0B86A9BF# #0985CDAFBEA8C0#|anthony #090F02252840# #090F02254B2840# #0D06284D31233F# #0B85A8CDA4CBA3BF# #0985CDAFBEA8CDA5A8C0#|antony #090F021F2840# #0D06284D31233F# #0B85A8CDA4CBA3BF#|
arthur #0906304D2530#|austin #090645384D1F4028#|avan #0906353E02#|banteidor #092C3E28244707264B30#|benjamin #092C47021C3E2E4028# #0D2C461E4D1A2E3F284D# #0BAAC69ECD9AAEBFA9CD# #09ACC79ECD9CBEAEC0A8#|blessy #092C4D32473840# #0D2C4D3246383F# #0BAABFB3C6B8CDB8BF#|brian #092C4D303E2F28# #0D2C4D302F3E284D# #0BAABFB0C8AFA9CD# #09ACCDB0BEAFBEA8#|caleb #09154732472C#|
carol #0915483032#|caroline #091548304B324028# #0D15304B333F284D# #0B95B0CBB2BFA9CD# #0995CDAFBEB0CBB2C0A8#|catharine #09154825304028# #0D153E24313F284D# #0B95C7A4CDA4B0BFA9CD# #0995CDAFBEA5B0C0A8# #0A154825304028#|catherine #09154825304028# #0D153E24313F284D# #0B95C7A4CDA4B0BFA9CD# #0995CDAFBEA5B0C0A8# #0A154825304028#|cathy #0915482540#|cecilia #093847384032402F3E#|celine #093847324028# #0D3846323F284D# #0B9AC6B2BFA9CD# #09B8C7B2C0A8#|chaoba #091A3E132C3E#|
charles #091A3E304D324D38# #0D1A3E334D384D# #0B9ABEB0CDB2B8CD# #099ABEB0CDB2B8# #0A1A3E303238#|charlotte #09363E304D324B1F# #0D373E304D32314D314D# #0B9ABEB0CDB29FCD# #09B6BEB0CDB29F# #09363E304D321F#|chloe #09154D324B08# #0D154D324B2F3F# #0B95C1B3CBAFBF# #0995CDB2CBAFC0#|chris #09154D304038# #0D154D303F384D# #0B95BFB1BFB8CD# #0995CDB0C0B8#|christeena #09154D3040384D1F40283E# #0D154D303F384D314D314028# #0B95BFB1BFB8CD9FBFA9BE# #0995CDB0C0B8CD9FC0A8BE# #0A154D3040381F40283E#|christian #09154D3040364D1A402F28# #0D154D303F384D314D314D2F284D# #0B95BFB1BFB8CD9FBFAFA9CD# #0995CDB0C0B6CD9AC0AFBEA8#|christina #09154D3040384D1F40283E# #0D154D303F384D314D314028# #0B95BFB1BFB8CD9FBFA9BE# #0995CDB0C0B8CD9FC0A8BE# #0A154D3040381F40283E#|christopher #09154D3040384D1F4B2B30# #0D154D303F384D314D312B304D# #0B95BFB1BFB8CD9FCBAAB0CD# #0995CDB0C0B8CD9FCBABBEB0#|
christy #09154D3040384D1F40# #0D154D303F384D314D313F# #0B95BFB1BFB8CD9FBF# #0995CDB0C0B8CD9FC0#|claire #09154D32472F30#|clara #09154D323E303E# #0D154D323E30# #0B95BFB3BEB0BE# #0995CDB2BEB0BE#|cynthia #0938400225402F3E# #0D383F284D243F2F# #0B9ABFA8CDA4BFAFBE# #09B8C0A8A5C0AFBE#|cyrus #09383E073038#|daisy #0921471C40#|danial #09214728402F32# #09214828402F32# #0D213E283F2F47324D# #0B9FC7A9BFAFB2CD# #09A1CDAFBEA8C0AFC7B2# #0A214828400532#|daniel #09214728402F32# #09214828402F32# #0D213E283F2F47324D# #0B9FC7A9BFAFB2CD# #09A1CDAFBEA8C0AFC7B2# #0A214828400532#|
darius #09214730402F38# #09263E30402F38#|david #092147354021# #0D2147353F214D# #0B9FC7B5BF9FCD# #09A1C7ADC0A1# #0A2147354021#|dawid #092147354021# #0D2147353F214D# #0B9FC7B5BF9FCD# #09A1C7ADC0A1# #0A2147354021#|denise #092147284038#|diana #09213E2F283E# #0D212F3E28# #0B9FAFBEA9BE# #09A1BEAFBEA8BE#|dinshaw #092640283649#|dylan #0921403228#|edward #090F2135304D21# #0D0E214D3547304D214D# #0B8E9FCDB5B0CD9FCD# #098FA193AFBEB0CDA1#|
edwin #090F21354028# #0D0E214D353F284D# #0B8E9FCDB5BFA9CD# #098FA18987A8#|elaine #090F324728#|elizabeth #090F32401C3E2C4725# #0D0E323F382C244D244D# #0B8EB2BF9AAAC6A4CD# #098FB2C09CBEACC7A5# #0A1032401C3E2C4825#|esther #090F384D2530# #090F384D244730#|evelyn #090F35324028#|florence #092B4D324B30470238#|francis #092B4D303E02384038# #0D2B4D303E284D383F384D# #0BAABFB0BEA9CD9ABFB8CD# #09ABCDB0BEA8CDB8C0B8#|gabriel #0917482C4D30402F32#|
geoffrey #091C472B4D3040#|george #091C49304D1C# #0D1C4B304D1C4D# #0B9CBEB0CD9CCD# #099CB0CD9C# #0A1C3E301C#|gerald #091C47303E324D21#|grace #09174D304738# #0D174D3047384D# #0B95BFB0C7B8CD# #0997CDB0C7B8# #0A174D304738#|gregory #09174D3047173040#|hamza #09392E1C3E# #0D390238# #0BB9AECD9ABE# #09B9BEAE9CBE#|harold #093947304B324D21#|harry #0939483040# #0D393E303F# #0BB9BEB0BF# #09B9CDAFBEB0C0#|
helen #093947324728# #0939473228#|hishey #0939403647#|husain #093942384828# #0D39413848284D# #0B899AC7A9CD# #09B9CBB8BE87A8#|hussain #093942384828# #0D39413848284D# #0B899AC7A9CD# #09B9CBB8BE87A8#|hussein #093942384828# #0D39413848284D# #0B899AC7A9CD# #09B9CBB8BE87A8#|irene #090607304028#|isaac #0906071C15# #0D1038154D# #0B909A95CD# #0986879CCDAFBE95# #0906071C4815#|issac #0906071C15# #0D1038154D# #0B909A95CD# #0986879CCDAFBE95#|
ivy #0906073540#|jack #091C4815#|jackson #091C48154D3828#|jacob #091C47152C# #091C48152C# #0D1C47154D152C4D# #0B9CC795CD95AACD# #099CCDAFBE95AC# #0A1C48152C#|jakob #091C47152C# #091C48152C# #0D1C47154D152C4D# #0B9CC795CD95AACD# #099CCDAFBE95AC# #0A1C48152C#|james #091C470238# #0D1C462F3F02384D# #0B9CC7AECDB8CD# #099CC7AEB8# #0A1C472E38#|jane #091C4728#|janet #091C4728471F#|
jasmine #091C48384D2E4028#|jason #091C473828# #0D1C462F4D38234D# #0B9CC79AA9CD# #099CC7B8A8#|jean #091C4028#|jeffrey #091C472B3040# #0D1C462B4D303F# #0B9CC6AACDB0BF# #099CC7ABCDB0C0#|jehangir #091C393E02174030#|jennifer #091C4728402B30# #0D1C46284D283F2B304D# #0B9CC6A9BFAAB0CD# #099CC7A8C0ABBEB0#|jhon #091C4928# #091C4B28# #0D1C4B234D# #0B9CBEA9CD# #099CA8# #0A1C4C28#|joan #091C4B0628#|
joel #091C4B0F32# #0D1C4B2F324D# #0B9CCBAFB2CD# #099CCBAFC7B2#|john #091C4928# #091C4B28# #0D1C4B234D# #0B9CBEA9CD# #099CA8# #0A1C4C28#|johnson #091C49283828#|johny #091C4928# #091C4B28# #0D1C4B234D# #0B9CBEA9CD# #099CA8# #0A1C4C28#|jon #091C4928# #091C4B28# #0D1C4B234D# #0B9CBEA9CD# #099CA8# #0A1C4C28#|jose #091C4B38# #0D1C4B384D# #0B9CCBB8CD#|joseph #091C4B38472B# #091C4B382B# #0D1C4B382B4D# #0B9CCB9AAACD# #099CCBB8C7AB# #0A1C4B382B#|josephine #091C4B38472B4028#|
joshua #091C4B364206# #0D1C4B374D35# #0BAFCB9AC1B5BE# #099CCBB6C2AFBE# #0A1C4B384206#|joyce #091C492F38#|jude #091C4221# #0D1C42214D# #0B9CC29FCD# #099CC2A1#|julie #091C423240# #0D1C42323F# #0B9CC2B2BF# #099CC2B2C0#|karen #0915483028# #0915304728#|kate #0915471F#|katherine #09154825304028# #0D153E24313F284D# #0B95C7A4CDA4B0BFA9CD# #0995CDAFBEA5B0C0A8# #0A154825304028#|kathryn #09154825304028# #0D153E24313F284D# #0B95C7A4CDA4B0BFA9CD# #0995CDAFBEA5B0C0A8# #0A154825304028#|
keith #09154025#|khurshed #091642304D364026#|kristina #09154D3040384D1F40283E# #0D154D303F384D314D314028# #0B95BFB1BFB8CD9FBFA9BE# #0995CDB0C0B8CD9FC0A8BE# #0A154D3040381F40283E#|lalrinpuii #09323E323040282A4208#|lawrence #09324930470238# #0D324B31284D384D# #0BB2BEB0A9CDB8CD# #09B2B0C7A8CDB8#|leah #09324006# #0932402F3E# #0D323F2F# #0BB2BFAFBE#|lekshmi #0932154D374D2E40# #0D32154D374D2E3F#|leksmi #0932154D374D2E40# #0D32154D374D2E3F#|
leo #0932402F4B#|louis #0932420738#|lucy #0932423840# #0D3242383F# #0BB2C29ABF# #09B2C2B8C0#|luke #09324D2F4215# #0D3242154D154D# #0BB2C295CD# #09B2C295#|malsawma #092E3E32384B2E3E#|mark #092E3E304D15# #0D2E3E304D154D154D# #0BAEBEB0CD95CD# #09AEBEB0CD95#|mary #092E483040# #092E473040# #0D2E47303F# #0BAEC7B0BF# #09AEC7B0C0# #0A2E483040#|maryam #092E30402F2E#|
mason #092E473828#|mathew #092E48254D2F42# #0D2E3E244D2F41# #0BAEC7A4CDAFC2# #09AECDAFBEA5C089# #0A2E4825400A#|mathews #092E48254D2F42# #0D2E3E244D2F41# #0BAEC7A4CDAFC2# #09AECDAFBEA5C089# #0A2E4825400A#|matthew #092E48254D2F42# #0D2E3E244D2F41# #0BAEC7A4CDAFC2# #09AECDAFBEA5C089# #0A2E4825400A#|max #092E48154D38#|mehernaz #092E473930283E1C#|michael #092E3E071532# #0D2E48154D153F334D# #0BAEC895CD95C7B2CD# #09AEBE8795C7B2# #0A2E3E081532#|micheal #092E3E071532# #0D2E48154D153F334D# #0BAEC895CD95C7B2CD# #09AEBE8795C7B2# #0A2E3E081532#|
michelle #092E40364732# #0D2E3F3747324D# #0BAEBFB7B2CD# #09AEC0B6C7B2#|mitchell #092E40364732# #0D2E3F1A4D1A324D# #0BAEBF9FCD9AC6B2CD# #09AEC09AC7B2#|mohamad #092E4B39022E26# #0D2E41392E4D2E264D# #0BAEC195AEA4C1# #09AECBB9BEAECDAEA6#|mohamed #092E4B39022E26# #0D2E41392E4D2E264D# #0BAEC195AEA4C1# #09AECBB9BEAECDAEA6#|mohammad #092E4B39022E26# #0D2E41392E4D2E264D# #0BAEC195AEA4C1# #09AECBB9BEAECDAEA6#|mohammed #092E4B39022E26# #0D2E41392E4D2E264D# #0BAEC195AEA4C1# #09AECBB9BEAECDAEA6#|muhammad #092E4239022E26# #0D2E41392E4D2E264D# #0BAEC195AECDAEA4C1# #09AEC2B9BEAECDAEA6#|muhammed #092E4B39022E26# #0D2E41392E4D2E264D# #0BAEC195AEA4C1# #09AECBB9BEAECDAEA6#|
nancy #092848023840# #0D283E284D383F# #0BA8BEA9CD9ABF# #09A8CDAFBEA8CDB8C0#|naomi #09283E132E40# #092847132E40#|natalie #0928243E3240# #0D28243E323F# #0BA89FBEB2BF# #09A8BE9FBEB2C0#|nathan #0928472528#|neiphiu #0928472B402F42#|nelson #092847324D3828#|nergish #092830174038#|nichole #092840154B32# #0D283F154D154B334D# #0BA8BF95CD95CBB2CD# #09A8C095CBB2# #0A2840154B32#|
nicole #092840154B32# #0D283F154D154B334D# #0BA8BF95CD95CBB2CD# #09A8C095CBB2# #0A2840154B32#|noah #09284B06# #0D284B39# #0BA8CBB5BE# #09A8CBAFBE#|oliver #091332403530# #0D12323F35304D# #0B86B2BFB5B0CD# #0985B2C0ADBEB0#|olivia #0913324035402F3E# #0D12323F353F2F# #0B92B2BFB5BFAFBE# #0985B2C0ADC0AFBE#|omar #09092E30# #0D122E304D# #0B89AEB0CD# #0993AEB0#|patrick #092A481F4D304015# #0D2A3E1F4D303F154D# #0BAAC79FCDB0BF95CD# #09AACDAFBE9FCDB0C095#|paul #092A4932# #0D2A4B334D# #0BAABEB2CD# #09AAB2# #0A2A4C32#|pervez #092A3035471C#|
peter #092A401F30# #0D2A40314D31304D# #0BAAC09FCD9FB0CD# #09AAC09FBEB0# #0A2A401F30#|pheroze #092B40304B1C#|rachel #0930471A32# #0D31471A4D1A324D# #0BB0C79ACD9AB2CD# #09B0C79AC7B2#|reuben #0930422C4728# #0D31422C284D# #0BB0C2AAA9CD#|robert #0930492C304D1F# #0D314B2C304D1F4D1F4D# #0BB0BEAAB0CD9FCD# #09B0ACBEB0CD9F#|roger #09304B1C30#|rohinton #09304B3940021F28#|rose #09304B1C# #09304B1C# #0D314B384D# #0BB0CBB8CD# #09B0CB9C# #0A304B1C#|
ruben #0930422C4728# #0D31422C284D# #0BB0C2AAA9CD#|rustom #093042384D242E#|samuel #0938482E420532# #0938482E420F32# #0D383E2E4135324D# #0B9ABEAEC1B5C7B2CD# #09B8CDAFBEAEC2AFC7B2#|sean #09364928# #0D374B234D# #0BB7BEA9CD# #09B6A8#|sebastian #0938472C47384D1F402F28#|shane #09364728#|sharon #093647304B28# #0936483028#|shaun #09364928# #0D374B234D# #0BB7BEA9CD# #09B6A8#|
sheryl #093647304032#|shirley #0936304D3240#|simon #09383E072E28# #0D38482E234D# #0B9AC8AEA9CD# #09B8BE87AEA8# #0A383E082E28#|sophie #09384B2B40# #0D384B2B3F# #0B9ACBAABF# #09B8CBABC0#|sreelekshmi #09364D304032154D374D2E40# #0D364D304032154D374D2E3F#|stanley #09384D1F47283240#|stephan #09384D1F402B28# #0D384D314D31402B284D# #0BB8CD9FC0AAA9CD# #09B8CD9FC0ABC7A8# #0A381F402B28#|stephen #09384D1F402B28# #0D384D314D31402B284D# #0BB8CD9FC0AAA9CD# #09B8CD9FC0ABC7A8# #0A381F402B28#|
steve #09384D1F4035#|steven #09384D1F403528# #0D384D314D314035284D# #0BB8CD9FC0B5A9CD# #09B8CD9FC0ADC7A8#|susan #0938421C28#|sylvia #093840324D35402F3E#|teresa #091F473047383E# #0D2446304738# #0BA4C6B09ABE# #09A4C7B0C7B8BE#|theresa #091F473047383E# #0D244D3047384D2F# #0BA4C6B09ABE# #09A4C7B0C7B8BE#|thomas #0925492E38# #0D244B2E384D# #0BA4BEAEB8CD# #09A5AEBEB8# #0A253E2E38#|thresia #091F473047383E# #0D244D3047384D2F# #0BA4C6B09ABE# #09A4C7B0C7B8BE#|
tomas #0925492E38# #0D244B2E384D# #0BA4BEAEB8CD# #09A5AEBEB8# #0A253E2E38#|tracy #091F4D30473840#|tyler #091F3E2F3230#|umar #09092E30# #0D122E304D# #0B89AEB0CD# #0993AEB0#|vanessa #0935482847383E#|victor #093540154D1F30# #0D353F154D1F304D# #0BB5BF95CD9FB0CD# #09ADC095CD9FB0#|vijayalekshmi #0935401C2F32154D374D2E40# #0D353F1C2F32154D374D2E3F#|vincent #093540023847021F# #0D353F284D3846284D314D# #0BB5BFA9CD9AC6A9CD9FCD# #09ADC0A8B8C7A8CD9F#|
walter #09353E324D1F30#|william #09354032402F2E# #0D353F324D2F02# #0BB5BFB2CDB2BFAFAECD# #098987B2C0AFBEAE#|wilson #093540324D3828#|xavier #091C4735402F30# #0D3847354D2F304D# #0B9AC7B5BFAFB0CD# #099CC7ADC0AFBEB0#|yousef #092F4238422B# #0D2F4238412B4D# #0BAFC29AC1AACD# #098789B8C2AB#|yousuf #092F4238422B# #0D2F4238412B4D# #0BAFC29AC1AACD# #098789B8C2AB#|yusuf #092F4238422B# #0D2F4238412B4D# #0BAFC29AC1AACD# #098789B8C2AB#|zoe #091C4B08# #0D384B2F3F# #0B9ACBAFBF# #099CCBAFC0#|$table$, E'\n', '') $$;
create or replace function coach_private.name_english_heads() returns text language sql immutable set search_path = '' as $$ select $heads$|aar |abd |abi |abr |ada |agn |aha |ahm |alb |ale |ali |amy |and |ang |ann |ant |art |aus |ava |ban |ben |ble |bri |cal |car |cat |cec s|cel s|cha |chl k|chr k|cla |cyn s|cyr s|dai |dan |dar |dav |daw |den |dia |din |dyl |edw |ela |eli |est |eve |flo |fra |gab |geo s|ger s|gra |gre |ham |har |hel |his |hus a|ire |isa |iss |ivy |jac |jak |jam |jan |jas |jea |jef |jeh |jen |jho |joa |joe |joh |jon |jos a|joy |jud |jul |kar |kat |kei |khu |kri |lal |law |lea |lek |leo |lou |luc |luk |mal |mar |mas |mat |max |meh |mic |mit |moh |muh |nan |nao |nat |nei |nel |ner |nic |noa |oli |oma |pat |pau |per |pet |phe |rac |reu |rob |rog |roh |ros |rub |rus |sam |sea |seb |sha |she |shi |sim |sop |sre |sta |ste |sus |syl |ter |the |tho |thr |tom |tra |tyl |uma m|van |vic |vij |vin |wal |wil a|xav s|you |yus |zoe |$heads$ $$;
create or replace function coach_private.name_english(k text) returns text[] language sql immutable set search_path = '' as $$
  select case when strpos(coach_private.name_english_heads(), '|' || left(k, 3) || ' ') > 0 then array_remove(string_to_array(split_part(split_part(coach_private.name_english_list(), '|' || k || ' ', 2), '|', 1), ' '), '') end
$$;
create or replace function coach_private.name_ways(w text) returns text[] language sql immutable set search_path = '' as $$ select case when w ~ '[\u0B80-\u0BFF]' then array['tamil'] when w ~ '[\u0980-\u09FF]' then array['bengali'] else array['indian', 'loose'] end $$;
create or replace function coach_private.name_forms(k text, endings boolean) returns table(way text, form text, ends_a boolean, lvl int) language sql immutable set search_path = '' as $$
  -- Not for everyday words that sound like a name in English letters. Same as NOT_ACROSS.
  with script as (select coach_private.name_script(k) s where not endings or k <> all('{#09062340#,#0A85A8C7#,#09062847#,#09382C2847#,#0AB8CCA8C7#,#0BA89FA9AECD#,#0932400F#,#0932402F47#,#09274D2F3E28#}'::text[])),
    ways as (select w from script x, unnest(case x.s when 'latin' then array['indian', 'loose', 'tamil', 'bengali', 'urdu', 'bare'] when 'urdu' then array['urdu', 'bare'] when 'indian' then coach_private.name_ways(k) end) w),
    stems as (select k stem, 3 lvl from script union all select v.stem, 2 from unnest(case when endings and k ~ '[\u0900-\u109F\u1780-\u17FF]' then coach_private.name_endings() || coach_private.name_tails() || string_to_array('#0D3F284D3146# #0D284D3146# #0D3F2846# #0D2846# #0D3F284D# #0D3F284B1F4D# #0D4102# #0BBFA9CD# #0BB5BFA9CD# #0BBF9FAECD# #0BC19FC8AF# #0BC1AECD#', ' ') end) e,
      lateral (values (left(k, -char_length(e))), (case when left(k, -char_length(e)) ~ '\u0947$' then left(k, -char_length(e) - 1) || U&'\093E' end)) v(stem) where right(k, char_length(e)) = e and char_length(k) - char_length(e) >= 2 and v.stem is not null),
    plain as materialized (select ways.w, coach_private.name_rough(stems.stem, ways.w) f, coach_private.name_ends_a(stems.stem) a, stems.stem ~ '[#093EBE##0A3EBE##0BBE##0C3EBE##0D3E##090686##0A0686##0B86##0C0686##0D06#]$|[#0C2FAF##0D2F#]$' long_a, max(stems.lvl) lvl from ways, stems group by 1, 2, 3, 4)
  select w, f, a, max(lvl) from plain group by 1, 2, 3
  union all select 'table ' || w, f || case when char_length(f) <= 3 and long_a then 'A' else '' end || '$', null::boolean, max(lvl) from plain, script where script.s = 'indian' and char_length(f) >= 2 group by 1, 2
  union select 'table ' || y.w, y.f || case when char_length(y.f) <= 3 and y.long_a then 'A' else '' end || '$', null::boolean, 3 from (select u.w, coach_private.name_rough(e.o, u.w) f, e.o ~ '[#093EBE##0A3EBE##0BBE##0C3EBE##0D3E##090686##0A0686##0B86##0C0686##0D06#]$|[#0C2FAF##0D2F#]$' long_a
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
    x$q$, $q$\093F'), '^#0939#\u094D#0930#', case when way = 'bare' then '#0939#' || U&'\094D' || '#0930#' else '#0930#' end);
    x := case when loose then regexp_replace(replace(regexp_replace(regexp_replace(x, '(?:[\u0901\u0902]|#092E#\u094D?)$', 'M'), '[\u0901\u0902]', 'M', 'g'), U&'\094C', U&'\094B'), '^#0914#', '#0913#') else regexp_replace(x, '[\u0901\u0902]$', '') end;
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
    ('coach_private.name_parts(text[], text[])', '637179f522de6a447805775a11196cf5'),
    ('coach_private.words_without_own(text[], text[])', '9853b5f3496047c2fa76427e91a13904'),
    ('coach_private.name_heard(text, text[], text[], text[])', 'd128c7fc1e9a804dd131906da1c53d74'),
    ('coach_private.name_readable(text)', '6bf5074ba267f9de0adf2951556e204e'),
    ('coach_private.name_ordinary(text)', '1fd9f1b6a43167843fea027c8584e892'),
    ('coach_private.message_words(uuid, text)', '428b2cfd4e89b4307256cbe2f48150bf'),
    ('coach_private.unicode_value(text)', 'd59968d73f702bcd983cf0a2a7d5f33b'),
    ('coach_private.unicode_digits_from()', '009b3591e138896b983763f68eb645f1'),
    ('coach_private.unicode_digits_to()', 'a8c97d9df6167729cd4254c017f93b8a'),
    ('coach_private.unicode_strip_class()', '34edac3cd07bee106a484e1ee536e163'),
    ('coach_private.confusable_skeleton(text)', '0c2fc1ae0c25beef119a20c27fed963e'),
    ('coach_private.lookalike_supplement(text)', '2a29428e59451f296d65ca207fb154b2'),
    ('coach_private.strip_marks(text)', '17d551e699a07a325052c80a141bdfb5'),
    ('coach_private.conf_round(text)', '2f25ce78415bafe35b9aefb6a5655052'),
    ('coach_private.name_key(text)', '38737140a2e8287918ca75f5f5f8136a'),
    ('coach_private.fold_text(text)', 'f7af5af1f246d1c195237cd308155723'),
    ('coach_private.name_separators()', '5f0b840986dd758db72bbf4d20a7e556'),
    ('coach_private.small_words()', '644aa9e8b7788474e9e218c3815f3e8b'),
    ('coach_private.name_endings()', '477218aa27ccfa0f6269c911a96ca9c9'),
    ('coach_private.name_written(text, text)', 'a264f127dede3aa152f078da4e180eb1'),
    ('coach_private.text_names_child(text, text[], text)', '795802e625f45e335ad7792468e2cb8b'),
    ('coach_private.name_words(text, boolean)', '481b2a453b2eefba6a573d96049b9aed'),
    ('coach_private.message_names_no_other()', '5c5d75f03be2852743b6819948781685'),
    ('coach_private.class_name_for_families(uuid, text)', 'f61aed17691e13bf97c8e219b42bc97e'),
    ('coach_private.name_weekdays()', '00863eea9344e656b06cafb53853f962'),
    ('coach_private.without_weekdays(text[])', 'd5746e581d36750a8ae3df21ea9472d7'),
    ('coach_private.name_glued(text[])', '6cb259ba6ff2ff66fd444dfcd8e48b6b'),
    ('coach_private.name_caseless(text)', '6b2456e841bf3f116f340f743e5c80d4'),
    ('coach_private.name_capital(text)', 'b1cc2e70da59b72d76f32949f1f1922f'),
    ('coach_private.name_runs(text[], integer)', 'de387e86679fe500b57794edc23abc83'),
    ('coach_private.name_joins(text[])', 'a03f12cc4354bbf99aeaddef2ea567b0'),
    ('coach_private.name_shut(text)', '6df4f321d0dfe5976da8a3871f1efd37'),
    ('coach_private.names_beyond(text, text[], text[])', '5d798013c5021c32bd9fe835268beb28'),
    ('coach_private.name_tidy(text)', '846563d24508116123bfbeb025dcff0f'),
    ('coach_private.ordinary_words()', '2ba9dfa8daf8e55990adaaeba443cd75'),
    ('coach_private.name_tails()', 'f41becc9dffb1b30c17330ed987f8d39'),
    ('coach_private.plain_english()', 'a3b22465c3be4965d520421f3978fd12'),
    ('coach_private.name_joined_on(text)', 'beab5943c09567993fe190047ec77b6f'),
    ('coach_private.name_form(text, text)', '62bdcaf459e8a15c765c9487ca712407'),
    ('coach_private.name_low_runs(text[])', 'dad4a3c75749c1395eaf3a83bd414af4'),
    ('coach_private.name_canon(text)', '8f8b2199626dacedcf41822676ac05ef'),
    ('coach_private.everyday_english()', '1bdd812a29bb7c98bba0c0de1a184c0a'),
    ('coach_private.name_near(text[], text[])', '7996d36943ab19f5443049bf20e3640f'),
    ('coach_private.name_script(text)', '1315e21d40c6c04d33d7ac71b00e7f5e'),
    ('coach_private.name_ends_a(text)', 'f093bc727b48af5d8e4987d2a57c2543'),
    ('coach_private.name_consonants(text)', '7dad420d77168008e70a748eb0b43798'),
    ('coach_private.name_rank(text, text)', '9e5a3d712ec5660f20462bc929d7a4bb'),
    ('coach_private.name_humps(text)', '99f62fba7e0824e6de2f5ac53c83909d'),
    ('coach_private.name_heard(text, text[], text[], text[], integer)', '0a7e75571910189c5ae7566b2d135eb8'),
    ('coach_private.name_text_hash(text, uuid)', '000c5dceb5a20aed0bca72a18114a37d'),
    ('coach_private.name_word_hash(text, text)', 'a8fd27d11b7419a8079ddb2fa20b55c8'),
    ('coach_private.assert_names(text, text[], text[], text, uuid, text, text)', '7116b8043eca95419fdfb911bc54ed08'),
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
$text$; m text; n int; block int; plain text;
begin
  for m in select distinct x[1] from regexp_matches(t, '(#[0-9A-F]{4,}#)', 'g') x loop
    plain := ''; block := ('x' || substr(m, 2, 2))::bit(8)::int * 256;
    for n in 2 .. char_length(m) / 2 - 1 loop plain := plain || chr(block + ('x' || substr(m, 2 * n, 2))::bit(8)::int); end loop;
    t := replace(t, m, plain);
  end loop;
  execute t;
end $file$;
