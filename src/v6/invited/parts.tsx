// Parts the invited screens need that src/ui/v6 does not have yet (title with a line under it, plain progress, card, class row).
// Sizes are the prototype's own. To be replaced by P269's shared parts when v6/w1-parts arrives.
import React from 'react';
import { Pressable, View } from 'react-native';
import { STATUS_BAR, T, v6 } from '../../ui/v6/kit';

export function TitleSub({ title, sub, onBack, main }: { title: string; sub: string; onBack: () => void; main: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: STATUS_BAR + 12, paddingHorizontal: 16, paddingBottom: 4 }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={6} onPress={onBack} style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: main, alignItems: 'center', justifyContent: 'center' }}><T size={18} color={main}>‹</T></Pressable>
    <View style={{ flex: 1 }}><T accessibilityRole="header" size={23} weight={800} line={1.1} track={-0.02}>{title}</T><T size={12} weight={500} line={1.1} color={v6.muted} style={{ marginTop: 3 }}>{sub}</T></View>
  </View>;
}
/** `below` is 0 when a card follows: in V6 the two margins collapse into the card's own. */
export function Seg({ at, main, below = 6 }: { at: number; main: string; below?: number }) {
  return <View accessibilityRole="progressbar" accessibilityLabel={`Step ${at} of 3`} aria-valuemin={1} aria-valuemax={3} aria-valuenow={at} style={{ flexDirection: 'row', gap: 6, marginTop: 10, marginBottom: below }}>
    {[1, 2, 3].map(i => <View key={i} style={{ flex: 1, height: 6, borderRadius: 6, backgroundColor: i <= at ? main : v6.track }} />)}
  </View>;
}
export function Card({ children, outline }: React.PropsWithChildren<{ outline?: string }>) {
  return <View style={{ padding: 15, marginVertical: 11, borderRadius: 22, borderWidth: 1, borderColor: outline ?? v6.line, backgroundColor: 'rgba(255,255,255,0.067)', boxShadow: outline ? `inset 0 0 0 1px ${outline}, 0 10px 30px ${outline}1f` : undefined }}>{children}</View>;
}
export function ClassRow({ name, line, last }: { name: string; line: string; last: boolean }) {
  return <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: v6.line }}>
    <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(127,216,165,0.16)', alignItems: 'center', justifyContent: 'center' }}><T>🗓</T></View>
    <View style={{ flex: 1 }}><T weight={700}>{name}</T><T size={13} color={v6.muted}>{line}</T></View>
  </View>;
}
/** V6's "Not right?" line: a chip in the quiet colour of the sentence it sits in. */
export function QuietChip({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled }} disabled={disabled} hitSlop={6} onPress={onPress} style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: v6.line, backgroundColor: v6.chipFill, marginTop: 3, marginRight: 4 }}>
    <T size={12.5} weight={600} color={v6.muted}>{title}</T></Pressable>;
}
