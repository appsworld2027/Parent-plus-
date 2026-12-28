// How far above the bottom a short message stands: over the bottom menu, and over the fixed button bar where there is one (V6: 84 above the menu's top or the page's end; V6.5: 88 and 148 with the bar).
import { useSyncExternalStore } from 'react';

/** The menu with Record and its larger pictures (V6.6; 76 in V6.5). */
export const BAR_HEIGHT = 81;
let high = 0; const heard = new Set<() => void>();
/** The fixed bar's own height, 0 without one. */
export const dockShown = { set: (h: number) => { if (h !== high) { high = h; heard.forEach(f => f()); } }, get: () => high };
export const useDockShown = () => useSyncExternalStore(f => { heard.add(f); return () => { heard.delete(f); }; }, dockShown.get, () => 0);
export const toastBottom = ({ menu, dock, inset }: { menu: boolean; dock: number; inset: number }) => { const under = menu ? BAR_HEIGHT + Math.max(0, inset - 12) : 0; return dock ? under + dock + (menu ? 6 : 13) : under + 84; };
