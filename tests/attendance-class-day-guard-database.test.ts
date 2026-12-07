// QA-DEF-2601 (S-17 Given): attendance is saved on the class's local day or later, never for a class whose day has not come.
// DISPOSABLE in-memory Postgres (PGlite); never a hosted project. Fictional data only. Candidate 202612062300 (NOT APPLIED).
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, academy, batch, kid] = [1, 11, 31, 100].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, '.000Z');
async function classAt(sessionId: string, starts: Date, ends: Date) {
  await as(coach);
  await db.query('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [academy, sessionId, batch, iso(starts), iso(ends), 'Room 1', 'scheduled']);
  return `${batch}|${iso(starts)}|${iso(ends)}|scheduled`;
}
const save = (sessionId: string, ctx: string) => as(coach).then(() => db.query<{ r: number }>('select public.save_class_attendance_checked($1,0,$2,$3::jsonb) as r', [sessionId, ctx, JSON.stringify([{ student_id: kid, status: 'present' }])]));

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611290034_coach_plus_p5.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612051810_attendance_no_double_save.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612062300_attendance_class_day_guard.sql', 'utf8'));
  await db.query('insert into auth.users(id) values($1)', [coach]);
}, 120_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query("insert into public.academies(id,owner_id,name,timezone) values($1,$2,$3,'Asia/Kolkata')", [academy, coach, 'Fictional Studio']);
  await db.query('insert into public.batches(id,academy_id,name) values($1,$2,$3)', [batch, academy, 'Fictional Clay']);
  await db.query('insert into public.students(id,academy_id,name) values($1,$2,$3)', [kid, academy, 'Fictional Ria']);
  await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,'2020-01-01')", [academy, kid, batch]);
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

describe('QA-DEF-2601 attendance class-day guard (database)', () => {
  it('ACD-DB-01 a class 25 days ahead is refused with 22023 and nothing is stored', async () => {
    const s = id(51), start = new Date(Date.now() + 25 * 86_400_000);
    const ctx = await classAt(s, start, new Date(start.getTime() + 3_600_000));
    await db.exec('savepoint e');
    await expect(save(s, ctx)).rejects.toMatchObject({ code: '22023', message: expect.stringMatching(/Attendance opens on the class day/) });
    await db.exec('rollback to savepoint e; release savepoint e; reset role');
    expect((await db.query('select count(*)::int as n from public.attendance where session_id=$1', [s])).rows[0]).toEqual({ n: 0 });
    expect((await db.query('select attendance_revision as r from public.class_sessions where id=$1', [s])).rows[0]).toEqual({ r: 0 });
  });
  it('ACD-DB-02 a class on today\'s local day saves (revision 1)', async () => {
    const s = id(52), now = new Date(); const ctx = await classAt(s, now, new Date(now.getTime() + 60_000));
    expect((await save(s, ctx)).rows[0].r).toBe(1);
  });
  it('ACD-DB-03 a past class still saves (Missing attendance list)', async () => {
    const s = id(53), start = new Date(Date.now() - 3 * 86_400_000); const ctx = await classAt(s, start, new Date(start.getTime() + 3_600_000));
    expect((await save(s, ctx)).rows[0].r).toBe(1);
  });
});
