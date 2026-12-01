import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { coachColors as c } from './coachTheme';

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
        aria-selected={on} aria-current={on ? 'page' : undefined} onPress={() => onSelect(tab)} style={[styles.item, on && styles.itemOn]}>
        <View testID="nav-glyph" style={post ? styles.postGlyph : styles.glyph}><Text style={[styles.glyphText, post && styles.postGlyphText]}>{GLYPH[tab]}</Text></View>
        <Text style={[styles.label, on && styles.labelOn]}>{tab}</Text>
      </Pressable>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', marginHorizontal: 10, marginBottom: 10, backgroundColor: '#111a24', borderWidth: 1, borderColor: '#24384a', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 4 },
  item: { flex: 1, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 2 },
  itemOn: { backgroundColor: '#1c2f40' },
  glyph: { height: 24, alignItems: 'center', justifyContent: 'center' },
  glyphText: { color: '#9eb2c4', fontSize: 16 },
  postGlyph: { width: 46, height: 34, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
  postGlyphText: { color: c.black, fontSize: 22, lineHeight: 26 },
  label: { color: '#9eb2c4', fontSize: 11, fontWeight: '600' },
  labelOn: { color: '#f9fbfd' },
});
