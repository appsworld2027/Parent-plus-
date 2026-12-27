// supabase/candidates/202612251300_v6_settle_class_plan.sql on a DISPOSABLE in-memory database. Fictional data only.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, otherOwner, admin] = [1, 2, 3, 4].map(id);
const [academy, foreign, batchA, batchB, batchF] = [11, 12, 31, 32, 33].map(id);
const [s1, s2, s3] = [51, 52, 53].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const rows = async (q: string) => (await db.query<Record<string, unknown>>(q)).rows;
const code = async (q: string) => { await db.exec('savepoint s'); try { await db.query(q); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return String((e as { code?: string }).code); } };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read', '202611290034_teaching_path', '202612161100_fb16_s3_coach_profile']) await db.exec(cand(f));
  await db.exec(readFileSync('supabase/migrations/202612051610_observation_other_child_guard.sql', 'utf8'));
  for (const f of ['202612070330_staff_admin_read', '202612171200_staff_coach_access', '202612070600_staff_coach_attendance_writes', '202612231830_v6_class_kit', '202612231835_v6_class_ages', '202612231840_v6_class_teaching', '202612141820_session_plans', '202612250300_v6_class_lessons', '202612251300_v6_settle_class_plan', '202612251300_v6_settle_class_plan']) await db.exec(cand(f)); // the last one twice: applying it again changes nothing
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [otherOwner, 'x'], [admin, 'a']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$2,'Fictional Chess'),($4,$5,'Fictional Other')`, [batchA, academy, batchB, batchF, foreign]);
  await as(owner); await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]); await db.query(`select public.grant_staff_role($1,'a@example.test','admin',null)`, [academy]);
  await db.exec('reset role');
  await db.query(`insert into public.coach_profile(user_id,gender,expertise) values ($1,'F',array['drawing','chess']),($2,'M',array['phonetics'])`, [owner, coach]);
  const give = (batch: string, of: string, version: number, at: string, names: string[]) => db.query('insert into public.batch_teaching_paths(academy_id,batch_id,version,stages,created_by,created_at) values ($1,$2,$3,$4,$5,$6)', [of, batch, version, JSON.stringify(names.map(name => ({ name, when: 'Week 1', acts: [`${name} lesson`], signs: [] }))), of === academy ? owner : otherOwner, at]);
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ($1,$2,$3,now()-interval '3 days',now()-interval '3 days'+interval '1 hour'),($4,$2,$3,now()-interval '200 days',now()-interval '200 days'+interval '1 hour'),($5,$2,$6,now()+interval '1 day',now()+interval '25 hours')`, [s1, academy, batchA, s2, s3, batchB]);
  await give(batchA, academy, 1, '2026-12-01T00:00:00Z', ['Old']); await give(batchA, academy, 2, '2026-12-10T00:00:00Z', ['Lines', 'Paint']); await give(batchF, foreign, 1, '2026-12-06T00:00:00Z', ['Theirs']);
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

