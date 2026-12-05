import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { coachColors as c, coachV4 as v4 } from './coachTheme';
import { NOT_BUILT_KEYS, type MenuRow } from './menuRows';

// Coach Plus v4 list rows (prototype .list / .it / .av): rounded-square avatar initial, title, subtitle, chevron.
const AVATARS = [c.tangerine, c.mint, c.sun, c.blue, c.grape, c.rose];
export function MenuList({ rows, onOpen }: { rows: MenuRow[]; onOpen: (row: MenuRow) => void }) {
  return <View style={s.list}>
    {rows.map((r, i) => <Pressable key={r.key} accessibilityRole="button" accessibilityLabel={r.title} onPress={() => onOpen(r)} style={({ pressed }) => [s.row, i > 0 && s.divider, pressed && s.pressed]}>
      <View style={[s.avatar, { backgroundColor: AVATARS[i % AVATARS.length] }]}><Text style={s.initial}>{r.title.charAt(0)}</Text></View>
      <View style={s.text}>
        <Text style={s.title}>{r.title}</Text>
        <Text style={s.sub}>{r.subtitle}</Text>
      </View>
      {NOT_BUILT_KEYS.includes(r.key) && <View style={s.tag}><Text style={s.tagText}>Not built yet</Text></View>}
      <Text style={s.chev}>›</Text>
    </Pressable>)}
  </View>;
}

const s = StyleSheet.create({
  list: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: v4.radius.list, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, minHeight: v4.size.row },
  divider: { borderTopWidth: 1, borderTopColor: c.border },
  pressed: { opacity: 0.75 },
  avatar: { width: v4.size.avatar, height: v4.size.avatar, borderRadius: v4.radius.avatar, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' },
  initial: { color: v4.color.avatarInk, fontSize: 14, fontWeight: '800' },
  text: { flex: 1, minWidth: 0 },
  title: { color: c.white, fontSize: 14, fontWeight: '700' },
  sub: { color: c.muted, fontSize: 12, marginTop: 2 },
  tag: { borderRadius: 8, borderWidth: 1, borderColor: c.border, paddingHorizontal: 6, paddingVertical: 2 },
  tagText: { color: c.muted, fontSize: 10, fontWeight: '700' },
  chev: { color: c.muted, fontSize: 22, lineHeight: 24 },
});
