// The coach's own spelling of a child's name in the database: supabase/candidates/202612252300_v6_names_joined.sql on a DISPOSABLE in-memory database. Fictional names only. OWN_SPELLING_RED=1 runs without it.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { LETTERS, fitsScript, scriptsOf, type Script } from '../src/shared/ownSpelling';
import { COMMON } from './names-scripts-cases';
import { readFileSync } from 'node:fs';
import { academy, link, mira, namesDatabase, owner, parent, shown } from './support/namesDatabase';

const FILE = '202612252300_v6_names_joined', RED = process.env.OWN_SPELLING_RED === '1', other = '00000000-0000-0000-0000-000000000003', id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`; let db: PGlite, key = 7000;
beforeAll(async () => {
  ({ db } = await namesDatabase(['202612070600_staff_coach_attendance_writes', '202612231950_v6_rename_student', '202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', '202612251000_v6_names_ask', ...(RED ? [] : [FILE, FILE])])); /* twice: re-runnable */
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'x@example.test',now(),false)`, [other]);
}, 240_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); }); afterEach(async () => { await db.exec('rollback; reset role'); });
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const one = async <T = any>(q: string, p: unknown[] = []) => Object.values((await db.query<Record<string, unknown>>(q, p)).rows[0] ?? {})[0] as T;
const fails = async (q: string, p: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(q, p); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; } };
const kid = async (name: string, inClass = false) => { const k = id(key++); await db.exec('reset role'); await db.query('insert into public.students(id,academy_id,name) values ($1,$2,$3)', [k, academy, name]); if (inClass) await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01')`, [academy, k, shown]); return k; };
const save = (k: string, was: string, script: string, written: string | null) => fails('select public.v6_save_child_spelling($1,$2,$3,$4)', [k, was, script, written]), load = () => one<{ scripts: string[]; said: { student: string; script: string; written: string | null }[] }>('select public.v6_child_spellings($1)', [academy]);
const say = (text: string) => fails('select public.post_batch_announcement($1,$2)', [shown, text]), note = (k: string, text: string) => fails(`select public.save_observation($1,$2,0,$3,null,'student',array[$4]::uuid[],$5,'recorded')`, [academy, id(key++), shown, k, text]);
const invited = async () => { await as(owner); await db.query(`select public.grant_staff_role($1,'p@example.test','coach',array[$2]::uuid[])`, [academy, shown]); };

describe('it counts like the typed name', () => {
  it('a class message with the spelling, also with an ending, is refused; without the answer it goes', async () => {
    const k = await kid('Justin Das'); await as(owner); expect(await say('आज जस्टिन ने गाया')).toBe(''); expect(await save(k, 'Justin Das', 'devanagari', 'जस्टिन')).toBe('');
    for (const t of ['कल जस्टिन ने गाया', 'जस्टिनने गायले']) { const r = await say(t); expect(r).toMatch(/^22023 .*cannot name a child/); expect(r).not.toMatch(/जस्टिन|Justin/); } expect(await say('कल सबने गाया')).toBe('');
  });
  it('in a note for that child it is theirs, for another it is refused; so in the private conversation', async () => {
    const k = await kid('Justin', true); await as(owner); await save(k, 'Justin', 'devanagari', 'जस्टिन'); await save(mira, 'Mira', 'devanagari', 'मायरा'); // on purpose unlike the sound
    expect(await note(k, 'जस्टिन ने अच्छा गाया')).toBe(''); expect(await note(mira, 'जस्टिन ने अच्छा गाया')).toMatch(/^22023/); expect(await note(mira, 'मायरा ने अच्छा गाया')).toBe('');
    const send = (t: string) => fails('select public.send_family_message($1,$2)', [link, t]); expect(await send('मायरा ने गाया')).toBe(''); expect(await send('जस्टिन ने गाया')).toMatch(/^22023/); expect(await one('select public.v6_words_to_ask($1,$2,$3)', [shown, mira, 'मायरा ने गाया'])).toEqual([]);
  });
  it('two children of one first name do not lock each other out, and a first name that is the other’s last name is still found (P266)', async () => {
    const [das, shah, aarav, dev] = [await kid('Riya Das', true), await kid('Riya Shah', true), await kid('Aarav Dev', true), await kid('Dev', true)]; await as(owner); for (const [k, was, w] of [[das, 'Riya Das', 'रिया दास'], [shah, 'Riya Shah', 'रिया शाह'], [aarav, 'Aarav Dev', 'आरव देव'], [dev, 'Dev', 'देव']]) await save(k, was, 'devanagari', w);
    for (const [k, t] of [[das, 'रिया ने अच्छा गाया'], [shah, 'रियाने गायले'], [das, 'रिया दास ने गाया'], [das, 'Riya Das ने गाया'], [aarav, 'आरव देव ने गाया']]) expect([t, await note(k, t)]).toEqual([t, '']); for (const [k, t] of [[das, 'रिया शाह ने गाया'], [das, 'Riya Shah sang'], [aarav, 'देव ने आरव की मदद की'], [aarav, 'Dev helped Aarav']]) expect([t, (await note(k, t)).slice(0, 5)]).toEqual([t, '22023']);
  });
  it('a parent with two children: both may be named, another not, and a long message is judged in time (P266)', async () => {
    const check = (text: string, others: string[], owns: string[]) => db.query<{ certain: boolean; ask: string[] }>('select * from coach_private.name_check($1,$2,$3)', [text, others, owns]).then(r => r.rows[0]); await db.exec('reset role');
    const others = ['Mira Das', 'Kabir', 'अनुज'], owns = ['Mira Sen', 'Ria Das']; expect(await check('Mira and Ria sang, Das too', others, owns)).toEqual({ certain: false, ask: [] }); for (const t of ['Mira Das sang', 'Kabir sang', 'अनुज ने गाया']) expect([t, (await check(t, others, owns)).certain]).toEqual([t, true]);
    const many = Array.from({ length: 100 }, (_, i) => `${COMMON[i][0]} ${['Das', 'Shah', 'Rao'][i % 3]}`), from = performance.now(); expect((await check(`${'We shaped small bowls and painted them with care today. '.repeat(17)} ${COMMON[40][0]} helped`, many, ['Zubin Sen', 'Tara Sen'])).certain).toBe(true); expect(performance.now() - from).toBeLessThan(5000);
  });
  it('a class named after it is "Your class", and a child who left still counts', async () => {
    const k = await kid('Justin'); await as(owner); await save(k, 'Justin', 'devanagari', 'जस्टिन'); await db.exec('reset role'); expect(await one('select coach_private.class_name_for_families($1,$2)', [academy, 'जस्टिन और साथी'])).toBe('Your class');
    await db.query('update public.students set archived_at=now() where id=$1', [k]); await as(owner); expect(await say('जस्टिन ने गाया')).toMatch(/^22023/);
  });
  it('a corrected name takes the old answer away, a skip and a new answer replace it', async () => {
    const k = await kid('Justin'); await as(owner); await save(k, 'Justin', 'devanagari', 'जस्टिन'); await db.query('select public.v6_rename_student($1,$2,$3)', [k, 'Justin', 'Kabir']); expect((await load()).said).toEqual([]); expect(await say('जस्टिन ने गाया')).toBe('');
    expect(await save(k, 'Justin', 'devanagari', 'जस्टिन')).toMatch(/^P0409/); await save(k, 'Kabir', 'devanagari', null); expect((await load()).said).toEqual([{ student: k, script: 'devanagari', written: null }]); await save(k, 'Kabir', 'devanagari', ' कबीर  '); expect((await load()).said).toEqual([{ student: k, script: 'devanagari', written: 'कबीर' }]);
  });
});

describe('the file itself', () => {
  const sql = () => readFileSync(`supabase/candidates/${FILE}.sql`, 'utf8'), state = () => one<string>(`select md5(string_agg(p.oid::regprocedure::text || md5(p.prosrc) || coalesce(p.proconfig::text, ''), ',' order by p.oid::regprocedure::text)) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('coach_private', 'public')`);
  it('travels in plain letters, and leaves the very functions P266 passed as 202612251700', async () => {
    expect(sql()).toMatch(/^[\t\n\x20-\x7E]*$/); const passed = readFileSync('supabase/candidates/202612251700_v6_own_spelling.sql', 'utf8').matchAll(/^ {4}\('([^']+)', '([0-9a-f]{32})'\)/gm); await db.exec('reset role'); let n = 0;
    for (const [, fn, md5] of passed) { n++; expect([fn, await one('select md5(prosrc) from pg_proc where oid = to_regprocedure($1)', [fn])]).toEqual([fn, md5]); } expect(n).toBeGreaterThan(22);
  });
  it('a copy with one letter changed, anywhere, is refused by name and changes nothing', async () => {
    await db.exec('reset role'); const before = await state(), good = sql();
    const tampered: [string, string][] = [[good.replace('#0D1C4B234D#', '#0D1C4B284D#'), 'name_english_list'], [good.replace("'aye(?=[^aeiou])'", "'aye(?=[^aeio])'"), 'name_spelt'], [good.replace('Write the name in letters', 'Write a name in letters'), 'v6_save_child_spelling']];
    for (const [text, fn] of tampered) { expect(text).not.toBe(good); expect(await fails(text)).toContain(fn); expect(await state()).toBe(before); }
    // A helper that is not as tested stops it too.
    await db.exec(`create or replace function coach_private.small_words() returns text[] language sql immutable set search_path = '' as $$ select '{a}'::text[] $$`); expect(await fails(good)).toMatch(/not as tested: .*small_words/);
  });
});
describe('who may', () => {
  it('visitors, other people and parents: neither read nor write', async () => {
    const k = await kid('Justin', true); for (const u of [null, other, parent]) { await as(u); expect(await save(k, 'Justin', 'devanagari', 'जस्टिन')).toMatch(/^42501/); expect(await fails('select public.v6_child_spellings($1)', [academy])).toMatch(/^42501/); expect(await fails('select * from coach_private.child_spellings')).toMatch(/^42501/); expect(await fails(`select coach_private.child_own_name($1)`, [k])).toMatch(/^42501/); }
  });
  it('an invited coach: the children of their class, and no other', async () => {
    const mine = await kid('Justin', true), not = await kid('Farah'); await invited(); await as(owner); await save(mine, 'Justin', 'devanagari', 'जस्टिन'); await save(not, 'Farah', 'devanagari', 'फ़राह');
    await as(parent); expect((await load()).said.map(x => x.student)).toEqual([mine]); expect(await save(mine, 'Justin', 'tamil', 'ஜஸ்டின்')).toBe(''); expect(await save(not, 'Farah', 'tamil', 'ஃபரா')).toMatch(/^42501/);
    await as(owner); expect((await load()).said).toHaveLength(3);
  });
});

describe('what is taken', () => {
  it('only letters of that script, 2 to 60', async () => {
    const k = await kid('Justin'); await as(owner); expect(await save(k, 'Justin', 'klingon', 'जस्टिन')).toMatch(/^22023/); for (const [s, w] of [['devanagari', 'Justin'], ['devanagari', 'जस्टिन Das'], ['devanagari', 'जस्टिन १२'], ['devanagari', 'ज'], ['devanagari', ''], ['devanagari', 'ज'.repeat(61)], ['tamil', 'जस्टिन'], ['latin', 'Ju5tin'], ['devanagari', 'जस्टिन<b>']] as const) expect([w, (await save(k, 'Justin', s, w)).slice(0, 5), fitsScript(w, s as Script) && s in LETTERS]).toEqual([w, '22023', false]);
    for (const [s, w] of [['devanagari', 'जस्टिन दास'], ['latin', 'Zoë D’Souza'], ['urdu', 'زویا'], ['malayalam', 'ജസ്റ്റിൻ'], ['gurmukhi', 'ਜਸਟਿਨ'], ['bengali', 'জাস্টিন'], ['odia', 'ଜଷ୍ଟିନ'], ['telugu', 'జస్టిన్'], ['kannada', 'ಜಸ್ಟಿನ್'], ['gujarati', 'જસ્ટિન']] as const) expect([w, await save(k, 'Justin', s, w), fitsScript(w, s)]).toEqual([w, '', true]);
  });
  it('the same letters and the same reading of a text as in the app', async () => {
    for (const [script, letters] of Object.entries(LETTERS)) { const all: string[] = []; for (const [, a, b] of letters.matchAll(/(.)-(.)/gu)) for (let n = a.codePointAt(0)!; n <= b.codePointAt(0)!; n++) all.push(String.fromCodePoint(n)); await db.exec('reset role');
      // Every letter of the app's list, and the ten after it, judged by the database's.
      const probe = [...all, ...all.slice(-1).flatMap(c => Array.from({ length: 10 }, (_, i) => String.fromCodePoint(c.codePointAt(0)! + 1 + i)))], sql = await one<boolean[]>(`select array(select c ~ ('^[' || l.letters || ']$') from unnest($1::text[]) with ordinality u(c, i) order by i) from coach_private.spelling_letters() l where l.script = $2`, [probe, script]);
      expect([script, sql]).toEqual([script, probe.map(c => new RegExp(`^[${letters}]$`, 'u').test(c))]); }
    for (const t of ['Riya ने गाया', 'She sang', 'రియా పాడింది', '7.', '', 'आज dance class', 'زویا آئی', 'ரியா and Riya']) expect([t, (await one<string[]>('select coach_private.text_scripts($1)', [t])).sort()]).toEqual([t, [...scriptsOf(t)].sort()]);
  });
  it('the scripts a coach writes to families in: their own sent texts only', async () => {
    await as(owner); expect((await load()).scripts).toEqual([]); await say('आज सबने गाया'); expect((await load()).scripts).toEqual(['devanagari']); await note(mira, 'Mira sang well'); expect((await load()).scripts.sort()).toEqual(['devanagari', 'latin']);
    await invited(); await as(parent); expect((await load()).scripts).toEqual([]);
  });
});
