// P5 candidate migration 202611290034 on a disposable in-memory Postgres (PGlite). Never touches a hosted database.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { supabaseDatabase } from './support/supabaseDatabase';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, academy, foreign, batch, batch2, student, student2, session] = [1, 2, 11, 12, 31, 32, 21, 22, 51].map(id);
let db: PGlite;
const asUser = (user = owner) => db.exec(`reset role; set request.jwt.claim.sub='${user}'; set role authenticated;`);
async function rejected(sql: string, params: unknown[], code?: string) {
  await db.exec('savepoint expected_error');
  try { await (code ? expect(db.query(sql, params)).rejects.toMatchObject({ code }) : expect(db.query(sql, params)).rejects.toBeTruthy()); }
  finally { await db.exec('rollback to savepoint expected_error; release savepoint expected_error'); }
}
const ctx = (rev = 0) => `${batch}|2026-11-12T10:00:00.000Z|2026-11-12T11:00:00.000Z|scheduled`;
const save = (revision: number, marks: object[]) => db.query<{ r: number }>('select public.save_class_attendance_checked($1,$2,$3,$4::jsonb) as r', [session, revision, ctx(), JSON.stringify(marks)]);
const status = async (s = student) => (await db.query<{ status: string }>('select status from public.attendance where session_id=$1 and student_id=$2', [session, s])).rows[0]?.status;

