import React from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { Text } from './Typography';
import { coachV4 as v4 } from './coachTheme';

// Coach Plus V3 bottom navigation (prototype b.shell.js + 0.css #nav).
export type NavTab = 'Today' | 'Schedule' | 'Post' | 'Students' | 'Fees';
export type NavRole = 'Owner' | 'Admin' | 'Coach';
const GLYPH: Record<NavTab, string> = { Today: '⌂', Schedule: '▦', Post: '', Students: '☺', Fees: '₹' };
// FB19 C24: the centre tab is "Collect Feedback" (screen 'Post' internally). Its ACCESSIBLE name stays "Post" because the locked
// acceptance specs find the tab by that exact name (getByRole('tab', { name: 'Post', exact: true })); a contract PR can rename it.
const VISIBLE: Partial<Record<NavTab, string>> = { Post: 'Collect Feedback' };
// One circle made of two joined half-circles: a camera on the left half, a recorder (microphone) on the right half.
const CAMERA_RECORDER = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 38 38"><path d="M19 1a18 18 0 0 0 0 36z" fill="#FFFFFF"/><path d="M19 1a18 18 0 0 1 0 36z" fill="#CFE3FF"/><path d="M19 1v36" stroke="#0C1722" stroke-width="1.2"/><g fill="none" stroke="#0C1722" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="14" width="12" height="9" rx="2"/><circle cx="11" cy="18.5" r="2.4"/><path d="M8.5 14v-1.8h5V14"/><rect x="25" y="9.5" width="6" height="11" rx="3"/><path d="M22.5 18a5.5 5.5 0 0 0 11 0M28 23.5v3.5M25 27h6"/></g></svg>`;

// V3 hides Fees from the Coach role; every other role sees all five.
export function navTabsFor(role: NavRole): NavTab[] {
  const all: NavTab[] = ['Today', 'Schedule', 'Post', 'Students', 'Fees'];
  return role === 'Coach' ? all.filter(t => t !== 'Fees') : all;
}

// QA-DEF-2209: below 300 CSS px (a phone at 200% zoom) five labels cannot fit, so the tabs show their icons
// only; each tab keeps its full accessible name. Above it, the full label shows (never truncated).
export const compactNav = (width: number) => width > 0 && width < 300; // 0 = size unknown (server render): show labels
export function CoachBottomNav({ role = 'Owner', current, onSelect, width }: { role?: NavRole; current: string; onSelect: (tab: NavTab) => void; width?: number }) {
  const window = useWindowDimensions();
  const compact = compactNav(width ?? window.width);
  return <View accessibilityRole="tablist" style={styles.nav}>
    {navTabsFor(role).map(tab => {
      const on = current === tab, post = tab === 'Post';
      return <Pressable key={tab} accessibilityRole="tab" accessibilityLabel={tab} accessibilityState={{ selected: on }}
        aria-selected={on} aria-current={on ? 'page' : undefined} onPress={() => onSelect(tab)}
        // QA-DEF-2203: Space activates a tab as Enter does (ARIA tab pattern). Web only; native uses the accessibility action.
        {...({ onKeyDown: (e: { key?: string; nativeEvent?: { key?: string }; preventDefault?: () => void }) => { if ((e.nativeEvent?.key ?? e.key) === ' ') { e.preventDefault?.(); onSelect(tab); } } } as object)} style={[styles.item, on && styles.itemOn]}>
        <View testID="nav-glyph" style={post ? styles.postGlyph : styles.glyph}>{post
          ? <View testID="nav-camera-recorder"><SvgXml accessible={false} aria-hidden width={38} height={38} xml={CAMERA_RECORDER} /></View>
          : <Text style={[styles.glyphText, on && styles.glyphTextOn]}>{GLYPH[tab]}</Text>}</View>
        {!compact && <Text accessible={false} style={[styles.label, on && styles.labelOn, post && styles.labelLong]}>{VISIBLE[tab] ?? tab}</Text>}
      </Pressable>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', marginHorizontal: 10, marginBottom: 10, backgroundColor: v4.color.navBg, borderWidth: 1, borderColor: v4.color.line, borderRadius: v4.radius.nav, paddingVertical: 6, paddingHorizontal: 4 },
  item: { flex: 1, minWidth: 0, minHeight: 48, borderRadius: v4.radius.navItem, alignItems: 'center', justifyContent: 'center', gap: 2 },
  itemOn: { backgroundColor: v4.color.soft },
  glyph: { height: 24, alignItems: 'center', justifyContent: 'center' },
  glyphText: { color: v4.color.mut, fontSize: v4.size.navGlyph },
  glyphTextOn: { color: v4.color.ink },
  postGlyph: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.53, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  label: { color: v4.color.mut, fontSize: v4.size.navLabel, fontWeight: '600' },
  labelOn: { color: v4.color.ink },
  labelLong: { fontSize: 10, lineHeight: 11, textAlign: 'center' },
});
