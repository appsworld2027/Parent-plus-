// QA-DEF-2407 (P106, 6 Dec 2026): visitor v4 flow. Validates supabase/candidates/202612061530_visitor_v4.sql
// on a DISPOSABLE in-memory database only (VT4-01..VT4-08). Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, rival] = [1, 2].map(id);
const [academy, rivalAcademy, open, full, archived, rivalBatch] = [11, 12, 31, 32, 33, 34].map(id);
let db: PGlite, token = '', rivalToken = '';
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
const rows = async (sql: string, p: unknown[] = []) => (await db.query(sql, p)).rows as Record<string, any>[];
const err = async (sql: string, p: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(sql, p); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
type V2 = { t?: string; batch?: string | null; kind?: string; child?: string; age?: number | null; parent?: string; phone?: string; note?: string | null };
const send2 = async (v: V2 = {}) => (await rows('select public.submit_visitor_request_v2($1,$2,$3,$4,$5,$6,$7,$8) r', [v.t ?? token, v.batch === undefined ? open : v.batch, v.kind ?? 'trial', v.child ?? 'Fictional Ria', v.age === undefined ? 6 : v.age, v.parent ?? 'Fictional Anita', v.phone ?? '9876543210', v.note ?? null]))[0].r as boolean;
const FILES = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe',
  '202611290035_trial_requests', '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4'];

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of FILES) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [rival, 'r']] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  for (const u of [coach, rival]) await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [u]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional R')`, [academy, coach, rivalAcademy, rival]);
  await db.query(`insert into public.batches(id,academy_id,name,capacity) values ($1,$5,'Fictional Pots',4),($2,$5,'Fictional Weekend',1),($3,$5,'Fictional Old',null),($4,$6,'Fictional Rival',null)`, [open, full, archived, rivalBatch, academy, rivalAcademy]);
  await db.query(`update public.batches set archived_at = now() where id = $1`, [archived]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Kid')`, [id(101), academy]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date-10)`, [academy, id(101), full]);
  for (const u of [coach, rival]) { await as(u); await db.query(`select public.save_coach_page('Clay modelling','Weekend clay classes for young children, taught my way.','4 to 7','Fictional Area','')`); await db.query('select public.publish_coach_page()'); }
  await db.exec('reset role'); token = (await rows(`select token from public.coach_pages where user_id='${coach}'`))[0].token; rivalToken = (await rows(`select token from public.coach_pages where user_id='${rival}'`))[0].token;
});
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('QA-DEF-2407 visitor v4 candidate', () => {
  it('VT4-01 the shared page lists the coach\'s own unarchived batches with open or full only (no counts, fees or other ids)', async () => {
    await as(null); const r = (await rows('select public.get_shared_page_batches($1) b', [token]))[0].b;
    expect(r).toEqual([{ id: open, name: 'Fictional Pots', seats: 'open' }, { id: full, name: 'Fictional Weekend', seats: 'full' }]);
    expect((await rows('select public.get_shared_page_batches($1) b', ['z'.repeat(64)]))[0].b).toEqual([]);
    expect((await rows('select public.get_shared_page_batches($1) b', ['short']))[0].b).toEqual([]);
  });
  it('VT4-02 anon sends a trial request for a batch with child age and parent first name; the coach reads it', async () => {
    await as(null); expect(await send2({ note: 'Saturdays' })).toBe(true); expect(await send2({ batch: full, kind: 'waitlist', child: 'Fictional Veer', phone: '9123456789' })).toBe(true);
    await as(coach); expect(await rows('select batch_id, kind, child_name, child_age, parent_first_name, note, status from public.visitor_requests order by created_at, child_name')).toEqual([
      { batch_id: open, kind: 'trial', child_name: 'Fictional Ria', child_age: 6, parent_first_name: 'Fictional Anita', note: 'Saturdays', status: 'new' },
      { batch_id: full, kind: 'waitlist', child_name: 'Fictional Veer', child_age: 6, parent_first_name: 'Fictional Anita', note: null, status: 'new' }]);
  });
  it('VT4-03 refusals return false and store nothing: age outside 2..17, blank parent, unknown kind, another coach\'s batch, archived batch, no batch, bad token, contact details', async () => {
    await as(null);
    for (const v of [{ age: 1 }, { age: 18 }, { age: null }, { parent: '  ' }, { parent: 'x'.repeat(41) }, { parent: 'a@b.co' }, { kind: 'vip' }, { batch: rivalBatch }, { batch: archived }, { batch: null }, { t: 'z'.repeat(64) }, { t: rivalToken }, { child: ' ' }, { phone: '123' }, { note: 'call 98765 43211' }] as V2[])
      expect(await send2(v), JSON.stringify(v)).toBe(false);
    await db.exec('reset role'); expect((await rows('select count(*)::int n from public.visitor_requests'))[0].n).toBe(0);
  });
  it('VT4-04 the same child for the same batch from the same phone is recognised, not stored twice; limits still apply across v1 and v2', async () => {
    await as(null); expect(await send2()).toBe(true); expect(await send2({ child: ' fictional  RIA ', phone: '+919876543210', note: 'again' })).toBe(true);
    await db.exec('reset role'); expect((await rows('select count(*)::int n from public.visitor_requests'))[0].n).toBe(1);
    await as(null); expect(await send2({ child: 'Kid2' })).toBe(true); expect(await send2({ child: 'Kid3' })).toBe(true); expect(await send2({ child: 'Kid4' })).toBe(false); // 3 per phone per day
    expect((await rows(`select public.submit_visitor_request($1,'Kid5','9876543210',null) r`, [token]))[0].r).toBe(false); // v1 shares the same limit
  });
  it('VT4-05 v1 keeps working unchanged (no batch, kind trial)', async () => {
    await as(null); expect((await rows(`select public.submit_visitor_request($1,'Fictional Old Form','9876543210',null) r`, [token]))[0].r).toBe(true);
    await as(coach); expect(await rows('select batch_id, kind, child_age, parent_first_name from public.visitor_requests')).toEqual([{ batch_id: null, kind: 'trial', child_age: null, parent_first_name: null }]);
  });
  it('VT4-06 the coach moves a trial request into Trial requests (requested) and a waitlist request onto the waitlist; it continues into propose, accept and enrol', async () => {
    await as(null); await send2({ note: 'Saturdays' }); await send2({ batch: full, kind: 'waitlist', child: 'Fictional Veer', phone: '9123456789' });
    await as(coach); const [t, w] = (await rows('select id from public.visitor_requests order by kind')).map(r => r.id as string); // trial < waitlist
    const tr = (await rows('select public.move_visitor_request_to_trials($1, null) r', [t]))[0].r as string;
    const wr = (await rows('select public.move_visitor_request_to_trials($1, null) r', [w]))[0].r as string;
    expect(await rows('select batch_id, child_name, guardian_phone, status, note, (waitlisted_at is not null) w from public.trial_requests order by status')).toEqual([
      { batch_id: open, child_name: 'Fictional Ria', guardian_phone: '9876543210', status: 'requested', note: 'Age 6 · Parent Fictional Anita · Saturdays', w: false },
      { batch_id: full, child_name: 'Fictional Veer', guardian_phone: '9123456789', status: 'waitlisted', note: 'Age 6 · Parent Fictional Anita', w: true }]);
    expect(await rows('select status, (trial_request_id is not null) moved from public.visitor_requests order by kind')).toEqual([{ status: 'seen', moved: true }, { status: 'seen', moved: true }]);
    expect(await err('select public.move_visitor_request_to_trials($1, null)', [t])).toMatch(/Already moved/);
    await db.query(`select public.propose_trial_time($1,'Sat 4 pm')`, [tr]); await db.query(`select public.decide_trial_request($1,'accepted','')`, [tr]); await db.query(`select public.log_seat_reply($1,'accepted')`, [tr]);
    expect(await err(`select public.enrol_trial_child($1,'Fictional Anita')`, [tr])).toBe('');
    await db.exec('reset role'); expect((await rows('select status from public.trial_requests where id=$1', [tr]))[0].status).toBe('enrolled'); expect(wr).toBeTruthy();
  });
  it('VT4-07 an old request without a batch needs a batch from the coach; another academy\'s or archived batch is refused; only the owner can move', async () => {
    await as(null); await rows(`select public.submit_visitor_request($1,'Fictional Old Form','9876543210',null)`, [token]);
    await as(coach); const v = (await rows('select id from public.visitor_requests'))[0].id as string;
    expect(await err('select public.move_visitor_request_to_trials($1, null)', [v])).toMatch(/Choose a batch/);
    expect(await err('select public.move_visitor_request_to_trials($1, $2)', [v, rivalBatch])).toMatch(/Not available/);
    expect(await err('select public.move_visitor_request_to_trials($1, $2)', [v, archived])).toMatch(/Not available/);
    await as(rival); expect(await err('select public.move_visitor_request_to_trials($1, $2)', [v, rivalBatch])).toMatch(/Not available/);
    await as(null); expect(await err('select public.move_visitor_request_to_trials($1, $2)', [v, open])).not.toBe('');
    await as(coach); expect(await err('select public.move_visitor_request_to_trials($1, $2)', [v, open])).toBe('');
    expect((await rows('select status, note from public.trial_requests'))[0]).toEqual({ status: 'requested', note: null });
  });
  it('VT4-08 grants: anon runs only the page batch list and the two submit functions; functions are SECURITY DEFINER with an empty search_path', async () => {
    const g = (f: string, r: string) => `has_function_privilege('${r}','${f}','execute')`;
    const L = 'public.get_shared_page_batches(text)', S = 'public.submit_visitor_request_v2(text,uuid,text,text,integer,text,text,text)', M = 'public.move_visitor_request_to_trials(uuid,uuid)';
    expect((await rows(`select ${g(L, 'anon')} l, ${g(S, 'anon')} s, ${g(M, 'anon')} m, ${g(M, 'authenticated')} ma`))[0]).toEqual({ l: true, s: true, m: false, ma: true });
    expect(await rows(`select proname, prosecdef, proconfig from pg_proc where proname in ('get_shared_page_batches','submit_visitor_request_v2','move_visitor_request_to_trials') order by proname`)).toEqual(
      ['get_shared_page_batches', 'move_visitor_request_to_trials', 'submit_visitor_request_v2'].map(p => ({ proname: p, prosecdef: true, proconfig: ['search_path=""'] })));
    await as(coach); expect(await err(`update public.visitor_requests set kind='waitlist'`)).not.toBe('');
  });
});
