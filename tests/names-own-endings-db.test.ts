// QA-DEF-14913, 14963: the child's own exact spelling with a listed everyday ending is their own, also beside a near name (सुमितने for Sumit, beside Sumeet, सुमीत); nothing else goes that 202612253500 stops (14909, A8); and no ending with -ही or -च behind it hides another child.
// supabase/candidates/202612253600_v6_own_name_endings.sql on a DISPOSABLE in-memory database, beside the same rule of the app. OWN_ENDING_RED=1 leaves the file out. Fictional names only.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ENDINGS, TAILS, childNamesOf, forgetNames, knowSpellings, namesIn, ownNameOf } from '../src/shared/childNames';
import { academy, namesDatabase, owner, shown } from './support/namesDatabase';

const FILES = ['202612070600_staff_coach_attendance_writes', '202612231950_v6_rename_student', '202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', '202612251000_v6_names_ask', '202612252300_v6_names_joined', '202612253300_v6_names_answer_stands', '202612253500_v6_names_shared', ...(process.env.OWN_ENDING_RED ? [] : ['202612253600_v6_own_name_endings'])];
let db: PGlite, key = 20000;
beforeAll(async () => { ({ db } = await namesDatabase(FILES)); }, 240_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { forgetNames(); await db.exec('rollback; reset role'); });
const next = () => `00000000-0000-0000-0000-${String(key++).padStart(12, '0')}`;
const AND = String.fromCharCode(3);
type Kid = { id: string; name: string; written?: string; first?: string };
async function store(kids: Kid[]): Promise<void> {
  await db.exec('reset role');
  for (const k of kids) {
    await db.query('insert into public.students(id,academy_id,name) values ($1,$2,$3)', [k.id, academy, k.name]);
    await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01')`, [academy, k.id, shown]);
    if (k.written) await db.query(`insert into coach_private.child_spellings(student_id,script,written,name_hash,written_by) values ($1,'devanagari',$2,coach_private.spelling_name_hash($3),$4)`, [k.id, k.written, k.name, owner]);
  }
}
const know = (kids: Kid[]) => knowSpellings(kids.filter(k => k.written).map(k => ({ student: k.id, script: 'devanagari', written: k.written! })), academy);
const stops = (text: string, names: ReturnType<typeof childNamesOf>, own: string) => { const r = namesIn(text, names, own); return r.certain || r.ask.length > 0; };
const inDb = async (text: string, names: string[], own: string) => (await db.query<{ certain: boolean; ask: string[] }>('select certain, ask from coach_private.name_check($1,$2,$3)', [text, names, [own]])).rows[0];

