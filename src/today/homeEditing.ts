// FB19 C16: the home date line belongs to the Home/Today feed only. While the coach has the profile screen ("Personalize") open
// in place of the feed, TodayTop reports it here and HomeGreeting (mounted by App above the feed) hides itself. A tiny external
// store, so no screen outside src/today needs to pass props down.
import { useSyncExternalStore } from 'react';

let editing = false;
const listeners = new Set<() => void>();
export const setHomeEditing = (value: boolean): void => { if (editing === value) return; editing = value; listeners.forEach(l => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useHomeEditing = (): boolean => useSyncExternalStore(subscribe, () => editing, () => false);
