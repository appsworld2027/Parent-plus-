// Back, in one place: while something is open, the browser's Back and the phone's Back button close it, and nothing leaves the app (QA-DEF-13334, Q280 round 2).
import { useEffect, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';
import { SCREEN, SHEET, STEP, createBack, type Browser, type Layer } from './backStack';

export { SCREEN, SHEET, STEP };
const page = Platform.OS === 'web' && typeof window !== 'undefined' && !!window.history ? window : null;
const browser: Browser | null = page && {
  state: () => page.history.state, push: state => page.history.pushState(state, '', page.location.href), go: by => page.history.go(by),
  listen: heard => page.addEventListener('popstate', e => heard(e.state)),
};
const kept = () => typeof (browser?.state() as { v6?: unknown } | null | undefined)?.v6 === 'number';
let made: ReturnType<typeof createBack> | undefined;
/** Made with the first V6 screen that can be closed, so the earlier app keeps the browser's own Back. */
function back() {
  if (!made) { const b = made = createBack(browser); if (Platform.OS !== 'web') BackHandler.addEventListener('hardwareBackPress', () => b.press()); }
  return made;
}
/** While this is shown the app is opening: what was open before is about to come back (backStack.ts, `hold`). */
export function useOpening(on = true) { useEffect(() => on ? back().hold() : undefined, [on]); }
/** While `depth` is more than 0, Back calls `close`. TitleBar, Sheet and the shell already do this; a screen needs it only for a Back it draws itself. */
export function useBack(level: number, close: (() => void) | undefined, depth = close ? 1 : 0) {
  const layer = useRef<Layer | null>(null), on = depth > 0;
  useEffect(() => { if (kept()) back(); }, []); // after a reload the app opens on its first screen: entries from before are given back
  useEffect(() => { if (!on) return; const l = layer.current = back().add(level, () => undefined, depth); return () => { layer.current = null; l.remove(); }; }, [on, level]); // eslint-disable-line react-hooks/exhaustive-deps -- the next effect keeps it up to date
  useEffect(() => { if (close) layer.current?.set(close, depth); });
}
