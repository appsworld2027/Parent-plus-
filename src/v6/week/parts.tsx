// Small pieces only these four screens use so far. When the shared V6 parts land (v6/w1-parts) these give way to them.
import React from 'react';
import { Pressable, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { T, v6 } from '../../ui/v6/kit';

export const Card = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) =>
  <View style={[{ backgroundColor: 'rgba(255,255,255,0.065)', borderWidth: 1, borderColor: v6.line, borderRadius: 22, padding: 15, marginVertical: 11 }, style]}>{children}</View>;
export const Quiet = ({ children, size = 13, style }: { children: React.ReactNode; size?: number; style?: React.ComponentProps<typeof T>['style'] }) =>
  <T size={size} color={v6.muted} style={style}>{children}</T>;
/** The scrolling body under a title, with V6's own margins. */
export const Body = ({ children, top = 6 }: { children: React.ReactNode; top?: number }) =>
  <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 22 }}>{children}</ScrollView>;
/** The small underlined way out under a screen. */
export function Later({ title, onPress, top = 34 }: { title: string; onPress: () => void; top?: number }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} hitSlop={8} style={{ alignSelf: 'center', marginTop: top, marginBottom: 6, padding: 8 }}>
    <T size={12} color={v6.muted} style={{ textDecorationLine: 'underline' }}>{title}</T></Pressable>;
}
export function Tabs<K extends string>({ items, at, main, onPick }: { items: readonly (readonly [K, string])[]; at: K; main: string; onPick: (k: K) => void }) {
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 6, backgroundColor: 'rgba(255,255,255,0.05)', padding: 4, borderRadius: 16, marginTop: 10 }}>
    {items.map(([k, title]) => { const on = k === at; return <Pressable key={k} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ selected: on }} aria-pressed={on} onPress={() => onPick(k)}
      style={{ flex: 1, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 4, borderRadius: 12, backgroundColor: on ? main : 'transparent' }}>
      <T size={12.5} weight={700} color={on ? v6.onMain : v6.muted} numberOfLines={1}>{title}</T></Pressable>; })}
  </View>;
}
export const Say = ({ text, bad = false }: { text: string; bad?: boolean }) => text
  ? <T accessibilityRole={bad ? 'alert' : undefined} accessibilityLiveRegion="polite" size={13} weight={600} color={bad ? v6.warn : v6.good} style={{ marginTop: 10, textAlign: 'center' }}>{text}</T> : null;
/** One class on the review list and under "Added so far". */
export function ClassLine({ name, when, side }: { name: string; when: string; side?: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: v6.line }}>
    <View style={{ flex: 1 }}><T size={14} weight={700}>{name}</T><T size={12.5} color={v6.muted}>{when}</T></View>{side}
  </View>;
}
/** "Remove" on the list; a screen reader hears which class. */
export function Remove({ title, label, onPress }: { title: string; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: v6.line }}>
    <T size={12.5} weight={700}>{title}</T></Pressable>;
}