const LESSON = { pack: 'drawing', templateId: 'dr-shown', stages: [], title: 'Shown', own: 'Words of the caller' };
/** The coach's plan for the class held three days ago, saved `ago` before now. The course is approved four days ago. */
const saved = async (ago = '6 days', by = coach, session = s1) => {
  await db.exec(`reset role; update public.batch_teaching_paths set created_at = now() - interval '4 days' where batch_id = '${batchA}'`); await as(by);
  await db.query(`select public.save_session_plan($1,$2,'drawing','approved',$3)`, [batchA, session, JSON.stringify({ pack: 'drawing', templateId: 'dr-old', stages: [], own: 'Private words about Fictional Asha' })]);
  await db.exec(`reset role; set session_replication_role = replica; update public.session_plans set updated_at = now() - interval '${ago}' where session_id = '${session}'; set session_replication_role = origin`);
};
const old = () => rows(`select * from public.v6_old_class_plans('${batchA}')`);
const settle = async (plan: unknown, version: unknown, lesson: unknown = LESSON) => (await db.query<{ ok: boolean }>('select public.v6_settle_class_plan($1,$2,$3) as ok', [plan, version, JSON.stringify(lesson)])).rows[0].ok;
const row = async () => { await db.exec('reset role'); return (await rows(`select version, plan, coach_id from public.session_plans where session_id = '${s1}'`))[0]; };
describe('the old plan of the coach of a class, where the owner answers', () => {
  it('the owner is given it without the coach’s words, and puts the shown lesson in its place; the words and the version stay', async () => {
    await saved(); await as(owner); const [p] = await old(); expect(p).toMatchObject({ session_id: s1, version: 1, plan: { templateId: 'dr-old' } }); expect(JSON.stringify(p)).not.toMatch(/own|Asha/);
    expect(await settle(p.id, 1)).toBe(true); expect(await old()).toEqual([]); // it is no old one any more
    expect(await row()).toEqual({ version: 1, coach_id: coach, plan: { pack: 'drawing', templateId: 'dr-shown', stages: [], title: 'Shown', own: 'Private words about Fictional Asha', batchId: batchA, sessionId: s1 } });
  });
  it('a title the coach reworded, or anything else they wrote into the plan, is not given: only the course, the lesson and the ideas that were added (review P266)', async () => {
    await saved(); const ideas = ['Try this: Leaf prints (10 min)', 'Try this: Two colours (5 min)'];
    const wrote = { pack: 'drawing', templateId: 'dr-old', title: 'For Asha', objective: 'Asha holds the brush', notes: 'Asha cried', own: 'Asha again', materials: ['Asha’s scissors'], observe: ['Asha'], stages: [{ kind: 'explore', title: 'Help Asha with the scissors', minutes: 20, note: 'Asha', steps: [ideas[0], 'Sit beside Asha', 7, { asha: 'Asha' }] }, { kind: 'main', title: 'Asha paints', minutes: 40, steps: [ideas[1]] }, { kind: 'close', title: 'Asha tidies up' }] };
    await db.query(`select set_config('session_replication_role', 'replica', true)`); await db.query('update public.session_plans set plan = $1', [JSON.stringify(wrote)]); await db.query(`select set_config('session_replication_role', 'origin', true)`);
    await as(owner); const [p] = await old(); expect(JSON.stringify(p)).not.toContain('Asha'); expect(p.plan).toEqual({ pack: 'drawing', templateId: 'dr-old', stages: [{ kind: 'explore', title: '', minutes: 0, steps: ideas }] });
  });
  it.each([['no stages', {}], ['stages that are no list', { stages: 'Asha' }], ['steps that are no list', { stages: [{ steps: 'Asha' }] }]])('a plan with %s gives no steps and no error', async (_, odd) => {
    await saved(); await db.query(`select set_config('session_replication_role', 'replica', true)`); await db.query('update public.session_plans set plan = $1', [JSON.stringify({ pack: 'drawing', templateId: 'dr-old', ...odd })]); await db.query(`select set_config('session_replication_role', 'origin', true)`);
    await as(owner); const [p] = await old(); expect(JSON.stringify(p)).not.toContain('Asha'); expect((p.plan as { stages: { steps: unknown[] }[] }).stages[0].steps).toEqual([]);
  });
  it('a plan without words gets none', async () => { await saved(); await db.exec(`set session_replication_role = replica; update public.session_plans set plan = plan - 'own'; set session_replication_role = origin`); await as(owner); const [p] = await old(); expect(await settle(p.id, 1)).toBe(true); expect((await row()).plan).not.toHaveProperty('own'); });
  it('what the coach saved after it was read is never written over', async () => {
    await saved(); await as(owner); const [p] = await old(); await as(coach); await db.query(`select public.save_session_plan($1,$2,'drawing','approved',$3)`, [batchA, s1, JSON.stringify({ pack: 'drawing', templateId: 'dr-new', own: 'Newer' })]);
    await as(owner); expect(await settle(p.id, 1)).toBe(false); expect(await settle(p.id, 2)).toBe(false); expect(await row()).toMatchObject({ version: 2, plan: { templateId: 'dr-new', own: 'Newer' } });
  });
  it.each([['saved after the approval', '2 days', ''], ['a class that has not begun', '6 days', `starts_at = now() + interval '1 day', ends_at = now() + interval '25 hours'`], ['a cancelled class', '6 days', `status = 'cancelled'`], ['a class held before the approval', '6 days', `starts_at = now() - interval '5 days', ends_at = now() - interval '119 hours'`], ['a class of long ago', '40 days', `starts_at = now() - interval '20 days', ends_at = now() - interval '479 hours'`]])('is not touched: %s', async (_, ago, change) => {
    await saved(ago); if (change) await db.exec(`set session_replication_role = replica; update public.class_sessions set ${change} where id = '${s1}'; set session_replication_role = origin`); const before = await row(), [{ id: plan }] = await rows('select id from public.session_plans');
    await as(owner); expect(await old()).toEqual([]); expect(await settle(plan, 1)).toBe(false); expect(await row()).toEqual(before);
  });
  it('the caller’s own plan goes the usual way, not this one', async () => { await saved(); await as(coach); expect(await old()).toEqual([]); });
  it('another academy, an admin and a coach without the class are given nothing and write nothing; a visitor may not ask', async () => {
    await saved(); const [{ id: plan }] = await rows('select id from public.session_plans'), before = await row();
    for (const who of [otherOwner, admin]) { await as(who); expect(await old()).toEqual([]); expect(await settle(plan, 1)).toBe(false); } expect(await row()).toEqual(before);
    await as(null); expect(await code(`select * from public.v6_old_class_plans('${batchA}')`)).toBe('42501'); expect(await code(`select public.v6_settle_class_plan('${plan}', 1, '{}')`)).toBe('42501');
  });
  it('only a lesson is taken', async () => { await saved(); await as(owner); const [p] = await old(); for (const bad of ['{}', '[]', '{"pack":"drawing","templateId":"x"}', '{"pack":"drawing","stages":[]}']) expect(await code(`select public.v6_settle_class_plan('${p.id}', 1, '${bad}')`), bad).toBe('22023'); });
  it('the table stays as closed as it was', async () => { await saved(); await as(owner); expect(await rows('select id from public.session_plans')).toEqual([]); });
});
