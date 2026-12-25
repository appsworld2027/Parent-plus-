import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { ParentLinkCard } from './ParentLinkCard';
import { DISCONNECT_CONFIRM, familyStatusLabel, type FamilyRow } from './families';
import { useFamilyInvite } from './useFamilies';

// v4 view "invite": status, held-update note, invitation (reused ParentLinkCard) and disconnect with a confirm step.
export function InviteScreen({ academy, row, coachName, academyName, onDone, onChanged, now = () => new Date() }: { academy: string; row: FamilyRow; coachName?: string; academyName?: string; onDone: () => void; onChanged?: () => void; now?: () => Date }) {
  const { confirm, setConfirm, busy, setBusy, error, setError, note, connectedNote, disconnect } = useFamilyInvite({ row, onDone, now });
  const btn = (title: string, press: () => void, off = false) => <Pressable accessibilityRole="button" disabled={off || busy} onPress={press} style={[s.button, (off || busy) && { opacity: 0.45 }]}><Text style={s.label}>{title}</Text></Pressable>;
  return <View style={s.wrap}>
    <Text accessibilityRole="header" style={s.title}>{row.student_name}</Text>
    <Text style={s.body}>{familyStatusLabel(row.status)}</Text>
    {!!connectedNote && <Text accessibilityLiveRegion="polite" style={s.body}>{connectedNote}</Text>}
    {!!note && <Text style={s.body}>{note}</Text>}
    {row.status !== 'left' && !row.link_id && <ParentLinkCard academy={academy} student={row.student_id} name={row.student_name} disabled={busy} onWorking={setBusy} coachName={coachName} academyName={academyName} heldCount={row.held_count} onChanged={onChanged} />}
    {row.status === 'connected' && row.link_id && !confirm && btn('Disconnect parent', () => setConfirm(true))}
    {confirm && <View style={s.card}>
      <Text accessibilityRole="alert" style={s.body}>{DISCONNECT_CONFIRM}</Text>
      {btn('Disconnect now', () => { void disconnect(); })}{btn('Keep connected', () => { setConfirm(false); setError(''); })}
    </View>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
  </View>;
}
const s = StyleSheet.create({
  wrap: { gap: 12 }, card: { padding: 14, gap: 12, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  title: { fontSize: 18, fontWeight: '800', color: c.text }, body: { fontSize: 13, lineHeight: 20, color: c.muted }, error: { fontSize: 13, lineHeight: 20, color: c.rose },
  button: { minHeight: 44, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.raised, alignItems: 'center' }, label: { fontSize: 13.5, fontWeight: '800', color: c.text },
});
