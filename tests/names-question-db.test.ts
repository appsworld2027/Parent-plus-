// QA-DEF-13540: the database lets the same questions go as the app, and stops the same sentences: supabase/candidates/202612254400_v6_question_openings.sql on a DISPOSABLE in-memory database. V6-R-26, AGENTS.md A8. Fictional names only.
// QUESTION_RED=1 runs it without that file, to show what the database answers today. MIXES=20000 for the long run.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { OPENING_WORD, namesAChild, namesIn, type ChildName } from '../src/shared/childNames';
import { CAN_AND_DO, OPENERS, ORDINARY_OPENINGS, STILL_A_CHILD } from './names-question-cases';
import { academy, mira, namesDatabase, owner, shown } from './support/namesDatabase';
const FILE = '202612254400_v6_question_openings', RED = process.env.QUESTION_RED === '1', NAMES = [...OPENERS, 'Rohan Roy'], sql = readFileSync(`supabase/candidates/${FILE}.sql`, 'utf8');
let db: PGlite, key = 9000;
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
beforeAll(async () => { ({ db } = await namesDatabase(['202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', '202612251000_v6_names_ask', '202612252300_v6_names_joined', '202612253300_v6_names_answer_stands', '202612253500_v6_names_shared', '202612253600_v6_own_name_endings', ...(RED ? [] : [FILE, FILE])])); }, 240_000);
afterAll(async () => { await db?.close(); });
type Row = { text: string; names: ChildName[]; own: string | null };
const marked = (names: readonly ChildName[]) => names.map(n => (typeof n === 'string' ? n : `${n.left ? '\u0002' : ''}${n.name}`));
const sameAsApp = async (list: Row[]) => {
  const said = (await db.query<{ certain: boolean; ask: string[]; named: boolean }>(`select n.certain, n.ask, coach_private.text_names_child(x->>'text', a.names, x->>'own') named from jsonb_array_elements($1::jsonb) with ordinality u(x,i), lateral (select array(select jsonb_array_elements_text(x->'names')) names) a,
    coach_private.name_check(x->>'text', a.names, case when x->>'own' is null then '{}' else array[x->>'own'] end) n order by i`, [JSON.stringify(list.map(l => ({ ...l, names: marked(l.names) })))])).rows;
  return list.flatMap((l, i) => { const { certain, ask } = namesIn(l.text, l.names, l.own), app = { certain, ask, named: namesAChild(l.text, l.names, l.own) }; return JSON.stringify(app) === JSON.stringify(said[i]) ? [] : [JSON.stringify({ ...l, app, sql: said[i] })]; });
};
const left = NAMES.map((name): ChildName => ({ name, left: true }));

