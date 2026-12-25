// What the four screens share while a coach is between them: the week being confirmed, the page facts, and the coach's own identity.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { loadCoachFacts } from './service';
import { keepWeek, keptWeek } from './kept';
import type { Missed, Sitting } from './week';

export type PageFacts = { area?: string; age_group?: string };
export type Coach = { name: string; callName: string; gender: string; expertise: string[] };
/** `week` waits to be confirmed; `saved` is already real classes and is only shown (the page snapshot). */
type State = { user: string; week: Sitting[]; saved: Sitting[]; facts: PageFacts; /** Named by the coach without a time; shown on Your week until it is there. Kept in memory only. */ missed: Missed[] };
let state: State = { user: '', week: [], saved: [], facts: {}, missed: [] };
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach(l => l()); };
/** What waits to be confirmed is also kept on the device, so that closing the app loses nothing. */
export const setWeek = (week: Sitting[] | ((now: Sitting[]) => Sitting[])) => { set({ week: typeof week === 'function' ? week(state.week) : week }); void keepWeek(state.user, state.week); };
/** The sittings given are now real classes: nothing of them waits any more. */
export function markSaved(done: readonly Sitting[]) {
  void keepWeek(state.user, []);
  set({ week: [], missed: [], saved: [...new Map([...state.saved, ...done].map(s => [`${s.day}|${s.start}|${s.name.toLowerCase()}`, s])).values()] });
}
export const setMissed = (missed: Missed[]) => set({ missed });
export const weekState = () => state;
export const setFacts = (facts: PageFacts) => set({ facts });
const fresh = (user: string): State => ({ user, week: [], saved: [], facts: {}, missed: [] });
/** Brings back what this coach had typed and not yet saved. False until that is known, so no screen acts on an empty week too early. */
export function useKeptWeek(user: string): boolean {
  const [ready, setReady] = useState('');
  useEffect(() => {
    let live = true;
    void keptWeek(user).then(week => { if (!live) return; if (state.user !== user) state = fresh(user); if (!state.week.length && week.length) set({ week }); setReady(user); });
    return () => { live = false; };
  }, [user]);
  return ready === user;
}
/** One coach's unfinished week is never shown to the next person who signs in on this phone. */
export function useWeekStore(user: string): State {
  if (state.user !== user) state = fresh(user);
  return useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, () => state, () => state);
}
export function useCoach(user: string) {
  const [coach, setCoach] = useState<Coach | null>(null), [failed, setFailed] = useState(false);
  const load = useCallback(() => { setFailed(false); loadCoachFacts().then(setCoach).catch(() => setFailed(true)); }, []);
  useEffect(load, [load, user]);
  return { coach, failed, retry: load };
}
