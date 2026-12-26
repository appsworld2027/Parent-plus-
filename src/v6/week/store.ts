// What the four screens share while a coach is between them: the week being confirmed, the page facts, and the coach's own identity.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { loadCoachFacts } from './service';
import { keepWeek, keptAside, keptMaking, keptWeek } from './kept';
import type { SaveResult } from './save';
import { nameKey, sameClass, type Missed, type Sitting } from './week';

export type PageFacts = { area?: string; age_group?: string };
export type Coach = { name: string; callName: string; gender: string; expertise: string[] };
/** `week` waits to be confirmed; `making` is being saved (no draft any more, so it cannot be removed here); `saved` is already real classes and is only shown (the page snapshot). */
type State = { user: string; week: Sitting[]; making: Sitting[]; saved: Sitting[]; /** Some of its weeks are there and some are missing: no draft, no class yet; the next Confirm makes the missing weeks (S2-1). */ unfinished: Sitting[]; /** Those of `saved` that no Building screen has told the coach of yet, because they went back. */ untold: Sitting[]; /** `making` comes from before a reload or a lost line: nobody is making it now. */ unsure: boolean; facts: PageFacts; /** Named by the coach without a time; shown on Your week until it is there. Kept in memory only. */ missed: Missed[]; /** Put aside after a save that failed; a class added to it, or a save, takes that back. */ aside: boolean; /** The first class said, while students may still wait for it. */ first?: string; /** Where a save that the coach went back from put the waiting students: told with the rest. */ grouped?: SaveResult['grouped'] };
const fresh = (user: string): State => ({ user, week: [], making: [], saved: [], unfinished: [], untold: [], unsure: false, facts: {}, missed: [], aside: false });
let state = fresh('');
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach(l => l()); };
/** What waits to be confirmed is also kept on the device, so that closing the app loses nothing. */
export const setWeek = (week: Sitting[] | ((now: Sitting[]) => Sitting[])) => { const next = typeof week === 'function' ? week(state.week) : week; set({ week: next, aside: state.aside && !less(next, state.week).length }); keep(); };
const keep = () => { void keepWeek(state.user, state.week, together(state.unfinished, state.making), state.aside) /* opened again, what is there tells the two apart */; };
const key = (s: Sitting) => `${s.day}|${sameClass(s)}`, less = (all: readonly Sitting[], gone: readonly Sitting[]) => { const out = new Set(gone.map(key)); return all.filter(s => !out.has(key(s))); };
export const together = (have: readonly Sitting[], more: readonly Sitting[]) => [...new Map([...have, ...more].map(s => [key(s), s])).values()];
/** A save begins to make this sitting; `isNew`: nothing of it was there. */
export const begin = (one: Sitting, isNew = false) => { set({ week: less(state.week, [one]), unfinished: less(state.unfinished, [one]), making: together(state.making, [isNew ? { ...one, owed: true } : one]), aside: false }); keep(); };
/** "I'll add this later" after a save that failed. */
export const putAside = () => { set({ aside: true }); keep(); };
/** "Add a class" from an empty day is no week to confirm: what it left half made waits as unfinished (QA-DEF-14991), and what it made waits no longer. */
export const added = (real: readonly Sitting[], partly: readonly Sitting[]) => { if (!partly.length && !state.unfinished.length) return; set({ unfinished: together(less(state.unfinished, real), partly), ...(partly.length ? { aside: false } : {}) }); keep(); };
/** The sittings as they are known now: one that an earlier save has begun carries that with it, one that is made does not any more. */
export const latest = (all: readonly Sitting[]) => { const now = new Map([...state.saved, ...state.week, ...state.making, ...state.unfinished].map(s => [key(s), s])); return all.map(s => now.get(key(s)) ?? s); };
export const setFirst = (first: string | undefined) => set({ first });
/** Undefined once that class was taken off the week. */
export const firstSaid = () => ([...state.week, ...state.making, ...state.unfinished, ...state.saved].some(s => state.first && nameKey(s.name) === nameKey(state.first)) ? state.first : undefined);
export const setGrouped = (grouped: State['grouped']) => set({ grouped });
const told = ({ owed: _, ...s }: Sitting): Sitting => s;
/** A save has ended: of what it asked for, `real` are classes now and `partly` have some of their weeks. What it had begun and not made waits again; whatever else waits is not touched (F1). */
export function settle(asked: readonly Sitting[], real: readonly Sitting[], partly: readonly Sitting[] = [], isTold = false) {
  const mine = state.making.filter(s => !less([s], asked).length), begun = mine.filter(s => !less([s], partly).length), week = less(state.week, [...real, ...begun]); real = real.map(told);
  set({ making: less(state.making, asked), unsure: false, unfinished: together(less(state.unfinished, real), begun), untold: isTold ? [] : together(state.untold, real), saved: together(state.saved, real), week: together(less(mine, [...real, ...begun]).map(told), week), ...(week.length ? {} : { missed: [] }) }); keep();
}
/** After the app was closed during a save: the weeks that are there tell which of them were made, begun or neither. */
export const known = (there: readonly Sitting[], partly: readonly Sitting[]) => settle(state.making, state.making.filter(s => !less([s], there).length), partly);
/** The save broke off without saying what it made. */
/** They are asked for by a save now, which will tell. */
export const certain = () => set({ unsure: false });
export const doubt = () => set({ unsure: state.making.length > 0 });
export const setMissed = (missed: Missed[]) => set({ missed });
export const weekState = () => state;
export const setFacts = (facts: PageFacts) => set({ facts });
/** Nothing of an earlier coach or an earlier test. */
export const startOver = (user: string) => { state = fresh(user); };
/** Brings back what this coach had typed and not yet saved. False until that is known, so no screen acts on an empty week too early. */
export function useKeptWeek(user: string): boolean {
  const [ready, setReady] = useState('');
  useEffect(() => {
    let live = true;
    void Promise.all([keptWeek(user), keptMaking(user), keptAside(user)]).then(([week, making, aside]) => { if (!live) return; if (state.user !== user) state = fresh(user); if (!state.week.length && !state.making.length && !state.unfinished.length && week.length + making.length) set({ week, making, unsure: making.length > 0, aside }); setReady(user); });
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
