// The one memory of seenStore.ts for the app, and the two things a screen asks about it.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { isOnline, useOnline } from '../../ui/useOnline';
import { createSeen } from './seenStore';

export const seen = createSeen({ online: () => isOnline(typeof navigator === 'undefined' ? undefined : navigator) });
/** A phone does not always say it is offline; then only a lost read shows it. */
export const useLostRead = () => useSyncExternalStore(seen.subscribe, seen.stale, seen.stale);
/** Goes up each time the connection returns, so a screen reads again. */
export function useReturned(): number {
  const online = useOnline(), was = useRef(online), [times, setTimes] = useState(0);
  useEffect(() => { if (online && !was.current) { seen.reached(); setTimes(n => n + 1); } was.current = online; }, [online]);
  return times;
}
let times = 0; const hearing = new Set<() => void>();
/** A message that waited has gone, or was given back: Today counts again, also when the coach went there before it was done (QA-DEF-14902). */
export const messageWent = () => { times++; hearing.forEach(h => h()); };
export const useWent = () => useSyncExternalStore(h => { hearing.add(h); return () => { hearing.delete(h); }; }, () => times, () => times);
