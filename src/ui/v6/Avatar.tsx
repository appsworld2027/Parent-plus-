// The V6 illustrated avatars: generic drawings, never a likeness (V6-R-40). Skin and hair come from the library's look; outfit and prop follow the subject.
import React from 'react';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { LOOK } from '../../library';
import { useLook } from './look';

const CAP = 'M19 28Q20 14 32 15Q44 14 45 28Q40 20 32 21Q24 20 19 28Z', DARK = '#222222';
const HAIR: Record<string, string> = { f1: 'M17 34Q14 12 32 13Q50 12 47 34L47 48Q41 42 39 31Q32 23 25 31Q23 42 17 48Z', f2: CAP, m1: CAP, m2: CAP, n1: 'M18 31Q15 12 32 12Q49 12 46 31Q44 22 38 21Q32 25 26 21Q20 22 18 31Z' };
export function Avatar({ id, size, subject, accent, whole = false }: { id: string; size: number; subject: string; accent: string; whole?: boolean }) {
  const look = LOOK.avatars.find(a => a.id === id) ?? LOOK.avatars[0], outfit = LOOK.avatarOutfit[subject] ?? LOOK.avatarOutfit.drawing;
  return <Svg viewBox="0 0 64 64" width={size} height={size} accessibilityLabel={useLook().t('look.avatar-named', { name: look.name })} style={{ borderRadius: whole ? 0 : size / 2 }}>
    <Circle cx={32} cy={32} r={32} fill={accent} opacity={0.35} /><Path d="M8 64Q8 46 32 46Q56 46 56 64Z" fill={outfit} />
    <Rect x={28} y={38} width={8} height={10} rx={3} fill={look.skin} /><Circle cx={32} cy={30} r={13} fill={look.skin} />
    {look.id === 'f2' && <Circle cx={32} cy={12} r={6} fill={look.hair} />}
    {look.id === 'n2' ? <><Path d="M18 27Q18 11 32 11Q46 11 46 27Z" fill={outfit} /><Rect x={17} y={25} width={30} height={4} rx={2} fill="#ffffff" opacity={0.85} /></> : <Path d={HAIR[look.id]} fill={look.hair} />}
    {look.id === 'm2' && <Path d="M22 33Q32 52 42 33Q40 43 32 45Q24 43 22 33Z" fill={look.hair} />}
    <Circle cx={27.5} cy={30} r={1.5} fill={DARK} /><Circle cx={36.5} cy={30} r={1.5} fill={DARK} /><Path d="M28 36Q32 39 36 36" fill="none" stroke={DARK} strokeWidth={1.6} strokeLinecap="round" />
    {look.id !== 'n2' && (subject === 'phonetics' ? <><Path d="M19 30Q19 12 32 12Q45 12 45 30" fill="none" stroke={DARK} strokeWidth={2.6} /><Rect x={16} y={28} width={5} height={9} rx={2.4} fill={DARK} /><Rect x={43} y={28} width={5} height={9} rx={2.4} fill={DARK} /></>
      : subject === 'gymnastics' ? <Rect x={19} y={21} width={26} height={4} rx={2} fill={outfit} /> : subject === 'football' ? <Path d="M27 46L32 52L37 46" fill="none" stroke="#ffffff" strokeWidth={2.4} /> : subject === 'drawing' ? <Ellipse cx={25} cy={14} rx={10} ry={3.6} fill={outfit} /> : null)}
  </Svg>;
}
