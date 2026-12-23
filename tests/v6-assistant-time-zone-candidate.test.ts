// QA-DEF-13348: supabase/candidates/202612232150_assistant_time_zone.sql on a DISPOSABLE in-memory database, and what the app does with it. Fictional data only.
// An assistant reads class times as the academy writes them, whatever the phone is set to.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { assistantAccess, classTime } from '../src/staff/rules';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`, [owner, assistant, stranger, academy, batch] = [1, 2, 3, 11, 31].map(id);
let db: PGlite;
const file = (f: string) => db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
const access = async (u: string) => { await db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`); const r = (await db.query<{ r: any }>('select public.assistant_my_access() r')).rows[0].r; await db.exec('reset role'); return r; };
const grants = async () => (await db.query("select grantee, privilege_type from information_schema.routine_privileges where routine_name='assistant_my_access' order by 1,2")).rows;
beforeAll(async () => {
  db = await supabaseDatabase(); await file('202611290034_coach_plus_p5'); await file('202611300079_staff_assistant_attendance'); await db.exec('reset role');
  for (const [u, e] of [[owner, 'o@example.test'], [assistant, 'a@example.test'], [stranger, 's@example.test']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, e]);
  await db.query("insert into public.academies(id,owner_id,name,timezone) values ($1,$2,'Fictional Clay Studio','Asia/Dubai')", [academy, owner]);
  await db.query("insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional A')", [batch, academy]);
  await db.exec(`set request.jwt.claim.sub='${owner}'; set role authenticated;`); await db.query('select public.grant_assistant($1,$2,$3::uuid[],$4)', [academy, 'a@example.test', [batch], 90]); await db.exec('reset role');
}, 60_000);

describe('the database', () => {
  it('adds the academy’s time zone and nothing else; who may ask does not change; it can run twice', async () => {
    const before = await access(assistant), allowed = await grants(); expect(before.academy_id).toBe(academy); expect(before.timezone).toBeUndefined();
    await file('202612232150_assistant_time_zone'); await file('202612232150_assistant_time_zone'); await db.exec('reset role');
    expect(await access(assistant)).toEqual({ ...before, timezone: 'Asia/Dubai' }); expect(await access(stranger)).toBeNull(); expect(await access(owner)).toBeNull(); expect(await grants()).toEqual(allowed);
  });
});
describe('the app', () => {
  const read = async (timezone?: unknown) => { const r = await assistantAccess({ rpc: async () => ({ data: { academy_id: 'a1', academy_name: 'Fictional', expires_at: '2027-01-15T00:00:00Z', batches: [], ...(timezone === undefined ? {} : { timezone }) }, error: null }) } as never); if (!r.ok || !r.access) throw new Error('no access'); return r.access; };
  it('writes a class time in the academy’s time zone', async () => { expect(classTime('2026-12-23T12:45:00Z', (await read('Asia/Dubai')).timezone)).toMatch(/4:45\s?pm/i); });
  it('uses the app’s own default when the database does not say, or says something no phone knows', async () => { for (const z of [undefined, 7, 'Not/AZone']) expect(classTime('2026-12-23T12:45:00Z', (await read(z)).timezone)).toMatch(/6:15\s?pm/i); });
});
