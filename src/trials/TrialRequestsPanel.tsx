import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { TrialRequestsCard } from './TrialRequestsCard';

// FB19 C34: Trial requests moved from the batch page to Explore. The card is per batch, so Explore picks the batch first.
type Props = { academy: string; academyName: string; batches: { id: string; name: string; archived_at?: string | null }[]; client?: React.ComponentProps<typeof TrialRequestsCard>['client']; onEnrolled?: () => void };
export function TrialRequestsPanel({ academy, academyName, batches, client, onEnrolled }: Props) {
  const active = batches.filter(b => !b.archived_at);
  const [picked, setPicked] = useState<string | null>(null);
  const batch = active.find(b => b.id === picked) ?? active[0];
  if (!batch) return <View style={s.wrap}><Text style={s.note}>Create a batch to log trial requests.</Text></View>;
  return <View style={s.wrap}>
    {active.length > 1 && <View style={s.row}>{active.map(b => { const on = b.id === batch.id; return <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`Trial requests for ${b.name}`} accessibilityState={{ selected: on }} aria-pressed={on} onPress={() => setPicked(b.id)} style={[s.chip, on && s.on]}><Text style={on ? s.onText : s.chipText}>{b.name}</Text></Pressable>; })}</View>}
    <TrialRequestsCard key={`trial-${batch.id}`} academy={academy} academyName={academyName} batch={batch.id} batchName={batch.name} client={client} onEnrolled={onEnrolled} />
  </View>;
}
const s = StyleSheet.create({
  wrap: { gap: 10, paddingHorizontal: 16, paddingBottom: 24 }, note: { color: c.muted, fontSize: 14 }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center', borderWidth: 1, borderColor: c.text }, on: { backgroundColor: c.white },
  chipText: { color: c.text, fontWeight: '700' }, onText: { color: c.black, fontWeight: '800' },
});

// Trials page (Menu): loads the academy's batches itself, then hands them to the same panel.
type Row = { id: string; name: string; archived_at: string | null };
export function TrialRequestsHost({ academy, academyName, client = supabase as unknown as { from: (t: string) => any } | null }: { academy: string; academyName: string; client?: { from: (t: string) => any } | null }) {
  const [batches, setBatches] = useState<Row[] | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true; setBatches(null); setFailed(false);
    if (!client) { setFailed(true); return; }
    void Promise.resolve(client.from('batches').select('id,name,archived_at').eq('academy_id', academy).is('archived_at', null).order('name').limit(1000)).then(
      (r: { data: Row[] | null; error: unknown }) => { if (!live) return; if (r.error) setFailed(true); else setBatches(r.data ?? []); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [academy, client]);
  if (failed) return <View style={s.wrap}><Text accessibilityRole="alert" style={s.note}>Your batches could not be loaded. Nothing was changed.</Text></View>;
  if (!batches) return <View style={s.wrap}><Text style={s.note}>Loading…</Text></View>;
  return <TrialRequestsPanel academy={academy} academyName={academyName} batches={batches} client={client as unknown as Props['client']} />;
}
