// Pause / Resume enrolment (V3 3.2-F5), candidate 202612020010, on a disposable in-memory Postgres (PGlite). Never touches a hosted database.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { supabaseDatabase } from './support/supabaseDatabase';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, assistant, parent, academy, foreign, batchA, batchB, stu1, stu2, stuArch, stuF, sess] = [1, 2, 3, 4, 11, 12, 31, 32, 21, 22, 23, 24, 51].map(id);
const cand = (name: string) => readFileSync(new URL(`../supabase/candidates/${name}`, import.meta.url), 'utf8');
let db: PGlite;
const asUser = (user: string | null) => db.exec(`reset role; ${user ? `set request.jwt.claim.sub='${user}'; set role authenticated;` : "set request.jwt.claim.sub=''; set role anon;"}`);
async function rejected(sql: string, params: unknown[], code?: string) {
  await db.exec('savepoint expected_error');
  try { await (code ? expect(db.query(sql, params)).rejects.toMatchObject({ code }) : expect(db.query(sql, params)).rejects.toBeTruthy()); }
  finally { await db.exec('rollback to savepoint expected_error; release savepoint expected_error'); }
}
const day = async (offset: number) => (await db.query<{ d: string }>("select to_char((now() at time zone a.timezone)::date + $1::int,'YYYY-MM-DD') as d from public.academies a where a.id=$2", [offset, academy])).rows[0].d;
const pause = (student: string, batch: string, from: string | null, until: string | null) => db.query<{ p: string }>('select public.pause_enrolment($1,$2,$3::date,$4::date) as p', [student, batch, from, until]);
const resume = (student: string, batch: string) => db.query<{ r: boolean }>('select public.resume_enrolment($1,$2) as r', [student, batch]);
const enrolmentOf = async (student: string, batch: string) => (await db.query<{ id: string }>('select id from public.enrolments where student_id=$1 and batch_id=$2', [student, batch])).rows[0].id;
const pausedOn = async (student: string, d: string, batch = batchA) => { const who = await enrolmentOf(student, batch); await db.exec('reset role'); const r = (await db.query<{ p: boolean }>('select coach_private.enrolment_paused_on($1,$2::date) as p', [who, d])).rows[0].p; await asUser(owner); return r; };
const ctxOf = async () => (await db.query<{ c: string }>("select batch_id::text||'|'||to_char(starts_at at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"')||'|'||to_char(ends_at at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"')||'|'||status as c from public.class_sessions where id=$1", [sess])).rows[0].c;
const saveAtt = async (marks: object[]) => db.query('select public.save_class_attendance_checked($1,0,$2,$3::jsonb)', [sess, await ctxOf(), JSON.stringify(marks)]);
const mark = (s: string, status = 'present') => ({ student_id: s, status });
const rows = async (sql: string, p: unknown[] = []) => (await db.query(sql, p)).rows as Record<string, unknown>[];
const refusesSave = async (marks: object[]) => { await db.exec('savepoint s'); await expect(saveAtt(marks)).rejects.toBeTruthy(); await db.exec('rollback to savepoint s'); };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611290034_coach_plus_p5.sql', '202611300079_staff_assistant_attendance.sql', '202611300081_assistant_first_marks_only.sql', '202612020010_enrolment_pause_resume.sql']) await db.exec(cand(f));
  await db.exec(cand('202612020010_enrolment_pause_resume.sql')); // safe to run twice
}, 60_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'owner@example.test',now(),false),($2,'other@example.test',now(),false),($3,'assistant@example.test',now(),false),($4,'parent@example.test',now(),false)`, [owner, other, assistant, parent]);
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3),($4,$5,$6)', [academy, owner, 'Fictional A', foreign, other, 'Fictional B']);
  await db.query('insert into public.batches(id,academy_id,name,monthly_fee_paise) values($1,$2,$3,100000),($4,$2,$5,0)', [batchA, academy, 'Art Basics', batchB, 'Chess']);
  await db.query("insert into public.students(id,academy_id,name,age_years,archived_at) values($1,$2,'Tara',9,null),($3,$2,'Ravi',10,null),($4,$2,'Old Kid',8,now()),($5,$6,'Fx',7,null)", [stu1, academy, stu2, stuArch, stuF, foreign]);
  await db.query('insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,current_date-60),($1,$4,$3,current_date-60),($1,$5,$3,current_date-60)', [academy, stu1, batchA, stu2, stuArch]);
  // Use local noon on the academy's current day. A now()-1h fixture crosses into yesterday
  // when CI runs just after local midnight, making "pause from today" assertions time-dependent.
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at)
    select $1,$2,$3,
      ((now() at time zone a.timezone)::date + time '12:00') at time zone a.timezone,
      ((now() at time zone a.timezone)::date + time '13:00') at time zone a.timezone
    from public.academies a where a.id=$2`, [sess, academy, batchA]);
  await asUser(owner);
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

