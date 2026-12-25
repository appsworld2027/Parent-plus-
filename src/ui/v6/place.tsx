// A screen as a named place, for someone who cannot see it change: the only main part of the page, with the focus and its name when it opens.
// That name may be a child's or a class's, so it is only spoken; the page title comes from titles.ts and never holds a name.
// The name is the screen's level 1 heading (T in kit.tsx) or, on a tab, the tab's. Nothing here is drawn.
import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, View, type ViewStyle } from 'react-native';
import { useKeptFocus } from './keptFocus';
import { useLook } from './look';
import { SCREEN_TITLES } from './titles';

/** The level a heading has when it does not say. A screen without bars has one heading and it names the screen, so its frame says 1. */
export const HeadingLevel = createContext<1 | 2>(2);
const Naming = createContext<((name: string) => void) | null>(null);
/** Gives the screen its name. An empty name changes nothing. */
export function useScreenName(name: string) {
  const say = useContext(Naming);
  useLayoutEffect(() => { if (name) say?.(name); }, [name, say]);
}
export function ScreenName({ name }: { name: string }) { useScreenName(name); return null; }

const NO_RING = Platform.OS === 'web' ? { outlineStyle: 'none' } as unknown as ViewStyle : undefined;
const WAIT_MS = 100, TRIES = 10; // a sheet that is still fading out holds the focus for a moment
let opened = false; // the very first screen is read by itself
/** `id`: another id is another screen. `ownTitle`: the page title belongs to someone else (the parent page). Inside another place it is only its children. */
export function Place(props: React.PropsWithChildren<{ id: string; ownTitle?: boolean }>) { return useContext(Naming) ? <>{props.children}</> : <Outer {...props} />; }
function Outer({ id, ownTitle = false, children }: React.PropsWithChildren<{ id: string; ownTitle?: boolean }>) {
  const area = useRef<React.ComponentRef<typeof View>>(null), said = useRef(''), shown = useRef<string | null>(null), [name, setName] = useState(''), { t } = useLook(), app = t('shell.coach-plus'), kind = SCREEN_TITLES[id], title = kind ? `${t(kind, { name: '' })} · ${app}` : app;
  const [say] = useState(() => (next: string) => { said.current = next; setName(next); });
  useEffect(() => { if (Platform.OS === 'web' && !ownTitle) document.title = title; }, [title, ownTitle]);
  useKeptFocus(area);
  useEffect(() => {
    if (!name || said.current !== name) return; // the name of the screen before
    const fresh = shown.current !== id; shown.current = id;
    if (Platform.OS !== 'web') { if (fresh && opened) AccessibilityInfo.announceForAccessibility(name); opened = true; return; }
    const el = area.current as unknown as HTMLElement | null; if (!el) return;
    let tries = 0, timer: ReturnType<typeof setTimeout> | undefined;
    const take = () => {
      const at = document.activeElement as HTMLElement | null, free = !at || at === document.body || at === el;
      if (at?.matches('input,textarea,[contenteditable=true]') && el.contains(at)) return; // someone is typing
      if (!fresh && !free) return;
      if (at === el) el.blur(); // the same place with another name is said again
      el.focus({ preventScroll: true });
      if (document.activeElement !== el && ++tries < TRIES) timer = setTimeout(take, WAIT_MS);
    };
    take();
    return () => clearTimeout(timer);
  }, [id, name]);
  useEffect(() => () => { if (Platform.OS === 'web' && !ownTitle) document.title = app; }, [app, ownTitle]);
  return <Naming.Provider value={say}><View ref={area} role="main" tabIndex={-1} aria-label={name || undefined} style={[{ flex: 1 }, NO_RING]}>{children}</View></Naming.Provider>;
}
/** The level 1 heading of a screen whose name V6 does not draw (Today). */
export function UnseenHeading({ name }: { name: string }) { useScreenName(name); return Platform.OS === 'web' ? <View role="heading" aria-level={1} aria-label={name} /> : null; }
