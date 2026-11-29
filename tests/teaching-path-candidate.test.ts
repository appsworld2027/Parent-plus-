// Validates supabase/candidates/202611290034_teaching_path.sql on a DISPOSABLE in-memory database only (TP-20..28).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, stranger, otherCoach, unlinked] = [1, 2, 3, 4, 5].map(id);
const [academy, otherAcademy, student, otherStudent, batch, otherBatch, family, child, family2, child2] = [11, 12, 21, 22, 31, 32, 51, 52, 53, 54].map(id);
let db: PGlite;
const as = (user: string) => db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const stages = (name: string) => JSON.stringify([{ name, when: 'First 1-3 months', acts: ['Roll clay'], signs: ['Touches clay'] }]).replace(/'/g, "''");
const publish = (target: string, st: string) => ok(`select public.publish_teaching_path('${target}', '${st}'::jsonb)`);

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611290034_teaching_path.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [stranger, 's'], [otherCoach, 'o'], [unlinked, 'u']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Child'),($3,$2,'Fictional Other')`, [student, academy, otherStudent]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch'),($3,$2,'Fictional Other Batch')`, [batch, academy, otherBatch]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id) values ($1,$2,$3),($1,$4,$5)`, [academy, student, batch, otherStudent, otherBatch]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fictional Family'),($3,$4,'Fictional Unlinked','Fictional Family 2')`, [family, parent, family2, unlinked]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Fictional Kid'),($3,$4,'Fictional Kid 2')`, [child, family, child2, family2]);
  await db.exec('set session_replication_role = replica');
  await db.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ($1,$2,$3,$4,$5,'p@example.test',now(),$6,$7)`, [academy, student, family, child, parent, coach, id(61)]);
  await db.exec('set session_replication_role = origin');
});

