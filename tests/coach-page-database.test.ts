// Validates supabase/candidates/202611290040_coach_page.sql on a DISPOSABLE in-memory database only (CP-02, 03, 04, 07..11). Not applied to any hosted project.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, rival, unapproved, nobody] = [1, 2, 3, 4].map(id);
let db: PGlite;
const as = async (user: string | null) => { await db.exec(`reset role; ${user ? `set request.jwt.claim.sub = '${user}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`); };
async function run(sql: string, args: unknown[] = []) { await db.exec('begin'); try { return { rows: (await db.query<any>(sql, args)).rows, error: '' }; } catch (e: any) { return { rows: [], error: String(e.code ?? e.message) }; } finally { await db.exec('rollback'); } }
async function commit(sql: string, args: unknown[] = []) { try { await db.query(sql, args); return ''; } catch (e: any) { return String(e.code ?? e.message); } }
const good = ['Clay modelling', 'Weekend clay classes for young children, taught my way.', '4 to 7', 'Fictional Area', 'Fictional 1500 per month'];
const save = (args: unknown[] = good) => commit('select public.save_coach_page($1,$2,$3,$4,$5)', args);
const mine = async () => (await run('select public.get_my_coach_page() as p')).rows[0].p;
const shared = async (token: unknown) => (await run('select public.get_shared_coach_page($1) as p', [token])).rows[0]?.p ?? null;

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [rival, 'r'], [unapproved, 'n'], [nobody, 'z']] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  for (const u of [coach, rival]) await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [u]);
  await db.query(`insert into public.provider_profiles(user_id,status) values ($1,'pending')`, [unapproved]);
});

