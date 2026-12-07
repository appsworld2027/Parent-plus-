// Shared fixture for the V6 trial/seat/waitlist database tests (S-09, S-10, S-11, S-12). DISPOSABLE in-memory Postgres only. Fictional data only.
// Loads the repo's own trial candidates in order; the expected behaviour comes from the PM pack (R-J1..R-J4), not from these files.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { expect } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

export const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const [coach, otherCoach, parentA] = [1, 4, 2].map(id);
export const [academy, otherAcademy, batch, batch2, batchOther] = [11, 12, 31, 32, 33].map(id);
export const MIGRATIONS = ['202611290035_trial_requests', '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes'];

export async function boot(): Promise<PGlite> {
  const db = await supabaseDatabase();
  for (const f of MIGRATIONS) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'meera'], [otherCoach, 'rohan'], [parentA, 'sneha']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@creative.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'The Creative Room'),($3,$4,'Other Studio')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Weekend Makers'),($3,$2,'Little Potters'),($4,$5,'Other Batch')`, [batch, academy, batch2, batchOther, otherAcademy]);
  return db;
}
export const as = (db: PGlite, user: string) => db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
export async function ok(db: PGlite, sql: string): Promise<boolean> { try { await db.query(sql); return true; } catch { return false; } }
export const rows = async (db: PGlite, sql: string) => (await db.query(sql)).rows as Record<string, any>[];

/** Insert a request as the coach (coach entry, R-J1). `at` back-dates created_at so waitlist order is deterministic. */
export async function mk(db: PGlite, name: string, o: { status?: string; b?: string; phone?: string; at?: string } = {}): Promise<string> {
  await db.exec('reset role');
  const r = await rows(db, `insert into public.trial_requests(academy_id,batch_id,child_name,guardian_phone,created_by,status,created_at) values ('${academy}','${o.b ?? batch}','${name}','${o.phone ?? '+910000000001'}','${coach}','${o.status ?? 'requested'}','${o.at ?? '2026-12-01T09:00:00Z'}') returning id`);
  return r[0].id as string;
}
export const status = async (db: PGlite, rid: string) => (await rows(db, `select status, family_reply, proposed_time, decided_at, seat_offered_at, enrolled_student_id from public.trial_requests where id='${rid}'`))[0];

/** The V6 seat-hold needs a batch capacity. Today no such column exists, so the scenario cannot even be set up: fail by assertion, not by crash. */
export async function requireCapacity(db: PGlite): Promise<void> {
  await db.exec('reset role');
  const c = await rows(db, `select column_name from information_schema.columns where table_schema='public' and table_name='batches' and column_name='capacity'`);
  expect(c.map(r => r.column_name), 'public.batches.capacity column not built (R-J2 needs a seat count per batch, 08-rules rule 2)').toEqual(['capacity']);
}
/** capacity `cap` with `enrolled` active enrolments in the batch. */
export async function fillBatch(db: PGlite, b: string, cap: number, enrolled: number): Promise<void> {
  await requireCapacity(db);
  await db.exec('reset role');
  await db.query('update public.batches set capacity=$1 where id=$2', [cap, b]);
  await db.query(`delete from public.enrolments where batch_id=$1`, [b]);
  for (let i = 0; i < enrolled; i++) {
    const s = id(5000 + i);
    await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3) on conflict (id) do nothing`, [s, academy, `Fictional Child ${i + 1}`]);
    await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2026-10-01')`, [academy, s, b]);
  }
}
/** Propose a time (needed before accept, DEF-A4) then accept as the coach. Returns whether accept succeeded. */
export async function propose(db: PGlite, rid: string, t = 'Thu 3 Dec 5 pm') { await as(db, coach); return ok(db, `select public.propose_trial_time('${rid}','${t}')`); }
export async function accept(db: PGlite, rid: string) { await as(db, coach); return ok(db, `select public.decide_trial_request('${rid}','accepted','')`); }
/** Age a hold by `minutes`: the 48 h hold is driven by hold_expires_at (V6 seat holds), so that is what moves back. */
export async function ageAccept(db: PGlite, rid: string, minutes: number) { await db.exec('reset role'); await db.query(`update public.trial_requests set hold_expires_at = hold_expires_at - ($2 || ' minutes')::interval where id=$1`, [rid, String(minutes)]); }
/** Run sql; return null on success or the database error message. */
export async function failure(db: PGlite, sql: string): Promise<string | null> { try { await db.query(sql); return null; } catch (e) { return (e as Error).message; } }
