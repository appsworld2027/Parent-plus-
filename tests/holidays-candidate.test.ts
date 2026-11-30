// Validates supabase/candidates/202611300077_academy_holidays.sql on a DISPOSABLE in-memory database only (HD-01..03, HD-06).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherCoach] = [1, 2, 4].map(id); const [academy, otherAcademy] = [11, 12].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const add = (d = '2026-12-24', n = 'Fictional break', a = academy) => ok(`select public.add_academy_holiday('${a}','${d}','${n}')`);
beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec(readFileSync('supabase/candidates/202611300077_academy_holidays.sql', 'utf8')); await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
});
describe('academy holidays candidate', () => {
  it('HD-01 adds a holiday; the same date on another academy is allowed', async () => { await as(coach); expect(await add()).toBe(true); await as(otherCoach); expect(await add('2026-12-24', 'Other', otherAcademy)).toBe(true); });
  it('HD-02 duplicate date, blank, 61-char name, null date refused; 60 ok', async () => {
    await as(coach); expect(await add()).toBe(false); expect(await add('2026-12-25', '   ')).toBe(false); expect(await add('2026-12-26', 'x'.repeat(61))).toBe(false); expect(await ok(`select public.add_academy_holiday('${academy}',null,'x')`)).toBe(false); expect(await add('2026-12-27', 'x'.repeat(60))).toBe(true);
  });
  it('HD-02 dates outside 2000..2100, infinity and null are refused', async () => { await as(coach); for (const d of ['0001-01-01', '1999-12-31', '2101-01-01', '9999-12-31', 'infinity', '-infinity']) expect(await add(d, 'x'), d).toBe(false); expect(await add('2100-12-31', 'edge ok')).toBe(true); });
  it('HD-02 the 101st holiday is refused', async () => {
    await db.exec('reset role'); await db.query(`insert into public.academy_holidays(academy_id,on_date,name,created_by) select '${academy}', date '2030-01-01' + g, 'bulk', '${coach}' from generate_series(1,97) g`); await as(coach);
    expect((await rows(`select count(*)::int n from public.academy_holidays`))[0].n).toBe(100); expect(await add('2031-06-01')).toBe(false);
  });
  it('HD-03 removes once; a second removal is refused', async () => {
    await db.exec('reset role'); const hid = (await rows(`select id from public.academy_holidays where name='Fictional break' and academy_id='${academy}'`))[0].id; await as(coach);
    expect(await ok(`select public.remove_academy_holiday('${hid}')`)).toBe(true); expect(await ok(`select public.remove_academy_holiday('${hid}')`)).toBe(false); expect(await add()).toBe(true);
  });
  it('HD-06 parent, other coach, anon refused; direct writes refused', async () => {
    await db.exec('reset role'); await db.exec(`delete from public.academy_holidays where name='bulk'`); const hid = (await rows(`select id from public.academy_holidays where academy_id='${academy}' limit 1`))[0].id;
    for (const u of [parent, otherCoach]) { await as(u); expect((await rows(`select * from public.academy_holidays where academy_id='${academy}'`)).length).toBe(0); expect(await add('2027-01-05')).toBe(false); expect(await ok(`select public.remove_academy_holiday('${hid}')`)).toBe(false); }
    await as(coach); expect(await ok(`delete from public.academy_holidays`)).toBe(false); expect(await ok(`insert into public.academy_holidays(academy_id,on_date,name,created_by) values ('${academy}','2027-02-01','x','${coach}')`)).toBe(false);
    await db.exec(`reset role; set request.jwt.claim.sub = ''; set role anon;`); expect(await add('2027-01-06')).toBe(false);
  });
});
