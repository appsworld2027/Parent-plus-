-- CANDIDATE, NOT APPLIED. Coach Plus V6 (P328, 27 Dec 2026; QA-DEF-13540, V6-R-26, V6-R-27, AGENTS.md A8).
-- WHY: once a child called Will or May has joined, and also after they left, "Will you bring crayons? May we start at 5?" was refused as naming that child: such a name counts with a capital, and a sentence begins with one.
-- WHAT: Will, May, Can and Do are an ordinary word where they open a sentence and the sentence can hardly be read in another way: a subject and the plain form of a listed verb follow, nothing behind them says something about somebody,
--   the sentence does not start again behind the question ("Will you sing so nicely, can you teach us?" is said to Will), and a question mark ends it ("Will you know was sad?" stays refused). Wishes ("May your week be bright") stay refused. "Will was sad today", "Will, you bring crayons?" and "Will you bring crayons" without its question mark stay refused.
--   Only that one word at that one place is passed over: every other name in the text, the same one again among them, is found as before.
-- HOW: one new private function, name_openings; name_readable, which reads every text for the names rule, calls it. The app has the same pattern (src/shared/childNames.ts, OPENING_WORD), and a test holds the two letter for letter.
-- Not changed: any list, table, row, policy or right; words in other scripts; the older, stricter rule of the public page (public_text_error), where such a name counts in small letters too.
-- Until it is applied the app lets such a question go and the database refuses it, as today: nothing gets out that did not before.
-- After 202612251000 (live). One statement: all or nothing. Re-runnable. Plain ASCII. Test: tests/names-question-db.test.ts.
-- ROLLBACK: name_readable of 202612251000 again (its md5 6bf5074ba267f9de0adf2951556e204e), then: drop function coach_private.name_openings(text);
do $file$
declare now_is text;
begin
  select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure('coach_private.name_readable(text)');
  if now_is is null or now_is not in ('6bf5074ba267f9de0adf2951556e204e', '8f1466dfabb2ef9c0b611b8a27aad1e0') then raise exception 'Nothing applied: coach_private.name_readable is not the version this file was written for (%)', coalesce(now_is, 'missing'); end if;

  create or replace function coach_private.name_openings(t text) returns text language sql immutable set search_path = '' as $f$
    -- A text without "?" or without one of the four words cannot hold one: the pattern is not even read then.
    select case when strpos(t, '?') > 0 and (strpos(lower(t), 'will ') > 0 or strpos(lower(t), 'may ') > 0 or strpos(lower(t), 'can ') > 0 or strpos(lower(t), 'do ') > 0)
      then regexp_replace(t, '((?:^|[\n\r])[ \t]*(?:[-*\u2022][ \t]*|[0-9]{1,2}[.)][ \t]*)?["''\u2018\u201C]?|(?:[!?]|[0-9]\.|[^\s.\U00010000-\U0010FFFF]{2}(?<!(?<![a-z])(?:dr|jr|mr|mrs|ms|prof|smt|sr|st))\.)(?:[ \t"''\u2018\u2019\u201C\u201D\u2600-\u27BF]|[\U0001F000-\U0001FBFF])*)(?:(?:will|may|can|do)(?= +(?:(?:you|we|they|i)(?: +(?:all|also|both|just|kindly|now|please|still))* +(?:put|read|set|let +(?:me|us) +know|know(?= +(?:how|if|what|when|where|whether|which|who|why)(?![a-z]))|arrive|attend|be|begin|bring|buy|call|carry|change|check|choose|clean|click|close|collect|come|complete|confirm|continue|cook|cover|decide|do|draw|eat|end|fill|find|finish|follow|forget|get|give|go|happen|have|help|inform|invite|join|keep|last|learn|leave|like|look|make|meet|message|move|need|open|pack|paint|pass|pay|perform|pick|plan|play|practi[cs]e|prepare|print|rain|remember|reply|reschedule|return|run|send|share|show|sign|sing|sit|skip|sleep|speak|stand|start|stay|stop|submit|swim|take|talk|teach|tell|try|turn|update|use|visit|wait|walk|want|wash|watch|wear|work|write)|(?:he|she|it|everyone|everybody|anyone|anybody|someone|somebody|(?:all|any|both|each|some) +of +(?:them|us|you)|(?:her|his|my|our|that|the|their|this|your) +[a-z]+)(?: +(?:all|also|both|just|kindly|now|please|still))* +(?:arrive|attend|be|begin|bring|buy|call|carry|change|check|choose|clean|click|close|collect|come|complete|confirm|continue|cook|cover|decide|do|draw|eat|end|fill|find|finish|follow|forget|get|give|go|happen|have|help|inform|invite|join|keep|last|learn|leave|like|look|make|meet|message|move|need|open|pack|paint|pass|pay|perform|pick|plan|play|practi[cs]e|prepare|print|rain|remember|reply|reschedule|return|run|send|share|show|sign|sing|sit|skip|sleep|speak|stand|start|stay|stop|submit|swim|take|talk|teach|tell|try|turn|update|use|visit|wait|walk|want|wash|watch|wear|work|write)|there +be)(?![a-z])(?:[^.!?\n\r]|\.[0-9])*\?)(?!(?:(?![^a-z](?:if|whether|know +(?:how|what|when|where|which|who|why))[^a-z])[^.!?\n\r]|\.[0-9])*(?:[^a-z](?:am|are|did|does|had|has|is|was|were|aren|didn|doesn|hadn|hasn|isn|wasn|weren|ate|began|broke|came|danced|drew|fell|felt|forgot|gave|got|hurt|left|lost|made|ran|said|sang|sat|slept|spoke|stood|threw|told|took|went|won|wrote|(?!(?:bed|feed|indeed|need|red|seed|shed|speed)(?![a-z]))[a-z]+ed)(?![a-z])|(?:[^a-z](?:can|could|don|may|shall|should|so|will|would)|[a-z0-9] +(?:and +|but +)?(?:he|i|she|they|we)|[^a-z](?:and|but) +(?:it|you))(?![a-z])))(?!(?:[^.!?\n\r]|\.[0-9])*(?:,(?! *(?:[0-9]|(?:and|at|by|for|from|in|on|or|please|with)(?![a-z])|(?!(?:and|he|how|i|it|or|she|that|they|we|what|who|why|you)(?![a-z]))[^ ,?]+(?: +[^ ,?]+)?(?:,| +(?:and|or) )))|[;(\u2026]|[\u2013\u2014:](?![0-9])| - |[^a-z](?:ok|okay|thank|thanks|you +know|(?:na|no|right|yes) *(?=\?))(?![a-z]))))' /*pattern*/, E'\\1 \x01\x01 ', 'gi') else t end
  $f$;

  create or replace function coach_private.name_readable(said text) returns text language plpgsql immutable set search_path = '' as $f$
