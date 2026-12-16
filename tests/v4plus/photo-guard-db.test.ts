// PERF-SEC lane (G+4 prep, P137 LOW notes): the coach-photos guard on a DISPOSABLE in-memory database (PGlite) only.
// Validates supabase/candidates/202612160300_photo_guard.sql (NOT APPLIED) on top of 1829c. A guest can no longer call public.coach_photo_published
// to test whether a path is a published photo; anon no longer runs coach_photo_folder (it returned null for anon); storage reads, own-folder
// writes and the published-only guest read keep working. Fictional data only.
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
const folderOf = async () => { await db.exec('reset role'); return (await one('select photo_key::text k from public.coach_pages where user_id = $1', [coach])).k as string; };
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
const one = async (sql: string, args: unknown[] = []) => (await db.query<any>(sql, args)).rows[0];
const token = async () => { await db.exec('reset role'); return (await one('select token from public.coach_pages where user_id = $1', [coach])).token as string; };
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
  await as(coach); await db.query("select public.set_coach_page_photo($1,true)", [`${await folderOf()}/pic1.jpg`]); await db.query('select public.publish_coach_page()');
  await db.exec('reset role');
  await db.exec(readFileSync('supabase/candidates/202612160300_photo_guard.sql', 'utf8'));
}, 120000);
afterAll(async () => { await db?.close(); });

const OTHER = id(2);
const folder = async () => folderOf();
const tryCall = async (sql: string, args: unknown[] = []) => db.query<any>(sql, args).then(r => ({ v: r.rows[0], e: '' }), (e: any) => ({ v: null, e: String(e.code ?? e.message) }));
const objects = async () => { await db.exec('reset role'); const k = await folder(); await db.query("insert into storage.objects(bucket_id,name) values ('coach-photos',$1),('coach-photos',$2) on conflict do nothing", [`${k}/pic1.jpg`, `${k}/draft.jpg`]); };
const names = async () => (await db.query<any>("select name from storage.objects where bucket_id = 'coach-photos' order by name")).rows.map(r => r.name.split('/')[1]);

describe('coach_photo_published is not an oracle for guests', () => {
  it('anon and authenticated cannot call it (or coach_photo_folder) as an RPC', async () => {
    const k = await folder();
    for (const who of [null, OTHER, coach]) {
      await as(who);
      expect((await tryCall('select public.coach_photo_published($1) r', [`${k}/pic1.jpg`])).e).toBe('42501');
      expect((await tryCall('select public.coach_photo_folder() r')).e).toBe('42501');
    }
  });
  it('the private check fails closed on null, empty and malformed names', async () => {
    await db.exec('reset role');
    for (const n of [null, '', 'x', '/pic1.jpg', '../x/y.jpg', `${await folder()}/nope.jpg`]) expect((await one('select coach_private.photo_published($1) r', [n])).r).toBe(false);
    expect((await one('select coach_private.photo_published($1) r', [`${await folder()}/pic1.jpg`])).r).toBe(true);
  });
  it('the private folder check gives null (never a match) with no signed-in user', async () => {
    await as(null); expect((await one('select coach_private.photo_folder() r')).r).toBeNull();
  });
});
describe('storage reads and writes still behave', () => {
  it('a guest reads only the published photo; a draft object stays hidden', async () => {
    await objects(); await as(null); expect(await names()).toEqual(['pic1.jpg']);
  });
  it('another signed-in coach sees only the published photo', async () => {
    await db.exec('reset role'); await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'o@example.test',now()) on conflict do nothing`, [OTHER]); await as(OTHER); expect(await names()).toEqual(['pic1.jpg']);
  });
  it('the owner also sees their draft; writes only into their own folder', async () => {
    await as(coach); expect(await names()).toEqual(['draft.jpg', 'pic1.jpg']);
    const k = await folder(); await as(coach);
    expect((await tryCall("insert into storage.objects(bucket_id,name) values ('coach-photos',$1)", [`${k}/new.jpg`])).e).toBe('');
    const bad = await tryCall("insert into storage.objects(bucket_id,name) values ('coach-photos',$1)", [`${id(9)}/new.jpg`]);
    expect(bad.e).toBe('42501'); // refused by the INSERT policy itself (no returning, so the select policy is not what stops it)
  });
  it('another coach cannot delete a photo that is visible to them (the DELETE policy checks the folder)', async () => {
    const k = await folder(); await as(OTHER); // pic1.jpg is published, so OTHER can see it: only the delete policy can stop the delete
    expect(await names()).toContain('pic1.jpg');
    await db.query("delete from storage.objects where bucket_id = 'coach-photos' and name = $1", [`${k}/pic1.jpg`]);
    await db.exec('reset role'); expect(await names()).toContain('pic1.jpg');
    await as(coach); await db.query("delete from storage.objects where bucket_id = 'coach-photos' and name = $1", [`${k}/draft.jpg`]); await db.exec('reset role');
    expect(await names()).not.toContain('draft.jpg');
    await objects();
  });
  it('anon cannot run the other coach_private helpers at SQL level (advisory from QA-13)', async () => {
    await as(null);
    expect((await tryCall("select coach_private.page_text_ok('hello')")).e).toBe('42501');
    expect((await tryCall('select coach_private.unshare_page_on_unverify()')).e).toBe('42501');
    await as(coach); expect((await tryCall("select coach_private.page_text_ok('hello') r")).v?.r).toBe(true);
  });
  it('after unpublish a guest sees nothing', async () => {
    await as(coach); await db.query('select public.unpublish_coach_page()'); await as(null); expect(await names()).toEqual([]);
  });
});
