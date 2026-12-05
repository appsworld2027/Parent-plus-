// S-44 server alert (D-K5-ALERT part 1, PROVISIONAL: in-app owner notice; no coach push yet). Validates
// supabase/candidates/202612051880_support_case_owner_alert.sql on a DISPOSABLE in-memory database only. Fictional data.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other] = [1, 2].map(id); const [academy, otherAcademy] = [11, 12].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const one = async <T = Record<string, any>>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0];
async function code(sql: string, args: unknown[] = []) { await db.exec('savepoint e'); try { await db.query(sql, args); return 'ok'; } catch (e: any) { return e.code as string; } finally { await db.exec('rollback to savepoint e; release savepoint e'); } }
const openCase = async (u = 'urgent', s = 'Fictional fall at the gate') => (await one<{ i: string }>('select public.open_support_case($1,$2,$3,$4) as i', [academy, 'safety', u, s])).i;
const notices = async () => { await db.exec('reset role'); const r = (await db.query('select * from public.owner_notices')).rows as any[]; return r; };
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611300076_support_cases.sql', '202612051880_support_case_owner_alert.sql']) await db.exec(readFileSync(`supabase/candidates/${f}`, 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now()),($3,$4,now())', [owner, 'owner@example.test', other, 'other@example.test']);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('begin'); await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio'),($3,$4,'Other Studio')`, [academy, owner, otherAcademy, other]); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('S-44 alert_case_owner (owner notice)', () => {
  it('OA-01 an urgent open case alerts the owner once: answer {id, reference, alert:"sent"}, one notice without child content; a retry is idempotent', async () => {
    await as(owner); const c = await openCase();
    const a = (await one<{ r: any }>('select public.alert_case_owner($1) as r', [c])).r;
    expect(a).toEqual({ id: c, reference: expect.stringMatching(/^SC-[0-9A-F]{6}$/), alert: 'sent' });
    expect((await one<{ r: any }>('select public.alert_case_owner($1) as r', [c])).r).toEqual(a);
    const n = await notices(); expect(n).toHaveLength(1);
    expect(n[0]).toMatchObject({ academy_id: academy, owner_id: owner, case_id: c, kind: 'urgent_case', reference: a.reference, read_at: null });
    expect(JSON.stringify(n[0])).not.toContain('Fictional fall');
  });
  it('OA-02 a normal case and a closed urgent case are refused (22023) and leave no notice', async () => {
    await as(owner); const n1 = await openCase('normal'); expect(await code('select public.alert_case_owner($1)', [n1])).toBe('22023');
    const u = await openCase(); await one('select public.close_support_case($1,$2)', [u, 'Resolved']); await as(owner);
    expect(await code('select public.alert_case_owner($1)', [u])).toBe('22023'); expect(await notices()).toHaveLength(0);
  });
  it('OA-03 fail closed: another academy, signed out, unknown case and anon are refused (42501) and leave no notice', async () => {
    await as(owner); const c = await openCase();
    await as(other); expect(await code('select public.alert_case_owner($1)', [c])).toBe('42501');
    expect(await code('select public.alert_case_owner($1)', [id(999)])).toBe('42501');
    await db.exec(`reset role; set request.jwt.claim.sub=''; set role authenticated;`); expect(await code('select public.alert_case_owner($1)', [c])).toBe('42501');
    await db.exec('reset role; set role anon;'); expect(await code('select public.alert_case_owner($1)', [c])).toBe('42501');
    expect(await notices()).toHaveLength(0);
  });
  it('OA-04 notices are private: only the owner reads them; nobody writes the table directly; mark read works once for the owner only', async () => {
    await as(owner); const c = await openCase(); await one('select public.alert_case_owner($1)', [c]);
    const nid = (await one<{ id: string }>('select id from public.owner_notices')).id;
    await as(other); expect((await db.query('select id from public.owner_notices')).rows).toHaveLength(0);
    expect(await code('select public.mark_owner_notice_read($1)', [nid])).toBe('42501');
    await as(owner); expect(await code(`insert into public.owner_notices(academy_id,owner_id,case_id,kind,reference) values ($1,$2,$3,'urgent_case','SC-000000')`, [academy, owner, c])).toBe('42501');
    expect(await code('update public.owner_notices set read_at=now()')).toBe('42501');
    expect((await one<{ r: boolean }>('select public.mark_owner_notice_read($1) as r', [nid])).r).toBe(true);
    expect((await one<{ r: boolean }>('select public.mark_owner_notice_read($1) as r', [nid])).r).toBe(false);
    expect((await notices())[0].read_at).not.toBeNull();
  });
  it('OA-05 open_support_case keeps answering a plain uuid (oracle S-44 T14); open_support_case_v2 answers jsonb and alerts urgent cases in the same call', async () => {
    await as(owner); expect(await openCase()).toMatch(/^[0-9a-f-]{36}$/);
    const u = (await one<{ r: any }>('select public.open_support_case_v2($1,$2,$3,$4) as r', [academy, 'safety', 'urgent', 'Fictional bump'])).r;
    expect(u).toEqual({ id: expect.any(String), reference: expect.stringMatching(/^SC-/), alert: 'sent' });
    const n = (await one<{ r: any }>('select public.open_support_case_v2($1,$2,$3,$4) as r', [academy, 'fee', 'normal', 'Fictional fee query'])).r;
    expect(n).toEqual({ id: expect.any(String), reference: expect.stringMatching(/^SC-/) });
    expect((await notices()).map(x => x.case_id)).toEqual([u.id]);
  });
  it('OA-06 open_support_case_v2 keeps the case when the alert cannot be written, and answers alert:"failed" (fail closed, never "sent")', async () => {
    await db.exec('reset role'); // simulate a write failure inside the definer function (rolled back with the test transaction)
    await db.exec(`create or replace function public.owner_notice_guard() returns trigger language plpgsql as $$ begin raise exception 'simulated outage'; end $$`);
    await db.exec('create trigger owner_notice_guard before insert on public.owner_notices for each row execute function public.owner_notice_guard()');
    await as(owner); const u = (await one<{ r: any }>('select public.open_support_case_v2($1,$2,$3,$4) as r', [academy, 'safety', 'urgent', 'Fictional bump'])).r;
    expect(u).toMatchObject({ id: expect.any(String), alert: 'failed' });
    await db.exec('reset role'); expect((await db.query('select id from public.support_cases where id=$1', [u.id])).rows).toHaveLength(1);
    expect(await notices()).toHaveLength(0);
  });
  it('OA-07 functions are SECURITY DEFINER with an empty search_path and not executable by anon or public', async () => {
    await db.exec('reset role');
    const r = (await db.query(`select p.proname, p.prosecdef, p.proconfig, has_function_privilege('anon', p.oid, 'execute') anon from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('alert_case_owner','mark_owner_notice_read','open_support_case_v2') order by 1`)).rows as any[];
    expect(r).toEqual(['alert_case_owner', 'mark_owner_notice_read', 'open_support_case_v2'].map(proname => ({ proname, prosecdef: true, proconfig: ['search_path=""'], anon: false })));
  });
});
