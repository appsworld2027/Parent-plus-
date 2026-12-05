import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { familiesFailure, loadDeliveredUpdates } from './familiesService';
import { parentPreview, type FamilyRow, type PreviewUpdate } from './families';

// v4 view "pview": what this parent sees. Nothing unless connected; then only this child's delivered updates.
export function PviewScreen({ academy, row, className }: { academy: string; row: FamilyRow; className: string }) {
  const [updates, setUpdates] = useState<PreviewUpdate[] | null>(null), [error, setError] = useState('');
  const connected = row.status === 'connected';
  const load = useCallback(async () => { setError(''); try { setUpdates(await loadDeliveredUpdates(academy, row.student_id)); } catch (e) { setError(familiesFailure(e)); } }, [academy, row.student_id]);
  useEffect(() => { if (connected) void load(); }, [connected, load]);
  if (!connected) { const p = parentPreview({ status: row.status, childName: row.student_name, className, held: row.held_count, delivered: [] }); return <View style={s.card}><Text style={s.body}>{p.connected ? '' : p.message}</Text></View>; }
  if (error) return <View style={s.card}><Text accessibilityRole="alert" style={s.body}>{error}</Text><Pressable accessibilityRole="button" onPress={() => { void load(); }} style={s.button}><Text style={s.label}>Try again</Text></Pressable></View>;
  if (!updates) return <View style={s.card}><Text style={s.body}>Loading…</Text></View>;
  const p = parentPreview({ status: row.status, childName: row.student_name, className, held: row.held_count, delivered: updates });
  if (!p.connected) return null;
  return <View style={s.card}>
    <Text style={s.small}>{p.banner}</Text><Text accessibilityRole="header" style={s.title}>{p.heading}</Text>
    {p.empty && <Text style={s.body}>{p.empty}</Text>}
    {p.updates.map(u => <View key={u.id} style={s.item}><Text style={s.small}>{u.date}</Text><Text style={s.body}>{u.text}</Text></View>)}
    <Text style={s.small}>{p.footer}</Text>
  </View>;
}
const s = StyleSheet.create({
  card: { padding: 14, gap: 10, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }, item: { gap: 2, paddingTop: 8, borderTopWidth: 1, borderColor: c.border },
  title: { fontSize: 16, fontWeight: '800', color: c.text }, body: { fontSize: 13, lineHeight: 20, color: c.text }, small: { fontSize: 12, lineHeight: 18, color: c.muted },
  button: { minHeight: 44, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.raised, alignItems: 'center' }, label: { fontSize: 13.5, fontWeight: '800', color: c.text },
});
