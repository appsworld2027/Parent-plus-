// Backlog C5: supabase/candidates/202612254410_v6_fewer_patterns.sql on a DISPOSABLE in-memory database. The check of public texts reads far fewer patterns and answers the same. V6-R-26, AGENTS.md A8. Fictional names only.
// The long comparison, on PostgreSQL 16: testing/v6/p328/same-answers.mts.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ASK_CASES } from './names-ask-cases';
import { STILL_A_CHILD } from './names-question-cases';
import { EVERYDAY } from './names-tester-cases';
import { namesDatabase } from './support/namesDatabase';
import { ALLOWED, BLOCKED, PROTOTYPE_ALLOW, PROTOTYPE_BLOCK, ROSTER, SPLIT_ACROSS_FIELDS, mixedCorpus } from './v4plus/coachpage-cases';
const sql = readFileSync('supabase/candidates/202612254410_v6_fewer_patterns.sql', 'utf8');
const TEXTS = [...new Set([...BLOCKED.map(b => b[0]), ...PROTOTYPE_BLOCK, ...PROTOTYPE_ALLOW, ...ALLOWED, ...mixedCorpus().slice(0, 150), ...ASK_CASES.map(c => c[0]), ...Object.values(EVERYDAY).flat().slice(0, 60), ...STILL_A_CHILD, '', ' ', '\u200b', 'double one double nine five triple 0', 'nine eight seven six five four', 'meera at studio dot com', 'one two three four five six', 'K a b i r sang'])];
const LISTS = [[], ROSTER, ['रिया दास', 'Will Roy', "O'Neil", 'C++ (new)', 'x.y', 'Zoë']];
const PAGES = [null, {}, { about: null }, { about: '', area: ' ' }, SPLIT_ACROSS_FIELDS, { a: 'Clay, 98765', b: '43210', c: 'Kabir', d: 'near the temple', e: 'top rated' }, { a: 'Kabir', b: 'रिया' }, { a: '98765', b: '98765 43210' }, { 'programmes.0.name': 'K a b i r', slug: 'riya-das' }];
let db: PGlite, before: unknown, after: unknown, slow = 0, quick = 0;
const one = async <T,>(q: string, p: unknown[] = []) => Object.values((await db.query<Record<string, unknown>>(q, p)).rows[0] ?? {})[0] as T;
const answers = async () => ({
  texts: await one(`select jsonb_agg(jsonb_build_array(coach_private.public_text_error(t, coach_private.roster_tokens(r)), coach_private.normalise_public_text(lower(t)), coach_private.fold_text(t), coach_private.name_key(t), coach_private.name_tidy(t), coach_private.name_words(t), coach_private.name_words(t, true)) order by l, i)
    from jsonb_array_elements_text($1::jsonb) with ordinality u(t, i), (select l, array(select jsonb_array_elements_text(x)) r from jsonb_array_elements($2::jsonb) with ordinality v(x, l)) v where i % 3 = l - 1`, [JSON.stringify(TEXTS), JSON.stringify(LISTS)]),
  pages: await one(`select jsonb_agg(jsonb_build_array(coach_private.page_field_errors(p, coach_private.roster_tokens(r)), coach_private.faq_field_errors(p, coach_private.roster_tokens(r)), coach_private.page_field_errors(p, null)) order by l, i)
    from (select i, case when jsonb_typeof(x) = 'null' then null else x end p from jsonb_array_elements($1::jsonb) with ordinality u(x, i)) u, (select l, array(select jsonb_array_elements_text(x)) r from jsonb_array_elements($2::jsonb) with ordinality v(x, l)) v`, [JSON.stringify(PAGES), JSON.stringify(LISTS)]),
});
const speed = async () => { const q = `select count(coach_private.public_text_error('We draw animals and houses, week ' || g || '. Bring paper.', coach_private.roster_tokens('{Mira Sen}'))) from generate_series(1, 60) g`; await db.query(q); const at = performance.now(); await db.query(q); return performance.now() - at; };
beforeAll(async () => {
  ({ db } = await namesDatabase(['202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', '202612251000_v6_names_ask', '202612252300_v6_names_joined'])); before = await answers(); slow = await speed();
  await db.exec(sql); await db.exec(sql); after = await answers(); quick = await speed();
}, 240_000);
afterAll(async () => { await db?.close(); });

