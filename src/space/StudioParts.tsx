// Shared building blocks for the V4+ studios (plan, Try This, roadmap, insights). Presentation only: no rules, no data.
// Colours are the prototype v4 tokens (coachV4); text on card #132231 is ink #f9fbfd or mut #9eb2c4 (both > 4.5:1);
// every tap target is at least 44 px.
import React, { type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachV4 } from '../ui/coachTheme';
import type { AccentKey } from '../curriculum';

const c = coachV4.color;
export const studioColors = c;

// V4+ studios ship only behind personalisedSpaceEnabled (src/space/flag.ts); off renders nothing, so V4 stays unchanged.
export function SpaceGate({ enabled, children }: { enabled: boolean; children?: ReactNode }) { return enabled ? <>{children}</> : null; }

export function Screen({ title, onBack, children }: { title: string; onBack?: () => void; children?: ReactNode }) {
  return <ScrollView style={s.screen} contentContainerStyle={s.content}>
    <View style={s.headRow}>
      {onBack && <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={s.back}><Text style={s.backText}>←</Text></Pressable>}
      <Text role="heading" aria-level={1} style={s.h1}>{title}</Text>
    </View>
    {children}
  </ScrollView>;
}
// Banner colour follows the subject pack's accent (prototype: the pack theme), dark text on a pastel (> 4.5:1).
const ACCENT: Record<AccentKey, string> = { peach: '#F5C6A2', lavender: '#CDBBEB', mint: '#AEDFC8', gold: '#F2D58A', rose: '#F1B9C7', sky: '#B2D4F0' };
export const Card = ({ children, warn, banner, accent }: { children?: ReactNode; warn?: boolean; banner?: boolean; accent?: AccentKey }) =>
  <View style={[s.card, warn && s.warn, banner && s.banner, banner && accent && { backgroundColor: ACCENT[accent], borderColor: ACCENT[accent] }]}>{children}</View>;
export const Eyebrow = ({ children, dark }: { children?: ReactNode; dark?: boolean }) => <Text style={[s.eyebrow, dark && s.eyebrowDark]}>{children}</Text>;
export const Title = ({ children, dark }: { children?: ReactNode; dark?: boolean }) => <Text role="heading" aria-level={2} style={[s.h2, dark && s.inkDark]}>{children}</Text>;
export const H3 = ({ children }: { children?: ReactNode }) => <Text role="heading" aria-level={3} style={s.h3}>{children}</Text>;
export const P = ({ children, dark, muted, id }: { children?: ReactNode; dark?: boolean; muted?: boolean; id?: string }) => <Text nativeID={id} style={[s.p, muted && s.muted, dark && s.inkDark]}>{children}</Text>;
export const Small = ({ children, struck }: { children?: ReactNode; struck?: boolean }) => <Text style={[s.small, struck && { textDecorationLine: 'line-through' as const }]}>{children}</Text>;
export const Tag = ({ children }: { children?: ReactNode }) => <Text style={s.tag}>{children}</Text>;
export const Alert = ({ children }: { children?: ReactNode }) => <Text accessibilityRole="alert" style={s.alert}>{children}</Text>;

export function Btn({ label, onPress, disabled, kind = 'primary', a11y, describedBy }: { label: string; onPress: () => void; disabled?: boolean; kind?: 'primary' | 'secondary' | 'quiet'; a11y?: string; describedBy?: string }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={a11y ?? label} aria-describedby={describedBy} accessibilityState={{ disabled: !!disabled }} disabled={disabled}
    onPress={() => { if (!disabled) onPress(); }} style={[s.btn, kind !== 'primary' && s.btn2, kind === 'quiet' && s.btnQuiet, disabled && s.off]}>
    <Text style={kind === 'primary' ? s.btnText : s.btn2Text}>{label}</Text>
  </Pressable>;
}
export function Chip({ label, on, onPress, a11y, disabled }: { label: string; on?: boolean; onPress: () => void; a11y?: string; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={a11y ?? label} aria-pressed={!!on} accessibilityState={{ disabled: !!disabled }} disabled={disabled}
    onPress={() => { if (!disabled) onPress(); }} style={[s.chip, on && s.chipOn, disabled && s.off]}>
    <Text style={[s.chipText, on && s.chipTextOn]}>{label}</Text>
  </Pressable>;
}
export const Chips = ({ label, children }: { label?: string; children?: ReactNode }) =>
  <View style={{ marginTop: 12 }}>{!!label && <Small>{label}</Small>}<View style={s.chips}>{children}</View></View>;
export function Field({ label, value, onChange, error }: { label: string; value: string; onChange: (v: string) => void; error?: string }) {
  return <View>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} style={[s.input, !!error && s.inputBad]} />
    {!!error && <Text accessibilityRole="alert" style={s.alert}>{error}</Text>}
  </View>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.paper }, content: { padding: coachV4.space.gutter, paddingBottom: 32, width: '100%', maxWidth: 560, alignSelf: 'center' },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  back: { minWidth: 44, minHeight: 44, borderRadius: 22, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }, backText: { color: c.ink, fontSize: 20 },
  h1: { color: c.ink, fontSize: 22, fontWeight: '700', flexShrink: 1 },
  h2: { color: c.ink, fontSize: coachV4.size.h1, fontWeight: '800', marginTop: 6 }, inkDark: { color: c.heroInk },
  h3: { color: c.ink, fontSize: 16, fontWeight: '700', marginTop: 4 },
  p: { color: c.ink, marginTop: 4, lineHeight: 20 }, muted: { color: c.mut }, small: { color: c.mut, fontSize: 13, marginTop: 4 },
  card: { backgroundColor: c.card, borderRadius: coachV4.radius.card, padding: 14, marginTop: 12, borderWidth: 1, borderColor: c.line },
  warn: { borderColor: '#F2D58A' }, banner: { backgroundColor: '#F5C6A2', borderColor: '#F5C6A2' },
  eyebrow: { color: c.mut, fontSize: 12, fontWeight: '700', letterSpacing: 1 }, eyebrowDark: { color: '#354050' },
  tag: { alignSelf: 'flex-start', color: c.ink, backgroundColor: c.soft, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4, marginTop: 10, fontSize: 12, fontWeight: '700' },
  alert: { color: '#FFB4AB', marginTop: 6 },
  btn: { backgroundColor: c.ink, borderRadius: coachV4.radius.button, minHeight: 44, paddingHorizontal: 14, marginTop: 12, alignItems: 'center', justifyContent: 'center' },
  btn2: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.ink }, btnQuiet: { borderColor: c.line },
  btnText: { color: c.paper, fontWeight: '700' }, btn2Text: { color: c.ink, fontWeight: '700' }, off: { opacity: 0.55 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  chip: { minHeight: 44, minWidth: 44, paddingHorizontal: 14, borderRadius: 99, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: c.soft, borderColor: '#AEDFC8' }, chipText: { color: c.ink }, chipTextOn: { color: '#AEDFC8', fontWeight: '700' },
  input: { color: c.ink, borderBottomWidth: 1, borderColor: c.line, minHeight: 44, paddingVertical: 6, fontSize: 16, fontWeight: '700' }, inputBad: { borderColor: '#FFB4AB' },
});
