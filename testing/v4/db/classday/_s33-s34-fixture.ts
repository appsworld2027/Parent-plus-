// Disposable Postgres fixture for the class-day scenarios (S-33, S-34). Fictional data only. Never a hosted project.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, expect } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

export const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const U = { coach: id(1), otherCoach: id(2), parent: id(3) };
export const A = { academy: id(11), otherAcademy: id(12), b1: id(31), b2: id(32), b3: id(33), s1: id(21), s2: id(22) };
// Three classes left today (2035-03-10, UTC), one finished class today (attendance saved), one tomorrow, one already cancelled today.
export const C = { c1: id(51), c2: id(52), c3: id(53), done: id(54), tomorrow: id(55), cancelled: id(56) };
const slot = (day: string, h: number) => [`${day}T${String(h).padStart(2, '0')}:00:00Z`, `${day}T${String(h + 1).padStart(2, '0')}:00:00Z`];

export function classDb() {
  let db!: PGlite;
  const api = {
    get db() { return db; },
    as: (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`),
    one: async <T = Record<string, any>>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0],
    rows: async <T = Record<string, any>>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows,
    async rejects(sql: string, args: unknown[], code?: string) {
      await db.exec('savepoint oracle_e');
      try { await expect(db.query(sql, args)).rejects.toMatchObject(code ? { code } : {}); } finally { await db.exec('rollback to savepoint oracle_e; release savepoint oracle_e'); }
    },
    async accepted(sql: string, args: unknown[] = []) {
      await db.exec('savepoint oracle_t');
      try { await db.query(sql, args); await db.exec('release savepoint oracle_t'); return true; } catch { await db.exec('rollback to savepoint oracle_t; release savepoint oracle_t'); return false; }
    },
    cancel: (session: string, reason: string) => api.one('select public.cancel_class($1,$2) as ok', [session, reason]),
    classRow: (session: string) => api.one<{ status: string; cancel_reason: string | null }>('select status, cancel_reason from public.class_sessions where id=$1', [session]),
    save: (session: string, batch: string, day: string, h: number, status = 'scheduled') => { const [a, b] = slot(day, h); return api.one('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7) as id', [A.academy, session, batch, a, b, 'Room 1', status]); },
  };
  beforeAll(async () => {
    db = await supabaseDatabase();
    await db.exec(readFileSync('supabase/candidates/202611290034_coach_plus_p5.sql', 'utf8'));
    await db.exec(readFileSync('supabase/candidates/202612051820_cancel_day_notice_state.sql', 'utf8'));
    await db.query('insert into auth.users(id) values($1),($2),($3)', [U.coach, U.otherCoach, U.parent]);
  }, 120_000);
  afterAll(async () => { await db?.close(); });
  beforeEach(async () => {
    await db.exec('begin');
    await db.query(`insert into public.academies(id,owner_id,name) values($1,$2,'Oracle Studio'),($3,$4,'Other Oracle Studio')`, [A.academy, U.coach, A.otherAcademy, U.otherCoach]);
    await db.query(`insert into public.batches(id,academy_id,name) values($1,$2,'Clay Club'),($3,$2,'Sketch Hour'),($4,$2,'Pottery')`, [A.b1, A.academy, A.b2, A.b3]);
    await db.query(`insert into public.students(id,academy_id,name) values($1,$2,'Oracle Child One'),($3,$2,'Oracle Child Two')`, [A.s1, A.academy, A.s2]);
    await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,'2026-11-01'),($1,$4,$3,'2026-11-01')`, [A.academy, A.s1, A.b1, A.s2]);
    await api.as(U.coach);
    await api.save(C.c1, A.b1, '2035-03-10', 10); await api.save(C.c2, A.b2, '2035-03-10', 14); await api.save(C.c3, A.b3, '2035-03-10', 17);
    await api.save(C.done, A.b1, '2035-03-10', 7); await api.save(C.tomorrow, A.b1, '2035-03-11', 10); await api.save(C.cancelled, A.b2, '2035-03-10', 8);
    await api.cancel(C.cancelled, 'Venue closed');
    // The finished class has its attendance saved.
    await api.one(`select public.save_class_attendance_checked($1,0,$2,$3::jsonb) as r`, [C.done, `${A.b1}|2035-03-10T07:00:00.000Z|2035-03-10T08:00:00.000Z|scheduled`, JSON.stringify([{ student_id: A.s1, status: 'present' }, { student_id: A.s2, status: 'absent' }])]);
  });
  afterEach(async () => { await db.exec('rollback; reset role'); });
  return api;
}
