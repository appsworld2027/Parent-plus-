// What the four screens share while a coach is between them: the week being confirmed, the page facts, and the coach's own identity.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { loadCoachFacts } from './service';
import type { Sitting } from './week';

export type PageFacts = { area?: string; age_group?: string };
export type Coach = { name: string; callName: string; gender: string; expertise: string[] };
type State = { user: string; week: Sitting[]; facts: PageFacts };
let state: State = { user: '', week: [], facts: {} };
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach(l => l()); };
export const setWeek = (week: Sitting[] | ((now: Sitting[]) => Sitting[])) => set({ week: typeof week === 'function' ? week(state.week) : week });
export const setFacts = (facts: PageFacts) => set({ facts });
/** One coach's unfinished week is never shown to the next person who signs in on this phone. */
export function useWeekStore(user: string): State {
  if (state.user !== user) state = { user, week: [], facts: {} };
  return useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, () => state, () => state);
}
export function useCoach(user: string) {
  const [coach, setCoach] = useState<Coach | null>(null), [failed, setFailed] = useState(false);
  const load = useCallback(() => { setFailed(false); loadCoachFacts().then(setCoach).catch(() => setFailed(true)); }, []);
  useEffect(load, [load, user]);
  return { coach, failed, retry: load };
}
