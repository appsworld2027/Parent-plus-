// Gradients, the coach's character, activity and week pictures (02-DESIGN-SPEC.md sections 5 to 7). Every picture comes from the library by id.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, Image as SvgImage, LinearGradient, Mask, Rect, Stop, SvgUri } from 'react-native-svg';
import { PICTURES, type Picture } from '../../library';
import { drawnSubject } from '../../onboarding/v6Subjects';
import { Avatar } from './Avatar';
import { Cover, useReducedMotion } from './kit';
import { useLook } from './look';
import { EASE, WEEKS_MS, move } from './motion';

const fill: ViewStyle = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 };
const web = Platform.OS === 'web';
let made = 0;
const useId = () => useState(() => `v6p${++made}`)[0];

type Stops = readonly (readonly [string, number])[];
export const cssGradient = (angle: number, stops: Stops) => `linear-gradient(${angle}deg, ${stops.map(([c, at]) => `${c} ${at * 100}%`).join(', ')})`;
/** For a box with a see-through line around it: V6 paints the gradient under that line too, which only the box's own background can do. */
export const underLine = (angle: number, stops: Stops): ViewStyle => (web ? { backgroundImage: cssGradient(angle, stops) } as ViewStyle : {});
/** A CSS `linear-gradient(angle, …)` behind the content of its box. stops: [colour, place 0 to 1]. Not for the prototype's soft top glow: that is Stage. */
export function Gradient({ angle, stops, under = false }: { angle: number; stops: Stops; /** The box carries `underLine` too. */ under?: boolean }) {
  const id = useId(), [box, setBox] = useState({ w: 0, h: 0 });
  if (web && under) return null;
  if (web) return <View pointerEvents="none" style={[fill, { backgroundImage: cssGradient(angle, stops) } as ViewStyle]} />;
  // CSS measures the line so that its ends touch the corners; SVG needs the two end points.
  const a = angle * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), half = (Math.abs(box.w * dx) + Math.abs(box.h * dy)) / 2, x = box.w / 2, y = box.h / 2;
  return <View pointerEvents="none" style={fill} onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
    {box.w > 0 && <Svg width={box.w} height={box.h}><Defs><LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={x - dx * half} y1={y - dy * half} x2={x + dx * half} y2={y + dy * half}>
      {stops.map(([c, at], i) => <Stop key={i} offset={at} stopColor={c} />)}</LinearGradient></Defs><Rect width={box.w} height={box.h} fill={`url(#${id})`} /></Svg>}
  </View>;
}
/** A browser's own picture element, as in V6. React Native's web Image paints a background, whose size a browser rounds to whole points. */
function Drawn({ uri, style }: { uri: string; style?: React.CSSProperties }) { return <img src={uri} alt="" draggable={false} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', ...style }} />; }
/** A picture that fades out towards one side, so words stay readable on the panel behind it. `solid`: the share of its width that stays full. */
function Faded({ uri, width, height, solid, from, opacity = 1 }: { uri: string; width: number; height: number; solid: number; /** The side that stays full. */ from: 'left' | 'right'; opacity?: number }) {
  const id = useId();
  if (web) {
    const mask = `linear-gradient(to ${from === 'right' ? 'left' : 'right'}, #000 ${solid * 100}%, transparent)`;
    return <Image accessible={false} source={{ uri }} resizeMode="cover" style={{ width, height, opacity, maskImage: mask, WebkitMaskImage: mask } as ImageStyle} />;
  }
  const near = from === 'right' ? 1 : 0;
  return <Svg width={width} height={height} opacity={opacity}><Defs><LinearGradient id={id} x1={near} y1="0" x2={1 - near} y2="0"><Stop offset={solid} stopColor="#fff" /><Stop offset="1" stopColor="#fff" stopOpacity={0} /></LinearGradient>
    <Mask id={`${id}m`}><Rect width={width} height={height} fill={`url(#${id})`} /></Mask></Defs><SvgImage href={{ uri }} width={width} height={height} preserveAspectRatio="xMidYMid slice" mask={`url(#${id}m)`} /></Svg>;
}
const size = (p: Picture) => p.files[p.files.length - 1];

/** The coach's character for this look, or null when none is drawn or no gender is chosen (V6-R-46): show CoachAvatar then. */
export function useCharacter(kind: 'character' | 'scene' = 'character'): Picture | null { const { lib, coach } = useLook(); return lib.character(coach.gender, kind); }
/** The six illustrated avatars; without `id`, the one the coach chose. `soft`: only its own pale circle, as in the choosers; otherwise it stands on the full accent colour. `whole`: the drawing keeps its square lower corners (Make it yours). */
export function CoachAvatar({ id, size: px, soft = false, whole = false }: { id?: string; size: number; soft?: boolean; whole?: boolean }) {
  const { chosen, coach, c } = useLook();
  return <View style={{ width: px, height: px, borderRadius: whole ? 0 : px / 2, overflow: soft && web ? 'visible' /* the drawing is round itself; cut twice, its edge is too dark */ : 'hidden', backgroundColor: soft ? undefined : c.accent }}><Avatar whole={whole || !soft} id={id ?? chosen.avatar} size={px} subject={coach.subject /* never the neighbour's, whose look is borrowed (QA-DEF-14221) */} accent={c.accent} /></View>;
}
/** The coach's character filling a box, cut as V6 cuts it (80% across, 18% down); without one, the chosen avatar on the same ground. */
export function CoachCover({ style, wide = 260 }: { style?: StyleProp<ViewStyle>; /** About how wide it is drawn, for a file that fits. */ wide?: number }) {
  const { lib, c } = useLook(), who = useCharacter(), [w, setW] = useState(0), box: StyleProp<ViewStyle> = [{ overflow: 'hidden', backgroundColor: c.panelTo, alignItems: 'center', justifyContent: 'center' }, style], at = (width: number) => lib.picture(who!.id, width, 2) ?? '';
  // No `no-repeat`, as in V6: with it a browser rounds the picture to whole points and paints the dark ground under its round corners.
  if (web && who) return <View style={[box, { backgroundImage: `url("${at(wide)}")`, backgroundPosition: '80% 18%', backgroundSize: 'cover' } as ViewStyle]} />;
  return <View style={box} onLayout={e => setW(e.nativeEvent.layout.width)}>{!who ? <CoachAvatar size={56} /> : w > 0 && <Cover source={{ uri: at(w) }} width={size(who).width} height={size(who).height} focusX={0.8} focusY={0.18} />}</View>;
}
/** The round picture on Today: the character in an accent ring, or the neutral avatar. */
export function CharacterRing({ size: px = 96, onPress, label }: { size?: number; onPress?: () => void; label?: string }) {
  const { c, lib } = useLook(), who = useCharacter(), inner = px - 6;
  const round: ViewStyle = { width: px, height: px, borderRadius: px / 2, backgroundColor: who ? undefined : c.accent, overflow: 'hidden', boxShadow: '0 6px 20px rgba(0,0,0,0.35)' }, uri = who && (lib.picture(who.id, inner, 2) ?? '');
  const control = { disabled: !onPress, onPress, accessibilityRole: onPress ? 'button' : 'image', accessibilityLabel: label ?? who?.alt } as const;
  // On the web the picture is the button's own background, as in V6: the browser then blends it with the ring and no dark line shows between them.
  if (web && who) return <Pressable {...control} style={[round, { borderWidth: 3, borderColor: c.accent }, { backgroundImage: `url("${uri}")`, backgroundPosition: '78% 18%', backgroundSize: 'cover', backgroundRepeat: 'no-repeat' } as ViewStyle]} />;
  // On a phone the ring lies over the picture's edge, for the same reason.
  return <Pressable {...control} style={round}>
    <View style={{ position: 'absolute', top: 3, right: 3, bottom: 3, left: 3 }}>{who ? <Cover source={{ uri: uri! }} width={size(who).width} height={size(who).height} focusX={0.78} focusY={0.18} /> : <CoachAvatar size={inner} />}</View>
    <View pointerEvents="none" style={[fill, { borderRadius: px / 2, borderWidth: 3, borderColor: c.accent }]} />
  </Pressable>;
}
/** The character standing at the right of a panel (parent page, card, banner, poster). The panel clips it. `share`: how much of the panel's height it takes. `edge`: its upper edge fades as well. V6 has no such edge, so only a picture the app itself draws smaller asks for it (QA-DEF-14905). */
export function CharacterScene({ height, share = 1, solid = 0.55, opacity = 1, kind = 'character', edge = false }: { /** Of the panel, measured. */ height: number; share?: number; edge?: boolean; solid?: number; opacity?: number; kind?: 'character' | 'scene' }) {
  const { lib } = useLook(), who = useCharacter(kind); if (!who || !height) return null;
  const f = size(who), tall = height * share, width = tall * f.width / f.height, uri = lib.picture(who.id, width, 2) ?? '';
  // The browser sizes it as a share of the panel, as V6 does: a measured height is a whole number there and would move the picture by half a point.
  if (web) {
    const mask = `linear-gradient(to left, #000 ${solid * 100}%, transparent)${edge ? ', linear-gradient(to top, #000 78%, transparent)' : ''}`; return <View pointerEvents="none" style={{ position: 'absolute', right: 0, bottom: 0, height: `${share * 100}%`, aspectRatio: f.width / f.height }}><Drawn uri={uri} style={{ opacity, maskImage: mask, WebkitMaskImage: mask, ...(edge && { maskComposite: 'intersect', WebkitMaskComposite: 'source-in' }) }} /></View>; }
  return <View pointerEvents="none" style={{ position: 'absolute', right: 0, bottom: 0 }}><Faded uri={uri} width={width} height={tall} solid={solid} from="right" opacity={opacity} /></View>;
}
/** Outside the four subjects V6 draws there is no fitting activity picture yet: none is shown, rather than another subject's (V6-R-07). */
export const useDrawnActivities = () => drawnSubject(useLook().coach.subject);
/** The subject's one activity picture, only for Try this today (V6-R-07). */
export function ActivityPicture({ width, height }: { /** Of the phone's drawing; a browser fills the box itself. */ width: number; height: number }) {
  const { lib, coach } = useLook(), id = `activity/${coach.home}`, uri = lib.picture(id, width, 2);
  if (!uri) return null;
  if (web) { const mask = 'linear-gradient(to right, transparent, #000 22%)'; return <Drawn uri={uri} style={{ maskImage: mask, WebkitMaskImage: mask }} />; }
  return <Faded uri={uri} width={width} height={height} solid={0.78} from="right" />;
}
export const WEEK_MS = 3000;
/** The four week pictures of the roadmap band, 3 seconds each; with reduced motion the first one stays (V6-R-08). `course`: the one the band names, which need not be the coach's main subject (QA-DEF-14462). */
export function WeekPictures({ course, style }: { course: string; style?: StyleProp<ViewStyle> }) {
  const { lib, c } = useLook(), still = useReducedMotion(), [h, setH] = useState(0), clock = useRef(new Animated.Value(0)).current, [again, setAgain] = useState(false);
  const drawn = drawnSubject(course), weeks = PICTURES.filter(p => drawn && p.kind === 'week' && p.subject === course).sort((a, b) => a.week! - b.week!);
  useEffect(() => { if (web || still || !drawn) return; clock.setValue(0); const run = Animated.loop(Animated.timing(clock, { toValue: WEEKS_MS, duration: WEEKS_MS, easing: Easing.linear, useNativeDriver: true })); run.start(); const t = setTimeout(() => setAgain(true), WEEKS_MS / 2); return () => { run.stop(); clearTimeout(t); }; }, [clock, still, drawn]);
  const mask = 'linear-gradient(to right, transparent 0, #000 40%)';
  return <View testID="v6-weeks" aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none" onLayout={e => setH(e.nativeEvent.layout.height)}
    style={[{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '50%', overflow: 'hidden' }, web && { maskImage: mask, WebkitMaskImage: mask } as ViewStyle, style]}>
    {weeks.map((w, i) => { const uri = lib.picture(w.id, 200) ?? '';
      return <Animated.View key={w.id} style={[fill, { opacity: i ? 0 : 1 }, !still && (web ? move('week', WEEKS_MS, { delay: i * WEEK_MS, loop: true, fill: 'both' }) : weekAt(clock, i, again))]}>
        <View style={[fill, { transform: [{ scale: 1.15 }], transformOrigin: '70% 50%' }]}>{web ? <WeekDrawing uri={uri} /> : h > 0 && <SvgUri uri={uri} width="100%" height={h} preserveAspectRatio="xMidYMid slice" />}</View></Animated.View>; })}
    {!web && <Gradient angle={90} stops={[[c.bandFrom, 0], [`${c.bandFrom}00`, 0.4]]} />}
  </View>;
}
/** V6 draws the week pictures in an SVG frame of its own; an <img> would round their edges to whole points. */
function WeekDrawing({ uri }: { uri: string }) { return <svg viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" style={{ display: 'block' }}><image href={uri} width={200} height={130} /></svg>; }
/** A phone: V6's keyframes on one 12-second clock. A picture comes in over 0.6 s, stays until 3 s and is gone at 3.72 s while it settles from 106 to 100 %. The fourth leaves as the clock starts again, so not the first time (`again`). */
function weekAt(clock: Animated.Value, i: number, again: boolean) {
  const from = i * WEEK_MS, out = from + 3720 - WEEKS_MS, turn = (inputRange: number[], outputRange: number[]) => clock.interpolate({ inputRange, outputRange, easing: EASE, extrapolate: 'clamp' });
  return { opacity: out > 0 ? turn([0, out, from, from + 600], [again ? 1 : 0, 0, 0, 1]) : turn([from, from + 600, from + 3000, from + 3720], [0, 1, 1, 0]), transform: [{ scale: turn([from, Math.min(from + 3720, WEEKS_MS)], [1.06, 1]) }] };
}
/** The painted panel of the parent page, card, banner and poster. */
export function Panel({ angle = 150, style, children }: React.PropsWithChildren<{ angle?: number; style?: StyleProp<ViewStyle> }>) {
  const { c } = useLook(), stops: Stops = [[c.panelFrom, 0], [c.panelTo, 1]]; return <View style={[{ overflow: 'hidden' }, underLine(angle, stops), style]}><Gradient under angle={angle} stops={stops} />{children}</View>;
}