describe('coach-shared page candidate (disposable database)', () => {
  it('CP-01 a coach starts Off with no link', async () => { await as(coach); const p = await mine(); expect(p.status).toBe('off'); expect(p.token).toBeNull(); });
  it('CP-02 an unverified coach cannot publish; a coach with no profile cannot even save', async () => {
    await as(unapproved); expect(await save()).toBe(''); expect(await commit('select public.publish_coach_page()')).toBe('42501');
    await as(nobody); expect(await save()).toBe('42501');
  });
  it('CP-03 invalid values are refused with 22023 and nothing saves', async () => {
    await as(coach);
    for (const bad of [['', good[1], good[2], good[3], ''], [good[0], 'short', good[2], good[3], ''], [good[0], good[1], good[2], '', ''], [good[0], good[1], good[2], good[3], 'x'.repeat(121)]]) expect(await save(bad)).toBe('22023');
    expect((await mine()).values.activity).toBe('');
  });
  it('CP-04 an address-like area is refused by the database too', async () => {
    await as(coach);
    for (const area of ['Flat 4B, MG Road', '560001', 'House Lane', 'Near my home']) expect(await save([good[0], good[1], good[2], area, ''])).toBe('22023');
  });
  it('CP-04 review: the database also refuses phone, email and address text in the free fields, and more address words in Area', async () => {
    await as(coach);
    for (const bad of [[good[0], 'Classes at home, call 9876543210 for details please.', good[2], good[3], ''], [good[0], good[1], good[2], good[3], 'Mail coach@example.test'], ['Clay at flat 4B', good[1], good[2], good[3], ''], [good[0], good[1], good[2], 'Sunrise Apartments', ''], [good[0], good[1], good[2], 'Green Park Society', '']])
      expect(await save(bad)).toBe('22023');
    expect(await save([good[0], 'Weekend clay classes for 8 to 12 children, 4 times a month.', good[2], good[3], good[4]])).toBe('');
  });
  it('CP-04 re-review: the database refuses spaced, dotted and other-script phone numbers and street names, in every free field, but allows price ranges', async () => {
    await as(coach);
    for (const bad of [[good[0], 'Call 98765/43210 for the details please.', good[2], good[3], ''], [good[0], good[1], '98765 43210', good[3], ''], [good[0], 'Call ९८७६५४३२१० for the details please.', good[2], good[3], ''],
      [good[0], 'Visit 12 Park Road for the weekend classes.', good[2], good[3], ''], [good[0], good[1], good[2], 'Indira\u0966\u0967', ''], [good[0], good[1], good[2], good[3], 'text +91 98765 43210']])
      expect(await save(bad)).toBe('22023');
    for (const price of ['Rs 1500 - 2000 per month', '2024-2025 term price 1500', 'Fictional 1,500 per month']) expect(await save([good[0], good[1], good[2], good[3], price])).toBe('');
  });
  it('CP-14 publishing without a saved page is refused and creates no public record', async () => { await as(rival); expect(await commit('select public.publish_coach_page()')).toBe('22023'); });
  it('CP-06/07 publish gives a 64-character token; the public read returns only the whitelist, signed out', async () => {
    await as(coach); expect(await save()).toBe(''); expect(await commit('select public.publish_coach_page()')).toBe('');
    const p = await mine(); expect(p.status).toBe('shared'); expect(p.token).toHaveLength(64);
    await as(null); const pub = await shared(p.token);
    expect(Object.keys(pub).sort()).toEqual(['about', 'activity', 'age_group', 'area', 'coach_name', 'price_note']); expect(JSON.stringify(pub)).not.toMatch(/9876543210|user_id|@example/);
  });
  it('CP-08 unknown, short and null tokens all look the same', async () => {
    await as(null); for (const t of ['x'.repeat(64), 'short', null, '']) expect(await shared(t)).toBeNull();
  });
  it('CP-07 an anonymous caller cannot read the table or call the owner functions', async () => {
    await as(null); expect((await run('select * from public.coach_pages')).error).toBe('42501');
    expect(await commit('select public.get_my_coach_page()')).toBe('42501'); expect(await commit('select public.publish_coach_page()')).toBe('42501');
  });
  it('CP-11 another coach never sees or changes this page', async () => {
    await as(rival); const rows = (await run('select user_id from public.coach_pages')).rows; expect(rows.every((r: any) => r.user_id === rival)).toBe(true);
    expect(await save()).toBe(''); expect((await mine()).values.about).toBe(good[1]);
    await as(coach); expect((await mine()).values.activity).toBe('Clay modelling'); expect(await commit(`update public.coach_pages set activity='x'`)).toBe('42501');
  });
  it('CP-09 unpublish stops the link at once, keeps the draft, and a new publish gives a new token', async () => {
    await as(coach); const old = (await mine()).token; expect(await commit('select public.unpublish_coach_page()')).toBe('');
    await as(null); expect(await shared(old)).toBeNull(); await as(coach); const off = await mine(); expect(off.status).toBe('off'); expect(off.values.activity).toBe('Clay modelling');
    expect(await commit('select public.publish_coach_page()')).toBe(''); const fresh = (await mine()).token; expect(fresh).not.toBe(old);
    await as(null); expect(await shared(old)).toBeNull(); expect(await shared(fresh)).not.toBeNull();
  });
  it('CP-10 losing Verified switches the page off and the public read returns nothing', async () => {
    await as(coach); const token = (await mine()).token; await db.exec('reset role');
    await db.query(`update public.provider_profiles set status='rejected' where user_id=$1`, [coach]);
    await as(null); expect(await shared(token)).toBeNull(); await as(coach); const p = await mine(); expect(p.status).toBe('off'); expect(p.token).toBeNull();
    expect(await commit('select public.publish_coach_page()')).toBe('42501');
  });
  it('CP-10 defence in depth: even if the unshare trigger did not run, an unverified owner is never served', async () => {
    await as(rival); await commit('select public.publish_coach_page()'); const token = (await mine()).token; expect(token).toHaveLength(64);
    await db.exec('reset role; set session_replication_role = replica');
    await db.query(`update public.provider_profiles set status='rejected' where user_id=$1`, [rival]);
    await db.exec('set session_replication_role = origin'); await as(null); expect(await shared(token)).toBeNull();
    await db.exec('reset role'); await db.query(`update public.provider_profiles set status='verified' where user_id=$1`, [rival]);
  });
  it('CP-12 a repeated publish call creates no second token', async () => {
    await as(rival); await commit('select public.publish_coach_page()'); const t = (await mine()).token; await commit('select public.publish_coach_page()'); expect((await mine()).token).toBe(t);
  });
});
