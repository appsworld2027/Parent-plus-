-- CANDIDATE, NOT APPLIED. Coach Plus V4+ W3.0 (P127, lane L5, 14 Dec 2026). Part a of 202612141826_coach_page_snapshot (then parts b and c): published snapshot of the coach page (8.12, 16.09; MODULE-CONTRACTS 5.2).
-- Problem: in V4 (202611290040) save_coach_page updates the row guests read, so an edit is public the moment it is saved.
-- Additive only:
--  1. public.coach_page_snapshots: the ONLY record guests read. One row per shared page; it exists only while the page is shared.
--  2. public.coach_page_removals: fields the roster re-check cut from the public copy, listed for the coach ("Removed from your page").
--  3. coach_private.public_text_error(text, tokens): the one server validator for every public field, mirrored step by step by
--     src/coachpage/validate.ts (parity test over the same corpora). Pattern-based: what it does not catch is listed in the PR (residual risk).
--  4. publish_coach_page (replaced): validates every field, all-or-nothing; on failure returns field_errors and changes nothing; on success
--     copies the draft into the snapshot (version + 1), keeps the token of a page that is already shared (CP-12), new token otherwise (CP-06).
--  5. get_shared_coach_page (replaced): reads the snapshot only; a shared row with no snapshot serves nothing (never the draft).
--  6. get_my_coach_page (replaced, superset): adds published (snapshot or null), removed, unpublished_changes.
--  7. Roster re-check: after a learner is added or renamed, published fields naming them are blanked and listed; a failing Activity takes the page down.
--  8. Status off (unpublish, losing Verified) drops the snapshot. save_coach_page and unpublish_coach_page are unchanged: save writes the draft only.
--  9. Backfill: every page shared today gets a snapshot of its current public text, then the roster re-check runs over it.
-- Depends on 202611270022, 202611270023, 202611290040, 202611290060..0063 and 202612141825_unicode_name_data (Unicode tables). Validated on PGlite only (tests/v4plus/coach-page-snapshot-db.test.ts).
-- Rollback: re-create get_shared_coach_page, get_my_coach_page and publish_coach_page from 202611290040 FIRST (they read the new tables),
-- then drop the triggers recheck_on_roster_change on public.students and recheck_on_staff_change on public.academy_staff (if present), the trigger drop_snapshot_when_off on public.coach_pages, the functions
-- below and the two tables. Draft rows in coach_pages are never touched.
begin;

create table public.coach_page_snapshots (
  user_id uuid primary key references public.coach_pages(user_id) on delete cascade,
  activity text not null, about text not null, age_group text not null, area text not null, price_note text not null default '',
  version integer not null default 1 check (version >= 1), published_at timestamptz not null default now());
create table public.coach_page_removals (
  user_id uuid not null references public.coach_pages(user_id) on delete cascade, field text not null check (field in ('activity','about','age_group','area','price_note')),
  reason text not null, removed_at timestamptz not null default now(), primary key (user_id, field));
alter table public.coach_page_snapshots enable row level security;
alter table public.coach_page_removals enable row level security;
revoke all on public.coach_page_snapshots, public.coach_page_removals from public, anon, authenticated;
grant select on public.coach_page_snapshots, public.coach_page_removals to authenticated;
create policy own_only on public.coach_page_snapshots for select to authenticated using (coach_private.caller_email_verified() and user_id = auth.uid());
create policy own_only on public.coach_page_removals for select to authenticated using (coach_private.caller_email_verified() and user_id = auth.uid());

