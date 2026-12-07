import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { ParentLinkCard } from './ParentLinkCard';
import { disconnectFamily, familiesFailure } from './familiesService';
import { DISCONNECT_CONFIRM, familyStatusLabel, heldNote, type FamilyRow } from './families';

// v4 view "invite": status, held-update note, invitation (reused ParentLinkCard) and disconnect with a confirm step.
export function InviteScreen({ academy, row, coachName, academyName, onDone, onChanged, now = () => new Date() }: { academy: string; row: FamilyRow; coachName?: string; academyName?: string; onDone: () => void; onChanged?: () => void; now?: () => Date }) {
  const [confirm, setConfirm] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const lock = useRef(false);
  const note = heldNote(row.held_count, row.oldest_held_expires_at, now());
  // QA-DEF-2002 follow-up: when this family becomes connected while open, the invite card (and its approval notice) unmounts; keep the result visible here.
  const before = useRef(row), [connectedNote, setConnectedNote] = useState('');
  useEffect(() => {
    const prev = before.current; before.current = row;
    if (prev.student_id === row.student_id && prev.status !== 'connected' && row.status === 'connected') { const held = prev.held_count; setConnectedNote(held ? `Connected. ${held} held ${held === 1 ? 'update' : 'updates'} delivered.` : 'Connected.'); }
    else if (prev.student_id !== row.student_id || row.status !== 'connected') setConnectedNote('');
  }, [row]);
  async function disconnect() {
    if (lock.current || !row.link_id) return; lock.current = true; setBusy(true); setError('');
    try { await disconnectFamily(row.link_id); onDone(); } catch (e) { setError(familiesFailure(e).replace('Families list could not be loaded', 'Parent could not be disconnected')); } finally { lock.current = false; setBusy(false); }
  }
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
