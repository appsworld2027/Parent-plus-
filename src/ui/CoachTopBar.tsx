import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { coachColors as c, coachV4 as v4 } from './coachTheme';
import { PrototypeIcon } from './PrototypeIcon';
import { BrandLogo } from './BrandLogo';

// Coach Plus V3 top bar (prototype #top): back arrow, Coach Plus + academy and role, bell with count (opens Today), menu.
// QA-DEF-2902: onJourneys adds the v4 compass button (All coach journeys); App wires it.
type Props = { academy: string; role: string; count: number | 'loading' | 'error'; showBack?: boolean; onBack: () => void; onBell: () => void; onMenu: () => void; onJourneys?: () => void };

export function CoachTopBar({ academy, role, count, showBack = false, onBack, onBell, onMenu, onJourneys }: Props) {
  return <View style={s.bar}>
    {showBack && <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} style={s.ib}><PrototypeIcon name="back" size={20} color={c.white} /></Pressable>}
    <BrandLogo size={36} />
    <View style={s.who}>
      {/* QA-DEF-2209: wrap at 200% zoom instead of clipping to "C…" / "Fic…". */}
      <Text style={s.brand}>Coach Plus</Text>
      <View style={s.subRow}><Text style={s.sub}>{academy}</Text><Text style={s.sub}>{` · ${role}`}</Text></View>
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={count === 'error' ? 'Needs you could not be loaded' : count === 'loading' ? 'Checking what needs you' : count > 0 ? `${count} items need you` : 'Nothing needs you'} onPress={onBell} style={s.ib}>
      <Text style={s.glyph}>🔔</Text>
      {typeof count === 'number' && count > 0 && <View testID="bell-count" style={s.badge}><Text style={s.badgeText}>{count > 99 ? '99+' : count}</Text></View>}
    </Pressable>
    {onJourneys && <Pressable accessibilityRole="button" accessibilityLabel="All coach journeys" onPress={onJourneys} style={s.ib}><Text style={s.glyph}>🧭</Text></Pressable>}
    <Pressable accessibilityRole="button" accessibilityLabel="Menu" onPress={onMenu} style={s.ib}><Text style={s.glyph}>☰</Text></Pressable>
  </View>;
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  who: { flex: 1, minWidth: 0 },
  brand: { color: c.white, fontSize: 20, lineHeight: 24, fontWeight: '800', letterSpacing: -0.3 },
  subRow: { flexDirection: 'row', flexWrap: 'wrap' },
  sub: { color: v4.color.mut, fontSize: v4.size.topSub },
  ib: { width: 44, height: 44, borderRadius: 14, backgroundColor: v4.color.soft, borderWidth: 1, borderColor: v4.color.line, alignItems: 'center', justifyContent: 'center' },
  glyph: { color: c.white, fontSize: 18 },
  badge: { position: 'absolute', top: -6, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: v4.color.rose, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#000', fontSize: 10, fontWeight: '800' },
});
