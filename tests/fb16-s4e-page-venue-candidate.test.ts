// FB16-S4e (B3 to B6, D6; C9): academy name on an Associate Coach's page at READ TIME, turn-off request with 24 h fail-open, venue with an owner-only flat number.
// DISPOSABLE in-memory database (PGlite) only. Validates 202612161050_fb16_page_venue.sql on top of the page chain and S2. NOT APPLIED anywhere. Fictional data only.
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [ac, owner, stranger, unconfirmed, anon, otherOwner, acOwn, academy, otherAcademy] = [1, 2, 3, 4, 5, 6, 11, 12, 13].map(id);
const [bOwn, bAcademy, stu, stuAcademy] = [31, 32, 21, 22].map(id);
const FLAT = 'Flat 4B Tower Zeta', STUDENT = 'Zorbaflux Learner', ACADEMY_CLASS = 'Academy Secret Class', ACADEMY_NAME = 'Fictional Sunrise Academy';
const BASE = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
  '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests',
  '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4'];
const REST = ['202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b', '202612141829_coach_page_v2_c',
  '202612141840_coach_faq', '202612141875_page_daily_stats', '202612151910_faq_by_ref', '202612151911_page_event_by_ref', '202612160300_photo_guard', '202612160800_ensure_coach_page_draft',
  '202612160910_fb16_s2_a', '202612160911_fb16_s2_b', '202612160912_fb16_s2_c', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix', '202612161010_fb16_spaces', '202612161020_fb16_links_invites'];
let db: PGlite; let link: string; let token: string;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
const one = async (sql: string, args: unknown[] = []) => (await db.query<any>(sql, args)).rows[0];
const err = async (sql: string, args: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(sql, args); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const academyAt = async (at: string) => { await db.exec('reset role'); return (await one(`select coach_private.page_academy($1, $2::timestamptz) a`, [ac, at])).a as string | null; };
const publicPage = async () => { await as(null); const r = (await one('select public.public_coach_page_v2($1) r', [token])).r; await db.exec('reset role'); return r; };
const reset = async () => { await db.exec('reset role'); await db.query(`delete from public.page_turnoff_requests`); await db.query(`update public.academy_links set show_academy_on_page = false where id = $1`, [link]); };

beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  for (const f of BASE) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  for (const [u, e, ok, an] of [[ac, 'ac@example.test', true, false], [owner, 'o@example.test', true, false], [stranger, 's@example.test', true, false], [unconfirmed, 'u@example.test', false, false], [anon, 'a@example.test', true, true], [otherOwner, 'x@example.test', true, false]] as const)
    await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,${ok ? 'now()' : 'null'},$3)`, [u, e, an]);
  await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Meera','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'draft')`, [ac]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional AC Space'),($3,$4,$5),($6,$7,'Fictional Other Academy')`, [acOwn, ac, academy, owner, ACADEMY_NAME, otherAcademy, otherOwner]);
  for (const f of REST) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612161050_fb16_page_venue.sql', 'utf8'));
  await db.query(`insert into public.batches(id,academy_id,name,room) values ($1,$2,'Fictional Clay Hour','Studio'),($3,$4,$5,'Hall 9')`, [bOwn, acOwn, bAcademy, academy, ACADEMY_CLASS]);
  await db.query(`insert into public.students(id,academy_id,name,age_years) values ($1,$2,$3,8),($4,$5,$3,9)`, [stu, acOwn, STUDENT, stuAcademy, academy]);
  await as(ac);
  await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', ['Clay modelling', 'Weekend clay classes for young children, taught my way.', '4 to 7', 'Fictional Area', '']);
  await db.query(`select public.save_coach_page_v2($1::jsonb)`, [JSON.stringify({ slug: 'fictional-meera', experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [] })]);
  await db.query('select public.publish_coach_page()');
  await db.exec('reset role'); token = (await one('select token from public.coach_pages where user_id=$1', [ac])).token;
  await as(owner); await db.query(`select public.grant_staff_role($1,'ac@example.test','coach',array[$2]::uuid[])`, [academy, bAcademy]);
  await db.exec('reset role'); link = (await one(`select id from public.academy_links where academy_id=$1 and coach_user_id=$2 and status='active'`, [academy, ac])).id;
}, 240000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('turnoff_state and page_academy are pure functions of time', () => {
  it('open turns lapsed at exactly 24 hours; other states never change', async () => {
    const f = async (s: string, from: string, at: string) => (await one(`select coach_private.turnoff_state($1,$2::timestamptz,$3::timestamptz) r`, [s, from, at])).r;
    expect(await f('open', '2026-12-16 10:00+00', '2026-12-17 09:59:59+00')).toBe('open'); expect(await f('open', '2026-12-16 10:00+00', '2026-12-17 10:00+00')).toBe('lapsed');
    for (const s of ['accepted', 'declined', 'lapsed']) expect(await f(s, '2026-12-16 10:00+00', '2027-01-01 00:00+00')).toBe(s);
  });
  it('the academy shows at 23:59 and is gone at 24:01 of an unanswered request, while the page stays', async () => {
    await reset(); await db.query(`update public.academy_links set show_academy_on_page = true where id=$1`, [link]);
    await db.query(`insert into public.page_turnoff_requests(link_id, requested_at) values ($1, '2026-12-16 10:00+00')`, [link]);
    expect(await academyAt('2026-12-17 09:59+00')).toBe(ACADEMY_NAME); expect(await academyAt('2026-12-17 10:01+00')).toBeNull();
  });
});

