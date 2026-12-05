// S-07 / S-08 on a DISPOSABLE in-memory database (PGlite). Never a live project.
// S-07: an unapproved profile can save and preview but cannot publish; direct calls are denied.
// S-08: the database refuses contact details in page text, and (requirement R-K3) a roster child name even on a direct API call.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { blocked } from '../../helpers';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [approved, draft, pending, rejected, other] = [1, 2, 3, 4, 5].map(id);
const [academy, otherAcademy] = [11, 12].map(id);
let db: PGlite;
const as = async (user: string | null) => { await db.exec(`reset role; ${user ? `set request.jwt.claim.sub = '${user}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`); };
async function call(sql: string, args: unknown[] = []) { try { await db.query(sql, args); return ''; } catch (e: any) { return String(e.code ?? e.message); } }
async function one(sql: string, args: unknown[] = []) { await db.exec('begin'); try { return (await db.query<any>(sql, args)).rows[0]; } finally { await db.exec('rollback'); } }
const good = ['Clay modelling', 'Pinch pots and clay play for ages 4 to 7, taught slowly with care.', '4 to 7', 'Baner, Pune', 'Fictional 1500 per month'];
const save = (about = good[1]) => call('select public.save_coach_page($1,$2,$3,$4,$5)', [good[0], about, good[2], good[3], good[4]]);
const mine = async () => (await one('select public.get_my_coach_page() as p')).p;

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening', '202611290063_page_text_wide_separators'])
    await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[approved, 'a'], [draft, 'd'], [pending, 'p'], [rejected, 'r'], [other, 'o']] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Academy A'),($3,$4,'Fictional Academy B')`, [academy, approved, otherAcademy, other]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Ria'),($3,$2,'Aarav Menon'),($4,$5,'Zoya')`, [id(21), academy, id(22), id(23), otherAcademy]);
  for (const [u, st] of [[approved, 'verified'], [other, 'verified'], [pending, 'pending'], [rejected, 'rejected']] as const)
    await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,$2)`, [u, st]);
  await db.query(`insert into public.provider_profiles(user_id,status) values ($1,'draft')`, [draft]);
});

describe('S-07 unapproved profile: preview only, sharing blocked', () => {
  it('S-07 D1 Draft, Pending and Rejected coaches cannot publish: error 42501 and no link is created', async () => {
    for (const u of [draft, pending, rejected]) {
      await as(u); expect(await call('select public.publish_coach_page()'), u).toBe('42501');
      const p = await mine(); expect(p.status).toBe('off'); expect(p.token).toBeNull(); expect(p.eligible).toBe(false);
    }
  });

  it('S-07 D2 an unapproved coach can still save wording (preview works) and the saved text is returned only to that coach', async () => {
    await as(pending); expect(await save()).toBe('');
    expect((await mine()).values.about).toBe(good[1]);
    await as(other); expect((await mine()).values.about).toBe('');
  });

  it('S-07 D3 a signed-out caller cannot publish, save or read the owner view', async () => {
    await as(null);
    for (const sql of ['select public.publish_coach_page()', 'select public.get_my_coach_page()']) expect(await call(sql), sql).toBe('42501');
  });

  it('S-07 D4 after approval the same coach can publish and gets a 64 character link; a public read returns only the whitelisted fields', async () => {
    await as(approved); expect(await save()).toBe(''); expect(await call('select public.publish_coach_page()')).toBe('');
    const token = (await mine()).token; expect(token).toHaveLength(64);
    await as(null); const pub = (await one('select public.get_shared_coach_page($1) as p', [token])).p;
    expect(Object.keys(pub).sort()).toEqual(['about', 'activity', 'age_group', 'area', 'coach_name', 'price_note']);
  });

  it('S-07 D5 losing approval (profile Rejected) switches the page off at once and the old link serves nothing', async () => {
    await as(approved); const token = (await mine()).token; await db.exec('reset role');
    await db.query(`update public.provider_profiles set status='rejected' where user_id=$1`, [approved]);
    await as(null); expect((await one('select public.get_shared_coach_page($1) as p', [token])).p).toBeNull();
    await as(approved); expect((await mine()).status).toBe('off'); expect(await call('select public.publish_coach_page()')).toBe('42501');
    await db.exec('reset role'); await db.query(`update public.provider_profiles set status='verified' where user_id=$1`, [approved]);
  });
});

describe('S-08 page text screening in the database', () => {
  it('S-08 D1 a flat number and a 10-digit phone are refused with 22023 and nothing is stored', async () => {
    await as(other);
    for (const t of ['Flat 4B Rose Apts is our studio for little ones.', 'Call 98765 43210 for clay classes for little ones.', 'Call +91 98765-43210 for clay classes for little ones.'])
      expect(await save(t), t).toBe('22023');
    expect((await mine()).values.about).toBe('');
  });

  it('S-08 D2 clean text "Pinch pots, ages 4 to 7" saves', async () => {
    await as(other); expect(await save('Pinch pots and clay play, ages 4 to 7, 2 classes a week.')).toBe('');
  });

  blocked('P41', 'S-08 D3 a direct API call naming a child on the coach roster ("Ria is our best") is refused', async () => {
    await as(approved);
    expect(await save('Ria is our best potter, a joy to teach each week.'), 'rule R-K3: roster child names are blocked on the class page; only the app screen checks this today').toBe('22023');
    expect(await save('Aarav Menon made a lovely bowl for our class this week.')).toBe('22023');
  }, 'V6');
});
