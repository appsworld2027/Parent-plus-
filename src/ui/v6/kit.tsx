// The shared V6 parts (docs/product/coach-v6/02-DESIGN-SPEC.md). Sizes are the prototype's own numbers; screens use these and hold no colour or font.
import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Image, Platform, Pressable, Text as NativeText, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { isLoaded } from 'expo-font';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { fieldA11y } from '../FieldError';

export const V6_FONT = 'PlusJakartaSans';
export const v6 = { base: '#08121c', ink: '#eaf3fa', muted: '#9fb4c6', soft: '#d5e3ee', main: '#3abeff', onMain: '#04202e', accent: '#8fe3c4', line: 'rgba(255,255,255,0.09)', raised: 'rgba(255,255,255,0.09)', dot: 'rgba(255,255,255,0.28)', frame: '#20364b', glow: '#2b2142', field: 'rgba(255,255,255,0.06)', chip: 'rgba(255,255,255,0.04)', placeholder: '#7f95a8', track: 'rgba(255,255,255,0.12)', chipFill: 'rgba(255,255,255,0.07)', card: 'rgba(255,255,255,0.045)', onAccent: '#10202b', bad: '#f28b8b', warn: '#f2c26b', good: '#7fd8a5' } as const;
export const STATUS_BAR = 28.8; // the prototype's clock row: a phone's own status bar covers it

