// The shared V6 parts (docs/product/coach-v6/02-DESIGN-SPEC.md). Sizes are the prototype's own numbers; screens use these and hold no colour or font.
import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, StyleSheet, Text as NativeText, TextInput, View, useWindowDimensions, type ImageSourcePropType, type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { isLoaded } from 'expo-font';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { fieldA11y } from '../FieldError';
import { splitReference } from '../../auth/flows';
import { LOOK } from '../../library';
import { STEP, useBack } from './back';
import { INK } from './ink';
import { useLook } from './look';
import { MAIN_MARK, closer, useFixed, useMainHere, useTight, type Box } from './dock';
import { HeadingLevel, Place, ScreenName } from './place';
import { pressMark, usePress, type Press } from './motion';

export { useReducedMotion } from './reduced';

export const V6_FONT = 'PlusJakartaSans';
const FIRST = LOOK.palettes.find(p => p.id === LOOK.fallback.palette)!;
/** Colours for the screens before there is a coach (Welcome, account). Every other screen reads useLook().c. */
export const v6 = { ...INK, base: INK.shade, main: FIRST.main, accent: FIRST.accent, glow: '#2b2142', dot: 'rgba(255,255,255,0.28)', chip: INK.pill, chipFill: INK.chip, card: 'rgba(255,255,255,0.045)' } as const;
export const STATUS_BAR = 28.8; // the prototype's clock row: a phone's own status bar covers it
/** Space for the phone's own clock row: V6's 28.8, or more on a phone with a taller one. */
export const useTopSpace = () => Math.max(STATUS_BAR, useContext(SafeAreaInsetsContext)?.top ?? 0);
export const useBottomSpace = () => useContext(SafeAreaInsetsContext)?.bottom ?? 0;
/** The phone's own text size is so large (about 130 percent and more) that things V6 draws beside each other go below each other. */
export const useBigText = () => { const { fontScale } = useWindowDimensions(); return Platform.OS !== 'web' && fontScale >= 1.3; };
/** For things that share a line (`flexWrap` on the line): one whose longest word has no room goes to the next line, never over its neighbour (P125, 24 Dec 2026: 200 percent). A browser knows when; a phone goes by its text size. */
export function useRoom(share: '45%' | '100%' = '45%'): ViewStyle { const big = useBigText(); return Platform.OS === 'web' ? { minWidth: 'min-content' } as unknown as ViewStyle : big ? { flexBasis: share } : {}; }
export type Reach = { top: number; right: number; bottom: number; left: number };
export const NO_REACH: Reach = { top: 0, right: 0, bottom: 0, left: 0 };
type Key = { key?: string; repeat?: boolean; preventDefault?: () => void };
/** Choices that a browser's own answer Space for; react-native-web does so only for buttons. */
const CHOICES = ['radio', 'checkbox', 'switch'];
const UNDER = { zIndex: 'auto' } as unknown as ViewStyle; // not a layer of its own, so its reach can lie under its neighbours
/** A button that answers taps up to `reach` points outside its drawing, which keeps its size and place. A phone uses hitSlop (inside the parent's box, so give a tight parent padding and the same negative margin);
 * a browser ignores hitSlop, so there an invisible child reaches out. Together with the drawing it must make at least 44 by 44: testing/v6/access.touch-focus.spec.ts measures it.
 * A radio, a checkbox and a switch also answer Space. */
