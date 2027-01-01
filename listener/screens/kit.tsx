// The few parts every screen is made of. The colours are those of src/ui/prototypeTheme.ts, copied because this app does not see src/ (a test compares them). The theme has one look, the dark one.
// Sizes: every button is at least 44 points high and wide; nothing has a fixed height, so text that grows pushes its box open.
import React, { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text as Plain, TextInput, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const c = { background: '#0c1722', surface: '#132231', raised: '#1c2f40', outline: '#284054', border: '#24384a', text: '#ffffff', muted: '#9eb2c4', sun: '#FFD23F', rose: '#FF5D8F', sky: '#3ABEFF', mint: '#2EE6A6' } as const;
export const w = (weight: 500 | 700 | 800) => String(weight) as '500' | '700' | '800';
export const Text = ({ style, ...props }: TextProps) => <Plain {...props} style={[{ color: c.text }, style]} />;
/** This person asked the phone for less movement. */
export function useStill(): boolean { const [on, set] = useState(false); useEffect(() => { let live = true; AccessibilityInfo.isReduceMotionEnabled().then(v => { if (live) set(v); }, () => undefined); const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', set); return () => { live = false; sub?.remove(); }; }, []); return on; }
export const TAP = 44;
export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: c.background }, body: { padding: 16, gap: 14, width: '100%', maxWidth: 640, alignSelf: 'center' }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }, stack: { gap: 8 },
  h1: { fontSize: 27, fontWeight: w(800) }, h2: { fontSize: 18, fontWeight: w(700) }, h3: { fontSize: 15, fontWeight: w(700), color: c.muted }, text: { fontSize: 16, lineHeight: 23 }, small: { fontSize: 14, lineHeight: 20, color: c.muted }, bold: { fontWeight: w(700) },
  card: { backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 }, warn: { borderColor: c.sun }, bad: { borderColor: c.rose },
  button: { minHeight: TAP, minWidth: TAP, borderRadius: 14, borderWidth: 1, borderColor: c.outline, backgroundColor: c.raised, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', maxWidth: '100%' },
  main: { backgroundColor: c.sky, borderColor: c.sky }, danger: { borderColor: c.rose }, off: { opacity: 0.55 }, label: { fontSize: 16, fontWeight: w(700), textAlign: 'center' }, onMain: { color: '#04202e' },
  choice: { minHeight: TAP, flexDirection: 'row', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, alignItems: 'flex-start' }, chosen: { borderColor: c.sky, borderWidth: 2, padding: 11 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: c.muted, alignItems: 'center', justifyContent: 'center' }, dotIn: { width: 12, height: 12, borderRadius: 6, backgroundColor: c.sky },
  input: { minHeight: 48, borderWidth: 1, borderColor: c.outline, borderRadius: 12, backgroundColor: '#0f1a26', paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: c.text }, tall: { minHeight: 88, textAlignVertical: 'top' }, grow: { flex: 1, minWidth: 0 },
});

export function H({ level = 2, children }: { level?: 1 | 2 | 3; children: ReactNode }) { return <Text role="heading" aria-level={level} style={level === 1 ? s.h1 : level === 2 ? s.h2 : s.h3}>{children}</Text>; }
export const P = ({ children, small }: { children: ReactNode; small?: boolean }) => <Text style={small ? s.small : s.text}>{children}</Text>;
export const Card = ({ children, tone, label }: { children: ReactNode; tone?: 'warn' | 'bad'; label?: string }) => <View role={label ? 'region' : undefined} aria-label={label} style={[s.card, tone && s[tone]]}>{children}</View>;
/** Something that just happened: a screen reader says it by itself. Empty: nothing on the screen, but the place stays, so that the first word is said too. */
export const Say = ({ children, tone }: { children?: ReactNode; tone?: 'warn' | 'bad' }) => <View aria-live={tone === 'bad' ? 'assertive' : 'polite'}>{children ? <Card tone={tone}><P>{children}</P></Card> : null}</View>;

export function Button({ label, name, onPress, kind, off, style, id }: { label: string; /** For the emulator's journeys. */ id?: string; /** For a screen reader, when the words on the button do not say enough. It begins with those words. */ name?: string; onPress: () => void; kind?: 'main' | 'danger'; off?: boolean; style?: StyleProp<ViewStyle> }) {
  return <Pressable testID={id} role="button" aria-label={name ?? label} aria-disabled={!!off} disabled={off} onPress={onPress} style={[s.button, kind && s[kind], off && s.off, style]}><Text style={[s.label, kind === 'main' && s.onMain]}>{label}</Text></Pressable>;
}
/** One of several. An option that cannot be chosen stays readable: only its circle is grey, and the reason stands under its name. */
export function Choice({ name, lines = [], on, off, onPress }: { name: string; lines?: (string | null)[]; on: boolean; off?: boolean; onPress: () => void }) {
  const more = lines.filter((x): x is string => !!x);
  return <Pressable role="radio" aria-checked={on} aria-disabled={!!off} disabled={off} aria-label={[name, off ? 'cannot be chosen' : null, ...more].filter(Boolean).join('. ')} onPress={onPress} style={[s.choice, on && s.chosen, off && { borderStyle: 'dashed' }]}>
    <View style={[s.dot, off && { borderColor: c.border }, on && { borderColor: c.sky }]}>{on && <View style={s.dotIn} />}</View>
    <View style={s.grow}><Text style={[s.text, s.bold, off && { color: c.muted }]}>{name}</Text>{more.map(l => <Text key={l} style={s.small}>{l}</Text>)}</View>
  </Pressable>;
}
/** One of several that first has to be got: it looks like the others, with one button inside. Only the button gets it, never a touch on the row. */
export const Offer = ({ name, lines, children }: { name: string; lines: (string | null)[]; children: ReactNode }) => <View role="group" aria-label={name} style={s.choice}>
  <View aria-hidden style={[s.dot, { borderColor: c.sky }]}><Text style={{ color: c.sky, fontSize: 13, lineHeight: 17, fontWeight: w(800) }}>↓</Text></View>
  <View style={[s.grow, s.stack]}><View><Text style={[s.text, s.bold]}>{name}</Text>{lines.filter(l => !!l).map(l => <Text key={l} style={s.small}>{l}</Text>)}</View>{children}</View>
</View>;
export const Choices = ({ label, children }: { label: string; children: ReactNode }) => <View style={s.stack}><H>{label}</H><View role="radiogroup" aria-label={label} style={s.stack}>{children}</View></View>;
export function Field({ label, hint, value, onChange, tall, secret, email }: { label: string; hint?: string; value: string; onChange: (v: string) => void; tall?: boolean; secret?: boolean; email?: boolean }) {
  return <View style={s.stack}><Text style={[s.text, s.bold]}>{label}</Text>{hint ? <Text style={s.small}>{hint}</Text> : null}
    <TextInput aria-label={hint ? `${label}. ${hint}` : label} value={value} onChangeText={onChange} multiline={tall} secureTextEntry={secret} autoCorrect={false} autoCapitalize={secret || email ? 'none' : 'sentences'} keyboardType={email ? 'email-address' : 'default'}
      autoComplete={secret ? 'current-password' : email ? 'email' : 'off'} importantForAutofill={secret || email ? 'yes' : 'no'} placeholderTextColor={c.muted} style={[s.input, tall && s.tall]} /></View>;
}
/** Opens and closes; what is inside is made only when it is open. */
export function Fold({ label, children }: { label: string; children: () => ReactNode }) {
  const [open, set] = useState(false);
  return <View style={s.stack}><Pressable role="button" aria-expanded={open} aria-label={label} onPress={() => set(!open)} style={[s.button, { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }]}><Text style={[s.label, { flexShrink: 1, textAlign: 'left' }]}>{label}</Text><Text style={s.label} aria-hidden>{open ? '−' : '+'}</Text></Pressable>{open && children()}</View>;
}
/** A button that asks once more before it does something that cannot be undone. */
export function Sure({ label, name, ask, yes, onYes }: { label: string; name?: string; ask: string; yes: string; onYes: () => Promise<void> }) {
  const [open, set] = useState(false), [busy, work] = useState(false), [failed, fail] = useState(false);
  if (!open) return <Button label={label} name={name} kind="danger" onPress={() => { fail(false); set(true); }} />;
  return <Card tone="bad" label={label}><View aria-live="assertive"><P>{failed ? 'It could not be deleted. Try again.' : ask}</P></View><View style={s.row}><Button label={yes} kind="danger" off={busy} onPress={() => { work(true); fail(false); onYes().then(() => set(false), () => fail(true)).finally(() => work(false)); }} /><Button label="Keep" off={busy} onPress={() => set(false)} /></View></Card>;
}
/** Top line and room for the content. `scroll` false: the content scrolls by itself (a long list). */
export function Page({ title, back, children, scroll = true, top }: { title: string; back?: () => void; children: ReactNode; scroll?: boolean; top?: ReactNode }) {
  const edge = useSafeAreaInsets(), foot = { paddingBottom: edge.bottom + 24 };
  return <KeyboardAvoidingView behavior="padding" style={[s.page, { paddingTop: edge.top, paddingLeft: edge.left, paddingRight: edge.right }]}>
    <View style={[s.body, { paddingBottom: 10 }]}><View style={[s.row, { flexWrap: 'nowrap' }]}>{back && <Button label="Back" onPress={back} />}<View style={s.grow}><H level={1}>{title}</H></View></View>{top}</View>
    {scroll ? <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.body, { paddingTop: 4 }, foot]}>{children}</ScrollView> : <View style={{ flex: 1 }}>{children}</View>}
  </KeyboardAvoidingView>;
}