/** size in points, weight 400 to 800, line as a multiple of size (1.4 unless V6 says otherwise), track in em. */
export function T({ size = 14, weight = 400, line = 1.4, track = 0, color = v6.ink, style, ...props }: TextProps & { size?: number; weight?: 400 | 500 | 600 | 700 | 800; line?: number; track?: number; color?: string }) {
  const base: TextStyle = { fontSize: size, lineHeight: size * line, fontWeight: String(weight) as TextStyle['fontWeight'], letterSpacing: size * track, color };
  return <NativeText {...props} style={[base, isLoaded(V6_FONT) && { fontFamily: V6_FONT }, style]} />;
}
export function Logo({ size = 23, style }: { size?: number; style?: StyleProp<TextStyle> }) {
  return <T size={size} weight={800} track={-0.03} style={style} accessibilityLabel="Coach Plus">coach<T size={size} weight={800} track={-0.03} color={v6.main}>plus.</T></T>;
}
export function Btn({ title, onPress, kind = 'plain', small = false, disabled = false, style }: { small?: boolean; title: string; onPress: () => void; kind?: 'main' | 'plain'; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const main = kind === 'main';
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={4}
    style={({ pressed }) => [{ width: small ? undefined : '100%', alignItems: 'center', justifyContent: 'center', paddingVertical: small ? 7 : 11, paddingHorizontal: small ? 12 : 16, borderRadius: 999, borderWidth: 1, borderColor: main ? 'transparent' : v6.line, backgroundColor: main ? v6.main : v6.raised, opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
    <T size={small ? 12.5 : 13.5} weight={700} color={main ? v6.onMain : v6.ink}>{title}</T>
  </Pressable>;
}
const fill: ViewStyle = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 };
let made = 0;
/** Top-to-bottom fade of one colour. stops: [position 0 to 1, opacity 0 to 1]. */
export function Fade({ color = v6.base, stops, style }: { color?: string; stops: readonly (readonly [number, number])[]; style?: StyleProp<ViewStyle> }) {
  const [id] = useState(() => `v6f${++made}`);
  return <View style={[fill, style]} pointerEvents="none"><Svg width="100%" height="100%"><Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">{stops.map(([o, a]) => <Stop key={o} offset={o} stopColor={color} stopOpacity={a} />)}</LinearGradient></Defs><Rect width="100%" height="100%" fill={`url(#${id})`} /></Svg></View>;
}
/** Oval glow. Sizes are shares of the box, like CSS `radial-gradient(rx ry at x y, from, to end)`. */
export function Glow({ from = v6.glow, to = v6.base, x, y, rx, ry, end }: { from?: string; to?: string; x: number; y: number; rx: number; ry: number; end: number }) {
  const [id] = useState(() => `v6g${++made}`);
  return <View style={fill} pointerEvents="none"><Svg width="100%" height="100%"><Defs><RadialGradient id={id} cx="0" cy="0" r="1" gradientTransform={`translate(${x} ${y}) scale(${rx} ${ry})`}><Stop offset="0" stopColor={from} /><Stop offset={end} stopColor={to} /></RadialGradient></Defs><Rect width="100%" height="100%" fill={`url(#${id})`} /></Svg></View>;
}
/** Fills its box like CSS `background-size: cover` with a focus point (0 to 1 each way). */
export function Cover({ uri, width, height, focusX, focusY }: { uri: string; width: number; height: number; focusX: number; focusY: number }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const k = Math.max(box.w / width, box.h / height), w = width * k, h = height * k;
  return <View style={[fill, { overflow: 'hidden' }]} onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
    {box.w > 0 && <Image accessible={false} source={{ uri }} style={{ position: 'absolute', width: w, height: h, left: (box.w - w) * focusX, top: (box.h - h) * focusY }} />}
  </View>;
}
export function useReducedMotion(): boolean {
  const [on, setOn] = useState(() => Platform.OS === 'web' && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    let live = true;
    if (Platform.OS !== 'web') void AccessibilityInfo.isReduceMotionEnabled().then(v => { if (live) setOn(v); }).catch(() => undefined);
    return () => { live = false; };
  }, []);
  return on;
}
/** The V6 phone background for a theme: a soft glow at the top, then the theme's base colour. */
export function Stage({ glow, base, children, testID }: { glow: string; base: string; children: React.ReactNode; testID?: string }) {
  return <View testID={testID} style={{ flex: 1, backgroundColor: base, overflow: 'hidden' }}><Glow from={glow} to={base} x={0.5} y={0} rx={1.2} ry={0.6} end={0.55} />{children}</View>;
}
/** A label over a rounded input. `side` sits inside the input on the right. */
export const FieldBox = React.forwardRef<React.ComponentRef<typeof TextInput>, TextInputProps & { label: string; note?: string; showLabel?: boolean; labelLine?: number; error?: string | null; side?: React.ReactNode }>(function FieldBox({ label, note, showLabel = true, labelLine = 19.6, error, side, style, ...props }, ref) {
  const [focus, setFocus] = useState(false), id = `v6err-${label}`;
  return <View>
    {showLabel && <T size={13} line={labelLine / 13} color={v6.muted}>{label}{!!note && ` ${note}`}</T>}
    <View>
      <TextInput ref={ref} accessibilityLabel={label} placeholderTextColor={v6.placeholder} {...fieldA11y(id, error)} {...props}
        onFocus={e => { setFocus(true); props.onFocus?.(e); }} onBlur={e => { setFocus(false); props.onBlur?.(e); }}
        style={[{ height: 43.6, borderWidth: 1, borderColor: error ? v6.bad : focus ? v6.main : v6.line, borderRadius: 14, backgroundColor: v6.field, color: v6.ink, paddingHorizontal: 13, fontSize: 14 }, isLoaded(V6_FONT) && { fontFamily: V6_FONT }, !!side && { paddingRight: 60 }, style]} />
      {side}
    </View>
    {!!error && <T nativeID={id} accessibilityRole="alert" size={12.5} weight={600} color={v6.bad} style={{ marginTop: 4 }}>{error}</T>}
  </View>;
});
/** The header of every V6 screen that is not a tab: a ringed Back button and a title. */
export function TitleBar({ title, onBack, main = v6.main }: { title: string; onBack: () => void; main?: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: STATUS_BAR + 12, paddingHorizontal: 16, paddingBottom: 4 }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={6} onPress={onBack} style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: main, alignItems: 'center', justifyContent: 'center' }}><T size={18} color={main}>‹</T></Pressable>
    <T accessibilityRole="header" size={23} weight={800} line={1.1} track={-0.02} style={{ flex: 1 }}>{title}</T>
  </View>;
}
/** Three-part progress bar with its names underneath. `at` counts from 1. */
export function Steps({ at, names, main = v6.main }: { at: number; names: readonly string[]; main?: string }) {
  return <View accessibilityRole="progressbar" accessibilityLabel={`Step ${at} of ${names.length}`} aria-valuemin={1} aria-valuemax={names.length} aria-valuenow={at} style={{ marginTop: 10, marginBottom: 6 }}>
    <View style={{ flexDirection: 'row', gap: 6, marginBottom: 4 }}>{names.map((n, i) => <View key={n} style={{ flex: 1, height: 6, borderRadius: 6, backgroundColor: i < at ? main : v6.track }} />)}</View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{names.map((n, i) => <T key={n} size={11} weight={i + 1 === at ? 700 : 400} color={i + 1 === at ? v6.ink : v6.muted}>{n}</T>)}</View>
  </View>;
}
export function Chip({ title, on = false, onPress, accent = v6.accent, role = 'button' }: { title: string; on?: boolean; onPress: () => void; accent?: string; role?: 'button' | 'checkbox' }) {
  return <Pressable accessibilityRole={role} accessibilityLabel={title} {...(role === 'checkbox' ? { 'aria-checked': on } : {})} hitSlop={4} onPress={onPress} style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: on ? 'transparent' : v6.line, backgroundColor: on ? accent : v6.chipFill, marginTop: 3, marginRight: 4 }}>
    <T size={12.5} weight={600} color={on ? v6.onAccent : v6.ink}>{title}</T></Pressable>;
}
