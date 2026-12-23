// The roster read and the one lock on every roster write, moved unchanged from RosterScreen so the V6 screens follow the same rules.
import { useCallback, useRef, useState } from 'react';
import { useLook } from '../ui/v6/look';
import type { Roster } from './model';
import { loadRoster, rosterFailure } from './service';

// QA-DEF-4101: a roster load always ends. Each try has a deadline (the shared fetch budget is 15 s per request, but the
// auth lock and paging are outside it); one network-level failure (no server code) is retried once before the
// error with Refresh roster is shown. A server refusal (it has a code) is shown at once.
export const ROSTER_LOAD_DEADLINE_MS = 20_000;
const transient = (failure: unknown) => { const code = typeof failure === 'object' && failure && 'code' in failure ? (failure as { code?: unknown }).code : undefined; return code === undefined || code === null || code === ''; };
function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(Object.assign(new Error('Roster load timed out'), { code: '' })), ms); });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}
async function loadRosterBounded(academy: string) {
  try { return await withDeadline(loadRoster(academy), ROSTER_LOAD_DEADLINE_MS); }
  catch (failure) { if (!transient(failure)) throw failure; return withDeadline(loadRoster(academy), ROSTER_LOAD_DEADLINE_MS); }
}
/** A message setter from useFeedbackMessage: a new message is shown once, '' clears it. */
export type Say = (message: string) => void;
export type RosterData = ReturnType<typeof useRosterData>;
export function useRosterData(academy: string, setError: Say, setNotice: Say) {
  const { t } = useLook(), words = useRef(t); words.current = t; // read when something has to be said: new wording never starts a new read
  const [data, setData] = useState<Roster | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const writeLock = useRef(false);
  // P28 review of #405: after a confirmed write the busy flag is released (the shell is not blocked), but the roster on screen is
  // stale until the refresh lands. `settling` keeps the roster's own action buttons disabled until then, so a second tap cannot
  // send the same write again. It is not reported through onBusyChange.
  const [settling, setSettling] = useState(false);
  const settlingRef = useRef(false);
  // Ignore stale responses after another reload or unmount. This avoids restoring
  // old roster data over a newer save; it does not cancel the network requests.
  const loadVersion = useRef(0);

  const reload = useCallback(async () => {
    const version = ++loadVersion.current;
    setLoading(true); setError('');
    try { const result = await loadRosterBounded(academy); if (loadVersion.current === version) { setData(result); return result; } return null; }
    catch (failure) { if (loadVersion.current === version) setError(rosterFailure(failure, words.current('enrolment.not-loaded'), words.current)); return null; }
    finally { if (loadVersion.current === version) setLoading(false); }
  }, [academy, setError]);
  // QA-DEF-4101 follow-up (#400 pattern): hold busy/writeLock only for the write itself. Once the write is confirmed the lock is
  // released in finally, the confirmation is shown, and only then is the list refreshed (it has its own loading state).
  // The write is sent once; a failure is shown and never retried automatically.
  async function lockedWrite(write: () => Promise<() => void>, fail: (failure: unknown) => void) {
    if (busy || writeLock.current || settlingRef.current) return;
    writeLock.current = true; setBusy(true); setError(''); setNotice('');
    let confirmed: (() => void) | null = null;
    try { confirmed = await write(); }
    catch (failure) { fail(failure); }
    finally { writeLock.current = false; setBusy(false); }
    if (!confirmed) return;
    settlingRef.current = true; setSettling(true);
    const refreshing = reload();
    confirmed();
    try { await refreshing; } finally { settlingRef.current = false; setSettling(false); }
  }
  return { data, setData, loading, reload, loadVersion, busy, setBusy, settling, writeLock, lockedWrite };
}
