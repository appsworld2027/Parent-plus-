// Loading, empty, offline and error in the V6 look (V6-R-33). The words are the library's; a screen may give better ones for its own empty state.
import React, { createContext, useContext, useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View, type ViewStyle } from 'react-native';
import { T, useReducedMotion } from './kit';
import { useLook } from './look';
import { Banner, MessageCard } from './parts';
import { Gradient } from './pictures';

const NATIVE = Platform.OS !== 'web';
/** A shining block where a card will be. */
export function Shimmer({ height = 90 }: { height?: number }) {
  const still = useReducedMotion(), x = useRef(new Animated.Value(0)).current, { c } = useLook();
  useEffect(() => { if (still) { x.setValue(0); return; } const loop = Animated.loop(Animated.timing(x, { toValue: 1, duration: 1200, easing: Easing.linear, useNativeDriver: NATIVE })); loop.start(); return () => loop.stop(); }, [still, x]);
  // Twice as wide as the block, moved by one block: the same shine as V6's 200 % background.
  return <View style={{ height, borderRadius: 22, marginTop: 11, overflow: 'hidden' }}><Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '200%' } as ViewStyle, { transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: ['-50%', '0%'] }) }] }]}>
    <Gradient angle={90} stops={[[c.shineLow, 0], [c.shineHigh, 0.25], [c.shineLow, 0.5], [c.shineHigh, 0.75], [c.shineLow, 1]]} /></Animated.View></View>;
}
export function Loading() {
  const { t } = useLook();
  return <View testID="v6-loading" accessible accessibilityRole="progressbar" accessibilityLabel={t('shell.loading')}><Shimmer /><Shimmer height={150} /><Shimmer /><Shimmer /></View>;
}
/** What the app asks itself when a screen could not load. Nothing, unless a parent of the screens says otherwise. */
export const FailureCheck = createContext<() => void>(() => {});
export function ErrorCard({ onRetry }: { onRetry: () => void }) { const { t } = useLook(), check = useContext(FailureCheck); useEffect(() => { check(); }, [check]); return <View testID="v6-error"><MessageCard alert icon="⚠️" title={t('shell.error-title')} message={t('shell.error-message')} action={t('shell.try-again')} onPress={onRetry} /></View>; }
export function EmptyCard({ title, message, icon = '🌱', action, onPress }: { icon?: string; title?: string; message?: string; action?: string; onPress?: () => void }) { const { t } = useLook(); return <View testID="v6-empty"><MessageCard icon={icon} title={title ?? t('shell.empty-title')} message={message ?? t('shell.empty-message')} action={action} onPress={onPress} /></View>; }
export function OfflineBanner() { const { t } = useLook(); return <View testID="v6-offline"><Banner>{t('shell.offline')}</Banner></View>; }

/** Falling confetti, once (V6-R-08: none with reduced motion). */
export function Confetti() {
  const still = useReducedMotion(), fall = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (!still) Animated.timing(fall, { toValue: 1, duration: 2800, easing: Easing.linear, useNativeDriver: NATIVE }).start(); }, [still, fall]);
  if (still) return null;
  return <View testID="v6-confetti" pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}>{Array.from({ length: 14 }, (_, i) => {
    const from = (i % 5) * 150 / 2800, to = from + 2200 / 2800, on = { inputRange: [from, to], extrapolate: 'clamp' as const };
    return <Animated.View key={i} style={{ position: 'absolute', top: -10, left: `${i * 7 + 2}%`, opacity: fall.interpolate({ ...on, outputRange: [1, 0] }), transform: [{ translateY: fall.interpolate({ ...on, outputRange: [0, 520] }) }, { rotate: fall.interpolate({ ...on, outputRange: ['0deg', '300deg'] }) }] }}><T size={20}>{['🎉', '✨', '⭐', '🎈'][i % 4]}</T></Animated.View>; })}</View>;
}
