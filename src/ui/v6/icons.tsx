// The V6 line icons on Today (24 grid), copied from the prototype. Emoji elsewhere are part of the wording.
import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName = 'week' | 'mic' | 'bulb' | 'spark' | 'growth' | 'addStudent' | 'group' | 'camera' | 'microphone';
const DRAW: Record<IconName, React.ReactNode> = {
  camera: <><Path d="M3 8a2 2 0 0 1 2-2h2.500l1.500-2h6l1.500 2H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><Circle cx={12} cy={12.5} r={3.5} /></>,
  microphone: <><Rect x={9} y={2.5} width={6} height={12} rx={3} /><Path d="M5 11a7 7 0 0 0 14 0M12 18v3.500" /></>,
  week: <><Rect x={3} y={5} width={18} height={16} rx={3} /><Path d="M3 10h18M8 3v4M16 3v4" /></>,
  mic: <><Rect x={9} y={2} width={6} height={12} rx={3} /><Path d="M5 11a7 7 0 0 0 14 0M12 18v4" /></>,
  bulb: <Path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500c.7.700 1 1.500 1 2.500h6c0-1 .3-1.800 1-2.500A6 6 0 0 0 12 3z" />,
  spark: <><Path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800z" /><Path d="M19 16v4M17 18h4" /></>,
  growth: <><Path d="M3 17l6-6 4 4 8-8" /><Path d="M15 7h6v6" /></>,
  addStudent: <><Circle cx={9} cy={8} r={3.5} /><Path d="M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M19 8v6M16 11h6" /></>,
  group: <><Circle cx={9} cy={8} r={3} /><Circle cx={17} cy={9} r={2.5} /><Path d="M3 20c.4-3.600 2.700-5.500 6-5.500s5.600 1.900 6 5.500M15.500 14.800c2.800-.3 4.900 1.200 5.500 4.700" /></>,
};
export function Icon({ name, size = 24, color, stroke = 1.8 }: { name: IconName; size?: number; color: string; stroke?: number }) {
  return <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">{DRAW[name]}</Svg>;
}
