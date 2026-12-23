// Small pieces only these four screens use so far. When the shared V6 parts land (v6/w1-parts) these give way to them.
import React from 'react';
import { Pressable, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useLook();
  return <View style={[{ backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 22, padding: 15, marginVertical: 11 }, style]}>{children}</View>;
}
export function Quiet({ children, size = 13, style }: { children: React.ReactNode; size?: number; style?: React.ComponentProps<typeof T>['style'] }) {
  const { c } = useLook();
  return <T size={size} color={c.muted} style={style}>{children}</T>;
}
/** The scrolling body under a title, with V6's own margins. */
export const Body = ({ children, top = 6 }: { children: React.ReactNode; top?: number }) =>
  <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 22 }}>{children}</ScrollView>;
/** The small underlined way out under a screen. */
export function Later({ title, onPress, top = 34 }: { title: string; onPress: () => void; top?: number }) {
  const { c } = useLook();
  return <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} hitSlop={8} style={{ alignSelf: 'center', marginTop: top, marginBottom: 6, padding: 8 }}>
    <T size={12} color={c.muted} style={{ textDecorationLine: 'underline' }}>{title}</T></Pressable>;
}
export function Tabs<K extends string>({ items, at, onPick }: { items: readonly (readonly [K, string])[]; at: K; onPick: (k: K) => void }) {
  const { c } = useLook();
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 6, backgroundColor: c.segments, padding: 4, borderRadius: 16, marginTop: 10 }}>
    {items.map(([k, title]) => { const on = k === at; return <Pressable key={k} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ selected: on }} aria-pressed={on} onPress={() => onPick(k)}
      style={{ flex: 1, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 4, borderRadius: 12, backgroundColor: on ? c.main : 'transparent' }}>
      <T size={12.5} weight={700} color={on ? c.onMain : c.muted} numberOfLines={1}>{title}</T></Pressable>; })}
  </View>;
}
export function Problem({ text }: { text: string }) {
  const { c } = useLook();
  return <T accessibilityRole="alert" size={13} weight={600} color={c.warn} style={{ marginTop: 10, textAlign: 'center' }}>{text}</T>;
}
/** One class on the review list and under "Added so far". */
export function ClassLine({ name, when, side }: { name: string; when: string; side?: React.ReactNode }) {
  const { c } = useLook();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: c.line }}>
    <View style={{ flex: 1 }}><T size={14} weight={700}>{name}</T><T size={12.5} color={c.muted}>{when}</T></View>{side}
  </View>;
}
/** "Remove" on the list; a screen reader hears which class. */
export function Remove({ title, label, onPress }: { title: string; label: string; onPress: () => void }) {
  const { c } = useLook();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.line }}>
    <T size={12.5} weight={700}>{title}</T></Pressable>;
}
