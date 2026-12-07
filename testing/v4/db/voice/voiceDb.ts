// Shared PGlite setup for the S-20..S-26 database tests (P45 independent author). Disposable in-memory Postgres; never a hosted project; fictional data.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { expect } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

export const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const OWNER = id(1), OTHER = id(2), PARENT = id(3), ACADEMY = id(11), FOREIGN = id(12), BATCH = id(31), FOREIGN_BATCH = id(32);
/** RA roster of prototype P-1 and the RB roster of P-2 as real children (s0..s3 of RA map to these ids). */
export const KIDS = { Ria: id(71), Aarav: id(72), Kiara: id(73), Vihaan: id(74) };
export const byRosterId: Record<string, string> = { s0: KIDS.Ria, s1: KIDS.Aarav, s2: KIDS.Kiara, s3: KIDS.Vihaan };

export async function openVoiceDb(): Promise<PGlite> {
  const db = await supabaseDatabase();
  for (const f of ['202612040010_voice_notes.sql', '202612050030_voice_batch_safety.sql', '202612051610_observation_other_child_guard.sql']) await db.exec(readFileSync(new URL(`../../../../supabase/candidates/${f}`, import.meta.url), 'utf8'));
  return db;
}
export const asUser = (db: PGlite, user: string | null) => db.exec(`reset role; ${user ? `set request.jwt.claim.sub='${user}'; set role authenticated;` : "set request.jwt.claim.sub=''; set role anon;"}`);
export const asService = (db: PGlite) => db.exec("reset role; set request.jwt.claim.sub=''; set role service_role;");
export async function rejected(db: PGlite, sql: string, params: unknown[] = [], message?: RegExp) {
  await db.exec('savepoint expected_error');
  try { const p = expect(db.query(sql, params)).rejects; await (message ? p.toThrow(message) : p.toBeTruthy()); } finally { await db.exec('rollback to savepoint expected_error; release savepoint expected_error'); }
}
export const count = async (db: PGlite, sql: string, params: unknown[] = []) => Number((await db.query<{ c: string }>(sql, params)).rows[0].c);

/** Two academies, owner and a second coach, a parent, one batch each, four enrolled children (Ria, Aarav, Kiara, Vihaan) in the first. */
export async function seed(db: PGlite) {
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'owner@example.test',now(),false),($2,'other@example.test',now(),false),($3,'parent@example.test',now(),false)`, [OWNER, OTHER, PARENT]);
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3),($4,$5,$6)', [ACADEMY, OWNER, 'Fictional Clay Studio', FOREIGN, OTHER, 'Fictional Other Studio']);
  await db.query("insert into public.batches(id,academy_id,name,monthly_fee_paise) values($1,$2,'Clay Juniors',0),($3,$4,'Chess',0)", [BATCH, ACADEMY, FOREIGN_BATCH, FOREIGN]);
  for (const [name, kid] of Object.entries(KIDS)) {
    await db.query('insert into public.students(id,academy_id,name) values($1,$2,$3)', [kid, ACADEMY, name]);
    await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,'2020-01-01')", [ACADEMY, kid, BATCH]);
  }
}
export async function newNote(db: PGlite, seconds = 60) {
  await asUser(db, OWNER);
  return (await db.query<{ n: string }>('select public.create_voice_note($1,$2,null,$3) as n', [ACADEMY, BATCH, seconds])).rows[0].n;
}
/** The voice-draft function's database write (service role): items + group note + unassigned text as the splitter returned them. */
export async function saveDraft(db: PGlite, note: string, items: unknown[], unassigned = '') {
  await asService(db);
  const d = (await db.query<{ d: string }>('select public.save_voice_draft($1,$2,$3,$4::jsonb,$5) as d', [note, 'Fictional transcript', 'en', JSON.stringify(items), unassigned])).rows[0].d;
  await asUser(db, OWNER);
  return d;
}
export const draftItems = async (db: PGlite, draft: string) => (await db.query<{ id: string; student_id: string | null; text: string; scope: string; status: string }>('select id,student_id,text,scope,status from public.voice_draft_items where draft_id=$1 order by text', [draft])).rows;
/** What the app does for one approved item (service.ts approveVoiceDraft): item id = observation id = request id. */
export async function approveItem(db: PGlite, item: { id: string; student_id: string | null; text: string; scope: string }, recipients: string[], text = item.text) {
  const kind = item.scope === 'batch' ? 'batch' : 'student';
  const saved = (await db.query<{ revision: number }>('select (public.save_observation($1,$2,0,$3,null,$4,$5::uuid[],$6,\'recorded\')).revision as revision', [ACADEMY, item.id, BATCH, kind, recipients, text])).rows[0];
  await db.query('select public.queue_parent_feedback($1,$2,$3,$4,$5::uuid[],$6::uuid[])', [ACADEMY, item.id, saved.revision, item.id, recipients, []]);
}
