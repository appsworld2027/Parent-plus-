// W3.3 slice 2 (10.08 coach FAQ editor; MODULE-CONTRACTS 5.2): coach_faq drafts, published answers and the guest read, on a
// DISPOSABLE in-memory database (PGlite) only. Validates supabase/candidates/202612141840_coach_faq.sql on top of L5's W3.0 snapshot
// (202612141825..1827). NOT APPLIED to any hosted project. Fictional data only.
// Covers: drafts never reach guests until publish; publish runs the same server validator as the page (contact, address, claims,
// roster child names), all-or-nothing; only fees, seats and what to bring are editable; a roster change removes a published answer
// that now names a learner; unpublishing the page drops published answers; owner-only access; grants and search_path.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { l5Candidates } from './coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, rival, unverifiedEmail] = [1, 2, 3].map(id);
const [academy, rivalAcademy] = [11, 12].map(id);
const BASE = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
  '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests',
  '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4',
  ...l5Candidates()]; // W3.0 1825 parts, 1826 a-c, 1827 (transport-safe split, #480)
const MINE = ['202612141840_coach_faq'];
const PAGE = ['Clay modelling', 'Weekend clay classes for young children, taught my way.', '4 to 7', 'Fictional Area', 'Fictional 1500 per month'];

let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
const one = async (sql: string, args: unknown[] = []) => (await db.query<any>(sql, args)).rows[0];
async function call(sql: string, args: unknown[] = []) { try { return { rows: (await db.query<any>(sql, args)).rows, error: '' }; } catch (e: any) { return { rows: [], error: String(e.code ?? e.message) }; } }
const save = async (answers: Record<string, string>) => (await one('select public.save_coach_faq($1::jsonb) r', [JSON.stringify(answers)])).r;
const publish = async () => (await one('select public.publish_coach_faq() r')).r;
const mine = async () => (await one('select public.get_my_coach_faq() r')).r;
const tokenOf = async (u: string) => { await db.exec('reset role'); return (await one('select token from public.coach_pages where user_id = $1', [u]))?.token ?? null; };
const guest = async (token: string | null) => { await as(null); return (await one('select public.get_shared_coach_faq($1) r', [token])).r; };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of BASE) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'c@example.test',now()),($2,'r@example.test',now()),($3,'u@example.test',null)`, [coach, rival, unverifiedEmail]);
  for (const u of [coach, rival]) await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [u]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional R')`, [academy, coach, rivalAcademy, rival]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Aarav Sharma'),($3,$2,'Riya')`, [id(100), academy, id(101)]);
  for (const f of MINE) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  for (const u of [coach, rival]) { await as(u); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', PAGE); await db.query('select public.publish_coach_page()'); }
  await db.exec('reset role');
}, 60000);
afterAll(async () => { await db?.close(); });