-- One pipeline, the same steps in the same order as the client mirror src/coachpage/validate.ts (parity test: tests/v4plus/coachpage-parity-db.test.ts).
-- 1. Fold (same steps as foldText in src/coachpage/validate.ts): odd spaces -> space; NFKD; every Default_Ignorable_Code_Point and every
--    Mark removed (unicode_strip_class, 202612141825); NFKC; a small lookalike supplement (CONFUSABLES_FROM/TO in validate.ts); every
--    non-ASCII decimal digit -> 0-9 (unicode_digits_from/to, 202612141825).
create function coach_private.lookalike_supplement(t text) returns text language sql immutable set search_path = '' as $$
  select translate(coalesce(t, ''), U&'\0430\0435\043E\0440\0441\0443\0445\0456\0458\043A\043C\043D\0442\0432\0455\0501\04BB\04CF\051B\051D\0410\0415\041E\0420\0421\0423\0425\0406\041A\041C\041D\0422\0412\0405\03BF\03B1\03B5\03B9\03B9\03BA\03BD\03C1\03C4\03C5\0391\0392\0395\0399\039A\039C\039D\039F\03A1\03A4\03A7\0251\0250\0131\0269\0261\028F\0299\1D04\1D05\1D07\026A\1D0B\029F\1D0D\0274\1D0F\1D18\0280\A731\1D1B\1D1C\1D20\1D21\1D22\1D00\0138', 'aeopcyxijkmhtbsdhlqwAEOPCYXIKMHTBSoaeiikvptuABEIKMNOPTXaaiigybcdeiklmnoprstuvwzak')
