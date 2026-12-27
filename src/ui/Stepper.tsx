import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { prototypeColors as c } from './prototypeTheme';

// ONB A6: thin 3-segment progress bar and "Step n of 3". No stage labels. Place it below the phone's safe area (the screen's own header does that).
export const STEP_COUNT = 3;
export function Stepper({ step }: { step: number }) {
  const n = Math.min(STEP_COUNT, Math.max(1, Math.round(step) || 1));
  return <View accessibilityRole="progressbar" accessibilityLabel={`Step ${n} of ${STEP_COUNT}`} accessibilityValue={{ min: 1, max: STEP_COUNT, now: n }} aria-valuenow={n} aria-valuemin={1} aria-valuemax={STEP_COUNT} style={s.wrap}>
    <View style={s.bar}>{Array.from({ length: STEP_COUNT }, (_, i) => <View key={i} testID="stepper-segment" {...({ dataSet: { filled: i < n ? 'true' : 'false' } } as object)} style={[s.seg, i < n && s.on]} />)}</View>
    <Text style={s.label}>{`Step ${n} of ${STEP_COUNT}`}</Text>
  </View>;
}
const s = StyleSheet.create({
  wrap: { gap: 6, alignSelf: 'stretch' },
  bar: { flexDirection: 'row', gap: 6 },
  seg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: c.border },
  on: { backgroundColor: c.sky },
  label: { color: c.muted, fontSize: 12, lineHeight: 16 },
});
