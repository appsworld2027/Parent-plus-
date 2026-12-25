// P280 finding 18: supabase/candidates/202612232140_v6_enquiry_limits.sql on a DISPOSABLE in-memory database (PGlite). Fictional data only.
// Junk enquiries must not keep a real parent out: one phone cannot fill the list, twenty waiting is no longer a wall, and the coach can take one off the list.
// V6_RED=1 runs the file without the candidate, to show the tests fail on the functions as they were.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`, [ananya, rahul, guest] = [1, 2, 3].map(id);
const CHAIN = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening',
  '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests', '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds',
  '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4', '202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b',
  '202612141829_coach_page_v2_c', '202612141840_coach_faq', '202612141875_page_daily_stats', '202612151910_faq_by_ref', '202612151911_page_event_by_ref', '202612160300_photo_guard', '202612160800_ensure_coach_page_draft',
  '202612160910_fb16_s2_a', '202612160911_fb16_s2_b', '202612160912_fb16_s2_c', '202612161100_fb16_s3_coach_profile', '202612171000_fb16_ux_profile_extras', '202612231000_content_library', '202612231300_v6_profile', '202612232120_v6_parent_page'];
let db: PGlite, token = '';
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
const one = async <T = any>(q: string, p: unknown[] = []) => (await db.query<{ r: T }>(`select ${q} r`, p)).rows[0]?.r;
const root = async <T = any>(q: string, p: unknown[] = []) => { await db.exec('reset role'); return (await db.query<T>(q, p)).rows; };
const code = async (q: string, p: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(q, p); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return String((e as { code?: string }).code); } };
const send = (phone = '9876543210', text = 'Is there a trial class on Saturday?', parent = 'Priya') => one<boolean>('public.submit_page_enquiry($1,$2,$3,$4,$5)', [token, parent, 6, phone, text]);
/** Junk already in the list: `n` enquiries, `days` old, from one phone or from a different one each. */
const junk = (n: number, days: number, phone?: string) => root(`insert into public.visitor_requests(coach_user_id,child_name,guardian_phone,note,created_at) select $1,'Fictional junk',coalesce($4,'80000'||lpad(i::text,5,'0')),'junk '||i,now()-($3||' days')::interval from generate_series(1,$2::int) i`, [ananya, n, String(days), phone ?? null]);
const waiting = async () => (await root<{ n: number }>(`select count(*)::int n from public.visitor_requests where coach_user_id=$1 and status='new'`, [ananya]))[0].n;

beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  const run = async (f: string) => { await db.exec('reset role'); await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8')); };
  for (const f of CHAIN) await run(f);
  if (process.env.V6_RED !== '1') { await run('202612232140_v6_enquiry_limits'); await run('202612232140_v6_enquiry_limits'); } // a replay is safe
  await db.exec('reset role');
  for (const [u, e] of [[ananya, 'a'], [rahul, 'r']]) { await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]); await db.query('insert into public.profiles(id,display_name) values ($1,$2)', [u, 'Fictional Coach']); }
  await db.query('insert into auth.users(id,email) values ($1,$2)', [guest, 'g@example.test']);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Studio')`, [id(11), ananya]);
  await db.query(`insert into public.coach_profile(user_id,gender,expertise) values ($1,'F','{drawing}')`, [ananya]);
  await as(ananya); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', ['Drawing & Art', 'Gentle weekend art classes for young children.', '5 to 12 years', 'Indiranagar', '']);
}, 180_000);
beforeEach(async () => { await db.exec('reset role; begin'); await as(ananya); await one('public.publish_coach_page()'); token = (await root<{ token: string }>('select token from public.coach_pages where user_id=$1', [ananya]))[0].token; });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('a real parent gets through', () => {
  it('twenty junk enquiries waiting do not stop a parent', async () => {
    await junk(20, 2); await as(null); expect(await send()).toBe(true); expect(await waiting()).toBe(21);
  });
  it('one phone has at most three waiting, however many days it takes; another phone is not affected', async () => {
    await junk(3, 5, '9000000001'); await as(null);
    expect(await send('9000000001')).toBe(false); expect(await send('+919000000001', 'again')).toBe(false); // however it is written
    expect(await send('9876543210')).toBe(true);
  });
  it('when the coach has answered, the same phone may write again on a later day', async () => {
    await junk(3, 5, '9000000001'); await root(`update public.visitor_requests set status='seen'`); await as(null); expect(await send('9000000001')).toBe(true);
  });
});
describe('limits that stay', () => {
  it('three a day for one phone, also when the coach removed them', async () => {
    await as(null); for (const t of ['a', 'b', 'c']) expect(await send('9000000001', t)).toBe(true);
    await root(`update public.visitor_requests set status='dismissed'`); await as(null); expect(await send('9000000001', 'd')).toBe(false);
  });
  it('thirty new ones an hour and a hundred waiting for one coach', async () => {
    await junk(29, 0); await as(null); expect(await send('9876543210')).toBe(true); expect(await send('9876543211')).toBe(false);
    await root('delete from public.visitor_requests'); await junk(99, 3); await as(null); expect(await send('9876543210')).toBe(true); expect(await send('9876543211')).toBe(false);
  });
  it('the same enquiry again is answered the same and stored once; bad input and unknown pages are refused', async () => {
    await as(null); expect(await send()).toBe(true); expect(await send()).toBe(true); expect(await waiting()).toBe(1);
    await as(null); expect(await send('12345')).toBe(false); expect(await send('9876543210', 'mail p@example.test')).toBe(false);
    token = 'f'.repeat(64); expect(await send('9876543219')).toBe(false);
  });
});
describe('v6_dismiss_enquiry', () => {
  const first = async () => (await root<{ id: string }>('select id from public.visitor_requests order by created_at limit 1'))[0].id;
  it('takes a new or an answered one off the coach’s list, twice is the same answer, and room is made', async () => {
    await junk(100, 3); await as(null); expect(await send()).toBe(false);
    const target = await first(); await as(ananya); expect(await one('public.v6_dismiss_enquiry($1)', [target])).toBe(true); expect(await one('public.v6_dismiss_enquiry($1)', [target])).toBe(true);
    expect(await waiting()).toBe(99); await as(null); expect(await send()).toBe(true);
    await root(`update public.visitor_requests set status='seen' where id=(select id from public.visitor_requests where status='new' limit 1)`);
    const seen = (await root<{ id: string }>(`select id from public.visitor_requests where status='seen'`))[0].id; await as(ananya); expect(await one('public.v6_dismiss_enquiry($1)', [seen])).toBe(true);
  });
  it('NEGATIVE: another coach, an unverified account, a guest and an unknown id change nothing', async () => {
    await junk(1, 0); const target = await first();
    for (const who of [rahul, guest, null]) { await as(who); expect(await code('select public.v6_dismiss_enquiry($1)', [target]), String(who)).toBe('42501'); }
    await as(ananya); expect(await code('select public.v6_dismiss_enquiry($1)', [id(99)])).toBe('42501'); expect(await code('select public.v6_dismiss_enquiry(null)')).toBe('42501');
    expect(await waiting()).toBe(1);
  });
  it('NEGATIVE: the coach still cannot change the rows directly', async () => {
    await junk(1, 0); await as(ananya); expect(await code(`update public.visitor_requests set status='dismissed'`)).toBe('42501'); expect(await code('delete from public.visitor_requests')).toBe('42501');
  });
});
