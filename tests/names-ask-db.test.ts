// Certain is refused, a look-alike goes only with the coach's own answer: supabase/candidates/202612251000_v6_names_ask.sql on a DISPOSABLE in-memory database. Fictional names only.
// V6-R-24, V6-R-26, V6-R-27, AGENTS.md A8, QA-DEF-13580 to 13583. NAMES_ASK_RED=1 runs it without that file, to show what the database answers today. MIXES=5000 for the long run.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { EVERYDAY_ENGLISH, FIRST_FROM, FIRST_TO, ORDINARY, ROUGH_FROM, ROUGH_TO, SOUNDS_FROM, SOUNDS_TO, SOUTHERN, URDU_FROM, URDU_TO, classNameForFamilies, canon, mayNameAChild, namesAChild, NOT_ACROSS, namesIn, soundOf, type ChildName } from '../src/shared/childNames';
import { CASES, LEFT_CASES } from './child-names-cases';
import { ASK_CASES } from './names-ask-cases';
import { COMMON, NEAR_OWN, NOT_NEAR, NOT_WORLD, PAIRS, SCRIPT_CASES, SPELLINGS, WORLD } from './names-scripts-cases';
import { EVERYDAY, EVERYDAY_NAMES, LISTED, MIXED, NEW, TWO } from './names-tester-cases';
import { academy, link, mira, namesDatabase, owner, parent, shown } from './support/namesDatabase';
import { readFileSync } from 'node:fs';
import { ENGLISH_NAMES } from '../src/shared/englishNames';

const FILE = '202612251000_v6_names_ask', /** Other spellings (QA-DEF-13722, 13737). NAMES_SPELT_RED=1 runs without it. */ SPELT = process.env.NAMES_SPELT_RED === '1' ? [] : ['202612252300_v6_names_joined', '202612252300_v6_names_joined', '202612253300_v6_names_answer_stands'], RED = process.env.NAMES_ASK_RED === '1', id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
let db: PGlite, key = 5000;
beforeAll(async () => { ({ db } = await namesDatabase(['202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', ...(RED ? [] : [FILE, FILE, ...SPELT])])); /* twice: re-runnable */ }, 240_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const one = async <T = any>(q: string, p: unknown[] = []) => Object.values((await db.query<Record<string, unknown>>(q, p)).rows[0] ?? {})[0] as T;
const fails = async (q: string, p: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(q, p); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; } };
const kid = async (name: string, gone = false) => { const k = id(key++); await db.exec('reset role'); await db.query(`insert into public.students(id,academy_id,name,archived_at) values ($1,$2,$3,${gone ? 'now()' : 'null'})`, [k, academy, name]); return k; };
const marked = (names: readonly ChildName[]) => names.map(n => (typeof n === 'string' ? n : `${n.left ? '\u0002' : ''}${n.name}`));
const check = async (list: { text: string; names: ChildName[]; own: string | null }[]) => (await db.query<{ certain: boolean; ask: string[] }>(`select n.certain, n.ask from jsonb_array_elements($1::jsonb) with ordinality u(x,i), coach_private.name_check(x->>'text', array(select jsonb_array_elements_text(x->'names')), case when x->>'own' is null then '{}' else array[x->>'own'] end) n order by i`, [JSON.stringify(list.map(l => ({ ...l, names: marked(l.names) })))])).rows;
const sameAsApp = async (list: { text: string; names: ChildName[]; own: string | null }[]) => { const sql = await check(list); return list.flatMap((l, i) => { const { word: _, ...app } = namesIn(l.text, l.names, l.own); return JSON.stringify(app) === JSON.stringify(sql[i]) ? [] : [JSON.stringify({ ...l, app, sql: sql[i] })]; }); };

