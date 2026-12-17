// FB16 UX-D1: the three milestones fixed at the top of set-up, current step highlighted, with "N steps to go".
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { WIZARD_STEPS, progressText, stepIndex, type WizardStep } from './steps';
export function MilestoneBar({ step }: { step: WizardStep }) {
  const now = stepIndex(step);
  return <View style={s.bar} accessibilityRole="progressbar" accessibilityLabel={progressText(step)} accessibilityValue={{ min: 1, max: WIZARD_STEPS.length, now: now + 1 }}>
    <View style={s.row}>{WIZARD_STEPS.map((m, i) => <View key={m.key} style={s.item} accessibilityState={{ selected: i === now }}>
      <View style={s.track}><View style={[s.seg, i <= now && s.segOn]} /></View>
      <View style={s.labelRow}><View style={[s.dot, i < now && s.dotDone, i === now && s.dotNow]}><Text style={[s.dotText, (i < now || i === now) && s.dotTextOn]}>{i < now ? '✓' : String(i + 1)}</Text></View>
        <Text numberOfLines={1} style={[s.label, i === now && s.labelNow]}>{m.label}</Text></View></View>)}</View>
    <Text style={s.progress}>{progressText(step)}</Text>
  </View>;
}
const s = StyleSheet.create({
  bar: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8, gap: 6, backgroundColor: c.background, borderBottomWidth: 1, borderBottomColor: c.border },
  row: { flexDirection: 'row', gap: 8 }, item: { flex: 1, gap: 6 }, track: { height: 4, borderRadius: 2, backgroundColor: c.raised, overflow: 'hidden' },
  seg: { flex: 1, backgroundColor: c.raised }, segOn: { backgroundColor: c.sky }, labelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: c.raised, borderWidth: 1, borderColor: c.border },
  dotNow: { backgroundColor: c.white, borderColor: c.white }, dotDone: { backgroundColor: c.sky, borderColor: c.sky },
  dotText: { fontSize: 10, fontWeight: '800', color: c.muted }, dotTextOn: { color: c.black },
  label: { flexShrink: 1, fontSize: 10.5, color: c.muted, fontWeight: '600' }, labelNow: { color: c.white, fontWeight: '800' },
  progress: { fontSize: 11.5, color: c.sky, fontWeight: '700' },
});
