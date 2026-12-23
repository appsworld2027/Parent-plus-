// The coach's list, read when a screen opens and again when asked. One academy's children are never shown under another.
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { loadPeople, type People } from './service';

const NONE: People = { roster: { students: [], contacts: [], batches: [], enrolments: [] }, sessions: [] };
export function usePeople(withSessions = false) {
  const auth = useAuth(), academy = auth.academy?.id ?? null, userId = auth.session?.user.id ?? '', timezone = auth.academy?.timezone ?? 'Asia/Kolkata';
  const [read, setRead] = useState<{ academy: string | null; people: People } | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0);
  useEffect(() => {
    let live = true; setFailed(false);
    if (!academy) { setRead({ academy: null, people: NONE }); return; }
    loadPeople(academy, withSessions).then(people => { if (live) setRead({ academy, people }); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [academy, withSessions, again]);
  const people = read && read.academy === academy ? read.people : null;
  return { academy, userId, timezone, role: auth.academy, people, failed: failed && !people, reload: useCallback(() => setAgain(n => n + 1), []) };
}
