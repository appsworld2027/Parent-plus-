// The coach's list, read when a screen opens and again when asked. One academy's children are never shown under another.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { asRemembered, begunSince, onAnswer } from '../classes/teachFacts';
import { useKept } from '../outbox';
import { seen, useReturned } from '../shell/seen';
import { loadPeople, type People } from './service';
import { useStanding } from './standing';

const NONE: People = { roster: { students: [], contacts: [], batches: [], enrolments: [] }, sessions: [], runs: [], teach: { timezone: 'Asia/Kolkata', batches: [], students: [], enrolments: [], sessions: [] } };
/** The last read list per coach and academy, in memory: the next screen shows it at once and opens without a connection. Another coach never sees it. */
let last: { userId: string; lists: Map<string, People> } = { userId: '', lists: new Map() };
seen.onForget(() => { last = { userId: '', lists: new Map() }; });
onAnswer(careful => { last.lists.forEach((p, k) => last.lists.set(k, careful(p))); });
/** `orList`: when it cannot be read, the list another screen read a moment ago does, without its timetable (QA-DEF-14006). */
export function usePeople(withSessions = false, orList = false) {
  const auth = useAuth(), academy = auth.academy?.id ?? null, userId = auth.session?.user.id ?? '', timezone = auth.academy?.timezone ?? 'Asia/Kolkata';
  if (last.userId !== userId) last = { userId, lists: new Map() };
  const key = `${academy} ${withSessions}`, added = useKept('students'), returned = useReturned(), admin = appRole(auth.academy) === 'Admin';
  const [read, setRead] = useState<{ key: string; people: People } | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0);
  useEffect(() => {
    let live = true; const { lists } = last; setFailed(false);
    if (!academy) { setRead({ key, people: NONE }); return; }
    loadPeople(academy, timezone, withSessions, userId, admin).then(people => { lists.set(key, people); if (live) { seen.got('people'); setRead({ key, people }); } }).catch(() => { if (!live) return; const before = lists.get(key); if (before) { seen.missed('people'); setRead({ key, people: before }); } setFailed(true); });
    return () => { live = false; };
  }, [academy, key, withSessions, timezone, admin, again, added, returned]);
  const newest = read?.key === key ? read.people : last.lists.get(key) ?? (failed && orList ? last.lists.get(`${academy} ${!withSessions}`) : null) ?? null;
  const shown = useStanding(`${userId} ${key}`, newest);
  // Read before this screen asked, or before a class began: shown, and no lesson is saved from it (QA-DEF-15088). Asked of the list that is shown, also when a recording holds the page on the one it began with.
  const asked = useMemo(() => Date.now(), [key, admin, again, added, returned]), older = !!shown && (Date.parse(shown.teach.now ?? '') < asked || !!begunSince(shown.teach)), people = useMemo(() => (shown && older ? asRemembered(shown) : shown), [shown, older]);
  return { academy, userId, timezone, role: auth.academy, people, failed: failed && !people, /** The last read failed, also where an earlier list is shown. */ missed: failed, reload: useCallback(() => setAgain(n => n + 1), []) };
}
