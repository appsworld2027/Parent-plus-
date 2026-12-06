// QA-DEF-2504: closing an urgent case clears its owner notice, so Today stops saying "Urgent case ... needs you".
// Validates supabase/candidates/202612061420_close_case_clears_notice.sql on a DISPOSABLE in-memory database only. Fictional data.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const owner = id(1); const academy = id(11);
let db: PGlite;
const as = () => db.exec(`reset role; set request.jwt.claim.sub='${owner}'; set role authenticated;`);
const one = async <T = Record<string, any>>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0];
const urgent = async () => { await as(); const c = (await one<{ i: string }>('select public.open_support_case($1,$2,$3,$4) as i', [academy, 'safety', 'urgent', 'Fictional fall'])).i; await one('select public.alert_case_owner($1)', [c]); return c; };
const unread = async () => { await as(); return (await db.query<{ case_id: string }>('select case_id from public.owner_notices where read_at is null order by case_id')).rows.map(r => r.case_id); };
const load = (f: string) => db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611300076_support_cases', '202612051880_support_case_owner_alert']) await load(f);
  await db.exec('reset role');
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'owner@example.test',now())`, [owner]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio')`, [academy, owner]); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('QA-DEF-2504 closing a case clears its owner notice', () => {
  it('two urgent cases closed with "No action needed": no unread notice is left; the notices are kept (read)', async () => {
    await load('202612061420_close_case_clears_notice');
    const a = await urgent(); const b = await urgent(); expect(await unread()).toHaveLength(2);
    await as(); await one('select public.close_support_case($1,$2)', [a, 'No action needed']); expect(await unread()).toEqual([b]);
    await one('select public.close_support_case($1,$2)', [b, 'No action needed']); expect(await unread()).toEqual([]);
    await db.exec('reset role'); expect(Number((await one<{ n: number }>('select count(*)::int n from public.owner_notices')).n)).toBe(2);
  });
  it('the close checks are unchanged: wrong outcome 22023, closing twice 22023', async () => {
    await load('202612061420_close_case_clears_notice');
    const a = await urgent(); await as();
    const code = async (o: string) => { await db.exec('savepoint e'); try { await db.query('select public.close_support_case($1,$2)', [a, o]); return 'ok'; } catch (e: any) { return e.code as string; } finally { await db.exec('rollback to savepoint e; release savepoint e'); } };
    expect(await code('Whatever')).toBe('22023');
    await one('select public.close_support_case($1,$2)', [a, 'Resolved']); expect(await code('Resolved')).toBe('22023');
  });
  it('the one-off repair marks notices of cases closed before this change as read', async () => {
    const a = await urgent(); await as(); await one('select public.close_support_case($1,$2)', [a, 'Resolved']);
    expect(await unread()).toEqual([a]); // the defect, before the candidate
    await db.exec('reset role'); await load('202612061420_close_case_clears_notice');
    expect(await unread()).toEqual([]);
  });
});