describe('teaching path candidate', () => {
  it('TP-20 before anything is published a parent sees nothing', async () => {
    await as(parent); expect((await rows('select * from public.get_parent_teaching_paths()')).length).toBe(0);
  });
  it('TP-21 the owning coach publishes; version 1 then version 2', async () => {
    await as(coach);
    expect(await publish(batch, stages('Making friends with clay'))).toBe(true);
    expect(await publish(batch, stages('Shaping with a plan'))).toBe(true);
    expect((await rows('select version from public.batch_teaching_paths order by version')).map(r => r.version)).toEqual([1, 2]);
  });
  it('TP-22 the linked parent sees ONLY the latest version', async () => {
    await as(parent);
    const list = await rows('select batch_name, version, stages from public.get_parent_teaching_paths()');
    expect(list.length).toBe(1);
    expect(list[0].version).toBe(2); expect(list[0].batch_name).toBe('Fictional Batch');
    expect(list[0].stages[0].name).toBe('Shaping with a plan');
  });
  it('TP-23 a parent cannot read the table directly (no older versions)', async () => {
    await as(parent); expect((await rows('select * from public.batch_teaching_paths')).length).toBe(0);
  });
  it('TP-24 a path for a batch the child is not in stays hidden', async () => {
    await as(coach); expect(await publish(otherBatch, stages('Other batch path'))).toBe(true);
    await as(parent); expect((await rows('select stages from public.get_parent_teaching_paths()')).some(r => JSON.stringify(r.stages).includes('Other batch'))).toBe(false);
  });
  it('TP-25 an unrelated parent and a stranger see nothing', async () => {
    await as(unlinked); expect((await rows('select * from public.get_parent_teaching_paths()')).length).toBe(0);
    await as(stranger); expect((await rows('select * from public.get_parent_teaching_paths()')).length).toBe(0);
    expect((await rows('select * from public.batch_teaching_paths')).length).toBe(0);
  });
  it('TP-26 another academy coach cannot publish to or read this batch', async () => {
    await as(otherCoach); expect(await publish(batch, stages('Intrusion'))).toBe(false);
    expect((await rows('select * from public.batch_teaching_paths')).length).toBe(0);
  });
  it('TP-27 a parent cannot publish; direct writes are refused', async () => {
    await as(parent); expect(await publish(batch, stages('Parent post'))).toBe(false);
    await as(coach);
    expect(await ok(`insert into public.batch_teaching_paths(academy_id,batch_id,version,stages,created_by) values ('${academy}','${batch}',9,'[]','${coach}')`)).toBe(false);
  });
  it('TP-28 invalid stages are refused and nothing is written', async () => {
    await as(coach);
    expect(await publish(batch, '[]')).toBe(false);
    expect(await publish(batch, '{"a":1}')).toBe(false);
    expect(await publish(batch, JSON.stringify([{ name: '', when: '', acts: [], signs: [] }]))).toBe(false);
    expect(await publish(batch, JSON.stringify([{ name: 'x'.repeat(121), when: '', acts: [], signs: [] }]))).toBe(false);
    expect(await publish(batch, JSON.stringify(Array.from({ length: 7 }, () => ({ name: 'a', when: '', acts: [], signs: [] }))))).toBe(false);
    expect(await publish(batch, JSON.stringify([{ name: 'a', when: '', acts: Array(7).fill('x'), signs: [] }]))).toBe(false);
    expect((await rows(`select count(*)::int n from public.batch_teaching_paths where batch_id='${batch}'`))[0].n).toBe(2);
  });
  it('TP-29 only the latest 20 versions are kept', async () => {
    await as(coach);
    for (let i = 0; i < 20; i++) expect(await publish(otherBatch, stages(`Round ${i}`))).toBe(true);
    const v = (await rows(`select version from public.batch_teaching_paths where batch_id='${otherBatch}' order by version`)).map(r => r.version);
    expect(v.length).toBe(20); expect(v[19]).toBe(21);
  });
  it('TP-37 stages with missing keys are refused (review finding 1)', async () => {
    await as(coach);
    for (const bad of ['[{}]', '[{"name":"A"}]', '[{"when":"x","acts":[],"signs":[]}]', '[{"name":"A","when":"x","signs":[]}]', '[{"name":"A","when":"x","acts":[]}]'])
      expect(await publish(otherBatch, bad), bad).toBe(false);
  });
  it('TP-38 extra keys are dropped before storing (review finding 6)', async () => {
    await as(coach);
    expect(await publish(batch, JSON.stringify([{ name: 'Kept', when: '', acts: [], signs: [], junk: 'x'.repeat(5000) }]))).toBe(true);
    const r = await rows(`select stages from public.batch_teaching_paths where batch_id='${batch}' order by version desc limit 1`);
    expect(Object.keys(r[0].stages[0]).sort()).toEqual(['acts', 'name', 'signs', 'when']);
  });
  it('TP-39 publishing identical stages again returns the same version (review finding 3)', async () => {
    await as(coach);
    const st = JSON.stringify([{ name: 'Same again', when: '', acts: [], signs: [] }]);
    const a = (await rows(`select public.publish_teaching_path('${batch}', '${st}'::jsonb) v`))[0].v;
    const b = (await rows(`select public.publish_teaching_path('${batch}', '${st}'::jsonb) v`))[0].v;
    expect(b).toBe(a);
  });
  it('TP-40 an ended enrolment or archived batch no longer shows the path to the parent (review finding 2)', async () => {
    await as(parent); expect((await rows('select * from public.get_parent_teaching_paths()')).length).toBe(1);
    await db.exec(`reset role; update public.enrolments set starts_on = current_date - 10, ends_on = current_date - 1 where student_id='${student}'`);
    await as(parent); expect((await rows('select * from public.get_parent_teaching_paths()')).length).toBe(0);
    await db.exec(`reset role; update public.enrolments set ends_on = null where student_id='${student}'; update public.batches set archived_at = now() where id='${batch}'`);
    await as(parent); expect((await rows('select * from public.get_parent_teaching_paths()')).length).toBe(0);
    await db.exec(`reset role; update public.batches set archived_at = null where id='${batch}'`);
    await as(parent); expect((await rows('select * from public.get_parent_teaching_paths()')).length).toBe(1);
  });
});
