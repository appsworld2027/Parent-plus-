// Shared look for the L11 family cards (coach view). Presentation only: colours from coachColors (text and muted on
// surface both measure ≥ 4.5:1), buttons at least 44 px tall.
import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';

export const Card = ({ title, children }: { title: string; children?: ReactNode }) =>
  <View style={s.card}><Text accessibilityRole="header" style={s.h3}>{title}</Text>{children}</View>;
export const Body = ({ children, alert }: { children: ReactNode; alert?: boolean }) =>
  <Text accessibilityRole={alert ? 'alert' : undefined} style={s.body}>{children}</Text>;
export const Small = ({ children }: { children: ReactNode }) => <Text style={s.small}>{children}</Text>;
export const Button = ({ label, text, onPress, disabled }: { label: string; text: string; onPress: () => void; disabled?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, disabled && s.disabled]}>
    <Text style={s.btnText}>{text}</Text>
  </Pressable>;

const s = StyleSheet.create({
  card: { gap: 8, padding: 14, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  h3: { fontSize: 15, fontWeight: '800', color: c.text }, body: { fontSize: 14, lineHeight: 20, color: c.text }, small: { fontSize: 12.5, lineHeight: 18, color: c.muted },
  btn: { minHeight: 44, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 14, backgroundColor: c.sun, justifyContent: 'center', alignSelf: 'flex-start' },
  btnText: { fontSize: 13.5, fontWeight: '800', color: '#102030' }, disabled: { opacity: 0.6 },
});