describe('the academy name on the AC page (D6, B3, B5)', () => {
  it('is off by default, appears only after the owner switches it on, and is not in the snapshot', async () => {
    await reset(); expect((await publicPage()).academy).toBeNull();
    await as(owner); await db.query(`select public.set_show_academy($1,true)`, [link]);
    const g = await publicPage(); expect(g.academy).toBe(ACADEMY_NAME);
    await as(null); expect((await one('select public.get_shared_coach_page($1) r', [token])).r.academy).toBe(ACADEMY_NAME);
    await as(ac); expect((await one('select public.get_my_coach_page() r')).r.academy).toBe(ACADEMY_NAME);
    await db.exec('reset role');
    expect(JSON.stringify(await one('select to_jsonb(s) j from public.coach_page_snapshots s where user_id=$1', [ac]))).not.toContain(ACADEMY_NAME);
  });
  it('withdrawal takes effect on the next read with no republish: flag off, link ended', async () => {
    await reset(); await as(owner); await db.query(`select public.set_show_academy($1,true)`, [link]); expect((await publicPage()).academy).toBe(ACADEMY_NAME);
    await as(owner); await db.query(`select public.set_show_academy($1,false)`, [link]); expect((await publicPage()).academy).toBeNull();
    await as(owner); await db.query(`select public.set_show_academy($1,true)`, [link]); await db.query(`select public.end_academy_link($1)`, [link]); expect((await publicPage()).academy).toBeNull();
    await db.exec('reset role'); await db.query(`update public.academy_links set status='active', ended_at=null where id=$1`, [link]);
  });
  it('only the academy owner switches it; coach, stranger, other owner, unconfirmed, anonymous and anon role are refused', async () => {
    await reset();
    for (const u of [ac, stranger, otherOwner, unconfirmed, anon]) { await as(u); expect(await err(`select public.set_show_academy($1,true)`, [link])).toMatch(/Not available/); }
    await as(null); expect(await err(`select public.set_show_academy($1,true)`, [link])).toMatch(/permission denied/i);
  });
  it('spotlight: the AC page never carries the academy classes, other people or any learner name', async () => {
    await reset(); await as(owner); await db.query(`select public.set_show_academy($1,true)`, [link]);
    const outs = [JSON.stringify(await publicPage())];
    await as(null); outs.push(JSON.stringify((await one('select public.get_shared_coach_page($1) r', [token])).r), JSON.stringify((await one('select public.get_shared_page_batches($1) r', [token])).r));
    await as(ac); outs.push(JSON.stringify((await one('select public.get_my_coach_page() r')).r));
    for (const o of outs) { expect(o).not.toContain(ACADEMY_CLASS); expect(o).not.toContain(STUDENT); expect(o).not.toContain(FLAT); }
  });
});