it('every answer is the same as before: texts, whole pages, the steps in between', () => { expect(after).toEqual(before); });
it('a text with one child on the list takes less than a third of the time', () => { expect(quick).toBeLessThan(slow / 3); });

describe('no part of the two grouped patterns is lost', () => {
  const kind = (t: string) => one<string | null>(`select coach_private.public_text_error($1, '{}')->>'kind'`, [t]);
  const body = sql.slice(sql.indexOf('function coach_private.public_text_kind('), sql.indexOf('function coach_private.public_text_child(')), parts = [...body.matchAll(/'(\|?)\(\?:((?:[^']|'')*)\)'(?=\n|\))/g)].map(m => ({ all: m[0], first: !m[1] }));
  // For each part, in its order, a text that only this part catches.
  const CONTACT = ['me @ home', 'find us on insta', 'we are on signal', 'our discord', 'snap me_', 'ask mira_s', 'see www. ours', 'a b c d', 'studio dot com'], ADDRESS = ['near the temple', 'mandir ke paas', 'come to 12/4', 'come to # 4', 'plot a-12', '12th cross', 'sector 4', 'lane no 5', 'block c', '12 long blue marg', 'pin 560001', 'pin 560 001'];
  it('there are nine and twelve of them', () => { expect(parts.length).toBe(CONTACT.length + ADDRESS.length); expect(parts.flatMap((p, i) => (p.first ? [i] : []))).toEqual([0, 9]); });
  it.each([...CONTACT.map((t, i) => [t, 'contact', i] as const), ...ADDRESS.map((t, i) => [t, 'address', 9 + i] as const)])('%s: %s', async (text, want, i) => {
    expect(await kind(text)).toBe(want); await db.exec('begin');
    try { await db.exec(`create or replace ${body.slice(0, body.lastIndexOf('$f$;') + 4).replace(parts[i].all, `'${parts[i].first ? '' : '|'}(?:\\y\\Y)'`)}`); expect(await kind(text)).not.toBe(want); } finally { await db.exec('rollback'); }
  });
  it('the road with its capitals', async () => { expect(await kind('Come to Rose Lane')).toBe('address'); expect(await kind('come to rose lane')).toBeNull(); expect(await kind('Swim Lane one')).toBeNull(); });
});
describe('how it is put in', () => {
  it('nobody from outside may call the new functions', async () => { expect(await one(`select count(*)::int from pg_proc p, unnest(array['anon','authenticated','service_role']) r where p.pronamespace = 'coach_private'::regnamespace and p.proname in ('public_text_kind','public_text_child','public_text_kinds','named_text_errors') and has_function_privilege(r, p.oid, 'execute')`)).toBe(0); });
  it.each(['name_key(t text) returns text', 'public_text_error(t text, tokens text[]) returns jsonb'])('it stops itself on another version of %s, and changes nothing', async f => {
    await db.exec('begin'); try { await db.exec(`create or replace function coach_private.${f} language sql immutable set search_path = '' as $$ select null::${f.split(' returns ')[1]} $$; savepoint s`); await expect(db.exec(sql)).rejects.toThrow(/Nothing applied/); } finally { await db.exec('rollback'); }
  });
  it('and when the tables of letters are others', async () => {
    await db.exec('begin'); try { await db.exec(`create or replace function coach_private.conf_round(t text) returns text language sql immutable set search_path = '' as $$ select replace(t, 'l', 'i') $$; savepoint s;`); await db.exec(readBack()); await expect(db.exec(sql)).rejects.toThrow(/tables of letters/); } finally { await db.exec('rollback'); }
  });
});
/** name_key as it was before, from the file that made it: the way back. */
function readBack() { const f = readFileSync('supabase/candidates/202612141826_coach_page_snapshot_a.sql', 'utf8'), at = f.indexOf('create function coach_private.name_key('); return f.slice(at, f.indexOf('$$;', at) + 3).replace('create function', 'create or replace function'); }
