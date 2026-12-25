-- CANDIDATE, NOT APPLIED. Coach Plus V6, names of children (QA-DEF-14979, 14980, 14981; provisional; V6-R-27, AGENTS.md A8; 05-DECISIONS.md section 19). After 202612253600, and only on it. It only makes more words asked about.
-- 1. 14980: in a note for Sumit Ravi beside a Ravi, "Ravi" is refused, but with an ending that is not on the list ("because of Ravi") it went in silence, as this child's own. A word of this child's that is a classmate's first name, and not
--    this child's, now makes no longer word this child's: such words are heard as in a note for any other child. No ending joins the list.
-- 2. 14981: Gujarati "only" (-j) and "too" (-y) hid a name without a Gujarati spelling: "to Isha" was asked about, "to Isha only" not. A word with -j is asked about when it is stopped without it; with -y only when a listed ending stands
--    before it, behind a word that is stopped too: "samay" (time) beside a Sam and "rajay" beside a Raj stay free. The same for -j behind a nasal sign:
--    "sanj" (evening) beside a Saanvi. 202612253600 says that what these stand behind "is asked about already": that was not so.
-- 3. 14979: a classmate's own spelling with a listed ending is asked about also with "even" or "only" behind it, as in the app ("devikahi" for Devika, whose own is written otherwise, beside a Devi).
-- 4. Found on the way: a word that begins with a joined m or n (Myra, written with one) was dropped before the names were compared; the app asked.
-- One new private function, name_only(text); names_classmate and nine small pieces of name_check change. Same in src/shared/childNames.ts; tests/names-own-endings-db.test.ts compares them.
-- One statement: all or nothing; each function must have the fingerprint of the tested one, before and after. Plain ASCII. Re-runnable. No table, no row and no grant of a function that is there is changed.
-- Rollback: name_check and names_classmate as 202612253600 leaves them; then the new function is not used.
do $file$
declare now_is text; r record; wrong text; f text;
begin
  for r in select * from (values ('coach_private.name_ended(text, text)', 'f670b05a4408369b4a56f2492bfd753a'), ('coach_private.name_bases(text[])', '3c943c866d6851ae630b7f81963329bf'), ('coach_private.name_twins(text, text[], text[])', '77ea15d83bda8775f0b78a6a167a14ab')) v(fn, is_now) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.fn);
    if now_is is distinct from r.is_now then raise exception 'not as 202612253600 leaves it: %', r.fn; end if;
  end loop;
  select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure('coach_private.names_classmate(text, text[], text[])');
  if now_is is null or now_is not in ('9fb9c0a56197718594845676a69267e2', '115656aea7d3acb58ae16995120b1f41') then raise exception 'not as 202612253600 leaves it: names_classmate'; end if;

  -- What stands before the Gujarati particles of a word: b, and for "too" also x, what stands before a listed ending of b. One "only" after the other is taken off.
  create or replace function coach_private.name_only(w text) returns table(b text, x text) language sql immutable set search_path = '' as $f$
  with recursive cut(k) as (select $1 where $1 ~ '[\u0A80-\u0AFF][\u0A9C\u0AAF]$' union all select left(c.k, -1) from cut c where c.k ~ '[\u0A80-\u0AFF]\u0A9C$' and char_length(c.k) > 2)
  select left(c.k, -1), null from cut c where c.k ~ '[\u0A80-\u0A81\u0A83-\u0AFF]\u0A9C$' and char_length(c.k) > 2
  union all select left(c.k, -1), left(c.k, j) from cut c, generate_series(2, char_length(c.k) - 2) j where c.k ~ '(\u0A82\u0A9C|[\u0A80-\u0AFF]\u0AAF)$' and coach_private.name_canon(substr(left(c.k, -1), j + 1)) = any(coach_private.name_endings() || coach_private.name_tails())
$f$;
  create or replace function coach_private.names_classmate(said text, others text[], owns text[]) returns text[] language plpgsql immutable set search_path = '' as $f$
