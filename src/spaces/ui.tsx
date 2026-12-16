import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';

// Shared bits for the FB16 S4 screens (same look as the Staff and Assistants cards).
export const Btn = ({ label, onPress, disabled, soft, a11y }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean; a11y?: string }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={a11y ?? label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[ui.btn, soft && ui.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? ui.softText : ui.btnText}>{label}</Text></Pressable>;
export const ui = StyleSheet.create({
  card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 10 }, title: { fontSize: 15.5, fontWeight: '700', color: c.white },
  small: { fontSize: 13, lineHeight: 20, color: c.muted }, bold: { fontSize: 13.5, fontWeight: '700', color: c.white }, err: { color: c.rose, fontSize: 13, lineHeight: 19 }, ok: { color: c.mint, fontSize: 13, lineHeight: 19 },
  row: { gap: 6, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 8 }, line: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { backgroundColor: c.raised, color: c.white, borderRadius: 12, paddingHorizontal: 12, minHeight: 44, borderWidth: 1, borderColor: c.border },
  btn: { backgroundColor: c.white, minHeight: 44, borderRadius: 14, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }, btnText: { color: c.black, fontWeight: '800', fontSize: 13.5 },
  soft: { backgroundColor: c.raised }, softText: { color: c.white, fontWeight: '700', fontSize: 13 },
  chip: { minHeight: 40, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: c.raised, borderWidth: 1, borderColor: c.border }, chipOn: { backgroundColor: c.white }, chipOnText: { color: c.black, fontWeight: '800', fontSize: 13 },
});
export const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
