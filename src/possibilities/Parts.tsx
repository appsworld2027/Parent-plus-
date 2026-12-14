// W4 Growth UI (lane L4b) shared parts: presentation only, no data access, no rules. Colours come from the coach's theme
// (CoachTheme: contrast measured ≥ 4.5:1 in theme.test.ts); every control is labelled and at least 44 px high; disabled
// state is an explicit aria attribute (react-native-web ignores accessibilityState).
import React from 'react';
import { Pressable, View } from 'react-native';
import type { CoachTheme } from '../identity';
import { Text, TextInput } from '../ui/Typography';
import { coachV4 as v4 } from '../ui/coachTheme';

export const TAP = v4.size.tap; // 44

export function Eyebrow({ theme, children }: { theme: CoachTheme; children: React.ReactNode }) {
  return <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>{children}</Text>;
}
export function Heading({ theme, children, size = 15 }: { theme: CoachTheme; children: React.ReactNode; size?: number }) {
  return <Text accessibilityRole="header" style={{ color: theme.text, fontSize: size, fontWeight: '800', lineHeight: Math.round(size * 1.25) }}>{children}</Text>;
}
export function Body({ theme, children, strong }: { theme: CoachTheme; children: React.ReactNode; strong?: boolean }) {
  return <Text style={{ color: strong ? theme.text : theme.muted, fontSize: 13, lineHeight: 18, fontWeight: strong ? '700' : '400' }}>{children}</Text>;
}
export function Card({ theme, children, raised }: { theme: CoachTheme; children: React.ReactNode; raised?: boolean }) {
  return <View style={{ borderRadius: v4.radius.card, marginTop: 10, padding: 14, gap: 6, backgroundColor: raised ? theme.raised : theme.surface, borderWidth: 1, borderColor: theme.raised }}>{children}</View>;
}

export function Button({ theme, label, text, onPress, quiet, disabled }: {
  theme: CoachTheme; label: string; text?: string; onPress: () => void; quiet?: boolean; disabled?: boolean;
}) {
  return <Pressable accessibilityRole="button" aria-label={label} aria-disabled={disabled ? true : undefined} disabled={disabled} onPress={onPress}
    style={{ minHeight: TAP, minWidth: TAP, borderRadius: v4.radius.button, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center',
      backgroundColor: quiet ? theme.raised : theme.accent, opacity: disabled ? 0.5 : 1 }}>
    <Text style={{ color: quiet ? theme.text : theme.onAccent, fontSize: 13.5, fontWeight: '800' }}>{text ?? label}</Text>
  </Pressable>;
}

export function Field({ theme, label, value, onChange, numeric }: { theme: CoachTheme; label: string; value: string; onChange: (v: string) => void; numeric?: boolean }) {
  return <TextInput aria-label={label} value={value} onChangeText={onChange} keyboardType={numeric ? 'number-pad' : 'default'} inputMode={numeric ? 'numeric' : 'text'}
    style={{ minHeight: TAP, minWidth: 72, borderRadius: v4.radius.input, paddingHorizontal: 12, backgroundColor: theme.base, color: theme.text, borderWidth: 1, borderColor: theme.raised, fontSize: 15 }} />;
}
