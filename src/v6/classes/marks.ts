// The marks of one class: what is saved, and what the coach has tapped since. Taps are kept on the phone per class until every child is marked,
// so leaving halfway loses nothing; the first save and a later correction use the existing checked functions.
import { useCallback, useEffect, useRef, useState } from 'react';
import { changedMarks } from '../../classes/history';
import { fingerprint, type Mark, type Marks } from '../../classes/model';
import { loadAttendance } from '../../classes/service';
import { dropAttendance, keepAttendance, queuedAttendance, refusalOf, useKept } from '../outbox';
import { useReturned } from '../shell/seen';
import { useLook } from '../../ui/v6/look';
import { tapsOf } from './classDrafts';
import { classDrafts } from './localClassDrafts';
import type { OneClass } from './model';

/** V6 shows two marks. Late counts as here and excused as away; both stay as saved unless the coach taps. */
export const shownMark = (m: Mark | undefined): 'present' | 'absent' | null => (!m ? null : m === 'present' || m === 'late' ? 'present' : 'absent');
export const countMarked = (marks: Marks, students: { id: string }[]) => students.filter(s => marks[s.id]).length;

export function useMarks(c: OneClass | null, owner: string, academy: string) {
  const [state, setState] = useState<{ id: string; saved: Marks; /** What Done has already dealt with: saved, or waiting on this phone. */ done: Marks; marks: Marks; /** Done was refused later: these are still only on this phone. */ refused: boolean } | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0), session = useRef(c?.session);
  const id = c?.id ?? '', revision = c?.session.attendance_revision ?? 0, onPhone = useKept('attendance', id), { t } = useLook(), returned = useReturned();
  const shownNow = useRef(state);
  const keepTaps = (marks: Marks) => void classDrafts.save({ version: 1, owner, academy, session: id, fingerprint: fingerprint(session.current ?? c!.session), revision: session.current?.attendance_revision ?? revision, marks, savedAt: new Date().toISOString() }).catch(() => undefined);
  useEffect(() => {
    if (!c) return; let live = true; setFailed(false);
    void (async () => {
      const kept = await classDrafts.read(id).catch(() => null);
      const waits = await queuedAttendance(owner, academy, id);
      // No connection: a class nobody has marked yet can still be marked. The server checks its revision when the marks arrive.
      const got = await loadAttendance(academy, id).catch(e => { if (revision || refusalOf(e)) throw e; return { session: c.session, marks: {} as Marks }; }); if (!live) return;
      const mine = kept && kept.owner === owner && kept.academy === academy && kept.fingerprint === fingerprint(got.session) ? tapsOf(kept, got.session.attendance_revision, got.marks) : {};
      session.current = got.session;
      const done: Marks = waits?.state === 'waiting' ? { ...got.marks, ...waits.marks } : got.marks, old = shownNow.current?.id === id ? shownNow.current : null;
      // Tapped on the screen since the last read and still different: a read behind the coach's back never takes a tap away.
      const taps = Object.fromEntries(Object.entries(old?.marks ?? {}).filter(([k, m]) => old!.done[k] !== m && done[k] !== m)) as Marks, marks = { ...got.marks, ...waits?.marks, ...mine, ...taps };
      setState({ id, refused: waits?.state === 'refused', saved: got.marks, done, marks }); if (Object.keys(taps).length) keepTaps(marks);
    })().catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [id, revision, owner, academy, again, onPhone, returned]); // eslint-disable-line react-hooks/exhaustive-deps -- read again when the class or its saved marks change
  const now = state?.id === id ? state : null; shownNow.current = state;
  const mark = (student: string, m: 'present' | 'absent') => {
    if (!now || !c || shownMark(now.marks[student]) === m) return;
    const marks = { ...now.marks, [student]: m }; setState({ ...now, marks });
    keepTaps(marks);
  };
  const changes = now ? changedMarks(now.saved, now.marks) : [], fresh = !!now && !!c && c.students.some(s => now.marks[s.id] && !now.saved[s.id]);
  const changed = !!now && !!c && (changedMarks(now.done, now.marks).length > 0 || c.students.some(s => now.marks[s.id] && !now.done[s.id]));
  /** `reason`: needed once the class has saved marks. 'kept': no connection, the outbox saves it later. */
  const save = async (reason?: string): Promise<'saved' | 'kept'> => {
    if (!now || !session.current) return 'saved';
    // Marks taken back again are sent as well: the earlier change may have arrived without us hearing. With a child nobody marked yet, the whole class goes.
    const want: Marks = Object.fromEntries(session.current.attendance_revision > 0 && !fresh ? [...changedMarks(now.done, now.marks), ...changes].map(x => [x.student_id, x.status]) : c!.students.map(s => [s.id, now.marks[s.id]]));
    const end = await keepAttendance({ owner, academy, session: session.current, want, note: t('outbox.own-change'), ...(reason === undefined ? {} : { reason }) });
    await classDrafts.clear(id).catch(() => undefined); return end;
  };
  return { marks: now?.marks ?? null, /** What the academy has: taps still on this phone are not marks yet. */ saved: now?.saved ?? null, /** The same with those Done has kept on this phone until they can go, as Today counts them (QA-DEF-13856). */ done: now?.done ?? null, corrects: changes.length > 0, changed,
    /** The server refused Done later. Who has another mark there than here. */ refused: !!now?.refused, differ: now?.refused ? changes.map(x => x.student_id) : [], /** Nothing here differs from what is saved: no draft and no refusal is left behind. */ settled: () => Promise.all([dropAttendance(owner, id), classDrafts.clear(id)]).catch(() => undefined), failed, retry: useCallback(() => setAgain(n => n + 1), []), mark, save };
}
