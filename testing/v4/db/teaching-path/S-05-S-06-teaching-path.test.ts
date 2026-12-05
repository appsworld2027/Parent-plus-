// S-05 / S-06 on a DISPOSABLE in-memory database (PGlite). Never a live project.
// S-05: a parent sees nothing until the coach approves (shares) a version; a stranger and another academy see nothing.
// S-06: a stage that reads as a promise cannot be stored through a direct call (the client guard cannot be the only guard).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { blocked } from '../../helpers';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, stranger, otherCoach] = [1, 2, 3, 4].map(id);
const [academy, otherAcademy, student, batch, otherBatch, family, child] = [11, 12, 21, 31, 32, 51, 52].map(id);
let db: PGlite;
const as = (user: string) => db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
async function call(sql: string, args: unknown[] = []) { try { await db.query(sql, args); return ''; } catch (e: any) { return String(e.code ?? e.message); } }
const stages = (o: object = {}) => JSON.stringify([{ name: 'Making friends with clay', when: 'First 1-3 months', acts: ['Pinch pots'], signs: ['Rolls a coil'], ...o }]);
const publish = (target: string, s: string) => call('select public.publish_teaching_path($1, $2::jsonb)', [target, s]);

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611290034_teaching_path.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [stranger, 's'], [otherCoach, 'o']] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Child')`, [student, academy]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch'),($3,$4,'Other Batch')`, [batch, academy, otherBatch, otherAcademy]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id) values ($1,$2,$3)`, [academy, student, batch]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fictional Family')`, [family, parent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Fictional Kid')`, [child, family]);
  await db.exec('set session_replication_role = replica');
  await db.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ($1,$2,$3,$4,$5,'p@example.test',now(),$6,$7)`, [academy, student, family, child, parent, coach, id(61)]);
  await db.exec('set session_replication_role = origin');
});

describe('S-05 path hidden from parents until the coach approves', () => {
  it('S-05 D1 before anything is shared the linked parent, a stranger and the other academy coach see zero paths', async () => {
    for (const u of [parent, stranger, otherCoach]) { await as(u); expect((await rows('select * from public.get_parent_teaching_paths()')).length, u).toBe(0); }
  });

  it('S-05 D2 after the coach shares version 1 the linked parent sees exactly that version; the stranger still sees nothing', async () => {
    await as(coach); expect(await publish(batch, stages())).toBe('');
    await as(parent); const seen = await rows('select batch_name, version, stages from public.get_parent_teaching_paths()');
    expect(seen).toHaveLength(1); expect(seen[0].version).toBe(1); expect(seen[0].stages[0].name).toBe('Making friends with clay');
    await as(stranger); expect((await rows('select * from public.get_parent_teaching_paths()')).length).toBe(0);
  });

  it('S-05 D3 the other academy coach cannot publish to this batch, and a signed-out call is refused', async () => {
    await as(otherCoach); expect(await publish(batch, stages({ name: 'Hijack' }))).toBe('42501');
    await db.exec(`reset role; set request.jwt.claim.sub = ''; set role anon;`); expect(await publish(batch, stages())).not.toBe('');
    await as(parent); expect((await rows('select stages from public.get_parent_teaching_paths()'))[0].stages[0].name).toBe('Making friends with clay');
  });

  it('S-05 D4 editing and approving again makes version 2 for parents; sending the same stages twice (a retry) adds no copy', async () => {
    await as(coach); expect(await publish(batch, stages({ name: 'Shaping with a plan' }))).toBe(''); expect(await publish(batch, stages({ name: 'Shaping with a plan' }))).toBe('');
    expect((await rows('select version from public.batch_teaching_paths order by version')).map(r => r.version)).toEqual([1, 2]);
    await as(parent); const seen = await rows('select version from public.get_parent_teaching_paths()'); expect(seen.map(r => r.version)).toEqual([2]);
  });
});

describe('S-06 promise language cannot be stored by a direct call', () => {
  blocked('P44', 'S-06 D1 publish_teaching_path refuses a stage "will master by age 6" with 22023 and stores nothing', async () => {
    await as(coach);
    const before = (await rows('select version from public.batch_teaching_paths')).length;
    expect(await publish(batch, stages({ name: 'will master by age 6' })), 'the promise guard exists only in the app; a direct call stores the promise').toBe('22023');
    expect((await rows('select version from public.batch_teaching_paths')).length).toBe(before);
  }, 'V7');

  blocked('P44', 'S-06 D2 a promise in a sign line is refused by the database as well', async () => {
    await as(coach); expect(await publish(batch, stages({ signs: ['will be fluent by June'] }))).toBe('22023');
  }, 'V7');
});
