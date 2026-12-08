// Presentational pieces of the V3 Fees screens. No data loading here.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';

export function Chip({ label, selected, onPress, disabled = false }: { label: string; selected: boolean; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected, disabled }} aria-pressed={selected} disabled={disabled} onPress={onPress}
    style={[s.chip, selected && s.chipOn, disabled && { opacity: 0.5 }]}><Text style={[s.chipText, selected && s.chipTextOn]}>{selected ? `✓ ${label}` : label}</Text></Pressable>;
}
const tone: Record<string, { bg: string; fg: string }> = {
  Paid: { bg: c.mint, fg: '#0F3D2A' }, Overdue: { bg: c.rose, fg: '#5A1426' }, Due: { bg: c.sun, fg: '#4A3A0A' },
  Disputed: { bg: c.sun, fg: '#4A3A0A' }, Voided: { bg: c.raised, fg: c.muted },
};
export function StatusPill({ label, testID }: { label: string; testID?: string }) {
  const t = tone[label] ?? { bg: c.raised, fg: c.text };
  return <View style={[s.pill, { backgroundColor: t.bg }]}><Text testID={testID} style={[s.pillText, { color: t.fg }]}>{label}</Text></View>;
}
const AVATARS = [c.rose, c.grape, c.blue, c.mint, c.sun, c.tangerine];
export function FeeRow({ name, subtitle, chip, label, onPress, disabled, index, testID = "fee-row" }: { testID?: string; name: string; subtitle: string; chip: string; label: string; onPress: () => void; disabled: boolean; index: number }) {
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={s.row}>
    <View style={[s.avatar, { backgroundColor: AVATARS[index % AVATARS.length] }]}><Text testID="fee-avatar" style={s.avatarText}>{(name.trim()[0] ?? '?').toUpperCase()}</Text></View>
    <View style={{ flex: 1 }}><Text style={s.rowTitle}>{name}</Text><Text style={s.rowSub}>{subtitle}</Text></View>
    <StatusPill label={chip} testID="fee-chip" />
  </Pressable>;
}
export function ProgressBar({ percent }: { percent: number }) {
  return <View testID="fee-progress" accessibilityRole="progressbar" accessibilityLabel="Fee collection progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} style={s.track}>
    <View style={[s.fill, { width: `${Math.max(0, Math.min(100, percent))}%` }]} /></View>;
}
const s = StyleSheet.create({
  chip: { minHeight: 44, paddingHorizontal: 18, borderRadius: 999, backgroundColor: c.raised, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' },
  // QA-PC-007: the selected chip carries a tick, not colour alone.
  chipOn: { backgroundColor: c.white, borderColor: c.white, borderWidth: 2 }, chipText: { color: c.text, fontSize: 14, fontWeight: '700' }, chipTextOn: { color: c.black },
  pill: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 }, pillText: { fontSize: 12, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 56 },
  avatar: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#1b1b24', fontWeight: '800' },
  rowTitle: { color: c.text, fontSize: 15, fontWeight: '700' }, rowSub: { color: c.muted, fontSize: 12.5, lineHeight: 18 },
  track: { height: 8, borderRadius: 4, backgroundColor: c.raised, overflow: 'hidden' }, fill: { height: 8, backgroundColor: c.mint },
});
