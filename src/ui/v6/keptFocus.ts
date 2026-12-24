// The keyboard's place when an answer takes away the control that was just used (QA-DEF-13528): a class that is cancelled, a fee that is paid, a Continue that is switched off while it saves.
// The browser then puts the focus nowhere. Here it goes back to the same control when it works again, or to the one that now stands in its place. Web only: a phone's own reader keeps its place itself.
import { useEffect, type RefObject } from 'react';
import { Platform } from 'react-native';

const CONTROLS = 'button,a[href],[role=button],[role=radio],[role=checkbox],[role=switch],[role=link],[role=tab]'; // no field: a phone would open its keyboard
const WAIT_MS = 120, TRIES = 12; // a new screen, a closing sheet or a new list comes first
/** A control and where it stood: its parents from the inside out, each with its place among the others. */
type Spot = { el: HTMLElement; trail: { parent: HTMLElement; index: number }[] };

const off = (el: Element) => el.matches(':disabled,[aria-disabled=true]'), dialog = () => [...document.querySelectorAll<HTMLElement>('[role=dialog]')].pop() ?? null;
const usable = (el: HTMLElement) => !off(el) && el.tabIndex >= 0 && !el.closest('[aria-hidden=true]') && el.getClientRects().length > 0;
function spot(el: HTMLElement, root: HTMLElement): Spot {
  const trail: Spot['trail'] = [];
  for (let at = el; at !== root && at.parentElement; at = at.parentElement) trail.push({ parent: at.parentElement, index: [...at.parentElement.children].indexOf(at) });
  return { el, trail };
}
/** The control at that place now, else the next one, else the one before; never one outside the part of the screen that scrolls. */
function instead({ trail }: Spot): HTMLElement | null {
  for (const { parent, index } of trail) {
    if (!parent.isConnected) continue;
    const all = [...parent.querySelectorAll<HTMLElement>(CONTROLS)].filter(usable), here = parent.children[index];
    const next = here && all.find(c => here.contains(c) || !!(here.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING));
    if (next ?? all.length) return next || all[all.length - 1];
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return null;
  }
  return null;
}
export function useKeptFocus(area: RefObject<unknown>) {
  useEffect(() => {
    const root = area.current as HTMLElement | null; if (Platform.OS !== 'web' || !root || typeof MutationObserver === 'undefined') return;
    let screen: Spot | null = null, sheet: Spot | null = null, timer: ReturnType<typeof setTimeout> | undefined, tries = 0;
    const nowhere = () => !document.activeElement || document.activeElement === document.body;
    const mine = () => (dialog() ? sheet : screen), lost = (s: Spot | null) => !!s && (!s.el.isConnected || off(s.el));
    const forget = () => { if (dialog()) sheet = null; else screen = null; };
    const came = (e: FocusEvent) => {
      const el = e.target as HTMLElement, open = dialog(); tries = 0;
      if (open?.contains(el)) sheet = el === open ? null : spot(el, open); else if (root.contains(el)) screen = el === root ? null : spot(el, root);
    };
    // A tap on an empty place, or Escape: the coach let go of it, so it stays let go. Asked a moment later, when a removed control is really gone.
    const went = () => queueMicrotask(() => { const s = mine(); if (s && nowhere() && !lost(s)) forget(); });
    const settle = () => {
      timer = undefined; const s = mine(); if (!s || !nowhere() || !document.hasFocus()) return;
      if (s.el.isConnected) { if (!off(s.el)) s.el.focus({ preventScroll: true }); return; } // still switched off: the next change asks again
      const to = instead(s); if (to) { to.focus({ preventScroll: true }); return; }
      if (++tries < TRIES) timer = setTimeout(settle, WAIT_MS); else { forget(); if (!dialog()) root.focus({ preventScroll: true }); }
    };
    const changed = () => {
      const s = mine(); if (!s) return;
      if (!nowhere()) { if (s.el === document.activeElement) { const now = spot(s.el, dialog() ?? root); s.trail = now.trail; } return; }
      timer ??= setTimeout(settle, WAIT_MS);
    };
    const watch = new MutationObserver(changed); watch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'aria-disabled'] });
    document.addEventListener('focusin', came); document.addEventListener('focusout', went);
    return () => { clearTimeout(timer); watch.disconnect(); document.removeEventListener('focusin', came); document.removeEventListener('focusout', went); };
  }, [area]);
}
