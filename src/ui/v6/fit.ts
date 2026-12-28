// What a screen's body does when it is full: closer spacing, a list that scrolls inside itself, and the main button in a fixed bar (V6.5; the prototype's fitAll and dockCta). Pure.
/** `list`: how high the list inside is; null before it was measured. `saved`: what closer spacing takes off this screen; `known` once it was measured. */
export type Fit = { docked: boolean; tight: boolean; list: number | null; saved: number; /** What the screen needed with V6's usual spacing, until `saved` is known. */ usual: number | null };
export const START_FIT: Fit = { docked: false, tight: false, list: null, saved: 0, usual: null };
export type Measured = {
  /** Body and bar together. */ area: number; /** Everything that scrolls. */ content: number;
  /** The last main button: where it starts in the content (or would, while it is in the bar; the space above it stays), and how high it is. */ action?: { y: number; height: number };
  /** What stands over the end of the screen: Record, above the menu (V6.6). A button under it cannot be tapped. */ over?: number;
  /** How high the bar is, or would be. */ bar: number;
  list?: { own: number; natural: number; min: number; fill: boolean };
};
/** A bar that leaves less than this of the screen hides more than it helps. */
export const LEAST = 96;
const between = (low: number, x: number, high: number) => Math.max(low, Math.min(x, high));

/** `free`: the spacing may change. Not when something arrives by itself on a screen the coach is already reading: nothing may move away under a finger (P284 on #873). */
export function fit(now: Fit, m: Measured, free = true): Fit {
  if (m.area <= 0) return now;
  const { action, list } = m, cost = action?.height ?? 0, rest = m.content - (list?.own ?? 0) + (now.docked ? cost : 0); // all but the list, the button in its place
  const least = list ? (list.fill ? list.min : Math.min(list.min, list.natural)) : 0, high = (room: number) => !list ? 0 : list.fill ? Math.max(list.min, room) : between(least, room, list.natural);
  const need = rest + least, saved = now.tight && now.usual !== null ? Math.max(0, now.usual - need) : now.saved;
  const tight = free ? need + (now.tight ? saved : 0) > m.area + 1 : now.tight;
  const inPlace = high(m.area - rest), bottom = action ? action.y + action.height - (list?.own ?? 0) + inPlace : 0;
  const docked = !!action && bottom > m.area - (m.over ?? 0) + 1 && m.area - m.bar >= LEAST;
  return { docked, tight, saved, usual: tight && !now.tight ? need : null, list: list ? docked ? high(m.area - m.bar - (rest - cost)) : inPlace : null };
}

const SOON_MS = 500;
/** A centred screen can be short enough without its button and too long with it, for ever. When the very same screen (`size`) sends its button into the bar twice within a moment, the button stays there until something changes. */
export class Calm {
  private went = ''; private left = -SOON_MS; private held = ''; private hold = false;
  keep(was: boolean, wants: boolean, size: string, now: number): boolean {
    if (was && this.hold) { this.held = size; this.hold = false; }
    if (was && !wants) { if (this.held === size) return true; this.left = now; this.held = ''; }
    else if (!was && wants) { this.hold = this.went === size && now - this.left < SOON_MS; this.went = size; }
    return wants;
  }
}
