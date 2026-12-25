// One read for one screen: loading, failed, or the answer.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { seen, useReturned } from '../shell/seen';

export type Read<T> = { value: T | null; failed: boolean; /** The last check failed; `value` is from before it. */ stale: boolean; reload: () => void };
/** Reads when the screen opens, when `key` changes and when the app comes back. A later failure keeps what is already shown; an older answer never replaces a newer one. With `name`, what was read stays readable without a connection until sign-out. */
export function useRead<T>(key: string, work: () => Promise<T>, name?: string): Read<T> {
  const [got, setGot] = useState<{ key: string; value: T } | null>(null), [failedKey, setFailed] = useState<string | null>(null), [again, setAgain] = useState(0), latest = useRef(work), returned = useReturned();
  latest.current = work;
  useEffect(() => { const sub = AppState.addEventListener('change', s => { if (s === 'active') setAgain(n => n + 1); }); return () => sub.remove(); }, []);
  useEffect(() => {
    let live = true;
    (name ? seen.read(`${name} ${key}`, latest.current) : latest.current()).then(value => { if (live) { setGot({ key, value }); setFailed(null); } }).catch(() => { if (live) setFailed(key); }); // a failure stands until an answer replaces it
    return () => { live = false; };
  }, [key, name, again, returned]);
  const value = got?.key === key ? got.value : null, failed = failedKey === key;
  return { value, failed: failed && value === null, stale: failed && value !== null, reload: useCallback(() => setAgain(n => n + 1), []) };
}
