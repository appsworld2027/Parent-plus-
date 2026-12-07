// QA-DEF-2502 / S-37: a dismissed kind check-in stays hidden on every device of the owner (server-kept), for that child,
// batch and latest missed class. Validates supabase/candidates/202612061510_checkin_dismissals.sql on a DISPOSABLE
// in-memory database only. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, academy, otherAcademy, batch, student, otherStudent, s1, s2] = [1, 2, 11, 12, 31, 21, 22, 51, 52].map(id);
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
async function code(sql: string, args: unknown[] = []) { await db.exec('savepoint e'); try { await db.query(sql, args); await db.exec('release savepoint e'); return 'ok'; } catch (e: any) { await db.exec('rollback to savepoint e; release savepoint e'); return String(e.code); } }
const dismiss = (stu = student, ses = s1, ac = academy) => code('select public.dismiss_checkin($1,$2,$3,$4)', [ac, stu, batch, ses]);
const keys = async () => (await db.query<{ k: string }>(`select student_id||'|'||batch_id||'|'||last_session_id as k from public.checkin_dismissals order by 1`)).rows.map(r => r.k);
beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202612061510_checkin_dismissals.sql', 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id) values ($1),($2)', [owner, other]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => {
  await db.exec('reset role; begin');
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, otherAcademy, other]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Clay')`, [batch, academy]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Aarav Test'),($3,$4,'Other Kid')`, [student, academy, otherStudent, otherAcademy]);
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ($1,$3,$4,now()-interval '8 days',now()-interval '8 days'+interval '1 hour'),($2,$3,$4,now()-interval '1 day',now()-interval '23 hours')`, [s1, s2, academy, batch]);
});
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('QA-DEF-2502 check-in dismissals kept on the server', () => {
  it('the owner dismisses; the dismissal is readable from any session of the owner; a repeat is harmless', async () => {
    await as(owner); expect(await dismiss()).toBe('ok'); expect(await dismiss()).toBe('ok');
    expect(await keys()).toEqual([`${student}|${batch}|${s1}`]);
  });
  it('a newer missed class is a different key (the card comes back for it)', async () => {
    await as(owner); expect(await dismiss()).toBe('ok'); expect(await dismiss(student, s2)).toBe('ok');
    expect(await keys()).toHaveLength(2);
  });
  it('fail closed: another academy owner, anon, a child or class of another academy are refused and store nothing', async () => {
    await as(other); expect(await dismiss()).toBe('42501'); expect(await keys()).toEqual([]);
    await as(null); expect(await dismiss()).toBe('42501');
    await as(owner); expect(await dismiss(otherStudent)).toBe('42501');
    await db.exec('reset role'); expect(Number((await db.query<{ n: number }>('select count(*)::int n from public.checkin_dismissals')).rows[0].n)).toBe(0);
  });
  it('another owner cannot read the dismissals; there is no direct insert, update or delete', async () => {
    await as(owner); await dismiss();
    await as(other); expect(await keys()).toEqual([]);
    await as(owner);
    expect(await code(`insert into public.checkin_dismissals(academy_id,student_id,batch_id,last_session_id,dismissed_by) values ($1,$2,$3,$4,$5)`, [academy, student, batch, s2, owner])).toBe('42501');
    expect(await code('delete from public.checkin_dismissals')).toBe('42501');
  });
});
