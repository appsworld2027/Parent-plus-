// L3 (P129; P125-approved follow-up on #477): the persona display name is checked on the server with the same shared
// public-text rules as the page (coach_private.public_text_error from candidate 1826), so a direct table write or RPC call
// cannot store a name with contact details, a claim or a learner's name. Validates candidate 202612141830 on a DISPOSABLE
// in-memory database only (never parentplus-dev). Fictional data only.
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
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [other, 'o']] as const) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Studio')`, [academy, coach]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Ria Sharma')`, [id(100), academy]);
}, 180_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('coach_persona display name: shared public-text rules on the server', () => {
  it('a normal name is stored (RPC and direct write)', async () => {
    await as(coach);
    expect(await rpc("Ananya Ma'am")).toBe('ok');
    expect(await stored()).toBe("Ananya Ma'am");
    expect(await code(`update public.coach_persona set display_name = 'Ananya R' where user_id = $1`, [coach])).toBe('ok');
  });
  it('contact details, a claim or one of my learners is refused (22023, shared message); nothing stored', async () => {
    await as(coach);
    expect(await rpc('Call 9876543210')).toMatch(/^22023: No phone numbers, emails, handles or links/);
    expect(await rpc('Best rated tutor')).toMatch(/^22023: Keep it about your teaching/);
    expect(await rpc('Ria')).toBe('22023: Do not name children on anything parents or the public see.');
    expect(await code(`insert into public.coach_persona(user_id, display_name) values ($1, 'ananya@example.test')`, [coach])).toMatch(/^22023/);
    expect(await stored()).toBeUndefined();
  });
  it('another coach\'s learners do not block my name (the roster is the caller\'s own)', async () => {
    await as(other);
    expect(await rpc('Ria')).toBe('ok');
  });
  it('an empty name (reset to suggested) and other fields are never blocked', async () => {
    await as(coach);
    expect(await rpc(null)).toBe('ok');
    expect(await code(`select public.coach_persona_save(patch => '{"themeKey":"rose"}'::jsonb)`)).toBe('ok');
  });
  it('an existing name that later matches a new learner does not block saving other fields', async () => {
    await as(coach); await rpc('Kabir Sir');
    await db.exec('reset role'); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Kabir Mehta')`, [id(101), academy]);
    await as(coach);
    expect(await code(`select public.coach_persona_save(patch => '{"themeKey":"mint"}'::jsonb)`)).toBe('ok');
    expect(await rpc('Kabir Sir')).toBe('ok'); // unchanged name: not re-checked
    expect(await rpc('Kabir S')).toBe('22023: Do not name children on anything parents or the public see.');
  });
  it('QA #483 (A8 cross-tenant probe): writing another coach\'s row fails the same way whether or not the name is one of their learners', async () => {
    await as(other);
    const inRoster = await code(`insert into public.coach_persona(user_id, display_name) values ($1, 'Ria')`, [coach]);
    const notInRoster = await code(`insert into public.coach_persona(user_id, display_name) values ($1, 'Zed Fictional')`, [coach]);
    expect(inRoster).toMatch(/^42501/);
    expect(notInRoster).toBe(inRoster);
    await as(coach); await rpc('Ananya R');
    await as(other);
    const upIn = await code(`update public.coach_persona set display_name = 'Ria' where user_id = $1`, [coach]);
    const upOut = await code(`update public.coach_persona set display_name = 'Zed Fictional' where user_id = $1`, [coach]);
    expect(upIn).toBe(upOut);
    expect(await rpc('Other Coach')).toBe('ok'); // other now has a row, so both moves below take the conflict path
    const moveIn = await code(`insert into public.coach_persona(user_id, display_name) values ($1, 'x') on conflict (user_id) do update set user_id = $2, display_name = 'Ria'`, [other, coach]);
    expect(moveIn).toMatch(/^42501/);
    const moveOut = await code(`insert into public.coach_persona(user_id, display_name) values ($1, 'x') on conflict (user_id) do update set user_id = $2, display_name = 'Zed Fictional'`, [other, coach]);
    expect(moveIn).toBe(moveOut);
    await as(null);
    expect(await code(`insert into public.coach_persona(user_id, display_name) values ($1, 'Ria')`, [coach])).toBe(await code(`insert into public.coach_persona(user_id, display_name) values ($1, 'Zed Fictional')`, [coach]));
    await db.exec('reset role'); expect(await stored()).toBe('Ananya R');
  });
  it('the check function is not callable by app users', async () => {
    await as(coach);
    expect(await code('select coach_private.coach_persona_name_check()')).toMatch(/^42/);
  });
});

describe('transport safety (P125, 14 Dec): candidate 1830 is ASCII, small and sealed', () => {
  const FILE = 'supabase/candidates/202612141830_coach_persona_name_check.sql';
  it('is ASCII only, at most 19 KB, and re-sealing it changes nothing (the seal is current)', async () => {
    const sql = readFileSync(FILE, 'utf8');
    expect(/[^\x00-\x7f]/.test(sql)).toBe(false);
    expect(Buffer.byteLength(sql)).toBeLessThanOrEqual(19 * 1024);
    // @ts-expect-error plain .mjs module without types
    const { seal } = await import('../../src/coachpage/sqlSeal.mjs');
    expect(seal(sql, '202612141830_coach_persona_name_check')).toBe(sql);
  });
  it('the self-check aborts when the function body differs from the reviewed file (a transcription slip)', async () => {
    const sql = readFileSync(FILE, 'utf8'), check = sql.slice(sql.indexOf('do $chk$'), sql.lastIndexOf('commit;'));
    await db.exec('savepoint seal');
    try {
      await db.exec(check);
      await db.exec(`create or replace function coach_private.coach_persona_name_check() returns trigger language plpgsql security definer set search_path = '' as $$ begin return new; end $$`);
      await expect(db.exec(check)).rejects.toThrow(/body of coach_private.coach_persona_name_check differs/);
    } finally { await db.exec('rollback to savepoint seal; release savepoint seal'); }
  });
});