describe('one rule in the app and in the database', () => {
  // One part for each list and each kind of child: together they are every case, and none comes near the time limit on a slow machine (#914, 27 Dec 2026: 60 seconds in one part).
  const HALF = <T,>(list: readonly T[]) => [list.filter((_, i) => i % 2 === 0), list.filter((_, i) => i % 2 === 1)];
  describe.each([['there', NAMES], ['who left', left]] as [string, ChildName[]][])('children %s', (_, names) => {
    it.each([...HALF(ORDINARY_OPENINGS).map((l, i) => [`ordinary questions go, ${i + 1} of 2`, l, false]), ...HALF(STILL_A_CHILD).map((l, i) => [`what names a child stays refused, ${i + 1} of 2`, l, true])] as [string, string[], boolean][])('%s', async (_what, list, refused) => {
      expect(list.length).toBeGreaterThan(0); expect(await sameAsApp(list.flatMap(text => [null, 'Mira'].map(own => ({ text, names, own }))))).toEqual([]);
      const said = (await db.query<{ certain: boolean }>('select n.certain from unnest($1::text[]) with ordinality u(t, i), lateral coach_private.name_check(t, $2::text[]) n order by i', [list, marked(names)])).rows;
      expect(list.filter((_t, i) => said[i].certain !== refused)).toEqual([]);
    });
  });
  it('Can and Do are names like any other', async () => { expect(await sameAsApp(CAN_AND_DO.map(text => ({ text, names: ['Can', 'Do'], own: null })))).toEqual([]); });
  it('the pattern is the same, letter for letter', () => {
    expect(sql).toContain(`'${OPENING_WORD.source.replace('[\\uD83C-\\uD83E][\\uDC00-\\uDFFF]', '[\\U0001F000-\\U0001FBFF]').replace('\\uD800-\\uDFFF', '\\U00010000-\\U0010FFFF').replaceAll("'", "''")}'`);
  });
  it.each([0, 1])('random sentences of openings, subjects, verbs and signs, half %s', async half => {
    let state = Number(process.env.SEED ?? 13540); const rnd = (n: number) => { state = (state + 0x6D2B79F5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }, pick = <T>(a: readonly T[]) => a[rnd(a.length)];
    const open = ['Will', 'May', 'Can', 'Do', 'will', 'WILL', 'May', 'Will', 'Wıll', 'Rohan', 'Wíll'], who = ['you', 'we', 'I', 'they', 'he', 'she', 'it', 'there', 'your child', 'the class', 'any of you', 'everyone', 'you all', 'your week', 'the new year', 'You', 'Will', 'the', ''], verb = ['bring', 'start', 'be', 'know', 'know if', 'let me know', 'come', 'was', 'played', 'help', 'practise', 'put', 'hit', 'aſk', 'taĸe', 'bringt', 'Be'],
      rest = ['crayons', 'at 5.30', 'sad', 'was', 'need', 'red', 'tired', 'if it is wet', 'whether', 'May', 'Will', 'today', 'éwas', '5.', 'Mr.', 'ok.', '5:30', ', paper', '(wax)', '—', 'so nicely', 'can you', ', okay', ', please', 'right', '2–3', 'and we', ', glue and ink', '\n', '🙏', '’s', '-', 'नीला', '\u200d'], end = ['?', '?', '?', '.', '!', '', '? ', '! 🙏 ', '\n', '. ', '?\n- ', '\n2. ', ' '];
    // Two of three are near a real question, one of three is anything.
    const near = () => `${pick(['', '', '', 'Thank you! ', 'We end at 5. ', 'Hi ', 'ok. ', 'Mr. ', '- ', '! 🙏 '])}${pick(['Will', 'May', 'Will', 'May', 'Can'])} ${pick([pick(who.slice(0, 14)), 'you', 'we', 'I'])} ${pick([pick(verb.slice(0, 14)), 'bring', 'start'])} ${pick(rest)} ${pick(['', 'today', 'at 5.30', 'crayons', pick(rest)])}${pick(end.slice(0, 7))}`;
    const list = Array.from({ length: Number(process.env.MIXES ?? 700) }, (): Row => ({ text: rnd(3) ? near() : Array.from({ length: 1 + rnd(3) }, () => `${pick(['', '', '', 'Hi ', 'S. ', 'ok ', '🙏 '])}${pick(open)}${pick([' ', ' ', ' ', '  ', ', ', '\n'])}${pick(who)} ${pick(verb)} ${Array.from({ length: rnd(4) }, () => pick(rest)).join(' ')}${pick(end)}`).join(''), names: [pick(OPENERS), pick(['May Lobo', 'Rohan', 'Will Roy', 'नील'])].map((name): ChildName => (rnd(3) === 0 ? { name, left: true } : name)), own: pick([null, null, 'Mira', 'Will Roy']) }));
    const mine = list.filter((_, i) => i % 2 === half), wrong: string[] = []; for (let i = 0; i < mine.length; i += 1000) wrong.push(...await sameAsApp(mine.slice(i, i + 1000))); expect(wrong.slice(0, 5)).toEqual([]);
    // Many of them hold an opening that is passed over, or this would show nothing.
    expect(list.filter(l => l.text.replace(OPENING_WORD, '') !== l.text).length).toBeGreaterThan(list.length / 20);
  });
});
describe('where coaches write', () => {
  const kid = async (name: string, gone: boolean) => { await db.exec('reset role'); await db.query(`insert into public.students(id,academy_id,name,archived_at) values ($1,$2,$3,${gone ? 'now()' : 'null'})`, [id(key++), academy, name]); };
  it.each([false, true])('a class message, a note and a class name; the children left: %s', async gone => {
    await db.exec('begin'); try {
      await kid('Will', gone); await kid('May', gone); await db.exec(`set request.jwt.claim.sub='${owner}'; set role authenticated;`);
      const told = async (text: string) => { await db.exec('savepoint s'); try { await db.query('select public.post_batch_announcement($1,$2)', [shown, text]); return ''; } catch (e) { await db.exec('rollback to savepoint s'); return (e as Error).message; } };
      expect(await told('Will you bring crayons? May we start at 5?')).toBe(''); expect(await told('Will was sad today')).toMatch(/cannot name a child/); expect(await told('Will you know was sad?')).toMatch(/cannot name a child/);
      await db.exec('reset role'); const note = async (text: string) => { await db.exec('savepoint s'); try { await db.query(`select coach_private.assert_note_names_no_other_child($1,'individual',$2::uuid[],$3)`, [academy, [mira], text]); return ''; } catch (e) { await db.exec('rollback to savepoint s'); return (e as Error).message; } };
      expect(await note('Mira drew well. Will you bring crayons?')).toBe(''); expect(await note('Mira drew well. Will ran.')).toMatch(/names another child/);
    } finally { await db.exec('rollback; reset role'); }
  });
  it('nobody from outside may call the new function', async () => { for (const role of ['anon', 'authenticated']) expect((await db.query<{ y: boolean }>(`select has_function_privilege($1, 'coach_private.name_openings(text)', 'execute') y`, [role])).rows[0].y).toBe(false); });
  it('it stops itself on any other version, and changes nothing', async () => {
    await db.exec('begin'); try { await db.exec(`create or replace function coach_private.name_readable(said text) returns text language sql immutable set search_path = '' as $$ select said $$`); await db.exec('savepoint s'); await expect(db.exec(sql)).rejects.toThrow(/Nothing applied/); await db.exec('rollback to savepoint s'); expect((await db.query<{ t: string }>(`select coach_private.name_readable('x') t`)).rows[0].t).toBe('x'); } finally { await db.exec('rollback'); }
  });
});