declare t text;
begin
  -- The app's own opening of a notice, and the date as the app writes it ("Wed 5 May"): a child called May is not named by it.
  t := regexp_replace(coach_private.name_tidy(said), '^\s*(?:Class update|Holiday|Reminder):', '');
  -- "Will you bring crayons? May we start at 5?": no child called Will or May.
  t := coach_private.name_openings(t);
  t := regexp_replace(t, '\y(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),? ([0-9]{1,2}) (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\y', '\1', 'g');
  t := regexp_replace(t, '[''' || U&'\2019' || ']s(?![A-Za-z0-9])', '', 'gi');
  -- What stands between two names that are two children ("Aarav, Dev"), not one ("Aarav Dev").
  t := regexp_replace(t, '[,;:!?()&/+|\n\r\u2022\u2013\u2014\u0964\u0965\uFF0C\u3002\u3001]|\s-\s|(?<=[^\s.][^\s.])\.(?=\s|$)', E' \x01\x01 ', 'g');
  return t;
end $f$;
  revoke all on function coach_private.name_openings(text) from public, anon, authenticated, service_role;

  -- What was written is what was tested.
  select string_agg(md5(p.prosrc), ' ' order by p.proname) into now_is from pg_proc p where p.oid in (to_regprocedure('coach_private.name_openings(text)'), to_regprocedure('coach_private.name_readable(text)'));
  if now_is is distinct from '93e9e8f3ac1914655b2664716b576770 8f1466dfabb2ef9c0b611b8a27aad1e0' then raise exception 'Nothing applied: the functions differ from the tested text (%)', now_is; end if;
end $file$;
