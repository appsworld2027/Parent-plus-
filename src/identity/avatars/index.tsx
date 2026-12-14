// W2.1 <Avatar> (requirements 2.02, 2.03, 2.06; MODULE-CONTRACTS module 17): draws the pure layers from ./parts as SVG.
// Presentation only: the accent comes from the coach's theme, never from the style; `plain` is the original V4 look.
import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { activityArt, avatarArt, type AvatarLayer, type SkinTone } from './parts';

export { AVATAR_STYLES, AVATAR_STYLE_LABELS, SKIN_TONES, activityArt, avatarArt, avatarPropFor, avatarStyleOf } from './parts';
export type { AvatarArt, AvatarLayer, AvatarStyleKey, SkinTone } from './parts';

export type AvatarProps = { style: unknown; prop: string; accent: string; size: number; skin?: SkinTone; plain?: boolean };

export function Avatar({ style, prop, accent, size, skin, plain }: AvatarProps) {
  if (plain) return null;
  const art = avatarArt({ style, prop, accent, skin });
  return <View accessibilityRole="image" accessibilityLabel={art.label} style={{ width: size, height: size * (260 / 230) }}>
    <Svg width={size} height={size * (260 / 230)} viewBox={art.viewBox}>
      {art.layers.map(layer)}
    </Svg>
  </View>;
}

function layer(l: AvatarLayer, i: number) {
  return l.kind === 'circle'
    ? <Circle key={i} cx={l.cx} cy={l.cy} r={l.r} fill={l.fill} opacity={l.opacity} />
    : l.kind === 'rect'
      ? <Rect key={i} x={l.x} y={l.y} width={l.width} height={l.height} rx={l.rx} fill={l.fill} transform={l.rotate ? `rotate(${l.rotate} ${l.x} ${l.y})` : undefined} />
      : <Path key={i} d={l.d} fill={l.fill ?? 'none'} stroke={l.stroke} strokeWidth={l.strokeWidth} strokeLinecap="round" opacity={l.opacity} />;
}

// 2.06: activity illustration keyed by pack (the caller picks the prop with avatarPropFor).
export function ActivityArt({ prop, accent, size, plain }: { prop: string; accent: string; size: number; plain?: boolean }) {
  if (plain) return null;
  const art = activityArt({ prop, accent });
  const bg = art.layers.filter(l => l.part !== 'prop'), shape = art.layers.filter(l => l.part === 'prop');
  return <View accessibilityRole="image" accessibilityLabel={art.label} style={{ width: size, height: size * (140 / 160) }}>
    <Svg width={size} height={size * (140 / 160)} viewBox={art.viewBox}>
      {bg.map(layer)}
      <G transform={`translate(${art.offset.x} ${art.offset.y}) scale(${art.offset.scale})`}>{shape.map((l, i) => layer(l, bg.length + i))}</G>
    </Svg>
  </View>;
}
