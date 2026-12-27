// QA-DEF-13709, the rest: an invited coach could find the names of other classes by saving a note, the page, its answers or a name for the coach, as often as they liked.
// supabase/candidates/202612254450_v6_guesses_counted.sql on a DISPOSABLE in-memory database. V6-R-24, V6-R-27, AGENTS.md A8. Fictional names only. GUESS_RED=1 runs it without that file.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { academy, hidden, mira, namesDatabase, owner, parent, shown } from './support/namesDatabase';
const RED = process.env.GUESS_RED === '1', FILE = '202612254450_v6_guesses_counted', NAMES = ['202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', '202612251000_v6_names_ask', '202612252300_v6_names_joined', '202612253300_v6_names_answer_stands', '202612253500_v6_names_shared', '202612253600_v6_own_name_endings', '202612254300_v6_few_questions', '202612232010_v6_publish_leaves_old_text_out', '202612232140_v6_enquiry_limits', '202612252400_v6_old_text_answers_nobody', '202612252800_v6_page_called', '202612254100_v6_page_address', '202612254120_v6_page_own_name_stays'];
let db: PGlite, key = 7000;
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
beforeAll(async () => { ({ db } = await namesDatabase([...NAMES, ...(RED ? [] : [FILE, FILE])])); }, 240_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
/** One request of the app: whatever is refused is taken back whole, as the server does it. */
const call = async (sql: string, p: unknown[] = []): Promise<string> => { await db.exec('savepoint s'); try { const r = await db.query<Record<string, unknown>>(sql, p); await db.exec('release savepoint s'); const v = Object.values(r.rows[0] ?? {})[0]; return `ok ${v && typeof v === 'object' ? JSON.stringify(v) : String(v)}`; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; } };
const kid = async (name: string, batch: string) => { const k = id(key++); await db.exec('reset role'); await db.query('insert into public.students(id,academy_id,name) values ($1,$2,$3)', [k, academy, name]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01')`, [academy, k, batch]); return k; };
const invite = async (role: 'coach' | 'admin' = 'coach') => { await as(owner); await db.query('select public.grant_staff_role($1,$2,$3,$4::uuid[])', [academy, 'p@example.test', role, role === 'coach' ? [shown] : []]); await as(parent); };
const note = async (text: string, child: string | null = null, state = 'recorded') => (await call('select id from public.save_observation($1,$2,0,$3,null,$4,$5::uuid[],$6,$7)', [academy, id(key++), shown, child ? 'student' : 'batch', [child ?? mira], text, state])).replace(/^ok .*/, 'saved');
const ask = (text: string) => call('select public.v6_words_to_ask($1,null,$2) w', [shown, text]);
const page = async (about: string) => (await call('select public.save_coach_page($1,$2,$3,$4,$5)', ['Drawing', about, '5 to 9', 'Fictional Area', ''])).replace(/^ok .*/, 'saved');
/** Hours pass: for the counter that outlives a refusal and for the questions. */
const later = async (hours: number) => { await db.exec('reset role'); await db.exec(`do $$ declare s record; begin for s in select c.oid::regclass r from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'coach_private' and c.relname like 'name\\_refused\\_%' and c.relkind = 'S' loop execute format('select setval(%L, greatest(1, last_value - (%s::bigint << 35))) from %s', s.r, ${hours / 4}, s.r); end loop; update coach_private.name_questions set asked_at = asked_at - interval '${hours} hours'; end $$`); await as(parent); };
const elsewhere = 'Aarav Vihaan Zoya Kabir Rohan Zarina Farhan Imran Neelam Yashika Dhruv Kiaan Zubin Simran Harpreet Kavin Nisha Pooja Tanvi Navya Saraswati Myra Diya Kavya Rohit Tejas Vedant Arush Lakshmi Oviya'.split(' ');
const nobody = ['Mortimer', 'Quillon', 'Bartholomew', 'Xanthe'];
const NAMED = '22023 A message to a class cannot name a child. Take the name out.', SAME = `P0409 A word may be a child's name. Say whether it is, or use another word.`;

it('twenty refused notes a day; then a name and any other unknown word get one and the same answer', async () => {
  for (const n of elsewhere) await kid(n, hidden); await invite();
  for (const n of elsewhere.slice(0, 20)) expect(await note(`${n} paints a river`)).toBe(NAMED);
  for (const n of [...elsewhere.slice(20), ...nobody]) expect([n, await note(`${n} paints well`)]).toEqual([n, SAME]);
  // About one child too. Messages to a class go through the same function: testing/v6/p333/doors.py, on PostgreSQL 16 with every file.
  for (const n of ['Oviya', 'Quillon']) { expect(await note(`Mira sat with ${n}`, mira)).toBe(SAME); }
  // Saying that the word is an ordinary one does not open it either.
  await call('select public.v6_ordinary_words($1,$2,$3)', [academy, 'Quillon paints well', ['Quillon']]); expect(await note('Quillon paints well')).toBe(SAME);
});
it('ordinary notes go on working after that, a draft keeps every word, and it ends by itself', async () => {
  for (const n of elsewhere) await kid(n, hidden); await invite(); for (const n of elsewhere.slice(0, 20)) await note(`${n} ran`);
  for (const t of ['We painted a big tree today. Please bring crayons and a water bottle at 5 pm!', 'Holiday: No class on Mon 5 Jan.', 'Class update: Beginners is cancelled this Friday.', 'Great work, everyone 🎉 See you next week.']) expect([t, await note(t)]).toEqual([t, 'saved']);
  expect(await note('Mira listened well and was kind to her friends', mira)).toBe('saved'); expect(await note('Zoya paints well', null, 'draft')).toBe('saved');
  await later(20); expect(await note('Quillon paints well')).toBe(SAME);
  await later(8); expect(await note('Quillon paints well')).toBe('saved'); expect(await note('Zoya paints well')).toBe(NAMED);
});
it('one count for every door: notes, questions, the page, its answers and names of the coach', async () => {
  for (const n of elsewhere) await kid(n, hidden); await invite(); let i = 0; const next = () => elsewhere[i++]; expect(await page('We draw every week and learn together')).toBe('saved');
  for (let r = 0; r < 4; r++) {
    expect(await note(`${next()} ran`)).toBe(NAMED); expect(await ask(`${next()}qz ran`)).toMatch(/^ok \["/); expect(await page(`${next()} paints with us every week`)).toBe('22023 Do not name children on this page');
    expect(await call('select public.save_coach_faq($1)', [{ bring: `Bring ${next()}` }])).toContain('Do not name children'); expect(await call(`insert into public.coach_persona(user_id,display_name) values ($1,$2) on conflict (user_id) do update set display_name = excluded.display_name`, [parent, next()])).toContain('Do not name children');
  }
  expect(await ask('Quillon ran')).toBe('22023 Too many questions. Try again tomorrow.');
  for (const n of ['Oviya', 'Quillon']) {
    expect(await note(`${n} ran`)).toBe(SAME); expect(await page(`${n} paints with us every week`)).toBe('22023 Do not name children on this page');
    expect(await call('select public.save_coach_faq($1)', [{ bring: `Bring ${n}` }])).toBe('22023 Do not name children on anything parents or the public see.');
    expect(await call(`insert into public.coach_persona(user_id,display_name) values ($1,$2) on conflict (user_id) do update set display_name = excluded.display_name`, [parent, n])).toBe('22023 Do not name children on anything parents or the public see.');
  }
  expect(await page('We draw every week and learn new colours together')).toBe('saved'); expect(await call('select public.save_coach_faq($1)', [{ bring: 'Bring a water bottle' }])).toMatch(/^ok/);
});
it('many names in one save of the page are many guesses, not one', async () => {
  for (const n of elsewhere) await kid(n, hidden); await invite(); await page('We draw every week and learn new colours together');
  const many = (from: number) => ({ slug: null, programmes: [0, 1, 2].map(p => ({ name: 'Drawing', outcomes: elsewhere.slice(from + p * 4, from + p * 4 + 4) })) });
  expect(await call('select public.save_coach_page_v2($1)', [many(0)])).toMatch(/^ok/); expect(await call('select public.save_coach_page_v2($1)', [many(12)])).toBe('22023 Do not name children on anything parents or the public see.');
  expect(await note('Quillon ran')).toBe(SAME);
});
it('a question that hides behind a word of the own class is counted: Mira would be asked about, unless the other word is a child', async () => {
  for (const n of elsewhere) await kid(n, hidden); await invite();
  expect(await ask('Quillon and Miraqz')).toBe('ok ["Miraqz"]'); let last = ''; for (const n of elsewhere) last = await ask(`${n} and Miraqz`);
  expect(last).toBe('22023 Too many questions. Try again tomorrow.'); expect(await note('Quillon ran')).toBe(SAME);
});
it('the web address is a door too, whatever the spelling of the name; after the limit it is made without one (P331, G1)', async () => {
  for (const n of elsewhere) await kid(n, hidden); await invite(); await page('We draw every week and learn new colours together');
  const address = async (n: string) => { await db.exec('reset role'); await db.query('update public.profiles set display_name = $2 where id = $1', [parent, `${n.slice(0, 2)},${n.slice(2)}`]); await as(parent); await call(`select public.save_coach_page_v2('{"slug":""}')`); return (await call(`select public.publish_coach_page() -> 'v2' ->> 'slug'`)).replace(/^ok /, ''); };
  expect(await address('Quillon')).toBe('quillon-classes'); for (const n of elsewhere.slice(0, 20)) expect(await address(n)).toMatch(/^coach-/);
  for (const n of ['Oviya', 'Quillon']) expect(await address(n)).toMatch(/^coach-/); expect(await note('Quillon ran')).toBe(SAME);
});
it('a request that fails after its answer was made is counted all the same: the caller can make it fail and read the answer in the error (P335, G5)', async () => {
  for (const n of elsewhere) await kid(n, hidden); await invite(); await page('We draw every week and learn new colours together');
  /** The answer is seen, and everything written with it is taken back. */
  const undone = async (sql: string, p: unknown[] = []) => { await db.exec('savepoint u'); const r = await call(sql, p); await db.exec('rollback to savepoint u; release savepoint u'); return r; };
  for (const n of elsewhere.slice(0, 10)) expect(await undone('select public.v6_words_to_ask($1,null,$2) w', [shown, `${n}qz ran`])).toBe(`ok ["${n}qz"]`);
  for (const n of elsewhere.slice(10, 20)) { await db.exec('reset role'); await db.query('update public.profiles set display_name = $2 where id = $1', [parent, `${n.slice(0, 2)},${n.slice(2)}`]); await as(parent); await call(`select public.save_coach_page_v2('{"slug":""}')`); expect(await undone(`select public.publish_coach_page() -> 'v2' ->> 'slug'`)).toMatch(/^ok coach-/); }
  expect(await undone('select public.v6_words_to_ask($1,null,$2) w', [shown, 'Oviyaqz ran'])).toBe('22023 Too many questions. Try again tomorrow.'); expect(await note('Quillon ran')).toBe(SAME);
});
it('one unlucky word does not cost an honest coach the day: what was told already costs nothing again (P331, G2)', async () => {
  await kid('Dev', hidden); await invite();
  for (let i = 0; i < 25; i++) { const t = `Mira is devoted, page ${'abcdefghijklmnopqrstuvwxy'[i]}`; expect(await note(t, mira)).toBe(SAME); if (i % 6 === 0) expect(await call('select public.v6_words_to_ask($1,$2,$3) w', [shown, mira, t])).toBe('ok ["devoted"]'); await call('select public.v6_ordinary_words($1,$2,$3)', [mira, t, ['devoted']]); expect(await note(t, mira)).toBe('saved'); }
  expect(await note('Quillon ran')).toBe('saved');
});
it('names of children the coach teaches cost nothing, however often', async () => {
  for (const n of elsewhere) await kid(n, shown); await kid('Bhairavi', hidden); await invite();
  for (const n of elsewhere) expect(await note(`${n} ran`)).toBe(NAMED); expect(await note('Quillon ran')).toBe('saved'); expect(await note('Bhairavi ran')).toBe(NAMED);
});
it('a name of the own class does not hide a guess: a different answer is a counted answer', async () => {
  for (const n of elsewhere) await kid(n, hidden); await invite();
  for (const n of elsewhere.slice(0, 20)) expect(await note(`Miraqz and ${n}`)).toBe(NAMED);
  expect(await note('Quillon ran')).toBe(SAME);
});
it('words that everyone uses and that begin like a name have an end too: five more refusals, then every note gets that answer until the day is over', async () => {
  for (const n of [...elsewhere, 'Sidh']) await kid(n, hidden); await kid('Paint', hidden); await invite(); for (const n of elsewhere.slice(0, 20)) await note(`${n} ran`);
  for (let i = 0; i < 5; i++) expect(await note('We paint a tree')).toBe(SAME);
  expect(await note('Please bring a water bottle')).toBe(SAME); await later(28); expect(await note('Please bring a water bottle')).toBe('saved');
});
it('the owner and an Admin, who read every name, are never counted', async () => {
  for (const n of elsewhere) await kid(n, hidden); await as(owner);
  for (const n of [...elsewhere, ...elsewhere]) expect(await note(`${n} ran`)).toBe(NAMED); expect(await note('Quillon ran')).toBe('saved');
  await invite('admin'); for (const n of elsewhere) expect(await note(`${n} ran`)).toBe(NAMED); expect(await note('Quillon ran')).toBe('saved');
});
it('a request that may only read learns nothing: it stops before the name is looked at', async () => {
  await kid('Zoya', hidden); await invite(); await db.exec('commit'); await as(parent);
  const reads = async (t: string) => { await db.exec('begin read only'); const r = await note(t); await db.exec('rollback'); return r; };
  const [a, b] = [await reads('Zoya ran'), await reads('Quillon ran')]; await db.exec('begin'); expect(a).toMatch(/^25006/); expect(a).toBe(b);
});
it('nobody reads or moves the counter, and it holds no word', async () => {
  await invite(); await note('Zoya ran'); await db.exec('reset role');
  const seqs = (await db.query<{ n: string }>(`select c.relname n from pg_class c join pg_namespace s on s.oid = c.relnamespace where s.nspname = 'coach_private' and c.relname like 'name\\_refused\\_%'`)).rows.map(r => r.n); expect(seqs).toContain(`name_refused_${parent.replace(/-/g, '')}`);
  await as(parent); for (const q of [`select setval('coach_private.${seqs[0]}', 1)`, `select last_value from coach_private.${seqs[0]}`, 'select coach_private.name_guesses(-20)', `select coach_private.name_unsure('x','{}')`]) expect(await call(q)).toMatch(/^42501/);
});
