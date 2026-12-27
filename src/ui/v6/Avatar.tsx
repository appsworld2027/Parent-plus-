// The avatars a coach can choose: painted Indian faces, generic and never a likeness (V6-R-40; founder, 27 Dec 2026: "multiple avatars for all the options, more Indian, in the same caricature").
// Each is a picture of the library with a see-through ground, so the coach's own accent stands behind it. While a picture cannot be fetched (no connection yet), V6's small drawing stands in.
import React, { useId, useState } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Image as SvgImage, Path, Rect } from 'react-native-svg';
import { LOOK } from '../../library';
import { useLook } from './look';

const CAP = 'M19 28Q20 14 32 15Q44 14 45 28Q40 20 32 21Q24 20 19 28Z', DARK = '#222222';
const HAIR: Record<string, string> = { f: 'M17 34Q14 12 32 13Q50 12 47 34L47 48Q41 42 39 31Q32 23 25 31Q23 42 17 48Z', m: CAP, n: 'M18 31Q15 12 32 12Q49 12 46 31Q44 22 38 21Q32 25 26 21Q20 22 18 31Z' };
export function Avatar({ id, size, subject, accent }: { id: string; size: number; subject: string; accent: string }) {
  const { lib, t } = useLook(), look = LOOK.avatars.find(a => a.id === id) ?? LOOK.avatars[0], outfit = LOOK.avatarOutfit[subject] ?? LOOK.avatarOutfit.drawing, uri = lib.picture(`avatar/${look.id}`, size, 3), [lost, setLost] = useState<string | null>(null), clip = useId().replace(/:/g, '');
  return <Svg viewBox="0 0 64 64" width={size} height={size} accessibilityLabel={t('look.avatar-named', { name: look.name })} style={{ borderRadius: size / 2 }}>
    <Defs><ClipPath id={clip}><Circle cx={32} cy={32} r={32} /></ClipPath></Defs>
    <Circle cx={32} cy={32} r={32} fill={accent} opacity={0.35} />
    {uri && lost !== uri ? <SvgImage href={{ uri }} width={64} height={64} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clip})`} {...{ onError: () => setLost(uri) }} />
      : <G clipPath={`url(#${clip})`}><Path d="M8 64Q8 46 32 46Q56 46 56 64Z" fill={outfit} /><Rect x={28} y={38} width={8} height={10} rx={3} fill={look.skin} /><Circle cx={32} cy={30} r={13} fill={look.skin} /><Path d={HAIR[look.id[0]]} fill={look.hair} />
        <Circle cx={27.5} cy={30} r={1.5} fill={DARK} /><Circle cx={36.5} cy={30} r={1.5} fill={DARK} /><Path d="M28 36Q32 39 36 36" fill="none" stroke={DARK} strokeWidth={1.6} strokeLinecap="round" /></G>}
  </Svg>;
}
