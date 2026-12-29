-- CANDIDATE, NOT APPLIED. Coach Plus V6.6, names of children (QA-DEF-15162; provisional; V6-R-27, AGENTS.md A8). After 202612253700 and 202612281050, and only on them. It only makes more words asked about; nothing is refused outright that was not.
-- 1. "Reehan" beside a Rehan went to a parent without a question, on every way: the private conversation, a message to a class, a note, its feedback, a picture's caption, a child's card. All of them ask coach_private.name_check, so the
--    piece is there, once. A vowel written long or short is one name (ee, ei and e; aa, ii, oo, uu and one letter), in both directions; the same with letters behind it (Reehanji, Reehans) when the word itself has the long vowel.
--    It is a question (P0409, as for every doubtful word): the coach's own answer for this text lets it go (v6_ordinary_words). Everyday words (been, meet, get) and this child's own name stay free.
-- 2. The name of an activity stands on the card of a shared picture. Nobody can answer for it, so with a doubtful word it now stays away, as it did with a clear name.
-- One new private function, name_longs; three small pieces of name_check and one of share_moment_picture change. A database without share_moment_picture (before V6.6) gets the first part only: run the file again after V6.6.
-- One statement: all or nothing; the functions must have the fingerprint of the tested ones, before and after. Plain ASCII. Re-runnable. No table, no row and no grant of a function that is there is changed. Afterwards 202612253700 stops, as it should.
-- Rollback: 202612291000_v66_names_long_short.down.txt.
do $file$
declare now_is text; r record; f text; target text; was_is text; will_be text;
begin
  for r in select * from (values ('coach_private.name_key(text)', '501a59c4ef7ee2881b954e6179894da1'), ('coach_private.name_tidy(text)', '72a63a9531d93ef77121fabecceff321'), ('coach_private.name_capital(text)', 'b1cc2e70da59b72d76f32949f1f1922f'), ('coach_private.name_separators()', '5f0b840986dd758db72bbf4d20a7e556')) v(fn, is_now) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.fn);
    if now_is is distinct from r.is_now then raise exception 'not as tested: %', r.fn; end if;
  end loop;

  -- The words of a text (as written, and their keys) that are another child's name but for the length of a vowel.
  create or replace function coach_private.name_longs(shows text[], keys text[], others text[], owns text[]) returns text[] language sql immutable set search_path = '' as $f$
  with word as materialized (select u.s, u.k, u.y, regexp_replace(regexp_replace(u.k, 'e[ei]+', 'e', 'g'), '([aiou])\1+', '\1', 'g') f from unnest($1, $2) with ordinality u(s, k, y)
      where u.k ~ '^[a-z]{3}[a-z0-9]*$' and not (array[u.k, regexp_replace(u.k, 's$', '')] && (coach_private.plain_english() || coach_private.small_words() || coach_private.everyday_english()
        || string_to_array('been being book cool deep feel feet food foot free get good green heir jet keen keep look meet met moon need needed noon nor root room school see seed seen set sheet soon sun sweet teen ten their three took tree week', ' ')))),
    named as materialized (select u.n, u.o, u.own from (select n, o, false own from unnest($3) with ordinality a(n, o) union all select n, o, true from unnest($4) with ordinality b(n, o)) u where u.n is not null and exists (select 1 from word)),
    -- All names in one go: a list of 200 children is read once.
    line as materialized (select l.t, l.y from regexp_split_to_table(coach_private.name_key(coach_private.name_tidy((select string_agg(regexp_replace(n, '[\n\r]+', ' ', 'g'), E'\n' order by own, o) from named))), E'\n') with ordinality l(t, y)),
    part as materialized (select distinct z.p, regexp_replace(regexp_replace(z.p, 'e[ei]+', 'e', 'g'), '([aiou])\1+', '\1', 'g') f, h.own, h.gone from line join (select row_number() over (order by own, o) y, own, left(n, 1) = E'\x02' gone from named) h using (y),
      regexp_split_to_table(line.t, '[' || coach_private.name_separators() || ']+') z(p) where z.p ~ '^[a-z]{3,}$')
  select coalesce(array_agg(w.s order by w.y), '{}') from word w where exists (select 1 from part p where not p.own and p.p <> w.k
      and (w.f = p.f or (w.k <> w.f and (w.f = p.f || 's' or (char_length(p.f) >= 4 and starts_with(w.f, p.f)))))
      and (not p.gone or coach_private.name_capital(coach_private.fold_text(w.s)))
      -- This child's own name, unless the other one explains more of the word.
      and not exists (select 1 from part m where m.own and starts_with(w.f, m.f) and char_length(m.f) >= char_length(p.f)))
