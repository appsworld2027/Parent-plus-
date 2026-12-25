// What the four screens share while a coach is between them: the week being confirmed, the page facts, and the coach's own identity.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { loadCoachFacts } from './service';
import { keepWeek, keptMaking, keptWeek } from './kept';
import { sameClass, type Missed, type Sitting } from './week';

export type PageFacts = { area?: string; age_group?: string };
export type Coach = { name: string; callName: string; gender: string; expertise: string[] };
/** `week` waits to be confirmed; `making` is being saved (no draft any more, so it cannot be removed here); `saved` is already real classes and is only shown (the page snapshot). */
type State = { user: string; week: Sitting[]; making: Sitting[]; saved: Sitting[]; /** Those of `saved` that no Building screen has told the coach of yet, because they went back. */ untold: Sitting[]; /** `making` comes from before a reload or a lost line: nobody is making it now. */ unsure: boolean; facts: PageFacts; /** Named by the coach without a time; shown on Your week until it is there. Kept in memory only. */ missed: Missed[] };
let state: State = { user: '', week: [], making: [], saved: [], untold: [], unsure: false, facts: {}, missed: [] };
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach(l => l()); };
/** What waits to be confirmed is also kept on the device, so that closing the app loses nothing. */
export const setWeek = (week: Sitting[] | ((now: Sitting[]) => Sitting[])) => { set({ week: typeof week === 'function' ? week(state.week) : week }); keep(); };
const keep = () => { void keepWeek(state.user, state.week, state.making); };
const key = (s: Sitting) => `${s.day}|${sameClass(s)}`, less = (all: readonly Sitting[], gone: readonly Sitting[]) => { const out = new Set(gone.map(key)); return all.filter(s => !out.has(key(s))); };
export const together = (have: readonly Sitting[], more: readonly Sitting[]) => [...new Map([...have, ...more].map(s => [key(s), s])).values()];
/** A save begins to make this sitting. */
export const begin = (one: Sitting) => { set({ week: less(state.week, [one]), making: together(state.making, [one]) }); keep(); };
/** A save has ended: of what it asked for, `real` are classes now. What it had begun and not made waits again; whatever else waits is not touched (F1). */
export function settle(asked: readonly Sitting[], real: readonly Sitting[], told = false) {
  const mine = state.making.filter(s => !less([s], asked).length), week = less(state.week, real);
  set({ making: less(state.making, asked), unsure: false, untold: told ? [] : together(state.untold, real), saved: together(state.saved, real), week: together(less(mine, real), week), ...(week.length ? {} : { missed: [] }) }); keep();
}
/** After the app was closed during a save: the classes that are there tell which of them were made. */
export const known = (there: readonly Sitting[]) => settle(state.making, state.making.filter(s => !less([s], there).length));
/** The save broke off without saying what it made. */
export const doubt = () => set({ unsure: state.making.length > 0 });
export const setMissed = (missed: Missed[]) => set({ missed });
export const weekState = () => state;
export const setFacts = (facts: PageFacts) => set({ facts });
/** Nothing of an earlier coach or an earlier test. */
export const startOver = (user: string) => { state = fresh(user); };
const fresh = (user: string): State => ({ user, week: [], making: [], saved: [], untold: [], unsure: false, facts: {}, missed: [] });
/** Brings back what this coach had typed and not yet saved. False until that is known, so no screen acts on an empty week too early. */
export function useKeptWeek(user: string): boolean {
  const [ready, setReady] = useState('');
  useEffect(() => {
    let live = true;
    void Promise.all([keptWeek(user), keptMaking(user)]).then(([week, making]) => { if (!live) return; if (state.user !== user) state = fresh(user); if (!state.week.length && !state.making.length && week.length + making.length) set({ week, making, unsure: making.length > 0 }); setReady(user); });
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
