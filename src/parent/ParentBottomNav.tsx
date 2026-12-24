import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c, prototypeWeight } from '../ui/prototypeTheme';
import { PrototypeIcon } from '../ui/PrototypeIcon';
import { ParentCaptureRing } from './ParentDecor';

export type ParentTab = 'Home' | 'Week' | 'Together' | 'Explore';
const ICON: Record<ParentTab, 'home' | 'chart' | 'sun' | 'grid'> = { Home: 'home', Week: 'chart', Together: 'sun', Explore: 'grid' };
const ORDER: ParentTab[] = ['Home', 'Week', 'Together', 'Explore'];
const tabId = (tab: ParentTab) => `parent-nav-tab-${tab.toLowerCase()}`;

// QA-DEF-2209: below 320 CSS px (a 390 phone at 200% zoom is 195) four labels cannot fit beside the capture ring, so the
// tabs show icons only and the ring shrinks; each tab keeps its full accessible name. At 300 px "Together" has under 1 px to spare, hence the 320 margin.
export const compactParentNav = (width: number) => width > 0 && width < 320; // 0 = size unknown (server render)

// The same with larger text (QA-DEF-13745): the longest word, "Together", is 52 points wide at the usual size. The bar keeps 96 points for its line, its gaps and the ring; four tabs share the rest. A word may use the 3 points of the gap beside it, as it does on a 320 phone.
const LONGEST = 52, KEPT = 96, GAP = 3;
export const labelsFit = (width: number, longest: number) => !(width > 0) || longest <= (width - KEPT) / 4 + GAP;

/**
 * Parent bottom nav (Aurora prototype .bottomnav). QA-DEF-503: the capture button sits between Week and Together in
 * DOM and keyboard order but outside the tablist. The tablist element is empty and owns the four tabs by aria-owns,
 * so assistive technology sees exactly four tabs ("1 of 4" ... "4 of 4") and no button inside it.
 */
export function ParentBottomNav({ tab, onTab, onCapture, busy = false, captureDisabled = false, width, navStyle }: {
  tab: ParentTab; onTab: (tab: ParentTab) => void; onCapture: () => void; busy?: boolean; captureDisabled?: boolean; width?: number; navStyle?: StyleProp<ViewStyle>;
}) {
  const window = useWindowDimensions();
  // A phone tells its text size; a browser only shows how wide the words became. Measured once too wide, they come back when the bar has room for them.
  const [bar, setBar] = useState(0), [measured, setMeasured] = useState(0), wide = width ?? window.width, compact = compactParentNav(wide) || !labelsFit(bar || wide, Math.max(measured, LONGEST * (Platform.OS === 'web' ? 1 : window.fontScale)));
  const item = (value: ParentTab) => {
    const on = tab === value;
    return <Pressable key={value} nativeID={tabId(value)} accessibilityRole="tab" accessibilityLabel={`Parent ${value}`} accessibilityState={{ selected: on, disabled: busy }}
      aria-selected={on} disabled={busy} onPress={() => onTab(value)}
      {...(Platform.OS === 'web' ? { onKeyDown: (e: { key?: string; nativeEvent?: { key?: string }; preventDefault?: () => void }) => { if (!busy && ((e.nativeEvent?.key ?? e.key) === ' ' || (e.nativeEvent?.key ?? e.key) === 'Spacebar')) { e.preventDefault?.(); onTab(value); } } } : {})}
      style={s.item}>
      <PrototypeIcon name={ICON[value]} source="parent" size={23} strokeWidth={1.85} color={on ? c.white : '#7088a0'} />
      {!compact && <Text onLayout={e => { const w = e.nativeEvent.layout.width; setMeasured(now => Math.max(now, w)); }} style={[s.label, on && s.labelOn]}>{value}</Text>}
    </Pressable>;
  };
  return <View onLayout={e => setBar(e.nativeEvent.layout.width)} style={[s.nav, compact && s.navCompact, navStyle]}>
    {Platform.OS === 'web' && <View accessibilityRole="tablist" aria-owns={ORDER.map(tabId).join(' ')} style={s.owner} />}
    {item('Home')}{item('Week')}
    <Pressable accessibilityRole="button" accessibilityLabel="Log a family moment" disabled={captureDisabled || busy} onPress={onCapture}
      style={[s.capture, compact && s.captureCompact, (captureDisabled || busy) && s.disabled]}>
      <View style={compact ? s.ringCompact : undefined}><ParentCaptureRing /></View>
    </Pressable>
    {item('Together')}{item('Explore')}
  </View>;
}

const s = StyleSheet.create({
  nav: { position: 'relative', zIndex: 1, height: 72, flexDirection: 'row', alignItems: 'center', paddingVertical: 4, paddingHorizontal: 6, gap: 3, borderWidth: 1, borderRadius: 28, borderColor: '#253a4d', backgroundColor: '#0f1d2be8' },
  navCompact: { paddingHorizontal: 3, gap: 0 },
  owner: { position: 'absolute', width: 0, height: 0 },
  item: { flex: 1, minWidth: 24, alignItems: 'center', height: 57, gap: 5, justifyContent: 'center' },
  label: { fontSize: 10, lineHeight: 14, fontWeight: prototypeWeight(650), color: '#7088a0' },
  labelOn: { color: c.white },
  capture: { width: 70, height: 72, marginTop: -22, alignItems: 'center', justifyContent: 'center' },
  captureCompact: { width: 50, height: 50, marginTop: -14 },
  ringCompact: { transform: [{ scale: 0.6 }] },
  disabled: { opacity: 0.45 },
});
