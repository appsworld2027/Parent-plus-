// S-44 database leg: a safeguarding case is private to the academy's staff (owner), urgent cases are stored as urgent, and nothing else can read or change them.
// Disposable in-memory Postgres (PGlite). Sources: 05-scenarios.md S-44, 08 rule 7, 09 section 5 ("Safety card is private to staff"). Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other] = [1, 2].map(id);
const [academy, otherAcademy] = [11, 12].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const one = async <T = Record<string, any>>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0];
async function rejects(sql: string, args: unknown[], code: string) {
  await db.exec('savepoint e');
  try { await expect(db.query(sql, args)).rejects.toMatchObject({ code }); } finally { await db.exec('rollback to savepoint e; release savepoint e'); }
}
beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611300076_support_cases.sql', 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now()),($3,$4,now())', [owner, 'owner@example.test', other, 'other@example.test']);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio'),($3,$4,'Other Studio')`, [academy, owner, otherAcademy, other]);
});
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('S-44 safeguarding case storage and privacy', () => {
  it('S-44 T14 an urgent safety case is stored as urgent and open, and the owner reads it back', async () => {
    await as(owner); const caseId = (await one<{ i: string }>('select public.open_support_case($1,$2,$3,$4) as i', [academy, 'safety', 'urgent', 'Child was hurt at pick-up'])).i;
    const row = await one('select category,urgency,status,outcome from public.support_cases where id=$1', [caseId]);
    expect(row).toEqual({ category: 'safety', urgency: 'urgent', status: 'open', outcome: null });
  });
  it('S-44 T15 another academy\'s coach cannot read the case, cannot open one for this academy, and cannot close it (X5)', async () => {
    await as(owner); const caseId = (await one<{ i: string }>('select public.open_support_case($1,$2,$3,$4) as i', [academy, 'safety', 'urgent', 'Child was hurt at pick-up'])).i;
    await as(other);
    expect((await db.query('select id from public.support_cases')).rows).toHaveLength(0);
    await rejects('select public.open_support_case($1,$2,$3,$4)', [academy, 'safety', 'urgent', 'x'], '42501');
    await rejects('select public.close_support_case($1,$2)', [caseId, 'Resolved'], '42501');
  });
  it('S-44 T16 a signed-out caller and a direct table write are both refused', async () => {
    await db.exec(`reset role; set request.jwt.claim.sub=''; set role authenticated;`);
    await rejects('select public.open_support_case($1,$2,$3,$4)', [academy, 'safety', 'urgent', 'x'], '42501');
    await as(owner);
    await rejects(`insert into public.support_cases(academy_id,category,urgency,summary,created_by) values ($1,'safety','urgent','x',$2)`, [academy, owner], '42501');
  });
  it('S-44 T17 summary boundaries: 300 characters pass, 301 and blank are refused and nothing is stored', async () => {
    await as(owner);
    await one('select public.open_support_case($1,$2,$3,$4)', [academy, 'safety', 'urgent', 'a'.repeat(300)]);
    await rejects('select public.open_support_case($1,$2,$3,$4)', [academy, 'safety', 'urgent', 'a'.repeat(301)], '22023');
    await rejects('select public.open_support_case($1,$2,$3,$4)', [academy, 'safety', 'urgent', '   '], '22023');
    expect((await db.query('select id from public.support_cases')).rows).toHaveLength(1);
  });
});
