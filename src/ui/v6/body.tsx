// Measures a screen's body and applies fit.ts: the fixed bar for the main button, a list that scrolls inside itself, closer spacing (V6.5: CHG-27, 29, 31).
import React, { useContext, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, type LayoutChangeEvent } from 'react-native';
import { FixedContext, TightContext, type Box, type Fixed, type Place } from './dock';
import { useBottomSpace } from './kit';
import { TextSize, useLook } from './look';
import { ScreenFailed } from './states';
import { BAR_HEIGHT, dockShown } from './toastPlace';
import { Calm, START_FIT, fit, type Fit, type Measured } from './fit';

const WEB = Platform.OS === 'web', TOP = 11, UNDER = 20, OPENS_MS = 1000, AGAIN_MS = 500;
/** How long the app has run: the coach may set the phone's date while it is open. */
const clock = () => performance.now();
type Rect = { y: number; height: number };
/** Where a box stands inside another one. A browser answers at once, before anything is painted; a phone a moment later. */
function read(box: Box | null, within: Box | null, then: (r: Rect | null) => void) {
  if (!box || !within) { then(null); return; }
  if (WEB) { if (!(within as unknown as HTMLElement).contains(box as unknown as HTMLElement)) { then(null); return; } // drawn on a sheet over the screen
    const a = (box as unknown as HTMLElement).getBoundingClientRect(), b = (within as unknown as HTMLElement).getBoundingClientRect(); then({ y: a.top - b.top, height: a.height }); return; }
  box.measureLayout(within as never, (_x, y, _w, height) => then({ y, height }), () => then(null));
}
export class Fitting implements Fixed {
  actions = new Map<string, Place>(); list: Fixed['list'] = null; docked: string | null = null; high: number | null = null; state: Fit = START_FIT;
  area = React.createRef<Box>(); content: Box | null = null; bar = 0; under = UNDER;
  private heard = new Set<() => void>(); private n = 0; private busy = false; private again = false; private calm = new Calm(); private focus = false;
  subscribe = (f: () => void) => { this.heard.add(f); return () => { this.heard.delete(f); }; };
  version = () => this.n;
  /** The last decision that is really on the screen. Measured before that, closer spacing seems to save nothing, and the screen would go to and fro. */
  applied = '';
  shown = () => `${this.state.tight ? 't' : ''}${this.docked ? 'd' : ''}`;
  drawn = () => { this.n++; this.heard.forEach(f => f()); };
  /** Until when the spacing may still change: while the screen opens, and just after the coach has done something. */
  private until = clock() + OPENS_MS; private size = 0; reading = false;
  moved = (ms = OPENS_MS) => { this.until = Math.max(this.until, clock() + ms); };
  look = () => {
    if (this.busy) { this.again = true; return; } this.busy = true;
    const got: { area?: Rect | null; content?: Rect | null; own?: Rect | null; natural?: Rect | null; at: [string, Place, Rect][] } = { at: [] }, places = [...this.actions]; let open = 4 + places.length;
    const one = () => { if (--open) return; this.busy = false; this.decide(got); if (this.again) { this.again = false; this.look(); } };
    read(this.area.current, this.area.current, r => { got.area = r; one(); }); read(this.content, this.content, r => { got.content = r; one(); });
    read(this.list?.box.current ?? null, this.content, r => { got.own = r; one(); }); read(this.list?.inner.current ?? null, this.list?.box.current ?? null, r => { got.natural = r; one(); });
    for (const [id, p] of places) read(p.box.current, this.content, r => { if (r) got.at.push([id, p, r]); one(); });
  };
  private decide({ area, content, own, natural, at }: { area?: Rect | null; content?: Rect | null; own?: Rect | null; natural?: Rect | null; at: [string, Place, Rect][] }) {
    if (!area?.height || !content || this.applied !== this.shown()) return;
    for (const [id, p, r] of at) if (id !== this.docked) p.height = r.height;
    const last = at.filter(x => x[1].height > 0).sort((a, b) => a[2].y - b[2].y).pop(), was = this.docked;
    const m: Measured = { area: area.height, content: content.height, bar: (was && this.bar) || (last ? last[1].height + TOP + this.under : 0),
      ...(last && { action: { y: last[2].y, height: last[1].height } }), ...(this.list && own && natural && { list: { own: own.height, natural: natural.height, min: this.list.min, fill: this.list.fill } }) };
    // Another button has become the last one: the old one goes back to its place first.
    const next = was && last?.[0] !== was ? { ...this.state, docked: false } : fit({ ...this.state, docked: !!was }, m, this.reading || clock() < this.until || area.height !== this.size); this.size = area.height;
    next.docked = this.calm.keep(!!was, next.docked, `${Math.round(area.height)} ${Math.round(content.height)}`, clock());
    const docked = next.docked ? last?.[0] ?? null : null, high = next.list, changed = docked !== this.docked || Math.abs((high ?? -1) - (this.high ?? -1)) > 0.5 || next.tight !== this.state.tight;
    if (WEB && docked !== this.docked) { const moved = this.actions.get((docked ?? was)!)?.box.current as unknown as HTMLElement | null, active = document.activeElement; this.focus = !!active && active !== document.body && (!!moved?.contains(active) || !!active.closest('[data-testid=v6-dock]')); }
    this.state = next; if (!changed) return;
    this.docked = docked; this.high = high; this.drawn();
  }
  /** The keyboard stays on a button that has just moved. */
  refocus() { if (!this.focus) return; this.focus = false; const root = this.area.current as unknown as HTMLElement | null, all = root?.querySelectorAll<HTMLElement>('[data-v6main]'); all?.[all.length - 1]?.focus({ preventScroll: true }); }
}
/** On the web a phone's keyboard lies over the page; how much of it, so that the bar can stand above it. */
function useKeyboard(): number {
  const [high, setHigh] = useState(0);
  useEffect(() => { const view = WEB && typeof window !== 'undefined' ? window.visualViewport : null; if (!view) return;
    const see = () => { const over = view.scale > 1.05 ? 0 : window.innerHeight - view.height - view.offsetTop; setHigh(over > 120 ? Math.round(over) : 0); }; // less is the browser's own bar
    view.addEventListener('resize', see); view.addEventListener('scroll', see); return () => { view.removeEventListener('resize', see); view.removeEventListener('scroll', see); }; }, []);
  return high;
}
/** In a browser the bar is a layer of its own. Otherwise the glass cards that end at it blur its button too, and a blue haze stands above the bar (seen in Chromium 1254, 26 Dec 2026). */
const LAYER = (WEB ? { willChange: 'transform' } : {}) as object;
function Dock({ fixed, menu }: { fixed: Fitting; /** The bottom menu follows. */ menu: boolean }) {
  useSyncExternalStore(fixed.subscribe, fixed.version, fixed.version);
  const { c } = useLook(), bottom = useBottomSpace(), under = menu ? TOP : Math.max(UNDER, bottom + 8), node = fixed.docked ? fixed.actions.get(fixed.docked)?.node : null; fixed.under = under;
  useLayoutEffect(() => { fixed.refocus(); });
  useEffect(() => { if (!node) { fixed.bar = 0; dockShown.set(0); } }, [node, fixed]); useEffect(() => () => dockShown.set(0), []);
  if (!node) return null;
  return <View testID="v6-dock" onLayout={(e: LayoutChangeEvent) => { fixed.bar = e.nativeEvent.layout.height; dockShown.set(fixed.bar); fixed.look(); }}
    style={{ backgroundColor: c.base, borderTopWidth: 1, borderTopColor: c.line, paddingTop: TOP, paddingBottom: under, paddingHorizontal: 16, ...LAYER }}><TextSize>{node}</TextSize></View>;
}
/** How the scrolling part hands over what it scrolls: a browser and a phone name it differently. */
type Inner = { scroll: (el: React.ComponentRef<typeof ScrollView> | null) => void; phone?: (el: Box | null) => void };
/** Around the scrolling part of a screen. `children` is told what to give the scrolling part. */
export function FixedArea({ menu, children }: { menu: boolean; children: (use: { tight: boolean; docked: boolean; onSize: () => void; inner: Inner }) => React.ReactNode }) {
  const [fixed] = useState(() => new Fitting()), over = useKeyboard(), lift = over ? Math.max(0, over - (menu ? BAR_HEIGHT : 0)) : 0;
  const state = useSyncExternalStore(fixed.subscribe, fixed.shown, fixed.shown), tight = state.includes('t'), docked = state.includes('d');
  const loading = useContext(ScreenFailed).state === 'loading'; useLayoutEffect(() => { fixed.reading = loading; fixed.moved(); }, [fixed, loading]);
  useLayoutEffect(() => { fixed.applied = state; fixed.look(); });
  const did = useMemo(() => ({ onStartShouldSetResponderCapture: () => { fixed.moved(); return false; }, ...(WEB && { onKeyDownCapture: () => fixed.moved() }) }) as object, [fixed]);
  const inner = useMemo<Inner>(() => ({ scroll: el => { if (WEB) fixed.content = (el as unknown as { getInnerViewRef?: () => Box } | null)?.getInnerViewRef?.() ?? null; }, phone: WEB ? undefined : el => { fixed.content = el; } }), [fixed]);
  return <FixedContext.Provider value={fixed}><TightContext.Provider value={tight}><View {...did} style={{ flex: 1, paddingBottom: lift }}><View ref={fixed.area} onLayout={fixed.look} style={{ flex: 1 }}>
    {children({ tight, docked, onSize: fixed.look, inner })}<Dock fixed={fixed} menu={menu} /></View></View></TightContext.Provider></FixedContext.Provider>;
}
/** The body of a screen outside the shell (setup, an invitation, an assistant): it has no menu. */
export function PlainBody({ children, bottom = 0, testID, scrollRef }: React.PropsWithChildren<{ /** The phone's own space at the bottom. */ bottom?: number; testID?: string; scrollRef?: React.RefObject<React.ComponentRef<typeof ScrollView> | null> }>) {
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><FixedArea menu={false}>{({ tight, docked, onSize, inner }) => <ScrollView ref={el => { inner.scroll(el); if (scrollRef) scrollRef.current = el; }} innerViewRef={inner.phone as never} onContentSizeChange={onSize} testID={testID} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }}
    contentContainerStyle={{ paddingTop: 6, paddingHorizontal: 16, paddingBottom: docked ? 12 : (tight ? 10 : 22) + bottom }}>{children}</ScrollView>}</FixedArea></KeyboardAvoidingView>;
}
export type Reveal = { /** Brings a row into view inside the list. */ reveal: (index: number) => void };
/** A list, or with `fill` a preview, that scrolls inside itself when the screen is full, so that what follows stays in sight. Never lower than `min`. One in a screen. */
export const ScrollInside = React.forwardRef<Reveal, React.PropsWithChildren<{ min: number; /** What a screen reader calls it. */ label: string; /** Takes all the free space. */ fill?: boolean; testID?: string; onTouched?: () => void }>>(function ScrollInside({ min, label, fill = false, testID = 'v6-inside', onTouched, children }, ref) {
  const fixed = useContext(FixedContext), box = useRef<Box>(null), inner = useRef<Box>(null), scroll = useRef<React.ComponentRef<typeof ScrollView>>(null), rows = useRef<(Box | null)[]>([]), at = useRef(0);
  const high = useSyncExternalStore(fixed?.subscribe ?? (() => () => undefined), () => fixed?.high ?? undefined, () => undefined);
  useLayoutEffect(() => { if (!fixed) return; fixed.list = { box, inner, min, fill }; fixed.look(); return () => { fixed.list = null; fixed.look(); }; }, [fixed, min, fill]);
  /** Where the list really stands: a browser that makes it higher or lower moves it without always saying so. */
  const stands = () => (WEB ? (scroll.current as unknown as { getScrollableNode?: () => HTMLElement } | null)?.getScrollableNode?.()?.scrollTop : undefined) ?? at.current;
  const asked = useRef({ index: -1, until: 0 }), show = useRef((index: number) => { read(rows.current[index], inner.current, row => read(box.current, box.current, own => { if (!row || !own) return;
    const low = row.y + row.height - own.height, now = stands(); if (low > now + 0.5) scroll.current?.scrollTo({ y: low, animated: false }); else if (row.y < now) scroll.current?.scrollTo({ y: row.y, animated: false }); })); }).current;
  useImperativeHandle(ref, () => ({ reveal: index => { asked.current = { index, until: clock() + AGAIN_MS }; requestAnimationFrame(() => show(index)); } }), [show]);
  // Adding a row can change how high the list is a moment later (closer spacing, the button into the bar): the row that was asked for is brought into view again.
  useLayoutEffect(() => { const { index, until } = asked.current; if (index < 0 || clock() > until) return; const frame = requestAnimationFrame(() => show(index)); return () => cancelAnimationFrame(frame); }, [high, show]);
  const web = WEB ? { tabIndex: 0 as const } : {};
  return <View ref={box} testID={testID} role="group" accessibilityLabel={label} style={{ height: high, minHeight: 0 }}>
    <ScrollView ref={scroll} {...web} nestedScrollEnabled keyboardShouldPersistTaps="handled" onScrollBeginDrag={onTouched} scrollEventThrottle={32} onScroll={e => { at.current = e.nativeEvent.contentOffset.y; }} style={high === undefined ? { flexGrow: 0 } : { flex: 1 }}>
      <View ref={inner} onLayout={fixed?.look}>{React.Children.map(children, (row, i) => (row ? <View ref={el => { rows.current[i] = el; }}>{row}</View> : null))}</View></ScrollView></View>;
});
