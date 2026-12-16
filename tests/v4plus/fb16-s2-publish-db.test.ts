// FB16 stage S2 (D3 verification parked, D5 no verification gate on publishing), C9 permission and fail-closed paths.
// DISPOSABLE in-memory database (PGlite) only. Validates candidates 202612160910/0911/0912_fb16_s2_{a,b,c} on top of the applied chain. NOT APPLIED anywhere. Fictional data only.
// FB16_S2_OFF=1 skips the three S2 candidates, which shows these tests failing against the old verified-only rules.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { l5Candidates } from './coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [draftCoach, noProfile, other, unconfirmed, academy] = [1, 2, 3, 4, 11].map(id);
const BASE = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
  '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests',
  '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4'];
const REST = ['202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b', '202612141829_coach_page_v2_c',
  '202612141840_coach_faq', '202612141875_page_daily_stats', '202612151910_faq_by_ref', '202612151911_page_event_by_ref', '202612160300_photo_guard', '202612160800_ensure_coach_page_draft'];
const S2 = ['202612160910_fb16_s2_a', '202612160911_fb16_s2_b', '202612160912_fb16_s2_c'];
const PAGE = ['Clay modelling', 'Weekend clay classes for young children, taught my way.', '4 to 7', 'Fictional Area', ''];
const FNS = ['public.get_my_coach_page()', 'public.save_coach_page(text,text,text,text,text)', 'public.ensure_coach_page_draft(text,text,text,text,text)', 'public.publish_coach_page()',
  'public.get_shared_coach_page(text)', 'public.submit_visitor_request(text,text,text,text)', 'public.get_shared_page_batches(text)', 'public.public_coach_page_v2(text)',
  'public.publish_coach_faq()', 'public.get_shared_coach_faq(text)', 'public.record_page_event(text,text,text)', 'public.get_shared_coach_faq_by_ref(text)'];
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
const one = async (sql: string, args: unknown[] = []) => (await db.query<any>(sql, args)).rows[0];
const code = (p: Promise<unknown>) => p.then(() => 'ok', (e: any) => String(e.code ?? e.message));
const token = async (u: string) => { await db.exec('reset role'); return (await one('select token from public.coach_pages where user_id = $1', [u])).token as string | null; };
const acls = async () => Object.fromEntries(await Promise.all(FNS.map(async f => [f, (await one('select proacl::text a from pg_proc where oid = $1::regprocedure', [f])).a]))) as Record<string, string>;
async function guest(ref: string) {
  await as(null);
  const page = (await one('select public.public_coach_page_v2($1) r', [ref])).r, faq = (await one('select public.get_shared_coach_faq_by_ref($1) r', [ref])).r,
    sent = (await one('select public.submit_visitor_request_by_ref($1,$2,$3,$4) r', [ref, 'Fictional Child', '9876543210', ''])).r;
  const tokPage = ref.length === 64 ? (await one('select public.get_shared_coach_page($1) r', [ref])).r : null;
  return { page, faq, sent, tokPage };
}
let before: Record<string, string>;
beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  for (const f of BASE) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  for (const [u, e, ok] of [[draftCoach, 'd@example.test', true], [noProfile, 'n@example.test', true], [other, 'o@example.test', true], [unconfirmed, 'u@example.test', false]] as const)
    await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,${ok ? 'now()' : 'null'})`, [u, e]);
  await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'draft')`, [draftCoach]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A')`, [academy, draftCoach]);
  for (const f of REST) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  before = await acls();
  if (!process.env.FB16_S2_OFF) for (const f of S2) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
}, 180000);
afterAll(async () => { await db?.close(); });

