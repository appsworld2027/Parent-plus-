// QA #477 HIGH (D-V4P-L3-09), server side: candidate 202612141831 replaces the 1830 trigger function so the coach's own
// profile-name tokens are exempt from the child check (nothing else is) and a contact error uses the display-name copy.
// DISPOSABLE in-memory database only (never parentplus-dev). Fictional data only. Built by P134 for closed lane L3.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { l5Candidates } from './coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, other] = [1, 2].map(id);
const academy = id(11);
// The chain candidate 1826 needs (same list and order as tests/v4plus/coach-page-snapshot-db.test.ts).
const BASE = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
  '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests',
  '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4',
  ...l5Candidates().filter(f => /^20261214182[56]_/.test(f))]; // W3.0 1825 parts + 1826 a-c (transport-safe split, #480)
let db: PGlite;
const FILE = 'supabase/candidates/202612141831_coach_persona_own_name.sql';
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
async function code(sql: string, args: unknown[] = []) { await db.exec('savepoint e'); try { await db.query(sql, args); await db.exec('release savepoint e'); return 'ok'; } catch (e: any) { await db.exec('rollback to savepoint e; release savepoint e'); return `${e.code}: ${e.message}`; } }
const rpc = (name: unknown) => code('select public.coach_persona_save(patch => $1::jsonb)', [JSON.stringify({ displayName: name })]);
const stored = async (u = coach) => (await db.query<{ display_name: string }>('select display_name from public.coach_persona where user_id = $1', [u])).rows[0]?.display_name;

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec('create table if not exists public.academy_staff (academy_id uuid not null, user_id uuid not null, revoked_at timestamptz)');
  for (const f of BASE) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612131800_coach_persona.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612141830_coach_persona_name_check.sql', 'utf8'));
  await db.exec(readFileSync(FILE, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [other, 'o']] as const) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Studio')`, [academy, coach]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Ria Sharma')`, [id(100), academy]);
}, 180_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('1831: the coach\'s own profile name is exempt from the child check (D-V4P-L3-09)', () => {
  const profile = async (name: string) => { await db.exec('reset role'); await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,$2,'9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [coach, name]); };
  it('own name saves even when a learner shares a first name', async () => {
    await profile('Ria Kapoor'); await as(coach);
    expect(await rpc('Ria Kapoor')).toBe('ok');
    expect(await rpc("Ria Ma'am")).toBe('ok');
  });
  it('tokens not in the profile name are still refused (another learner, or a learner\'s surname)', async () => {
    await profile('Ria Kapoor'); await as(coach);
    expect(await rpc('Ria Sharma')).toBe('22023: Do not name children on anything parents or the public see.');
    expect(await code(`insert into public.coach_persona(user_id, display_name) values ($1, 'Sharma Studio')`, [coach])).toBe('22023: Do not name children on anything parents or the public see.');
  });
  it('without a profile name nothing is exempt', async () => {
    await as(coach);
    expect(await rpc('Ria')).toBe('22023: Do not name children on anything parents or the public see.');
  });
  it('contact details get the display-name copy, never the "Express interest" text', async () => {
    await as(coach);
    expect(await rpc('Call 9876543210')).toBe('22023: Your display name cannot include phone numbers, emails, handles or links.');
  });
  it('the 1830 cross-tenant guard is kept: another coach\'s row fails the same way for any name', async () => {
    await profile('Ria Kapoor'); await as(other);
    const a = await code(`insert into public.coach_persona(user_id, display_name) values ($1, 'Ria')`, [coach]);
    expect(a).toMatch(/^42501/);
    expect(await code(`insert into public.coach_persona(user_id, display_name) values ($1, 'Zed Fictional')`, [coach])).toBe(a);
  });
});

describe('transport safety: candidate 1831 is ASCII, small and sealed', () => {
  it('is ASCII only, at most 19 KB, and re-sealing it changes nothing', async () => {
    const sql = readFileSync(FILE, 'utf8');
    expect(/[^\x00-\x7f]/.test(sql)).toBe(false);
    expect(Buffer.byteLength(sql)).toBeLessThanOrEqual(19 * 1024);
    const { seal } = await import('../../src/coachpage/sqlSeal.mjs');
    expect(seal(sql, '202612141831_coach_persona_own_name')).toBe(sql);
  });
  it('the self-check aborts when the function body differs from the reviewed file', async () => {
    const sql = readFileSync(FILE, 'utf8'), check = sql.slice(sql.indexOf('do $chk$'), sql.lastIndexOf('commit;'));
    await db.exec('savepoint seal');
    try {
      await db.exec(check);
      await db.exec(`create or replace function coach_private.coach_persona_name_check() returns trigger language plpgsql security definer set search_path = '' as $$ begin return new; end $$`);
      await expect(db.exec(check)).rejects.toThrow(/body of coach_private.coach_persona_name_check differs/);
    } finally { await db.exec('rollback to savepoint seal; release savepoint seal'); }
  });
});