export function Tap({ reach, border: line, under = false, press, children, style, ...props }: Omit<PressableProps, 'children' | 'hitSlop'> & { ref?: React.Ref<Box>; reach: Reach; /** Its line's width, when its style does not say it: a browser places the child from inside the line. */ border?: number; /** In rows close together: the reach lies under the drawings around it, so every drawing keeps its own taps; of the space between two rows the lower one has 1 point, the upper one the rest. */ under?: boolean; /** How it answers a finger: as a V6 card or a V6 button. Left out: it stays still. */ press?: Press; children: React.ReactNode }) {
  const { scale, down, up } = usePress(press), moves = !!press && !props.disabled, phone = moves && Platform.OS !== 'web';
  const flat = StyleSheet.flatten(typeof style === 'function' ? undefined : style), border = line ?? (typeof flat?.borderWidth === 'number' ? flat.borderWidth : 0);
  const across: ViewStyle = { position: 'absolute', left: -reach.left - border, right: -reach.right - border };
  const space = Platform.OS === 'web' && CHOICES.includes(String(props.role ?? props.accessibilityRole)) ? { onKeyDown: (e: Key) => { if (e.key !== ' ') return; e.preventDefault?.(); if (!e.repeat && !props.disabled) props.onPress?.(e as never); } } as object : undefined;
  const Box = (phone ? PressableThatMoves : Pressable) as typeof Pressable;
  return <Box accessibilityRole="button" hitSlop={reach} {...space} {...props} {...(moves ? marks(pressMark(press), props) : {})} {...(phone ? { onPressIn: e => { down(); props.onPressIn?.(e); }, onPressOut: e => { up(); props.onPressOut?.(e); } } as Pick<PressableProps, 'onPressIn' | 'onPressOut'> : {})}
    style={phone ? [typeof style === 'function' ? style({ pressed: false } as never) : style, { transform: [{ scale }] }] as never : under && Platform.OS === 'web' ? [style as StyleProp<ViewStyle>, UNDER] : style}>
    {Platform.OS === 'web' && (under ? <><View aria-hidden style={{ ...across, zIndex: -2, top: -reach.top - border, bottom: '50%' }} /><View aria-hidden style={{ ...across, zIndex: -1, top: -border - 1, bottom: -reach.bottom - border }} /></>
      : <View aria-hidden style={{ ...across, top: -reach.top - border, bottom: -reach.bottom - border }} />)}{children}
  </Box>;
}
/** Both marks: how it moves, and what the caller says about it. */
const marks = (press: object, own: object) => { const a = press as { dataSet?: object }, b = own as { dataSet?: object }; return a.dataSet && b.dataSet ? { dataSet: { ...b.dataSet, ...a.dataSet } } : a; };
const PressableThatMoves = Animated.createAnimatedComponent(Pressable);
const NATIVE_FACE: Record<string, string | undefined> = { classic: Platform.OS === 'ios' ? 'Georgia' : 'serif' };
/** The coach's font. "rounded" is Plus Jakarta Sans from the app's own files; the other two are on every phone. */
export function useFace(id?: string): string | undefined {
  const look = useLook(), font = id ?? look.chosen.font;
  if (font === 'rounded') return !isLoaded(V6_FONT) ? undefined : Platform.OS === 'web' ? `${V6_FONT}, Inter, system-ui, sans-serif` : V6_FONT; // the web list is V6's own: signs our font lacks look the same
  return Platform.OS === 'web' ? LOOK.fonts.find(f => f.id === font)?.family : NATIVE_FACE[font];
}

/** size in points at Medium (the coach's text size is applied inside Body), weight 400 to 800, line as a multiple of size (1.4 unless V6 says otherwise), track in em.
 * A heading is a part of its screen (level 2). The one that names the screen says aria-level={1}; that name is what is said when the screen opens. */
