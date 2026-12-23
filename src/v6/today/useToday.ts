// Today's facts for the signed-in coach: read once, again when the app comes back, and worked out afresh each minute.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { supabase } from '../../auth/client';
import { markSeen } from '../../experience';
import { loadTodayRows } from './load';
import { buildToday, type TodayRows, type TodayView } from './model';
import { page } from './useNow';
import { startTicker } from './ticker';

const EMPTY: Omit<TodayRows, 'timezone'> = { batches: [], sessions: [], studentCount: 0, studentNames: [], batchStudents: {}, courseSince: null, runs: [], drafts: [], draftKids: {}, everyone: [], lastFeedbackAt: null, lastSeenAt: null, marks: {} };
export type Today = { view: TodayView | null; rows: TodayRows | null; failed: boolean; reload: () => void };

export function useToday(academyId: string | null, userId: string, timezone: string): Today {
  const [read, setRead] = useState<{ academy: string | null; rows: TodayRows } | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0);
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60_000));
  // The visit before this one, kept while Today is open so a welcome back does not vanish on the next read.
  const before = useRef<{ academy: string; at: string | null } | null>(null);
  useEffect(() => startTicker(now => setMinute(Math.floor(now / 60_000)), page), []);
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s === 'active') setAgain(n => n + 1); });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    let live = true;
    setFailed(false);
    if (!academyId) { setRead({ academy: null, rows: { timezone, ...EMPTY } }); return; }
    loadTodayRows({ academyId, userId, timezone }).then(rows => {
      if (!live) return;
      if (before.current?.academy !== academyId) {
        before.current = { academy: academyId, at: rows.lastSeenAt };
        if (supabase) void markSeen(supabase as never, new Date());
      }
      setRead({ academy: academyId, rows: { ...rows, lastSeenAt: before.current.at } });
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [academyId, userId, timezone, again]);
  // One academy's figures are never shown under another.
  const rows = read && read.academy === academyId ? read.rows : null;
  const view = useMemo(() => (rows ? buildToday(rows, new Date()) : null), [rows, minute]); // eslint-disable-line react-hooks/exhaustive-deps -- the clock is read when the minute turns
  const reload = useCallback(() => setAgain(n => n + 1), []);
  return { view, rows, failed: failed && !rows, reload };
}
