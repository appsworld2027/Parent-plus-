// QA-DEF-2408: an identical visitor request (same coach, phone however written, child name, note) within 24 hours is
// recognised: the visitor gets the same answer and no second row is stored. Validates candidate 202612061410 on a
// DISPOSABLE in-memory database only. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, afterEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const coach = id(1);
let db: PGlite, token = '';
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const send = async (c: string, p: string, n: string | null) => { await db.exec('reset role; set role anon;'); const r = (await db.query<{ r: boolean }>('select public.submit_visitor_request($1,$2,$3,$4) r', [token, c, p, n])).rows[0].r; await db.exec('reset role'); return r; };
const count = async () => Number((await rows('select count(*)::int n from public.visitor_requests'))[0].n);
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'c@example.test',now())`, [coach]);
  await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [coach]);
  await db.exec(`set request.jwt.claim.sub = '${coach}'; set role authenticated;`);
  await db.query(`select public.save_coach_page('Clay modelling','Weekend clay classes for young children, taught my way.','4 to 7','Fictional Area','')`); await db.query('select public.publish_coach_page()');
  await db.exec('reset role'); token = (await rows(`select token from public.coach_pages where user_id='${coach}'`))[0].token;
});
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });
describe('QA-DEF-2408 identical visitor requests', () => {
  it('the same request twice answers true both times and stores one row', async () => {
    expect(await send('Aarav Test', '+91 90000 00124'.replace(/ /g, ''), 'Prefers weekends')).toBe(true);
    expect(await send('Aarav Test', '+919000000124', 'Prefers weekends')).toBe(true);
    expect(await count()).toBe(1);
  });
  it('spacing, case and the way the phone is written do not make it a new request', async () => {
    expect(await send('Aarav Test', '9000000124', 'Prefers weekends')).toBe(true);
    expect(await send('  aarav   test ', '09000000124', ' prefers weekends ')).toBe(true);
    expect(await count()).toBe(1);
  });
  it('no note and an empty note are the same request', async () => {
    expect(await send('Aarav Test', '9000000124', null)).toBe(true);
    expect(await send('Aarav Test', '9000000124', '')).toBe(true);
    expect(await count()).toBe(1);
  });
  it('a different child or a different note is a new request', async () => {
    expect(await send('Aarav Test', '9000000124', 'Prefers weekends')).toBe(true);
    expect(await send('Bela Test', '9000000124', 'Prefers weekends')).toBe(true);
    expect(await send('Aarav Test', '9000000124', 'Weekdays now')).toBe(true);
    expect(await count()).toBe(3);
  });
  it('the same request after 24 hours is stored again', async () => {
    expect(await send('Aarav Test', '9000000124', 'Prefers weekends')).toBe(true);
    await db.exec(`update public.visitor_requests set created_at = now() - interval '25 hours'`);
    expect(await send('Aarav Test', '9000000124', 'Prefers weekends')).toBe(true);
    expect(await count()).toBe(2);
  });
  it('invalid input is still refused (false), never treated as a duplicate', async () => {
    expect(await send('Aarav Test', '9000000124', 'Prefers weekends')).toBe(true);
    expect(await send('Aarav Test', '12345', 'Prefers weekends')).toBe(false);
  });
});