export function T({ names, size = 14, weight = 400, line = 1.4, track = 0, color = v6.ink, face, style, ...props }: TextProps & { ref?: React.Ref<React.ComponentRef<typeof NativeText>>; 'aria-level'?: 1 | 2 | 3; /** What the screen is called when its level 1 heading does not say it (the menu is headed with the coach's name). */ names?: string; face?: string; size?: number; weight?: 400 | 500 | 600 | 700 | 800; line?: number; track?: number; color?: string }) {
  const s = size * useLook().scale, family = useFace(face), usual = useContext(HeadingLevel);
  const base: TextStyle = { fontSize: s, lineHeight: s * line, fontWeight: String(weight) as TextStyle['fontWeight'], letterSpacing: s * track, color, fontFamily: family };
  if (props.accessibilityRole !== 'header') return <NativeText {...props} style={[base, style]} />;
  const level = props['aria-level'] ?? usual, heading = <NativeText {...props} aria-level={level} style={[base, style]} />;
  const name = names ?? props.children; return level === 1 && typeof name === 'string' ? <><ScreenName name={name} />{heading}</> : heading;
}
export function Logo({ size = 23, style, fit = false, alone = false }: { /** On a line with other things: a phone's app makes it smaller when the line is too short. A browser cannot; bars.tsx measures there. */ fit?: boolean; /** On a line of its own: never wider than the phone less its two margins, however large the phone's text or its font. */ alone?: boolean; size?: number; style?: StyleProp<TextStyle> }) {
  const { main } = useLook().c, { width } = useWindowDimensions(), [now, setNow] = useState({ width, part: 1 }), part = now.width === width ? now.part : 1, el = useRef<React.ComponentRef<typeof NativeText>>(null);
  const see = () => { const e = alone && Platform.OS === 'web' ? el.current as unknown as HTMLElement | null : null, room = width - 32; if (e && room > 0 && part > 0.35 /* the end, whatever a browser measures */ && e.scrollWidth > room) setNow({ width, part: Math.max(0.35, part * Math.min(0.98, room / e.scrollWidth)) }); };
  useLayoutEffect(see); const own = size * part;
  return <T ref={el} onLayout={see} size={own} weight={800} track={-0.03} style={style} accessibilityLabel="Coach Plus" {...((fit || alone) && Platform.OS !== 'web' ? { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.6 } : {})}>coach<T size={own} weight={800} track={-0.03} color={main}>plus.</T></T>;
}
function Button({ title, onPress, kind = 'plain', small = false, rows = false, wide = !small, disabled = false, label, tag, tone, reach, style, main: mark, ref, onLayout }: { ref?: React.Ref<Box>; onLayout?: () => void; /** The screen's main button (dock.tsx). */ main?: boolean; /** Where the usual one would lie over a neighbour's. */ reach?: Reach; /** The colour of its words, in a coloured note. */ tone?: 'warn'; /** V6's small tag after the title, such as SIMULATED. */ tag?: string; small?: boolean; /** Small, among others that go onto a second line 8 below: a row answers in 44 without a neighbour's taps. */ rows?: boolean; /** Fills the row. Off: as wide as its words. */ wide?: boolean; title: string; /** For screen readers, only when the title alone is unclear. */ label?: string; onPress: () => void; kind?: 'main' | 'plain' | 'accent' | 'ghost'; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useLook(), main = kind === 'main', accent = kind === 'accent';
  return <Tap ref={ref} onLayout={onLayout} {...(mark && MAIN_MARK)} under={rows} reach={reach ?? (rows ? { top: 12, right: 4, bottom: 12, left: 4 } : small ? { top: 6, right: 6, bottom: 6, left: 6 } : { top: 4, right: 0, bottom: 4, left: 0 })} accessibilityLabel={label ?? (tag ? `${title} ${tag}` : title)} accessibilityState={{ disabled }} disabled={disabled} press="button" onPress={onPress}
    style={[{ width: wide ? '100%' : undefined, alignSelf: wide ? undefined : 'flex-start', alignItems: 'center', justifyContent: 'center', paddingVertical: small ? 7 : 11, paddingHorizontal: small ? 12 : 16, borderRadius: 999, borderWidth: 1, borderColor: main || accent ? 'transparent' : c.line, backgroundColor: main ? c.main : accent ? c.accent : kind === 'ghost' ? 'transparent' : c.raised, opacity: disabled ? 0.4 : 1 }, style]}>
    {tag ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' }}><T size={small ? 12.5 : 13.5} weight={700} color={main ? c.onMain : accent ? c.onAccent : c.ink}>{title}</T><View style={{ marginLeft: 12, borderWidth: 1, borderColor: c.warn, borderRadius: 7, paddingVertical: 1, paddingHorizontal: 6 }}><T size={10} weight={700} color={c.warn}>{tag}</T></View></View>
      : <T size={small ? 12.5 : 13.5} weight={700} color={main ? c.onMain : accent ? c.onAccent : tone ? c[tone] : c.ink} style={{ textAlign: 'center' }}>{title}</T>}
  </Tap>;
}
export type BtnProps = Omit<React.ComponentProps<typeof Button>, 'main' | 'ref' | 'onLayout'> & { /** A full-width main button that must stay where it is, as in a part that opens inside a screen. */ stays?: boolean };
/** A button. The last full-width main button of a screen moves into the fixed bar when it would be out of sight (dock.tsx). */
export function Btn({ stays = false, ...props }: BtnProps) {
  const own = StyleSheet.flatten(props.style) ?? {}, tight = useTight(), here = useMainHere(), takes = !stays && props.kind === 'main' && (props.wide ?? !props.small) && own.flex === undefined && own.width === undefined;
  const style = tight && typeof own.marginTop === 'number' ? [props.style, { marginTop: closer(own.marginTop, true) }] : props.style;
  return useFixed(takes, style, extra => <Button {...props} {...extra} main={takes && here} />);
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
export function Cover({ source, width, height, focusX, focusY }: { source: ImageSourcePropType; width: number; height: number; focusX: number; focusY: number }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const k = Math.max(box.w / width, box.h / height), w = width * k, h = height * k, uri = typeof source === 'object' && !Array.isArray(source) && 'uri' in source ? source.uri : '';
  if (Platform.OS === 'web') return <View style={[fill, { backgroundImage: `url("${uri}")`, backgroundSize: 'cover', backgroundPosition: `${focusX * 100}% ${focusY * 100}%` } as ViewStyle]} />;
  return <View style={[fill, { overflow: 'hidden' }]} onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
    {box.w > 0 && <Image accessible={false} source={source} style={{ position: 'absolute', width: w, height: h, left: (box.w - w) * focusX, top: (box.h - h) * focusY }} />}
  </View>;
}
/** The V6 phone background for a theme: a soft glow at the top, then the theme's base colour. */
export function Stage({ glow, base, children, testID, place, ownTitle }: { glow: string; base: string; children: React.ReactNode; /** Another one is another screen (see place.tsx). */ testID?: string; /** Its key in titles.ts, where one testID is drawn as two kinds of screen. */ place?: string; ownTitle?: boolean }) {
  return <View testID={testID} style={{ flex: 1, backgroundColor: base, overflow: 'hidden' }}><Glow from={glow} to={base} x={0.5} y={0} rx={1.2} ry={0.6} end={0.55} /><Place id={place ?? testID ?? ''} ownTitle={ownTitle}>{children}</Place></View>;
}
export type ErrorWords = { details: string; reference: (code: string) => string };
/** One error in the V6 look. As in FieldError, a support reference ("PP-...") waits behind Details; a screen that gives no words for that shows the message whole. */
export function ErrorText({ id, message, words, size = 12.5, style }: { id?: string; message: string; words?: ErrorWords; size?: number; style?: StyleProp<ViewStyle> }) {
  const [open, setOpen] = useState(false), { message: text, reference } = words ? splitReference(message) : { message, reference: '' };
  return <View style={style}>
    <T nativeID={id} accessibilityRole="alert" size={size} weight={600} color={v6.bad}>{text}</T>
    {!!words && !!reference && <Pressable accessibilityRole="button" accessibilityLabel={words.details} accessibilityState={{ expanded: open }} aria-expanded={open} onPress={() => setOpen(v => !v)} style={{ alignSelf: 'flex-start', minWidth: 60, minHeight: 44, justifyContent: 'center' }}>
      <T size={12.5} weight={600} color={v6.muted} style={{ textDecorationLine: 'underline' }}>{words.details}</T>
    </Pressable>}
    {!!words && !!reference && open && <T selectable size={12.5} color={v6.muted}>{words.reference(reference)}</T>}
  </View>;
}
const FIELD = 43.6;
/** The button in a field (Paste, Show). Where the phone's text is so large that it would lie on the hint, it goes under the field (QA-DEF-15012), and stays there: it does not jump while the coach types. A browser is asked how wide the hint is; a phone goes by its text size. */
function useSide(side: React.ReactNode, hint?: string) {
  const big = useBigText(), box = useRef<Box>(null), [seen, setSeen] = useState(0), under = !!side && !!hint && (big || seen > 0);
  useLayoutEffect(() => {
    const own = Platform.OS === 'web' && side ? box.current as unknown as HTMLElement | null : null, field = own?.parentElement?.querySelector('input'), button = own?.firstElementChild; if (!own || !hint || !field || !button || typeof ResizeObserver === 'undefined') return;
    const see = () => { const pen = document.createElement('canvas').getContext('2d'), s = getComputedStyle(field), r = button.getBoundingClientRect(); if (!pen || !r.width) return; pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      if (under || field.getBoundingClientRect().left + parseFloat(s.paddingLeft) + pen.measureText(hint).width > r.left) setSeen(Math.ceil(r.height)); };
    see(); const watch = new ResizeObserver(see); watch.observe(button); return () => watch.disconnect();
  });
  return { under, low: (seen || 34) + 10, side: side ? <View ref={box} pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: under ? FIELD - 3 : 0 }}>{side}</View> : side };
}
/** A label over a rounded input. `side` sits inside the input on the right. */
export const FieldBox = React.forwardRef<React.ComponentRef<typeof TextInput>, TextInputProps & { label: string; note?: string; showLabel?: boolean; labelLine?: number; error?: string | null; words?: ErrorWords; side?: React.ReactNode }>(function FieldBox({ label, note, showLabel = true, labelLine = 19.6, error, words, side, style, ...props }, ref) {
  const [focus, setFocus] = useState(false), id = `v6err-${label}`, { c, scale } = useLook(), family = useFace(), { side: beside, under, low } = useSide(side, props.placeholder);
  return <View>
    {showLabel && <T size={13} line={labelLine / 13} color={v6.muted}>{label}{!!note && ` ${note}`}</T>}
    <View style={under && { paddingBottom: low }}>
      <TextInput ref={ref} accessibilityLabel={label} placeholderTextColor={v6.placeholder} {...fieldA11y(id, error)} {...props}
        onFocus={e => { setFocus(true); props.onFocus?.(e); }} onBlur={e => { setFocus(false); props.onBlur?.(e); }}
        style={[{ height: FIELD, borderWidth: 1, borderColor: error ? v6.bad : focus ? c.main : c.line, borderRadius: 14, backgroundColor: v6.field, color: v6.ink, paddingHorizontal: 13, fontSize: 14 * scale, fontFamily: family }, props.multiline && { height: undefined, paddingVertical: 11, lineHeight: 19.6 * scale, minHeight: 21.6 + 19.6 * (props.numberOfLines ?? 4) * scale, textAlignVertical: 'top' }, !!side && { paddingRight: under ? 3 : 60 }, style]} />
      {beside}
    </View>
    {!!error && <ErrorText id={id} message={error} words={words} style={{ marginTop: 4 }} />}
  </View>;
});
/** The header of every V6 screen that is not a tab: a ringed Back button and a title. */
export function TitleBar({ title, names, sub, onBack, back, right, main: given }: { title?: string; /** What Back says, when it is not only "Back". */ back?: string; /** Buttons at the end of the line (V6.4): HeadButton. */ right?: React.ReactNode; names?: string; sub?: string; /** Left out: no Back button, as on the parent-page snapshot. */ onBack?: () => void; main?: string }) {
  const look = useLook(), main = given ?? look.c.main, top = useTopSpace(), big = useBigText(), [seen, setSeen] = useState(false), onLarge = () => setSeen(true);
  const under = !!right && (big || seen); // the phone's own very large text: the buttons go under the title, which needs the whole line (QA-DEF-15005). It stays so while the screen is open: turning a phone does not change its text size.
  useBack(STEP, onBack);
  return <View testID="v6-title" style={{ flexDirection: 'row', flexWrap: under ? 'wrap' : 'nowrap', alignItems: 'center', gap: 10, minHeight: top + 60, paddingTop: top + 12, paddingHorizontal: 16, paddingBottom: 4 }}>
    {onBack && <Tap reach={{ top: 4, right: 4, bottom: 4, left: 4 }} accessibilityLabel={back ?? look.t('common.back')} onPress={onBack} style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: main, alignItems: 'center', justifyContent: 'center' }}><T size={18} color={main}>‹</T></Tap>}
    <View style={{ flex: 1, minWidth: 0 }}>{!!title && <OneLine accessibilityRole="header" aria-level={1} names={names} size={20} least={15} weight={800} line={1.2} track={-0.02} onLarge={onLarge}>{title}</OneLine>}
      {!!sub && <OneLine size={12} least={10.5} weight={500} line={1.35} color={look.c.muted} style={{ marginTop: 2 }} onLarge={onLarge}>{sub}</OneLine>}</View>{!!right && <View style={{ flexDirection: 'row', gap: 6, ...(under ? { flexBasis: '100%', flexWrap: 'wrap', justifyContent: 'flex-end' } : {}) }}>{right}</View>}
  </View>;
}
/** One line of a title bar (V6.5): too long, it gets smaller in half points down to `least`, then ends in "…" (a screen reader still reads it whole). Where the phone itself makes the words much larger it goes onto a second line instead: nothing is lost there. */
function OneLine({ size, least, children, style, onLarge, ...props }: Omit<React.ComponentProps<typeof T>, 'size' | 'children' | 'line'> & { size: number; least: number; line: number; children: string; /** The phone itself makes the words much larger, and they do not fit. */ onLarge: () => void }) {
  const big = useBigText(), { width } = useWindowDimensions(), face = useFace(), [now, setNow] = useState({ key: '', size, wraps: false }), key = `${children}|${width}|${face}`, fits = now.key === key ? now : { key, size, wraps: false }, el = useRef<React.ComponentRef<typeof NativeText>>(null);
  const see = () => { if (Platform.OS !== 'web') return; const e = el.current as unknown as HTMLElement | null; if (!e || fits.wraps || e.scrollWidth <= e.clientWidth) return;
    if (parseFloat(getComputedStyle(e).fontSize) > size * 1.25 || e.offsetHeight > size * props.line * 1.25) { setNow({ key, size: least, wraps: true }); onLarge(); } else if (fits.size > least) setNow({ key, size: Math.max(least, fits.size - 0.5), wraps: false }); };
  useLayoutEffect(see);
  const wraps = fits.wraps || big;
  return <T {...props} ref={el} {...LINE_MARK} size={fits.size} onLayout={see} {...(wraps ? {} : { numberOfLines: 1 })} {...(Platform.OS === 'web' ? {} : { adjustsFontSizeToFit: !wraps, minimumFontScale: least / size })} style={style}>{children}</T>;
}
const LINE_MARK = (Platform.OS === 'web' ? { dataSet: { v6line: '1' } } : {}) as object;
/** V6.4's small button at the right of a title: Profile, Skip, Help. */
export function HeadButton({ title, label, onPress }: { title: string; label?: string; onPress: () => void }) {
  const { c } = useLook();
  return <Tap reach={{ top: 5, right: 4, bottom: 5, left: 4 }} accessibilityLabel={label ?? title} onPress={onPress} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.chip }}><T size={12.5} weight={700}>{title}</T></Tap>;
}
/** Three-part progress bar with its names underneath. `at` counts from 1. */
export function Steps({ at, names, main: given }: { at: number; names: readonly string[]; main?: string }) {
  const look = useLook(), main = given ?? look.c.main;
  return <View accessibilityRole="progressbar" accessibilityLabel={look.t(`common.step-${at}-of-3` as 'common.step-1-of-3')} aria-valuemin={1} aria-valuemax={names.length} aria-valuenow={at} style={{ marginTop: 10, marginBottom: 6 }}>
    <View style={{ flexDirection: 'row', gap: 6, marginBottom: 4 }}>{names.map((n, i) => <View key={n} style={{ flex: 1, height: 6, borderRadius: 6, backgroundColor: i < at ? main : v6.track }} />)}</View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{names.map((n, i) => <T key={n} size={11} weight={i + 1 === at ? 700 : 400} color={i + 1 === at ? v6.ink : v6.muted}>{n}</T>)}</View>
  </View>;
}
export function Chip({ title, on = false, onPress, accent: given, role = 'button', paper = false, roomy = false }: { /** In a list V6 does not draw: the rows stand 45 apart, so each answers in a full 44. */ roomy?: boolean; title: string; on?: boolean; /** Left out: a label, not a button. */ onPress?: () => void; accent?: string; role?: 'button' | 'checkbox' | 'radio'; /** On the parent page. */ paper?: boolean }) {
  const look = useLook(), [first, setFirst] = useState(true), accent = given ?? look.c.accent, words = <T size={12.5} weight={600} color={paper ? look.c.paperInk : on ? v6.onAccent : v6.ink}>{title}</T>;
  const shape: ViewStyle = { alignSelf: 'flex-start', maxWidth: '100%', minHeight: 33.5 /* as at Medium: with Small text the rows would be too close for a finger */, justifyContent: 'center', paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: paper ? look.c.paperLine : on ? 'transparent' : v6.line, backgroundColor: paper ? look.c.white : on ? accent : v6.chipFill, marginTop: 3, marginRight: 4 };
  if (!onPress) return <View style={shape}>{words}</View>;
  // V6 draws the rows 36.5 apart, so a chip between two rows has only that. The first and the last row reach out to a full 44, at every text size.
  // In a browser the reach lies under the other chips (`under`); on a phone the first row is known by its place.
  const high = Math.max(33.5, 17.5 * look.scale + 16), out = 45 - high, up = Math.max(0, 42.5 - high), web = Platform.OS === 'web', room = Math.max(3, 45 - high); // up: with the space below it 44, and the heading above stays free
  return <Tap under accessibilityRole={role} accessibilityLabel={title} {...(role === 'button' ? { 'aria-pressed': on } : { 'aria-checked': on })} reach={roomy ? { top: room / 2, right: 2, bottom: room / 2, left: 2 } : { top: web || first ? up : 1.5, right: 2, bottom: out, left: 2 }} {...(web ? {} : { onLayout: e => setFirst(e.nativeEvent.layout.y < 10) } satisfies Pick<PressableProps, 'onLayout'>)} onPress={onPress} style={roomy ? { ...shape, marginTop: room } : shape}>{words}</Tap>;
}
