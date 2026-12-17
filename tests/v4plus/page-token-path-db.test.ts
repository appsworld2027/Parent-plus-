// W3.2 (8.02, 8.12; P137 LOW "status='shared' unpinned on the token path", 1829b:122 and page_token_for_ref 1829c:9): every guest read and write by token or slug
// serves only while the page is shared AND the coach is verified AND a snapshot exists, even if a token or snapshot row is left behind.
// DISPOSABLE in-memory database (PGlite) only. Validates candidates 1829 b/c, 1840 and 1910 together. NOT APPLIED anywhere. Fictional data only.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { l5Candidates } from './coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, academy, batch] = [1, 11, 21].map(id);
const BASE = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
  '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests',
  '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4'];
const REST = ['202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b', '202612141829_coach_page_v2_c', '202612141840_coach_faq', '202612151910_faq_by_ref'];
const PAGE = ['Clay modelling', 'Weekend clay classes for young children, taught my way.', '4 to 7', 'Fictional Area', ''];
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
const one = async (sql: string, args: unknown[] = []) => (await db.query<any>(sql, args)).rows[0];
const token = async () => { await db.exec('reset role'); return (await one('select token from public.coach_pages where user_id = $1', [coach])).token as string; };
// What a guest gets from the five by-ref / token reads and the request write.
async function guest(ref: string) {
  await as(null);
  const page = (await one('select public.public_coach_page_v2($1) r', [ref])).r, faq = (await one('select public.get_shared_coach_faq_by_ref($1) r', [ref])).r,
    batches = (await one('select public.get_page_batches_by_ref($1) r', [ref])).r, sent = (await one('select public.submit_visitor_request_by_ref($1,$2,$3,$4) r', [ref, 'Fictional Child', '9876543210', ''])).r;
  const tokPage = ref.length === 64 ? (await one('select public.get_shared_coach_page($1) r', [ref])).r : null;
  return { page, faq, batches, sent, tokPage };
}
beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  for (const f of BASE) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'c@example.test',now())`, [coach]);
  await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [coach]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A')`, [academy, coach]);
  for (const f of REST) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.query(`insert into public.batches(id,academy_id,name,capacity) values ($1,$2,'Fictional Pots',4)`, [batch, academy]).catch(() => undefined);
  await as(coach); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', PAGE);
  await db.query(`select public.save_coach_page_v2($1::jsonb)`, [JSON.stringify({ slug: 'fictional-clay', experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [] })]);
  await db.query('select public.publish_coach_page()');
  await db.query(`select public.save_coach_faq($1::jsonb)`, [JSON.stringify({ fees: 'Fees are shared after a short call.' })]); await db.query('select public.publish_coach_faq()');
  await db.exec('reset role');
}, 120000);
afterAll(async () => { await db?.close(); });

describe('token and slug paths while the page is shared and the coach verified', () => {
  it('serve the page, the FAQ and the batches by token and by slug, and accept a request', async () => {
    const t = await token();
    for (const ref of [t, 'fictional-clay']) { const g = await guest(ref); expect(g.page?.activity).toBe('Clay modelling'); expect(g.faq).toEqual({ fees: 'Fees are shared after a short call.' }); expect(Array.isArray(g.batches)).toBe(true); expect(g.sent).toBe(true); }
  });
});
describe('P137 LOW: nothing is served unless the page is shared (no stale token or left-over snapshot can exist)', () => {
  it('a token cannot outlive the shared status: a row with status off and a token is refused by the table itself', async () => {
    await db.exec('reset role');
    const r = await db.exec(`update public.coach_pages set status = 'off' where user_id = '${coach}'`).then(() => 'updated', (e: any) => String(e.code ?? e.message));
    expect(r).toBe('23514'); // coach_pages_check pairs status and token, so "off with a token" (and so an unpinned token read) cannot exist
    expect((await guest('fictional-clay')).page?.activity).toBe('Clay modelling'); // the failed update changed nothing
  });
  it('unshare drops token and snapshot together: every read gives nothing and the request is refused', async () => {
    const t = await token(); await as(coach); await db.query('select public.unpublish_coach_page()'); await db.exec('reset role');
    expect((await one('select token from public.coach_pages where user_id = $1', [coach])).token).toBeNull();
    expect((await one('select count(*)::int n from public.coach_page_snapshots where user_id = $1', [coach])).n).toBe(0);
    for (const ref of [t, 'fictional-clay']) { const g = await guest(ref); expect(g.page).toBeNull(); expect(g.faq).toBeNull(); expect(g.batches).toEqual([]); expect(g.sent).toBe(false); }
    expect((await guest(t)).tokPage).toBeNull();
    await as(coach); const pub = (await one('select public.publish_coach_page() r')).r; expect(pub.published, JSON.stringify(pub)).not.toBe(false); await db.exec('reset role');
  });
  it('losing Verified takes the page down with its token and snapshot: nothing is served until the coach shares again', async () => {
    const t = await token(); await db.exec(`reset role; update public.provider_profiles set status = 'pending' where user_id = '${coach}'`);
    expect(await token()).toBeNull();
    for (const ref of [t, 'fictional-clay']) { const g = await guest(ref); expect(g.page).toBeNull(); expect(g.faq).toBeNull(); expect(g.batches).toEqual([]); expect(g.sent).toBe(false); }
    await db.exec(`reset role; update public.provider_profiles set status = 'verified' where user_id = '${coach}'`);
    expect((await guest('fictional-clay')).page).toBeNull(); // verification alone does not bring the old link back
    await as(coach); const pub = (await one('select public.publish_coach_page() r')).r; expect(pub.published, JSON.stringify(pub)).not.toBe(false); await db.exec('reset role');
  });
  it('after unshare and re-share the old token is dead and the new one works', async () => {
    const old = await token(); await as(coach); await db.query('select public.unpublish_coach_page()'); await db.query('select public.publish_coach_page()');
    const fresh = await token(); expect(fresh).not.toBe(old);
    expect((await guest(old)).page).toBeNull(); expect((await guest(old)).sent).toBe(false); expect((await guest(fresh)).page?.activity).toBe('Clay modelling');
  });
  it('a 64-character slug-shaped ref is never read as a slug', async () => { expect((await guest('a'.repeat(64))).page).toBeNull(); });
});
