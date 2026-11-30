// Validates supabase/candidates/202611300078_visitor_requests.sql on a DISPOSABLE in-memory database only (VT-01..VT-06).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, rival, unverified] = [1, 2, 3].map(id);
let db: PGlite, token = '', offToken = '';
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const send = async (c = 'Fictional Ria', p = '9876543210', n = '', t = token) => (await rows(`select public.submit_visitor_request('${t}','${c}','${p}',${n ? `'${n}'` : 'null'}) r`))[0].r as boolean;
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290063_page_text_wide_separators', '202611300078_visitor_requests']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [rival, 'r'], [unverified, 'u']] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  for (const u of [coach, rival]) await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [u]);
  for (const u of [coach, rival]) { await as(u); await db.query(`select public.save_coach_page('Clay modelling','Weekend clay classes for young children, taught my way.','4 to 7','Fictional Area','')`); await db.query('select public.publish_coach_page()'); }
  await db.exec('reset role'); token = (await rows(`select token from public.coach_pages where user_id='${coach}'`))[0].token; offToken = (await rows(`select token from public.coach_pages where user_id='${rival}'`))[0].token;
});
describe('visitor requests candidate', () => {
  it('VT-01 anon sends a request with a valid token; the coach reads it', async () => { await as(null); expect(await send()).toBe(true); await as(coach); expect((await rows('select child_name, status from public.visitor_requests'))).toEqual([{ child_name: 'Fictional Ria', status: 'new' }]); });
  it('VT-02 bad token, wrong length, blank name, bad phone, long note, contact details in text: all return false and store nothing', async () => {
    await as(null); const before = 1;
    expect(await send('Ria', '9876543210', '', 'z'.repeat(64))).toBe(false); expect(await send('Ria', '9876543210', '', 'short')).toBe(false); expect(await send('  ')).toBe(false); expect(await send('Ria', '12345')).toBe(false);
    expect(await send('Ria', '9876543210', 'x'.repeat(201))).toBe(false); expect(await send('Ria', '9876543210', 'mail me a@b.co')).toBe(false); expect(await send('Ria', '9876543210', 'call 98765 43211')).toBe(false);
    await db.exec('reset role'); expect((await rows('select count(*)::int n from public.visitor_requests'))[0].n).toBe(before);
  });
  it('VT-03 an unshared page accepts nothing', async () => { await as(rival); await db.query('select public.unpublish_coach_page()'); await as(null); expect(await send('Ria', '9876543210', '', offToken)).toBe(false); });
  it('VT-04 limits: 3 per phone per day, 5 per coach per hour, 20 unseen', async () => {
    await as(null); expect(await send('Kid2', '9876543210')).toBe(true); expect(await send('Kid3', '9876543210')).toBe(true); expect(await send('Kid4', '9876543210')).toBe(false);
    expect(await send('Kid5', '9111111111')).toBe(true); expect(await send('Kid6', '9222222222')).toBe(true); expect(await send('Kid7', '9333333333')).toBe(false); // 5 in the last hour
    await db.exec('reset role'); await db.exec(`update public.visitor_requests set created_at = now() - interval '2 days'`); await as(null);
    expect(await send('Kid8', '9444444444')).toBe(true); // hour and phone windows are clear again; 6 unseen
    await db.exec('reset role'); await db.exec(`insert into public.visitor_requests(coach_user_id,child_name,guardian_phone,created_at) select '${coach}','bulk'||g,'9555555555', now() - interval '2 days' from generate_series(1,14) g`); await as(null);
    expect(await send('Kid9', '9666666666')).toBe(false); // 20 unseen
  });
  it('VT-05 only the owner reads and marks seen, once; direct writes refused', async () => {
    await db.exec('reset role'); const rid = (await rows(`select id from public.visitor_requests order by created_at limit 1`))[0].id;
    await as(rival); expect((await rows('select * from public.visitor_requests')).length).toBe(0); expect(await ok(`select public.mark_visitor_request_seen('${rid}')`)).toBe(false);
    await as(null); expect(await ok(`select * from public.visitor_requests`)).toBe(false); expect(await ok(`select public.mark_visitor_request_seen('${rid}')`)).toBe(false);
    await as(coach); expect(await ok(`select public.mark_visitor_request_seen('${rid}')`)).toBe(true); expect(await ok(`select public.mark_visitor_request_seen('${rid}')`)).toBe(false);
    expect(await ok(`update public.visitor_requests set status='new'`)).toBe(false); expect(await ok(`insert into public.visitor_requests(coach_user_id,child_name,guardian_phone) values ('${coach}','x','9876543210')`)).toBe(false); expect(await ok(`delete from public.visitor_requests`)).toBe(false);
  });
  it('VT-06 anon can execute only the submit function', async () => { await db.exec('reset role'); expect((await rows(`select has_function_privilege('anon','public.submit_visitor_request(text,text,text,text)','execute') s, has_function_privilege('anon','public.mark_visitor_request_seen(uuid)','execute') m`))[0]).toEqual({ s: true, m: false }); });
});
