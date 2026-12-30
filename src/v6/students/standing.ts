// While a coach's recording runs, waits or has just become words, its page stands on the lists it began with: who teaches the class may change meanwhile, and a page that goes takes the recording with it (QA-DEF-15096).
// Only the recorder says so, and it ends with the recorder: the coach leaves Voice or the page. Then the newest lists count again.
import { useRef, useSyncExternalStore } from 'react';

let holders = 0; const readers = new Set<() => void>(), tell = () => readers.forEach(f => f());
const listen = (f: () => void) => { readers.add(f); return () => { readers.delete(f); }; }, held = () => holders > 0;
/** Holds the page until the answer is called; calling it again does nothing. */
export function holdPage(): () => void { let on = true; holders++; tell(); return () => { if (!on) return; on = false; holders--; tell(); }; }
/** The newest value, or while a page is held the one it had then. Never that of another `key` (a coach, an academy). */
export function useStanding<T>(key: string, value: T): T {
  const on = useSyncExternalStore(listen, held, held), was = useRef({ key, value });
  if (!on || was.current.key !== key) was.current = { key, value };
  return was.current.value;
}
