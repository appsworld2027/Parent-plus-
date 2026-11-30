// Validates supabase/candidates/202611300073_followups.sql on a DISPOSABLE in-memory database only (FU-01..03, 06).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherCoach] = [1, 2, 4].map(id); const [academy, otherAcademy, student, otherStudent] = [11, 12, 21, 22].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const add = (t = 'Call Fictional Ria', s: string | null = null, due: string | null = null, a = academy) => ok(`select public.add_followup('${a}','${t}','other',${s ? `'${s}'` : 'null'},${due ? `'${due}'` : 'null'})`);
beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec(readFileSync('supabase/candidates/202611300073_followups.sql', 'utf8')); await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Child'),($3,$4,'Fictional Other')`, [student, academy, otherStudent, otherAcademy]);
});
describe('followups candidate', () => {
  it('FU-01 add with and without student and due date; starts open', async () => { await as(coach); expect(await add()).toBe(true); expect(await add('Chase fee', student, '2026-12-01')).toBe(true); expect((await rows(`select status, outcome from public.coach_followups`)).every(r => r.status === 'open' && r.outcome === null)).toBe(true); });
  it('FU-02 blank, over-long title, other-academy student refused; boundary 120 ok', async () => { await as(coach); expect(await add('   ')).toBe(false); expect(await add('x'.repeat(121))).toBe(false); expect(await add('x'.repeat(120))).toBe(true); expect(await add('Other kid', otherStudent)).toBe(false); });
  it('FU-02 a 201st open item is refused', async () => {
    await db.exec('reset role'); await db.query(`insert into public.coach_followups(academy_id,title,created_by) select '${academy}','bulk '||g,'${coach}' from generate_series(1,197) g`); await as(coach);
    const n = (await rows(`select count(*)::int n from public.coach_followups where status='open'`))[0].n; expect(n).toBe(200); expect(await add('one too many')).toBe(false);
  });
  it('FU-03 closes only with a listed outcome, once', async () => {
    await db.exec('reset role'); const fid = (await rows(`select id from public.coach_followups order by created_at limit 1`))[0].id; await as(coach);
    expect(await ok(`select public.close_followup('${fid}','')`)).toBe(false); expect(await ok(`select public.close_followup('${fid}','Whatever')`)).toBe(false);
    expect(await ok(`select public.close_followup('${fid}','Parent replied')`)).toBe(true); expect(await ok(`select public.close_followup('${fid}','Done')`)).toBe(false);
    expect((await rows(`select status, outcome from public.coach_followups where id='${fid}'`))[0]).toEqual({ status: 'closed', outcome: 'Parent replied' });
    expect(await add('after closing room')).toBe(true);
  });
  it('FU-06 parent, other coach, anon refused; direct writes refused', async () => {
    await db.exec('reset role'); await db.exec(`delete from public.coach_followups where title like 'bulk %'`); const fid = (await rows(`select id from public.coach_followups where status='open' limit 1`))[0].id; // below the 200 limit, so a refusal can only come from the owner check
    for (const u of [parent, otherCoach]) { await as(u); expect((await rows('select * from public.coach_followups')).length).toBe(0); expect(await add('x')).toBe(false); expect(await ok(`select public.close_followup('${fid}','Done')`)).toBe(false); }
    await as(coach); expect(await ok(`update public.coach_followups set status='closed'`)).toBe(false); expect(await ok(`insert into public.coach_followups(academy_id,title,created_by) values ('${academy}','x','${coach}')`)).toBe(false);
    await db.exec(`reset role; set request.jwt.claim.sub = ''; set role anon;`); expect(await add('x')).toBe(false);
  });
});
