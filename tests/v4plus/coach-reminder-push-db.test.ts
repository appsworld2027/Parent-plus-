// Requirement 15.07 scheduled push: validates supabase/candidates/202612160400_coach_reminder_push.sql on a DISPOSABLE in-memory database only. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, other, academy, batch] = [1, 2, 10, 11].map(id);
const EP = 'https://fcm.googleapis.com/fcm/send/abc123def456ghi789';
let db: PGlite;
const as = (u: string | null, role = 'authenticated') => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}';` : 'reset request.jwt.claim.sub;'} set role ${role};`);
async function code(sql: string, args: unknown[] = []) { await db.exec('savepoint e'); try { await db.query(sql, args); await db.exec('release savepoint e'); return 'ok'; } catch (e: any) { await db.exec('rollback to savepoint e; release savepoint e'); return String(e.code); } }

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611280030_web_push.sql', '202611300077_academy_holidays.sql', '202612160400_coach_reminder_push.sql']) await db.exec(readFileSync(`supabase/candidates/${f}`, 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id) values ($1),($2)', [coach, other]);
  await db.query(`insert into public.academies(id, owner_id, name) values ($1,$2,'Fictional Studio')`, [academy, coach]);
  await db.query(`insert into public.batches(id, academy_id, name) values ($1,$2,'Little Strokes')`, [batch, academy]);
  await db.query(`insert into public.push_subscriptions(user_id, endpoint, p256dh, auth) values ($1,$2,'p256dhp256dhp256dh','authauthauthauth')`, [coach, EP]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('coach reminder push candidate', () => {
  it('a coach opts in and reads back only their own choice; others see nothing', async () => {
    await as(coach);
    expect(await code(`select public.coach_reminder_prefs_save(true,false,true)`)).toBe('ok');
    expect((await db.query(`select before_class, end_of_day, holiday from public.coach_reminder_prefs`)).rows).toEqual([{ before_class: true, end_of_day: false, holiday: true }]);
    await as(other);
    expect((await db.query(`select * from public.coach_reminder_prefs`).catch(() => ({ rows: [] }))).rows).toEqual([]);
  });
  it('anonymous callers cannot save or read; nothing is granted to anon', async () => {
    await as(null, 'anon');
    expect(await code(`select public.coach_reminder_prefs_save(true,true,true)`)).toBe('42501');
    expect(await code(`select * from public.coach_reminder_prefs`)).toBe('42501');
    expect(await code(`select * from public.coach_reminder_targets()`)).toBe('42501');
    expect(await code(`select public.coach_reminder_claim($1,'k')`, [coach])).toBe('42501');
  });
  it('signed-in coaches cannot call the service-only functions', async () => {
    await as(coach);
    for (const q of [`select * from public.coach_reminder_targets()`, `select public.coach_reminder_claim('${coach}','k')`, `select public.coach_reminder_release('${coach}','k')`, `select public.coach_reminder_inputs('${academy}')`])
      expect(await code(q)).toBe('42501');
  });
  it('targets include only opted-in coaches who have a browser subscription (default is off)', async () => {
    await db.exec('reset role; set role service_role');
    expect((await db.query(`select * from public.coach_reminder_targets()`)).rows).toEqual([]);
    await as(coach); await db.query(`select public.coach_reminder_prefs_save(true,false,false)`);
    await db.exec('reset role; set role service_role');
    const rows = (await db.query<{ user_id: string; academy_id: string; before_class: boolean; endpoint: string }>(`select * from public.coach_reminder_targets()`)).rows;
    expect(rows).toHaveLength(1); expect(rows[0]).toMatchObject({ user_id: coach, academy_id: academy, before_class: true, endpoint: EP });
  });
  it('turning every toggle off removes the coach from the targets', async () => {
    await as(coach); await db.query(`select public.coach_reminder_prefs_save(true,true,true)`); await db.query(`select public.coach_reminder_prefs_save(false,false,false)`);
    await db.exec('reset role; set role service_role');
    expect((await db.query(`select * from public.coach_reminder_targets()`)).rows).toEqual([]);
  });
  it('claim is once per key, rate limited per day, and release allows a retry', async () => {
    await db.exec('reset role; set role service_role');
    const claim = async (k: string) => (await db.query<{ r: string }>(`select public.coach_reminder_claim($1,$2) as r`, [coach, k])).rows[0].r;
    expect(await claim('beforeClass:a')).toBe('ok');
    expect(await claim('beforeClass:a')).toBe('dup');
    await db.query(`select public.coach_reminder_release($1,'beforeClass:a')`, [coach]);
    expect(await claim('beforeClass:a')).toBe('ok');
    for (let n = 0; n < 11; n++) await claim(`k${n}`);
    expect(await claim('one-too-many')).toBe('limited');
  });
  it('inputs carry sessions, batch names, holiday dates and a draft count, and no child data', async () => {
    await db.exec('reset role');
    await db.query(`insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at) values ($1,$2, now() + interval '20 minutes', now() + interval '80 minutes')`, [academy, batch]);
    await db.query(`insert into public.academy_holidays(academy_id,on_date,name,created_by) values ($1,current_date,'Fictional holiday',$2)`, [academy, coach]);
    await db.exec('set role service_role');
    const j = (await db.query<{ j: any }>(`select public.coach_reminder_inputs($1) as j`, [academy])).rows[0].j;
    expect(Object.keys(j).sort()).toEqual(['batchNames', 'drafts', 'holidayDates', 'sessions']);
    expect(j.sessions).toHaveLength(1); expect(Object.values(j.batchNames)).toEqual(['Little Strokes']); expect(j.drafts).toBe(0);
    expect(Object.keys(j.sessions[0]).sort()).toEqual(['attendance_revision', 'batch_id', 'ends_at', 'id', 'room', 'starts_at', 'status']);
  });
  it('every SECURITY DEFINER function has an empty search_path', async () => {
    const r = await db.query<{ proname: string; cfg: string[] | null }>(`select p.proname, p.proconfig as cfg from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'coach_reminder_%' and p.prosecdef`);
    expect(r.rows.length).toBeGreaterThanOrEqual(5);
    for (const row of r.rows) expect(row.cfg?.join(',')).toMatch(/search_path=""|search_path=''/);
  });
});
