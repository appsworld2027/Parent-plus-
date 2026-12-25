// V6-SCR-52 to 54, V6-R-32: supabase/candidates/202612232120_v6_parent_page.sql on a DISPOSABLE in-memory database (PGlite). Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [ananya, rahul, academy, batch, named, archived, hidden] = [1, 2, 11, 31, 32, 33, 34].map(id), FILE = '202612232120_v6_parent_page';
const CHAIN = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening',
  '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests', '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds',
  '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4', '202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b',
  '202612141829_coach_page_v2_c', '202612141840_coach_faq', '202612141875_page_daily_stats', '202612151910_faq_by_ref', '202612151911_page_event_by_ref', '202612160300_photo_guard', '202612160800_ensure_coach_page_draft',
  '202612160910_fb16_s2_a', '202612160911_fb16_s2_b', '202612160912_fb16_s2_c', '202612161100_fb16_s3_coach_profile', '202612171000_fb16_ux_profile_extras', '202612231000_content_library', '202612231300_v6_profile'];
let db: PGlite;
const sql = (f: string) => db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
const one = async <T = any>(q: string, p: unknown[] = []) => (await db.query<{ r: T }>(`select ${q} r`, p)).rows[0]?.r;
const root = async <T = any>(q: string, p: unknown[] = []) => { await db.exec('reset role'); return (await db.query<T>(q, p)).rows; };
const extra = (ref: string | null) => one('public.v6_page_extra($1)', [ref]);
const send = (ref: string | null, o: { parent?: string | null; age?: number | null; phone?: string | null; text?: string | null } = {}) => one<boolean>('public.submit_page_enquiry($1,$2,$3,$4,$5)', [ref, o.parent === undefined ? 'Priya' : o.parent, o.age === undefined ? 6 : o.age, o.phone === undefined ? '9876543210' : o.phone, o.text === undefined ? 'Is there a trial class on Saturday?' : o.text]);
let token = '';

beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  for (const f of CHAIN.slice(0, 16)) await sql(f);
  for (const [u, e] of [[ananya, 'a'], [rahul, 'r']]) { await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]); await db.query('insert into public.profiles(id,display_name) values ($1,$2)', [u, u === ananya ? 'Ananya Fictional' : 'Rahul Fictional']); }
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Studio')`, [academy, ananya]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$4,'Beginners'),($2,$4,'Kabir special'),($3,$4,'Old class'),($5,$4,'Private one to one')`, [batch, named, archived, academy, hidden]);
  await db.query(`insert into public.students(id,academy_id,name,age_years) values ($1,$2,'Kabir',7)`, [id(41), academy]);
  const add = (b: string, days: number, status = 'scheduled') => db.query(`insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at,status) values ($1,$2,date_trunc('day', now()) + ($3||' days')::interval + interval '10 hours', date_trunc('day', now()) + ($3||' days')::interval + interval '11 hours',$4)`, [academy, b, String(days), status]);
  await add(batch, 2); await add(batch, 9); await add(batch, 4, 'cancelled'); await add(batch, 40); await add(named, 3); await add(archived, 3); await add(hidden, 5);
  await db.query('update public.batches set archived_at = now() where id = $1', [archived]);
  for (const f of CHAIN.slice(16)) { await db.exec('reset role'); await sql(f); }
  await db.exec('reset role'); await db.query('update public.batches set show_on_page = true where id = any($1)', [[batch, named, archived]]); await sql(FILE); await sql(FILE); await db.exec('reset role'); // a replay is safe
  await db.query(`insert into public.coach_profile(user_id,gender,expertise) values ($1,'F','{drawing,phonetics}')`, [ananya]);
  await as(ananya); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', ['Drawing & Art', 'Gentle weekend art classes for young children.', '5 to 12 years', 'Indiranagar', '']);
}, 180_000);
beforeEach(async () => { await db.exec('reset role; begin'); await as(ananya); const p = await one('public.publish_coach_page()'); expect(p.published, JSON.stringify(p)).not.toBe(false); token = (await root<{ token: string }>('select token from public.coach_pages where user_id=$1', [ananya]))[0].token; });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('v6_page_extra', () => {
  it('a guest reads name, subject, gender and look ids of a published page, and no timetable', async () => {
    await as(null); const r = await extra(token);
    expect(Object.keys(r).sort()).toEqual(['classes', 'gender', 'look', 'name', 'subject']);
    expect(r).toMatchObject({ name: 'Ananya', subject: 'drawing', gender: 'F', look: { theme: null, palette: null } });
    expect(r.classes).toEqual([]); // a page published before V6 shows no more than it did (P125 ruling, 23 Dec 2026)
    await as(ananya); const own = await extra(null);
    expect(own.classes.map((c: any) => [c.name, Object.keys(c).sort().join()]).sort()).toEqual([['Beginners', 'day,name,time'], ['Class group', 'day,name,time']]); // weekly once, no cancelled, far or archived class, no child's name
    expect(JSON.stringify([r, own])).not.toMatch(/Kabir|Fictional|example\.test/);
  });
  it('NEGATIVE: a class the coach has not ticked "show on page" is shown to no one, the coach’s own preview included', async () => {
    await as(ananya); const own = await extra(null); expect(own.classes.length).toBeGreaterThan(0); expect(JSON.stringify(own)).not.toMatch(/Private/);
    await as(null); expect(JSON.stringify([await extra(token), await one('public.public_coach_page_v2($1)', [token])])).not.toMatch(/Private/);
    await root('update public.batches set show_on_page = false'); await as(ananya); expect((await extra(null)).classes).toEqual([]);
  });
  it('NEGATIVE: a name with a phone number or a child’s name in it is not shown', async () => {
    for (const bad of ['Call 9876543210', 'Kabir coach']) { await root('update public.coach_profile set call_name = $2 where user_id = $1', [ananya, bad]); await as(null); expect((await extra(token)).name, bad).toBe('Ananya'); }
  });
  it('NEGATIVE: a profile somebody else prepared stays private until the coach confirms it', async () => {
    await root('delete from public.coach_profile where user_id = $1', [ananya]); await root(`insert into public.coach_profile(user_id,gender,expertise,set_up_by) values ($1,'F','{football}',$2)`, [ananya, rahul]);
    await as(null); expect(await extra(token)).toMatchObject({ name: 'Ananya', subject: null, gender: null });
  });
  it('the name families use comes first', async () => {
    await root(`update public.coach_profile set call_name = 'Anu Ma’am' where user_id = $1`, [ananya]); await as(null); expect((await extra(token)).name).toBe('Anu Ma’am');
  });
  it('NEGATIVE: unknown, malformed and unpublished pages give nothing to anyone', async () => {
    await as(null); for (const ref of ['f'.repeat(64), 'no-such-page', '', 'x']) expect(await extra(ref), ref).toBeNull();
    await as(ananya); await db.query('select public.unpublish_coach_page()');
    for (const who of [null, rahul]) { await as(who); expect(await extra(token)).toBeNull(); }
  });
  it('without a ref: a guest gets nothing, a coach their own', async () => {
    await as(null); expect(await extra(null)).toBeNull();
    await as(ananya); expect((await extra(null)).name).toBe('Ananya');
    await as(rahul); expect(await extra(null)).toMatchObject({ name: 'Rahul', subject: null, gender: null, classes: [] });
  });
});
describe('submit_page_enquiry', () => {
  const rows = () => root<any>('select coach_user_id,child_name,parent_first_name,child_age,guardian_phone,note,status from public.visitor_requests');
  it('stores one enquiry for that coach, readable by no one else', async () => {
    await as(null); expect(await send(token)).toBe(true); expect(await send(token)).toBe(true); // the same again is not stored twice
    expect(await rows()).toEqual([{ coach_user_id: ananya, child_name: 'Priya’s child', parent_first_name: 'Priya', child_age: 6, guardian_phone: '9876543210', note: 'Is there a trial class on Saturday?', status: 'new' }]);
    await as(rahul); expect((await db.query('select id from public.visitor_requests')).rows).toEqual([]);
    await as(ananya); expect((await db.query('select id from public.visitor_requests')).rows).toHaveLength(1);
    await as(null); await expect(db.query('select id from public.visitor_requests')).rejects.toThrow(/permission denied/);
  });
  it('a message is optional', async () => { await as(null); expect(await send(token, { text: ' ' })).toBe(true); expect((await rows())[0].note).toBeNull(); });
  it('NEGATIVE: refuses bad input and unpublished pages with the same false', async () => {
    await as(null);
    for (const bad of [{ parent: '' }, { parent: null }, { parent: 'x'.repeat(41) }, { parent: 'p@example.test' }, { age: 1 }, { age: 18 }, { age: null }, { phone: '12345' }, { phone: null }, { text: 'x'.repeat(201) }, { text: 'mail me at p@example.test' }]) expect(await send(token, bad), JSON.stringify(bad)).toBe(false);
    for (const ref of [null, 'f'.repeat(64), 'nobody']) expect(await send(ref)).toBe(false);
    await as(ananya); await db.query('select public.unpublish_coach_page()'); await as(null); expect(await send(token)).toBe(false);
    expect(await rows()).toEqual([]);
  });
  it('LIMITS: three a day for one phone, shared with the earlier form; ten an hour for one coach', async () => {
    await as(null); expect(await one('public.submit_visitor_request($1,$2,$3,$4)', [token, 'Fictional Child', '+919876543210', ''])).toBe(true);
    expect(await send(token, { text: 'one' })).toBe(true); expect(await send(token, { text: 'two' })).toBe(true); expect(await send(token, { text: 'three' })).toBe(false);
    for (let i = 0; i < 7; i++) expect(await send(token, { phone: `900000000${i}` })).toBe(true);
    expect(await send(token, { phone: '9111111111' })).toBe(false); expect(await rows()).toHaveLength(10);
  });
});
