// The keyboard's place when an answer takes away the control that was just used (QA-DEF-13528): a class that is cancelled, a fee that is paid, a Continue that is switched off while it saves.
// The browser then puts the focus nowhere. Here it goes back to the same control when it works again, or to the same item (`item` on ListRow and Card: one child's fee, one class). When that is gone too it goes to the part of the screen
// it stood in, and Tab goes on from there. Never to a control of another item: a second Enter would record another child's fee or remove another class (review of #827).
// For the same reason a key that is held down presses a control once. Web only: a phone's own reader keeps its place itself.
import { useEffect, type RefObject } from 'react';
import { Platform } from 'react-native';

const CONTROLS = 'button,a[href],[role=button],[role=radio],[role=checkbox],[role=switch],[role=link],[role=tab]'; // no field: a phone would open its keyboard
const WAIT_MS = 120, TRIES = 12; // a new screen, a closing sheet or a new list comes first
/** A control, the item it belongs to, and the parts of the screen around it from the inside out. */
type Spot = { el: HTMLElement; item?: string; around: HTMLElement[] };

const off = (el: Element) => el.matches(':disabled,[aria-disabled=true]'), dialog = () => [...document.querySelectorAll<HTMLElement>('[role=dialog]')].pop() ?? null;
const usable = (el: HTMLElement) => !off(el) && el.tabIndex >= 0 && !el.closest('[aria-hidden=true]') && el.getClientRects().length > 0;
function spot(el: HTMLElement, root: HTMLElement): Spot {
  const around: HTMLElement[] = []; for (let at = el.parentElement; at; at = at.parentElement) { around.push(at); if (at === root) break; }
  return { el, item: el.closest<HTMLElement>('[data-v6item]')?.dataset.v6item, around };
}
/** Takes the focus without being a stop of its own: only until it is left. */
function rest(el: HTMLElement) {
  if (!el.hasAttribute('tabindex')) { el.tabIndex = -1; const line = el.style.outline; el.style.outline = 'none'; el.addEventListener('blur', () => { el.removeAttribute('tabindex'); el.style.outline = line; }, { once: true }); }
  el.focus({ preventScroll: true });
}
/** The same item, or else the part it stood in. */
function instead({ item, around }: Spot, root: HTMLElement) {
  const same = item === undefined ? undefined : [...root.querySelectorAll<HTMLElement>('[data-v6item]')].find(e => e.dataset.v6item === item);
  if (same) { const control = same.matches(CONTROLS) && usable(same) ? same : [...same.querySelectorAll<HTMLElement>(CONTROLS)].find(usable); if (control) control.focus({ preventScroll: true }); else rest(same); return; }
  rest(around.find(e => e.isConnected && root.contains(e)) ?? root);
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
      if (++tries < TRIES && document.querySelector('[data-testid=v6-loading]')) { timer = setTimeout(settle, WAIT_MS); return; } // the list is being read again
      instead(s, dialog() ?? root);
    };
    const changed = () => {
      const s = mine(); if (!s) return;
      if (!nowhere()) { if (s.el === document.activeElement) Object.assign(s, spot(s.el, dialog() ?? root)); return; }
      timer ??= setTimeout(settle, WAIT_MS);
    };
    // Before anything else hears it: a held key would press again, also a control that has the focus only since.
    const held = (e: KeyboardEvent) => { if (e.repeat && (e.key === 'Enter' || e.key === ' ') && (e.target as Element).matches?.(CONTROLS)) { e.preventDefault(); e.stopPropagation(); } };
    const watch = new MutationObserver(changed); watch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'aria-disabled'] });
    document.addEventListener('focusin', came); document.addEventListener('focusout', went); document.addEventListener('keydown', held, true);
    return () => { clearTimeout(timer); watch.disconnect(); document.removeEventListener('focusin', came); document.removeEventListener('focusout', went); document.removeEventListener('keydown', held, true); };
  }, [area]);
}