declare sep text := '[' || coach_private.name_separators() || ']+'; indian text := '[\u0900-\u109F\u1780-\u17FF]'; mine text[]; theirs text[]; ends text[]; shared text[]; all_mine text := array_to_string(owns, E'\x03');
begin
  mine := array(select distinct lower(normalize(z.w, NFC)) from unnest(owns) o, regexp_split_to_table(coach_private.name_tidy(o), sep) z(w) where z.w ~ indian and char_length(normalize(z.w, NFC)) >= 2);
  if cardinality(mine) = 0 then return '{}'; end if;
  ends := coach_private.name_endings() || coach_private.name_tails();
  -- This child's own words that stand in the text with an ending or a particle, and are stopped when they stand alone, because a classmate is called so too: an ending does not make them this child's alone (QA-DEF-14965, 14966).
  shared := array(select q.q from (select distinct m.q from unnest(mine) m(q), regexp_split_to_table(coach_private.name_readable(said), sep) z(w), lateral (select lower(normalize(z.w, NFC)) w) l, lateral unnest(l.w || coach_private.name_bases(array[l.w]) || array(select g.b from coach_private.name_only(l.w) g)) b(w)
    where l.w ~ indian and l.w <> m.q and starts_with(b.w, m.q) and (b.w = m.q or coach_private.name_canon(substr(b.w, char_length(m.q) + 1)) = any(ends))) q where coach_private.names_at(q.q, others, all_mine, 2));
  theirs := array(select distinct lower(normalize(z.w, NFC)) from unnest(others) o, regexp_split_to_table(coach_private.name_tidy(replace(coalesce(o, ''), E'\x02', '')), sep) z(w) where z.w ~ indian and char_length(normalize(z.w, NFC)) >= 2 and lower(normalize(z.w, NFC)) <> all(mine));
  if cardinality(theirs) = 0 and cardinality(shared) = 0 then return '{}'; end if;
  return array(select x.s from (select distinct on (y.w) y.s, y.w, y.i from (select z.s, lower(normalize(z.s, NFC)) w, z.i from regexp_split_to_table(coach_private.name_readable(said), sep) with ordinality z(s, i)) y where y.w ~ indian and char_length(y.w) >= 2 order by y.w, y.i) x
    where x.w <> all(mine) and (exists (select 1 from unnest(shared) q, unnest(x.w || coach_private.name_bases(array[x.w]) || array(select g.b from coach_private.name_only(x.w) g)) b(w) where starts_with(b.w, q) and (b.w = q or coach_private.name_canon(substr(b.w, char_length(q) + 1)) = any(ends)))
      -- A classmate's own spelling with a listed ending, also with a particle behind it (QA-DEF-14979), where that is not this child's.
      or exists (select 1 from unnest(x.w || case when (coach_private.name_bases(array[x.w]))[1] = any(mine) then '{}' else coach_private.name_bases(array[x.w]) end || array(select g.b from coach_private.name_only(x.w) g)) b(w) where b.w <> all(mine)
        and exists (select 1 from unnest(theirs) p where starts_with(b.w, p) and coach_private.name_canon(substr(b.w, char_length(p) + 1)) = any(ends))
        and not exists (select 1 from unnest(mine) q where starts_with(b.w, q) and coach_private.name_canon(substr(b.w, char_length(q) + 1)) = any(ends)))) order by x.i);
