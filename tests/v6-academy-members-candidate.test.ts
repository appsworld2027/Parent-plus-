// V6-SCR-48: supabase/candidates/202612232130_v6_academy_members.sql on a DISPOSABLE in-memory database. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, admin, helper, gone, late, stranger, unconfirmed] = [1, 2, 3, 4, 5, 6, 7, 8].map(id), [academy, other] = [11, 12].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const ask = async (a = academy) => (await db.query<{ r: unknown }>('select public.v6_academy_members($1) r', [a])).rows[0].r;
const refused = async (a = academy) => { await db.exec('savepoint s'); try { await ask(a); return ''; } catch (e) { return (e as { code: string }).code; } finally { await db.exec('rollback to savepoint s'); } };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const u of [owner, coach, admin, helper, gone, late, stranger, unconfirmed]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,$3,false)', [u, `secret${u.slice(-1)}@example.test`, u === unconfirmed ? null : new Date().toISOString()]);
  for (const [u, n] of [[owner, 'Fictional Meera'], [coach, 'Fictional Ananya'], [admin, 'Fictional Neha'], [helper, 'Fictional Arjun'], [gone, 'Fictional Gone']]) await db.query('insert into public.profiles(id,display_name) values ($1,$2)', [u, n]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Arts'),($3,$4,'Fictional Other')`, [academy, owner, other, stranger]);
  for (const f of ['202612161010_fb16_spaces', '202612161100_fb16_s3_coach_profile', '202612161020_fb16_links_invites', '202612211000_onboarding_v2', '202612231300_v6_profile', '202612232130_v6_academy_members', '202612232130_v6_academy_members']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  const staff = (u: string, role: string, when: string, revoked: string | null = null) => db.query('insert into public.academy_staff(academy_id,user_id,role,granted_by,granted_at,revoked_at) values ($1,$2,$3,$4,$5,$6)', [academy, u, role, owner, when, revoked]);
  await staff(coach, 'coach', '2026-11-02'); await staff(admin, 'admin', '2026-11-03'); await staff(gone, 'coach', '2026-11-01', '2026-11-05'); await staff(late, 'coach', '2026-11-04');
  await db.query(`insert into public.academy_assistants(academy_id,user_id,granted_by,expires_at) values ($1,$2,$3,now() + interval '9 days')`, [academy, helper, owner]);
  await db.query(`insert into public.coach_profile(user_id,gender,expertise) values ($1,'F','{drawing,dance}')`, [coach]);
  await db.query(`insert into public.coach_profile(user_id,gender,expertise,set_up_by) values ($1,'F','{phonetics}',$2)`, [admin, owner]); // prepared by the owner, not confirmed
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

const EXPECTED = [
  { name: 'Fictional Meera', role: 'owner', subject: null }, { name: 'Fictional Ananya', role: 'coach', subject: 'drawing' }, { name: 'Fictional Neha', role: 'admin', subject: null },
  { name: null, role: 'coach', subject: null }, { name: 'Fictional Arjun', role: 'assistant', subject: null }];
describe('v6_academy_members', () => {
  it('the owner, an admin and a coach see the same people: owner first, then by the day they joined; nobody who left', async () => {
    for (const u of [owner, admin, coach]) { await as(u); expect(await ask()).toEqual(EXPECTED); }
  });
  it('NEGATIVE: no address or id comes out', async () => { await as(owner); expect(JSON.stringify(await ask())).not.toMatch(/secret|@|0000/); });
  it('NEGATIVE: a stranger, an assistant, somebody who left, an unconfirmed account, another academy and a signed-out caller get nothing', async () => {
    for (const u of [stranger, helper, gone, unconfirmed]) { await as(u); expect(await refused(), u).toBe('42501'); }
    await as(owner); expect(await refused(other)).toBe('42501'); expect(await refused(id(99))).toBe('42501');
    await db.exec('reset role; set role anon'); expect(await refused()).toBe('42501');
  });
});