describe('turn-off request (B6): 24 hour fail-open for the AC; the page stays on', () => {
  it('the AC asks, the owner answers; accept removes the details and the owner cannot switch them back on', async () => {
    await reset(); await as(owner); await db.query(`select public.set_show_academy($1,true)`, [link]);
    await as(ac); const rid = (await one(`select public.request_turnoff($1) r`, [link])).r;
    expect(await err(`select public.request_turnoff($1)`, [link])).toMatch(/Already asked/);
    for (const u of [ac, stranger, otherOwner, unconfirmed, anon]) { await as(u); expect(await err(`select public.decide_turnoff($1,true)`, [rid])).toMatch(/Not available/); }
    expect((await publicPage()).academy).toBe(ACADEMY_NAME); // still shown while open
    await as(owner); expect((await one(`select public.decide_turnoff($1,true) r`, [rid])).r).toBe('accepted');
    const pg = await publicPage(); expect(pg.academy).toBeNull(); expect(pg.activity).toBe('Clay modelling'); // page stays on
    await as(owner); expect(await err(`select public.set_show_academy($1,true)`, [link])).toMatch(/Not available/);
    await as(ac); expect(await err(`select public.request_turnoff($1)`, [link])).toMatch(/Already turned off/);
  });
  it('a decline keeps the details; no answer for 24 hours removes them (read-time) and the owner can no longer answer', async () => {
    await reset(); await as(owner); await db.query(`select public.set_show_academy($1,true)`, [link]);
    await as(ac); const a = (await one(`select public.request_turnoff($1) r`, [link])).r; await as(owner); await db.query(`select public.decide_turnoff($1,false)`, [a]);
    expect((await publicPage()).academy).toBe(ACADEMY_NAME);
    await as(ac); const b = (await one(`select public.request_turnoff($1) r`, [link])).r; await db.exec('reset role');
    await db.query(`update public.page_turnoff_requests set requested_at = now() - interval '25 hours' where id=$1`, [b]);
    const pg = await publicPage(); expect(pg.academy).toBeNull(); expect(pg.activity).toBe('Clay modelling');
    expect((await one(`select status from public.page_turnoff_requests where id=$1`, [b])).status).toBe('open'); // storage not written yet; the read already holds
    await as(owner); expect(await err(`select public.decide_turnoff($1,false)`, [b])).toMatch(/no longer open/i);
  });
  it('settle_my_turnoffs writes the lapse; refused for a stranger, unconfirmed and anonymous', async () => {
    await reset(); await as(owner); await db.query(`select public.set_show_academy($1,true)`, [link]);
    await as(ac); const b = (await one(`select public.request_turnoff($1) r`, [link])).r; await db.exec('reset role');
    await db.query(`update public.page_turnoff_requests set requested_at = now() - interval '25 hours' where id=$1`, [b]);
    for (const u of [stranger, otherOwner, unconfirmed, anon]) { await as(u); expect(await err(`select public.settle_my_turnoffs($1)`, [academy])).toMatch(/Not available/); }
    await as(owner); expect((await one(`select public.settle_my_turnoffs($1) r`, [academy])).r).toBe(1); await db.exec('reset role');
    expect((await one(`select status from public.page_turnoff_requests where id=$1`, [b])).status).toBe('lapsed');
    expect((await one(`select show_academy_on_page f from public.academy_links where id=$1`, [link])).f).toBe(false);
  });
  it('only the AC of an active link can ask; others are refused; requests are visible to the two sides only', async () => {
    await reset();
    for (const u of [owner, stranger, otherOwner, unconfirmed, anon]) { await as(u); expect(await err(`select public.request_turnoff($1)`, [link])).toMatch(/Not available/); }
    await as(null); expect(await err(`select public.request_turnoff($1)`, [link])).toMatch(/permission denied/i);
    await as(ac); await db.query(`select public.request_turnoff($1)`, [link]);
    await as(stranger); expect(Number((await one(`select count(*)::int c from public.page_turnoff_requests`)).c)).toBe(0);
    await as(owner); expect(Number((await one(`select count(*)::int c from public.page_turnoff_requests`)).c)).toBe(1);
  });
});

