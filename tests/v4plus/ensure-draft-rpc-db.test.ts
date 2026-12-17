// 3.02 residual: candidate 202612160800 (ensure_coach_page_draft, atomic INSERT ... ON CONFLICT DO NOTHING) on a DISPOSABLE in-memory database (PGlite) only.
// NOT APPLIED to any hosted project. Fictional data only. PGlite is ONE connection, so "two devices" are two calls one after the other and a Promise.all
// that PGlite queues; true parallel connections are NOT RUN. The no-overwrite guarantee comes from the single INSERT ... ON CONFLICT DO NOTHING statement.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { l5Candidates } from './coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coachA, coachB, coachC, noProfile, unverified] = [1, 2, 3, 4, 5].map(id);
const CHAIN = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
  '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests',
  '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4',
  '202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b', '202612141829_coach_page_v2_c'];
const CANDIDATE = 'supabase/candidates/202612160800_ensure_coach_page_draft.sql';
const DRAFT = ['Drawing (sketching)', 'Drawing classes with a focus on sketching. Children learn to see shapes and draw.', '', '', ''];
const OTHER = ['Other activity', 'A different draft from a second device, which must never win the race.', 'Ages 5 to 7', 'Fictional Area', ''];
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
async function call(sql: string, args: unknown[] = []) { try { return { rows: (await db.query<any>(sql, args)).rows, error: '' }; } catch (e: any) { return { rows: [], error: String(e.code ?? e.message) }; } }
const ensure = async (u: string | null, v: string[] = DRAFT) => { await as(u); return call('select public.ensure_coach_page_draft($1,$2,$3,$4,$5) p', v); };
const saveV1 = async (u: string, v: string[]) => { await as(u); return call('select public.save_coach_page($1,$2,$3,$4,$5) p', v); };
const mine = async (u: string) => { await as(u); return (await db.query<any>('select public.get_my_coach_page() p')).rows[0].p; };
const rowCount = async () => { await db.exec('reset role'); return Number((await db.query<any>('select count(*) n from public.coach_pages')).rows[0].n); };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of CHAIN) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e, ok] of [[coachA, 'a', true], [coachB, 'b', true], [coachC, 'c', true], [noProfile, 'n', true], [unverified, 'u', false]] as const)
    await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,${ok ? 'now()' : 'null'})`, [u, `${e}@example.test`]);
  for (const u of [coachA, coachB, coachC, unverified]) await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Art}',3,'verified')`, [u]);
  await db.exec(readFileSync(CANDIDATE, 'utf8'));
}, 120000);
afterAll(async () => { await db?.close(); });

