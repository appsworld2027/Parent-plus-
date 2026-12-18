import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { prototypeColors as c, prototypeWeight } from './prototypeTheme';

/** FB18 D4: every pre-filled box shows a small pencil at the bottom-right corner. */
export function EditableBox({ value, onEdit, editLabel, label, children }: { value: string; onEdit?: () => void; editLabel: string; label?: string; children?: ReactNode }) {
  return <View style={s.box}>
    {label ? <Text style={s.label}>{label}</Text> : null}
    {value ? <Text style={s.value}>{value}</Text> : null}
    {children}
    <Pressable accessibilityRole="button" accessibilityLabel={editLabel} onPress={onEdit} style={s.pencil}><Text style={s.icon}>✎</Text></Pressable>
  </View>;
}
const s = StyleSheet.create({
  box: { borderWidth: 1, borderColor: c.border, borderRadius: 12, backgroundColor: c.raised, padding: 11, paddingBottom: 30, gap: 4, minHeight: 56, position: 'relative' },
  label: { fontSize: 12, fontWeight: prototypeWeight(750), color: c.muted },
  value: { fontSize: 13, color: c.white },
  pencil: { position: 'absolute', right: 0, bottom: 0, width: 44, height: 44, minWidth: 44, minHeight: 44, alignItems: 'flex-end', justifyContent: 'flex-end', padding: 8 },
  icon: { fontSize: 14, color: c.muted },
});
