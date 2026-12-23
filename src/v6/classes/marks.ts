// The marks of one class: what is saved, and what the coach has tapped since. Taps are kept on the phone per class until every child is marked,
// so leaving halfway loses nothing; the first save and a later correction use the existing checked functions.
import { useCallback, useEffect, useRef, useState } from 'react';
import { changedMarks } from '../../classes/history';
import { fingerprint, type Mark, type Marks } from '../../classes/model';
import { loadAttendance } from '../../classes/service';
import { keepAttendance, queuedAttendance, refusalOf, useKeptAttendance } from '../outbox';
import { classDrafts } from './localClassDrafts';
import type { OneClass } from './model';

/** V6 shows two marks. Late counts as here and excused as away; both stay as saved unless the coach taps. */
export const shownMark = (m: Mark | undefined): 'present' | 'absent' | null => (!m ? null : m === 'present' || m === 'late' ? 'present' : 'absent');
export const countMarked = (marks: Marks, students: { id: string }[]) => students.filter(s => marks[s.id]).length;

export function useMarks(c: OneClass | null, owner: string, academy: string) {
  const [state, setState] = useState<{ id: string; saved: Marks; /** What Done has already dealt with: saved, or waiting on this phone. */ done: Marks; marks: Marks } | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0), session = useRef(c?.session);
  const id = c?.id ?? '', revision = c?.session.attendance_revision ?? 0, onPhone = useKeptAttendance(id);
  useEffect(() => {
    if (!c) return; let live = true; setFailed(false);
    void (async () => {
      const kept = await classDrafts.read(id).catch(() => null), mine = kept && kept.owner === owner && kept.academy === academy && kept.fingerprint === fingerprint(c.session) ? kept.marks : {};
      const waits = await queuedAttendance(owner, academy, id);
      // No connection: a class nobody has marked yet can still be marked. The server checks its revision when the marks arrive.
      const got = await loadAttendance(academy, id).catch(e => { if (revision || refusalOf(e)) throw e; return { session: c.session, marks: {} as Marks }; }); if (!live) return;
      session.current = got.session; setState({ id, saved: got.marks, done: waits?.state === 'waiting' ? { ...got.marks, ...waits.marks } : got.marks, marks: { ...got.marks, ...waits?.marks, ...mine } });
    })().catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [id, revision, owner, academy, again, onPhone]); // eslint-disable-line react-hooks/exhaustive-deps -- read again when the class or its saved marks change
  const now = state?.id === id ? state : null;
  const mark = (student: string, m: 'present' | 'absent') => {
    if (!now || !c || shownMark(now.marks[student]) === m) return;
    const marks = { ...now.marks, [student]: m }; setState({ ...now, marks });
    void classDrafts.save({ version: 1, owner, academy, session: id, fingerprint: fingerprint(session.current ?? c.session), revision, marks, savedAt: new Date().toISOString() }).catch(() => undefined);
  };
  const changes = now ? changedMarks(now.saved, now.marks) : [], fresh = !!now && !!c && c.students.some(s => now.marks[s.id] && !now.saved[s.id]);
  const changed = !!now && !!c && (changedMarks(now.done, now.marks).length > 0 || c.students.some(s => now.marks[s.id] && !now.done[s.id]));
  /** `reason`: needed once the class has saved marks. 'kept': no connection, the outbox saves it later. */
  const save = async (reason?: string): Promise<'saved' | 'kept'> => {
    if (!now || !session.current) return 'saved';
    // A mark taken back again is sent as well: the earlier change may have arrived without us hearing.
    // A child who joined after the first save has no mark to correct: the whole class is saved again.
    const corrects = session.current.attendance_revision > 0 && !fresh, want: Marks = Object.fromEntries(corrects ? [...changedMarks(now.done, now.marks), ...changes].map(x => [x.student_id, x.status]) : c!.students.map(s => [s.id, now.marks[s.id]]));
    const end = await keepAttendance({ owner, academy, session: session.current, want, ...(corrects ? { reason: reason ?? '' } : {}) });
    await classDrafts.clear(id).catch(() => undefined); return end;
  };
  return { marks: now?.marks ?? null, /** What the academy has: taps still on this phone are not marks yet. */ saved: now?.saved ?? null, corrects: Object.keys(now?.saved ?? {}).length > 0 && !fresh, changed, failed, retry: useCallback(() => setAgain(n => n + 1), []), mark, save };
}
