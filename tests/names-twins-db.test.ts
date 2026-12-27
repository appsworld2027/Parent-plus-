// A child's name beside one that differs by a letter (Amit, Ameet; सुमित, सुमीत): nothing goes that 202612253300 stops for another child's first name, and no other child's spelling goes in silence (QA-DEF-14908, 14909; P309's rulings, provisional; AGENTS.md A8).
// supabase/candidates/202612253500_v6_names_shared.sql on a DISPOSABLE in-memory database, beside the same rule of the app. Fictional names only.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { childNamesOf, forgetNames, knowSpellings, namesIn, ownNameOf } from '../src/shared/childNames';
import { sayOrdinary } from '../src/shared/nameAnswers';
import { academy, namesDatabase, owner, shown } from './support/namesDatabase';

const FILES = ['202612070600_staff_coach_attendance_writes', '202612231950_v6_rename_student', '202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', '202612251000_v6_names_ask', '202612252300_v6_names_joined', '202612253300_v6_names_answer_stands', '202612253500_v6_names_shared', '202612253600_v6_own_name_endings', '202612253700_v6_names_particles'];
let db: PGlite, key = 20000;
beforeAll(async () => { ({ db } = await namesDatabase(FILES)); }, 240_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { forgetNames(); await db.exec('rollback; reset role'); });
const next = () => `00000000-0000-0000-0000-${String(key++).padStart(12, '0')}`;
const AND = String.fromCharCode(3);
type Kid = { id: string; name: string; written?: string; first?: string };
async function store(kids: Kid[]): Promise<void> {
  // Without the triggers of the tables, as in names-ask-db: they read the coach's public page again for every child, which took 43 of the 46 seconds of the largest case and is not what these cases are about.
  await db.exec('reset role; set session_replication_role = replica'); const ids = kids.map(k => k.id), names = kids.map(k => k.name), written = kids.map(k => k.written ?? null);
  await db.query('insert into public.students(id,academy_id,name) select u.id, $1, u.name from unnest($2::uuid[], $3::text[]) u(id, name)', [academy, ids, names]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) select $1, u.id, $2, '2020-01-01' from unnest($3::uuid[]) u(id)`, [academy, shown, ids]);
  await db.query(`insert into coach_private.child_spellings(student_id,script,written,name_hash,written_by) select u.id, 'devanagari', u.written, coach_private.spelling_name_hash(u.name), $1 from unnest($2::uuid[], $3::text[], $4::text[]) u(id, name, written) where u.written is not null`, [owner, ids, names, written]);
  await db.exec('set session_replication_role = origin');
}
const know = (kids: Kid[]) => knowSpellings(kids.filter(k => k.written).map(k => ({ student: k.id, script: 'devanagari', written: k.written! })), academy);
const stops = (text: string, names: ReturnType<typeof childNamesOf>, own: string) => { const r = namesIn(text, names, own); return r.certain || r.ask.length > 0; };
const inDb = async (text: string, names: string[], own: string) => (await db.query<{ certain: boolean; ask: string[] }>('select certain, ask from coach_private.name_check($1,$2,$3)', [text, names, [own]])).rows[0];
const refusal = async (q: string, p: unknown[]) => { await db.exec('savepoint s'); try { await db.query(q, p); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; } };

const PAIRS = [['Amit', 'अमित', 'Ameet', 'अमीत'], ['Sumit', 'सुमित', 'Sumeet', 'सुमीत'], ['Mila', 'मिला', 'Meela', 'मीला'], ['Dilip', 'दिलिप', 'Dileep', 'दिलीप'], ['Ravi', 'रवि', 'Ravee', 'रवी'], ['Mira', 'मिरा', 'Meera', 'मीरा'], ['Ria', 'रिया', 'Riya', 'रीया'], ['Puja', 'पुजा', 'Pooja', 'पूजा'], ['Kay', 'के', 'Kai', 'काई'], ['Aman', 'अमन', 'Amaan', 'अमान']];
describe('two names that differ by a letter, in both directions', () => {
  for (const [a, wa, b, wb] of PAIRS) for (const [mine, own, theirs, other] of [[a, wa, b, wb], [b, wb, a, wa]]) for (const spelled of [false, true]) it(`${mine} Shah${spelled ? ` (${own})` : ''}, beside ${theirs} Rao (${other})`, async () => {
    const kids: Kid[] = [{ id: next(), name: `${mine} Shah`, ...(spelled && { written: `${own} शाह` }) }, { id: next(), name: `${theirs} Rao`, written: `${other} राव` }]; await store(kids); know(kids);
    const name = ownNameOf(kids[0], kids), names = childNamesOf([kids[1]]);
    expect((await db.query<{ o: string }>('select coach_private.child_own_name($1) o', [kids[0].id])).rows[0].o).toBe(name);
    for (const text of [`${other} ने गाया`, `${other}ने गायले`, `${other} राव ने गाया`]) { const d = await inDb(text, names as string[], name); expect([text, stops(text, names, name), d.certain || d.ask.length > 0]).toEqual([text, true, true]); }
    if (spelled) for (const text of [`${own} ने गाया`, `${own} शाह ने गाया`]) { const d = await inDb(text, names as string[], name); expect([text, stops(text, names, name), d.certain || d.ask.length > 0]).toEqual([text, false, false]); }
  });
});
it('asked about, not refused for ever: the answer stands, in the app and the database', async () => {
  const kids: Kid[] = [{ id: next(), name: 'Sumit Shah', written: 'सुमित शाह' }, { id: next(), name: 'Sumeet Rao', written: 'सुमीत राव' }], text = 'सुमीत ने गाया'; await store(kids); know(kids); await db.exec(`set request.jwt.claim.sub='${owner}'; set role authenticated`);
  expect(namesIn(text, childNamesOf([kids[1]]), ownNameOf(kids[0], kids))).toEqual({ certain: false, ask: ['सुमीत'] });
  expect((await db.query<{ w: string[] }>('select public.v6_words_to_ask($1,$2,$3) w', [shown, kids[0].id, text])).rows[0].w).toEqual(['सुमीत']);
  const save = () => refusal(`select public.save_observation($1,$2,0,$3,null,'student',array[$4]::uuid[],$5,'recorded')`, [academy, next(), shown, kids[0].id, text]); expect(await save()).toMatch(/^P0409 A word may be/);
  const client = { rpc: async (n: string, p: Record<string, unknown>) => { await db.query(`select public.${n}(${Object.keys(p).map((x, i) => `${x} => $${i + 1}`).join()})`, Object.values(p)); return { data: null, error: null }; } };
  await sayOrdinary(client as never, kids[0].id, text, ['सुमीत']); expect(await save()).toBe('');
});

describe('whatever is written onto the other child’s spelling (P311)', () => {
  for (const [text, stopped] of [['सुमीतनेही गायले', true], ['सुमीतलाही आवडले', true], ['सुमीतनं गायलं', true], ['सुमीतनेच गायले', true], ['सुमीतभाई आला', true], ['सुमितनेही गायले', false], ['सुमितलाही आवडले', false]] as const) it(`${text}, for Sumit beside Sumeet: ${stopped ? 'asked about' : 'goes'}`, async () => {
    const kids: Kid[] = [{ id: next(), name: 'Sumit Shah', written: 'सुमित शाह' }, { id: next(), name: 'Sumeet Rao', written: 'सुमीत राव' }]; await store(kids); know(kids); const name = ownNameOf(kids[0], kids), names = childNamesOf([kids[1]]), d = await inDb(text, names as string[], name);
    expect([stops(text, names, name), d.certain || d.ask.length > 0]).toEqual([stopped, stopped]);
  });
  it('Sunday is no Ravi, also beside a Ravee', async () => {
    const kids: Kid[] = [{ id: next(), name: 'Ravi Das', written: 'रवि दास' }, { id: next(), name: 'Ravee Rao', written: 'रवी राव' }]; await store(kids); know(kids); const name = ownNameOf(kids[0], kids), names = childNamesOf([kids[1]]);
    for (const text of ['रविवार को मिलते हैं', 'रवीवार को मिलते हैं']) { const d = await inDb(text, names as string[], name); expect([text, stops(text, names, name), d.certain || d.ask.length > 0]).toEqual([text, false, false]); }
  });
});

describe('random classes', () => {
  const FIRST: [string, string[]][] = [['Amit', ['अमित']], ['Ameet', ['अमीत']], ['Sumit', ['सुमित']], ['Sumeet', ['सुमीत']], ['Riya', ['रिया', 'रीया']], ['Ria', ['रिया']], ['Mira', ['मिरा', 'मीरा']], ['Meera', ['मीरा']], ['Dev', ['देव']], ['Devika', ['देविका']], ['Ali', ['अली']], ['Aman', ['अमन']], ['Amaan', ['अमान']], ['Kay', ['के']], ['Kai', ['काई']], ['Tara', ['तारा']], ['Ravi', ['रवि']], ['Ravee', ['रवी']]];
  const LAST: [string, string][] = [['Patel', 'पटेल'], ['Shah', 'शाह'], ['Dev', 'देव'], ['Ali', 'अली'], ['Roy', 'रॉय'], ['Tara', 'तारा'], ['Amit', 'अमित'], ['Das', 'दास']];
  let seed = 7; const pick = <T,>(of: readonly T[]): T => { seed = (seed * 1103515245 + 12345) % 2147483648; return of[Math.floor(seed / 65536) % of.length]; };
  const make = (n: number): Kid[] => Array.from({ length: n }, () => { const [f, ws] = pick(FIRST), [l, lw] = pick(LAST), first = pick(ws); return { id: next(), name: `${f} ${l}`, first, ...(pick([true, true, false]) && { written: pick([0, 0, 0, 1]) ? `${lw} ${first}` : `${first} ${lw}` }) }; });
  const typed = (k: Kid) => k.name.split(' ')[0], show = (kids: Kid[]) => kids.map(k => `${k.name} ${k.written ?? '-'}`).join(', ');
  /** The child's own name as 202612253300 has it. */
  const before = (me: Kid, all: Kid[]) => [me.name, ...(me.written ? [me.written] : all.filter(o => o !== me && o.written && typed(o) === typed(me)).map(o => o.written!.split(' ')[0]).filter(w => stops(w, [typed(me)], '')))].join(AND);
  it('the app, 1,500 classes: what 202612253300 stops for another child’s first name is stopped, unless it is this child’s own, typed the same; another child’s spelling is never silent', () => {
    const wrong: string[] = [];
    for (let i = 0; i < 1500; i++) {
      forgetNames(); const all = make(2 + (i % 4)), me = all[0]; know(all); const own = ownNameOf(me, all), rest = () => childNamesOf(all.slice(1));
      for (const o of all.slice(1)) if (o.written) for (const text of [`${o.first} ने गाया`, `${o.first}सोबत खेळला`]) {
        if (typed(o) !== typed(me) && stops(text, rest(), before(me, all)) && !stops(text, rest(), own)) wrong.push(`${show(all)}: ${text}`);
        if (me.written && !me.written.split(' ').includes(o.first!) && !stops(text, rest(), own)) wrong.push(`silent, ${show(all)}: ${text}`);
      }
    }
    expect(wrong.slice(0, 5)).toEqual([]);
  }, 60_000);
  it('the database answers as the app, 60 classes', async () => {
    const differ: string[] = [];
    for (let i = 0; i < 60; i++) {
      forgetNames(); const all = make(2 + (i % 4)), me = all[0]; await db.exec('savepoint c'); await store(all); know(all); const own = ownNameOf(me, all), names = childNamesOf(all.slice(1)) as string[], text = `${pick(all).first} ने गाया, ${pick(all).first}सोबत ${pick(LAST)[1]}`;
      const sorted = (s: string) => s.split(AND).sort().join('|'), theirs = (await db.query<{ o: string }>('select coach_private.child_own_name($1) o', [me.id])).rows[0].o; if (sorted(theirs) !== sorted(own)) differ.push(`${show(all)}: ${sorted(theirs)} / ${sorted(own)}`);
      const got = await inDb(text, names, own), app = namesIn(text, names, own); if (got.certain !== app.certain || [...got.ask].sort().join() !== [...app.ask].sort().join()) differ.push(`${show(all)}: ${text}: ${JSON.stringify(got)} / ${JSON.stringify(app)}`);
      await db.exec('rollback to savepoint c');
    }
    expect(differ.slice(0, 5)).toEqual([]);
  }, 100_000);
});
