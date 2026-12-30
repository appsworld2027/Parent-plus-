// The class facts for the signed-in coach. The last read is shown at once on the next screen and refreshed behind it; it never outlives the coach or the academy.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { localParts } from '../../classes/model';
import { seen, useReturned } from '../shell/seen';
import { page } from '../today/useNow';
import { startTicker } from '../today/ticker';
import { loadClassRows } from './load';
import type { ClassRows } from './model';
import { withTold } from './service';
import { asRemembered, onAnswer } from './teachFacts';

let last: { key: string; rows: ClassRows } | null = null;
seen.onForget(() => { last = null; });
onAnswer(careful => { if (last) last = { ...last, rows: careful(last.rows) }; });
/** The day and class picked in Classes: kept while other screens are open, as V6 does, and only on the day they were picked (`on`): the next day a screen opens on today (QA-DEF-13521).
 *  A screen that is already open keeps its class past midnight, so half-made marks never move to another class. */
let picked = { key: '', on: '', date: '', id: '' };
export function usePick({ key, today }: Pick<Classes, 'key' | 'today'>) {
  const [now, setNow] = useState(() => (picked.key === key && picked.on === today ? picked : { key, on: today, date: '', id: '' }));
  return [now, useCallback((date: string, id = '') => { picked = { key, on: today, date, id }; setNow(picked); }, [key, today])] as const;
}
export type Classes = { rows: ClassRows | null; now: Date; /** The academy's day. */ today: string; failed: boolean; reload: () => void; key: string; academyId: string; userId: string; timezone: string; /** The owner: the only role the database lets add, cancel or move a class, or confirm a course. */ manages: boolean; /** The owner and the class's own coach: the database takes marks and messages from nobody else. An academy admin only looks. */ teaches: boolean };
export function useClasses(): Classes {
  const auth = useAuth(), academyId = auth.academy?.id ?? '', userId = auth.session?.user.id ?? '', timezone = auth.academy?.timezone ?? 'Asia/Kolkata', key = `${userId}|${academyId}`, admin = appRole(auth.academy) === 'Admin';
  const [read, setRead] = useState<{ key: string; rows: ClassRows; /** The question it answers; none: from the memory. */ ask?: string } | null>(() => (last?.key === key ? last : null)), [failed, setFailed] = useState(false), [again, setAgain] = useState(0), [minute, setMinute] = useState(() => Math.floor(Date.now() / 60_000));
  const returned = useReturned(), ask = `${key} ${again} ${returned}`;
  useEffect(() => startTicker(t => setMinute(Math.floor(t / 60_000)), page), []);
  useEffect(() => { const sub = AppState.addEventListener('change', s => { if (s === 'active') setAgain(n => n + 1); }); return () => sub.remove(); }, []);
  useEffect(() => {
    if (!academyId) return;
    let live = true; setFailed(false);
    loadClassRows({ academyId, userId, timezone, admin }).then(read => { if (live) { const rows = { ...read, sessions: withTold(read.sessions) }; last = { key, rows }; seen.got('classes'); setRead({ ...last, ask }); } }).catch(() => { if (!live) return; if (last?.key === key) { seen.missed('classes'); setRead(last); } setFailed(true); }); // what is shown is from before: the line says so (QA-DEF-13520)
    return () => { live = false; };
  }, [key, academyId, userId, timezone, admin, again, returned]);
  // Until the answer of now is here the rows are shown, and no lesson is saved from them (the rule is in lesson.ts).
  const shown = read?.key === key ? read.rows : null, older = read?.ask !== ask, rows = useMemo(() => (shown && older ? asRemembered(shown) : shown), [shown, older]);
  const now = useMemo(() => new Date(), [rows, minute]); // eslint-disable-line react-hooks/exhaustive-deps -- the clock is read when the minute turns
  return { rows, now, today: localParts(now.toISOString(), timezone).date, failed: failed && !rows, reload: useCallback(() => setAgain(n => n + 1), []), key, academyId, userId, timezone, manages: appRole(auth.academy) === 'Owner', teaches: !admin };
}