beforeAll(async () => {
  db = await supabaseDatabase(); // migrations 001-014, the installed ledger
  await db.exec(readFileSync(new URL('../supabase/candidates/202611290034_coach_plus_p5.sql', import.meta.url), 'utf8'));
  await db.query('insert into auth.users(id) values($1),($2),($3)', [owner, other, id(3)]);
}, 60_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3),($4,$5,$6)', [academy, owner, 'Fictional A', foreign, other, 'Fictional B']);
  await db.query('insert into public.batches(id,academy_id,name) values($1,$2,$3),($4,$2,$5)', [batch, academy, 'Class A', batch2, 'Class B']);
  await db.query('insert into public.students(id,academy_id,name) values($1,$2,$3),($4,$2,$5)', [student, academy, 'Student A', student2, 'Student B']);
  await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,'2026-11-01'),($1,$4,$3,'2026-11-01')", [academy, student, batch, student2]);
  await asUser();
  await db.query('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [academy, session, batch, '2026-11-12T10:00:00Z', '2026-11-12T11:00:00Z', 'Room 1', 'scheduled']);
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

describe('P5-1 excused status', () => {
  it('EX-DB-01 excused is accepted and stored; existing statuses still work', async () => {
    await save(0, [{ student_id: student, status: 'excused' }, { student_id: student2, status: 'late' }]);
    expect(await status()).toBe('excused'); expect(await status(student2)).toBe('late');
  });
  it('EX-DB-02 an unknown status is still refused (22023) and nothing is saved', async () => {
    await rejected('select public.save_class_attendance_checked($1,0,$2,$3::jsonb)', [session, ctx(), JSON.stringify([{ student_id: student, status: 'sick' }, { student_id: student2, status: 'present' }])], '22023');
    expect(await status()).toBeUndefined();
  });
  it('EX-DB-03 the table constraint also refuses a direct bad status', async () => {
    await db.exec('reset role');
    await rejected("insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values($1,$2,$3,$4,'sick')", [academy, session, student, batch]);
  });
});

const hist = async () => (await db.query<{ student_id: string; version: number; previous_status: string | null; new_status: string; reason: string | null }>(
  'select student_id,version,previous_status,new_status,reason from public.attendance_history where session_id=$1 order by student_id,version', [session])).rows;
const correct = (revision: number, changes: object[], reason: string) =>
  db.query<{ r: number }>('select public.correct_class_attendance($1,$2,$3::jsonb,$4) as r', [session, revision, JSON.stringify(changes), reason]);

describe('P5-2 attendance correction with reason and versioned history', () => {
  beforeEach(async () => { await save(0, [{ student_id: student, status: 'present' }, { student_id: student2, status: 'absent' }]); });
  it('HIST-01 the first save records version 1 for each child with no reason', async () => {
    expect(await hist()).toEqual([{ student_id: student, version: 1, previous_status: null, new_status: 'present', reason: null }, { student_id: student2, version: 1, previous_status: null, new_status: 'absent', reason: null }]);
  });
  it('HIST-02 a correction changes the mark, adds version 2 with the reason and bumps the revision', async () => {
    const r = (await correct(1, [{ student_id: student2, status: 'excused' }], 'Parent called: fever')).rows[0].r;
    expect(r).toBe(2); expect(await status(student2)).toBe('excused'); expect(await status()).toBe('present');
    expect((await hist()).filter(h => h.student_id === student2)).toEqual([{ student_id: student2, version: 1, previous_status: null, new_status: 'absent', reason: null }, { student_id: student2, version: 2, previous_status: 'absent', new_status: 'excused', reason: 'Parent called: fever' }]);
    expect((await db.query<{ attendance_revision: number }>('select attendance_revision from public.class_sessions where id=$1', [session])).rows[0].attendance_revision).toBe(2);
  });
  it('HIST-03 a reason of 3-300 characters is required', async () => {
    for (const reason of ['', '  ', 'ab', 'x'.repeat(301)]) await rejected('select public.correct_class_attendance($1,1,$2::jsonb,$3)', [session, JSON.stringify([{ student_id: student2, status: 'late' }]), reason], '22023');
    expect(await status(student2)).toBe('absent');
  });
  it('HIST-04 a stale revision is refused (40001) and nothing changes', async () => {
    await rejected('select public.correct_class_attendance($1,0,$2::jsonb,$3)', [session, JSON.stringify([{ student_id: student2, status: 'late' }]), 'Marked wrongly'], '40001');
    expect(await status(student2)).toBe('absent'); expect((await hist()).length).toBe(2);
  });
  it('HIST-05 another academy owner cannot correct; unknown child is refused', async () => {
    await asUser(other); await rejected('select public.correct_class_attendance($1,1,$2::jsonb,$3)', [session, JSON.stringify([{ student_id: student2, status: 'late' }]), 'Not my class'], '42501');
    await asUser(); await rejected('select public.correct_class_attendance($1,1,$2::jsonb,$3)', [session, JSON.stringify([{ student_id: id(99), status: 'late' }]), 'Unknown child'], '22023');
  });
  it('HIST-06 a correction that changes nothing, a duplicate child or an invalid status is refused', async () => {
    const go = (changes: object[]) => rejected('select public.correct_class_attendance($1,1,$2::jsonb,$3)', [session, JSON.stringify(changes), 'Checking again'], '22023');
    await go([{ student_id: student, status: 'present' }]);
    await go([{ student_id: student, status: 'late' }, { student_id: student, status: 'absent' }]);
    await go([{ student_id: student, status: 'sick' }]); await go([]);
  });
  it('HIST-07 a multi-child correction is all or nothing', async () => {
    await rejected('select public.correct_class_attendance($1,1,$2::jsonb,$3)', [session, JSON.stringify([{ student_id: student, status: 'late' }, { student_id: id(99), status: 'late' }]), 'Both wrong'], '22023');
    expect(await status()).toBe('present'); expect((await hist()).length).toBe(2);
  });
  it('HIST-08 history is readable by the owner only and never writable by clients', async () => {
    expect((await db.query('select 1 from public.attendance_history')).rows.length).toBe(2);
    await asUser(other); expect((await db.query('select 1 from public.attendance_history')).rows.length).toBe(0);
    await asUser(); await rejected("insert into public.attendance_history(academy_id,session_id,student_id,version,new_status) values($1,$2,$3,9,'present')", [academy, session, student]);
    await rejected("update public.attendance_history set reason='edited'", []); await rejected("insert into public.attendance_history(academy_id,session_id,batch_id,student_id,version,new_status) values($1,$2,$3,$4,99,'present')", [academy, session, batch, student]); await rejected('delete from public.attendance_history', []);
  });
  it('HIST-09 the older full re-save can no longer change a saved mark (reason required); unchanged re-save still works', async () => {
    await rejected('select public.save_class_attendance_checked($1,1,$2,$3::jsonb)', [session, ctx(), JSON.stringify([{ student_id: student, status: 'late' }, { student_id: student2, status: 'absent' }])], '22023');
    expect(await status()).toBe('present'); expect((await hist()).length).toBe(2);
    await save(1, [{ student_id: student, status: 'present' }, { student_id: student2, status: 'absent' }]); expect(await status()).toBe('present');
  });
  it('HIST-10 a cancelled class cannot be corrected', async () => {
    await db.exec("reset role; update public.class_sessions set status='cancelled'"); await asUser();
    await rejected('select public.correct_class_attendance($1,1,$2::jsonb,$3)', [session, JSON.stringify([{ student_id: student, status: 'late' }]), 'Late arrival'], '22023');
  });
  it('HIST-11 a mark saved before history existed gets its original recorded on first correction', async () => {
    await db.exec('reset role; alter table public.attendance disable trigger user; delete from public.attendance_history; alter table public.attendance enable trigger user;'); await asUser();
    await correct(1, [{ student_id: student, status: 'late' }], 'Arrived late');
    expect((await hist()).filter(h => h.student_id === student)).toEqual([{ student_id: student, version: 1, previous_status: null, new_status: 'present', reason: null }, { student_id: student, version: 2, previous_status: 'present', new_status: 'late', reason: 'Arrived late' }]);
  });
});

const active = async (table: string, col: string, value: string) => (await db.query<{ archived_at: string | null }>(`select archived_at from public.${table} where ${col}=$1`, [value])).rows[0].archived_at;
const as_super = (sql: string, params: unknown[] = []) => db.exec('reset role').then(() => db.query(sql, params)).then(r => asUser().then(() => r));

describe('P5-3 restore student and batch', () => {
  it('RST-DB-01 an archived student is restored and keeps enrolments and history', async () => {
    await db.query('select public.archive_student($1)', [student]); expect(await active('students', 'id', student)).not.toBeNull();
    const r = await db.query<{ n: number }>('select public.restore_student($1) as n', [student]);
    expect(await active('students', 'id', student)).toBeNull(); expect(r.rows[0].n).toBe(0);
    expect((await db.query('select 1 from public.enrolments where student_id=$1', [student])).rows.length).toBe(1);
  });
  it('RST-DB-02 restore reports how many parent connections are still active', async () => {
    await as_super("insert into public.parent_families(id,owner_id,parent_name,name) values($1,$2,'Parent','Family')", [id(61), id(3)]);
    await as_super("insert into public.family_children(id,family_id,name) values($1,$2,'Kid')", [id(71), id(61)]);
    await as_super('alter table public.parent_coach_links drop constraint parent_link_approval_required'); // test fixture only; rolled back with the transaction
    await as_super('insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id) values($1,$2,$3,$4,$5)', [academy, student, id(61), id(71), id(3)]);
    await db.query('select public.archive_student($1)', [student]);
    expect((await db.query<{ n: number }>('select public.restore_student($1) as n', [student])).rows[0].n).toBe(1);
  });
  it('RST-DB-03 restoring a student that is not archived is a quiet no-op; a foreign or unknown student is refused', async () => {
    expect((await db.query<{ n: number }>('select public.restore_student($1) as n', [student])).rows[0].n).toBe(0);
    await asUser(other); await rejected('select public.restore_student($1)', [student], '42501');
    await asUser(); await rejected('select public.restore_student($1)', [id(99)], '42501');
  });
  it('RST-DB-04 a batch can be archived and restored; archived batch cannot get new classes', async () => {
    await db.query('select public.archive_batch($1)', [batch2]); expect(await active('batches', 'id', batch2)).not.toBeNull();
    await rejected('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [academy, id(52), batch2, '2026-12-12T10:00:00Z', '2026-12-12T11:00:00Z', '', 'scheduled'], '42501');
    await db.query('select public.restore_batch($1)', [batch2]); expect(await active('batches', 'id', batch2)).toBeNull();
  });
  it('RST-DB-05 a batch with an upcoming scheduled class cannot be archived', async () => {
    await db.query('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [academy, id(53), batch2, '2099-12-12T10:00:00Z', '2099-12-12T11:00:00Z', '', 'scheduled']);
    await rejected('select public.archive_batch($1)', [batch2], '22023'); expect(await active('batches', 'id', batch2)).toBeNull();
  });
  it('RST-DB-06 restore is refused when an active batch already has the same name (23505)', async () => {
    await db.query('select public.archive_batch($1)', [batch2]);
    await as_super("insert into public.batches(id,academy_id,name) values($1,$2,'  class b ')", [id(33), academy]);
    await rejected('select public.restore_batch($1)', [batch2], '23505'); expect(await active('batches', 'id', batch2)).not.toBeNull();
  });
  it('RST-DB-07 another academy cannot archive or restore this batch', async () => {
    await asUser(other); await rejected('select public.archive_batch($1)', [batch], '42501'); await rejected('select public.restore_batch($1)', [batch], '42501');
  });
});

describe('P5-4 leave one batch with an end date', () => {
  const end = (s: string, b: string, d: string | null) => db.query('select public.end_enrolment($1,$2,$3::date)', [s, b, d]);
  const endsOn = async (s = student, b = batch) => (await db.query<{ ends_on: string | null }>("select to_char(ends_on,'YYYY-MM-DD') as ends_on from public.enrolments where student_id=$1 and batch_id=$2", [s, b])).rows[0]?.ends_on;
  beforeEach(async () => { await as_super("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,'2026-11-01')", [academy, student, batch2]); });
  it('END-DB-01 ends only the chosen batch; the other enrolment and the student stay', async () => {
    await end(student, batch, '2099-01-31'); expect(await endsOn()).toBe('2099-01-31'); expect(await endsOn(student, batch2)).toBeNull(); expect(await endsOn(student2)).toBeNull();
  });
  it('END-DB-02 an end date before the start date is refused', async () => { await rejected('select public.end_enrolment($1,$2,$3::date)', [student, batch, '2026-10-31'], '22023'); expect(await endsOn()).toBeNull(); });
  it('END-DB-03 an end date before a class the child already has a mark for is refused', async () => {
    await save(0, [{ student_id: student, status: 'present' }, { student_id: student2, status: 'present' }]);
    await rejected('select public.end_enrolment($1,$2,$3::date)', [student, batch, '2026-11-11'], '22023'); expect(await endsOn()).toBeNull();
    await end(student, batch, '2026-11-12'); expect(await endsOn()).toBe('2026-11-12');
  });
  it('END-DB-04 a future end date can be undone; a past one cannot (it would silently re-add past classes)', async () => {
    await end(student, batch, '2099-01-31'); await end(student, batch, null); expect(await endsOn()).toBeNull();
    await end(student, batch, '2026-11-20'); await rejected('select public.end_enrolment($1,$2,$3::date)', [student, batch, null], '22023'); expect(await endsOn()).toBe('2026-11-20');
  });
  it('END-DB-05 no enrolment, another academy, or a bad batch is refused', async () => {
    await rejected('select public.end_enrolment($1,$2,$3::date)', [student2, batch2, '2099-01-01'], '22023');
    await asUser(other); await rejected('select public.end_enrolment($1,$2,$3::date)', [student, batch, '2099-01-01'], '42501');
  });
  it('END-DB-06 after the end date the child is no longer expected on later classes', async () => {
    await end(student, batch, '2026-11-10');
    await db.query('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [academy, id(54), batch, '2026-11-20T10:00:00Z', '2026-11-20T11:00:00Z', '', 'scheduled']);
    const context = `${batch}|2026-11-20T10:00:00.000Z|2026-11-20T11:00:00.000Z|scheduled`, call = 'select public.save_class_attendance_checked($1,0,$2,$3::jsonb)';
    await rejected(call, [id(54), context, JSON.stringify([{ student_id: student, status: 'present' }, { student_id: student2, status: 'present' }])], '22023');
    expect((await db.query<{ r: number }>(call + ' as r', [id(54), context, JSON.stringify([{ student_id: student2, status: 'present' }])])).rows[0].r).toBe(1);
  });
});

describe('P5-5 instructor', () => {
  const instructorOf = async (table: string, key: string) => (await db.query<{ instructor: string | null }>(`select instructor from public.${table} where id=$1`, [key])).rows[0].instructor;
  it('INS-DB-01 a batch has an instructor, empty by default, up to 100 characters', async () => {
    expect(await instructorOf('batches', batch)).toBe('');
    await db.query('update public.batches set instructor=$2 where id=$1', [batch, 'Coach Meera (fictional)']); expect(await instructorOf('batches', batch)).toBe('Coach Meera (fictional)');
    await rejected('update public.batches set instructor=$2 where id=$1', [batch, 'x'.repeat(101)]);
  });
  it('INS-DB-02 a class can override the instructor; blank clears the override back to the batch', async () => {
    expect(await instructorOf('class_sessions', session)).toBeNull();
    await db.query('select public.set_class_instructor($1,$2)', [session, '  Guest Ravi  ']); expect(await instructorOf('class_sessions', session)).toBe('Guest Ravi');
    await db.query('select public.set_class_instructor($1,$2)', [session, '   ']); expect(await instructorOf('class_sessions', session)).toBeNull();
  });
  it('INS-DB-03 over-long or foreign-class instructor changes are refused', async () => {
    await rejected('select public.set_class_instructor($1,$2)', [session, 'x'.repeat(101)], '22023');
    await asUser(other); await rejected('select public.set_class_instructor($1,$2)', [session, 'Intruder'], '42501');
    await asUser(); expect(await instructorOf('class_sessions', session)).toBeNull();
  });
  it('INS-DB-04 the instructor is kept when the class is edited through the normal class save', async () => {
    await db.query('select public.set_class_instructor($1,$2)', [session, 'Guest Ravi']);
    await db.query('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [academy, session, batch, '2026-11-12T10:00:00Z', '2026-11-12T11:00:00Z', 'Room 9', 'scheduled']);
    expect(await instructorOf('class_sessions', session)).toBe('Guest Ravi');
  });
});

describe('P5-6 cancel with a reason', () => {
  const row = async () => (await db.query<{ status: string; cancel_reason: string | null }>('select status,cancel_reason from public.class_sessions where id=$1', [session])).rows[0];
  const restore = () => db.query('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [academy, session, batch, '2026-11-12T10:00:00Z', '2026-11-12T11:00:00Z', 'Room 1', 'scheduled']);
  it('CAN-DB-01 cancelling stores the status and the trimmed reason', async () => {
    await db.query('select public.cancel_class($1,$2)', [session, '  Coach unwell  ']); expect(await row()).toEqual({ status: 'cancelled', cancel_reason: 'Coach unwell' });
  });
  it('CAN-DB-02 a reason of 3-300 characters is required and nothing changes without it', async () => {
    for (const reason of ['', '  ', 'ab', 'x'.repeat(301)]) await rejected('select public.cancel_class($1,$2)', [session, reason], '22023');
    expect(await row()).toEqual({ status: 'scheduled', cancel_reason: null });
  });
  it('CAN-DB-03 restoring the class clears the reason', async () => {
    await db.query('select public.cancel_class($1,$2)', [session, 'Hall flooded']); await restore(); expect(await row()).toEqual({ status: 'scheduled', cancel_reason: null });
  });
  it('CAN-DB-04 an already cancelled class, a foreign class or an unknown class is refused', async () => {
    await db.query('select public.cancel_class($1,$2)', [session, 'Hall flooded']);
    await rejected('select public.cancel_class($1,$2)', [session, 'Again please'], '22023');
    await asUser(other); await rejected('select public.cancel_class($1,$2)', [session, 'Not mine'], '42501');
    await asUser(); await rejected('select public.cancel_class($1,$2)', [id(99), 'No such class'], '42501');
  });
  it('CAN-DB-05 a cancelled class cannot take attendance (existing rule still holds)', async () => {
    await db.query('select public.cancel_class($1,$2)', [session, 'Hall flooded']);
    await rejected('select public.save_class_attendance_checked($1,0,$2,$3::jsonb)', [session, `${batch}|2026-11-12T10:00:00.000Z|2026-11-12T11:00:00.000Z|cancelled`, JSON.stringify([{ student_id: student, status: 'present' }])]);
  });
  it('CAN-DB-06 the plain class save can no longer cancel (no reason); editing a cancelled class or restoring it still works', async () => {
    const save7 = (st: string) => db.query('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [academy, session, batch, '2026-11-12T10:00:00Z', '2026-11-12T11:00:00Z', 'Room 1', st]);
    await rejected('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [academy, session, batch, '2026-11-12T10:00:00Z', '2026-11-12T11:00:00Z', 'Room 1', 'cancelled'], '22023');
    await rejected('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [academy, id(60), batch, '2026-12-12T10:00:00Z', '2026-12-12T11:00:00Z', '', 'cancelled'], '22023');
    expect(await row()).toEqual({ status: 'scheduled', cancel_reason: null });
    await db.query('select public.cancel_class($1,$2)', [session, 'Hall flooded']); await save7('cancelled'); expect(await row()).toEqual({ status: 'cancelled', cancel_reason: 'Hall flooded' });
    await save7('scheduled'); expect(await row()).toEqual({ status: 'scheduled', cancel_reason: null });
  });
});
