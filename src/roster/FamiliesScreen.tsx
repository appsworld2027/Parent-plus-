import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import Svg, { Circle } from 'react-native-svg';
import { coachColors as c } from '../ui/coachTheme';
import { familiesFailure, loadFamilies } from './familiesService';
import { batchConnections, familyStatusLabel, heldLine, heldNote, notConnected, summarizeFamilies, summaryLine, type BatchMembership, type FamilyRow } from './families';

// v4 view "families": the ring, held updates and the families still to connect. Invite and approvals open from a row.
export function FamiliesScreen({ academy, onOpenStudent, membership, now = () => new Date() }: { academy: string; onOpenStudent: (studentId: string) => void; membership?: BatchMembership; now?: () => Date }) {
  const [rows, setRows] = useState<FamilyRow[] | null>(null), [error, setError] = useState('');
  const load = useCallback(async () => { setError(''); try { setRows(await loadFamilies(academy)); } catch (e) { setError(familiesFailure(e)); } }, [academy]);
  useEffect(() => { void load(); }, [load]);
  if (error) return <View style={s.card}><Text accessibilityRole="alert" style={s.body}>{error}</Text><Pressable accessibilityRole="button" onPress={() => { void load(); }} style={s.button}><Text style={s.label}>Try again</Text></Pressable></View>;
  if (!rows) return <View style={s.card}><Text style={s.body}>Loading families…</Text></View>;
  const sum = summarizeFamilies(rows), todo = notConnected(rows);
  const connected = rows.filter(r => r.status === 'connected').sort((a, b) => a.student_name.localeCompare(b.student_name));
  return <View style={s.wrap}>
    <Text accessibilityRole="header" style={s.title}>Families connected</Text>
    <Text style={s.body}>Updates are only visible inside Parent Plus.</Text>
    <View style={s.card}>
      <View style={s.row}>
        <FamiliesRingArc connected={sum.connected} total={sum.total} />
        <View style={{ flex: 1 }}><Text style={s.strong}>{summaryLine(sum)}</Text><Text style={s.body}>{heldLine(sum)}</Text></View>
      </View>
    </View>
    {membership && batchConnections(rows, membership).map(b => <View key={b.batch_id} accessibilityLabel={`${b.name}: ${b.connected} of ${b.total} connected`} style={s.item}>
      <View style={{ flex: 1 }}><Text style={s.strong}>{b.name}</Text><Text style={s.body}>{b.connected} of {b.total} connected</Text></View>
      <Text style={[s.pill, { backgroundColor: b.total && b.connected === b.total ? c.mint : c.sun }]}>{b.percent}%</Text>
    </View>)}
    <Text accessibilityRole="header" style={s.h2}>Not connected yet</Text>
    {todo.length === 0 && <Text style={s.body}>Everyone is connected.</Text>}
    {todo.map(r => <Pressable key={r.student_id} accessibilityRole="button" accessibilityLabel={`Invite ${r.student_name}'s family`} onPress={() => onOpenStudent(r.student_id)} style={s.item}>
      <View style={{ flex: 1 }}><Text style={s.strong}>{r.student_name}</Text><Text style={s.body}>{familyStatusLabel(r.status)}{r.held_count ? ` · ${r.held_count} held` : ''}</Text>{r.held_count > 0 && <Text style={s.small}>{heldNote(r.held_count, r.oldest_held_expires_at, now())}</Text>}</View>
      <Text style={s.link}>Invite ›</Text>
    </Pressable>)}
    {/* v4 invite view, state Approved: "What this parent sees" and Disconnect open from the connected family (decision P81, 5 Dec). */}
    {connected.length > 0 && <Text accessibilityRole="header" style={s.h2}>Connected</Text>}
    {connected.map(r => <Pressable key={r.student_id} accessibilityRole="button" accessibilityLabel={`Open ${r.student_name}'s family`} onPress={() => onOpenStudent(r.student_id)} style={s.item}>
      <View style={{ flex: 1 }}><Text style={s.strong}>{r.student_name}</Text><Text style={s.body}>{familyStatusLabel(r.status)}</Text></View>
      <Text style={s.link}>Open ›</Text>
    </Pressable>)}
  </View>;
}
// v4 ring: a mint arc for connected families over a soft track, the count in the middle (prototype conic ring).
const R = 35, LEN = 2 * Math.PI * R;
function FamiliesRingArc({ connected, total }: { connected: number; total: number }) {
  const part = total ? Math.min(1, connected / total) * LEN : 0;
  return <View accessibilityLabel={`${connected} of ${total}`} style={s.ring}>
    <Svg width={78} height={78} viewBox="0 0 78 78" style={StyleSheet.absoluteFill} accessible={false}>
      <Circle cx={39} cy={39} r={R} fill="none" stroke={c.raised} strokeWidth={8} />
      {part > 0 && <Circle testID="families-ring-arc" data-testid="families-ring-arc" cx={39} cy={39} r={R} fill="none" stroke={c.mint} strokeWidth={8} strokeDasharray={`${part.toFixed(2)} ${(LEN - part).toFixed(2)}`} transform="rotate(-90 39 39)" />}
    </Svg>
    <Text style={s.ringText}>{connected}/{total}</Text>
  </View>;
}
const s = StyleSheet.create({
  wrap: { gap: 12 }, card: { padding: 14, gap: 12, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 }, ring: { width: 78, height: 78, alignItems: 'center', justifyContent: 'center' },
  ringText: { fontSize: 16, fontWeight: '800', color: c.text }, title: { fontSize: 18, fontWeight: '800', color: c.text }, h2: { fontSize: 15, fontWeight: '700', color: c.text, marginTop: 6 },
  strong: { fontSize: 14, fontWeight: '700', color: c.text }, body: { fontSize: 13, lineHeight: 20, color: c.muted }, small: { fontSize: 12, lineHeight: 18, color: c.muted },
  item: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  link: { fontSize: 13, fontWeight: '800', color: c.sky }, pill: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, overflow: 'hidden', fontSize: 12.5, fontWeight: '800', color: '#16222e' }, button: { minHeight: 44, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.raised, alignItems: 'center' }, label: { fontSize: 13.5, fontWeight: '800', color: c.text },
});
