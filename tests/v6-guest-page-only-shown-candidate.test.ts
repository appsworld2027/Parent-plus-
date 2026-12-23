// V6-R-44, P280 retest: supabase/candidates/202612232160_v6_guest_page_only_shown.sql on a DISPOSABLE in-memory database (PGlite). Fictional data only.
// A guest who asks the database directly gets no more than the V6 parent page shows.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, expect, it } from 'vitest';
import { answerFor, assemble } from '../src/v6/parent/page';
import { createLibrary } from '../src/library';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`, [coach, owner, academy] = [1, 2, 11].map(id);
const CHAIN = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening',
  '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests', '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds',
  '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4', '202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b',
  '202612141829_coach_page_v2_c', '202612141840_coach_faq', '202612141875_page_daily_stats', '202612151910_faq_by_ref', '202612151911_page_event_by_ref', '202612160300_photo_guard', '202612160800_ensure_coach_page_draft',
  '202612160910_fb16_s2_a', '202612160911_fb16_s2_b', '202612160912_fb16_s2_c', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix', '202612161010_fb16_spaces', '202612161020_fb16_links_invites', '202612161050_fb16_page_venue'];
const FILE = '202612232160_v6_guest_page_only_shown', SECRET = /Old story|My way|Old outcome|photo-key|whatsapp|Sunrise|berry/i;
let db: PGlite, token = '';
const sql = (f: string) => db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
const one = async (q: string, p: unknown[] = []) => (await db.query<{ r: any }>(`select ${q} r`, p)).rows[0]?.r;
const guest = async (who: string | null = null) => { await as(who); const r = { slug: await one('public.public_coach_page_v2($1)', ['meera-clay']), token: await one('public.public_coach_page_v2($1)', [token]), earlier: await one('public.get_shared_coach_page($1)', [token]) }; await db.exec('reset role'); return r; };
const grants = async () => (await db.query("select routine_name, grantee from information_schema.routine_privileges where routine_name in ('public_coach_page_v2','get_shared_coach_page') order by 1,2")).rows;
const types = (o: object) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? 'list' : v === null ? 'none' : typeof v]));

beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  for (const f of CHAIN.slice(0, 16)) await sql(f);
  for (const [u, e] of [[coach, 'c'], [owner, 'o']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Sunrise Academy')`, [academy, owner]);
  await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Meera','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'draft')`, [coach]);
  for (const f of CHAIN.slice(16)) { await db.exec('reset role'); await sql(f); }
  await as(coach); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', ['Clay modelling', 'Old story of my weekend clay classes for children.', '4 to 7', 'Fictional Area', '₹500 a month']);
  await db.query('select public.save_coach_page_v2($1::jsonb)', [JSON.stringify({ slug: 'meera-clay', experience: 'Ten years of clay', qualifications: 'Diploma in ceramics', philosophy: 'My way of teaching clay', teaching_modes: ['offline'], programmes: [{ name: 'First clay', outcomes: ['Old outcome of the programme'] }], contact_channels: ['whatsapp'] })]);
  const p = await one('public.publish_coach_page()'); expect(p.published, JSON.stringify(p)).not.toBe(false);
  await db.exec('reset role'); token = (await db.query<{ token: string }>('select token from public.coach_pages where user_id=$1', [coach])).rows[0].token;
  await db.query("update public.coach_page_snapshots set photo_path = 'photo-key/a.jpg', theme_key = 'berry' where user_id = $1", [coach]).catch(async () => { await db.query("update public.coach_page_snapshots set photo_path = 'photo-key/a.jpg' where user_id = $1", [coach]); });
}, 240_000);

it('before: the old text is sent although the page does not show it; after: guests, also signed-in ones, get what the page shows', async () => {
  const before = await guest(), allowed = await grants(); for (const r of Object.values(before)) expect(JSON.stringify(r)).toMatch(SECRET);
  await as(coach); const mine = await one('public.get_my_coach_page()'); expect(JSON.stringify(mine)).toMatch(/Old story.*|My way/);
  await db.exec('reset role'); await sql(FILE); await sql(FILE); await db.exec('reset role');
  for (const who of [null, owner]) {
    const after = await guest(who); for (const r of Object.values(after)) expect(JSON.stringify(r)).not.toMatch(SECRET);
    for (const k of ['slug', 'token'] as const) {
      expect(after[k]).toEqual({ ...before[k], about: '', philosophy: '', programmes: [], contact_channels: [], photo_path: null, theme_key: null, academy: null });
      expect(Object.keys(after[k])).toEqual(Object.keys(before[k])); // no key is gone: an open page keeps working
    }
    expect(after.earlier).toEqual({ ...before.earlier, about: '', academy: null });
  }
  expect(types(before.slug)).toMatchObject({ about: 'string', programmes: 'list', contact_channels: 'list' });
  expect(await grants()).toEqual(allowed); await as(coach); expect(await one('public.get_my_coach_page()')).toEqual(mine); // the coach keeps their own text
});
it('the V6 page says the same with the shorter answer', async () => {
  const { slug: d } = await guest(), page = { ...d, photo_url: null }, p = assemble(page, null, { ref: { kind: 'slug', ref: 'meera-clay' }, address: '', answers: null }), lib = createLibrary({ subject: 'drawing', subjectName: 'Drawing' });
  expect(p.name).toBe('Fictional Meera'); for (const [q, a] of [['What is your experience?', 'Ten years of clay'], ['What are your qualifications?', 'Diploma in ceramics'], ['What age is it for?', '4 to 7'], ['What are the fees?', '₹500']]) expect(answerFor(q, p, lib).text, q).toContain(a);
});
it('unknown, malformed and switched-off pages still give nothing', async () => {
  await as(null); for (const ref of ['f'.repeat(64), 'no-such-page', 'x', '', null]) expect(await one('public.public_coach_page_v2($1)', [ref])).toBeNull();
  await as(coach); await db.query('select public.unpublish_coach_page()'); const off = await guest(); expect(Object.values(off).map(r => r ?? null)).toEqual([null, null, null]);
});
