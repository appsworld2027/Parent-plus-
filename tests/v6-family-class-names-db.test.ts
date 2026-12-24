// What a parent reads as the name of a class: supabase/candidates/202612231960_v6_class_names_for_families.sql on a DISPOSABLE in-memory database. Fictional names only. V6-R-26, AGENTS.md A8, QA-DEF-13319.
// FAMILY_NAMES_RED=1 runs it without the file, to show what the parent's functions answer today.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const RED = process.env.FAMILY_NAMES_RED === '1';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, parent, stranger, academy, named, plain, mira, kabir, left, family, child, session, invoice, plainInvoice] = [1, 2, 3, 11, 31, 32, 21, 22, 23, 51, 52, 41, 61, 62].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const rows = async (q: string) => (await db.query<Record<string, unknown>>(q)).rows;
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['20261117090944_parent_attendance_read', '202611270023_parent_quick_signals', '202612051610_observation_other_child_guard']) await db.exec(readFileSync(`supabase/migrations/${f}.sql`, 'utf8'));
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611280030_web_push', '202611290034_coach_plus_p5', '202611290034_teaching_path', '202611290040_coach_page', '202611290050_security_hardening',
    '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300073_followups', '202612010071_fee_invoice_disputes', '202612051400_money_v5', '202612061000_child_cards',
    ...l5Candidates().filter(f => !f.startsWith('202612141827_')), '202612231930_v6_child_names', ...(RED ? [] : ['202612231960_v6_class_names_for_families', '202612231960_v6_class_names_for_families'])]) await db.exec(cand(f)); // the last twice: re-runnable
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [parent, 'p'], [stranger, 's']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Art House')`, [academy, owner]);
  await db.query(`insert into public.students(id,academy_id,name,archived_at) values ($1,$4,'Mira',null),($2,$4,'Kabir',null),($3,$4,'Zoë',now())`, [mira, kabir, left, academy]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$3,'Mira and Kabir'),($2,$3,'Beginners')`, [named, plain, academy]);
  await db.query(`insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values ($1,$3,$4,$5,'2020-01-01'),($2,$3,$4,$6,'2020-01-01')`, [id(71), id(72), academy, mira, named, plain]);
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ($1,$3,$4,now(),now()+interval '1 hour'),($2,$3,$5,now(),now()+interval '1 hour')`, [session, id(42), academy, named, plain]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fam')`, [family, parent]); await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Mira')`, [child, family]);
  await db.exec('set session_replication_role = replica');
  await db.query(`insert into public.parent_connection_requests(id,academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,status,link_id,invite_id,parent_name,child_name) values ($1,$2,$3,$4,$5,$6,'p@example.test','approved',$7,$8,'Fictional Parent','Mira')`, [id(91), academy, mira, family, child, parent, id(81), id(92)]);
  await db.query(`insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ($1,$2,$3,$4,$5,$6,'p@example.test',now(),$7,$8)`, [id(81), academy, mira, family, child, parent, owner, id(91)]);
  for (const [b, n] of [[named, 1], [plain, 2]] as const) {
    await db.query(`insert into public.batch_announcements(id,academy_id,batch_id,body,created_by) values ($1,$2,$3,'Bring water',$4)`, [id(100 + n), academy, b, owner]);
    await db.query(`insert into public.batch_teaching_paths(academy_id,batch_id,version,stages,created_by) values ($1,$2,1,'[{"name":"Shapes"}]'::jsonb,$3)`, [academy, b, owner]);
  }
  await db.query(`insert into public.fee_invoices(id,academy_id,enrolment_id,billing_month,due_on,amount_paise,student_name,batch_name,created_by) values ($1,$3,$4,'2026-12-01','2026-12-10',150000,'Mira','Mira and Kabir',$6),($2,$3,$5,'2026-12-01','2026-12-10',150000,'Mira','Beginners',$6)`, [invoice, plainInvoice, academy, id(71), id(72), owner]);
  await db.exec('set session_replication_role = origin; reset role');
}, 90_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

const READS: [string, string][] = [
  ['today’s class', 'select batch_name n from public.get_parent_today_signals()'], ['the class messages', 'select batch_name n from public.get_parent_announcements()'], ['the teaching plan', 'select batch_name n from public.get_parent_teaching_paths()'],
  ['attendance', `select batch_name n from public.get_parent_attendance_sessions('${child}', (now() at time zone 'Asia/Kolkata')::date)`],
];
describe('a class named after its children', () => {
  it.each(READS)('%s: families read "Your class"; another class keeps its name', async (_, q) => { await as(parent); expect((await rows(q)).map(r => r.n).sort()).toEqual(['Beginners', 'Your class']); });
  it('the note on a fee payment', async () => { await as(parent); const note = async (i: string) => (await rows(`select public.get_fee_payment_target('${i}')->>'note' n`))[0].n; expect(await note(invoice)).toBe('Your class 2026-12'); expect(await note(plainInvoice)).toBe('Beginners 2026-12'); });
  it('also when it is called after a child who left, or without the accent', async () => { await db.query(`update public.batches set name='Zoe & friends' where id=$1`, [named]); await as(parent); for (const [, q] of READS) expect((await rows(q)).map(r => r.n)).not.toContain('Zoe & friends'); });
  it('the coach still reads the real name', async () => { await as(owner); expect((await rows(`select name from public.batches where id='${named}'`))[0].name).toBe('Mira and Kabir'); });
});
describe('nothing else changed for the parent', () => {
  it('the same rows, for a linked parent only', async () => {
    await as(parent); expect(await rows('select * from public.get_parent_today_signals()')).toEqual(expect.arrayContaining([expect.objectContaining({ session_id: session, student_id: mira, child_id: child, kind: null })]));
    expect(await rows('select * from public.get_parent_announcements()')).toEqual(expect.arrayContaining([expect.objectContaining({ id: id(101), child_id: child, body: 'Bring water' })])); expect(await rows('select * from public.get_parent_teaching_paths()')).toEqual(expect.arrayContaining([expect.objectContaining({ batch_id: named, version: 1, stages: [{ name: 'Shapes' }] })]));
    await as(stranger); for (const [, q] of READS) expect(await rows(q)).toEqual([]);
  });
  it('a visitor may call none of them, and nobody the private helper', async () => {
    for (const q of [...READS.map(r => r[1]), `select public.get_fee_payment_target('${invoice}')`]) { await as(null); await db.exec('savepoint v'); await expect(db.query(q)).rejects.toMatchObject({ code: '42501' }); await db.exec('rollback to savepoint v'); }
    if (!RED) { await as(parent); await db.exec('savepoint v'); await expect(db.query(`select coach_private.class_name_for_families('${academy}','x')`)).rejects.toMatchObject({ code: '42501' }); await db.exec('rollback to savepoint v'); }
  });
  it.skipIf(RED)('is quick with 500 children: each class is judged once, not once a row', async () => {
    await db.query(`insert into public.students(academy_id,name) select $1, 'Fictional' || g || ' Surname' || g from generate_series(1,500) g`, [academy]); await db.exec('set session_replication_role = replica'); await db.query(`insert into public.batch_announcements(academy_id,batch_id,body,created_by) select $1,$2,'Note ' || g,$3 from generate_series(1,60) g`, [academy, plain, owner]); await db.exec('set session_replication_role = origin');
    await as(parent); const at = Date.now(); expect(await rows(READS[1][1])).toHaveLength(62); expect(Date.now() - at).toBeLessThan(6000);
  });
});
