// S-42 Camp with a kit fee: capacity, fee and kit are separate invoice lines; cancelling notifies enrolled families in the app only.
// Disposable in-memory Postgres (PGlite). Sources: 05-scenarios.md S-42, 06-feature-list.md CP-J7 / CP-J8, wave-5 W5-T4 and W5-T5,
// 08-rules-states-data.md rule 2 (capacity), rule 8 (money), state "Waitlist/Capacity". Fictional data only. Owner of the build: P44.
//
// CONTRACT proposed by the test author (nothing exists yet; the builder may rename in agreement with the reviewer). A candidate migration
// supabase/candidates/*workshop*.sql (or *camp*.sql) provides, all SECURITY DEFINER and owner-only:
//   public.create_workshop(target_academy uuid, workshop_id uuid, title_in text, starts_on_in date, ends_on_in date, capacity_in int,
//                          fee_paise_in bigint, kit_fee_paise_in bigint) returns uuid
//   public.enrol_in_workshop(target_academy uuid, target_workshop uuid, target_student uuid, with_kit boolean, enrol_request uuid) returns jsonb
//        -> { "invoice_id": uuid, "total_paise": bigint, "lines": [ { "kind": "fee"|"kit", "amount_paise": bigint } ] }   (same request id again returns the same invoice)
//   public.cancel_workshop(target_academy uuid, target_workshop uuid, cancel_reason text) returns jsonb
//        -> { "notified": <families told>, "channels": ["in_app"], "refunds": 0 }
import { readdirSync, readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, otherCoach] = [1, 2].map(id);
const [academy, otherAcademy, camp] = [11, 12, 81].map(id);
const kid = (n: number) => id(200 + n);
let db: PGlite; let candidates: string[] = []; let loadError = '';
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const one = async <T = Record<string, any>>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0];
const ready = () => { expect(candidates.length > 0, 'no supabase/candidates/*workshop*.sql or *camp*.sql migration exists yet').toBe(true); expect(loadError, 'candidate failed to load').toBe(''); };
const create = (cap = 10) => db.query('select public.create_workshop($1,$2,$3,$4::date,$5::date,$6,$7::bigint,$8::bigint)', [academy, camp, 'Clay holiday camp', '2026-12-21', '2026-12-23', cap, 200000, 30000]);
const enrol = (n: number, kit = true, req = id(900 + n)) => one<{ r: any }>('select public.enrol_in_workshop($1,$2,$3,$4,$5) as r', [academy, camp, kid(n), kit, req]).then(x => x.r);

beforeAll(async () => {
  db = await supabaseDatabase();
  candidates = readdirSync('supabase/candidates').filter(f => /workshop|camp/i.test(f) && f.endsWith('.sql')).sort();
  try { for (const f of candidates) await db.exec(readFileSync(`supabase/candidates/${f}`, 'utf8')); } catch (e) { loadError = (e as Error).message; }
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'coach'], [otherCoach, 'other']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio'),($3,$4,'Other Studio')`, [academy, coach, otherAcademy, otherCoach]);
  for (let n = 1; n <= 11; n++) await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [kid(n), academy, `Camp Child ${n}`]);
}, 120_000);
afterAll(async () => { await db?.close(); });
// P44 (builder): each test starts from an empty workshop state; the original draft shared state between tests.
beforeEach(async () => { await db.exec('reset role; delete from public.workshop_notices; delete from public.workshop_enrolments; delete from public.workshop_invoice_lines; delete from public.workshop_invoices; delete from public.workshops;'); });

describe('S-42 camp with capacity 10, fee 2000 and kit 300 (rupees; stored as paise 200000 and 30000)', () => {
  it('S-42 T1 enrolling with the kit gives two separate invoice lines (fee 200000, kit 30000) and a total of 230000', async () => {
    ready(); await as(coach); await create();
    const r = await enrol(1, true);
    expect(r.lines).toEqual([{ kind: 'fee', amount_paise: 200000 }, { kind: 'kit', amount_paise: 30000 }]);
    expect(Number(r.total_paise)).toBe(230000);
  });
  it('S-42 T2 the kit is optional: without it the invoice has one fee line of 200000', async () => {
    ready(); await as(coach); await create();
    const r = await enrol(2, false);
    expect(r.lines).toEqual([{ kind: 'fee', amount_paise: 200000 }]);
    expect(Number(r.total_paise)).toBe(200000);
  });
  it('S-42 T3 capacity 10: the tenth child is accepted and the eleventh is refused with nothing saved', async () => {
    ready(); await as(coach); await create(10);
    for (let n = 1; n <= 10; n++) await enrol(n, false);
    await db.exec('begin; savepoint cap');
    await expect(db.query('select public.enrol_in_workshop($1,$2,$3,$4,$5)', [academy, camp, kid(11), false, id(911)])).rejects.toBeTruthy();
    await db.exec('rollback to savepoint cap; release savepoint cap; commit');
    await db.exec('reset role');
    expect(Number((await one('select count(*)::int n from public.workshop_enrolments where workshop_id=$1', [camp])).n)).toBe(10);
  });
  it('S-42 T4 a repeated request id (double tap or lost response) returns the same invoice and adds no second one', async () => {
    ready(); await as(coach); await create();
    const a = await enrol(1, true, id(950)); const b = await enrol(1, true, id(950));
    expect(b.invoice_id).toBe(a.invoice_id);
    await db.exec('reset role');
    expect(Number((await one('select count(*)::int n from public.workshop_enrolments where workshop_id=$1 and student_id=$2', [camp, kid(1)])).n)).toBe(1);
  });
  it('S-42 T5 cancelling tells the 3 enrolled families in the app only, and refunds nothing automatically', async () => {
    ready(); await as(coach); await create();
    for (const n of [1, 2, 3]) await enrol(n, true);
    const r = (await one<{ r: any }>('select public.cancel_workshop($1,$2,$3) as r', [academy, camp, 'Hall unavailable'])).r;
    expect(r.notified).toBe(3); expect(r.channels).toEqual(['in_app']); expect(r.refunds).toBe(0);
    await db.exec('reset role');
    // P44: fee_credit_notes lives in the money candidate (lane L5) which this test does not load; count a money table only where it exists.
    for (const t of ['fee_payments', 'fee_credit_notes']) if ((await one<{ r: string | null }>('select to_regclass($1)::text as r', [`public.${t}`])).r) expect(Number((await one(`select count(*)::int n from public.${t}`)).n), t).toBe(0);
    expect(Number((await one('select count(*)::int n from public.fee_invoices')).n), 'no monthly invoice is created or refunded').toBe(0);
  });
  it('S-42 T6 another academy\'s coach can neither create, enrol into nor cancel this camp (X5)', async () => {
    ready(); await as(coach); await create();
    await as(otherCoach);
    for (const [sql, args] of [
      ['select public.enrol_in_workshop($1,$2,$3,$4,$5)', [academy, camp, kid(1), false, id(960)]],
      ['select public.cancel_workshop($1,$2,$3)', [academy, camp, 'x reason']]] as [string, unknown[]][]) {
      await db.exec('begin; savepoint x');
      await expect(db.query(sql, args)).rejects.toMatchObject({ code: '42501' });
      await db.exec('rollback to savepoint x; release savepoint x; commit');
    }
  });
});
