// The memory for a screen: read when it opens, again when something was saved or the connection returns, and what waits on this phone already in it. One coach and one academy at a time.
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import type { ClassMemoryRow } from '../../contracts/classReview';
import { queuedReviews, useKept } from '../outbox';
import type { ReviewData } from '../outbox/review';
import { seen, useReturned } from '../shell/seen';
import type { KnownChild } from './names';
import { classDays, everyone, type ClassDay, type MemoryRow } from './rules';
import { loadClasses, loadKnown, withWaiting } from './service';

let times = 0; const hearing = new Set<() => void>();
/** A review, a moment or a tick was saved, changed or deleted: every screen that shows the memory reads it again. */
export const memoryChanged = () => { times++; seen.dropAll('memory '); hearing.forEach(h => h()); };
const useChanged = () => useSyncExternalStore(h => { hearing.add(h); return () => { hearing.delete(h); }; }, () => times, () => times);
const NOBODY: KnownChild[] = [];
type Read = { key: string; rows: ClassMemoryRow[]; children: KnownChild[]; waiting: (ReviewData & { state: 'waiting' | 'refused' })[]; /** What was read before, shown until the answer of now is here. */ early?: boolean };
export type Memory = { /** null while it is read, or when it could not be. Oldest class first. */ days: ClassDay[] | null; /** The rows as they came, one for each class date and coach, with what waits on this phone. */ rows: MemoryRow[]; /** Everybody the academy has, and everybody a line was kept about: for `forChildPage`, `toParent` and `nextFor`. */ children: KnownChild[]; failed: boolean; again: () => void };
/** `batch`: one class; null: every class. undefined: not known yet, nothing is read.
 * `sure`: only the server's answer of now, never what was read before. For whoever saves by it: a review made meanwhile on another phone must be known before Save, or the class gets a second one. */
export function useMemory(batch: string | null | undefined, sure = false): Memory {
  const auth = useAuth(), academy = auth.academy?.id ?? '', owner = auth.session?.user.id ?? '', changed = useChanged(), kept = useKept('review'), returned = useReturned(), key = `${owner} ${academy} ${batch}`;
  const [read, setRead] = useState<Read | null>(null), [failed, setFailed] = useState<string | null>(null), [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!academy || !owner || batch === undefined) return; let live = true, done = false;
    const ofRows = `memory ${key}`, ofKids = `memory children ${owner} ${academy}`, here = (waiting: Read['waiting']) => waiting.filter(w => batch === null || w.shown.batch === batch);
    // Read before and nothing saved since: that at once, with what waits on this phone. The server's answer follows; a refusal is said, not hidden behind it.
    const rows = seen.peek<Read['rows']>(ofRows), children = seen.peek<KnownChild[]>(ofKids);
    if (!sure && rows && children && failed !== key) void queuedReviews(owner, academy).then(waiting => { if (live && !done) setRead(was => (was?.key === key ? was : { key, rows, children, waiting: here(waiting), early: true })); }, () => undefined);
    void Promise.all([seen.read(ofRows, () => loadClasses(academy, batch)), seen.read(ofKids, () => loadKnown(academy)), queuedReviews(owner, academy)])
      .then(([rows, children, waiting]) => { done = true; if (live) { setRead({ key, rows, children, waiting: here(waiting) }); setFailed(null); } }, () => { done = true; if (live) { setRead(was => (was?.early ? null : was)); setFailed(key); } });
    return () => { live = false; };
  }, [academy, owner, batch, key, sure, changed, kept, returned, turn]); // eslint-disable-line react-hooks/exhaustive-deps -- `failed` only says whether what was read before may still be shown
  const mine = read?.key === key ? read : null, rows = useMemo(() => (mine ? withWaiting(mine.rows, mine.waiting, owner) : []), [mine, owner]), days = useMemo(() => (mine ? classDays(rows) : null), [mine, rows]), children = useMemo(() => (mine && days ? everyone(mine.children, days) : NOBODY), [mine, days]);
  return { days, rows, children, failed: failed === key && !mine, again: useCallback(() => setTurn(n => n + 1), []) };
}
