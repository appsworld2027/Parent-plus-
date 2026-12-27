// The owner's answer stands, and the short e and o of English names: supabase/candidates/202612253300_v6_names_answer_stands.sql on a DISPOSABLE in-memory database. Fictional names only. ANSWER_STANDS_RED=1 runs without it.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { childNamesOf, forgetNames, knowSpellings, namesIn, ownNameOf, soundOf } from '../src/shared/childNames';
import { academy, namesDatabase, owner, parent, shown } from './support/namesDatabase';

const FILE = '202612253300_v6_names_answer_stands', BEFORE = ['202612070600_staff_coach_attendance_writes', '202612231950_v6_rename_student', '202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', '202612251000_v6_names_ask', '202612252300_v6_names_joined'];
let db: PGlite, key = 8000;
beforeAll(async () => { ({ db } = await namesDatabase([...BEFORE, ...(process.env.ANSWER_STANDS_RED === '1' ? [] : [FILE, FILE])])); /* twice: re-runnable */ }, 240_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); }); afterEach(async () => { await db.exec('rollback; reset role'); });
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`), one = async <T = any>(q: string, p: unknown[] = []) => Object.values((await db.query<Record<string, unknown>>(q, p)).rows[0] ?? {})[0] as T;
const fails = async (q: string, p: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(q, p); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; } };
const save = (k: string, was: string, written: string | null, script = 'devanagari') => fails('select public.v6_save_child_spelling($1,$2,$3,$4)', [k, was, script, written]), said = async () => (await one<{ said: any[] }>('select public.v6_child_spellings($1)', [academy])).said;
const kid = async (name: string) => { const k = `00000000-0000-0000-0000-${String(key++).padStart(12, '0')}`; await db.exec('reset role'); await db.query('insert into public.students(id,academy_id,name) values ($1,$2,$3)', [k, academy, name]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01')`, [academy, k, shown]); return k; };

