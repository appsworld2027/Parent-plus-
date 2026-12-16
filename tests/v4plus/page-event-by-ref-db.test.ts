// Requirement 10.14 (P163): record_page_event_by_ref; page aggregates on a DISPOSABLE in-memory database (PGlite) only. Validates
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
  '202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b', '202612141829_coach_page_v2_c', '202612141875_page_daily_stats', '202612151911_page_event_by_ref']; // L5 snapshot candidates (split for transport) in apply order, then this one
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
async function call(sql: string, args: unknown[] = []) { try { return { rows: (await db.query<any>(sql, args)).rows, error: '' }; } catch (e: any) { return { rows: [], error: String(e.code ?? e.message) }; } }
const record = (ref: string | null, kind: string, q: string | null = null) => call('select public.record_page_event_by_ref($1,$2,$3)', [ref, kind, q]);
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

describe('10.14 record_page_event_by_ref', () => {
  it('a guest view and question by slug or by token count once each on the published page', async () => {
    await db.exec('reset role'); await db.query(`update public.coach_page_snapshots set slug = 'fictional-clay' where user_id = $1`, [coach]);
    const t = await tokenOf(coach); await as(null);
    expect((await record('fictional-clay', 'view')).error).toBe(''); expect((await record(t, 'view')).error).toBe(''); expect((await record('FICTIONAL-CLAY', 'question', 'fees')).error).toBe('');
    expect(await rowsOf(coach)).toEqual([{ views: 2, requests: 0, questions: { fees: 1 } }]);
  });
  it('unknown, unpublished, rival or empty refs count nothing and raise nothing', async () => {
    await as(null);
    for (const ref of ['no-such-page', 'x', '', null, 'a'.repeat(64), (await tokenOf(quiet)) ?? 'none']) expect((await record(ref, 'view')).error).toBe('');
    expect(await rowsOf(quiet)).toEqual([]); expect((await rowsOf(rival))).toEqual([]);
  });
  it('a bad kind counts nothing; the function returns no data to the guest', async () => {
    await as(null); expect((await record('fictional-clay', 'bogus')).error).toBe('');
    expect((await rowsOf(coach))[0].views).toBe(2);
    expect((await call('select public.record_page_event_by_ref($1,$2,$3) as r', ['fictional-clay', 'view', null])).rows[0].r || null).toBeNull();
  });
  it('a guest cannot read the counters', async () => {
    await as(null); expect((await call('select * from public.coach_page_daily_stats')).error).toBeTruthy();
  });
});
