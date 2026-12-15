// W3.2 (10.04, 10.08): guest read of the coach's published FAQ answers by page ref (readable slug or token), so /c/<slug> never needs the unlisted token.
// DISPOSABLE in-memory database (PGlite) only; validates supabase/candidates/202612151910_faq_by_ref.sql. NOT APPLIED to any hosted project. Fictional data only.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { l5Candidates } from './coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, rival] = [1, 2].map(id), [academy, rivalAcademy] = [11, 12].map(id);
const BASE = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
  '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests',
  '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4',
  '202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b', '202612141829_coach_page_v2_c', '202612141840_coach_faq'];
const PAGE = ['Clay modelling', 'Weekend clay classes for young children, taught my way.', '4 to 7', 'Fictional Area', ''];
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
const one = async (sql: string, args: unknown[] = []) => (await db.query<any>(sql, args)).rows[0];
async function call(sql: string, args: unknown[] = []) { try { return { rows: (await db.query<any>(sql, args)).rows, error: '' }; } catch (e: any) { return { rows: [], error: String(e.code ?? e.message) }; } }
const byRef = async (ref: string | null) => { await as(null); return (await one('select public.get_shared_coach_faq_by_ref($1) r', [ref])).r; };
const tokenOf = async (u: string) => { await db.exec('reset role'); return (await one('select token from public.coach_pages where user_id = $1', [u]))?.token ?? null; };

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec('reset role');
  for (const f of BASE.slice(0, 16)) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'c@example.test',now()),($2,'r@example.test',now())`, [coach, rival]);
  for (const u of [coach, rival]) await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [u]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional R')`, [academy, coach, rivalAcademy, rival]);
  for (const f of BASE.slice(16)) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612151910_faq_by_ref.sql', 'utf8'));
  await db.exec('reset role');
  await as(coach); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', PAGE);
  await db.query(`select public.save_coach_page_v2($1::jsonb)`, [JSON.stringify({ slug: 'fictional-clay', experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [] })]);
  await db.query('select public.publish_coach_page()');
  await db.query(`select public.save_coach_faq($1::jsonb)`, [JSON.stringify({ fees: 'Fees are shared after a short call.', bring: 'Old clothes and a towel.' })]);
  await db.query('select public.publish_coach_faq()');
  await as(rival); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', PAGE); // rival: draft only, never shared
  await db.exec('reset role');
}, 120000);
afterAll(async () => { await db?.close(); });

describe('get_shared_coach_faq_by_ref', () => {
  const answers = { fees: 'Fees are shared after a short call.', bring: 'Old clothes and a towel.' };
  it('serves the published answers by slug (any letter case) and by token, the same record', async () => {
    expect(await byRef('fictional-clay')).toEqual(answers); expect(await byRef('Fictional-Clay')).toEqual(answers); expect(await byRef(await tokenOf(coach))).toEqual(answers);
  });
  it('unknown slug, malformed ref, null and a never-shared coach all give null (nothing leaks)', async () => {
    for (const r of ['no-such-page', 'x', '', null, 'a'.repeat(65), 'b'.repeat(64)]) expect(await byRef(r)).toBeNull();
  });
  it('a draft answer never appears; only published answers are served', async () => {
    await as(coach); await db.query(`select public.save_coach_faq($1::jsonb)`, [JSON.stringify({ ...answers, seats: 'Draft only, not published yet.' })]);
    expect(await byRef('fictional-clay')).toEqual(answers);
  });
  it('unsharing the page makes the ref serve nothing', async () => {
    await as(coach); await db.query('select public.unpublish_coach_page()');
    expect(await byRef('fictional-clay')).toBeNull();
  });
  it('anon may execute only the by-ref read; anon cannot read the answer tables', async () => {
    await as(null);
    expect((await call(`select count(*) from public.coach_faq_published`)).error).toBe('42501');
    await db.exec('reset role');
    const f = await one(`select has_function_privilege('anon','public.get_shared_coach_faq_by_ref(text)','execute') a, has_function_privilege('public','public.get_shared_coach_faq_by_ref(text)','execute') p,
      (select prosecdef from pg_proc where oid='public.get_shared_coach_faq_by_ref(text)'::regprocedure) d, (select proconfig::text from pg_proc where oid='public.get_shared_coach_faq_by_ref(text)'::regprocedure) c`);
    expect(f.a).toBe(true); expect(f.p).toBe(false); expect(f.d).toBe(true); expect(f.c).toContain('search_path=');
  });
});
