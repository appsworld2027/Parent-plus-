// Validates supabase/candidates/202611300076_support_cases.sql on a DISPOSABLE in-memory database only (SC-01..04, SC-08).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherCoach] = [1, 2, 4].map(id); const [academy, otherAcademy] = [11, 12].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const open = (s = 'Fictional fee dispute', cat = 'fee', u = 'normal', a = academy) => ok(`select public.open_support_case('${a}','${cat}','${u}','${s}')`);
beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec(readFileSync('supabase/candidates/202611300076_support_cases.sql', 'utf8')); await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
});
describe('support cases candidate', () => {
  it('SC-01 opens a case, starts open', async () => { await as(coach); expect(await open()).toBe(true); expect(await open('Child hurt', 'safety', 'urgent')).toBe(true); expect((await rows(`select status, outcome from public.support_cases`)).every(r => r.status === 'open' && r.outcome === null)).toBe(true); });
  it('SC-02 blank, over-long, unknown category or urgency refused; 300 ok', async () => { await as(coach); expect(await open('   ')).toBe(false); expect(await open('x'.repeat(301))).toBe(false); expect(await open('x'.repeat(300))).toBe(true); expect(await open('x', 'bogus')).toBe(false); expect(await open('x', 'fee', 'now')).toBe(false); });
  it('SC-02 whitespace-only summaries (tab, newline, no-break space) are refused inside the database (review M1)', async () => { await as(coach); for (const s of ["E'\\n\\t'", "E'\\u00a0'", "E'  \\n '"]) expect(await ok(`select public.open_support_case('${academy}','fee','normal',${s})`), s).toBe(false); });
  it('SC-04 a 101st open case is refused', async () => {
    await db.exec('reset role'); await db.query(`insert into public.support_cases(academy_id,category,summary,created_by) select '${academy}','other','bulk '||g,'${coach}' from generate_series(1,97) g`); await as(coach);
    expect((await rows(`select count(*)::int n from public.support_cases where status='open'`))[0].n).toBe(100); expect(await open('one too many')).toBe(false);
  });
  it('SC-03 closes only with a listed outcome, once', async () => {
    await db.exec('reset role'); const cid = (await rows(`select id from public.support_cases order by created_at limit 1`))[0].id; await as(coach);
    expect(await ok(`select public.close_support_case('${cid}','')`)).toBe(false); expect(await ok(`select public.close_support_case('${cid}','Whatever')`)).toBe(false);
    expect(await ok(`select public.close_support_case('${cid}','Resolved')`)).toBe(true); expect(await ok(`select public.close_support_case('${cid}','Referred on')`)).toBe(false);
    expect((await rows(`select status, outcome from public.support_cases where id='${cid}'`))[0]).toEqual({ status: 'closed', outcome: 'Resolved' }); expect(await open('room again')).toBe(true);
  });
  it('SC-08 parent, other coach, anon refused; direct writes refused', async () => {
    await db.exec('reset role'); await db.exec(`delete from public.support_cases where summary like 'bulk %'`); const cid = (await rows(`select id from public.support_cases where status='open' limit 1`))[0].id;
    for (const u of [parent, otherCoach]) { await as(u); expect((await rows('select * from public.support_cases')).length).toBe(0); expect(await open('x')).toBe(false); expect(await ok(`select public.close_support_case('${cid}','Resolved')`)).toBe(false); }
    await as(coach); expect(await ok(`update public.support_cases set status='closed'`)).toBe(false); expect(await ok(`insert into public.support_cases(academy_id,category,summary,created_by) values ('${academy}','fee','x','${coach}')`)).toBe(false);
    await db.exec(`reset role; set request.jwt.claim.sub = ''; set role anon;`); expect(await open('x')).toBe(false);
  });
});