describe('PA-DB pause and resume rules', () => {
  it('PA-DB-01 the owner pauses from today with no end: paused from today onward, not before', async () => {
    const today = await day(0); await pause(stu1, batchA, today, null);
    expect(await pausedOn(stu1, today)).toBe(true); expect(await pausedOn(stu1, await day(200))).toBe(true); expect(await pausedOn(stu1, await day(-1))).toBe(false);
    expect(await pausedOn(stu2, today)).toBe(false);
  });
  it('PA-DB-02 a null start means today; a bounded pause ends on its last day', async () => {
    await pause(stu1, batchA, null, await day(5));
    expect(await pausedOn(stu1, await day(0))).toBe(true); expect(await pausedOn(stu1, await day(5))).toBe(true); expect(await pausedOn(stu1, await day(6))).toBe(false);
  });
  it('PA-DB-03 resume on the day the pause began cancels it and keeps the row (nothing deleted)', async () => {
    await pause(stu1, batchA, await day(0), null); await resume(stu1, batchA);
    expect(await pausedOn(stu1, await day(0))).toBe(false); await db.exec('reset role');
    expect(await rows('select cancelled_at is not null as c from public.enrolment_pauses')).toEqual([{ c: true }]);
  });
  it('PA-DB-04 resume after earlier paused days ends the pause yesterday: past days stay paused', async () => {
    await db.exec('reset role'); const e = await enrolmentOf(stu1, batchA);
    await db.query('insert into public.enrolment_pauses(academy_id,enrolment_id,paused_from,created_by) values($1,$2,$3::date,$4)', [academy, e, await day(-3), owner]);
    await asUser(owner); await resume(stu1, batchA);
    expect(await pausedOn(stu1, await day(-2))).toBe(true); expect(await pausedOn(stu1, await day(0))).toBe(false); expect(await pausedOn(stu1, await day(9))).toBe(false);
  });
  it('PA-DB-05 resume with nothing paused is refused (22023)', async () => { await rejected('select public.resume_enrolment($1,$2)', [stu1, batchA], '22023'); });
  it('PA-DB-06 resume cancels a pause that starts in the future', async () => {
    await pause(stu1, batchA, await day(10), null); await resume(stu1, batchA); expect(await pausedOn(stu1, await day(11))).toBe(false);
  });
  it('PA-DB-07 overlapping pauses are refused; separate ones are allowed', async () => {
    await pause(stu1, batchA, await day(2), await day(6));
    for (const [f, u] of [[await day(0), await day(2)], [await day(5), await day(9)], [await day(3), await day(4)], [await day(0), null]] as const) await rejected('select public.pause_enrolment($1,$2,$3::date,$4::date)', [stu1, batchA, f, u], '22023');
    await pause(stu1, batchA, await day(7), await day(8)); await pause(stu1, batchA, await day(0), await day(1));
    expect(await pausedOn(stu1, await day(7))).toBe(true);
  });
  it('PA-DB-08 bad dates are refused: past start, end before start, more than a year', async () => {
    for (const [f, u] of [[await day(-1), null], [await day(3), await day(2)], [await day(0), await day(400)], [await day(400), null]] as const) await rejected('select public.pause_enrolment($1,$2,$3::date,$4::date)', [stu1, batchA, f, u], '22023');
  });
  it('PA-DB-09 an archived student, a student not in the batch, and an ended enrolment are refused', async () => {
    await rejected('select public.pause_enrolment($1,$2,null,null)', [stuArch, batchA], '22023');
    await rejected('select public.pause_enrolment($1,$2,null,null)', [stu1, batchB], '22023');
    await db.exec('reset role'); await db.query('update public.enrolments set ends_on=current_date-1 where student_id=$1', [stu2]); await asUser(owner);
    await rejected('select public.pause_enrolment($1,$2,null,null)', [stu2, batchA], '22023');
  });
  it('PA-DB-10 attendance already recorded for today blocks a pause starting today; a later start is allowed', async () => {
    await saveAtt([mark(stu1), mark(stu2)]);
    await rejected('select public.pause_enrolment($1,$2,$3::date,null)', [stu1, batchA, await day(0)], '22023');
    await pause(stu1, batchA, await day(1), null);
    expect(await pausedOn(stu1, await day(1))).toBe(true);
  });
});

