// The top bar and the bottom bar (V6-R-01, V6-R-02). Pure: src/v6/shell/Frame.tsx connects them.
import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, Pressable, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { Logo, T, Tap, useBottomSpace, useRoom, useTopSpace } from './kit';
import { v6Date } from './dates';
import { Icon, type IconName } from './icons';
import { useLook } from './look';
import { RingFace, RingGlow } from './ring';
import { TabIcon } from './tabPictures';

/** Today's date, still right when the app stays open past midnight. */
function useNow(): Date { const [now, setNow] = useState(() => new Date()); useEffect(() => { const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t); }, []); return now; }

/** What gives way, in this order, when the phone's own font is too wide for V6's line: the year, the sign, then the logo's size. The last one is V6's own again, on two lines: very large text. */
const GIVES = [{}, { year: false }, { year: false, sign: false }, { year: false, sign: false, logo: 0.92 }, { year: false, sign: false, logo: 0.82 }, { year: false, sign: false, logo: 0.74 }, {}] as readonly { year?: false; sign?: false; logo?: number }[];
/** How much has to give way, measured: how wide "Clean sans" is depends on the phone. Before anything is painted, so nothing jumps. A phone's app shrinks the logo itself (Logo). */
function useGives(key: string) {
  const bar = useRef<React.ComponentRef<typeof View>>(null), [now, setNow] = useState({ key, step: 0 }), [, look] = useState(0), step = now.key === key ? now.step : 0;
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    const things = [...((bar.current as unknown as HTMLElement | null)?.children ?? [])].map(e => e.getBoundingClientRect()), wraps = things.length > 1 && things[0].bottom <= things[things.length - 1].top;
    if (wraps && step < GIVES.length - 1) setNow({ key, step: step + 1 });
  });
  return { bar, gives: GIVES[step], again: () => look(n => n + 1) };
}
const AROUND = { top: 4, right: 4, bottom: 4, left: 4 };
export function TopBar({ timeZone, waiting, onBell, onMenu, now: fixed }: { timeZone?: string; waiting: boolean; onBell: () => void; onMenu: () => void; now?: Date }) {
  const { c, t, chosen } = useLook(), top = useTopSpace(), { width } = useWindowDimensions(), live = useNow(), now = fixed ?? live, room = useRoom('100%');
  const round: ViewStyle = { width: 38, height: 38, borderRadius: 19, backgroundColor: c.chip, alignItems: 'center', justifyContent: 'center' };
  // Narrower phones have less room between the things (V6's 8), then none for the year, then none for the sign. "Wed, 30 Dec" is the widest day.
  const day = v6Date(now, { timeZone, year: false }), { bar, gives, again } = useGives(`${width} ${chosen.font} ${day}`), date = v6Date(now, { timeZone, year: width >= 375 && gives.year !== false }), gap = width < 380 ? 6 : 8;
  return <View ref={bar} onLayout={again /* the font has arrived, or the text has grown */} testID="v6-topbar" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap, paddingTop: top + 10, paddingHorizontal: 16, paddingBottom: 6 }}>
    <View style={[{ flex: 1 }, room]}><Logo fit size={23 * (gives.logo ?? 1)} /></View><T size={12} color={c.date} numberOfLines={1}>{width < 350 || gives.sign === false ? date : `📅 ${date}`}</T>
    <Tap accessibilityLabel={t('common.notifications')} accessibilityHint={waiting ? t('shell.something-waits') : undefined} reach={AROUND} onPress={onBell} style={round}><T size={16}>🔔</T>{waiting && <View testID="v6-bell-dot" style={{ position: 'absolute', top: 7, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: c.dot }} />}</Tap>
    <Tap accessibilityLabel={t('common.menu')} reach={{ ...AROUND, left: 3 }} onPress={onMenu} style={round}><T size={20}>☰</T></Tap>
  </View>;
}
const TAB_ITEMS = [['today', 'common.today'], ['classes', 'common.classes'], ['students', 'common.students'], ['feedback', 'common.feedback']] as const;
export type BarTab = typeof TAB_ITEMS[number][0];
/** What Record does here (V6-R-75). The shell says it once, so every screen that draws the bar has the same button. */
export const RecordHere = createContext<() => void>(() => undefined);
/** Higher than this and the tabs stand on two lines (very large text): then Record stays inside the bar instead of standing over the line above it. */
const TWO_LINES = 120, CAMERA: IconName = 'camera', MICROPHONE: IconName = 'microphone';
export function BottomBar({ tab, onTab }: { tab: BarTab | null; onTab: (tab: BarTab) => void }) {
  const { c, t } = useLook(), bottom = useBottomSpace(), room = useRoom(), { width } = useWindowDimensions(), record = useContext(RecordHere), [word, setWord] = useState(0), [folded, setFolded] = useState('');
  // Folded, two tabs stand on each side of Record, so it stays in the middle (QA-DEF-15030). Folded the bar is always high, so its height cannot say when one line is enough again: other words or another width are tried on one line first.
  // On one line the bar is asked for its height after every change. Its own layout event is only a sign to ask again: it may come before or after the words' event, and not at all where the bar broken by itself is as high as the folded one.
  const now = `${word}|${width}`, tall = folded === now, bar = useRef<React.ComponentRef<typeof View>>(null), [high, setHigh] = useState(0);
  useLayoutEffect(() => { if (tall) return; let live = true; bar.current?.measure((_x, _y, _w, h) => { if (live && h > TWO_LINES) setFolded(now); }); return () => { live = false; }; }, [now, tall, high]);
  const item = ([id, name]: typeof TAB_ITEMS[number]) => { const on = id === tab;
    return <Pressable key={id} accessibilityRole="button" aria-current={on ? 'page' : undefined} accessibilityState={{ selected: on }} onPress={() => onTab(id)} style={[{ alignItems: 'center', gap: 3, paddingVertical: 6 }, !tall && { flex: 1 }, room]}>
      <View aria-hidden style={{ width: 48, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.tabOn : undefined }}><TabIcon name={id} on={on} /></View><View onLayout={id === 'today' ? e => setWord(Math.round(e.nativeEvent.layout.height)) : undefined}><T size={11} weight={on ? 700 : 400} color={on ? c.main : c.muted}>{t(name)}</T></View>
      {on && <View style={{ position: 'absolute', bottom: -2, width: 34, height: 3, borderRadius: 3, backgroundColor: c.main }} />}</Pressable>; };
  const side = (from: number) => { const two = TAB_ITEMS.slice(from, from + 2).map(item); return tall ? <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0 }}>{two}</View> : two; };
  return <View ref={bar} testID="v6-bottombar" role="navigation" accessibilityLabel={t('common.main')} onLayout={e => setHigh(e.nativeEvent.layout.height)} style={[{ zIndex: 2, flexDirection: 'row', flexWrap: tall ? 'nowrap' : 'wrap', paddingTop: 6, paddingHorizontal: 8, paddingBottom: Math.max(12, bottom), borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.nav }, Platform.OS === 'web' && { backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' } as ViewStyle]}>
    {side(0)}<RecordButton tall={tall} onPress={record} />{side(2)}
  </View>;
}
/** White, in the middle, 20 points above the bar, with the turning ring. An action: never the page the coach is on. */
function RecordButton({ tall, onPress }: { tall: boolean; onPress: () => void }) {
  const { c, t } = useLook();
  // Only what is seen can be tapped: V6's button has an empty top above its ring, which would take the taps of a main button that ends there (Feedback at 430).
  return <Pressable testID="v6-record" pointerEvents="box-none" accessibilityRole="button" accessibilityLabel={t('rec.button-label')} aria-haspopup="dialog" onPress={onPress} style={{ flexGrow: 0, flexShrink: 0, flexBasis: 78, justifyContent: 'flex-end', marginTop: tall ? 6 : -20, ...(tall && { alignSelf: 'center' }), zIndex: 0, ...(Platform.OS === 'web' && { isolation: 'isolate' }) as object }}><View style={{ alignItems: 'center', gap: 5, paddingBottom: 6 }}>
    <RingGlow style={{ left: 0, right: 0, bottom: 24 }} />
    <RingFace style={{ height: 50, gap: 4, paddingHorizontal: 7 }}><Icon name={CAMERA} size={22} color={c.recordInk} stroke={2} /><View style={{ width: 1, height: 20, backgroundColor: c.recordInk, opacity: 0.27 }} /><Icon name={MICROPHONE} size={20} color={c.recordInk} stroke={2} /></RingFace>
    <T aria-hidden size={11} weight={800} color={c.accent}>{t('rec.record')}</T></View></Pressable>;
}
