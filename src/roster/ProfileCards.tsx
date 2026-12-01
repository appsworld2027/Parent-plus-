import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { prototypeWeight } from '../ui/prototypeTheme';
import type { MediaConsent } from '../class-media/model';
import { loadSafetyNote } from '../safety/service';
import { loadParentConnection, loadStudentConsents, recordConsentWithdrawal, rosterFailure } from './service';

// V3 Student profile cards (3.2-F4, 8.2-F2, 8.3-F1). Each card reads on its own and says so when a read fails,
// so a failed read is never shown as "none" / "not connected" / "not recorded".

export function Chip({ label, tone = 'neutral' }: { label: string; tone?: 'good' | 'warn' | 'neutral' }) {
  return <Text style={[s.chip, tone === 'good' && s.good, tone === 'warn' && s.warn]}>{label}</Text>;
}

export function SafetyBanner({ studentId, load = loadSafetyNote }: { studentId: string; load?: (id: string) => Promise<string> }) {
  const [state, setState] = useState<{ kind: 'loading' } | { kind: 'failed' } | { kind: 'ready'; note: string }>({ kind: 'loading' });
  useEffect(() => {
    let on = true; setState({ kind: 'loading' });
    load(studentId).then(note => { if (on) setState({ kind: 'ready', note: note.trim() }); }).catch(() => { if (on) setState({ kind: 'failed' }); });
    return () => { on = false; };
  }, [studentId, load]);
  if (state.kind === 'loading') return <View style={s.banner}><Text style={s.body}>Checking safety facts…</Text></View>;
  if (state.kind === 'failed') return <View style={s.banner}><Text accessibilityLiveRegion="polite" style={s.error}>Safety facts could not load. Do not assume there are none.</Text></View>;
  return <View style={s.banner}>{state.note
    ? <Text style={s.body}><Text style={s.strong}>Safety fact (private to staff):</Text> {state.note}</Text>
    : <Text style={s.body}>Safety facts: <Text style={s.strong}>not provided</Text>. This does not mean there are none.</Text>}</View>;
}

export function ParentConnectionCard({ academy, studentId, guardian, load = loadParentConnection, reloadKey }: { academy: string; studentId: string; guardian: string | null; load?: typeof loadParentConnection; reloadKey?: number }) {
  const [state, setState] = useState<'loading' | 'failed' | 'on' | 'off'>('loading');
  useEffect(() => {
    let on = true; setState('loading');
    load(academy, studentId).then(v => { if (on) setState(v ? 'on' : 'off'); }).catch(() => { if (on) setState('failed'); });
    return () => { on = false; };
  }, [academy, studentId, load, reloadKey]);
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Parent connection</Text>
    <View style={s.row}><Text style={[s.body, s.grow]}>Guardian contact: {guardian || 'none'}</Text>
      {state === 'on' && <Chip label="Approved" tone="good" />}{state === 'off' && <Chip label="Not connected" tone="warn" />}</View>
    {state === 'failed' && <Text accessibilityLiveRegion="polite" style={s.error}>Parent connection could not load. Reload the profile to check.</Text>}
    <Text style={s.caption}>A contact is not a Parent account.</Text>
  </View>;
}

const rows = (consent: MediaConsent | null) => [
  { key: 'photos', label: 'Photos', on: !!consent?.allow_photos },
  { key: 'videos', label: 'Videos', on: !!consent?.allow_videos },
  { key: 'sharing', label: 'Sharing with this child’s parent', on: !!consent?.allow_parent_sharing },
];

export function ConsentCard({ academy, studentId, readOnly, load = loadStudentConsents, withdraw = recordConsentWithdrawal, guardianFallback = '' }: {
  academy: string; studentId: string; readOnly?: boolean; load?: typeof loadStudentConsents; withdraw?: typeof recordConsentWithdrawal; guardianFallback?: string;
}) {
  const [consent, setConsent] = useState<MediaConsent | null>(null);
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading');
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [bad, setBad] = useState(false);
  const lock = useRef(false), alive = useRef(true), current = useRef(studentId); current.current = studentId;
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const read = useCallback(async () => {
    const target = studentId;
    try { const value = await load(academy, target); if (alive.current && current.current === target) { setConsent(value); setState('ready'); } }
    catch { if (alive.current && current.current === target) setState('failed'); }
  }, [academy, studentId, load]);
  useEffect(() => { setState('loading'); setMessage(''); void read(); }, [read]);
  async function onWithdraw() {
    if (lock.current) return;
    lock.current = true; setBusy(true); setMessage(''); setBad(false);
    try { await withdraw(academy, studentId, consent?.guardian_name || guardianFallback || 'Guardian'); await read(); if (alive.current) setMessage('Consent withdrawal recorded.'); }
    catch (failure) { if (alive.current) { setBad(true); setMessage(rosterFailure(failure, 'Consent withdrawal could not be confirmed. Nothing was changed. Retry safely.')); } }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  const any = rows(consent).some(r => r.on);
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Photo and video consent</Text>
    {state === 'loading' && <Text style={s.body}>Checking consent…</Text>}
    {state === 'failed' && <Text accessibilityLiveRegion="polite" style={s.error}>Consent could not load. Do not assume it is withdrawn or given.</Text>}
    {state === 'ready' && rows(consent).map(r => <View key={r.key} style={s.row}><Text style={[s.body, s.grow]}>{r.label}</Text><Chip label={r.on ? 'Permitted' : 'Not recorded'} tone={r.on ? 'good' : 'warn'} /></View>)}
    {state === 'ready' && any && !readOnly && <Pressable accessibilityRole="button" accessibilityLabel="Record withdrawal" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => { void onWithdraw(); }} style={[s.button, busy && { opacity: 0.5 }]}><Text style={s.buttonText}>Record withdrawal</Text></Pressable>}
    {state === 'ready' && !any && <Text style={s.caption}>Consent is recorded from a class’s photos and videos.</Text>}
    {!!message && <Text accessibilityLiveRegion="polite" style={bad ? s.error : s.ok}>{message}</Text>}
    <Text style={s.caption}>Withdrawal cancels unsent shares and blocks new use. Saved copies outside the app cannot be recalled.</Text>
  </View>;
}

const s = StyleSheet.create({
  banner: { padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised },
  card: { padding: 14, gap: 10, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  title: { color: c.text, fontSize: 15.5, fontWeight: prototypeWeight(700) }, body: { color: c.text, fontSize: 13, lineHeight: 19 }, strong: { fontWeight: '700' },
  caption: { color: c.muted, fontSize: 11.5, lineHeight: 17 }, error: { color: c.rose, fontSize: 13, lineHeight: 19 }, ok: { color: c.sky, fontSize: 13, lineHeight: 19 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 }, grow: { flex: 1 },
  chip: { color: c.muted, fontSize: 11.5, fontWeight: '700', borderWidth: 1, borderColor: c.border, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  good: { color: c.sky, borderColor: c.sky }, warn: { color: c.muted },
  button: { paddingVertical: 13, paddingHorizontal: 16, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: c.raised },
  buttonText: { color: c.text, fontSize: 13.5, fontWeight: '800' },
});
