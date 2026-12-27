// V6-SCR-55 Page published (CHG-18): the coach's own page, sealed as live. Only Your page opens it, and only after the server said that the page is live (V6-R-66).
// It moves on to sharing by itself after 4 seconds, counted from when it is drawn; a tap or leaving ends that. With a screen reader or reduced motion it waits for the tap and nothing moves.
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { Btn, T, useReducedMotion } from '../../ui/v6/kit';
import { Quiet } from '../../ui/v6/parts';
import { CoachCover } from '../../ui/v6/pictures';
import { FullScreen, useLook, useShell } from '../shell';
import { tagOf } from './gains';
import { parentName, toParents } from '../shell/called';

export const ON_BY_ITSELF_MS = 4000;
/** V6.5's paper confetti: circles (x, y, radius) and strips (x, y, turned), each in a colour of the theme. */
const PAPER = [['c', 6, 36, 6, 'main'], ['r', 34, 2, 24, 'accent'], ['c', 88, 2, 4, 'warn'], ['r', 178, -2, -30, 'main'], ['c', 232, 6, 6, 'accent'], ['r', 258, 52, 40, 'warn'], ['r', -14, 96, -20, 'warn'], ['c', 274, 112, 5, 'main'], ['r', 2, 176, 35, 'main'], ['c', -12, 142, 4, 'accent'], ['r', 262, 176, -35, 'accent'], ['c', 246, 232, 5, 'warn'], ['c', 22, 236, 5, 'accent']] as const;
function Sealed() {
  const { c, t, coach } = useLook();
  return <View style={{ width: 264, height: 250, alignSelf: 'center', marginBottom: 34, paddingTop: 24, paddingHorizontal: 24 }}>
    <View style={{ position: 'absolute', top: -8, bottom: -8, left: -1, right: -1, borderRadius: 133, backgroundColor: c.accent, opacity: 0.16 }} />
    <Svg aria-hidden viewBox="0 0 264 250" width={264} height={250} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>{PAPER.map(([kind, x, y, n, colour], i) => <G key={i} fill={c[colour]}>{kind === 'c' ? <Circle cx={x} cy={y} r={n} /> : <Rect x={x - 3} y={y - 8} width={6} height={16} rx={3} transform={`rotate(${n} ${x} ${y})`} />}</G>)}</Svg>
    <View style={{ height: 206, borderRadius: 22, overflow: 'hidden', backgroundColor: c.white, boxShadow: c.cardShadow }}><CoachCover style={{ height: 122 }} />
      <T size={16} line={1.2} weight={700} color={c.paperInk} style={{ textAlign: 'center', marginTop: 10, paddingHorizontal: 10 }}>{parentName(coach, t)}</T><T size={12.5} color={c.paperMuted} style={{ textAlign: 'center', marginTop: 2 }}>{tagOf(coach, t)}</T></View>
    <View aria-hidden style={{ position: 'absolute', left: 105, bottom: -8, width: 54, height: 54, borderRadius: 27, borderWidth: 4, borderColor: c.base, backgroundColor: c.good, alignItems: 'center', justifyContent: 'center' }}><Svg viewBox="0 0 24 24" width={26} height={26}><Path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke={c.onGood} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" /></Svg></View></View>;
}
export function Published() {
  const { t, coach } = useLook(), { replace } = useShell(), calm = useReducedMotion(), [reader, setReader] = useState(Platform.OS !== 'web'), gone = useRef(false);
  const on = () => { if (gone.current) return; gone.current = true; replace('pubshare'); };
  // A browser does not say whether a screen reader is on; there only reduced motion holds the screen.
  useEffect(() => { if (Platform.OS !== 'web') void AccessibilityInfo.isScreenReaderEnabled().then(setReader).catch(() => undefined); }, []);
  useEffect(() => { if (calm || reader) return; const timer = setTimeout(on, ON_BY_ITSELF_MS); return () => clearTimeout(timer); }, [calm, reader]); // eslint-disable-line react-hooks/exhaustive-deps -- once, from when it is drawn
  return <FullScreen contentStyle={{ flexGrow: 1, justifyContent: 'center' }}><Sealed />
    <View accessibilityRole="alert"><T accessibilityRole="header" size={28} line={1.1} weight={700} track={-0.03} style={{ textAlign: 'center', marginBottom: 8 }}>{t('published.title')}</T>
      <Quiet center style={{ marginBottom: 22 }}>{toParents(coach, n => t('published.well-done', n))}</Quiet></View>
    <Btn kind="main" title={t('published.share-it-now')} onPress={on} /></FullScreen>;
}