/** As 202612253500 leaves it, under another name, to compare within one database. */
const AS_3500 = `do $$ begin execute replace(replace(replace(pg_get_functiondef('coach_private.name_check(text, text[], text[])'::regprocedure), 'coach_private.name_check(', 'coach_private.name_check_3500('), 'coach_private.names_own_ended(ask, others, owns) || coach_private.names_emphasised(said, ask, others, owns)', 'ask'), ' || coach_private.name_bases(word_keys)', ''); end $$`;
const PAIRS = [['Sumit', 'सुमित', 'Sumeet', 'सुमीत'], ['Dilip', 'दिलिप', 'Dileep', 'दिलीप'], ['Anita', 'अनिता', 'Aneeta', 'अनीता'], ['Ravi', 'रवि', 'Ravee', 'रवी'], ['Mila', 'मिला', 'Meela', 'मीला']] as const, SAID = ['ने', 'चा', 'साठी', 'पासून', 'जी'];
const both = async (text: string, kids: Kid[]) => { const name = ownNameOf(kids[0], kids), names = childNamesOf(kids.slice(1)), d = await inDb(text, names as string[], name); return [stops(text, names, name), d.certain || d.ask.length > 0]; };
const class_ = async (...rows: [string, string?][]) => { const kids: Kid[] = rows.map(([name, written]) => ({ id: next(), name, ...(written && { written }) })); await store(kids); know(kids); return kids; };
describe('beside a near name, in both directions', () => {
  for (const [a, wa, b, wb] of PAIRS) for (const [me, mine, them, theirs] of [[a, wa, b, wb], [b, wb, a, wa]]) it(`${mine} beside ${theirs}`, async () => {
    const kids = await class_([`${me} Shah`, `${mine} शाह`], [`${them} Rao`, `${theirs} राव`]);
    for (const e of SAID) { expect([e, ...await both(`${mine}${e} आज छान गायले`, kids)]).toEqual([e, false, false]); expect([e, ...await both(`${theirs}${e} आज छान गायले`, kids)]).toEqual([e, true, true]); }
    for (const e of ['नेही', 'भाई', 'सोबतच']) expect([e, ...await both(`${theirs}${e} आज छान गायले`, kids)]).toEqual([e, true, true]);
    expect(await both(`${mine}ने ${theirs}ला मदत केली`, kids)).toEqual([true, true]);
  });
  it('the classmate has no spelling yet', async () => { const kids = await class_(['Sumit Shah', 'सुमित शाह'], ['Sumeet Rao']); expect(await both('सुमितने गायले', kids)).toEqual([false, false]); });
  it('the child has no spelling of their own: asked about as before', async () => { const kids = await class_(['Sumit Shah'], ['Sumeet Rao', 'सुमीत राव']); expect(await both('सुमीतने गायले', kids)).toEqual([true, true]); });
});
describe('-ही and -च behind an ending hide no child (QA-DEF-14963; P304\u2019s silent cases)', () => {
  const kid = async (own: [string, string?] | null, others: [string, string?][]) => { const all: Kid[] = [...(own ? [own] : []), ...others].map(([name, written]) => ({ id: next(), name, ...(written && { written }) })); know(all); const o = own ? ownNameOf(all[0], all) : null, names = childNamesOf(own ? all.slice(1) : all) as string[];
    return async (word: string) => { const got: boolean[] = []; for (const rest of ['छान गायले', 'गाया']) { const text = `${word} ${rest}`, d = (await db.query<{ certain: boolean; ask: string[] }>('select certain, ask from coach_private.name_check($1,$2,$3)', [text, names, o ? [o] : []])).rows[0], a = namesIn(text, names, o); got.push(a.certain || a.ask.length > 0, d.certain || d.ask.length > 0); } return got; }; };
  for (const [own, others, asked, free] of [
    [null, [['Nisha Rao', 'निशा राव']], ['निशानेही', 'निशानेच', 'निशानही'], ['रविवारही', 'रविवारच']], [null, [['Nisha Rao']], ['निशानेही', 'निशानेच', 'निशानही'], []], [null, [['Isha Rao']], ['ईशानेही', 'ईशानेच'], []], [null, [['Isha Rao', 'ईशा राव']], ['ईशानेही'], []],
    [['Ishaan Das', 'ईशान दास'], [['Isha Rao', 'ईशा राव']], ['ईशानेही', 'ईशानेच'], ['ईशान', 'ईशानही', 'ईशानने']], [['Ravina Das', 'रविना दास'], [['Ravi Rao', 'रवि राव']], ['रविनेही', 'रविनेच'], ['रविना', 'रविनाही', 'रविनाने', 'रविनानेही']],
    [['Raveena Das', 'रवीना दास'], [['Ravi Rao', 'रवि राव']], ['रविनेही', 'रवीनेही'], ['रवीनाही', 'रवीनानेही']], [['Bhavna Das', 'भावना दास'], [['Bhav Rao', 'भाव राव']], ['भावनेही', 'भावनेच'], ['भावनाही', 'भावनाने']],
    [['Devika Das', 'देविका दास'], [['Devi Rao', 'देवी राव']], ['देवीका', 'देवीनेही'], ['देविका', 'देविकाने', 'देविकाही']], [null, [['Nisha Rao', 'નિશા રાવ']], ['નિશાનેજ', 'નિશાનેય'], []], [['Ravina Das', 'રવિના દાસ'], [['Ravi Rao', 'રવિ રાવ']], ['રવિનેજ', 'રવિનેય'], ['રવિના', 'રવિનાએ']],
    [['Sumit Das', 'सुमित दास'], [['Sumeet Rao', 'सुमीत राव']], ['सुमीतनेही', 'सुमीतनेच'], ['सुमितनेही', 'सुमितनेच', 'सुमितही']],
  ] as [[string, string] | null, [string, string?][], string[], string[]][]) it(`${own ? `in a note for ${own[1]}` : 'to the class'}, beside ${others[0][1] ?? others[0][0]}`, async () => { const said = await kid(own, others); for (const w of asked) expect([w, ...await said(w)]).toEqual([w, true, true, true, true]); for (const w of free) expect([w, ...await said(w)]).toEqual([w, false, false, false, false]); });
});
describe('a word that can be both is asked about', () => {
  for (const [what, mine, others, word] of [
    ['रविना is Ravi with an ending and a child', ['Ravi Das', 'रवि दास'], [['Ravina Rao', 'रविना राव']], 'रविना'], ['the same, Ravina not written yet', ['Ravi Das', 'रवि दास'], [['Ravina Rao']], 'रविना'],
    ['a near name beside a longer one', ['Ravi Das', 'रवि दास'], [['Ravee Rao', 'रवी राव'], ['Ravina Sen']], 'रविना'],
    ['a name in two words', ['Ravi Das', 'रवि दास'], [['Ravi Na', 'रवि ना']], 'रविना'],
  ] as [string, [string, string], [string, string?][], string][]) it(what, async () => { const kids = await class_(mine, ...others); expect(await both(`${word} आज गायले`, kids)).toEqual([true, true]); });
});
describe('random classes', () => {
  const FIRST: [string, string[]][] = [['Amit', ['अमित']], ['Ameet', ['अमीत']], ['Sumit', ['सुमित']], ['Sumeet', ['सुमीत']], ['Riya', ['रिया', 'रीया']], ['Ria', ['रिया']], ['Riyan', ['रियान']], ['Mira', ['मिरा', 'मीरा']], ['Meera', ['मीरा']], ['Dev', ['देव']], ['Devika', ['देविका']], ['Ish', ['ईश']], ['Isha', ['ईशा']], ['Ishaan', ['ईशान']], ['Aman', ['अमन']], ['Amaan', ['अमान']], ['Kay', ['के']], ['Kai', ['काई']], ['Ravi', ['रवि']], ['Ravee', ['रवी']], ['Ravina', ['रविना']], ['Anu', ['अनु']], ['Anuj', ['अनुज']], ['Sai', ['सई', 'साई']], ['Mila', ['मिला']], ['Meela', ['मीला']]];
  const LAST: [string, string][] = [['Patel', 'पटेल'], ['Shah', 'शाह'], ['Dev', 'देव'], ['Ravi', 'रवि'], ['Roy', 'रॉय'], ['Tara', 'तारा'], ['Amit', 'अमित'], ['Das', 'दास']], WRITTEN = [...new Set([...ENDINGS, ...TAILS])].filter(e => /^[\u0900-\u097F]+$/.test(e)), OTHER = ['नेही', 'नेही', 'नेच', 'लाही', 'भाई', 'सोबतच', 'और', 'न', 'ता', 'ज'];
  let seed = Number(process.env.SEED ?? 11); const pick = <T,>(of: readonly T[]): T => { seed = (seed * 1103515245 + 12345) % 2147483648; return of[Math.floor(seed / 65536) % of.length]; };
  const make = (n: number): Kid[] => Array.from({ length: n }, () => { const [f, ws] = pick(FIRST), [l, lw] = pick(LAST), first = pick(ws); return { id: next(), name: `${f} ${l}`, first, ...(pick([true, true, false]) && { written: `${first} ${lw}` }) }; });
  /** Every second class: a child with a spelling beside one with a near name. */
  const NEAR = [['Sumit', 'सुमित', 'Sumeet', 'सुमीत'], ['Ravi', 'रवि', 'Ravina', 'रविना'], ['Ravi', 'रवि', 'Ravee', 'रवी'], ['Isha', 'ईशा', 'Ishaan', 'ईशान'], ['Mila', 'मिला', 'Meela', 'मीला'], ['Riya', 'रिया', 'Riyan', 'रियान'], ['Devi', 'देवी', 'Devika', 'देविका'], ['Bhav', 'भाव', 'Bhavna', 'भावना'], ['Dilip', 'दिलिप', 'Dileep', 'दिलीप']];
  const near = (all: Kid[]) => { const [a, wa, b, wb] = pick(NEAR), turned = pick([true, false]), put = (k: Kid, f: string, w: string, spelled: boolean) => { k.name = `${f} ${pick(LAST)[0]}`; k.first = w; k.written = spelled ? `${w} दास` : undefined; }; put(all[0], turned ? b : a, turned ? wb : wa, true); put(all[1], turned ? a : b, turned ? wa : wb, pick([true, true, false])); };
  const show = (kids: Kid[]) => kids.map(k => `${k.name} ${k.written ?? '-'}`).join(', ');
  it('the database: what 202612253500 stops and this file lets go is the own exact spelling with a listed ending, and no other child\u2019s; the app answers the same', async () => {
    const wrong: string[] = []; let freed = 0, more = 0;
    await db.exec(AS_3500);
    expect((await db.query<{ m: string }>("select md5(replace(prosrc, '_3500', '')) m from pg_proc where proname = 'name_check_3500'")).rows[0].m).toBe('d3117fd9da6d84230eb69f9195716f9a');
    for (let i = 0; i < Number(process.env.RUNS ?? 500); i++) {
      forgetNames(); const all = make(2 + (i % 4)), me = all[0]; if (i % 2) near(all); know(all); const own = ownNameOf(me, all), names = childNamesOf(all.slice(1)) as string[], word = `${pick([me, me, ...all]).first}${pick([pick(WRITTEN), pick(WRITTEN), pick(OTHER), ''])}`, text = `${word} आज गायले`;
      const was = (await db.query<{ certain: boolean; ask: string[] }>('select certain, ask from coach_private.name_check_3500($1,$2,$3)', [text, names, [own]])).rows[0], now = await inDb(text, names, own), app = namesIn(text, names, own), stopped = (r: { certain: boolean; ask: string[] }) => r.certain || r.ask.length > 0;
      if (now.certain !== app.certain || [...new Set(now.ask)].sort().join() !== [...app.ask].sort().join()) wrong.push(`differ, ${show(all)}: ${text}: ${JSON.stringify(now)} / ${JSON.stringify(app)}`);
      if (!stopped(was) && stopped(now)) { more++; const base = word.replace(/(?:ही|च)$/, ''), b = (await db.query<{ certain: boolean; ask: string[] }>('select certain, ask from coach_private.name_check_3500($1,$2,$3)', [base, names, [own]])).rows[0];
        if (!(base !== word && stopped(b)) && !all.slice(1).some(o => o.written?.split(' ').some(w => word.startsWith(w)))) wrong.push(`stopped more, ${show(all)}: ${text}`); }
      if (stopped(await inDb(word.replace(/(?:ही|च)$/, ''), names, own)) && !stopped(now)) wrong.push(`silent with its particle, ${show(all)}: ${text}`);
      if (stopped(was) && !stopped(now)) { freed++;
        const exact = own.split(AND).flatMap(n => n.split(' ')).filter(w => /[\u0900-\u097F]/.test(w)); if (!exact.some(q => word.startsWith(q) && WRITTEN.includes(word.slice(q.length)))) wrong.push(`not own, ${show(all)}: ${text}`);
        for (const o of all.slice(1)) for (const w of [o.first!, ...(o.written?.split(' ') ?? [])]) if (!exact.includes(w) && (word === w || (word.startsWith(w) && WRITTEN.includes(word.slice(w.length))))) wrong.push(`${o.name}'s, ${show(all)}: ${text}`); }
    }
    expect(wrong.slice(0, 6)).toEqual([]); expect(freed + more).toBeGreaterThan(5); // the classes do meet both rules
  }, 150_000);
});
it('400 children who all have a spelling, a note of 2,000 letters with an emphasised word in every sentence: not much slower than 202612253500', async () => {
  const kids: Kid[] = Array.from({ length: 400 }, (_, i) => ({ id: next(), name: `${['Sumit', 'Sumeet', 'Ravi', 'Anita'][i % 4]} K${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + (i % 25))}t`, written: `${['सुमित', 'सुमीत', 'रवि', 'अनिता'][i % 4]} ${'कखगघचछजझ'[i % 8]}${'टठडढतथद'[i % 7]}र` })); know(kids);
  const name = ownNameOf(kids[0], kids), names = childNamesOf(kids.slice(1)) as string[], more = ['आजही', 'तोच', 'खूपच', 'चित्रही', 'रंगही', 'मुलेही', 'सगळेच', 'तसेच'], text = Array.from({ length: 45 }, (_, i) => `सुमितने आज छान चित्र काढले आणि ${more[i % 8]} रंगवले.`).join(' ');
  await db.exec(AS_3500); const time = async (fn: string) => { let best = 1e9; for (let i = 0; i < 2; i++) { const t = performance.now(); await db.query(`select certain, ask from coach_private.${fn}($1,$2,$3)`, [text, names, [name]]); best = Math.min(best, performance.now() - t); } return Math.round(best); };
  const was = await time('name_check_3500'), now = await time('name_check'), t = performance.now(); namesIn(text, names, name); const app = Math.round(performance.now() - t); if (process.env.SHOW) process.stderr.write(`400 children: 3500 ${was} ms, 3600 ${now} ms, app ${app} ms\n`); expect(now).toBeLessThan(was * 3 + 2000);
}, 100_000);
it('the file runs twice, and stops on a database that is not as tested', async () => {
  const { readFileSync } = await import('node:fs'), file = readFileSync('supabase/candidates/202612253600_v6_own_name_endings.sql', 'utf8'); await db.exec(file); await db.exec("savepoint x; create or replace function coach_private.name_twins(said text, others text[], owns text[]) returns text[] language sql immutable set search_path = '' as $$ select '{}'::text[] $$"); await expect(db.exec(file)).rejects.toThrow(/not as/); await db.exec('rollback to savepoint x');
  expect((await db.query<{ n: number }>("select count(*)::int n from information_schema.routine_privileges where routine_name in ('names_own_ended', 'names_emphasised', 'name_bases') and grantee in ('anon','authenticated','PUBLIC')")).rows[0].n).toBe(0);
});