describe('3.02 ensure_coach_page_draft: insert-if-empty (disposable database)', () => {
  it('the relaxed checks also let the OLD save_coach_page path store a blank-area draft (before the candidate it was refused 22023: Invalid page, probed 16 Dec)', async () => {
    expect((await saveV1(coachC, DRAFT)).error).toBe('');
    await db.exec('reset role'); await db.query('delete from public.coach_pages where user_id = $1', [coachC]);
  });
  it('the first call creates a private draft from the allowed fields; the second call is a no-op and returns the first row unchanged', async () => {
    const a = await ensure(coachA); expect(a.error).toBe('');
    expect(a.rows[0].p).toMatchObject({ created: true, status: 'off', token: null, published: null, values: { activity: DRAFT[0], about: DRAFT[1], age_group: '', area: '', price_note: '' } });
    const b = await ensure(coachA, OTHER); expect(b.error).toBe('');
    expect(b.rows[0].p).toMatchObject({ created: false, values: { activity: DRAFT[0], about: DRAFT[1], age_group: '', area: '' } });
    expect(await rowCount()).toBe(1);
  });
  it('two calls at once: exactly one creates, the other changes nothing', async () => {
    await as(coachB);
    const [x, y] = await Promise.all([DRAFT, OTHER].map(v => call('select public.ensure_coach_page_draft($1,$2,$3,$4,$5) p', v)));
    expect([x.error, y.error]).toEqual(['', '']);
    expect([x.rows[0].p.created, y.rows[0].p.created].sort()).toEqual([false, true]);
    const winner = x.rows[0].p.created ? DRAFT : OTHER;
    expect((await mine(coachB)).values).toEqual({ activity: winner[0], about: winner[1], age_group: winner[2], area: winner[3], price_note: winner[4] });
  });
  it('a coach edit made after the draft is never overwritten by a later ensure (the old race)', async () => {
    const edit = ['My own clay words', 'My own words about my class, written by me today.', 'Ages 4 to 6', 'Fictional Area', ''];
    expect((await saveV1(coachA, edit)).error).toBe('');
    const r = await ensure(coachA, DRAFT);
    expect(r.rows[0].p).toMatchObject({ created: false, values: { activity: edit[0], about: edit[1], age_group: edit[2], area: edit[3] } });
  });
  it('a page the coach already filled before any draft is returned unchanged', async () => {
    const own = ['Chess club', 'Weekend chess classes for beginners, taught patiently.', 'Ages 8 to 12', 'Fictional Area', ''];
    expect((await saveV1(coachC, own)).error).toBe('');
    const r = await ensure(coachC); expect(r.rows[0].p).toMatchObject({ created: false, values: { activity: own[0], about: own[1], area: own[3] } });
  });
  it('never publishes: no token, no snapshot, no shared status, and the guest read finds nothing', async () => {
    await db.exec('reset role');
    const s = (await db.query<any>(`select (select count(*) from public.coach_page_snapshots) snaps, (select count(*) from public.coach_pages where status <> 'off' or token is not null) shared`)).rows[0];
    expect([Number(s.snaps), Number(s.shared)]).toEqual([0, 0]);
  });
  it('a blank-area draft can never be published: publish is refused until the coach fills the fields in', async () => {
    await db.exec('reset role'); await db.query('delete from public.coach_pages where user_id = $1', [coachC]);
    expect((await ensure(coachC)).error).toBe('');
    await as(coachC); expect((await call('select public.publish_coach_page() p')).error).toBe('23514');
    expect((await mine(coachC)).status).toBe('off');
    expect((await saveV1(coachC, ['Drawing (sketching)', DRAFT[1], 'Ages 5 to 7', 'Fictional Area', ''])).error).toBe('');
    await as(coachC); const p = (await call('select public.publish_coach_page() p')); expect(p.error).toBe(''); expect(p.rows[0].p).toMatchObject({ published: true });
  });
  it('a shared page cannot be saved back to blank fields', async () => {
    expect((await saveV1(coachC, ['Drawing (sketching)', DRAFT[1], '', '', ''])).error).toBe('22023');
    expect((await mine(coachC)).values.area).toBe('Fictional Area');
  });
  it('owner only and fail closed: a coach with no provider profile, an unverified e-mail and anon are all refused and nothing is written', async () => {
    const before = await rowCount();
    expect((await ensure(noProfile)).error).toBe('42501');
    expect((await ensure(unverified)).error).toBe('42501');
    expect((await ensure(null)).error).toBe('42501');
    expect(await rowCount()).toBe(before);
  });
  it('the function takes no user id: each coach only ever gets their own row, and another coach\'s draft is untouched', async () => {
    await db.exec('reset role'); await db.query('delete from public.coach_pages where user_id = $1', [coachC]);
    const bBefore = (await mine(coachB)).values;
    expect((await ensure(coachC, OTHER)).rows[0].p.created).toBe(true);
    expect((await mine(coachB)).values).toEqual(bBefore);
    expect((await mine(coachC)).values.activity).toBe('Other activity');
  });
  it('invalid input fails closed with 22023 and writes nothing: nothing to draft, a phone number, an address-like area', async () => {
    await db.exec('reset role'); await db.query('delete from public.coach_pages where user_id = $1', [coachC]);
    for (const v of [['', '', '', '', ''], ['Art', 'Classes at home, call 9876543210 for the details please.', '', '', ''], ['Art', DRAFT[1], '', 'Flat 4B, MG Road', '']])
      expect((await ensure(coachC, v)).error, JSON.stringify(v)).toBe('22023');
    expect(await rowCount()).toBe(2); // coachA and coachB only
  });
  it('grants and definition: authenticated only, search_path pinned, SECURITY DEFINER', async () => {
    await db.exec('reset role');
    const r = (await db.query<any>(`select has_function_privilege('anon','public.ensure_coach_page_draft(text,text,text,text,text)','execute') anon,
      has_function_privilege('authenticated','public.ensure_coach_page_draft(text,text,text,text,text)','execute') authd, prosecdef, proconfig
      from pg_proc where oid = 'public.ensure_coach_page_draft(text,text,text,text,text)'::regprocedure`)).rows[0];
    expect(r).toMatchObject({ anon: false, authd: true, prosecdef: true }); expect(r.proconfig).toContain('search_path=""');
    const pub = (await db.query<any>(`select (select count(*) from information_schema.routine_privileges where routine_name='ensure_coach_page_draft' and grantee='PUBLIC') n`)).rows[0];
    expect(Number(pub.n)).toBe(0);
  });
  it('is re-runnable: applying the candidate twice leaves everything working', async () => {
    await db.exec('reset role'); await db.exec(readFileSync(CANDIDATE, 'utf8'));
    expect((await ensure(coachA)).rows[0].p.created).toBe(false);
  });
});
