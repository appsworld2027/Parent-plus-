// Mount of the V4+ Feedback studio inside the V4 Post update screen (W4 lane L11; P125 approved the one-line insert in
// ObservationsScreen.tsx). Flag off → renders nothing, so the V4 screen is unchanged. Picks the class (active classes only),
// the pack from the class name (curriculum classifier), and that class's eligible children. A studio draft is saved with the
// existing saveObservation(…, 'draft') for one child; approval stays in the V4 flow. Changing class remounts the studio, so a
// prepared draft never moves to another class's child. No approved-plan source here yet: chips come from the pack.
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { classifyExpertise, getPack } from '../curriculum';
import { personalisedSpaceEnabled, spaceEnv } from '../space';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { FeedbackStudio } from './FeedbackStudio';
import { ReportPreviewStudio } from './ReportPreviewStudio';
import { eligibleRecipients, type ObservationContext } from './model';
import { saveObservation } from './service';

type Props = { academy: { id: string; name?: string; timezone: string }; context: ObservationContext; onSaved: () => void };

export function FeedbackStudioMount({ academy, context, onSaved }: Props) {
  const active = context.batches.filter(b => !b.archived_at);
  const [batchId, setBatchId] = useState('');
  if (!personalisedSpaceEnabled({ env: spaceEnv(), prefs: null }) || !active.length) return null;
  const batch = active.find(b => b.id === batchId) ?? active[0];
  const pack = getPack(classifyExpertise(batch.name).code);
  const students = eligibleRecipients(context, batch.id, '', academy.timezone).map(s => ({ id: s.id, name: s.name }));
  const month = new Date().toISOString().slice(0, 7);
  return <View style={s.wrap}>
    {active.length > 1 ? <View style={s.row}>{active.map(b => {
      const on = b.id === batch.id;
      return <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`Class: ${b.name}`} accessibilityState={{ selected: on }} aria-pressed={on}
        onPress={() => setBatchId(b.id)} style={[s.btn, on && s.on]}><Text style={on ? s.onText : s.btnText}>{b.name}</Text></Pressable>;
    })}</View> : null}
    <FeedbackStudio key={batch.id} pack={pack} students={students} batchId={batch.id} makeId={() => Crypto.randomUUID()}
      onSaveDraft={async d => { await saveObservation(academy.id, d, 'draft'); onSaved(); }} />
    <ReportPreviewStudio month={month} academy={academy.name ?? 'Your academy'} areas={pack.observationDimensions.slice(0, 2)} timezone={academy.timezone} />
  </View>;
}

const s = StyleSheet.create({
  wrap: { gap: 12 }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: { minHeight: 44, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 14, backgroundColor: c.raised, borderWidth: 1, borderColor: c.outline, justifyContent: 'center' },
  on: { backgroundColor: c.sun, borderColor: c.sun }, btnText: { fontSize: 13.5, fontWeight: '800', color: c.text }, onText: { fontSize: 13.5, fontWeight: '800', color: '#102030' },
});
