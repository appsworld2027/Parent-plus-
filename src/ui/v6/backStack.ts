// What Back closes now. The browser's Back and the phone's Back ask the same list: an open sheet first, then a step inside a screen, then the screen itself.
// In a browser every open layer has one entry of the history, made when it opens, so Back never leaves the app while something is behind. Pure: back.ts connects it.

export type Browser = { state: () => unknown; push: (state: { v6: number }) => void; /** Arrives later, as `listen`. */ go: (by: number) => void; listen: (heard: (state: unknown) => void) => void };
/** The kinds of layer, from the back to the front. */
export const SCREEN = 0, STEP = 1, SHEET = 2;
export type Layer = { /** What it closes now, and how many times it can answer Back: the shell counts the screens behind. */ set: (close: () => void, depth: number) => void; remove: () => void };
type Open = { level: number; close: () => void; depth: number };

const place = (state: unknown): number => { const n = (state as { v6?: unknown } | null)?.v6; return typeof n === 'number' ? n : 0; };
export function createBack(browser: Browser | null) {
  let open: Open[] = [], at = browser ? place(browser.state()) : 0, travelling = false, queued = false, holds = 0, owed = false;
  // A title whose Back is the shell's own is the same step, not another one.
  const counted = () => open.filter((l, i) => l.depth > 0 && !open.some((o, j) => j !== i && o.depth > 0 && o.close === l.close && (o.level < l.level || (o.level === l.level && j < i))));
  const top = () => counted().reduce<Open | null>((best, l) => (!best || l.level >= best.level ? l : best), null);
  /** Closes the top layer. false: nothing is open, so Back is not ours. */
  const press = () => { if (holds && at > 0 && !owed) { owed = true; return true; } const l = holds ? null : top(); if (!l) return false; l.close(); return true; };
  // Later, once: a screen that is replaced removes its layer and the next one adds its own in the same moment.
  const later = () => { if (queued) return; queued = true; setTimeout(() => { queued = false; follow(); }); };
  function follow() {
    if (travelling || holds) return;
    if (owed) { owed = false; if (press()) later(); }
    const want = counted().reduce((n, l) => n + l.depth, 0);
    if (!browser) { at = want; return; }
    if (at > want) { travelling = true; browser.go(want - at); return; }
    while (at < want) browser.push({ v6: ++at });
  }
  browser?.listen(state => {
    const was = at, ours = travelling; travelling = false;
    if (!ours && place(state) < was) press();
    at = place(state);
    later(); // refused, asked first, or closed more than one: the history follows what is open now
  });
  later();
  return {
    press,
    /** The app opens again and shows no screen yet: the entries stay, and the first Back meanwhile is answered by the screen that comes; a second one leaves (QA-DEF-13585). Returns its end. */
    hold(): () => void { let on = true; holds++; return () => { if (on) { on = false; holds--; later(); } }; },
    add(level: number, close: () => void, depth = 1): Layer {
      const l: Open = { level, close, depth }; open = [...open, l]; later();
      return { set: (next, n) => { l.close = next; if (l.depth !== n) { l.depth = n; later(); } }, remove: () => { open = open.filter(o => o !== l); later(); } };
    },
  };
}
