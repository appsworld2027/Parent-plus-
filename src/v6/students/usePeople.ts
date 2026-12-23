// The coach's list, read when a screen opens and again when asked. One academy's children are never shown under another.
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { loadPack } from '../../curriculum';
import { v6Course } from '../../onboarding/v6Subjects';
import { useLook } from '../../ui/v6/look';
import { loadPeople, type People } from './service';

const NONE: People = { roster: { students: [], contacts: [], batches: [], enrolments: [] }, sessions: [], runs: [] };
export function usePeople(withSessions = false) {
  const auth = useAuth(), { subject } = useLook().coach, academy = auth.academy?.id ?? null, userId = auth.session?.user.id ?? '', timezone = auth.academy?.timezone ?? 'Asia/Kolkata';
  const [read, setRead] = useState<{ academy: string | null; people: People } | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0);
  useEffect(() => {
    let live = true; setFailed(false);
    if (!academy) { setRead({ academy: null, people: NONE }); return; }
    // The subject's course is fetched on first use; without it the skills and topics would be the general ones. A failed fetch keeps those.
    Promise.all([loadPeople(academy, withSessions), loadPack(v6Course(subject)).catch(() => null)]).then(([people]) => { if (live) setRead({ academy, people }); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [academy, withSessions, subject, again]);
  const people = read && read.academy === academy ? read.people : null;
  return { academy, userId, timezone, role: auth.academy, people, failed: failed && !people, reload: useCallback(() => setAgain(n => n + 1), []) };
}