describe('10.08 coach FAQ editor: drafts, publish, guest read', () => {
  it('a saved draft never reaches guests until publish; then guests see exactly the published answers', async () => {
    await as(coach);
    const r = await save({ fees: 'Fees are shared after a short call.', bring: 'Old clothes and a towel.' });
    expect(r.field_errors).toEqual({});
    const token = await tokenOf(coach);
    expect(await guest(token)).toEqual({});
    await as(coach); const p = await publish();
    expect(p.published).toBe(true);
    expect(await guest(token)).toEqual({ fees: 'Fees are shared after a short call.', bring: 'Old clothes and a towel.' });
    await as(coach); await save({ fees: 'Changed draft, not yet public.' });
    expect((await guest(token)).fees).toBe('Fees are shared after a short call.');
    await as(coach); const m = await mine();
    expect(m.drafts.fees).toBe('Changed draft, not yet public.'); expect(m.published.fees).toBe('Fees are shared after a short call.'); expect(m.unpublished_changes).toBe(true);
    expect(m.page_published).toBe(true);
  });
  it('only fees, seats and what to bring are editable; long answers are refused', async () => {
    await as(coach);
    expect((await call(`select public.save_coach_faq('{"contact":"Call me"}'::jsonb)`)).error).toBe('22023');
    expect((await call(`select public.save_coach_faq('["fees"]'::jsonb)`)).error).toBe('22023');
    expect((await call('select public.save_coach_faq($1::jsonb)', [JSON.stringify({ seats: 'x'.repeat(301) })])).error).toBe('22023');
  });
  it('save shows field errors early (same server validator as the page) but keeps the draft private', async () => {
    await as(coach);
    const r = await save({ fees: 'Call 98765 43210 for fees', seats: 'Aarav has the last seat', bring: 'Come near the Metro station gate' });
    expect(Object.keys(r.field_errors).sort()).toEqual(['bring', 'fees', 'seats']);
    expect(r.field_errors.seats).toBe('Do not name children on anything parents or the public see.');
  });
  it('publish is all-or-nothing: one failing answer publishes nothing and returns field errors', async () => {
    const token = await tokenOf(coach); const before = await guest(token);
    await as(coach); await save({ fees: 'Fictional 1500 per month', seats: 'Riya and Aarav are in the 5 PM batch', bring: '' });
    const p = await publish();
    expect(p.published).toBe(false); expect(Object.keys(p.field_errors)).toEqual(['seats']);
    expect(await guest(token)).toEqual(before);
  });
  it('claims are refused too (no ratings, discounts or free trials)', async () => {
    await as(coach); const r = await save({ fees: '50% off, best coach in town', seats: '', bring: '' });
    expect(Object.keys(r.field_errors)).toEqual(['fees']);
  });
  it('an emptied answer is removed from the public copy on the next publish', async () => {
    await as(coach); await save({ fees: 'Fictional 1500 per month', seats: '', bring: '' });
    expect((await publish()).published).toBe(true);
    expect(await guest(await tokenOf(coach))).toEqual({ fees: 'Fictional 1500 per month' });
  });
  it('publishing FAQ answers needs a published page', async () => {
    await as(rival); await db.query('select public.unpublish_coach_page()');
    await save({ fees: 'Ask me' });
    expect((await call('select public.publish_coach_faq()')).error).toBe('22023');
    expect((await mine()).page_published).toBe(false);
    await db.query('select public.publish_coach_page()');
  });
});

describe('5.2 items 2 and 3: roster re-check and unpublish', () => {
  it('a learner added later whose name appears in a published answer: the answer is removed and listed for the coach', async () => {
    await as(coach); await save({ fees: 'Fictional 1500 per month', seats: 'Ask about Zoya’s old seat', bring: '' }); expect((await publish()).published).toBe(true);
    const token = await tokenOf(coach); expect((await guest(token)).seats).toMatch(/Zoya/);
    await db.exec('reset role'); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Zoya Khan')`, [id(102), academy]);
    expect(await guest(token)).toEqual({ fees: 'Fictional 1500 per month' });
    await as(coach); const m = await mine();
    expect(m.removed.map((r: any) => r.intent)).toEqual(['seats']); expect(m.published.seats).toBeUndefined();
    await save({ seats: 'Ask about seats' }); expect((await publish()).published).toBe(true);
    expect((await mine()).removed).toEqual([]);
  });
  it('a learner in another coach’s academy does not touch this coach’s answers', async () => {
    const token = await tokenOf(coach); const before = await guest(token);
    await db.exec('reset role'); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Seats Fictional')`, [id(103), rivalAcademy]);
    expect(await guest(token)).toEqual(before);
  });
  it('unpublishing the page drops the published answers; guests get null', async () => {
    const token = await tokenOf(coach); await as(coach); await db.query('select public.unpublish_coach_page()');
    expect(await guest(token)).toBeNull();
    await db.exec('reset role'); expect((await one('select count(*)::int n from public.coach_faq_published where user_id = $1', [coach])).n).toBe(0);
    await as(coach); expect((await mine()).drafts.fees).toBe('Fictional 1500 per month');
    await db.query('select public.publish_coach_page()');
  });
});