$f$;
  revoke all on function coach_private.name_longs(text[], text[], text[], text[]) from public, anon, authenticated;

  for target, was_is, will_be in values ('coach_private.name_check(text, text[], text[])', '904d103ec418045827259655a4c2c4bb', 'b2d20f85d3977086583aa53deb6a4afd'), ('public.share_moment_picture(uuid, uuid, uuid, uuid, text)', '3d3e0607e5061db2ffea5abf47506b78', '172809c47a079c74f66f84336e51a593') loop
    select md5(p.prosrc), pg_get_functiondef(p.oid) into now_is, f from pg_proc p where p.oid = to_regprocedure(target);
    if now_is is null and target like 'public.%' then raise notice 'no shared pictures here yet: run this file again after V6.6'; continue; end if;
    continue when now_is = will_be;
    if now_is is distinct from was_is then raise exception 'not as tested: %', target; end if;
    for r in select * from (values
      ('coach', $p$own_firsts text[] := '{}'; shared text[];$p$, $p$own_firsts text[] := '{}'; shared text[]; longs text[];$p$),
      ('coach', $p$  others := coach_private.name_near(others, $p$, $p$  longs := coach_private.name_longs(shows, word_keys, others, owns); -- a vowel written long or short (QA-DEF-15162)
  others := coach_private.name_near(others, $p$),
      ('coach', $p$if cardinality(others) = 0 then return; end if;$p$, $p$if cardinality(others) = 0 then ask := array(select (array_agg(u.v order by u.i))[1] from unnest(longs) with ordinality u(v, i) group by lower(normalize(u.v, NFC)) order by min(u.i)); return; end if;$p$),
      ('coach', $p$|| coach_private.name_twins(said, others, owns)) with ordinality$p$, $p$|| coach_private.name_twins(said, others, owns) || longs) with ordinality$p$),
      ('public', $p$ then seen_as := null; end if;$p$, $p$ then seen_as := null; end if;
  -- Nobody can answer for a doubtful word in the name of an activity: it stays away (QA-DEF-15162).
  if exists (select 1 from coach_private.name_check(seen_as, coach_private.child_names(cap.academy_id, array_remove(array[p_student], null)), array_remove(array[case when p_student is not null then coach_private.child_own_name(p_student) end], null)) n where n.certain or cardinality(n.ask) > 0) then seen_as := null; end if;$p$)) v(whose, was, becomes) where starts_with(target, whose) loop
      if char_length(f) - char_length(replace(f, r.was, '')) <> char_length(r.was) then raise exception 'the piece is not there once: %, %', target, left(btrim(r.was), 40); end if;
      f := replace(f, r.was, r.becomes);
    end loop;
    execute f;
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(target);
    if now_is is distinct from will_be then raise exception 'not as tested afterwards: % %', target, now_is; end if;
  end loop;
  select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure('coach_private.name_longs(text[], text[], text[], text[])');
  if now_is is distinct from 'd770d86c4882ddbfedbd15fe8820ad83' then raise exception 'not as tested afterwards: name_longs %', now_is; end if;
  notify pgrst, 'reload schema';
end $file$;
