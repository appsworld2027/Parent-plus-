// One picture was shared or taken back: every list of them reads again.
import { useSyncExternalStore } from 'react';
import { seen } from '../shell/seen';

let times = 0; const hearing = new Set<() => void>();
export const sharesChanged = () => { times++; seen.dropAll('shares '); hearing.forEach(h => h()); };
export const useTimes = () => useSyncExternalStore(h => { hearing.add(h); return () => { hearing.delete(h); }; }, () => times, () => times);