describe('one rule in the app and in the database', () => {
  it('every case, in both', async () => {
    const list = ASK_CASES.map(([text, names, own]) => ({ text, names: names.map((n): ChildName => (n[0] === '*' ? { name: n.slice(1), left: true } : n)), own }));
    expect((await check(list)).map((r, i) => [list[i].text, r.certain ? 'named' : r.ask])).toEqual(ASK_CASES.map(c => [c[0], c[3]]));
  });
  it('the list in one script, the message in another, in both', async () => {
    const list = SCRIPT_CASES.map(([text, names, own]) => ({ text, names, own })); expect((await check(list)).map((r, i) => [list[i].text, r.certain, r.ask])).toEqual(SCRIPT_CASES.map(c => [c[0], false, c[3]]));
    expect(await sameAsApp(PAIRS.flatMap(([latin, own]) => [{ text: own, names: [latin], own: null }, { text: latin, names: [own], own: null }]))).toEqual([]);
    expect(await sameAsApp(NEAR_OWN.map(([text, names, own]) => ({ text, names, own })))).toEqual([]);
    expect(await sameAsApp([...NOT_NEAR, ...NOT_WORLD].map(([text, name]) => ({ text, names: [name], own: null })))).toEqual([]);
    const names = EVERYDAY_NAMES.English.split(','); expect(await sameAsApp(Object.values(EVERYDAY).flat().map(text => ({ text, names, own: null })))).toEqual([]);
  });
  // In parts: some 2,700 checks, each a call of the whole rule.
  const spelt = [...new Map([...COMMON, ...SPELLINGS, ...WORLD].map(p => [p.join(' '), p])).values()], size = Math.ceil(spelt.length / 6);
  it.each([0, 1, 2, 3, 4, 5])('the spellings of common, Christian, Muslim and Sikh names, both ways, part %i', async n => {
    expect(await sameAsApp(spelt.slice(n * size, (n + 1) * size).flatMap(([a, b]) => [{ text: `${b} ने गाया`, names: [a], own: null }, { text: `${a} sang`, names: [b], own: null }]))).toEqual([]);
  });
  it('the whole earlier corpus: the same two answers', async () => { expect(await sameAsApp([...CASES.map(([text, names, own]) => ({ text, names: names as ChildName[], own })), ...LEFT_CASES.map(([text, names]) => ({ text, names: names.map(name => ({ name, left: true })), own: null }))])).toEqual([]); });
  it('the tester’s cases and 100 everyday sentences (P280): the same two answers, and none of the names goes unasked', async () => {
    const names = [NEW, MIXED, LISTED, TWO].flat().map(([child, text, , own]) => ({ text, names: own ? [child, own] : [child], own: own ?? null })), said = Object.entries(EVERYDAY).flatMap(([l, list]) => list.map(text => ({ text, names: EVERYDAY_NAMES[l].split(','), own: null })));
    expect(await sameAsApp([...names, ...said])).toEqual([]); expect(names.filter(l => !mayNameAChild(l.text, l.names, l.own))).toEqual([]);
  });
  it('how a word sounds, and the two strings behind it', async () => {
    const words = ['meera', 'lakshmi', 'laxmi', 'oommen', 'zoey', 'अदिति', 'सृष्टि', 'கார்த்திக்', 'செல்வத்தின்', 'অঙ্কিতা', 'অংকিতা', 'ਜ਼ੋਇਆ', 'ਬੁੱਧ', 'ಕಾರ್ತಿಕಾ', 'അരുണ്', 'కృష్ణ', 'ৰবি', 'ઋષિ', 'ଅର୍ପିତା', 'زویا'];
    const sql = (await db.query<{ s: string }>('select coach_private.name_sound(w) s from unnest($1::text[]) with ordinality u(w,i) order by i', [words])).rows.map(r => r.s); expect(sql).toEqual(words.map(soundOf));
    const file = readFileSync(`supabase/candidates/${FILE}.sql`, 'utf8'); expect(file).toContain(`$from$${SOUNDS_FROM}$from$`); expect(file).toContain(`$to$${SOUNDS_TO}$to$`); for (const [a, b] of [[SOUNDS_FROM, SOUNDS_TO], [ROUGH_FROM, ROUGH_TO], [FIRST_FROM, FIRST_TO], [URDU_FROM, URDU_TO]]) { expect([...a].length).toBe([...b].length); expect(file).toContain(`$${a}$`); expect(file).toContain(`$${b}$`); }
    if (SPELT.length) { const forms = await one<string>(`select prosrc from pg_proc where proname = 'name_forms'`); expect(await one('select coach_private.name_english_list()')).toBe(`|${ENGLISH_NAMES.map(r => r.split(' ').map(w => canon(w.normalize('NFC').toLowerCase())).join(' ')).join('|')}|`); expect(forms).toContain(`string_to_array('${SOUTHERN.join(' ')}', ' ')`); expect(forms).toContain(`'{${NOT_ACROSS.join(',')}}'::text[]`);
      // The index of how those names begin: every name is found in the table, and never lost because its spelling begins with another sound.
      expect((await db.query<{ n: string }>(`select r.n from unnest($1::text[]) x, lateral (select split_part(x, ' ', 1) n, (string_to_array(x, ' '))[2:] o) r where coalesce(cardinality(coach_private.name_english(r.n)), 0) <> cardinality(r.o) or exists (select 1 from unnest(coach_private.name_english(r.n)) w where not coach_private.name_first(left(r.n, 3)) @> coach_private.name_first(left(w, 3)))`, [ENGLISH_NAMES])).rows).toEqual([]); }
    expect(await one('select coach_private.ordinary_words()')).toEqual(ORDINARY); expect(await one('select coach_private.everyday_english()')).toEqual(EVERYDAY_ENGLISH);
  });
  it('random mixes of names, scripts, endings and marks', async () => {
    let state = Number(process.env.SEED ?? 11); const rnd = () => { state = (state + 0x6D2B79F5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; }, pick = <T>(a: readonly T[]) => a[rnd() % a.length];
    const names = ['Rohan', 'Mira', 'Meera', 'Kiara Sen', 'Dev', 'Om', 'Tanvi Das', 'Yashraj', 'Sai Ram', 'Anu', 'Goodwin', 'Will', 'Zoë', 'Lakshmi', 'यशराज', 'यश', 'रोहन', 'मीरा', 'अनु', 'अनुज', 'ईशा', 'ईशान', 'सीता', 'கார்த்திக்', 'கார்த்திகா', 'செல்வம்', 'அருண்', 'അരുൺ', 'അരുണ', 'అరుణ్', 'అరుణ', 'ಕಾರ್ತಿಕ್', 'ಕಾರ್ತಿಕಾ', 'অঙ্কিতা', 'অনু', 'અનુ', 'રિયા', 'ਜੋਇਆ', 'زویا', 'علی', '王小明', 'דוד', 'Mira Joshi', 'राज वर्मा', 'S. Anand',
      // names that begin alike, in three scripts (P266)
      'Arun', 'Aruna', 'अरुण', 'अरुणा', 'அருணா', 'Riya', 'Riyan', 'રિયાન', 'रिया', 'Isha', 'Ishan', 'Eeshan', 'Dev', 'Devansh', 'देवांश', 'Priya', 'பிரியா', 'কৃষ্ণা', 'Krishna', 'Neha Das', 'જય', 'জয়', 'કનો',
      // of the table of English names, and two of one name's spellings (QA-DEF-13739, 13722)
      'John', 'Grace Sen', 'Mohammed', 'Mary', 'जॉन', 'ജോൺ', 'ஜான்', 'মেরি', 'Balwinder', 'ਬਲਵਿੰਦਰ', 'Ria', 'Namrata', 'नम्रता'];
    // one child written two ways, and two children of one family: each a name of its own (P266)
    const families = ['Riya Das\u0003रिया दास', 'Justin\u0003जस्टिन', 'Mira Joshi\u0003Dev Rohan', 'रोहन वर्मा\u0003Rohan Varma\u0003Neha Das', 'Isha\u0003Kabir'];
    const bits = [...names, 'રિયાને', 'अरुणाला', 'ईशानने', 'કનાએ', 'दास', 'दस', 'rays', 'Friday', 'जीतने', 'ने', 'ला', 'bhai', 'la', 'साठी', 'அவர்', 'க்கு', 'യുടെ', 'కు', 'ಗೆ', 'অনে', 'અને', 'এ', 'نے', 'यश राज', 'yash raj', 'develop', 'send', 'good', 'win', 'run', 'a', 'and', 'அன்பு', 'धन्यवाद', 'रविवार', '7', 'Meeraa', 'Laxmi', 'रोहनने', 'मीराला', 'তানভি', 'ரோஹன்', 'روہن', 'زویانے', 'രോഹന്റെ', 'TeamRohan', '#', 'श्रीरोहन', 'said', 'rohan', 'அருணா', 'కార్తీక', '‍', '\u0301'], ends = ['', '', ' ', ' ', ' ', ', ', '. ', '-', '’s ', '\n', '।'];
    const list = Array.from({ length: Number(process.env.MIXES ?? 700) }, () => ({ text: Array.from({ length: 1 + (rnd() % 6) }, () => pick(bits) + pick(ends)).join(''), names: [pick(names), pick(names), pick(names)].map((name): ChildName => (rnd() % 4 === 0 ? { name, left: true } : name)), own: pick([null, null, ...names, ...families]) }));
    expect((await sameAsApp(list)).slice(0, 8)).toEqual([]);
    // Whatever the rule of 1998 heard is refused or asked. One thing is not: another last vowel in a name of three letters (அனு, அனைவரும், "everyone"), QA-DEF-13583.
    expect(list.filter(l => !l.own && !l.names.some(n => /^(?:अनु|অনু|અનુ|Anu)$/.test(typeof n === 'string' ? n : n.name)) && namesAChild(l.text, l.names, l.own) && !mayNameAChild(l.text, l.names, l.own))).toEqual([]);
  });
  it('a family with two children: neither is another child, and a third one is', async () => {
    const ask = async (said: string) => (await db.query<{ certain: boolean; ask: string[] }>(`select certain, ask from coach_private.name_check($1, $2::text[], $3::text[])`, [said, ['Rohan', 'अनुज'], ['Mira', 'Ria']])).rows[0];
    expect(await ask('Mira did well, and Ria can come')).toEqual({ certain: false, ask: [] }); expect(await ask('Ria ran with Rohan')).toEqual({ certain: true, ask: [] }); expect(await ask('Ria ran with Rohanbhai')).toEqual({ certain: false, ask: ['Rohanbhai'] });
  });
});

/** `to`: whom the text goes to; a class message, the academy. */
const answer = (said: string, words: string[], to: string | null = academy) => fails('select public.v6_ordinary_words($1,$2,$3::text[])', [to, said, words]);
const ASKS = /^P0409 .*may be a child's name/;
describe('the doors: nothing goes with a look-alike the coach has not answered for', () => {
  const say = (text: string) => fails('select public.post_batch_announcement($1,$2)', [shown, text]);
  it('a class message: refused, then sent with the answer for exactly this text', async () => {
    await kid('Dev'); await as(owner); const text = 'Good devotion today';
    const r = await say(text); expect(r).toMatch(ASKS); expect(r).not.toMatch(/dev/i);
    expect(await answer(text, ['devotion'])).toBe(''); expect(await say(text)).toBe(''); expect(await say('Very good devotion today')).toMatch(ASKS);
  });
  it('an answer for one word is none for another, and a name itself never goes', async () => {
    await kid('Dev'); await kid('Rohan'); await as(owner); const both = 'Devotion of Rohanbhai';
    await answer(both, ['Devotion']); expect(await say(both)).toMatch(ASKS); await answer(both, ['devotion', 'rohanbhai']); expect(await say(both)).toBe('');
    await answer('Dev ran', ['Dev']); expect(await say('Dev ran')).toMatch(/^22023 .*cannot name a child/); await answer('Rohanने गाया', ['Rohan', 'ने']); expect(await say('Rohanने गाया')).toMatch(/^22023 /);
  });
  it('another person’s answer, and one of a while ago, do not count', async () => {
    await kid('Dev'); const text = 'Good devotion today'; await as(parent); expect(await answer(text, ['devotion'])).toBe(''); await as(owner); expect(await say(text)).toMatch(ASKS);
    await answer(text, ['devotion']); await db.exec(`reset role; update coach_private.name_answers set answered_at = now() - interval '11 minutes'`); await as(owner); expect(await say(text)).toMatch(ASKS);
  });
  it('a note and its feedback, for one child and for the class', async () => {
    await kid('கார்த்திகா'); await kid('Dev'); const save = (o: string, text: string, kind = 'student') => fails(`select public.save_observation($1,$2,0,$3,null,$4,array[$5]::uuid[],$6,'recorded')`, [academy, o, shown, kind, mira, text]), queue = (o: string) => fails('select public.queue_parent_feedback($1,$2,1,$2,array[$3]::uuid[],$4::uuid[])', [academy, o, mira, []]);
    await as(owner); for (const kind of ['student', 'batch']) { const o = id(key++), text = `Good devotion, ${kind}`; expect(await save(o, text, kind)).toMatch(ASKS); await answer(text, ['devotion'], kind === 'batch' ? academy : mira); expect(await save(o, text, kind)).toBe(''); expect(await queue(o)).toBe(''); }
    // Saved with an answer by one person, sent by another: the sender answers too.
    const o = id(key++), text = 'More devotion'; await answer(text, ['devotion'], mira); await save(o, text); await db.exec('reset role; delete from coach_private.name_answers'); await as(owner); expect(await queue(o)).toMatch(ASKS);
  });
  it('the private conversation: the server says which words of the coach’s own text to ask about', async () => {
    await kid('Rohan'); await as(owner); const text = 'Mira danced with Rohanbhai', send = (t: string) => fails('select public.send_family_message($1,$2)', [link, t]);
    const r = await send(text); expect(r).toMatch(/^P0409 This message names another child/); expect(r).not.toMatch(/rohan/i); expect(await one('select public.v6_message_words_to_ask($1,$2)', [link, text])).toEqual(['Rohanbhai']);
    await answer(text, ['Rohanbhai']); expect(await send(text)).toMatch(/^P0409/); await answer(text, ['Rohanbhai'], link); expect(await send(text)).toBe(''); expect(await send('Mira danced with Rohan')).toMatch(/^22023 This message names another child/); expect(await one('select public.v6_message_words_to_ask($1,$2)', [link, 'Mira danced'])).toEqual([]);
    await as(parent); expect(await fails('select public.v6_message_words_to_ask($1,$2)', [link, text])).toMatch(/^42501/); expect(await send('Rohanbhai is a friend')).toBe('');
  });
  it('for a class or a child in it, the server says which word; not for a class or a child the caller may not write to', async () => {
    const dev = await kid('Dev'); await as(owner); const ask = (child: string | null, text: string) => one('select public.v6_words_to_ask($1,$2,$3)', [shown, child, text]);
    expect(await ask(null, 'Good devotion, Mira')).toEqual([]); expect(await ask(null, 'Good devotion')).toEqual(['devotion']); expect(await ask(mira, 'Mira made a good devotion')).toEqual(['devotion']);
    expect(await fails('select public.v6_words_to_ask($1,$2,$3)', [shown, dev, 'x'])).toMatch(/^42501/); await as(parent); expect(await fails('select public.v6_words_to_ask($1,null,$2)', [shown, 'x'])).toMatch(/^42501/); await as(null); expect(await fails('select public.v6_words_to_ask($1,null,$2)', [shown, 'x'])).toMatch(/^42501/);
  });
  it('an answer for one family is none for another, nor for the class (P266)', async () => {
    const meera = await kid('Meera'), save = (child: string, text: string) => fails(`select public.save_observation($1,$2,0,$3,null,'student',array[$4]::uuid[],$5,'recorded')`, [academy, id(key++), shown, child, text]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01')`, [academy, meera, shown]);
    await as(owner); const text = 'Meeraji made a lovely bowl today'; expect(await save(meera, text)).toBe(''); expect(await save(mira, text)).toMatch(ASKS); await answer(text, ['Meeraji'], meera); expect(await save(mira, text)).toMatch(ASKS); expect(await say(text)).toMatch(ASKS); await answer(text, ['Meeraji'], mira); expect(await save(mira, text)).toBe(''); expect(await say(text)).toMatch(ASKS);
  });
  it('an invited coach learns little: short texts, five words, thirty calls in ten minutes (P266, P280)', async () => {
    for (const n of ['Zubin', 'Kabir', 'Rohan', 'Tanvi', 'Zarina', 'Farhan']) await kid(n); await as(owner); await db.query(`select public.grant_staff_role($1,'p@example.test','coach',array[$2]::uuid[])`, [academy, shown]);
    const ask = (text: string) => fails('select public.v6_words_to_ask($1,null,$2)', [shown, text]), six = 'Zubinx Kabirx Rohanx Tanvix Zarinax Farhanx'; expect(await one<string[]>('select public.v6_words_to_ask($1,null,$2)', [shown, six])).toHaveLength(6);
    await as(parent); expect(await one('select public.v6_words_to_ask($1,null,$2)', [shown, 'Zubinx ran'])).toEqual(['Zubinx']); expect(await one('select public.v6_words_to_ask($1,null,$2)', [shown, six])).toBeNull(); expect(await ask('a '.repeat(600))).toMatch(/^22023 Too many words/);
    for (let i = 0; i < 28; i++) await ask('We ran'); expect(await ask('We ran')).toMatch(/^22023 Too many questions/);
  });
  it('what a family reads as a class name: a look-alike counts as a name', async () => {
    await kid('Rohan'); await kid('यशराज'); for (const title of ['Rohanbhai batch', 'Rohanचा वर्ग', 'यश राज वर्ग', 'Weekend batch']) expect((await one<string>('select coach_private.class_name_for_families($1,$2)', [academy, title])).toLowerCase()).toBe(classNameForFamilies(title, ['Rohan', 'यशराज', 'Mira']).toLowerCase());
  });
  it('what is kept: no text, no word, no name; nobody reads it, and a guest cannot answer', async () => {
    await as(owner); await answer('Good devotion', ['devotion']); await db.exec('reset role'); expect(JSON.stringify((await db.query('select * from coach_private.name_answers')).rows)).not.toMatch(/develop|good/i);
    for (const u of [null, owner]) { await as(u); for (const q of ['select * from coach_private.name_answers', 'select * from coach_private.name_questions', `select coach_private.name_check('a','{b}')`, `select coach_private.names_at('a','{b}',null,1)`, `select coach_private.message_children('${link}')`, `select coach_private.message_words('${link}','x')`, `select coach_private.name_sound('a')`, `select coach_private.name_near('{a}','{b}')`, `select coach_private.name_rough('a','bare')`, `select * from coach_private.name_forms('a',true)`, `select coach_private.assert_names('a','{b}','{}','a',null,'x','y')`]) expect(await fails(q)).toMatch(/^42501/); }
    await as(null); expect(await answer('x', ['x'])).toMatch(/^42501/); await as(owner); expect(await answer('x', [])).toMatch(/^22023/); expect(await answer('x', ['x'], null)).toMatch(/^22023/); expect(await answer('', ['x'])).toMatch(/^22023/); expect(await answer('x', Array(201).fill('x'))).toMatch(/^22023/);
  });
});
it('name_check carries both settings: without nested loops alone a real Postgres compiles the plan at every call, 10 seconds for a short message (P266, P280)', async () => {
  // PGlite has no JIT, so no time measured here can show it.
  expect((await one<string[]>(`select proconfig from pg_proc where oid = 'coach_private.name_check(text,text[],text[])'::regprocedure`)).sort()).toEqual(['enable_nestloop=off', 'jit=off', 'search_path=""']);
});
it('4,000 letters beside 400 children: not slower from the sixth call of a connection on, when Postgres keeps one plan (P266)', async () => {
  await db.exec('reset role'); const last = ['Das', 'Shah', 'Rao', 'Patil', 'Sen', 'Iyer', 'Khan'], names = Array.from({ length: 400 }, (_, i) => `${COMMON[i % COMMON.length][0]} ${last[i % 7]}`), said = `${EVERYDAY.English.join('. ')} `.repeat(20).slice(0, 3990);
  for (let n = 0; n < 5; n++) await one('select ask from coach_private.name_check($1, $2)', ['We sang रोहन', names]);
  const from = performance.now(); await one('select ask from coach_private.name_check($1, $2)', [said, names]); expect(performance.now() - from).toBeLessThan(8000);
});
it('500 children and a message of 1,000 letters are judged well inside the 8 seconds a call may take', async () => {
  const kids = Array.from({ length: 500 }, (_, i) => (i % 2 ? `${['Rohan', 'Mira', 'Kabir', 'Tanvi'][i % 4]}x${i} Surname${i}` : `${['कबीर', 'मीरा', 'सीता', 'हर्ष'][i % 4]}${'कखगघचछजझ'[i % 8]}`)), took: number[] = [];
  for (const said of ['We shaped small bowls and painted them with care today. '.repeat(18), 'आज हमने मिट्टी से छोटे कटोरे बनाए और रंग भरे '.repeat(20)]) for (const owns of [[], ['ओम', 'जय']]) { const at = Date.now(); await one('select (coach_private.name_check($1,$2::text[],$3::text[])).certain', [said, kids, owns]); took.push(Date.now() - at); }
  await db.exec('reset role; set session_replication_role = replica'); await db.query(`insert into public.students(academy_id,name) select $1, n from unnest($2::text[]) n`, [academy, kids]); await db.exec('set session_replication_role = origin'); const at = Date.now(); await db.query(`select coach_private.class_name_for_families($1, 'Weekend group ' || g) from generate_series(1,5) g`, [academy]); console.log('ms:', took, '5 class names:', Date.now() - at); expect(Math.max(...took)).toBeLessThan(4000);
});
