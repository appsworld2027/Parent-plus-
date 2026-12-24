// The coach's list, read when a screen opens and again when asked. One academy's children are never shown under another.
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { loadPack } from '../../curriculum';
import { v6Course } from '../../onboarding/v6Subjects';
import { useLook } from '../../ui/v6/look';
import { useKept } from '../outbox';
import { seen } from '../shell/seen';
import { loadPeople, type People } from './service';

const NONE: People = { roster: { students: [], contacts: [], batches: [], enrolments: [] }, sessions: [], runs: [] };
/** The last read list per coach and academy, in memory: the next screen shows it at once and opens without a connection. Another coach never sees it. */
let last: { userId: string; lists: Map<string, People> } = { userId: '', lists: new Map() };
seen.onForget(() => { last = { userId: '', lists: new Map() }; });
export function usePeople(withSessions = false) {
  const auth = useAuth(), { subject } = useLook().coach, academy = auth.academy?.id ?? null, userId = auth.session?.user.id ?? '', timezone = auth.academy?.timezone ?? 'Asia/Kolkata';
  if (last.userId !== userId) last = { userId, lists: new Map() };
  const key = `${academy} ${withSessions}`, added = useKept('students');
  const [read, setRead] = useState<{ key: string; people: People } | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0);
  useEffect(() => {
    let live = true; const { lists } = last; setFailed(false);
    if (!academy) { setRead({ key, people: NONE }); return; }
    // The subject's course is fetched on first use; without it the skills and topics would be the general ones. A failed fetch keeps those.
    Promise.all([loadPeople(academy, withSessions), loadPack(v6Course(subject)).catch(() => null)]).then(([people]) => { lists.set(key, people); if (live) { seen.got('people'); setRead({ key, people }); } }).catch(() => { if (!live) return; if (lists.has(key)) seen.missed('people'); setFailed(true); });
    return () => { live = false; };
  }, [academy, key, withSessions, subject, again, added]);
  const people = read?.key === key ? read.people : last.lists.get(key) ?? null;
  return { academy, userId, timezone, role: auth.academy, people, failed: failed && !people, reload: useCallback(() => setAgain(n => n + 1), []) };
}
