// QA-DEF-14400, V6-R-44: supabase/candidates/202612252400_v6_old_text_answers_nobody.sql on a DISPOSABLE in-memory database (PGlite). Fictional data only.
// What a coach typed in the earlier editors (experience, qualifications, own answers to questions) has no screen in V6 any more, so it answers no guest. It stays stored. OLD_TEXT_RED=1 runs it without the file.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, expect, it } from 'vitest';
import { answerFor, assemble, draftPage } from '../src/v6/parent/page';
import { createLibrary } from '../src/library';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`, [coach, other] = [1, 2].map(id);
const CHAIN = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening',
  '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests', '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds',
  '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4', '202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b',
  '202612141829_coach_page_v2_c', '202612141840_coach_faq', '202612141875_page_daily_stats', '202612151910_faq_by_ref', '202612151911_page_event_by_ref', '202612160300_photo_guard', '202612160800_ensure_coach_page_draft',
  '202612160910_fb16_s2_a', '202612160911_fb16_s2_b', '202612160912_fb16_s2_c', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix', '202612161010_fb16_spaces', '202612161020_fb16_links_invites', '202612161050_fb16_page_venue', '202612232160_v6_guest_page_only_shown'];
const FILE = '202612252400_v6_old_text_answers_nobody', OLD = /xylophone|900|crayons|ask early/i, SLUG = 'meera-clay';
let db: PGlite, token = '', before: Record<string, any>;
const sql = async (f: string) => { await db.exec('reset role'); await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8')); };
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
const one = async (q: string, p: unknown[] = []) => (await db.query<{ r: any }>(`select ${q} r`, p)).rows[0]?.r;
const guest = async (who: string | null = null) => { await as(who); const r = { slug: await one('public.public_coach_page_v2($1)', [SLUG]), token: await one('public.public_coach_page_v2($1)', [token]), answersBySlug: await one('public.get_shared_coach_faq_by_ref($1)', [SLUG]), answersByToken: await one('public.get_shared_coach_faq_by_ref($1)', [token]), earlier: await one('public.get_shared_coach_faq($1)', [token]) }; await db.exec('reset role'); return r; };
const mine = async () => { await as(coach); const r = [await one('public.get_my_coach_page()'), await one('public.get_my_coach_faq()')]; await db.exec('reset role'); return r; };
const rights = async () => (await db.query("select p.proname, has_function_privilege('anon',p.oid,'execute') a, has_function_privilege('authenticated',p.oid,'execute') u, p.prosecdef d, p.proconfig::text c from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('public_coach_page_v2','get_shared_coach_faq','get_shared_coach_faq_by_ref') order by 1")).rows;

beforeAll(async () => {
  db = await supabaseDatabase(); for (const f of CHAIN.slice(0, 16)) await sql(f); await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [other, 'o']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Meera','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'draft')`, [coach]);
  for (const f of CHAIN.slice(16)) await sql(f);
  await as(coach); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', ['Clay modelling', 'Weekend clay classes for young children.', '4 to 7', 'Fictional Area', '₹500 a month']);
  await db.query('select public.save_coach_page_v2($1::jsonb)', [JSON.stringify({ slug: SLUG, experience: 'Taught twenty years xylophone', qualifications: 'Diploma xylophone', philosophy: '', teaching_modes: ['offline'], programmes: [], contact_channels: [] })]);
  const p = await one('public.publish_coach_page()'); expect(p.published, JSON.stringify(p)).not.toBe(false);
  await db.query('select public.save_coach_faq($1::jsonb)', [JSON.stringify({ fees: 'It costs ₹900 a month', seats: 'Places on Saturday, ask early', bring: 'Bring crayons' })]); const q = await one('public.publish_coach_faq()'); expect(q.published, JSON.stringify(q)).not.toBe(false);
  await db.exec('reset role'); token = (await db.query<{ token: string }>('select token from public.coach_pages where user_id=$1', [coach])).rows[0].token; before = await guest();
  if (process.env.OLD_TEXT_RED !== '1') { await sql(FILE); await sql(FILE); } // twice: re-runnable
  await db.exec('reset role');
}, 240_000);

it('the old words were there to begin with', () => { for (const r of Object.values(before)) expect(JSON.stringify(r)).toMatch(OLD); });
it('no guest gets them from any function, signed in or not; every key stays and the facts are the same', async () => {
  for (const who of [null, other]) {
    const now = await guest(who); for (const [k, r] of Object.entries(now)) expect(JSON.stringify(r), k).not.toMatch(OLD);
    for (const k of ['slug', 'token'] as const) { expect(now[k]).toEqual({ ...before[k], experience: '', qualifications: '' }); expect(Object.keys(now[k])).toEqual(Object.keys(before[k])); }
    expect([now.answersBySlug, now.answersByToken, now.earlier]).toEqual([{}, {}, {}]);
  }
});
it('Ask & learn hands those questions to the coach, and tells the fee of the page', async () => {
  const g = await guest(), page = assemble({ ...g.slug, photo_url: null }, null, { ref: { kind: 'slug', ref: SLUG }, address: '', answers: g.answersBySlug }), lib = createLibrary({ subject: 'drawing', subjectName: 'Drawing' });
  for (const q of ['How much experience do you have?', 'What are your qualifications?', 'What should we bring?', 'Are there seats?']) expect(answerFor(q, page, lib), q).toEqual({ text: lib.text('profprev.coach-will-answer'), known: false });
  expect(answerFor('What are the fees?', page, lib).text).toContain('₹500'); expect(answerFor('What age is it for?', page, lib).text).toContain('4 to 7');
});
it('the coach keeps every word, and nothing about rights changes', async () => {
  const [page, faq] = await mine(); expect(JSON.stringify(page)).toMatch(/twenty years xylophone/); expect(JSON.stringify(faq)).toMatch(/900/);
  await db.exec('reset role'); expect((await db.query('select count(*)::int n from public.coach_faq_published')).rows).toEqual([{ n: 3 }]);
  expect(await rights()).toEqual(['get_shared_coach_faq', 'get_shared_coach_faq_by_ref', 'public_coach_page_v2'].map(proname => ({ proname, a: true, u: true, d: true, c: '{"search_path=\\"\\""}' })));
});
it('the coach’s own preview of a page that is not published promises none of them either', () => {
  const page = draftPage({ activity: 'Clay modelling', about: '', age_group: '4 to 7', area: 'Fictional Area', price_note: '₹500 a month' }, { experience: 'Taught twenty years xylophone', qualifications: 'Diploma xylophone' }, 'Meera');
  expect(page.activity).toBe('Clay modelling'); expect(JSON.stringify(page)).not.toMatch(OLD);
});
it('a page that is off, or unknown, still gives nothing at all', async () => {
  await as(null); for (const ref of ['f'.repeat(64), 'no-such-page', 'x', '', null]) { expect(await one('public.public_coach_page_v2($1)', [ref])).toBeNull(); expect(await one('public.get_shared_coach_faq_by_ref($1)', [ref])).toBeNull(); expect((await one('public.get_shared_coach_faq($1)', [ref])) ?? null).toBeNull(); }
  await as(coach); await db.query('select public.unpublish_coach_page()'); expect(Object.values(await guest()).map(r => r ?? null)).toEqual([null, null, null, null, null]);
});
