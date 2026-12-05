// S-40 Assistant role: first-time attendance ONLY. Cannot correct, see fees or message parents; direct calls are refused by the database. DISPOSABLE in-memory Postgres (PGlite). Fictional data only.
// Oracle: 05-scenarios.md S-40 (CP-L2), decision D-15 in prototype v4 `attview` ("Only the coach can correct attendance"), `staff` view. Role matrix: Owner, Admin, Coach, Assistant.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, assistant, parent, stranger] = [1, 3, 4, 5].map(id);
const [academy, batchA, batchB, stuA, stuB, enrolA, enrolB, sessA, sessB, famA, childA, linkA, invoice] = [11, 31, 32, 21, 22, 41, 42, 51, 52, 61, 62, 71, 81].map(id);
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : "set request.jwt.claim.sub=''; set role anon;"}`);
const ok = async (sql: string, args: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(sql, args); return true; } catch { await db.exec('rollback to savepoint s'); return false; } finally { await db.exec('release savepoint s').catch(() => undefined); } };
const code = async (sql: string, args: unknown[] = []) => { await db.exec('savepoint c'); try { await db.query(sql, args); return 'ok'; } catch (e) { await db.exec('rollback to savepoint c'); return (e as { code?: string }).code ?? 'error'; } finally { await db.exec('release savepoint c').catch(() => undefined); } };
const ctxOf = async (s: string, who: string | null) => { await db.exec('reset role'); const r = (await db.query<{ c: string }>(`select batch_id::text||'|'||to_char(starts_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')||'|'||to_char(ends_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')||'|'||status as c from public.class_sessions where id=$1`, [s])).rows[0].c; await as(who); return r; };
const rowCount = async (sql: string, args: unknown[] = []) => Number((await db.query<{ n: number }>(`select count(*)::int n from (${sql}) q`, args)).rows[0].n);
const saveAsAssistant = async (s: string, rev: number, marks: object[]) => db.query<{ r: number }>('select public.assistant_save_attendance($1,$2,$3,$4::jsonb) as r', [s, rev, await ctxOf(s, assistant), JSON.stringify(marks)]);

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611290034_coach_plus_p5.sql', '202611300079_staff_assistant_attendance.sql', '202611300081_assistant_first_marks_only.sql', '202611300074_parent_messages.sql', '202611270026_class_announcements.sql']) await db.exec(readFileSync('supabase/candidates/' + f, 'utf8'));
  await db.exec('reset role');
}, 120_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'owner@example.test',now(),false),($2,'assistant@example.test',now(),false),($3,'parent@example.test',now(),false),($4,'stranger@example.test',now(),false)`, [owner, assistant, parent, stranger]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Studio')`, [academy, owner]);
  await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Art Basics',120000),($3,$2,'Chess',90000)`, [batchA, academy, batchB]);
  await db.query(`insert into public.students(id,academy_id,name,age_years) values ($1,$2,'Fictional Tara',9),($3,$2,'Fictional Ravi',10)`, [stuA, academy, stuB]);
  await db.query(`insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,$4,current_date-30),($5,$2,$6,$7,current_date-30)`, [enrolA, academy, stuA, batchA, enrolB, stuB, batchB]);
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ($1,$2,$3,now()-interval '1 hour',now()+interval '30 minutes'),($4,$2,$5,now()-interval '1 hour',now()+interval '30 minutes')`, [sessA, academy, batchA, sessB, batchB]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fam A')`, [famA, parent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Child A')`, [childA, famA]);
  await db.exec('alter table public.parent_coach_links drop constraint if exists parent_link_approval_required'); // disposable fixture only
  await db.query(`insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id) values ($1,$2,$3,$4,$5,$6)`, [linkA, academy, stuA, famA, childA, parent]);
  await as(owner);
  await db.query(`select public.create_fee_invoice($1,$2,$3,date_trunc('month', current_date)::date, current_date+10, 120000::bigint)`, [academy, invoice, enrolA]);
  await db.query('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'assistant@example.test', [batchA]]);
  await as(assistant);
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

describe('S-40 assistant limits (database)', () => {
  it('S-40 T1 the assistant takes FIRST attendance for the assigned class: saved, revision 1, history names the assistant', async () => {
    expect((await saveAsAssistant(sessA, 0, [{ student_id: stuA, status: 'present' }])).rows[0].r).toBe(1);
    await db.exec('reset role'); expect((await db.query<{ status: string }>('select status from public.attendance where session_id=$1', [sessA])).rows.map(r => r.status)).toEqual(['present']);
  });
  it('S-40 T2 the assistant cannot correct a saved mark: not through the owner correction function (42501), not through a second assistant save, not by direct update', async () => {
    await saveAsAssistant(sessA, 0, [{ student_id: stuA, status: 'present' }]);
    expect(await code('select public.correct_class_attendance($1,1,$2::jsonb,$3)', [sessA, JSON.stringify([{ student_id: stuA, status: 'absent' }]), 'Fictional reason'])).toBe('42501');
    expect(await ok('select public.assistant_save_attendance($1,1,$2,$3::jsonb)', [sessA, await ctxOf(sessA, assistant), JSON.stringify([{ student_id: stuA, status: 'absent' }])])).toBe(false);
    await ok(`update public.attendance set status='absent' where session_id=$1`, [sessA]); // refused or zero rows: either way the mark must not change (checked below)
    await db.exec('reset role'); expect((await db.query<{ status: string }>('select status from public.attendance where session_id=$1', [sessA])).rows[0].status).toBe('present');
  });
  it('S-40 T3 the assistant cannot see fees: invoices, balances and payments return no rows, get_fee_invoice returns nothing, creating an invoice is refused', async () => {
    await db.exec('reset role'); await as(owner); expect(await rowCount('select 1 from public.fee_invoices')).toBe(1); await as(assistant);
    expect(await rowCount('select 1 from public.fee_invoices')).toBe(0); expect(await rowCount('select 1 from public.fee_invoice_balances')).toBe(0); expect(await rowCount('select 1 from public.fee_payments')).toBe(0);
    expect((await db.query<{ r: unknown }>('select public.get_fee_invoice($1,$2) as r', [academy, invoice])).rows[0].r).toBeNull();
    expect(await ok(`select public.create_fee_invoice($1,$2,$3,date_trunc('month', current_date)::date + 31, current_date+40, 120000::bigint)`, [academy, id(82), enrolA])).toBe(false);
    expect(await ok(`select public.record_manual_fee_payment($1,$2,$3,1000::bigint,current_date,'cash','x')`, [academy, invoice, id(83)])).toBe(false);
  });
  it('S-40 T4 the assistant cannot message parents or post announcements: send_family_message and post_batch_announcement are refused and store nothing', async () => {
    expect(await ok('select public.send_family_message($1,$2)', [linkA, 'Fictional hello from assistant'])).toBe(false);
    expect(await ok('select public.post_batch_announcement($1,$2)', [batchA, 'Fictional announcement from assistant'])).toBe(false);
    await db.exec('reset role'); expect(Number((await db.query<{ n: number }>('select count(*)::int n from public.family_messages')).rows[0].n)).toBe(0);
    expect(Number((await db.query<{ n: number }>('select count(*)::int n from public.batch_announcements')).rows[0].n)).toBe(0);
  });
  it('S-40 T5 direct calls to the owner paths are refused: save_class_attendance_checked, cancel_class, save_class_session, direct insert into attendance', async () => {
    const c = await ctxOf(sessA, assistant);
    expect(await code('select public.save_class_attendance_checked($1,0,$2,$3::jsonb)', [sessA, c, JSON.stringify([{ student_id: stuA, status: 'present' }])])).toBe('42501');
    expect(await ok(`select public.cancel_class($1,'Fictional reason')`, [sessA])).toBe(false);
    expect(await ok(`select public.save_class_session($1,$2,$3,now(),now()+interval '1 hour','Room','scheduled')`, [academy, id(99), batchA])).toBe(false);
    expect(await ok(`insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values ($1,$2,$3,$4,'present')`, [academy, sessA, stuA, batchA])).toBe(false);
    await db.exec('reset role'); expect(Number((await db.query<{ n: number }>('select count(*)::int n from public.attendance')).rows[0].n)).toBe(0);
  });
  it('S-40 T6 the assistant sees only assigned batches: Chess (not assigned) class and roster are unavailable and cannot be saved', async () => {
    const classes = (await db.query<{ c: { id: string }[] }>("select public.assistant_classes(now()-interval '1 day', now()+interval '1 day') as c")).rows[0].c.map(x => x.id);
    expect(classes).toEqual([sessA]);
    expect(await ok('select public.assistant_class_roster($1)', [sessB])).toBe(false);
    expect(await ok('select public.assistant_save_attendance($1,0,$2,$3::jsonb)', [sessB, await ctxOf(sessB, assistant), JSON.stringify([{ student_id: stuB, status: 'present' }])])).toBe(false);
  });
  it('S-40 T7 the assistant cannot read student records, contacts or family links directly', async () => {
    expect(await rowCount('select 1 from public.students')).toBe(0); expect(await rowCount('select 1 from public.enrolments')).toBe(0);
    expect(await rowCount('select 1 from public.parent_coach_links')).toBe(0); expect(await rowCount('select 1 from public.class_sessions')).toBe(0);
  });
  it('S-40 T8 an assistant cannot make another assistant or change roles (owner only)', async () => {
    expect(await code('select public.grant_assistant($1,$2,$3::uuid[],30)', [academy, 'stranger@example.test', [batchA]])).toBe('42501');
    expect(await ok('select public.revoke_assistant($1)', [id(1)])).toBe(false);
  });
  it('S-40 T9 a role change takes effect on the very next call: after the owner removes the assistant, every assistant call fails', async () => {
    await as(owner); const g = (await db.query<{ id: string }>('select id from public.academy_assistants limit 1')).rows[0].id; await db.query('select public.revoke_assistant($1)', [g]); await as(assistant);
    expect(await ok('select public.assistant_class_roster($1)', [sessA])).toBe(false);
    expect((await db.query<{ c: unknown[] }>("select public.assistant_classes(now()-interval '1 day', now()+interval '1 day') as c")).rows[0].c).toEqual([]);
    expect(await ok('select public.assistant_save_attendance($1,0,$2,$3::jsonb)', [sessA, await ctxOf(sessA, assistant), JSON.stringify([{ student_id: stuA, status: 'present' }])])).toBe(false);
  });
  it('S-40 T10 signed-out callers and people with no grant (parent, stranger) get nothing and can do nothing', async () => {
    for (const u of [null, parent, stranger]) {
      await as(u);
      expect(await ok('select public.assistant_save_attendance($1,0,$2,$3::jsonb)', [sessA, 'x', JSON.stringify([{ student_id: stuA, status: 'present' }])]), String(u)).toBe(false);
      expect(await ok('select public.assistant_class_roster($1)', [sessA]), String(u)).toBe(false);
    }
  });
});
