// QA-DEF-13709: an invited coach could read out the first names of the whole academy with v6_words_to_ask, about 4,000 guesses in ten minutes. supabase/candidates/202612254300_v6_few_questions.sql on a DISPOSABLE in-memory database.
// V6-R-24, V6-R-27, AGENTS.md A8. Fictional names only. FEW_RED=1 runs it without that file.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { academy, hidden, mira, namesDatabase, owner, parent, shown } from './support/namesDatabase';
const RED = process.env.FEW_RED === '1', FILE = '202612254300_v6_few_questions';
let db: PGlite, key = 7000;
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
beforeAll(async () => { ({ db } = await namesDatabase(['202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', '202612251000_v6_names_ask', '202612252300_v6_names_joined', '202612253300_v6_names_answer_stands', '202612253500_v6_names_shared', '202612253600_v6_own_name_endings', ...(RED ? [] : [FILE, FILE])])); }, 240_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const ask = async (text: string, child: string | null = null): Promise<string[] | null | string> => { await db.exec('savepoint s'); try { const r = (await db.query<{ w: string[] | null }>('select public.v6_words_to_ask($1,$2,$3) w', [shown, child, text])).rows[0].w; await db.exec('release savepoint s'); return r; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; } };
const kid = async (name: string, batch: string) => { const k = id(key++); await db.exec('reset role'); await db.query('insert into public.students(id,academy_id,name) values ($1,$2,$3)', [k, academy, name]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01')`, [academy, k, batch]); return k; };
const invite = async (role: 'coach' | 'admin' = 'coach') => { await as(owner); await db.query('select public.grant_staff_role($1,$2,$3,$4::uuid[])', [academy, 'p@example.test', role, role === 'coach' ? [shown] : []]); await as(parent); };
const elsewhere = 'Aarav Vihaan Zoya Kabir Rohan Zarina Farhan Imran Neelam Yashika Dhruv Kiaan Zubin Simran Harpreet Kavin Nisha Pooja Tanvi Navya Saraswati Myra Diya Kavya Rohit Tejas Vedant Arush Lakshmi Oviya'.split(' ');

it('an invited coach learns at most twenty words a day that sound like children of other classes', async () => {
  for (const n of elsewhere) await kid(n, hidden); await invite();
  const told = new Set<string>(); let last: unknown;
  for (const n of elsewhere) { last = await ask(`${n}qz ran`); if (Array.isArray(last)) last.forEach(w => told.add(w)); }
  expect(told.size).toBe(20); expect(last).toMatch(/^22023 Too many questions/);
  // Past the limit every question is refused alike: the answer tells nothing.
  expect(await ask('Mortimer ran')).toBe(last);
  // Ten minutes later it is still the same day, and tomorrow there is a new one.
  await db.exec(`reset role; update coach_private.name_questions set asked_at = asked_at - interval '20 minutes'`); await as(parent); expect(await ask('Oviyaqz ran')).toMatch(/^22023/);
  await db.exec(`reset role; update coach_private.name_questions set asked_at = asked_at - interval '1 day'`); await as(parent); expect(await ask('Oviyaqz ran')).toEqual(['Oviyaqz']);
});
it('an answer that is held back, because too many words sound like a child, counts too', async () => {
  for (const n of elsewhere) await kid(n, hidden); await invite();
  for (let i = 0; i < 24; i += 6) expect(await ask(elsewhere.slice(i, i + 6).map(n => `${n}qz`).join('. '))).toBeNull();
  expect(await ask('Aaravqz ran')).toMatch(/^22023 Too many questions/);
});
it('ordinary work is not held up: the same word again, and the children the coach teaches, cost nothing', async () => {
  await kid('Dev', hidden); for (const n of elsewhere) await kid(n, shown); await invite();
  for (let i = 0; i < 20; i++) expect(await ask(`A devoted week ${i}`)).toEqual(['devoted']);
  await db.exec(`reset role; update coach_private.name_questions set asked_at = asked_at - interval '11 minutes'`); await as(parent);
  for (const n of elsewhere.slice(0, 25)) expect(await ask(`${n}qz ran`)).toEqual([`${n}qz`]);
  expect(await ask('Mira was devoted', mira)).toEqual(['devoted']);
});
it('who may read every name is not limited by the day: the owner and an Admin', async () => {
  for (const n of elsewhere) await kid(n, hidden); await as(owner); for (const n of elsewhere) expect(await ask(`${n}qz ran`)).toEqual([`${n}qz`]);
  await invite('admin'); for (const n of elsewhere.slice(0, 25)) expect(await ask(`${n}qz ran`)).toEqual([`${n}qz`]);
});
it('nobody reads what is kept, and no word stands in it', async () => {
  await kid('Zarina', hidden); await invite(); await ask('Zarinaqz ran'); await db.exec('savepoint t'); await expect(db.query('select * from coach_private.name_questions')).rejects.toThrow(/permission denied/); await db.exec('rollback to savepoint t; reset role');
  expect(JSON.stringify((await db.query('select * from coach_private.name_questions')).rows)).not.toMatch(/zarina/i);
});