describe('access: owner only, anon only the guest read, fail closed', () => {
  it('unknown, null or short tokens return null', async () => {
    for (const t of [null, '', 'x', 'a'.repeat(64)]) expect(await guest(t)).toBeNull();
  });
  it('another coach cannot read or write my drafts; tables are not readable or writable directly', async () => {
    await as(rival); const m = await mine(); expect(JSON.stringify(m)).not.toMatch(/1500/);
    for (const sql of ['select * from public.coach_faq', 'select * from public.coach_faq_published', 'select * from public.coach_faq_removals']) {
      await as(rival); const r = await call(sql); expect(r.error === '42501' || r.rows.every((x: any) => x.user_id === rival), sql).toBe(true);
      await as(null); expect((await call(sql)).error, sql).toBe('42501');
    }
    await as(coach); expect((await call(`insert into public.coach_faq(user_id,intent,answer) values ('${coach}','fees','direct')`)).error).toBe('42501');
    expect((await call(`update public.coach_faq_published set answer = 'x'`)).error).toBe('42501');
  });
  it('an unverified email cannot save or publish', async () => {
    await as(unverifiedEmail);
    expect((await call(`select public.save_coach_faq('{"fees":"x"}'::jsonb)`)).error).toBe('42501');
    expect((await call('select public.publish_coach_faq()')).error).toBe('42501');
  });
  it('every new function has an empty search_path; public ones are SECURITY DEFINER; anon may execute only the guest read', async () => {
    await db.exec('reset role');
    const fns = (await db.query<any>(`select p.oid::regprocedure::text sig, p.prosecdef, p.proconfig, has_function_privilege('anon', p.oid, 'execute') anon, has_function_privilege('authenticated', p.oid, 'execute') auth
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace where (n.nspname = 'public' and p.proname in ('save_coach_faq','publish_coach_faq','get_my_coach_faq','get_shared_coach_faq'))
      or (n.nspname = 'coach_private' and p.proname in ('faq_field_errors','recheck_published_faq','recheck_faq_on_roster_change','drop_faq_when_off'))`)).rows;
    expect(fns).toHaveLength(8);
    for (const f of fns) expect(f.proconfig, f.sig).toContain('search_path=""');
    for (const f of fns.filter(f => f.sig.startsWith('public.') || !f.sig.includes('.'))) expect(f.prosecdef, f.sig).toBe(true);
    expect(fns.filter(f => f.anon).map(f => f.sig)).toEqual(['get_shared_coach_faq(text)']);
    expect(fns.filter(f => f.auth && f.sig.startsWith('coach_private.')).map(f => f.sig)).toEqual([]);
  });
});

describe('transport safety (P125, 14 Dec): candidate 1840 is ASCII, small and sealed', () => {
  const FILE = 'supabase/candidates/202612141840_coach_faq.sql';
  it('is ASCII only, at most 19 KB, and re-sealing it changes nothing (the seal is current)', async () => {
    const sql = readFileSync(FILE, 'utf8');
    expect(/[^\x00-\x7f]/.test(sql)).toBe(false);
    expect(Buffer.byteLength(sql)).toBeLessThanOrEqual(19 * 1024);
    // @ts-expect-error plain .mjs module without types
    const { seal } = await import('../../src/coachpage/sqlSeal.mjs');
    expect(seal(sql, '202612141840_coach_faq')).toBe(sql);
  });
  it('the self-check aborts when a function body differs from the reviewed file (a transcription slip)', async () => {
    const sql = readFileSync(FILE, 'utf8'), check = sql.slice(sql.indexOf('do $chk$'), sql.lastIndexOf('commit;'));
    await db.exec('reset role'); await db.exec('begin');
    try {
      await db.exec(check); // untouched: passes
      await db.exec(`create or replace function public.get_shared_coach_faq(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$ select '{}'::jsonb $$`);
      await expect(db.exec(check)).rejects.toThrow(/body of public.get_shared_coach_faq differs/);
    } finally { await db.exec('rollback'); }
  });
});
