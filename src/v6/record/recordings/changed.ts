// A recording was saved, changed or deleted: Recordings reads its list again.
import { useSyncExternalStore } from 'react';
import { seen } from '../../shell/seen';

let times = 0; const hearing = new Set<() => void>();
export const recordingsChanged = () => { times++; seen.dropAll('recordings '); hearing.forEach(h => h()); };
export const useRecordingsChanged = () => useSyncExternalStore(h => { hearing.add(h); return () => { hearing.delete(h); }; }, () => times, () => times);
