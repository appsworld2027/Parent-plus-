// Which requests make the Home of before out of date (src/v6/today/changes.ts), and the marks it is told of (marked.ts).
import { expect, it, vi } from 'vitest';
import { onWrite, tellingWrites, writeOf } from '../src/auth/writes';
import { createSeen } from '../src/v6/shell/seenStore';
import { changesHome } from '../src/v6/today/changes';
import { attendanceItem, createAttendanceSender } from '../src/v6/outbox/attendance';
import { marked } from '../src/v6/today/marked';
import type { TodayRows } from '../src/v6/today/model';

const rpc = (name: string, body = '{}') => changesHome({ name, rpc: true, body }), row = (name: string, body = '{}') => changesHome({ name, rpc: false, body });
it.each(['cancel_class', 'cancel_classes_for_day', 'move_class', 'save_class_session', 'start_class', 'save_student_profile', 'add_batch_students', 'archive_student', 'restore_student', 'v6_rename_student', 'end_enrolment', 'pause_enrolment', 'resume_enrolment', 'archive_batch', 'restore_batch', 'save_observation', 'queue_parent_feedback', 'finish_voice_draft', 'assign_voice_draft_item', 'discard_voice_note', 'create_voice_note', 'v6_save_feedback_facts', 'publish_teaching_path_versioned', 'save_course_style', 'set_class_instructor', 'a_function_nobody_knows_yet'])('%s: Home reads first', name => expect(rpc(name)).toBe(true));
it.each(['get_coach_families', 'list_message_inbox', 'class_memory', 'class_teaching', 'class_lessons', 'student_safety_flags', 'v6_child_spellings', 'my_captures', 'save_class_attendance_checked', 'end_class', 'save_class_review', 'set_activity_done', 'save_class_kit_checked', 'apply_due_fee_plans', 'collect_student_fee', 'save_coach_page_v2', 'ensure_coach_page_draft'])('%s: Home keeps what it had', name => expect(rpc(name)).toBe(false));
it('Home’s own note of a visit changes nothing; what the coach says about their teaching does', () => { expect(rpc('coach_persona_save', '{"patch":{"lastSeenAt":"2026-12-28T10:00:00.000Z"}}')).toBe(false); expect(rpc('coach_persona_save', '{"patch":{"weekFrom":"photo"}}')).toBe(true); });
it('a class written straight into its table counts; the lesson the app keeps by itself does not', () => { expect(row('batches')).toBe(true); expect(row('session_plans', '{"source_plan_id":null}')).toBe(true); expect(row('session_plans', '{"pack":"drawing"}')).toBe(false); expect(row('coach_look')).toBe(false); });
it('only changes are told, when they leave and when they are over, also when no answer came', async () => {
  expect(writeOf('https://x.supabase.co/rest/v1/students?select=id')).toBeNull(); expect(writeOf('https://x.supabase.co/auth/v1/token', 'POST')).toBeNull(); expect(writeOf('https://x.supabase.co/rest/v1/rpc/move_class', 'POST', '{}')).toEqual({ name: 'move_class', rpc: true, body: '{}' });
  const heard = vi.fn(), stop = onWrite(heard), send = tellingWrites(async () => { throw new TypeError('Failed to fetch'); }); await expect(send('https://x.supabase.co/rest/v1/rpc/move_class', { method: 'POST', body: '{}' })).rejects.toThrow(); expect(heard).toHaveBeenCalledTimes(2); stop();
});
it('out of date: no screen begins with it, a read that began before is not kept, and without a connection it is still there', async () => {
  let online = true; const seen = createSeen({ online: () => online }); await seen.read('today a', async () => 1); let answer = (_: number) => {}; const slow = seen.read('today a', () => new Promise<number>(r => { answer = r; })); seen.outdate('today '); answer(2); await slow;
  expect(seen.peek('today a')).toBeUndefined(); expect(seen.peek('today a', { outdated: true })).toBe(1); online = false; expect(await seen.read('today a', async () => 3)).toBe(1); online = true; await seen.read('today a', async () => 4); expect(seen.peek('today a')).toBe(4);
});
it('the marks of a class join those that were saved', () => {
  const r = marked({ saved: { s: { a: 'absent', b: 'present' } }, marks: { s: 2, t: 1 }, present: { s: 1 } } as unknown as TodayRows, 's', { a: 'late', c: 'absent' });
  expect(r.saved).toEqual({ s: { a: 'late', b: 'present', c: 'absent' } }); expect(r.marks).toEqual({ s: 3, t: 1 }); expect(r.present).toEqual({ s: 2 });
});
it('the Home of before hears of marks only once the server has them', async () => {
  const saved = vi.fn(), read = async () => { throw { code: '42501' }; }, item = { ...attendanceItem({ owner: 'o', academy: 'a', note: '', want: { k: 'present' }, session: { id: 's', batch_id: 'b', starts_at: '', ends_at: '', room: '', status: 'scheduled', attendance_revision: 0 } }), id: 'i', at: 0, tried: false, before: [] };
  await createAttendanceSender({ first: async () => 1, correct: async () => 1, read, saved })(item); expect(saved.mock.calls).toEqual([['a', 's', { k: 'present' }]]);
  await expect(createAttendanceSender({ first: async () => { throw { code: '42501' }; }, correct: async () => 1, read, saved })(item)).rejects.toBeTruthy(); expect(saved).toHaveBeenCalledTimes(1);
});
