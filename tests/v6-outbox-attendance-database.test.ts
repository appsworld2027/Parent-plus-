// The outbox's attendance rules against the real functions (staff candidate 202612070600, the newest) on a disposable in-memory database. Fictional data only.
// A pretend server is as kind as its author: the real one never changes a saved mark without a reason, and refuses a correction that changes nothing.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { fingerprint, type ClassSession, type Marks } from '../src/classes/model';
import { attendanceItem, createAttendanceSender, type AttendanceIO } from '../src/v6/outbox/attendance';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`, [owner, academy, batch, one, two, three, late, klass] = [1, 11, 31, 21, 22, 23, 24, 51].map(id);
let db: PGlite, session: ClassSession;
const as = () => db.exec(`reset role; set request.jwt.claim.sub='${owner}'; set role authenticated;`);
/** One call as the app makes it: alone in its transaction, an error with the database's own code. */
const call = async (sql: string, args: unknown[]) => { await as(); await db.exec('savepoint s'); try { const r = await db.query<{ r: number }>(sql, args); await db.exec('release savepoint s'); return r.rows[0].r; } catch (e) { await db.exec('rollback to savepoint s'); throw e; } };
const list = (m: Marks) => JSON.stringify(Object.entries(m).map(([student_id, status]) => ({ student_id, status })));
const read = async () => { await db.exec('reset role'); const s = (await db.query<{ r: number }>('select attendance_revision r from public.class_sessions where id=$1', [klass])).rows[0].r, rows = (await db.query<{ student_id: string; status: string }>('select student_id, status from public.attendance where session_id=$1', [klass])).rows; return { session: { ...session, attendance_revision: s }, marks: Object.fromEntries(rows.map(r => [r.student_id, r.status])) as Marks }; };
const io: AttendanceIO = {
  first: (s, m) => call('select public.save_class_attendance_checked($1,$2,$3,$4::jsonb) r', [s.id, s.attendance_revision, fingerprint(s), list(m)]),
  correct: (s, c, why) => call('select public.correct_class_attendance($1,$2,$3::jsonb,$4) r', [s.id, s.attendance_revision, JSON.stringify(c), why]), read,
};
const NOTE = 'Changed on the phone before it was saved', send = createAttendanceSender(io);
const item = (want: Marks, more: { reason?: string; revision?: number; before?: Marks[] } = {}) => ({ ...attendanceItem({ owner, academy, session: { ...session, attendance_revision: more.revision ?? 0 }, want, reason: more.reason, note: NOTE }), id: 'i', at: 0, tried: false, before: (more.before ?? []).map(w => ({ session, want: w, note: NOTE })) });
const all = (a: string, b: string, c: string) => ({ [one]: a, [two]: b, [three]: c }) as Marks;

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611280030_web_push', '202611290034_coach_plus_p5', '202611290034_teaching_path',
    '202611290040_coach_page', '202611290050_security_hardening', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent',
    '202612020010_enrolment_pause_resume', '202612051320_announcement_delivery', '202612051510_staff_roles_matrix', '202612051810_attendance_no_double_save', '202612051850_announcement_preview_once', '202612051860_announcement_send_rate_limit',
    '202612061900_announcement_post_fails_closed', '202612062300_attendance_class_day_guard', '202612070320_staff_coach_read', '202612070600_staff_coach_attendance_writes']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role'); await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [owner, 'o@example.test']);
  await db.query(`insert into public.academies(id,owner_id,name,timezone) values ($1,$2,'Fictional A','Asia/Kolkata')`, [academy, owner]); await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Fictional Clay',0)`, [batch, academy]);
  for (const [k, n] of [[one, 'Tara'], [two, 'Ravi'], [three, 'Om'], [late, 'Zoya']]) await db.query('insert into public.students(id,academy_id,name) values ($1,$2,$3)', [k, academy, `Fictional ${n}`]);
  for (const k of [one, two, three]) await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01')`, [academy, k, batch]);
  const from = new Date(Math.floor(Date.now() / 1000) * 1000 - 60_000).toISOString(), to = new Date(Date.parse(from) + 3_600_000).toISOString(); await as(); await db.query(`select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,'Room 1','scheduled')`, [academy, klass, batch, from, to]);
  session = { id: klass, batch_id: batch, starts_at: from, ends_at: to, room: '', status: 'scheduled', attendance_revision: 0 };
}, 120_000);
beforeEach(async () => { await db.exec('reset role; begin'); }); afterEach(async () => { await db.exec('rollback; reset role'); }); afterAll(async () => { await db?.close(); });

it('a first save, and a correction', async () => { await send(item(all('present', 'present', 'absent'))); await send(item({ [three]: 'present' }, { reason: 'Came late', revision: 1 })); expect((await read()).marks).toEqual(all('present', 'present', 'present')); });
it('a correction that puts one child back and changes another sends only the real change', async () => { await send(item(all('present', 'present', 'absent'))); await send(item({ [one]: 'present', [two]: 'absent' }, { reason: 'Mistake', revision: 1 })); expect(await read()).toMatchObject({ session: { attendance_revision: 2 }, marks: all('present', 'absent', 'absent') }); });
it('a correction with nothing left to change is done, not refused', async () => { await send(item(all('present', 'present', 'absent'))); await send(item({ [one]: 'present' }, { reason: 'Mistake', revision: 1 })); expect((await read()).session.attendance_revision).toBe(1); });
it('a first save arrived and its answer was lost: the newer register goes through, as the coach’s own correction', async () => {
  const w1 = all('present', 'present', 'present'); await io.first(session, w1); await send(item(all('present', 'absent', 'present'), { before: [w1] })); expect((await read()).marks).toEqual(all('present', 'absent', 'present'));
  await db.exec('reset role'); expect((await db.query<{ reason: string }>('select reason from public.attendance_history where session_id=$1 and student_id=$2 order by version desc limit 1', [klass, two])).rows[0].reason).toBe(NOTE);
});
it('a child joined after the first save: the change goes with its reason, then the whole register', async () => {
  await send(item(all('present', 'present', 'absent'))); await db.exec('reset role'); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01')`, [academy, late, batch]);
  await send(item({ ...all('present', 'absent', 'absent'), [late]: 'present' }, { reason: 'Mistake', revision: 1 })); expect((await read()).marks).toEqual({ ...all('present', 'absent', 'absent'), [late]: 'present' });
});
it('somebody else saved or corrected meanwhile: refused, and theirs stay', async () => {
  const w1 = all('present', 'present', 'present'); await io.first(session, all('absent', 'present', 'present')); await expect(send(item(w1))).rejects.toMatchObject({ code: expect.stringMatching(/40001|P0409/) });
  await expect(send(item({ [one]: 'present' }, { reason: 'Mistake', revision: 0 }))).rejects.toMatchObject({ code: '40001' }); expect((await read()).marks[one]).toBe('absent');
});
