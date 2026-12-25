// Loading, empty, offline and error in the V6 look (V6-R-33). The words are the library's; a screen may give better ones for its own empty state.
import React, { createContext, useContext, useEffect, useLayoutEffect, useRef } from 'react';
import { Animated, Platform, View, type ViewStyle } from 'react-native';
import { useOnline } from '../useOnline';
import { T, useReducedMotion } from './kit';
import { useLook } from './look';
import { Banner, MessageCard } from './parts';
import { EASE, EASE_IN, FALL_MS, SHINE_MS, move } from './motion';
import { Gradient, cssGradient } from './pictures';

const WEB = Platform.OS === 'web';
/** A shining block where a card will be: the light is twice as wide as the block and passes once in 1.2 s, as in V6. */
export function Shimmer({ height = 90 }: { height?: number }) {
  const still = useReducedMotion(), x = useRef(new Animated.Value(0)).current, { c } = useLook(), box = { height, borderRadius: 22, marginTop: 11, overflow: 'hidden' } as const;
  useEffect(() => { if (WEB || still) { x.setValue(0); return; } const loop = Animated.loop(Animated.timing(x, { toValue: 1, duration: SHINE_MS, easing: EASE, useNativeDriver: true })); loop.start(); return () => loop.stop(); }, [still, x]);
  if (WEB) return <View style={[box, { backgroundImage: cssGradient(90, [[c.shineLow, 0], [c.shineHigh, 0.5], [c.shineLow, 1]]), backgroundSize: '200% 100%' } as ViewStyle, !still && move('shine', SHINE_MS, { loop: true })]} />;
  // Two lights next to each other, moved by one: the same as V6's repeating background.
  return <View style={box}><Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '400%' } as ViewStyle, { transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: ['-50%', '0%'] }) }] }]}>
    <Gradient angle={90} stops={[[c.shineLow, 0], [c.shineHigh, 0.25], [c.shineLow, 0.5], [c.shineHigh, 0.75], [c.shineLow, 1]]} /></Animated.View></View>;
}
/** The whole screen is loading. */
export function Loading() {
  const { t } = useLook(); useTell('loading');
  return <View testID="v6-loading" accessible accessibilityRole="progressbar" accessibilityLabel={t('shell.loading')}><Shimmer /><Shimmer height={150} /><Shimmer /><Shimmer /></View>;
}
/** V6 gives a screen that could not load its own title and nothing else, and a screen that is loading the logo bar. The frame of the screen (src/v6/shell/Frame.tsx) listens here. */
export type Trouble = 'loading' | 'failed' | null;
export const ScreenFailed = createContext<{ state: Trouble; tell: (state: Trouble) => void }>({ state: null, tell: () => undefined });
function useTell(state: Trouble) { const { tell } = useContext(ScreenFailed); useLayoutEffect(() => { if (!state) return; tell(state); return () => tell(null); }, [state, tell]); }
/** What the app asks itself when a screen could not load. Nothing, unless a parent of the screens says otherwise. */
export const FailureCheck = createContext<() => void>(() => {});
/** The whole screen could not load. `part`: only one card of it, the rest stays. */
export function ErrorCard({ onRetry, part = false }: { onRetry: () => void; part?: boolean }) {
  const { t } = useLook(), online = useOnline(), check = useContext(FailureCheck); useTell(part ? null : 'failed');
  useEffect(() => { check(); }, [check]);
  return <View testID="v6-error"><MessageCard alert icon="⚠️" title={t('shell.error-title')} message={t(online ? 'shell.error-message-online' : 'shell.error-message') /* no advice about the connection when it works (QA-DEF-13507) */} action={t('shell.try-again')} onPress={onRetry} /></View>;
}
export function EmptyCard({ title, message, icon = '🌱', action, onPress }: { icon?: string; title?: string; message?: string; action?: string; onPress?: () => void }) { const { t } = useLook(); return <View testID="v6-empty"><MessageCard icon={icon} title={title ?? t('shell.empty-title')} message={message ?? t('shell.empty-message')} action={action} onPress={onPress} /></View>; }
/** V6's sentence promises a later sync; `children` says something else where that would not be true (src/v6/outbox/Notice.tsx). */
export function OfflineBanner({ children, paper = false, below = 0, ground }: { /** Where it stands on a picture. */ ground?: string; children?: string; /** Space under it, where what follows brings none. */ below?: number; /** On the light parent page, which has no room at its sides either. */ paper?: boolean }) { const { t } = useLook(); return <View testID="v6-offline" style={paper ? { marginHorizontal: 14, marginBottom: 8 } : { marginBottom: below, ...(ground && { marginTop: 8, borderRadius: 14, backgroundColor: ground }) }}><Banner tone={paper ? 'paper' : 'warn'} {...(ground && { top: 0 })} bottom={0 /* what follows brings its own space; V6 never adds the two */}>{children ?? t('shell.offline')}</Banner></View>; }
/** Setup, the invited steps, Building, Sent and the parent's page: nothing waits on the phone there, so the line only says what to do. */
export function HereOffline({ paper, below, ground }: { paper?: boolean; below?: number; ground?: string }) { const { t } = useLook(), online = useOnline(); return online ? null : <OfflineBanner paper={paper} below={below} ground={ground}>{t('shell.offline-here')}</OfflineBanner>; }

/** Falling confetti, once (V6-R-08: none with reduced motion). */
export function Confetti() {
  const still = useReducedMotion();
  if (still) return null;
  return <View testID="v6-confetti" pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}>{Array.from({ length: 14 }, (_, i) => <Piece key={i} i={i} />)}</View>;
}
function Piece({ i }: { i: number }) {
  const fall = useRef(new Animated.Value(0)).current, delay = (i % 5) * 150;
  useEffect(() => { if (!WEB) Animated.timing(fall, { toValue: 1, duration: FALL_MS, delay, easing: EASE_IN, useNativeDriver: true }).start(); }, [fall, delay]);
  return <Animated.View style={[{ position: 'absolute', top: -10, left: `${i * 7 + 2}%` }, WEB ? move('fall', FALL_MS, { delay, easing: 'ease-in', fill: 'forwards' })
    : { opacity: fall.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [0, 520] }) }, { rotate: fall.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '300deg'] }) }] }]}><T size={20}>{['🎉', '✨', '⭐', '🎈'][i % 4]}</T></Animated.View>;
}