const minutesIntoLocalDay = (() => { const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).split(':').map(Number); return h * 60 + m; })();
// A class that has just ended today needs at least a few minutes of local day to exist; the skip is visible, never silent.
describe.skipIf(minutesIntoLocalDay < 5)('PA-DB review fix: ended class with no marks (skipped in the first 5 minutes of the local day)', () => {
  const endedToday = async (sid: string) => db.query("insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) select $1,$2,$3,greatest(date_trunc('day', now() at time zone a.timezone) at time zone a.timezone, now()-interval '30 minutes'),now()-interval '1 minute' from public.academies a where a.id=$2", [sid, academy, batchA]);
  it('PA-DB-24 a pause starting today is refused while a class that already ended today has no mark for the child; marking it first changes the reason, a later start is allowed', async () => {
    await db.exec('reset role'); await db.query("update public.enrolments set created_at=now()-interval '2 days'"); await endedToday(id(61)); await asUser(owner);
    await rejected('select public.pause_enrolment($1,$2,$3::date,null)', [stu1, batchA, await day(0)], '22023');
    await pause(stu1, batchA, await day(1), null); // a later start is fine
    await db.exec('reset role'); await db.query("insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values($1,$2,$3,$4,'present')", [academy, id(61), stu1, batchA]); await asUser(owner);
    await rejected('select public.pause_enrolment($1,$2,$3::date,null)', [stu1, batchA, await day(0)], '22023'); // now refused for the other reason (attendance recorded today)
  });
  it('PA-DB-25 a child enrolled after the class ended is not blocked by it (they could never be marked)', async () => {
    await db.exec('reset role'); await db.query("update public.enrolments set created_at=now()-interval '2 days'"); await endedToday(id(62));
    await db.query("insert into public.students(id,academy_id,name,age_years) values($1,$2,'Newcomer',7)", [id(25), academy]);
    await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) select $1,$2,$3,(now() at time zone a.timezone)::date from public.academies a where a.id=$1", [academy, id(25), batchA]); await asUser(owner);
    await pause(id(25), batchA, await day(0), null); expect(await pausedOn(id(25), await day(0))).toBe(true);
  });
});

describe('PA-DB permissions', () => {
  it.each([['other academy owner', other], ['parent', parent], ['assistant', assistant]])('PA-DB-11 %s cannot pause or resume', async (_n, u) => {
    await asUser(u); await rejected('select public.pause_enrolment($1,$2,null,null)', [stu1, batchA], '42501'); await rejected('select public.resume_enrolment($1,$2)', [stu1, batchA], '42501');
  });
  it('PA-DB-12 anon cannot execute either function', async () => {
    await asUser(null); await rejected('select public.pause_enrolment($1,$2,null,null)', [stu1, batchA]); await rejected('select public.resume_enrolment($1,$2)', [stu1, batchA]);
  });
  it('PA-DB-13 a foreign student id is refused as unavailable', async () => { await rejected('select public.pause_enrolment($1,$2,null,null)', [stuF, batchA], '42501'); });
  it('PA-DB-14 direct writes by a signed-in user are refused; the owner reads, others and assistants read nothing', async () => {
    await pause(stu1, batchA, null, null);
    await rejected('insert into public.enrolment_pauses(academy_id,enrolment_id,paused_from) values($1,$2,current_date)', [academy, await enrolmentOf(stu2, batchA)]);
    await rejected('update public.enrolment_pauses set cancelled_at=now()', []);
    expect(await rows('select id from public.enrolment_pauses')).toHaveLength(1);
    for (const u of [other, assistant, parent]) { await asUser(u); expect(await rows('select id from public.enrolment_pauses')).toHaveLength(0); }
  });
});

