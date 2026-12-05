// Independent oracle fixture for the V5 money scenarios (S-29..S-32). Disposable in-memory Postgres only. Fictional data only.
// Written from the requirement (pack row, prototype v4), not from the builder's tests. It only loads the SQL and creates rows.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, expect } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

export const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const U = { coach: id(1), parent: id(2), stranger: id(3), otherCoach: id(4), otherParent: id(5) };
export const A = { academy: id(11), otherAcademy: id(12), student: id(21), batch: id(31), enrolment: id(41), invoice: id(61), family: id(71), child: id(72) };
export type Money = ReturnType<typeof moneyDb>;

/** Registers hooks in the calling test file. Every test runs in a transaction that is rolled back. */
export function moneyDb() {
  let db!: PGlite; let seq = 5000;
  const one = async <T = Record<string, any>>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0];
  const rid = () => id(++seq);
  const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
  const api = {
    get db() { return db; },
    rid,
    as,
    one,
    /** The statement must fail; the optional code is the SQLSTATE. The failed statement is rolled back to a savepoint. */
    async rejects(sql: string, args: unknown[], code?: string) {
      await db.exec('savepoint oracle_e');
      try { await expect(db.query(sql, args)).rejects.toMatchObject(code ? { code } : {}); } finally { await db.exec('rollback to savepoint oracle_e; release savepoint oracle_e'); }
    },
    /** Runs the statement and reports whether the database accepted it, without leaving a broken transaction. */
    async accepted(sql: string, args: unknown[] = []) {
      await db.exec('savepoint oracle_t');
      try { await db.query(sql, args); await db.exec('release savepoint oracle_t'); return true; } catch { await db.exec('rollback to savepoint oracle_t; release savepoint oracle_t'); return false; }
    },
    async balance(inv = A.invoice) {
      const r = await one<{ b: string; p: string; c: string }>('select balance_paise::text b, paid_paise::text p, credit_paise::text c from public.fee_invoice_balances where id=$1', [inv]);
      return { balance: Number(r.b), paid: Number(r.p), credit: Number(r.c) };
    },
    receipts: async (inv = A.invoice) => Number((await one('select count(*)::int n from public.fee_payments where invoice_id=$1', [inv])).n),
    /** Coach records a receipt in paise (method upi, date 2026-11-05). */
    pay: async (paise: number, method = 'upi', date = '2026-11-05') =>
      (await one('select public.record_manual_fee_payment($1,$2,$3,$4::bigint,$5::date,$6,$7) as id', [A.academy, A.invoice, rid(), paise, date, method, 'oracle ref'])).id as string,
    reverse: (payment: string, reason: string, req = rid()) => one('select public.reverse_manual_fee_payment($1,$2,$3,$4) as id', [A.academy, payment, req, reason]),
    /** Parent taps I paid. Returns the claim id, then switches back to the coach. */
    async claim(req = rid()) { await as(U.parent); const r = await one('select public.claim_fee_paid($1,$2) as id', [A.invoice, req]); await as(U.coach); return r.id as string; },
    confirm: (claim: string, req = rid()) => one('select public.confirm_upi_claim($1,$2,$3) as p', [A.academy, claim, req]).then(r => r.p as string),
  };
  beforeAll(async () => {
    db = await supabaseDatabase();
    for (const f of ['supabase/candidates/202611300073_followups.sql', 'supabase/candidates/202612010071_fee_invoice_disputes.sql', 'supabase/candidates/202612051400_money_v5.sql']) await db.exec(readFileSync(f, 'utf8'));
    await db.exec('reset role');
    for (const [u, e] of [[U.coach, 'coach'], [U.parent, 'parent'], [U.stranger, 'stranger'], [U.otherCoach, 'othercoach'], [U.otherParent, 'otherparent']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@oracle.test`]);
    await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Oracle Studio'),($3,$4,'Other Oracle Studio')`, [A.academy, U.coach, A.otherAcademy, U.otherCoach]);
    await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Oracle Child')`, [A.student, A.academy]);
    await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Pottery',120000)`, [A.batch, A.academy]);
    await db.query(`insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,$4,'2026-10-01')`, [A.enrolment, A.academy, A.student, A.batch]);
    await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Oracle Parent','Oracle Family')`, [A.family, U.parent]);
    await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Oracle Child')`, [A.child, A.family]);
    await db.query(`insert into coach_private.parent_link_invites(id,academy_id,student_id,code_hash,created_by,guardian_email) values ($1,$2,$3,'oracle-hash',$4,'parent@oracle.test')`, [id(80), A.academy, A.student, U.coach])
      .catch(() => db.query(`insert into coach_private.parent_link_invites(id,academy_id,student_id,code_hash,created_by) values ($1,$2,$3,'oracle-hash',$4)`, [id(80), A.academy, A.student, U.coach]));
    await db.query(`insert into public.parent_connection_requests(id,academy_id,student_id,family_id,child_id,parent_user_id,invite_id,guardian_email,parent_name,child_name,status) values ($1,$2,$3,$4,$5,$6,$7,'parent@oracle.test','Oracle Parent','Oracle Child','approved')`, [id(81), A.academy, A.student, A.family, A.child, U.parent, id(80)]);
    await db.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ($1,$2,$3,$4,$5,'parent@oracle.test',now(),$6,$7)`, [A.academy, A.student, A.family, A.child, U.parent, U.coach, id(81)]);
  }, 120_000);
  afterAll(async () => { await db?.close(); });
  beforeEach(async () => {
    await db.exec('begin');
    await as(U.coach);
    // The invoice of the scenarios: Rs 1,200 for Nov 2026, due 10 Nov (amount in paise).
    await db.query('select public.create_fee_invoice($1,$2,$3,$4::date,$5::date,$6::bigint)', [A.academy, A.invoice, A.enrolment, '2026-11-01', '2026-11-10', 120000]);
  });
  afterEach(async () => { await db.exec('rollback; reset role'); });
  return api;
}
