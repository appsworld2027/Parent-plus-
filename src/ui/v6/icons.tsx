// The V6 line icons on Today (24 grid), copied from the prototype. Emoji elsewhere are part of the wording.
import React from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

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
/** The four pictures of the bottom bar (28 grid), copied from the prototype's `NAV`. */
export type TabPicture = 'today' | 'classes' | 'students' | 'feedback';
const TABS: Record<TabPicture, React.ReactNode> = {
  today: <><Rect x={19} y={4} width={3.6} height={8} rx={1} fill="#c4476b" /><Path d="M5.500 12h17v10.500a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3z" fill="#ffe3c4" /><Path d="M5.500 14h17v2h-17z" fill="#f0bf93" /><Path d="M14 3.800 24.800 13H3.200z" fill="#ff8a5c" stroke="#ff8a5c" strokeWidth={2.2} strokeLinejoin="round" /><Path d="M11 25.500V20a3 3 0 0 1 6 0v5.500z" fill="#c4476b" /><Circle cx={15.5} cy={22} r={0.7} fill="#ffd9b8" /><Circle cx={14} cy={9.8} r={1.8} fill="#fff3d6" /></>,
  classes: <><Rect x={3} y={5} width={22} height={20.5} rx={5} fill="#f4f8ff" /><Path d="M3 12v-2a5 5 0 0 1 5-5h12a5 5 0 0 1 5 5v2z" fill="#8b6cf0" /><Path d="M9 3v4.500M19 3v4.500" stroke="#d9ceff" strokeWidth={2.4} strokeLinecap="round" /><G fill="#b5bfe0"><Rect x={6} y={14.5} width={3.6} height={3.2} rx={1} /><Rect x={11} y={14.5} width={3.6} height={3.2} rx={1} /><Rect x={6} y={19.8} width={3.6} height={3.2} rx={1} /></G><Circle cx={19} cy={19.5} r={5} fill="#2fd2a0" /><Path d="m16.700 19.600 1.700 1.700 3-3.400" fill="none" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" /></>,
  students: <><Path d="M12.500 25v-1.500a6.500 6.500 0 0 1 13 0V25z" fill="#2fb8a0" /><Circle cx={19} cy={11.5} r={4.6} fill="#c98f68" /><Path d="M14.200 11.500a4.800 4.800 0 0 1 9.600 0c-2-.3-3.300-1.200-4.200-2.600-1.200 1.500-3 2.400-5.400 2.600z" fill="#3a2418" /><Path d="M2 25.500V24a7.300 7.300 0 0 1 14.600 0v1.500z" fill="#f2c14e" /><Path d="M6.800 17.500a2.600 2.600 0 0 0 5 0z" fill="#fff3d6" /><Circle cx={9.3} cy={11} r={5.3} fill="#f2c5a0" /><Path d="M3.800 11.200a5.500 5.500 0 0 1 11 0c-3 0-5-1-6-2.900-1 1.700-2.700 2.700-5 2.900z" fill="#a8492f" /><Path d="M7.500 13.300a2.200 2.200 0 0 0 3.600 0" fill="none" stroke="#7a3a22" strokeWidth={1} strokeLinecap="round" /></>,
  feedback: <><Path d="M14 10h7a4.500 4.500 0 0 1 4.500 4.500v4A4.500 4.500 0 0 1 23 22.500V26l-4-3h-5a4.500 4.500 0 0 1-4.500-4.500v-4A4.500 4.500 0 0 1 14 10z" fill="#7fd3f5" /><Path d="M7.500 3h9A5 5 0 0 1 21.500 8v5a5 5 0 0 1-5 5H11l-5 4v-4.300A5 5 0 0 1 2.500 13V8a5 5 0 0 1 5-5z" fill="#f0628f" /><Path d="m12 5.800 1.500 3 3.300.5-2.400 2.300.6 3.300-3-1.600-3 1.600.6-3.300-2.400-2.300 3.300-.5z" fill="#ffe08a" /></>,
};
export function TabIcon({ name, on }: { name: TabPicture; on: boolean }) { return <Svg viewBox="0 0 28 28" width={28} height={28} style={{ opacity: on ? 1 : 0.82, transform: [{ scale: on ? 1.07 : 1 }] }}>{TABS[name]}</Svg>; }