describe('FB16-S2-01 a coach who is not Verified can save, publish and be read', () => {
  it('draft profile: publish works, token and slug reads serve the snapshot, a request is accepted, the FAQ is served', async () => {
    await as(draftCoach); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', PAGE);
    await db.query(`select public.save_coach_page_v2($1::jsonb)`, [JSON.stringify({ slug: 'fictional-clay', experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [] })]);
    const pub = (await one('select public.publish_coach_page() r')).r; expect(pub.published, JSON.stringify(pub)).not.toBe(false);
    await db.query(`select public.save_coach_faq($1::jsonb)`, [JSON.stringify({ fees: 'Fees are shared after a short call.' })]); await db.query('select public.publish_coach_faq()');
    const t = (await token(draftCoach))!; expect(t).toHaveLength(64);
    for (const ref of [t, 'fictional-clay']) { const g = await guest(ref); expect(g.page?.activity).toBe('Clay modelling'); expect(g.faq).toEqual({ fees: 'Fees are shared after a short call.' }); expect(g.sent).toBe(true); }
    expect((await guest(t)).tokPage?.activity).toBe('Clay modelling');
    await as(draftCoach); expect((await one('select public.get_my_coach_page() r')).r.eligible).toBe(true);
  });
  it('a coach with no provider profile row at all can draft and publish', async () => {
    await as(noProfile);
    const d = (await one('select public.ensure_coach_page_draft($1,$2,$3,$4,$5) r', ['Drawing', 'Weekend drawing classes for young children, taught my way.', '6 to 9', 'Fictional Place', '']).catch(e => ({ r: String(e.code) }))).r;
    expect(d, JSON.stringify(d)).not.toBe('42501');
    await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', ['Drawing', 'Weekend drawing classes for young children, taught my way.', '6 to 9', 'Fictional Place', '']);
    const pub = (await one('select public.publish_coach_page() r')).r; expect(pub.published, JSON.stringify(pub)).not.toBe(false);
    expect((await token(noProfile))).toHaveLength(64);
    expect((await one("select status, name from public.provider_profiles where user_id = $1", [noProfile]))).toEqual({ status: 'draft', name: '' }); // empty private draft row, nothing public
  });
});
describe('FB16-S2-02 the old unshare-on-unverify no longer unpublishes', () => {
  it('rejecting or un-verifying the profile leaves the page shared and readable', async () => {
    const t = (await token(draftCoach))!;
    await db.exec(`reset role; update public.provider_profiles set status = 'verified' where user_id = '${draftCoach}'; update public.provider_profiles set status = 'rejected' where user_id = '${draftCoach}'`);
    expect(await token(draftCoach)).toBe(t); expect((await guest('fictional-clay')).page?.activity).toBe('Clay modelling');
  });
});
describe('FB16-S2-03 fail-closed paths stay closed', () => {
  it('anon and a stranger cannot publish or write; an unconfirmed e-mail is refused', async () => {
    await as(null); expect(await code(db.query('select public.publish_coach_page()'))).not.toBe('ok'); expect(await code(db.query('select public.save_coach_page($1,$2,$3,$4,$5)', PAGE))).not.toBe('ok');
    await as(other); expect(await code(db.query('select public.publish_coach_page()'))).toBe('22023'); // owner-only: no page of their own to publish, nothing of anyone else's is touched
    await as(unconfirmed); expect(await code(db.query('select public.publish_coach_page()'))).toBe('42501');
    expect(await code(db.query('select public.ensure_coach_page_draft($1,$2,$3,$4,$5)', ['Drawing', 'Weekend drawing classes for young children, taught my way.', '6 to 9', 'Fictional Place', '']))).toBe('42501');
    expect(await token(draftCoach)).toHaveLength(64); // untouched by the attempts above
  });
  it('anon cannot read a page that was never published, an unknown token or a slug of nobody', async () => {
    for (const ref of ['b'.repeat(64), 'nobody-here']) { const g = await guest(ref); expect(g.page).toBeNull(); expect(g.faq).toBeNull(); expect(g.sent).toBe(false); expect(g.tokPage).toBeNull(); }
  });
  it('guest page carries only the whitelist: no child names, contact, address or ids', async () => {
    const page = (await guest('fictional-clay')).page as Record<string, unknown>;
    expect(Object.keys(page).sort()).toEqual(['about', 'activity', 'age_group', 'area', 'coach_name', 'contact_channels', 'experience', 'pack', 'philosophy', 'photo_path', 'price_note', 'programmes', 'qualifications', 'slug', 'teaching_modes', 'theme_key', 'timings']);
  });
  it('unpublish still works: token and snapshot go, every guest read gives nothing, the request is refused', async () => {
    const t = (await token(draftCoach))!; await as(draftCoach); await db.query('select public.unpublish_coach_page()'); await db.exec('reset role');
    expect(await token(draftCoach)).toBeNull();
    for (const ref of [t, 'fictional-clay']) { const g = await guest(ref); expect(g.page).toBeNull(); expect(g.faq).toBeNull(); expect(g.sent).toBe(false); }
  });
  it('no grant was widened: every function keeps its EXECUTE list, and anon still cannot run the owner functions', async () => {
    expect(await acls()).toEqual(before);
    await as(null); for (const f of ['public.publish_coach_page()', 'public.get_my_coach_page()']) expect(await code(db.query(`select ${f}`))).toBe('42501');
  });
});
