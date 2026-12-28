// A guess about a child is saved only when the coach has had it on the screen: its mark, the words and "Not Aarav" (P314, 28 Dec 2026). Used by the class review and by Check and choose.
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

type Guess = { id: string; seen?: boolean };
export const guessId = (g: Guess) => `v6-guess-${g.id}`;
/** Its top and its end lie on the screen, and nothing covers them. */
function inSight(id: string): boolean {
  const e = document.getElementById(id), r = e?.getBoundingClientRect(); if (!e || !r || !r.height || !document.elementFromPoint) return false;
  return [r.top + 4, r.bottom - 4].every(y => { const at = document.elementFromPoint(r.left + r.width / 2, y); return !!at && e.contains(at); });
}
/** Tells which of these open guesses came into sight: when they are drawn, scrolled or the screen turns. */
export function useSeen(open: readonly Guess[], tell: (ids: ReadonlySet<string>) => void) {
  const now = useRef({ open, tell }); now.current = { open, tell };
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const mark = () => { const ids = new Set(now.current.open.filter(g => !g.seen && inSight(guessId(g))).map(g => g.id)); if (ids.size) now.current.tell(ids); };
    const soon = setTimeout(mark, 300); document.addEventListener('scroll', mark, true); window.addEventListener('resize', mark); return () => { clearTimeout(soon); document.removeEventListener('scroll', mark, true); window.removeEventListener('resize', mark); };
  }, [open.length]);
}
/** So long after the jump, by a clock nobody can set back, Save does nothing: the second half of a double tap has read nothing (P358). */
const LOOK_MS = 700;
/** Asked by Save. True: it may save. False: the first guess that never was in sight has been brought there (`go`), or that was only just now. In the phone's app nothing can be measured: there Save is as before. */
export function useLookFirst(): (open: readonly Guess[], go: (id: string) => void) => boolean {
  const until = useRef(0);
  return (open, go) => {
    if (Platform.OS !== 'web') return true; if (performance.now() < until.current) return false;
    const order = [...document.querySelectorAll('[data-testid=v6-guess]')].map(e => e.id), first = open.filter(g => !g.seen && !inSight(guessId(g))).sort((a, b) => order.indexOf(guessId(a)) - order.indexOf(guessId(b)))[0]; if (!first) return true;
    until.current = performance.now() + LOOK_MS; go(first.id); return false;
  };
}
/** Brings it into the middle; the keyboard goes on at its line. */
export function showGuess(id: string, line: string) { document.getElementById(line)?.focus({ preventScroll: true }); document.getElementById(guessId({ id }))?.scrollIntoView?.({ block: 'center' }); }
