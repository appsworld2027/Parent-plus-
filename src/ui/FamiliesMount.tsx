import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { coachColors as c } from './coachTheme';
import { FamiliesScreen } from '../roster/FamiliesScreen';
import { InviteScreen } from '../roster/InviteScreen';
import { PviewScreen } from '../roster/PviewScreen';
import { familiesFailure, loadBatchMembership, loadFamilies } from '../roster/familiesService';
import { batchNameFor, type BatchMembership, type FamilyRow } from '../roster/families';

// L1 mount of P56's screens: the list, then one family (invite or disconnect, and "what this parent sees"). Back returns to the list.
export function FamiliesMount({ academy, academyName, coachName }: { academy: string; academyName?: string; coachName?: string }) {
  const [row, setRow] = useState<FamilyRow | null>(null), [error, setError] = useState(''), [key, setKey] = useState(0);
  // Batches for the per-batch rows and the preview heading; if they cannot load, the families list still works without them.
  const [membership, setMembership] = useState<BatchMembership | undefined>();
  useEffect(() => { let live = true; loadBatchMembership(academy).then(m => { if (live) setMembership(m); }, () => { if (live) setMembership(undefined); }); return () => { live = false; }; }, [academy, key]);
  async function open(studentId: string) {
    setError('');
    try { const found = (await loadFamilies(academy)).find(r => r.student_id === studentId); if (found) setRow(found); else setError('That child is no longer on your list.'); }
    catch (e) { setError(familiesFailure(e)); }
  }
  // QA-DEF-2002: after Create invitation or Approve, reload this family so the header and footer follow the action. A failed reload keeps the current view; a late reload never reopens a family the coach already left.
  async function refresh(studentId: string) {
    try { const found = (await loadFamilies(academy)).find(r => r.student_id === studentId); if (found) setRow(cur => cur && cur.student_id === studentId ? found : cur); } catch { /* keep the current detail */ }
  }
  if (row) return <View style={s.wrap}>
    <Pressable accessibilityRole="button" onPress={() => setRow(null)} style={s.back}><Text style={s.link}>‹ All families</Text></Pressable>
    <InviteScreen academy={academy} row={row} coachName={coachName} academyName={academyName} onDone={() => { setRow(null); setKey(k => k + 1); }} onChanged={() => { void refresh(row.student_id); }} />
    <PviewScreen academy={academy} row={row} className={batchNameFor(row.student_id, membership) ?? academyName ?? 'Class'} />
  </View>;
  return <View style={s.wrap}>
    <FamiliesScreen key={key} academy={academy} membership={membership} onOpenStudent={id => { void open(id); }} />
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
  </View>;
}
const s = StyleSheet.create({ wrap: { gap: 12 }, back: { minHeight: 44, justifyContent: 'center' }, link: { fontSize: 13.5, fontWeight: '800', color: c.sky }, err: { fontSize: 13, color: c.muted } });
