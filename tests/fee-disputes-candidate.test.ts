import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

// Disposable PGlite only. Fictional data. Candidate 202612010071 (never applied to hosted).
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, academy, foreignAcademy, student, batch, enrolment, invoice] = [1, 2, 11, 12, 21, 31, 41, 61].map(id);
let db: PGlite;
const set = 'select public.set_fee_invoice_dispute($1,$2,$3,$4)';
async function asUser(user: string | null) { await db.exec(user ? `reset role; set request.jwt.claim.sub='${user}'; set role authenticated` : `reset role; reset request.jwt.claim.sub; set role anon`); }
async function rejected(sql: string, args: unknown[], code: string) {
  await db.exec('savepoint expected_error');
  try { await expect(db.query(sql, args)).rejects.toMatchObject({ code }); } finally { await db.exec('rollback to savepoint expected_error; release savepoint expected_error'); }
}
describe('fee invoice disputes candidate', () => {
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth,public to authenticated,anon,service_role;
      grant execute on function auth.uid() to authenticated,anon,service_role;`);
    const files = readdirSync('supabase/migrations').filter(file => file <= '202611140006_fees.sql').sort();
    for (const file of files) await db.exec(readFileSync(`supabase/migrations/${file}`, 'utf8'));
    const sql = readFileSync('supabase/candidates/202612010071_fee_invoice_disputes.sql', 'utf8');
    await db.exec(sql); await db.exec(sql); // safe to run twice
    await db.query('insert into auth.users values($1),($2)', [owner, other]);
  }, 60_000);
  beforeEach(async () => {
    await db.exec('begin');
    await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3),($4,$5,$6)', [academy, owner, 'Fictional A', foreignAcademy, other, 'Fictional B']);
    await db.query('insert into public.students(id,academy_id,name) values($1,$2,$3)', [student, academy, 'Fictional Child']);
    await db.query('insert into public.batches(id,academy_id,name,monthly_fee_paise) values($1,$2,$3,250000)', [batch, academy, 'Fictional Class']);
    await db.query("insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values($1,$2,$3,$4,'2026-11-15')", [enrolment, academy, student, batch]);
    await asUser(owner);
    await db.query("select public.create_fee_invoice($1,$2,$3,'2026-11-01'::date,'2026-11-10'::date,250000::bigint)", [academy, invoice, enrolment]);
  });
  afterEach(async () => { await db.exec('rollback; reset role'); });
  afterAll(async () => { await db?.close(); });

  it('owner opens, updates and resolves; one row per invoice; reason trimmed', async () => {
    await db.query(set, [academy, invoice, 'Open', '  Fictional says paid in cash ']);
    let rows = (await db.query<{ state: string; reason: string }>('select state,reason from public.fee_invoice_disputes')).rows;
    expect(rows).toEqual([{ state: 'Open', reason: 'Fictional says paid in cash' }]);
    await db.query(set, [academy, invoice, 'Resolved', 'Settled']);
    rows = (await db.query<{ state: string; reason: string }>('select state,reason from public.fee_invoice_disputes')).rows;
    expect(rows).toEqual([{ state: 'Resolved', reason: 'Settled' }]);
  });
  it('never changes the invoice or its balance', async () => {
    const before = (await db.query('select * from public.fee_invoice_balances where id=$1', [invoice])).rows;
    await db.query(set, [academy, invoice, 'Open', 'Fictional note']);
    expect((await db.query('select * from public.fee_invoice_balances where id=$1', [invoice])).rows).toEqual(before);
  });
  it('another academy owner is refused, cannot read the row, and a wrong academy/invoice pair is refused', async () => {
    await db.query(set, [academy, invoice, 'Open', 'Fictional note']);
    await asUser(other);
    await rejected(set, [academy, invoice, 'Open', 'x'], '42501');
    await rejected(set, [foreignAcademy, invoice, 'Open', 'x'], '42501');
    expect((await db.query('select * from public.fee_invoice_disputes')).rows).toHaveLength(0);
  });
  it('signed-out users have no access to the function or the table', async () => {
    await asUser(null);
    await rejected(set, [academy, invoice, 'Open', 'x'], '42501');
    await rejected('select * from public.fee_invoice_disputes', [], '42501');
  });
  it('rejects a bad state, an empty, blank or over-long reason, and a voided invoice (22023)', async () => {
    await rejected(set, [academy, invoice, 'Maybe', 'x'], '22023');
    await rejected(set, [academy, invoice, 'Open', null], '22023');
    await rejected(set, [academy, invoice, 'Open', '   '], '22023');
    await rejected(set, [academy, invoice, 'Open', 'x'.repeat(501)], '22023');
    await db.query('select public.void_fee_invoice($1,$2,$3)', [academy, invoice, 'Fictional duplicate']);
    await rejected(set, [academy, invoice, 'Open', 'x'], '22023');
  });
  it('clients cannot write the table directly', async () => {
    await rejected("insert into public.fee_invoice_disputes(invoice_id,academy_id,state,reason,updated_by) values ($1,$2,'Open','x',$3)", [invoice, academy, owner], '42501');
  });
});
