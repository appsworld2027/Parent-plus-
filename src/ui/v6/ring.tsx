// The ring of many colours that turns around the Record button and the record controls (V6.6-CHG-32; the prototype's `aring`): 5 seconds a turn, 1.8 while recording, still on pause and with reduced motion.
// A browser draws it as V6 does. A phone's app has no such gradient: there the same colours stand still.
import React, { useId } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { INK } from './ink';

const web = Platform.OS === 'web';
export const RING_MS = 5000, RING_FAST_MS = 1800;
const TURN = `conic-gradient(from var(--v6-ga),${INK.ring.join(',')})`, HOLE = 'radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px))';
const CSS = `
@property --v6-ga{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes v6-ring{to{--v6-ga:360deg}}
[data-v6ring]{animation:v6-ring ${RING_MS}ms linear infinite}
[data-v6ring=face]{border:3px solid transparent!important;background:linear-gradient(${INK.recordFace},${INK.recordFace}) padding-box,${TURN} border-box!important;transition:transform .15s}
[role=button]:active>[data-v6ring=face]{transform:scale(.95)}
[data-v6ring=glow]{background:${TURN};filter:blur(9px);opacity:.7}
[data-v6ring=round],[data-v6ring=fast],[data-v6ring=still]{background:${TURN};-webkit-mask:${HOLE};mask:${HOLE}}
[data-v6ring=fast]{animation-duration:${RING_FAST_MS}ms}
[data-v6ring=still]{animation-play-state:paused}
@media (prefers-reduced-motion:reduce){[data-v6ring]{animation:none!important;transition:none!important}}`;
if (web && typeof document !== 'undefined' && !document.getElementById('v6-ring')) { const style = document.createElement('style'); style.id = 'v6-ring'; style.textContent = CSS; document.head.appendChild(style); }
const mark = (kind: string) => ({ dataSet: { v6ring: kind } }) as object;
const FILL: ViewStyle = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 };
function Colours({ radius, width }: { radius: number; width: number }) {
  const id = `ring${useId().replace(/\W/g, '')}`;
  return <Svg style={FILL} width="100%" height="100%"><Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">{INK.ring.map((c, i) => <Stop key={i} offset={i / (INK.ring.length - 1)} stopColor={c} />)}</LinearGradient></Defs>
    <Rect x={width / 2} y={width / 2} width="100%" height="100%" rx={radius} fill="none" stroke={`url(#${id})`} strokeWidth={width} /></Svg>;
}
/** The white face with the ring as its line, and the soft light behind it. */
export function RingFace({ style, children }: React.PropsWithChildren<{ style?: ViewStyle }>) {
  return <View aria-hidden {...(web ? mark('face') : {})} style={[{ borderRadius: 20, backgroundColor: INK.recordFace, boxShadow: `0 6px 17px ${INK.recordShade}`, flexDirection: 'row', alignItems: 'center' }, !web && { borderWidth: 3, borderColor: 'transparent', overflow: 'hidden' }, style]}>{!web && <Colours radius={18} width={3} />}{children}</View>;
}
export function RingGlow({ style }: { style?: ViewStyle }) { return web ? <View aria-hidden {...mark('glow')} pointerEvents="none" style={[{ position: 'absolute', zIndex: -1, height: 54, borderRadius: 24 }, style]} /> : null; }
/** Around a round control, `out` points outside it. `turning`: slowly, fast (recording) or not at all (paused). */
export function RoundRing({ size, out = 8, turning = 'slow' }: { size: number; out?: number; turning?: 'slow' | 'fast' | 'no' }) {
  const at: ViewStyle = { position: 'absolute', top: -out, left: -out, width: size + 2 * out, height: size + 2 * out, borderRadius: size / 2 + out };
  return web ? <View aria-hidden testID="v6-ring" {...mark({ slow: 'round', fast: 'fast', no: 'still' }[turning])} pointerEvents="none" style={at} /> : <View aria-hidden pointerEvents="none" style={at}><Colours radius={size / 2 + out} width={5} /></View>;
}
