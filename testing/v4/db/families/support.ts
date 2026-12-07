// Shared fixture for the V3 family database tests (S-13 invite/claim/approve, S-14 held updates). DISPOSABLE in-memory Postgres only. Fictional data only.
// Tables and functions come from supabase/migrations up to 202611160014 (supabaseDatabase) plus 202612051200 (held expiry, left child); expected behaviour comes from PM pack R-G1..R-G6.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { expect } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

export const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const [coach, parent, other, rival] = [1, 2, 3, 4].map(id);
export const [academy, rivalAcademy, ria, kabir, batch, session, note, family, otherFamily, riaChild, otherRiaChild, devChild] = [11, 12, 21, 22, 31, 41, 51, 61, 62, 71, 72, 73].map(id);

export async function boot(): Promise<PGlite> {
  const db = await supabaseDatabase(); await db.exec('reset role');
  // V3 rules applied on parentplus-dev (held expiry, child left ends access): the same file the hosted project ran.
  await db.exec(readFileSync('supabase/migrations/202612051200_families_held_left.sql', 'utf8')); await db.exec('reset role');
  for (const [u, e] of [[coach, 'meera'], [parent, 'parent'], [other, 'other'], [rival, 'rohan']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@creative.test`]);
  return db;
}
export const as = (db: PGlite, who: string) => db.exec(`reset role; set request.jwt.claim.sub='${who}'; set role authenticated`);
/** Seed one academy with students Ria and Kabir, two families (parent@ has child Ria and child Dev; other@ also has a child called Ria), one approved class note recorded for Ria. Call inside begin/rollback. */
export async function seed(db: PGlite): Promise<void> {
  await db.exec('reset role');
  await db.query("insert into public.academies(id,owner_id,name) values($1,$2,'The Creative Room'),($3,$4,'Rival Studio')", [academy, coach, rivalAcademy, rival]);
  await db.query("insert into public.students(id,academy_id,name) values($1,$2,'Ria'),($3,$2,'Kabir')", [ria, academy, kabir]);
  await db.query("insert into public.batches(id,academy_id,name) values($1,$2,'Weekend Makers')", [batch, academy]);
  await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,'2020-01-01'),($1,$4,$3,'2020-01-01')", [academy, ria, batch, kabir]);
  await db.query("insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values($1,$2,$3,'2026-11-16T10:00Z','2026-11-16T11:00Z')", [session, academy, batch]);
  await db.query("insert into public.observations(id,academy_id,batch_id,session_id,author_id,note,status,revision,recorded_at) values($1,$2,$3,$4,$5,'Approved learning update','recorded',1,now())", [note, academy, batch, session, coach]);
  await db.query('insert into public.observation_recipients(academy_id,observation_id,batch_id,student_id) values($1,$2,$3,$4)', [academy, note, batch, ria]);
  await db.query("insert into public.parent_families(id,owner_id,parent_name,name) values($1,$2,'Sneha','Sneha family'),($3,$4,'Other Parent','Other family')", [family, parent, otherFamily, other]);
  await db.query("insert into public.family_children(id,family_id,name) values($1,$2,'Ria'),($3,$2,'Dev'),($4,$5,'Ria')", [riaChild, family, devChild, otherRiaChild, otherFamily]);
}
export async function issue(db: PGlite, email = 'parent@creative.test', student = ria): Promise<string> { await as(db, coach); return (await db.query<{ code: string }>('select public.issue_parent_link_invite($1,$2,$3) as code', [academy, student, email])).rows[0].code; }
export async function claim(db: PGlite, code: string, child = riaChild): Promise<string> { return (await db.query<{ id: string }>('select public.claim_parent_link($1,$2) as id', [code, child])).rows[0].id; }
export async function review(db: PGlite, request: string, approve: boolean): Promise<string | null> { await as(db, coach); return (await db.query<{ id: string | null }>('select public.review_parent_connection_request($1,$2) as id', [request, approve])).rows[0].id; }
/** Coach approves one update for Ria (R-F6): it is queued for the family and waits (Held) until a parent is connected. */
export async function queueUpdate(db: PGlite, requestId = id(91), revision = 1): Promise<string> {
  await as(db, coach);
  return (await db.query<{ id: string }>('select public.queue_parent_feedback($1,$2,$3,$4,$5::uuid[],$6::uuid[]) as id', [academy, note, revision, requestId, [ria], []])).rows[0].id;
}
/** Expect the statement to be refused with the given SQLSTATE and leave the transaction usable. */
export async function refused(db: PGlite, sql: string, args: unknown[], code: string): Promise<void> {
  await db.exec('savepoint attempt');
  try { await expect(db.query(sql, args)).rejects.toMatchObject({ code }); } finally { await db.exec('rollback to savepoint attempt; release savepoint attempt'); }
}
export const count = async (db: PGlite, sql: string, args: unknown[] = []) => (await db.query(sql, args)).rows.length;
