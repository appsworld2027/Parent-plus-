import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c, coachV4 as v4 } from '../ui/coachTheme';
import { loadFamilies } from '../roster/familiesService';
import { heldLine, summarizeFamilies, summaryLine, type FamilyRow } from '../roster/families';

export type FamiliesRingState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; rows: FamilyRow[] };

// Today ring for P56's families slice. Counts only (no child names); tap opens the Families screen. A failed load says so, never 0/0.
export function FamiliesRingView({ state, onOpen }: { state: FamiliesRingState; onOpen: () => void }) {
  if (state.kind === 'loading') return null;
  if (state.kind === 'error') return <Pressable accessibilityRole="button" onPress={onOpen} style={s.card}><Text style={s.body}>Families could not load. Open Families to try again.</Text></Pressable>;
  if (!state.rows.length) return null;
  const sum = summarizeFamilies(state.rows);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${summaryLine(sum)}. Open Families`} onPress={onOpen} style={s.card}>
    <View style={s.row}>
      <View style={[s.ring, { borderColor: sum.connected === sum.total ? c.mint : c.sun }]}><Text style={s.ringText}>{sum.connected}/{sum.total}</Text></View>
      <View style={{ flex: 1 }}><Text style={s.strong}>{summaryLine(sum)}</Text>{sum.heldUpdates > 0 && <Text style={s.body}>{heldLine(sum)}</Text>}</View>
    </View>
  </Pressable>;
}
export function FamiliesRing({ academy, onOpen }: { academy: string; onOpen: () => void }) {
  const [state, setState] = useState<FamiliesRingState>({ kind: 'loading' });
  useEffect(() => {
    let live = true; setState({ kind: 'loading' });
    loadFamilies(academy).then(rows => { if (live) setState({ kind: 'ready', rows }); }, () => { if (live) setState({ kind: 'error' }); });
    return () => { live = false; };
  }, [academy]);
  return <FamiliesRingView state={state} onOpen={onOpen} />;
}
const s = StyleSheet.create({
  card: { minHeight: v4.size.tap, borderRadius: v4.radius.button, padding: 12, marginTop: 8, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, ring: { width: 54, height: 54, borderRadius: 27, borderWidth: 6, alignItems: 'center', justifyContent: 'center' },
  ringText: { fontSize: 12.5, fontWeight: '800', color: c.text }, strong: { fontSize: 13.5, fontWeight: '700', color: c.white }, body: { fontSize: 12.5, color: c.muted },
});
