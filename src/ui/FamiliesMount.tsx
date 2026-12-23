import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { coachColors as c } from './coachTheme';
import { FamiliesScreen } from '../roster/FamiliesScreen';
import { InviteScreen } from '../roster/InviteScreen';
import { PviewScreen } from '../roster/PviewScreen';
import { useFamilies } from '../roster/useFamilies';
import { batchNameFor } from '../roster/families';

// L1 mount of P56's screens: the list, then one family (invite or disconnect, and "what this parent sees"). Back returns to the list.
export function FamiliesMount({ academy, academyName, coachName }: { academy: string; academyName?: string; coachName?: string }) {
  const { row, setRow, error, key, setKey, membership, open, refresh } = useFamilies(academy);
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
