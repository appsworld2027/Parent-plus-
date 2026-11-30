// Validates supabase/candidates/202611290060_page_text_screening.sql (on top of 040) on a DISPOSABLE in-memory database only (CP-02, 03, 04, 07..11). Not applied to any hosted project.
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
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening', '202611290063_page_text_wide_separators']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [rival, 'r'], [unapproved, 'n'], [nobody, 'z']] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  for (const u of [coach, rival]) await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [u]);
  await db.query(`insert into public.provider_profiles(user_id,status) values ($1,'pending')`, [unapproved]);
});


describe('page text screening hardening (independent review P4 #1-#3), disposable database', () => {
  const bad = ['９８７６５４３２１０', 'call 9\u200b8\u200b7\u200b6\u200b5\u200b4\u200b3\u200b2\u200b1\u200b0', '9_8_7_6_5_4_3_2_1_0', '98 · 76 · 54 · 32 · 10', '98,76,54,32,10', '①②③④⑤⑥⑦⑧⑨⑩', 'visit www.mysite.com', 'wa.me/9198', 'https://x.in', 'name[at]gmail.com', '๙๘๗๖๕๔๓๒๑๐', '\u{1D7D7}\u{1D7D6}\u{1D7D5}\u{1D7D4}\u{1D7D3}\u{1D7D2}\u{1D7D1}\u{1D7D0}\u{1D7CF}\u{1D7CE}', '12 Café Road', 'Flat\u00a05'];
  for (const t of bad) it(`TXT blocks ${JSON.stringify(t)} in about`, async () => {
    await as(coach); expect(await save([good[0], `Weekend clay classes for children. ${t}`, good[2], good[3], good[4]])).not.toBe('');
  });
  for (const t of ['Ages 4 to 7, 2 classes a week', 'Fee from 1,500 a month', 'Founded in 2019, 12 years teaching']) it(`TXT allows ${JSON.stringify(t)}`, async () => {
    await as(coach); expect(await save([good[0], `Weekend clay classes for young children. ${t}`, good[2], good[3], good[4]])).toBe('');
  });
});

describe('area field digit screening (independent review round 3, medium finding)', () => {
  for (const t of ['９８７６５４３２１０', '๙๘๗๖๕๔๓๒๑๐', '①②③④⑤⑥⑦⑧⑨⑩', '\u{1D7D7}\u{1D7D6}\u{1D7D5}\u{1D7D4}\u{1D7D3}\u{1D7D2}\u{1D7D1}\u{1D7D0}\u{1D7CF}\u{1D7CE}']) it(`area blocks ${JSON.stringify(t)}`, async () => {
    await as(coach); expect(await save([good[0], good[1], good[2], t, good[4]])).not.toBe('');
  });
  for (const t of ['Koramangala', 'Fictional Area']) it(`area allows ${t}`, async () => {
    await as(coach); expect(await save([good[0], good[1], good[2], t, good[4]])).toBe('');
  });
});

describe('wide-separator phone numbers (review round 3, low finding)', () => {
  for (const t of ['98765    43210', '9876     543210', '98765\r\n\r\n43210']) it(`TXT blocks ${JSON.stringify(t)} in about`, async () => {
    await as(coach); expect(await save([good[0], `Weekend clay classes for children. ${t}`, good[2], good[3], good[4]])).not.toBe('');
  });
  for (const t of ['Ages 10 - 15 years', 'Rs 1000 - 1500', '4.30 - 6.30 pm', 'Founded 2019, 12 years teaching']) it(`TXT still allows ${JSON.stringify(t)}`, async () => {
    await as(coach); expect(await save([good[0], `Weekend clay classes for young children. ${t}`, good[2], good[3], good[4]])).toBe('');
  });
});