$$;
create function coach_private.strip_marks(t text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(normalize(coalesce(t, ''), NFKD), coach_private.unicode_strip_class(), '', 'g')
$$;
create function coach_private.fold_text(t text) returns text language sql immutable set search_path = '' as $$
  select translate(coach_private.lookalike_supplement(normalize(coach_private.strip_marks(regexp_replace(coalesce(t, ''), U&'[\00A0\1680\2000-\200A\202F\205F\3000]', ' ', 'g')), NFKC)),
    coach_private.unicode_digits_from(), coach_private.unicode_digits_to())
$$;
-- UTS #39 skeleton for name matching (nameKey in validate.ts): confusables, supplement, NFKD, strip; twice, lower-casing between.
create function coach_private.conf_round(t text) returns text language sql immutable set search_path = '' as $$
  select coach_private.strip_marks(coach_private.lookalike_supplement(coach_private.confusable_skeleton(t)))
$$;
create function coach_private.name_key(t text) returns text language sql immutable set search_path = '' as $$
  select lower(coach_private.conf_round(lower(coach_private.conf_round(coach_private.fold_text(t)))))
$$;

-- 2. Normalise (input: lower-case folded text): letters standing in for digits inside a 3+-digit token (o->0, s->5, i/l->1), "[at]", "(dot)",
--    "x at y dot z" -> email, letters glued to digits split, "double/triple x", English and Hindi number words (and misspellings) -> digits.
create function coach_private.normalise_public_text(low text) returns text language plpgsql immutable set search_path = '' as $$
declare n text := ' ' || coalesce(low, '') || ' '; m text; w text[] := array['zero','oh','one','two','three','four','five','six','seven','eight','nine','shunya','ek','teen','char','paanch','chhe','saat','aath','nau','zeero','won','tu','too','fore','fiv','siks','sevn','sevan','ate','nein','nain']; d text[] := array['0','0','1','2','3','4','5','6','7','8','9','0','1','3','4','5','6','7','8','9','0','1','2','2','4','5','6','7','7','8','9','9']; i int;
begin
  for m in select distinct x[1] from regexp_matches(n, '(?<![a-z0-9])([0-9osil]*[0-9][0-9osil]*)(?![a-z0-9])', 'g') x loop
    if length(regexp_replace(m, '[^0-9]', '', 'g')) >= 3 and m ~ '[osil]' then n := regexp_replace(n, '(?<![a-z0-9])' || m || '(?![a-z0-9])', translate(m, 'osil', '0511'), 'g'); end if;
  end loop;
  n := regexp_replace(n, '\s*(\[at\]|\(at\)|\{at\})\s*', '@', 'g');
  n := regexp_replace(n, '\s*(\[dot\]|\(dot\)|\{dot\})\s*', '.', 'g');
  n := regexp_replace(n, '([a-z0-9._-]+)\s+at\s+([a-z0-9-]+)\s+dot\s+([a-z]{2,})', '\1@\2.\3', 'g');
  n := regexp_replace(regexp_replace(n, '([a-z])([0-9])', '\1 \2', 'g'), '([0-9])([a-z])', '\1 \2', 'g');
  for i in 1 .. array_length(w, 1) loop
    n := regexp_replace(regexp_replace(n, '\mdouble\s+' || w[i] || '\M', repeat(d[i], 2), 'g'), '\mtriple\s+' || w[i] || '\M', repeat(d[i], 3), 'g');
  end loop;
  n := regexp_replace(regexp_replace(n, '\mdouble\s+([0-9])\M', '\1\1', 'g'), '\mtriple\s+([0-9])\M', '\1\1\1', 'g');
  for i in 1 .. array_length(w, 1) loop if w[i] <> 'oh' then n := regexp_replace(n, '\m' || w[i] || '\M', d[i], 'g'); end if; end loop;
  return n;
end $$;

-- Digit runs of normalised text (groups of digits joined by spaces, dots, brackets, slashes, plus, commas or hyphens).
create function coach_private.digit_runs(n text) returns setof text[] language sql immutable set search_path = '' as $$
  select array_remove(regexp_split_to_array(x[1], '[^0-9]+'), '') from regexp_matches(n, '([0-9]+(?:[[:space:].()/+,-]+[0-9]+)*)', 'g') x
$$;

-- 3. Word separators for names: ONE explicit code-point list (SEPARATOR_RANGES in validate.ts), not [[:alpha:]] (Postgres counts the
--    Devanagari virama as punctuation; JavaScript counts it as a mark). Roster name parts: folded, lower case, split on it, 2+ characters (V4 CP-05).
create function coach_private.name_separators() returns text language sql immutable set search_path = '' as $$
  select U&'\0009-\000D\0020-\0040\005B-\0060\007B-\007E\00A0-\00BF\0964-\0965\2000-\206F\20A0-\20CF\2100-\214F\2190-\2BFF\3000-\303F\+01F000-\+01FAFF'::text
$$;
create function coach_private.roster_tokens(names text[]) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(distinct p), '{}') from unnest(coalesce(names, '{}')) nm, regexp_split_to_table(coach_private.name_key(nm), '[' || coach_private.name_separators() || ']+') p where char_length(p) >= 2
$$;
-- SELF-CHECK (generated by src/coachpage/sqlSeal.mjs; re-run it after any edit of this file)
do $chk$ begin
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.lookalike_supplement(text)'::regprocedure) is distinct from '2a29428e59451f296d65ca207fb154b2' then
    raise exception '202612141826_coach_page_snapshot_a: body of coach_private.lookalike_supplement differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.strip_marks(text)'::regprocedure) is distinct from '17d551e699a07a325052c80a141bdfb5' then
    raise exception '202612141826_coach_page_snapshot_a: body of coach_private.strip_marks differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.fold_text(text)'::regprocedure) is distinct from 'f7af5af1f246d1c195237cd308155723' then
    raise exception '202612141826_coach_page_snapshot_a: body of coach_private.fold_text differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.conf_round(text)'::regprocedure) is distinct from '2f25ce78415bafe35b9aefb6a5655052' then
    raise exception '202612141826_coach_page_snapshot_a: body of coach_private.conf_round differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.name_key(text)'::regprocedure) is distinct from '38737140a2e8287918ca75f5f5f8136a' then
    raise exception '202612141826_coach_page_snapshot_a: body of coach_private.name_key differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.normalise_public_text(text)'::regprocedure) is distinct from '367dadf3dace7d419c6edf584a36ab21' then
    raise exception '202612141826_coach_page_snapshot_a: body of coach_private.normalise_public_text differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.digit_runs(text)'::regprocedure) is distinct from '40ec9be8612aa46f23cb8de7113b80f4' then
    raise exception '202612141826_coach_page_snapshot_a: body of coach_private.digit_runs differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.name_separators()'::regprocedure) is distinct from '5f0b840986dd758db72bbf4d20a7e556' then
    raise exception '202612141826_coach_page_snapshot_a: body of coach_private.name_separators differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.roster_tokens(text[])'::regprocedure) is distinct from '341cff6dd1d5ad494431082eb4703c89' then
    raise exception '202612141826_coach_page_snapshot_a: body of coach_private.roster_tokens differs from the reviewed file (transcription error); nothing applied';
  end if;
end $chk$;
commit;