describe('the owner’s answer stands (QA-DEF-13764; P125’s ruling of 25 Dec, provisional)', () => {
  beforeEach(async () => { await as(owner); await db.query(`select public.grant_staff_role($1,'p@example.test','coach',array[$2]::uuid[])`, [academy, shown]); });
  it('an invited coach neither changes nor takes away what the owner wrote, and is told so beforehand; the owner still can', async () => {
    const k = await kid('Adrian'); await as(owner); expect(await save(k, 'Adrian', 'एड्रियन')).toBe(''); await as(parent);
    for (const w of ['अदिति', null]) { const r = await save(k, 'Adrian', w); expect(r).toMatch(/^P0409 .*answer already/); expect(r).not.toMatch(/Adrian|एड्रियन/); }
    expect(await said()).toEqual([{ student: k, script: 'devanagari', written: 'एड्रियन', kept: true }]); expect(await save(k, 'Adrian', 'ஏட்ரியன்', 'tamil')).toBe('');
    await as(owner); expect((await said()).every(x => !('kept' in x))).toBe(true); expect(await save(k, 'Adrian', 'एड्रिअन')).toBe(''); expect(await save(k, 'Adrian', null)).toBe('');
  });
  it('where nothing is written an invited coach adds it, also after a skip, and may correct their own; after the name was corrected they answer for the new one', async () => {
    const k = await kid('Adrian'); await as(owner); await save(k, 'Adrian', null); await as(parent); expect((await said())[0].kept).toBeUndefined();
    for (const w of ['एड्रियम', 'एड्रियन', null, 'एड्रियन']) expect([w, await save(k, 'Adrian', w)]).toEqual([w, '']); expect((await said())[0].kept).toBeUndefined();
    await as(owner); await save(k, 'Adrian', 'एड्रियन'); await db.query('select public.v6_rename_student($1,$2,$3)', [k, 'Adrian', 'Kabir']); await as(parent); expect(await save(k, 'Kabir', 'कबीर')).toBe('');
  });
});
describe('a short e or o at the start is the long one (QA-DEF-13762), here as in the app', () => {
  for (const [name, words] of [['एड्रियन', ['ऍड्रियन', 'अॅड्रियन', 'ॲड्रियन', 'अॅड्रियनने']], ['ऍन्सन', ['एन्सन']], ['ॲल्वारो', ['एल्वारो']], ['ओलिविया', ['ऑलिविया']], ['ऑस्कर', ['ओस्कर']], ['ઍડ્રિયન', ['એડ્રિયન']]] as [string, string[]][]) it(`${name}: ${words.join(', ')}`, async () => {
    for (const w of words) for (const [a, b] of [[name, w], [w.replace(/ने$/, ''), name]]) { const text = `आज ${b} छान गायला`, app = namesIn(text, [a]); expect([a, b, app.certain || app.ask.includes(b)]).toEqual([a, b, true]); expect((await db.query('select certain, ask from coach_private.name_check($1,$2,$3)', [text, [a], []])).rows[0]).toEqual({ certain: app.certain, ask: app.ask }); }
  });
  it('and nothing else sounds different', async () => { for (const w of ['एक', 'आज', 'अदिति', 'आए', 'अब', 'और', 'ओम', 'आओ', 'रिऑन', 'अनाया', 'mira', 'आदित्य']) expect([w, await one('select coach_private.name_sound($1)', [w])]).toEqual([w, soundOf(w)]); expect(namesIn('अब सब आओ', ['एबी', 'ओवी'])).toEqual({ certain: false, ask: [] }); });
});
describe('two children of one first name, only the other one is written in the coach’s language (QA-DEF-13779)', () => {
  it('that first name may stand in both their notes; the whole name, another first name and a spelling of one’s own stay apart; here as in the app', async () => {
    const das = await kid('Riya Das'), shah = await kid('riya  Shah'), diya = await kid('Diya Rao'); await as(owner); await save(shah, 'riya  Shah', 'रीया शाह'); await save(diya, 'Diya Rao', 'दिया राव'); knowSpellings([{ student: shah, script: 'devanagari', written: 'रीया शाह' }, { student: diya, script: 'devanagari', written: 'दिया राव' }], academy);
    const all = [{ id: das, name: 'Riya Das' }, { id: shah, name: 'riya  Shah' }, { id: diya, name: 'Diya Rao' }], app = (k: string, t: string) => namesIn(t, childNamesOf(all.filter(x => x.id !== k)), ownNameOf(all.find(x => x.id === k)!, all)).certain, note = async (k: string, t: string) => (await fails(`select public.save_observation($1,$2,0,$3,null,'student',array[$4]::uuid[],$5,'recorded')`, [academy, `00000000-0000-0000-0000-${String(key++).padStart(12, '0')}`, shown, k, t])).slice(0, 5);
    const both = async (k: string, t: string, stopped: boolean) => expect([t, app(k, t), await note(k, t)]).toEqual([t, stopped, stopped ? '22023' : '']);
    await both(das, 'रीया ने अच्छा गाया', false); await both(das, 'रीयाने गायले', false); await both(shah, 'रीया ने अच्छा गाया', false); await both(das, 'रीया शाह ने गाया', true); await both(das, 'दिया ने गाया', true); await both(diya, 'रीया ने गाया', true);
    await save(das, 'Riya Das', 'रिया दास'); knowSpellings([{ student: das, script: 'devanagari', written: 'रिया दास' }]); await both(das, 'रिया ने गाया', false); forgetNames();
  });
});
describe('a namesake’s spelling opens nothing but the shared first name itself (P266 on c4f51ceea)', () => {
  // [this child, the other child, how the other is written, a note for this child, refused]
  for (const [mine, theirs, written, text, stopped] of [
    ['Mohammed Zaid', 'Mohammed Ali Khan', 'अली खान', 'अली ने गाया', true], ['Md. Zaid', 'Md. Ali Khan', 'अली खान', 'अली ने गाया', true], ['Sai Rao', 'Sai Kabir Shah', 'कबीर शाह', 'कबीर ने गाया', true], ['R. Das', 'R. Shah', 'रीया शाह', 'रीया ने गाया', true], ['Kumari Das', 'Kumari Riya', 'रीया', 'रीया ने गाया', true],
    ['Riya Das', 'Riya Shah', 'शाह रीया', 'शाह ने गाया', true], ['Riya Das', 'Riya Shah', 'रीया-शाह', 'रीया-शाह ने गाया', true], ['Riya Das', 'Riya Shah', 'रीया.शाह', 'रीया शाह ने गाया', true], ['Riya Das', 'Riya Shah', "रीया'शाह", 'रीया शाह ने गाया', true], ['Riya Das', 'Riya Shah', 'रीया’शाह', 'रीया शाह ने गाया', true],
    ['Riya Das', 'Riya Shah', 'रीया शाह', 'रीया ने गाया', false], ['John Das', 'John Shah', 'जॉन शाह', 'जॉन ने गाया', false], ['Namrata Das', 'Namrata Shah', 'नम्रता शाह', 'नम्रता ने गाया', false], ['Adrian Das', 'Adrian Shah', 'एड्रियन शाह', 'एड्रियन ने गाया', true],
  ] as [string, string, string, string, boolean][]) it(`${mine}, beside ${theirs} written ${written}: "${text}" ${stopped ? 'refused' : 'goes'}`, async () => {
    const own = await kid(mine), other = await kid(theirs); await as(owner); expect(await save(other, theirs, written)).toBe(''); knowSpellings([{ student: other, script: 'devanagari', written }], academy); const all = [{ id: own, name: mine }, { id: other, name: theirs }];
    const app = namesIn(text, childNamesOf([all[1]]), ownNameOf(all[0], all)), note = (await fails(`select public.save_observation($1,$2,0,$3,null,'student',array[$4]::uuid[],$5,'recorded')`, [academy, `00000000-0000-0000-0000-${String(key++).padStart(12, '0')}`, shown, own, text])).slice(0, 5); forgetNames();
    expect([app.certain || app.ask.length > 0, note]).toEqual([stopped, stopped ? '22023' : '']);
  });
});
it('the file travels in plain letters, and refuses a database that is not at 202612252300', async () => {
  const sql = readFileSync(`supabase/candidates/${FILE}.sql`, 'utf8'); expect(sql).toMatch(/^[\t\n\x20-\x7E]*$/);
  await db.exec(`create or replace function coach_private.name_sound(w text) returns text language sql immutable set search_path = '' as $$ select w $$`); expect(await fails(sql)).toMatch(/name_sound/);
});
