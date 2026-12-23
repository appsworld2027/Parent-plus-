// Parts only these two screens use (V6 `.lab`, `.pill`, the swatches and the save notice). Shared parts come from src/ui/v6.
import React, { useState } from 'react';
import { Pressable, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { T, v6 } from '../../ui/v6/kit';
import type { useLook } from './LookProvider';

let made = 0;
/** CSS `linear-gradient(135deg, …)` on a box of this size. stops: [position 0 to 1, colour]. */
export function Swatch({ width, height, stops }: { width: number; height: number; stops: readonly (readonly [number, string])[] }) {
  const [id] = useState(() => `v6s${++made}`), half = (width + height) / 4;
  return <Svg width={width} height={height}><Defs><LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={width / 2 - half} y1={height / 2 - half} x2={width / 2 + half} y2={height / 2 + half}>
    {stops.map(([at, colour], i) => <Stop key={i} offset={at} stopColor={colour} />)}</LinearGradient></Defs><Rect width={width} height={height} fill={`url(#${id})`} /></Svg>;
}
export function Label({ title, note, style }: { title: string; note?: string; style?: StyleProp<ViewStyle> }) {
  const small: TextStyle = { textTransform: 'uppercase' };
  return <View style={[{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, marginBottom: 6 }, style]}>
    <T size={10.5} weight={700} track={0.13} color={v6.muted} style={small}>{title}</T>
    {!!note && <T size={10.5} weight={500} color={v6.muted}>{note}</T>}
  </View>;
}
export function Pill({ title, on, main, onPress, family }: { title: string; on: boolean; main: string; onPress: () => void; family?: string }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} aria-pressed={on} hitSlop={4} onPress={onPress}
    style={{ paddingVertical: 8, paddingHorizontal: 13, borderRadius: 12, borderWidth: 1, borderColor: on ? main : v6.line, backgroundColor: v6.chip }}>
    <T size={12.5} weight={600} color={on ? main : v6.ink} style={family ? { fontFamily: family } : undefined}>{title}</T>
  </Pressable>;
}
/** A choice that has not reached the account yet stays on screen, and the coach is told. */
export function SaveNotice({ look }: { look: ReturnType<typeof useLook> }) {
  if (look.save !== 'unsaved' && look.save !== 'refused') return null;
  return <T accessibilityRole="alert" size={12.5} weight={600} color={v6.warn} style={{ marginTop: 6 }}>{look.library.text(look.save === 'unsaved' ? 'personalise.not-saved' : 'personalise.not-accepted')}</T>;
}
/** V6 text size enlarges the scrolling part of a screen, not its header (the prototype's `.scr { zoom }`). */
export const textZoom = (scale: number) => ({ zoom: scale }) as unknown as ViewStyle;