end $f$;
  revoke all on function coach_private.name_only(text) from public, anon, authenticated;

  select md5(p.prosrc), pg_get_functiondef(p.oid) into now_is, f from pg_proc p where p.oid = to_regprocedure('coach_private.name_check(text, text[], text[])');
  if now_is is distinct from '904d103ec418045827259655a4c2c4bb' then
    if now_is is distinct from '4b0bc8de90df58adc30f044284f0ad0f' then raise exception 'not as 202612253600 leaves it: name_check'; end if;
    for r in select * from (values
      ($p$everyday text[] := coach_private.everyday_english(); hump text;$p$, $p$everyday text[] := coach_private.everyday_english(); hump text; own_firsts text[] := '{}'; shared text[];$p$),
      ($p$coach_private.name_near(others, word_keys || coach_private.name_bases(word_keys) || array($p$, $p$coach_private.name_near(others, word_keys || coach_private.name_bases(word_keys) || array(select g.b from unnest(word_keys) k, coach_private.name_only(k) g) || array(select c || substr(k, 2) from unnest(word_keys) k, unnest(array[U&'\092E', U&'\0928']) c where starts_with(k, U&'\0902')) || array($p$),
      ($p$mine := mine || coach_private.name_parts(own_words, coach_private.name_shut(clean) || coach_private.name_joins(own_words)); end loop;$p$, $p$parts := coach_private.name_parts(own_words, coach_private.name_shut(clean) || coach_private.name_joins(own_words)); mine := mine || parts; own_firsts := array_remove(own_firsts || parts[1], null); end loop;$p$),
      ($p$  raws := array(select case when shows[y]$p$, $p$  -- A classmate's first name that is a later word of this child's (Sumit Ravi beside a Ravi) is refused alone: it makes no longer word this child's (QA-DEF-14980).
  shared := array(select q from unnest(mine) q where q <> all(own_firsts) and q = any(array(select v.p from unnest(part_p, part_first) v(p, f) where v.f)));
  raws := array(select case when shows[y]$p$),
      ($p$    if w ~ indian and shows[i] <> all(shows[1:i - 1]) then
$p$, $p$    if w ~ indian and shows[i] <> all(shows[1:i - 1]) then
      -- Gujarati "only" and "too" (QA-DEF-14981): what stands before them is heard on its own, with a mark; what that means is put together below.
      foreach hump in array array(select distinct x.v from coach_private.name_only(lower(normalize(shows[i], NFC))) g, unnest(array[g.b, g.x]) x(v) where x.v is not null) loop
        if not exists (select 1 from unnest(days) d where starts_with(coach_private.name_canon(hump), d)) then c_show := c_show || (shows[i] || E'\x04' || hump); c_key := c_key || coach_private.name_canon(hump); c_big := c_big || true; c_whole := c_whole || false; c_raw := c_raw || coach_private.name_canon(hump); end if;
      end loop;
$p$),
      ($p$v(p, g, f) where v.p <> all(mine) and v.p <> all(small) union all select q, false, true, true from unnest(mine) q) u$p$, $p$v(p, g, f) where (v.p <> all(mine) or v.p = any(shared)) and v.p <> all(small) union all select q, false, true, true from unnest(mine) q where q <> all(shared)) u$p$),
      ($p$where v.x ~ indian and char_length(normalize(v.x, NFC)) >= 2),
      explained$p$, $p$where v.x ~ indian and char_length(normalize(v.x, NFC)) >= 2 and coach_private.name_canon(lower(normalize(v.x, NFC))) <> all(shared)),
      explained$p$),
      ($p$(select b.w from unnest(lower(normalize(x.s, NFC)) || coach_private.name_bases(array[lower(normalize(x.s, NFC))])) b(w)$p$, $p$(select b.w from unnest(case when strpos(x.s, E'\x04') > 0 then array[split_part(x.s, E'\x04', 2)] else lower(normalize(x.s, NFC)) || coach_private.name_bases(array[lower(normalize(x.s, NFC))]) end) b(w)$p$),
      ($p$  -- Each word once: two rules may ask about the same one.
$p$, $p$  -- A word with a Gujarati particle is asked about when what stands before it is stopped, and for "too" also what stands before its ending. A classmate's word as it stands is stopped, whatever else it means.
  if exists (select 1 from unnest(c_show) x where strpos(x, E'\x04') > 0) then
    parts := ask || array(select x.s from unnest(c_show, c_key) x(s, k) where strpos(x.s, E'\x04') > 0 and x.k = any(part_p) and (x.k <> all(mine) or x.k = any(shared)));
    ask := array(select x from unnest(ask) with ordinality u(x, y) where strpos(x, E'\x04') = 0 order by y) || array(select z.s from unnest(shows) with ordinality z(s, i) where z.s <> all(shows[1:z.i - 1])
      and exists (select 1 from coach_private.name_only(lower(normalize(z.s, NFC))) g where z.s || E'\x04' || g.b = any(parts) and (g.x is null or z.s || E'\x04' || g.x = any(parts))) order by z.i);
  end if;
  -- Each word once: two rules may ask about the same one.
$p$)) v(was, becomes) loop
      if char_length(f) - char_length(replace(f, r.was, '')) <> char_length(r.was) then raise exception 'the piece is not there once: name_check, %', left(btrim(r.was), 40); end if;
      f := replace(f, r.was, r.becomes);
    end loop;
    execute f;
  end if;

  for r in select * from (values ('coach_private.name_only(text)', '8abd672a4b7b9a7d0058e790748f2d49'), ('coach_private.names_classmate(text, text[], text[])', '115656aea7d3acb58ae16995120b1f41'), ('coach_private.name_check(text, text[], text[])', '904d103ec418045827259655a4c2c4bb')) v(fn, after) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.fn);
    if now_is is distinct from r.after then wrong := concat_ws(', ', wrong, r.fn || ' ' || now_is); end if;
  end loop;
  if wrong is not null then raise exception 'not as tested: %', wrong; end if;
  notify pgrst, 'reload schema';
end $file$;
