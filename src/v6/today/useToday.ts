// Today's facts for the signed-in coach: read once, again when the app comes back, and worked out afresh each minute.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { supabase } from '../../auth/client';
import { localParts } from '../../classes/model';
import { markSeen } from '../../experience';
import { batchNames } from '../../staff/staffBatches';
import type { AboutCoach } from '../coachType';
import { lastKnown, staffQuestion } from '../coachType/staff';
import { academyMembers } from '../growth/academyRead';
import { useKept } from '../outbox';
import { seen, useReturned } from '../shell/seen';
import { loadTodayRows } from './load';
import { putOff } from './putOff';
import { buildToday, type TodayRows, type TodayView } from './model';
import { page } from './useNow';
import { startTicker } from './ticker';

const EMPTY: Omit<TodayRows, 'timezone'> = { batches: [], sessions: [], studentCount: 0, studentNames: [], batchStudents: {}, courseSince: null, runs: [], drafts: [], draftKids: {}, everyone: [], lastFeedbackAt: null, lastSeenAt: null, marks: {}, present: {}, about: {}, teach: { timezone: 'Asia/Kolkata', batches: [], students: [], enrolments: [], sessions: [] } };
/** `later`: the coach's "Remind me later" on a welcome back. */
export type Today = { view: TodayView | null; rows: TodayRows | null; failed: boolean; reload: () => void; later: () => void };
const staffIn = staffQuestion(academy => academyMembers(supabase as never, academy)), aboutOf = lastKnown<AboutCoach>();

/** `asks`: whether to ask who else works here, which only the owner's coach type needs. */
export function useToday(academyId: string | null, userId: string, timezone: string, asks = false): Today {
  const [read, setRead] = useState<{ academy: string | null; rows: TodayRows } | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0);
  const returned = useReturned(), waits = useKept('attendance'), adds = useKept('students'); // what waited has arrived: count again (QA-DEF-13522)
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60_000));
  // The visit before this one, kept while Today is open so a welcome back does not vanish on the next read. A new day is a new visit, also when the app was never closed.
  const before = useRef<{ user: string; academy: string; day: string; at: string | null } | null>(null);
  /** The visit that is written down once the coach has answered the welcome back by going on. Until then nothing is, so "Remind me later" needs no connection to be true (QA-DEF-13579). */
  const owed = useRef(false);
  useEffect(() => () => { if (owed.current && supabase) void markSeen(supabase as never, new Date()); owed.current = false; }, []);
  useEffect(() => startTicker(now => setMinute(Math.floor(now / 60_000)), page), []);
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s === 'active') setAgain(n => n + 1); });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    let live = true;
    setFailed(false);
    if (!academyId) { setRead({ academy: null, rows: { timezone, ...EMPTY } }); return; }
    let fresh: TodayRows | null = null; // kept as visited just now: a Today opened again without a connection is not a welcome back
    seen.read(`today ${academyId} ${timezone}`, async () => { fresh = await loadTodayRows({ academyId, userId, timezone, batchNames, staff: () => staffIn(academyId, asks) }); fresh = { ...fresh, about: aboutOf(userId, fresh.about) }; return { ...fresh, lastSeenAt: new Date().toISOString() }; }).then(kept => {
      if (!live) return; const rows = fresh ?? kept;
      const day = localParts(new Date().toISOString(), timezone).date;
      if (before.current?.academy !== academyId || before.current.user !== userId || before.current.day !== day) {
        const later = putOff.has(userId, academyId, day);
        before.current = { user: userId, academy: academyId, day, at: later ? null : rows.lastSeenAt };
        owed.current = !later && buildToday(rows, new Date()).stage === 12;
        if (supabase && !later && !owed.current) void markSeen(supabase as never, new Date());
      }
      setRead({ academy: academyId, rows: { ...rows, lastSeenAt: before.current.at } });
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [academyId, userId, timezone, again, returned, asks, waits, adds]);
  // One academy's figures are never shown under another.
  const rows = read && read.academy === academyId ? read.rows : null;
  const view = useMemo(() => (rows ? buildToday(rows, new Date()) : null), [rows, minute]); // eslint-disable-line react-hooks/exhaustive-deps -- the clock is read when the minute turns
  const reload = useCallback(() => setAgain(n => n + 1), []);
  // "Later" leaves the visit before this one as the last one, so the welcome back is there again at the next opening or the next day, and not again before.
  const later = useCallback(() => {
    const seen = before.current;
    if (!seen?.at) return;
    owed.current = false; putOff.add(seen.user, seen.academy, seen.day);
  }, []);
  return { view, rows, failed: failed && !rows, reload, later };
}