describe('venue: society and wing are public columns, the flat number is owner-only and read by no function', () => {
  it('only the space owner reads or writes the flat; staff coach, stranger, unconfirmed and anonymous see nothing and write nothing', async () => {
    await reset(); await as(ac); await db.query(`insert into public.batch_venue_private(batch_id, academy_id, flat) values ($1,$2,$3)`, [bOwn, acOwn, FLAT]);
    await db.exec('reset role'); await db.query(`insert into public.batch_venue_private(batch_id, academy_id, flat) values ($1,$2,'Flat 1A')`, [bAcademy, academy]);
    expect((await one(`select count(*)::int c from public.batch_venue_private`)).c).toBe(2);
    await as(ac); expect((await one(`select count(*)::int c from public.batch_venue_private`)).c).toBe(1); // sees only own space
    for (const u of [stranger, unconfirmed, anon, otherOwner]) { await as(u); expect((await one(`select count(*)::int c from public.batch_venue_private`)).c).toBe(0); expect(await err(`insert into public.batch_venue_private(batch_id, academy_id, flat) values ($1,$2,'x')`, [bAcademy, academy])).not.toBe(''); }
    await as(null); expect(await err(`select 1 from public.batch_venue_private`)).toMatch(/permission denied/i);
    await as(ac); expect(await err(`insert into public.batch_venue_private(batch_id, academy_id, flat) values ($1,$2,'x')`, [bAcademy, academy])).not.toBe(''); // not their space
    await db.exec('reset role'); await db.query(`delete from public.batch_venue_private`);
  });
  it('no function reads the flat table, and the flat and learner names reach no page or batch read', async () => {
    await reset(); await db.query(`insert into public.batch_venue_private(batch_id, academy_id, flat) values ($1,$2,$3)`, [bOwn, acOwn, FLAT]);
    await db.query(`update public.batches set venue_society='Fictional Society', venue_wing='B Wing' where id=$1`, [bOwn]);
    const fns = await db.query<{ n: string }>(`select p.proname n from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname in ('public','coach_private') and p.prosrc ilike '%batch_venue_private%'`);
    expect(fns.rows).toEqual([]);
    const outs = [JSON.stringify(await publicPage())]; await as(null);
    outs.push(JSON.stringify((await one('select public.get_shared_coach_page($1) r', [token])).r), JSON.stringify((await one('select public.get_shared_page_batches($1) r', [token])).r));
    await as(ac); outs.push(JSON.stringify((await one('select public.get_my_coach_page() r')).r)); await db.exec('reset role');
    for (const o of outs) { expect(o).not.toContain(FLAT); expect(o).not.toContain(STUDENT); }
    await db.query(`delete from public.batch_venue_private`);
  });
  it('venue society and wing are limited to 100 characters', async () => {
    await reset(); expect(await err(`update public.batches set venue_society=$2 where id=$1`, [bOwn, 'x'.repeat(101)])).not.toBe('');
    expect(await err(`update public.batches set venue_wing=$2 where id=$1`, [bOwn, 'x'.repeat(100)])).toBe('');
  });
});
