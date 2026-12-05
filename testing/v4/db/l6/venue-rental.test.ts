// V6 lane L6: S-36 database leg. Candidate 202612051520 on a DISPOSABLE database. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, academy, foreign, batch] = [1, 2, 11, 12, 31].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
beforeAll(async () => { db = await supabaseDatabase(); for (const f of ['202611300072_venue_reschedule', '202612051520_venue_rental_end']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8')); });
beforeEach(async () => {
  await db.exec('reset role; begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'o@example.test',now()),($2,'x@example.test',now())`, [owner, other]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, other]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Clay')`, [batch, academy]);
});
afterEach(async () => { await db.exec('reset role; rollback'); });
describe('S-36 rental end date is saved by the owner only', () => {
  it('S-36 the owner saves, changes and clears an end date; the venue text is kept', async () => {
    await as(owner); await db.query(`select public.save_venue_note('${batch}','Hall A','paid monthly')`);
    expect(await err(`select public.save_venue_rental_end('${batch}','2027-01-15')`)).toBe('');
    expect((await db.query<{ d: string; v: string }>(`select rent_ends_on::text d, venue v from public.batch_venue_notes`)).rows[0]).toEqual({ d: '2027-01-15', v: 'Hall A' });
    expect(await err(`select public.save_venue_rental_end('${batch}',null)`)).toBe('');
    expect((await db.query<{ d: string | null }>(`select rent_ends_on::text d from public.batch_venue_notes`)).rows[0].d).toBeNull();
  });
  it('S-36 another academy, an absurd date and an anonymous caller are refused', async () => {
    await as(other); expect(await err(`select public.save_venue_rental_end('${batch}','2027-01-15')`)).toMatch(/Not available/);
    await as(owner); expect(await err(`select public.save_venue_rental_end('${batch}','1999-01-01')`)).toMatch(/real date/);
    await db.exec(`reset role; set request.jwt.claim.sub=''; set role anon`); expect(await err(`select public.save_venue_rental_end('${batch}','2027-01-15')`)).toMatch(/permission denied/);
  });
  it('S-36 the note is invisible to other academies', async () => {
    await as(owner); await db.query(`select public.save_venue_rental_end('${batch}','2027-01-15')`);
    await as(other); expect((await db.query('select * from public.batch_venue_notes')).rows).toHaveLength(0);
  });
});
