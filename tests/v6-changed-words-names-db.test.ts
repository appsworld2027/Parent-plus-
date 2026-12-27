// QA-DEF-14958 (P311's case on #897, P312): the first words needed the coach's answer about a word, never went, and another child is chosen. Real SQL functions of the names rule on a DISPOSABLE in-memory Postgres; fictional names.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('../src/today/pushNotify', () => ({ notifyFamilies: async () => undefined }));
import { numberFor } from '../src/v6/students/send';
import { sayOrdinary } from '../src/shared/nameAnswers';
import { academy, namesDatabase, owner, shown as batch } from './support/namesDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`, [ria, dev, coach] = [701, 702, 703].map(id);
const FILES = ['202612070600_staff_coach_attendance_writes', '202612231950_v6_rename_student', '202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', '202612251000_v6_names_ask', '202612252300_v6_names_joined', '202612253300_v6_names_answer_stands'];
let db: PGlite;
beforeAll(async () => { ({ db } = await namesDatabase(FILES)); }, 240_000);
afterAll(async () => { await db?.close(); });
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated`);
beforeEach(async () => {
  await db.exec('reset role; begin');
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Ria Fiction'),($3,$2,'Rohan Fiction')`, [ria, academy, dev]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01'),($1,$4,$3,'2020-01-01')`, [academy, ria, batch, dev]);
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'c@example.test',now(),false)`, [coach]);
  await as(owner); await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batch]);
});
afterEach(async () => { await db.exec('rollback; reset role'); });
const client = (who: string, lose = ''): any => ({
  pending: async () => [], coachId: async () => who,
  rpc: async (name: string, a: any) => {
    await as(who); await db.exec('savepoint r'); const k = Object.keys(a); let out: any;
    try { const rows = (await db.query<any>(`select * from public.${name}(${k.map((x, i) => `${x} => $${i + 1}`).join()})`, Object.values(a))).rows; out = { error: null, data: name === 'save_observation' ? rows[0] : name === 'queue_parent_feedback' ? rows.map(r => Object.values(r)[0]) : rows }; }
    catch (e) { await db.exec('rollback to savepoint r'); out = { data: null, error: { code: (e as any).code, message: (e as Error).message } }; }
    if (name === lose) throw new TypeError('Failed to fetch'); return out;
  },
  stored: async (n: string) => { await as(who); const o = (await db.query<any>('select revision from public.observations where id=$1', [n])).rows[0], w = (await db.query("select 1 from public.parent_feedback_handoffs where observation_id=$1 and state<>'cancelled'", [n])).rows; return o ? { revision: Number(o.revision), gone: w.length > 0 } : null; },
});
const kids = [{ id: ria, name: 'Ria Fiction' }, { id: dev, name: 'Rohan Fiction' }], t = ((k: string) => k) as never;
const about = (child: string, text: string) => ({ academy, batch, child, text, starts: [], inClass: kids, everyone: kids, skills: [], milestone: '', ordinary: [] as string[] });
const told = async () => { await db.exec('reset role'); return (await db.query<{ n: string }>("select snapshot->>'note' n from public.parent_feedback_handoffs order by 1")).rows.map(r => r.n); };

for (const old of [false, true]) it(`"Rohanbhai" is no child here${old ? ', said 11 minutes ago' : ''}: the first message is stopped and the new one can go`, async () => {
  const words = 'We sang with Rohanbhai today.', rc = client(owner), first = await numberFor(undefined, { ...about(ria, words), ordinary: ['Rohanbhai'] }, { fresh: id(801) }, rc, t);
  await sayOrdinary(rc, ria, words, ['Rohanbhai']); const put = await rc.rpc('save_observation', { target_academy: academy, target_observation: first.id, expected_revision: 0, target_batch: batch, target_session: null, audience_kind: 'student', recipient_ids: [ria], note_text: words, desired_status: 'recorded' }); expect(put.error?.message ?? 'saved').toBe('saved');
  if (old) await db.exec("reset role; update coach_private.name_answers set answered_at = now() - interval '11 minutes'");
  expect((await numberFor(first, about(dev, 'Drew a tall tree.'), { fresh: id(802) }, rc, t)).id).toBe(id(802)); expect((await rc.stored(first.id)).revision).toBe(2); expect(await told()).toEqual([]);
});
it('asked about by the server, not by the app: the answer is kept with the first number (QA-DEF-14962, P311)', async () => {
  const words = 'We sang with Rohanbhai today.', rc = client(owner), before = await numberFor(undefined, about(ria, words), { fresh: id(811) }, rc, t), first = await numberFor(before, { ...about(ria, words), ordinary: ['Rohanbhai'] }, { fresh: id(812) }, rc, t); expect(first).toMatchObject({ id: id(811), ordinary: ['Rohanbhai'] });
  expect(await numberFor(first, about(ria, words), { fresh: id(813) }, rc, t)).toMatchObject({ id: id(811), ordinary: ['Rohanbhai'] });
});
