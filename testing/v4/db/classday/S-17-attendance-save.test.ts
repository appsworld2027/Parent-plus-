// S-17 Attendance save rules on a DISPOSABLE in-memory Postgres (PGlite). Never touches a hosted project. Fictional data only.
// Oracle: 05-scenarios.md S-17 (nobody pre-marked; unmarked/roster change refuses the save; a saved class cannot be saved twice; corrections need a reason),
// v4 prototype views attendance / attview / correct, REQUIREMENTS X3 (safe saving), X4 (two devices), X9 (history).
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';
import { blocked } from '../../helpers';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, rival, academy, rivalAcademy, batch, session] = [1, 2, 11, 12, 31, 51].map(id);
const kids = Array.from({ length: 12 }, (_, i) => id(100 + i)); // 12 children: Fictional Child 01..12
const late = [id(200), id(201)]; // 2 children added after the class was opened
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
async function rejected(sql: string, params: unknown[], code?: string, message?: RegExp) {
  await db.exec('savepoint e');
  try {
    const p = db.query(sql, params);
    await (code ? expect(p).rejects.toMatchObject(message ? { code, message: expect.stringMatching(message) } : { code }) : expect(p).rejects.toBeTruthy());
  } finally { await db.exec('rollback to savepoint e; release savepoint e'); }
}
const CTX = () => `${batch}|2026-11-12T10:00:00.000Z|2026-11-12T11:00:00.000Z|scheduled`;
const save = (revision: number, marks: object[], who = coach) => as(who).then(() => db.query<{ r: number }>('select public.save_class_attendance_checked($1,$2,$3,$4::jsonb) as r', [session, revision, CTX(), JSON.stringify(marks)]));
const mk = (ids: string[], status = 'present') => ids.map(student_id => ({ student_id, status }));
const rows = async () => { await db.exec('reset role'); return (await db.query<{ student_id: string; status: string }>('select student_id, status from public.attendance where session_id=$1 order by student_id', [session])).rows; };
const revision = async () => { await db.exec('reset role'); return (await db.query<{ attendance_revision: number }>('select attendance_revision from public.class_sessions where id=$1', [session])).rows[0].attendance_revision; };
const enrol = async (ids: string[]) => { await db.exec('reset role'); for (const k of ids) { await db.query('insert into public.students(id,academy_id,name) values($1,$2,$3) on conflict do nothing', [k, academy, `Fictional Child ${k.slice(-3)}`]); await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,'2026-11-01')", [academy, k, batch]); } };

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611290034_coach_plus_p5.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612051810_attendance_no_double_save.sql', 'utf8'));
  await db.query('insert into auth.users(id) values($1),($2)', [coach, rival]);
}, 120_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3),($4,$5,$6)', [academy, coach, 'Fictional Studio', rivalAcademy, rival, 'Rival Studio']);
  await db.query('insert into public.batches(id,academy_id,name) values($1,$2,$3)', [batch, academy, 'Clay Saturday']);
  await enrol(kids);
  await as(coach);
  await db.query('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [academy, session, batch, '2026-11-12T10:00:00Z', '2026-11-12T11:00:00Z', 'Room 1', 'scheduled']);
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

describe('S-17 attendance save rules (database)', () => {
  it('S-17 T1 a class with 12 enrolled children starts with nobody marked and revision 0', async () => {
    expect(await rows()).toEqual([]); expect(await revision()).toBe(0);
  });
  it('S-17 T2 saving 11 of 12 (one child unmarked) is refused with "Roster changed" and stores nothing', async () => {
    await rejected('select public.save_class_attendance_checked($1,0,$2,$3::jsonb)', [session, CTX(), JSON.stringify(mk(kids.slice(0, 11)))], '40001', /Roster changed/);
    expect(await rows()).toEqual([]); expect(await revision()).toBe(0);
  });
  it('S-17 T3 saving all 12 stores 12 rows, none invented, and moves the revision to 1', async () => {
    expect((await save(0, mk(kids.slice(0, 11)).concat([{ student_id: kids[11], status: 'late' }]))).rows[0].r).toBe(1);
    const r = await rows(); expect(r).toHaveLength(12); expect(r.filter(x => x.status === 'late').map(x => x.student_id)).toEqual([kids[11]]); expect(await revision()).toBe(1);
  });
  it('S-17 T4 a saved class cannot be saved twice: a second save at the old revision 0 is refused and changes nothing', async () => {
    await save(0, mk(kids));
    await rejected('select public.save_class_attendance_checked($1,0,$2,$3::jsonb)', [session, CTX(), JSON.stringify(mk(kids, 'absent'))], '40001');
    expect((await rows()).every(x => x.status === 'present')).toBe(true); expect(await revision()).toBe(1);
  });
  it('S-17 T5 even at the right revision 1, a second save with different marks is refused (only a correction with a reason may change a saved mark)', async () => {
    await save(0, mk(kids));
    await rejected('select public.save_class_attendance_checked($1,1,$2,$3::jsonb)', [session, CTX(), JSON.stringify(mk(kids, 'absent'))]);
    expect((await rows()).every(x => x.status === 'present')).toBe(true); expect(await revision()).toBe(1);
  });
  it('S-17 T6 roster grows while marking: the stale 12-mark save is refused, then 14 marks after review are accepted', async () => {
    await enrol(late);
    await rejected('select public.save_class_attendance_checked($1,0,$2,$3::jsonb)', [session, CTX(), JSON.stringify(mk(kids))], '40001', /Roster changed/);
    expect(await rows()).toEqual([]);
    expect((await save(0, mk([...kids, ...late]))).rows[0].r).toBe(1); expect(await rows()).toHaveLength(14);
  });
  it('S-17 T7 a child leaves mid-marking: the 12-mark save including the leaver is refused; the 11 remaining are accepted', async () => {
    await db.exec('reset role'); await db.query("update public.enrolments set ends_on='2026-11-10' where student_id=$1", [kids[0]]);
    await as(coach);
    await rejected('select public.save_class_attendance_checked($1,0,$2,$3::jsonb)', [session, CTX(), JSON.stringify(mk(kids))]);
    expect(await rows()).toEqual([]);
    await save(0, mk(kids.slice(1))); expect(await rows()).toHaveLength(11);
  });
  it('S-17 T8 zero marks, an unknown status and a repeated child are refused and store nothing', async () => {
    for (const marks of [[], [{ student_id: kids[0], status: 'sick' }, ...mk(kids.slice(1))], [...mk(kids.slice(0, 11)), { student_id: kids[0], status: 'late' }]])
      await rejected('select public.save_class_attendance_checked($1,0,$2,$3::jsonb)', [session, CTX(), JSON.stringify(marks)]);
    expect(await rows()).toEqual([]); expect(await revision()).toBe(0);
  });
  it('S-17 T9 all 12 Excused is a valid save', async () => {
    await save(0, mk(kids, 'excused')); expect((await rows()).every(x => x.status === 'excused')).toBe(true);
  });
  it('S-17 T10 two devices: after device 1 saves, device 2 (still on revision 0) is refused and cannot overwrite', async () => {
    await save(0, mk(kids, 'present'));
    await rejected('select public.save_class_attendance_checked($1,0,$2,$3::jsonb)', [session, CTX(), JSON.stringify(mk(kids, 'absent'))], '40001');
    expect((await rows()).every(x => x.status === 'present')).toBe(true);
  });
  it('S-17 T11 another academy coach can neither save nor correct this class (42501) and nothing changes', async () => {
    await as(rival);
    await rejected('select public.save_class_attendance_checked($1,0,$2,$3::jsonb)', [session, CTX(), JSON.stringify(mk(kids))], '42501');
    await as(coach); await save(0, mk(kids)); await as(rival);
    await rejected('select public.correct_class_attendance($1,1,$2::jsonb,$3)', [session, JSON.stringify([{ student_id: kids[0], status: 'absent' }]), 'Fictional reason'], '42501');
    expect((await rows()).find(x => x.student_id === kids[0])!.status).toBe('present');
  });
  it('S-17 T12 correcting a saved mark needs a reason: blank or 2 characters is refused, 3 characters is accepted and the history keeps the original and the reason', async () => {
    await save(0, mk(kids)); await as(coach);
    for (const why of ['   ', 'ab']) await rejected('select public.correct_class_attendance($1,1,$2::jsonb,$3)', [session, JSON.stringify([{ student_id: kids[0], status: 'absent' }]), why], '22023');
    expect((await rows()).find(x => x.student_id === kids[0])!.status).toBe('present');
    await db.query('select public.correct_class_attendance($1,1,$2::jsonb,$3)', [session, JSON.stringify([{ student_id: kids[0], status: 'absent' }]), 'Parent called: fever']);
    expect((await rows()).find(x => x.student_id === kids[0])!.status).toBe('absent'); expect(await revision()).toBe(2);
    await db.exec('reset role');
    const h = (await db.query<{ previous_status: string | null; new_status: string; reason: string | null }>('select previous_status,new_status,reason from public.attendance_history where session_id=$1 and student_id=$2 order by version', [session, kids[0]])).rows;
    expect(h).toEqual([{ previous_status: null, new_status: 'present', reason: null }, { previous_status: 'present', new_status: 'absent', reason: 'Parent called: fever' }]);
  });
  it('S-17 T13 a correction that changes nothing, or targets a child with no saved mark, is refused', async () => {
    await save(0, mk(kids.slice(0, 11)).concat([{ student_id: kids[11], status: 'late' }])); await as(coach);
    await rejected('select public.correct_class_attendance($1,1,$2::jsonb,$3)', [session, JSON.stringify([{ student_id: kids[0], status: 'present' }]), 'Same mark again'], '22023');
    await rejected('select public.correct_class_attendance($1,1,$2::jsonb,$3)', [session, JSON.stringify([{ student_id: late[0], status: 'absent' }]), 'No saved mark'], '22023');
    expect(await revision()).toBe(1);
  });
  it('S-17 T14 a saved class cannot be saved twice: a second save with the SAME marks at the current revision is refused and the revision stays 1', async () => {
    await save(0, mk(kids));
    let second: number | null = null; await db.exec('savepoint t14');
    try { second = (await save(1, mk(kids))).rows[0].r; } catch { second = null; }
    await db.exec('rollback to savepoint t14; release savepoint t14');
    expect(second, 'the database accepted a second save of an already saved class (revision moved to 2)').toBeNull();
  });
});
