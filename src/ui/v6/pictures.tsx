// Gradients, the coach's character, activity and week pictures (02-DESIGN-SPEC.md sections 5 to 7). Every picture comes from the library by id.
import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, Image as SvgImage, LinearGradient, Mask, Rect, Stop, SvgUri } from 'react-native-svg';
import { PICTURES, type Picture } from '../../library';
import { ownCourse } from '../../onboarding/v6Subjects';
import { Avatar } from './Avatar';
import { Cover, useReducedMotion } from './kit';
import { useLook } from './look';

const fill: ViewStyle = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 };
const web = Platform.OS === 'web';
let made = 0;
const useId = () => useState(() => `v6p${++made}`)[0];

type Stops = readonly (readonly [string, number])[];
export const cssGradient = (angle: number, stops: Stops) => `linear-gradient(${angle}deg, ${stops.map(([c, at]) => `${c} ${at * 100}%`).join(', ')})`;
/** A CSS `linear-gradient(angle, …)` behind the content of its box. stops: [colour, place 0 to 1]. Not for the prototype's soft top glow: that is Stage. */
export function Gradient({ angle, stops }: { angle: number; stops: Stops }) {
  const id = useId(), [box, setBox] = useState({ w: 0, h: 0 });
  if (web) return <View pointerEvents="none" style={[fill, { backgroundImage: cssGradient(angle, stops) } as ViewStyle]} />;
  // CSS measures the line so that its ends touch the corners; SVG needs the two end points.
  const a = angle * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), half = (Math.abs(box.w * dx) + Math.abs(box.h * dy)) / 2, x = box.w / 2, y = box.h / 2;
  return <View pointerEvents="none" style={fill} onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
    {box.w > 0 && <Svg width={box.w} height={box.h}><Defs><LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={x - dx * half} y1={y - dy * half} x2={x + dx * half} y2={y + dy * half}>
      {stops.map(([c, at], i) => <Stop key={i} offset={at} stopColor={c} />)}</LinearGradient></Defs><Rect width={box.w} height={box.h} fill={`url(#${id})`} /></Svg>}
  </View>;
}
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
/** The six illustrated avatars; without `id`, the one the coach chose. `soft`: only its own pale circle, as in the choosers; otherwise it stands on the full accent colour. */
export function CoachAvatar({ id, size: px, soft = false }: { id?: string; size: number; soft?: boolean }) {
  const { chosen, coach, c } = useLook();
  return <View style={{ width: px, height: px, borderRadius: px / 2, overflow: 'hidden', backgroundColor: soft ? undefined : c.accent }}><Avatar id={id ?? chosen.avatar} size={px} subject={coach.home} accent={c.accent} /></View>;
}
/** The round picture on Today: the character in an accent ring, or the neutral avatar. */
export function CharacterRing({ size: px = 96, onPress, label }: { size?: number; onPress?: () => void; label?: string }) {
  const { c, lib } = useLook(), who = useCharacter(), inner = px - 6;
  return <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={label ?? who?.alt} style={[{ width: px, height: px, borderRadius: px / 2, borderWidth: 3, borderColor: c.accent, backgroundColor: who ? undefined : c.accent, overflow: 'hidden' }, { boxShadow: '0 6px 20px rgba(0,0,0,0.35)' }]}>
    {who ? <Cover source={{ uri: lib.picture(who.id, inner, 2) ?? '' }} width={size(who).width} height={size(who).height} focusX={0.78} focusY={0.18} /> : <CoachAvatar size={inner} />}
  </Pressable>;
}
/** The character standing at the right of a panel (parent page, card, banner, poster). The panel clips it. */
export function CharacterScene({ height, solid = 0.55, opacity, kind = 'character' }: { height: number; solid?: number; opacity?: number; kind?: 'character' | 'scene' }) {
  const { lib } = useLook(), who = useCharacter(kind); if (!who || !height) return null;
  const f = size(who), width = height * f.width / f.height;
  return <View pointerEvents="none" style={{ position: 'absolute', right: 0, bottom: 0 }}><Faded uri={lib.picture(who.id, width, 2) ?? ''} width={width} height={height} solid={solid} from="right" opacity={opacity} /></View>;
}
/** A subject with a course of its own (chess, music) teaches what none of the four drawn sets shows: no picture then, rather than another subject's (V6-R-07). */
export const useDrawnActivities = () => !ownCourse(useLook().coach.subject);
/** The subject's one activity picture, only for Try this today (V6-R-07). */
export function ActivityPicture({ width, height }: { width: number; height: number }) {
  const { lib, coach } = useLook(), id = `activity/${coach.home}`, uri = lib.picture(id, width, 2);
  if (!uri) return null;
  if (web) { const mask = 'linear-gradient(to right, transparent, #000 22%)'; return <Image accessible={false} source={{ uri }} resizeMode="cover" style={{ width, height, maskImage: mask, WebkitMaskImage: mask } as ImageStyle} />; }
  return <Faded uri={uri} width={width} height={height} solid={0.78} from="right" />;
}
export const WEEK_MS = 3000;
/** The four week pictures of the roadmap band, 3 seconds each; with reduced motion the first one stays (V6-R-08). */
export function WeekPictures({ style }: { style?: StyleProp<ViewStyle> }) {
  const { lib, coach, c } = useLook(), still = useReducedMotion(), [at, setAt] = useState(0), [h, setH] = useState(0);
  const drawn = useDrawnActivities(), weeks = PICTURES.filter(p => drawn && p.kind === 'week' && p.subject === coach.home).sort((a, b) => a.week! - b.week!);
  useEffect(() => { if (still || !weeks.length) { setAt(0); return; } const t = setInterval(() => setAt(n => (n + 1) % weeks.length), WEEK_MS); return () => clearInterval(t); }, [still, weeks.length]);
  const mask = 'linear-gradient(to right, transparent 0, #000 40%)';
  return <View testID="v6-weeks" aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none" onLayout={e => setH(e.nativeEvent.layout.height)}
    style={[{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '50%', overflow: 'hidden' }, web && { maskImage: mask, WebkitMaskImage: mask } as ViewStyle, style]}>
    {weeks.map((w, i) => { const uri = lib.picture(w.id, 200) ?? '';
      const show = [fill, { opacity: i === at ? 1 : 0, transform: [{ scale: 1.15 }], transformOrigin: '70% 50%' }, web && !still && { transitionProperty: 'opacity', transitionDuration: '600ms' }] as ViewStyle[];
      return <View key={w.id} style={show}>{web ? <Image accessible={false} source={{ uri }} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : h > 0 && i === at && <SvgUri uri={uri} width="100%" height={h} preserveAspectRatio="xMidYMid slice" />}</View>; })}
    {!web && <Gradient angle={90} stops={[[c.bandFrom, 0], [`${c.bandFrom}00`, 0.4]]} />}
  </View>;
}
/** The painted panel of the parent page, card, banner and poster. */
export function Panel({ angle = 150, style, children }: React.PropsWithChildren<{ angle?: number; style?: StyleProp<ViewStyle> }>) {
  const { c } = useLook(); return <View style={[{ overflow: 'hidden' }, style]}><Gradient angle={angle} stops={[[c.panelFrom, 0], [c.panelTo, 1]]} />{children}</View>;
}
