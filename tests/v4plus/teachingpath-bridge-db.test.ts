// W2.7 (13.08) candidate supabase/candidates/202612141860_teaching_path_curriculum_version.sql on a DISPOSABLE in-memory
// database only. An approved roadmap's curriculum version is stored with its teaching path version, owner-only, and never
// reaches parents. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherCoach] = [1, 2, 4].map(id);
const [academy, otherAcademy, student, batch, otherBatch, family, child] = [11, 12, 21, 31, 33, 51, 52].map(id);
let db: PGlite;
const as = (user: string) => db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
async function err(sql: string): Promise<string | null> { try { await db.query(sql); return null; } catch (e) { return (e as { code?: string }).code ?? 'error'; } }
const stages = (name: string) => JSON.stringify([{ name, when: 'Week 1', acts: ['Wet-on-wet skies'], signs: [] }]).replace(/'/g, "''");
const pub = async (b: string, name: string, cv: number) => (await rows(`select public.publish_teaching_path_versioned('${b}', '${stages(name)}'::jsonb, ${cv}) as v`))[0].v as number;
const latest = async (b: string) => (await rows(`select * from public.get_coach_teaching_path_curriculum('${b}')`))[0];

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611290034_teaching_path.sql', '202612010050_coach_teaching_path_read.sql', '202612141860_teaching_path_curriculum_version.sql'])
    await db.exec(readFileSync(`supabase/candidates/${f}`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Child')`, [student, academy]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch'),($3,$4,'Other Coach Batch')`, [batch, academy, otherBatch, otherAcademy]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id) values ($1,$2,$3)`, [academy, student, batch]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fictional Family')`, [family, parent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Fictional Kid')`, [child, family]);
  await db.exec('set session_replication_role = replica');
  await db.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ($1,$2,$3,$4,$5,'p@example.test',now(),$6,$7)`, [academy, student, family, child, parent, coach, id(61)]);
  await db.exec('set session_replication_role = origin');
});

describe('13.08 curriculum version stored with the approved teaching path (candidate 1860)', () => {
  it('the owner publishes version 1 with curriculum version 1 and reads it back', async () => {
    await as(coach);
    expect(await pub(batch, 'Colours and water', 1)).toBe(1);
    expect(await latest(batch)).toEqual({ version: 1, curriculum_version: 1 });
  });
  it('a retry with the same stages returns the same version; an older curriculum number never lowers the stored one', async () => {
    await as(coach);
    expect(await pub(batch, 'Colours and water', 1)).toBe(1);
    expect(await pub(batch, 'Colours and water', 2)).toBe(1); // accepted update, same stages: stamped 2
    expect(await pub(batch, 'Colours and water', 1)).toBe(1); // a late retry of the old one
    expect(await latest(batch)).toEqual({ version: 1, curriculum_version: 2 });
  });
  it('new stages make version 2; the earlier version keeps its own curriculum version', async () => {
    await as(coach);
    expect(await pub(batch, 'Skies at sunset', 3)).toBe(2);
    await db.exec('reset role');
    expect(await rows(`select version, curriculum_version from public.batch_teaching_paths where batch_id = '${batch}' order by version`)).toEqual([
      { version: 1, curriculum_version: 2 }, { version: 2, curriculum_version: 3 }]);
  });
  it('refuses a missing or invalid curriculum version (22023) and keeps the existing guards (promise wording)', async () => {
    await as(coach);
    expect(await err(`select public.publish_teaching_path_versioned('${batch}', '${stages('Skies')}'::jsonb, 0)`)).toBe('22023');
    expect(await err(`select public.publish_teaching_path_versioned('${batch}', '${stages('Skies')}'::jsonb, null)`)).toBe('22023');
    expect(await err(`select public.publish_teaching_path_versioned('${batch}', '${stages('Will master shading')}'::jsonb, 1)`)).toBe('22023');
  });
  it('fails closed: another coach cannot publish to or read this batch; anon cannot execute', async () => {
    await as(otherCoach);
    expect(await err(`select public.publish_teaching_path_versioned('${batch}', '${stages('Intruder')}'::jsonb, 1)`)).toBe('42501');
    expect(await rows(`select * from public.get_coach_teaching_path_curriculum('${batch}')`)).toEqual([]);
    await db.exec(`reset role; set role anon;`);
    expect(await err(`select public.publish_teaching_path_versioned('${batch}', '${stages('Anon')}'::jsonb, 1)`)).toBe('42501');
    expect(await err(`select * from public.get_coach_teaching_path_curriculum('${batch}')`)).toBe('42501');
  });
  it('privacy: the parent function returns the same columns as before (no curriculum version); a parent cannot read the coach function', async () => {
    await as(parent);
    const r = await rows('select * from public.get_parent_teaching_paths()');
    expect(r).toHaveLength(1);
    expect(Object.keys(r[0]).sort()).toEqual(['approved_at', 'batch_id', 'batch_name', 'child_id', 'stages', 'version']);
    expect(await rows(`select * from public.get_coach_teaching_path_curriculum('${batch}')`)).toEqual([]);
  });
});
