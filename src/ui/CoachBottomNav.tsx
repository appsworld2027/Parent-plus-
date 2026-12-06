import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { coachColors as c, coachV4 as v4 } from './coachTheme';

// Coach Plus V3 bottom navigation (prototype b.shell.js + 0.css #nav).
export type NavTab = 'Today' | 'Schedule' | 'Post' | 'Students' | 'Fees';
export type NavRole = 'Owner' | 'Admin' | 'Coach';
const GLYPH: Record<NavTab, string> = { Today: '⌂', Schedule: '▦', Post: '+', Students: '☺', Fees: '₹' };

// V3 hides Fees from the Coach role; every other role sees all five.
export function navTabsFor(role: NavRole): NavTab[] {
  const all: NavTab[] = ['Today', 'Schedule', 'Post', 'Students', 'Fees'];
  return role === 'Coach' ? all.filter(t => t !== 'Fees') : all;
}

export function CoachBottomNav({ role = 'Owner', current, onSelect }: { role?: NavRole; current: string; onSelect: (tab: NavTab) => void }) {
  return <View accessibilityRole="tablist" style={styles.nav}>
    {navTabsFor(role).map(tab => {
      const on = current === tab, post = tab === 'Post';
      return <Pressable key={tab} accessibilityRole="tab" accessibilityLabel={tab} accessibilityState={{ selected: on }}
        aria-selected={on} aria-current={on ? 'page' : undefined} onPress={() => onSelect(tab)}
        // QA-DEF-2203: Space activates a tab as Enter does (ARIA tab pattern). Web only; native uses the accessibility action.
        {...({ onKeyDown: (e: { key?: string; nativeEvent?: { key?: string }; preventDefault?: () => void }) => { if ((e.nativeEvent?.key ?? e.key) === ' ') { e.preventDefault?.(); onSelect(tab); } } } as object)} style={[styles.item, on && styles.itemOn]}>
        <View testID="nav-glyph" style={post ? styles.postGlyph : styles.glyph}><Text style={[styles.glyphText, on && styles.glyphTextOn, post && styles.postGlyphText]}>{GLYPH[tab]}</Text></View>
        <Text numberOfLines={1} style={[styles.label, on && styles.labelOn]}>{tab}</Text>
      </Pressable>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', marginHorizontal: 10, marginBottom: 10, backgroundColor: v4.color.navBg, borderWidth: 1, borderColor: v4.color.line, borderRadius: v4.radius.nav, paddingVertical: 6, paddingHorizontal: 4 },
  item: { flex: 1, minWidth: 0, minHeight: 48, paddingHorizontal: 2, borderRadius: v4.radius.navItem, alignItems: 'center', justifyContent: 'center', gap: 2 },
  itemOn: { backgroundColor: v4.color.soft },
  glyph: { height: 24, alignItems: 'center', justifyContent: 'center' },
  glyphText: { color: v4.color.mut, fontSize: v4.size.navGlyph },
  glyphTextOn: { color: v4.color.ink },
  postGlyph: { width: 46, height: 34, borderRadius: v4.radius.navItem, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.53, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  postGlyphText: { color: c.black, fontSize: 26, lineHeight: 30 },
  label: { color: v4.color.mut, fontSize: v4.size.navLabel, fontWeight: '600', maxWidth: '100%', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' } as object,
  labelOn: { color: v4.color.ink },
});
