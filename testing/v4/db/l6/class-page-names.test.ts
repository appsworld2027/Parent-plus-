// V6 / lane L6 (P69): S-08 rule R-K3 "everywhere": the database refuses roster child names on the Class Page, even on a direct API call,
// and judges 9 digits as not a phone number (scenario N3) while 10+ digits stay refused. DISPOSABLE in-memory database only. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, other, noAcademy] = [1, 5, 6].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated;`);
async function call(sql: string, args: unknown[] = []) { try { await db.query(sql, args); return ''; } catch (e: any) { return `${e.code}: ${e.message}`; } }
const good = ['Clay modelling', 'Pinch pots and clay play for ages 4 to 7, taught slowly with care.', '4 to 7', 'Baner, Pune', 'Fictional 1500 per month'];
const save = (o: Partial<Record<'activity' | 'about' | 'age' | 'area' | 'price', string>> = {}) => call('select public.save_coach_page($1,$2,$3,$4,$5)', [o.activity ?? good[0], o.about ?? good[1], o.age ?? good[2], o.area ?? good[3], o.price ?? good[4]]);

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202612051550_class_page_child_names'])
    await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'a'], [other, 'o'], [noAcademy, 'n']] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Academy A'),($3,$4,'Fictional Academy B')`, [id(11), coach, id(12), other]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Ria'),($3,$2,'Aarav Menon'),($4,$5,'Zoya')`, [id(21), id(11), id(22), id(23), id(12)]);
  for (const u of [coach, other, noAcademy]) await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [u]);
});

describe('S-08 R-K3 child names refused by the database', () => {
  it('S-08 D3 a direct API call naming a roster child is refused with 22023, by first name, full name or surname, in any field; nothing is stored', async () => {
    await as(coach);
    expect(await save({ about: 'Ria is our best potter, a joy to teach each week.' })).toMatch(/^22023: Do not name children/);
    expect(await save({ about: 'Aarav Menon made a lovely bowl for our class this week.' })).toMatch(/^22023/);
    expect(await save({ about: 'The Menon family loves our pinch pot classes every week.' })).toMatch(/^22023/);
    expect(await save({ activity: 'Clay with RIA' })).toMatch(/^22023/);
    expect(await save({ price: 'Ria pays nothing' })).toMatch(/^22023/);
    await db.exec('reset role'); expect((await db.query(`select count(*)::int n from public.coach_pages`)).rows[0]).toEqual({ n: 0 });
  });
  it('S-08 whole words only: Maria and Ariana are not Ria; another academy\'s child is not screened for this coach', async () => {
    await as(coach); expect(await save({ about: 'We love Maria and Ariana clay days, ages 4 to 7, every week.' })).toBe('');
    await as(other); expect(await save({ about: 'Ria is a lovely name but not on this roster, clay for ages 4 to 7.' })).toBe('');
    await as(other); expect(await save({ about: 'Zoya made a bowl, clay for small children ages 4 to 7.' })).toMatch(/^22023/);
  });
  it('S-08 a coach with no academy saves clean text; unpublishing is never blocked by a later roster name', async () => {
    await as(noAcademy); expect(await save()).toBe('');
    await as(coach); expect(await save({ about: 'Pinch pots and clay for Kiara and friends, ages 4 to 7 weekly.' })).toBe('');
    await db.exec('reset role'); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Kiara')`, [id(24), id(11)]);
    await as(coach); expect(await call('select public.unpublish_coach_page()')).toBe('');
    expect(await save({ about: 'Pinch pots and clay for Kiara and friends, ages 4 to 7 weekly.' })).toMatch(/^22023/);
  });
  it('S-08 N3 9 digits are not a phone number and save; 10 and 11 digits are refused', async () => {
    await as(coach);
    expect(await save({ about: 'Our studio code is 987654321, ages 4 to 7, weekly clay.' })).toBe('');
    expect(await save({ about: 'Our studio code is 98765 4321, ages 4 to 7, weekly clay.' })).toBe('');
    expect(await save({ about: 'Call 9876543210 for clay classes for ages 4 to 7.' })).toMatch(/^22023/);
    expect(await save({ about: 'Call 98765 432101 for clay classes for ages 4 to 7.' })).toMatch(/^22023/);
  });
});