describe('PA-DB attendance and fees reads', () => {
  it('PA-DB-15 nothing paused: attendance for every enrolled child saves exactly as before', async () => { await saveAtt([mark(stu1), mark(stu2)]); expect(await rows('select 1 from public.attendance')).toHaveLength(2); });
  it('PA-DB-16 a paused child is not on the roster: marking everyone is refused, marking the rest saves', async () => {
    await pause(stu1, batchA, await day(0), null);
    await refusesSave([mark(stu1), mark(stu2)]);
    await saveAtt([mark(stu2)]); expect(await rows('select student_id from public.attendance')).toEqual([{ student_id: stu2 }]);
  });
  it('PA-DB-17 after Resume the child is back and must be marked', async () => {
    await pause(stu1, batchA, await day(0), null); await resume(stu1, batchA);
    await refusesSave([mark(stu2)]); await saveAtt([mark(stu1), mark(stu2)]);
  });
  it('PA-DB-18 the direct save_attendance refuses a paused child', async () => {
    await pause(stu1, batchA, await day(0), null); await db.exec('reset role');
    await rejected('select public.save_attendance($1,$2::jsonb)', [sess, JSON.stringify([mark(stu1)])]);
  });
  it('PA-DB-19 assistant roster and save skip a paused child (nothing paused: both children listed)', async () => {
    const ctx = await ctxOf();
    await db.query('select public.grant_assistant($1,$2,$3::uuid[],30)', [academy, 'assistant@example.test', [batchA]]);
    await asUser(assistant); const before = (await db.query<{ r: { students: unknown[] } }>('select public.assistant_class_roster($1) as r', [sess])).rows[0].r.students; expect(before).toHaveLength(2);
    await asUser(owner); await pause(stu1, batchA, await day(0), null); await asUser(assistant);
    const after = (await db.query<{ r: { students: { id: string }[] } }>('select public.assistant_class_roster($1) as r', [sess])).rows[0].r.students; expect(after.map(s => s.id)).toEqual([stu2]);
    await rejected('select public.assistant_save_attendance($1,0,$2,$3::jsonb)', [sess, ctx, JSON.stringify([mark(stu1), mark(stu2)])]);
    await db.query('select public.assistant_save_attendance($1,0,$2,$3::jsonb)', [sess, ctx, JSON.stringify([mark(stu2)])]);
  });
  const monthStart = async (add: number) => (await db.query<{ d: string }>("select to_char(date_trunc('month',(now() at time zone a.timezone)::date)+($1::int||' month')::interval,'YYYY-MM-DD') as d from public.academies a where a.id=$2", [add, academy])).rows[0].d;
  const invoice = async (n: number, student: string, month: string) => db.query('select public.create_fee_invoice($1,$2,$3,$4::date,$4::date,100000)', [academy, id(900 + n), await enrolmentOf(student, batchA), month]);
  it('PA-DB-20 nothing paused: a monthly invoice is created as before', async () => { await invoice(1, stu1, await monthStart(1)); expect(await rows('select 1 from public.fee_invoices')).toHaveLength(1); });
  it('PA-DB-21 a month paused for every day gets no invoice (22023); other children still do', async () => {
    const next = await monthStart(1); await pause(stu1, batchA, await day(0), null);
    await rejected('select public.create_fee_invoice($1,$2,$3,$4::date,$4::date,100000)', [academy, id(901), await enrolmentOf(stu1, batchA), next], '22023');
    await invoice(2, stu2, next); expect(await rows('select 1 from public.fee_invoices')).toHaveLength(1);
  });
  it('PA-DB-22 a pause that covers only part of the month still bills it', async () => {
    const next = await monthStart(1); const end = (await db.query<{ d: string }>("select to_char($1::date+9,'YYYY-MM-DD') as d", [next])).rows[0].d;
    await pause(stu1, batchA, await day(0), end); await invoice(3, stu1, next); expect(await rows('select 1 from public.fee_invoices')).toHaveLength(1);
  });
  it('PA-DB-23 after Resume the month can be invoiced again', async () => {
    const next = await monthStart(1); await pause(stu1, batchA, await day(0), null); await resume(stu1, batchA); await invoice(4, stu1, next); expect(await rows('select 1 from public.fee_invoices')).toHaveLength(1);
  });
});
