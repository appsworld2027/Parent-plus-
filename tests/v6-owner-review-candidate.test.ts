// An invited coach's saved message and the owner's answer: supabase/candidates/202612231920_v6_owner_review.sql, on a DISPOSABLE in-memory database. Fictional data only. V6-R-24, V6-R-26.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, otherOwner] = [1, 2, 3].map(id), [academy, foreign, batchA, batchB] = [11, 12, 31, 32].map(id), [ria, dev] = [21, 22].map(id), [one, mine, draft] = [71, 72, 73].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const rows = async (q: string) => (await db.query<Record<string, unknown>>(q)).rows;
const code = async (q: string) => { await db.exec('savepoint s'); try { await db.query(q); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return String((e as { code?: string }).code); } };
const note = (o: string, b: string, who: string, kids: string[], text: string, status = 'recorded') => `select public.save_observation('${academy}','${o}',0,'${b}',null,'${who}',array[${kids.map(k => `'${k}'`).join()}]::uuid[],'${text}','${status}')`;

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read']) await db.exec(cand(f));
  await db.exec(readFileSync('supabase/migrations/202612051610_observation_other_child_guard.sql', 'utf8'));
  for (const f of ['202612070330_staff_admin_read', '202612171200_staff_coach_access', '202612231920_v6_owner_review', '202612231920_v6_owner_review']) await db.exec(cand(f)); // the last one twice: re-runnable
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [otherOwner, 'x']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$2,'Fictional Chess')`, [batchA, academy, batchB]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Ria'),($3,$2,'Fictional Dev')`, [ria, academy, dev]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01'),($1,$4,$5,'2020-01-01')`, [academy, ria, batchA, dev, batchB]);
  await as(owner);
  await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]);
  await db.query(note(one, batchA, 'student', [ria], 'Held her balance.'));
  await db.exec('reset role');
}, 60_000);
const queue = (o: string, kids: string[], media = `'{}'`) => `select public.queue_parent_feedback('${academy}','${o}',1,'${o}',array[${kids.map(k => `'${k}'`).join()}]::uuid[],${media}::uuid[])`;
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

const ask = (o: string) => `select public.v6_ask_owner('${o}')`, list = `select id, note, revision, audience, student_ids, coach_name from public.v6_waiting_for_owner('${academy}')`, back = (o: string) => `select public.v6_give_back('${o}')`, returned = `select id, note from public.v6_given_back('${academy}')`;
const saved = async () => { await as(coach); await db.query(note(mine, batchA, 'student', [ria], 'Tried hard.')); await db.query(ask(mine)); };

describe('waiting for the owner', () => {
  it('older staff feedback does not count; a marked note does, once, with its exact words, child and coach', async () => {
    await db.query(`insert into public.profiles(id,display_name) values ('${coach}','Fictional Coach') on conflict (id) do update set display_name=excluded.display_name`);
    await as(coach); await db.query(note(mine, batchA, 'student', [ria], 'Tried hard.')); await as(owner); expect(await rows(list)).toEqual([]);
    await as(coach); await db.query(ask(mine)); await db.query(ask(mine)); await as(owner);
    expect(await rows(list)).toEqual([{ id: mine, note: 'Tried hard.', revision: 1, audience: 'student', student_ids: [ria], coach_name: 'Fictional Coach' }]);
  });
  it('asking sends nothing; the owner’s own send takes it off the list', async () => {
    await saved(); await db.exec('reset role'); expect(await rows('select 1 from public.parent_feedback_handoffs')).toEqual([]);
    await as(owner); expect(await code(queue(mine, [ria]))).toBe(''); expect(await rows(list)).toEqual([]); expect(await code(back(mine))).toBe('P0409');
  });
  it('words changed after the owner opened them are not sent', async () => {
    await saved(); await db.query(`select public.save_observation('${academy}','${mine}',1,'${batchA}',null,'student',array['${ria}']::uuid[],'Other words.','recorded')`);
    await as(owner); expect(['40001', 'P0409']).toContain(await code(queue(mine, [ria]))); expect((await rows(list))[0]).toMatchObject({ note: 'Other words.', revision: 2 });
  });
  it('"not sent" gives it back to its coach, deletes nothing, and goes away when read', async () => {
    await saved(); await as(owner); await db.query(back(mine)); expect(await rows(list)).toEqual([]);
    await as(coach); expect(await rows(returned)).toEqual([{ id: mine, note: 'Tried hard.' }]); await db.query(ask(mine)); await as(owner); expect(await rows(list)).toEqual([]);
    await as(coach); await db.query(`select public.v6_give_back_seen('${mine}')`); expect(await rows(returned)).toEqual([]); await db.exec('reset role'); expect(await rows(`select note from public.observations where id='${mine}'`)).toEqual([{ note: 'Tried hard.' }]);
  });
  it('given back, then sent from an old screen: the coach is not told that no parent has seen it (review of #748)', async () => {
    await saved(); await as(owner); await db.query(back(mine)); expect(await code(queue(mine, [ria]))).toBe(''); await as(coach); expect(await rows(returned)).toEqual([]);
  });
});
describe('who may', () => {
  it('a coach marks only a recorded note of their own, and cannot read or answer the owner’s list', async () => {
    await as(coach); await db.query(note(draft, batchA, 'student', [ria], 'Not yet.', 'draft')); expect(await code(ask(draft))).toBe('P0409'); expect(await code(ask(one))).toBe('42501'); expect(await code(list)).toBe('42501');
    await saved(); expect(await code(back(mine))).toBe('42501'); await as(owner); expect(await code(ask(one))).toBe('42501'); expect(await rows(returned)).toEqual([]);
  });
  it('another academy and a visitor get nothing; nobody touches the table', async () => {
    await saved(); expect(await code('select 1 from public.feedback_for_owner')).toBe('42501');
    await as(otherOwner); for (const q of [list, back(mine), ask(mine), `select public.v6_give_back_seen('${mine}')`]) expect(await code(q)).toBe('42501'); expect(await rows(returned)).toEqual([]);
    await as(null); for (const q of [list, back(mine), ask(mine), returned, `select public.v6_give_back_seen('${mine}')`]) expect(await code(q)).toBe('42501');
  });
});
