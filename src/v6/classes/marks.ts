// The marks of one class: what is saved, and what the coach has tapped since. Taps are kept on the phone per class until every child is marked,
// so leaving halfway loses nothing; the first save and a later correction use the existing checked functions.
import { useCallback, useEffect, useRef, useState } from 'react';
import { deviceStorage } from '../../deviceStorage';
import { createAttendanceDrafts } from '../../classes/drafts';
import { changedMarks } from '../../classes/history';
import { fingerprint, type Mark, type Marks } from '../../classes/model';
import { correctAttendance, loadAttendance, saveAttendance } from '../../classes/service';
import type { OneClass } from './model';

/** V6 shows two marks. Late counts as here and excused as away; both stay as saved unless the coach taps. */
export const shownMark = (m: Mark | undefined): 'present' | 'absent' | null => (!m ? null : m === 'present' || m === 'late' ? 'present' : 'absent');
export const countMarked = (marks: Marks, students: { id: string }[]) => students.filter(s => marks[s.id]).length;
const draftsFor = (session: string) => createAttendanceDrafts({ getItem: k => deviceStorage.getItem(`${k}.${session}`), setItem: (k, v) => deviceStorage.setItem(`${k}.${session}`, v), removeItem: k => deviceStorage.removeItem(`${k}.${session}`) });

export function useMarks(c: OneClass | null, owner: string, academy: string) {
  const [state, setState] = useState<{ id: string; saved: Marks; marks: Marks } | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0), session = useRef(c?.session);
  const id = c?.id ?? '', revision = c?.session.attendance_revision ?? 0;
  useEffect(() => {
    if (!c) return; let live = true; setFailed(false);
    void (async () => {
      const kept = await draftsFor(id).read().catch(() => null), mine = kept && kept.owner === owner && kept.academy === academy && kept.fingerprint === fingerprint(c.session) ? kept.marks : {};
      const got = await loadAttendance(academy, id); if (!live) return;
      session.current = got.session; setState({ id, saved: got.marks, marks: { ...got.marks, ...mine } });
    })().catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [id, revision, owner, academy, again]); // eslint-disable-line react-hooks/exhaustive-deps -- read again when the class or its saved marks change
  const now = state?.id === id ? state : null;
  const mark = (student: string, m: 'present' | 'absent') => {
    if (!now || !c || shownMark(now.marks[student]) === m) return;
    const marks = { ...now.marks, [student]: m }; setState({ ...now, marks });
    void draftsFor(id).save({ version: 1, owner, academy, session: id, fingerprint: fingerprint(session.current ?? c.session), revision, marks, savedAt: new Date().toISOString() }).catch(() => undefined);
  };
  const changes = now ? changedMarks(now.saved, now.marks) : [], fresh = !!now && !!c && c.students.some(s => now.marks[s.id] && !now.saved[s.id]);
  /** `reason`: needed once the class has saved marks. */
  const save = async (reason?: string) => {
    if (!now || !session.current) return;
    // A child who joined after the first save has no mark to correct: the whole class is saved again.
    if (session.current.attendance_revision > 0 && !fresh) await correctAttendance(session.current, changes, reason ?? ''); else await saveAttendance(session.current, Object.fromEntries(c!.students.map(s => [s.id, now.marks[s.id]])));
    await draftsFor(id).clear().catch(() => undefined);
  };
  return { marks: now?.marks ?? null, /** What the academy has: taps still on this phone are not marks yet. */ saved: now?.saved ?? null, corrects: Object.keys(now?.saved ?? {}).length > 0 && !fresh, changed: changes.length > 0 || fresh, failed, retry: useCallback(() => setAgain(n => n + 1), []), mark, save };
}
