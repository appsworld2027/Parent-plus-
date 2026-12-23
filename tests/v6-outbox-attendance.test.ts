// Attendance from the outbox: the server's checked functions decide. A lost answer is recognised by reading back; somebody else's marks are never written over.
import { expect, it, vi } from 'vitest';
import { attendanceItem, createAttendanceSender, type AttendanceIO } from '../src/v6/outbox/attendance';
import type { ClassSession, Marks } from '../src/classes/model';

const session: ClassSession = { id: 's1', batch_id: 'b1', starts_at: '2026-12-21T10:30:00Z', ends_at: '2026-12-21T11:30:00Z', room: 'Neha’s home', status: 'scheduled', attendance_revision: 0, instructor: 'Neha' };
const no = (code: string) => Object.assign(new Error('x'), { code }), stale = () => no('40001');
/** As strict as the real functions (tests/v6-outbox-attendance-database.test.ts). */
function server(marks: Marks = {}, revision = 0) {
  const s = { marks: { ...marks }, revision }, calls: string[] = [];
  const io: AttendanceIO = {
    first: async (c, want) => { calls.push(`first@${c.attendance_revision}`); if (c.attendance_revision !== s.revision) throw stale(); if (s.revision && (JSON.stringify(Object.entries(s.marks).sort()) === JSON.stringify(Object.entries(want).sort()) || Object.entries(want).some(([k, m]) => s.marks[k] && s.marks[k] !== m))) throw no('22023'); s.marks = { ...s.marks, ...want }; return ++s.revision; },
    correct: async (c, changes, reason) => { calls.push(`correct@${c.attendance_revision}:${reason}`); if (c.attendance_revision !== s.revision) throw stale(); if (!changes.length || changes.some(x => !s.marks[x.student_id] || s.marks[x.student_id] === x.status)) throw no('22023'); for (const x of changes) s.marks[x.student_id] = x.status as Marks[string]; return ++s.revision; },
    read: async () => ({ session: { ...session, attendance_revision: s.revision }, marks: { ...s.marks } }),
  };
  return { s, calls, io, send: createAttendanceSender(io) };
}
const item = (want: Marks, more: { reason?: string; revision?: number; before?: Marks[] } = {}) => ({ ...attendanceItem({ owner: 'u1', academy: 'a1', session: { ...session, attendance_revision: more.revision ?? 0 }, want, reason: more.reason, note: 'own change' }), id: 'i', at: 0, tried: false, before: (more.before ?? []).map(w => ({ session, want: w, note: '' })) });

it('keeps ids and marks only: no name, no place', () => { const kept = JSON.stringify(attendanceItem({ owner: 'u1', academy: 'a1', session, want: { k1: 'present' }, note: '' })); expect(kept).not.toMatch(/Neha|home|instructor/); expect(kept).toContain('k1'); });
it('a first save, and a correction with its reason', async () => {
  const a = server(); await a.send(item({ k1: 'present', k2: 'absent' })); expect(a.s.marks).toEqual({ k1: 'present', k2: 'absent' }); expect(a.calls).toEqual(['first@0']);
  await a.send(item({ k2: 'present' }, { reason: 'Came late', revision: 1 })); expect(a.s.marks).toEqual({ k1: 'present', k2: 'present' }); expect(a.calls[1]).toBe('correct@1:Came late');
});
it('an answer lost on the way: the marks are there, so it counts as saved and is not written again', async () => { const a = server({ k1: 'present' }, 1); await a.send(item({ k1: 'present' })); expect(a.calls).toEqual(['first@0']); expect(a.s.revision).toBe(1); });
it('our own earlier version arrived without us knowing: the newer one is saved over it', async () => {
  const a = server({ k1: 'present', k2: 'present' }, 1); await a.send(item({ k1: 'present', k2: 'absent' }, { before: [{ k1: 'present', k2: 'present' }] })); expect(a.s.marks.k2).toBe('absent'); expect(a.calls).toEqual(['first@0', 'correct@1:own change']);
});
it('our own earlier correction arrived: only what still differs is corrected', async () => {
  const a = server({ k1: 'absent', k2: 'present' }, 2); await a.send(item({ k1: 'present' }, { reason: 'Mistake', revision: 1, before: [{ k1: 'absent' }] })); expect(a.s.marks).toEqual({ k1: 'present', k2: 'present' }); expect(a.calls).toEqual(['correct@2:Mistake']);
});
it('somebody else saved other marks meanwhile: refused, and theirs stay', async () => { const a = server({ k1: 'absent' }, 1); await expect(a.send(item({ k1: 'present' }))).rejects.toMatchObject({ code: '40001' }); expect(a.s.marks).toEqual({ k1: 'absent' }); expect(a.calls).toHaveLength(1); });
it('a class moved, cancelled or taken away is refused as the server says, also when it cannot be read any more', async () => {
  const a = server(); a.io.first = async () => { throw Object.assign(new Error('x'), { code: '42501' }); }; await expect(a.send(item({ k1: 'present' }))).rejects.toMatchObject({ code: '42501' });
  a.io.read = async () => { throw Object.assign(new Error('x'), { code: 'PGRST116' }); }; await expect(a.send(item({ k1: 'present' }))).rejects.toMatchObject({ code: '42501' });
});
it('the connection goes while reading back: it stays waiting, it is not called refused', async () => { const a = server({ k1: 'absent' }, 1); a.io.read = async () => { throw new Error('Failed to fetch'); }; const e = await a.send(item({ k1: 'present' })).catch((x: unknown) => x); expect((e as { code?: unknown }).code).toBeUndefined(); });
it('no connection at all: nothing is read back', async () => { const a = server(), read = vi.spyOn(a.io, 'read'); a.io.first = async () => { throw new Error('Failed to fetch'); }; await expect(a.send(item({ k1: 'present' }))).rejects.toThrow('Failed to fetch'); expect(read).not.toHaveBeenCalled(); });
