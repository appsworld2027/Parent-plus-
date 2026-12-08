import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { loadStaffBatches } from '../staff/staffBatches';
import type { MenuRole } from '../ui/menuRows';
import { VenueNoteCard } from './VenueCards';
import { UnwellCard } from './UnwellCard';

// QA-PC-004 (PROVISIONAL, 7 Dec), prototype v4 `myweek`: under the week, "Venues" and "I cannot teach today".
// Venues reuses the per-batch VenueNoteCard (private to the coach; the Parent app never reads it); "I cannot teach today" is the existing
// UnwellCard. A Coach (staff) sees neither, the same rule as Today. "Add your own slot" already sits inside My Week (MyWeekCard).
export type VenueBatch = { id: string; name: string; archived_at: string | null };
export type LoadBatches = (academy: string) => Promise<VenueBatch[]>;
export const liveVenueBatches: LoadBatches = async academy => {
  if (!supabase) throw new Error('Client unavailable');
  // P121: a Coach reads names through staff_batch_list (live batches only; a refusal throws); owner and admin keep the table read.
  const coach = await loadStaffBatches(academy);
  if (coach) return coach.map(b => ({ id: b.id, name: b.name, archived_at: null }));
  const r = await supabase.from('batches').select('id,name,archived_at').eq('academy_id', academy).order('name');
  if (r.error) throw r.error;
  return (r.data ?? []) as VenueBatch[];
};

export function MyWeekMore({ academy, today, role, onChanged, loadBatches = liveVenueBatches }: {
  academy: { id: string; timezone: string }; today: string; role: MenuRole; onChanged?: () => void; loadBatches?: LoadBatches;
}) {
  const [open, setOpen] = useState(false), [batches, setBatches] = useState<VenueBatch[] | null>(null), [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    setFailed(false); setBatches(null);
    try { setBatches((await loadBatches(academy.id)).filter(b => !b.archived_at)); } catch { setFailed(true); }
  }, [academy.id, loadBatches]);
  if (role === 'Coach') return null;
  const toggle = () => { const next = !open; setOpen(next); if (next) void load(); };
  return <View style={s.wrap}>
    <Pressable accessibilityRole="button" accessibilityLabel="Venues" accessibilityState={{ expanded: open }} aria-expanded={open} onPress={toggle} style={s.chip}>
      <Text style={s.chipText}>Venues</Text></Pressable>
    {open && <View style={s.card}>
      <Text accessibilityRole="header" style={s.title}>Venue notes</Text>
      <Text style={s.small}>Your private notes. Families never see them.</Text>
      {failed ? <>
        <Text accessibilityRole="alert" style={s.err}>Venues could not be loaded. Nothing was changed.</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Try again" onPress={() => { void load(); }} style={s.chip}><Text style={s.chipText}>Try again</Text></Pressable>
      </> : !batches ? <Text style={s.small}>Loading…</Text>
        : !batches.length ? <Text style={s.small}>Add a batch to keep venue notes.</Text>
        : batches.map(b => <View key={b.id} style={s.batch}><Text style={s.strong}>{b.name}</Text>
          <VenueNoteCard academy={academy.id} batch={b.id} owner={role === 'Owner'} /></View>)}
    </View>}
    <UnwellCard key={`unwell-myweek-${academy.id}`} academy={academy} today={today} onChanged={onChanged} />
  </View>;
}
const s = StyleSheet.create({
  wrap: { gap: 10 }, card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 10 },
  chip: { alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 18, borderRadius: 999, backgroundColor: c.raised, borderWidth: 1, borderColor: c.border, justifyContent: 'center' },
  chipText: { color: c.text, fontSize: 14, fontWeight: '700' }, title: { color: c.text, fontWeight: '700', fontSize: 16 }, strong: { color: c.text, fontWeight: '700' },
  small: { color: c.muted, fontSize: 13 }, err: { color: c.rose, fontSize: 13 }, batch: { gap: 4 },
});
