// Requirement 10.14: page aggregates on a DISPOSABLE in-memory database (PGlite) only. Validates
// supabase/candidates/202612141875_page_daily_stats.sql (NOT APPLIED). One row per coach per day with counters only; guests can only
// add to the counters of a page that is published (snapshot exists, shared, verified); only the owner reads them; no visitor identity
// column exists. Fictional data only.
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { l5Candidates } from './coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, rival, quiet] = [1, 2, 3].map(id);
const CHAIN = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
  '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests',
  '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4',
  ...l5Candidates(), '202612141875_page_daily_stats']; // L5 snapshot candidates (split for transport) in apply order, then this one
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
async function call(sql: string, args: unknown[] = []) { try { return { rows: (await db.query<any>(sql, args)).rows, error: '' }; } catch (e: any) { return { rows: [], error: String(e.code ?? e.message) }; } }
const record = (token: string | null, kind: string, q: string | null = null) => call('select public.record_page_event($1,$2,$3)', [token, kind, q]);
const tokenOf = async (u: string) => { await db.exec('reset role'); return (await db.query<any>('select token from public.coach_pages where user_id = $1', [u])).rows[0]?.token ?? null; };
const rowsOf = async (u: string) => { await db.exec('reset role'); return (await db.query<any>('select views, requests, questions from public.coach_page_daily_stats where user_id = $1', [u])).rows; };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of CHAIN) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [rival, 'r'], [quiet, 'q']] as const) {
    await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
    await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [u]);
  }
  for (const u of [coach, rival, quiet]) {
    await as(u); await db.query(`select public.save_coach_page('Clay modelling','Weekend clay classes for young children, taught my way.','4 to 7','Fictional Area','')`);
    if (u !== quiet) await db.query('select public.publish_coach_page()');
  }
  await db.exec('reset role');
}, 60000);
afterAll(async () => { await db?.close(); });

describe('10.14 coach_page_daily_stats', () => {
  it('a guest view, request and question on a published page add to one row for today; nothing else is stored', async () => {
    const t = await tokenOf(coach);
    await as(null);
    for (const [k, q] of [['view', null], ['view', null], ['question', 'fees'], ['question', 'fees'], ['question', 'timings']] as const) expect((await record(t, k, q)).error).toBe('');
    expect(await rowsOf(coach)).toEqual([{ views: 2, requests: 0, questions: { fees: 2, timings: 1 } }]);
  });
  it('requests are counted by the server when a real join request is stored (trigger), never by a guest call; nothing of the request is copied', async () => {
    const t = await tokenOf(coach);
    await as(null); expect((await record(t, 'request')).error).toBe('');
    expect((await rowsOf(coach))[0].requests).toBe(0);
    await db.exec('reset role');
    await db.query(`insert into public.visitor_requests(coach_user_id, child_name, guardian_phone) values ($1, 'Fictional Child', '9876543210')`, [coach]);
    const r = await rowsOf(coach);
    expect(r[0].requests).toBe(1);
    expect(JSON.stringify(r)).not.toMatch(/Fictional Child|98765/);
  });
  it('a join request for a coach with no page row is still stored (the counter never blocks a request)', async () => {
    await db.exec('reset role; begin');
    const extra = id(9);
    await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'x@example.test',now())`, [extra]);
    await db.query(`insert into public.provider_profiles(user_id,status) values ($1,'verified')`, [extra]);
    expect((await call(`insert into public.visitor_requests(coach_user_id, child_name, guardian_phone) values ($1, 'Fictional Child', '9876543210')`, [extra])).error).toBe('');
    expect(await rowsOf(extra)).toEqual([]);
    await db.exec('rollback');
  });
  it('no visitor identity column exists: exactly user_id, day, counters and updated_at', async () => {
    await db.exec('reset role');
    const cols = (await db.query<any>(`select column_name from information_schema.columns where table_schema='public' and table_name='coach_page_daily_stats' order by column_name`)).rows.map(r => r.column_name);
    expect(cols).toEqual(['day', 'questions', 'requests', 'updated_at', 'user_id', 'views']);
  });
  it('unknown token, no token, an unpublished page or an unknown kind count nothing and reveal nothing (no error)', async () => {
    const q = await tokenOf(quiet);
    await as(null);
    for (const [t, k] of [['f'.repeat(64), 'view'], [null, 'view'], [q, 'view'], [await tokenOf(coach), 'delete']] as const) expect((await record(t, k)).error).toBe('');
    expect(await rowsOf(quiet)).toEqual([]);
    expect((await rowsOf(coach))[0].views).toBe(2);
  });
  it('a question key that is not a plain intent slug is stored as "other"; at most 12 distinct keys a day', async () => {
    const t = await tokenOf(rival);
    await as(null);
    await record(t, 'question', 'Call me on 98765 43210');
    for (let i = 0; i < 15; i++) await record(t, 'question', `topic_${String.fromCharCode(97 + i)}`);
    const qs = (await rowsOf(rival))[0].questions;
    expect(JSON.stringify(qs)).not.toMatch(/98765|Call/);
    expect(Object.keys(qs).length).toBeLessThanOrEqual(12);
    expect(qs.other).toBeGreaterThanOrEqual(1);
  });
  it('only the owner reads their rows; anon and other coaches read nothing; nobody writes the table directly', async () => {
    await as(coach); expect((await call('select views from public.coach_page_daily_stats')).rows).toEqual([{ views: 2 }]);
    await as(rival); expect((await call('select views from public.coach_page_daily_stats where user_id = $1', [coach])).rows).toEqual([]);
    await as(null); expect((await call('select * from public.coach_page_daily_stats')).error).toBe('42501');
    await as(coach);
    expect((await call(`insert into public.coach_page_daily_stats(user_id, day, views) values ($1, current_date + 1, 999)`, [coach])).error).toBe('42501');
    expect((await call(`update public.coach_page_daily_stats set views = 999`)).error).toBe('42501');
  });
  it('record_page_event is SECURITY DEFINER with an empty search_path; anon and authenticated may execute it', async () => {
    await db.exec('reset role');
    const f = (await db.query<any>(`select prosecdef, proconfig from pg_proc where proname = 'record_page_event'`)).rows[0];
    expect(f.prosecdef).toBe(true);
    expect(f.proconfig).toContain('search_path=""');
    for (const r of ['anon', 'authenticated']) expect((await db.query<any>(`select has_function_privilege($1, 'public.record_page_event(text,text,text)', 'execute') ok`, [r])).rows[0].ok).toBe(true);
  });
  it('deleting the page removes its counters (cascade)', async () => {
    await db.exec('reset role; begin');
    await db.query('delete from public.coach_pages where user_id = $1', [coach]);
    expect(await rowsOf(coach)).toEqual([]);
    await db.exec('rollback');
  });
});
