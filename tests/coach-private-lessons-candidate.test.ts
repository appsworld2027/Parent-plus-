// S-16 own-slot source: candidate 202612051870_coach_private_lessons on a DISPOSABLE database (PGlite). Fictional data only.
// The coach's own private lessons are visible to the academy owner who wrote them, never to another academy, a parent or anon.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, parent, academy, foreign] = [1, 2, 3, 11, 12].map(id);
const CANDIDATE = 'supabase/candidates/202612051870_coach_private_lessons.sql';
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const insert = (academyId: string, date = '2035-03-10', start = '16:30', end = '17:30', place = 'Lake Park') =>
  `insert into public.coach_private_lessons(academy_id, lesson_date, start_time, end_time, place) values ('${academyId}','${date}','${start}','${end}','${place}')`;

beforeAll(async () => { db = await supabaseDatabase(); const sql = readFileSync(CANDIDATE, 'utf8'); await db.exec(sql); await db.exec(sql); /* replay-safe */ });
beforeEach(async () => {
  await db.exec('reset role; begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'o@example.test',now()),($2,'x@example.test',now()),($3,'p@example.test',now())`, [owner, other, parent]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, other]);
});
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('S-16 coach_private_lessons (candidate 202612051870)', () => {
  it('the academy owner adds, reads, changes and removes their own private lesson; coach_id is the signed-in user', async () => {
    await as(owner);
    expect(await err(insert(academy))).toBe('');
    const rows = (await db.query<{ coach_id: string; place: string; s: string; e: string; d: string }>(`select coach_id, place, start_time::text s, end_time::text e, lesson_date::text d from public.coach_private_lessons`)).rows;
    expect(rows).toEqual([{ coach_id: owner, place: 'Lake Park', s: '16:30:00', e: '17:30:00', d: '2035-03-10' }]);
    expect(await err(`update public.coach_private_lessons set place='Hill School'`)).toBe('');
    expect((await db.query<{ place: string }>('select place from public.coach_private_lessons')).rows[0].place).toBe('Hill School');
    expect(await err('delete from public.coach_private_lessons')).toBe('');
    expect((await db.query('select 1 from public.coach_private_lessons')).rows).toHaveLength(0);
  });
  it('another academy owner cannot write into or read from this academy', async () => {
    await as(other); expect(await err(insert(academy))).toMatch(/row-level security|permission denied/);
    await as(owner); await db.query(insert(academy));
    await as(other); expect((await db.query('select * from public.coach_private_lessons')).rows).toHaveLength(0);
    expect(await err(`update public.coach_private_lessons set place='X'`)).toBe('');
    await as(owner); expect((await db.query<{ place: string }>('select place from public.coach_private_lessons')).rows[0].place).toBe('Lake Park');
  });
  it('a parent (signed in, not the owner) and anon never read a private lesson', async () => {
    await as(owner); await db.query(insert(academy));
    await as(parent); expect((await db.query('select * from public.coach_private_lessons')).rows).toHaveLength(0);
    await db.exec(`reset role; set request.jwt.claim.sub=''; set role anon`);
    expect(await err('select * from public.coach_private_lessons')).toMatch(/permission denied/);
  });
  it('coach_id cannot be set to someone else', async () => {
    await as(owner);
    expect(await err(`insert into public.coach_private_lessons(academy_id, coach_id, lesson_date, start_time, end_time, place) values ('${academy}','${other}','2035-03-10','10:00','11:00','Lake Park')`)).toMatch(/row-level security/);
  });
  it('an end before the start, an empty or very long place and an absurd date are refused', async () => {
    await as(owner);
    expect(await err(insert(academy, '2035-03-10', '17:00', '16:00'))).toMatch(/check constraint/);
    expect(await err(insert(academy, '2035-03-10', '16:00', '16:00'))).toMatch(/check constraint/);
    expect(await err(insert(academy, '2035-03-10', '16:00', '17:00', '  '))).toMatch(/check constraint/);
    expect(await err(insert(academy, '2035-03-10', '16:00', '17:00', 'x'.repeat(121)))).toMatch(/check constraint/);
    expect(await err(insert(academy, '1999-01-01'))).toMatch(/check constraint/);
  });
});
