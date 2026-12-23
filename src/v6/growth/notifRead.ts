// One read for one screen: loading, failed, or the answer.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

export type Read<T> = { value: T | null; failed: boolean; /** The last check failed; `value` is from before it. */ stale: boolean; reload: () => void };
/** Reads when the screen opens, when `key` changes and when the app comes back. A later failure keeps what is already shown; an older answer never replaces a newer one. */
export function useRead<T>(key: string, work: () => Promise<T>): Read<T> {
  const [got, setGot] = useState<{ key: string; value: T } | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0), latest = useRef(work);
  latest.current = work;
  useEffect(() => { const sub = AppState.addEventListener('change', s => { if (s === 'active') setAgain(n => n + 1); }); return () => sub.remove(); }, []);
  useEffect(() => {
    let live = true; setFailed(false);
    latest.current().then(value => { if (live) setGot({ key, value }); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [key, again]);
  const value = got?.key === key ? got.value : null;
  return { value, failed: failed && value === null, stale: failed && value !== null, reload: useCallback(() => setAgain(n => n + 1), []) };
}
