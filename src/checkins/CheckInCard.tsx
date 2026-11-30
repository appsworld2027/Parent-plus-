import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { supabase } from '../auth/client';
import { checkCheckIn, draftCheckIn, recentAbsences, sendCheckIn, type RpcLike, type Run } from './rules';

// Kind check-in (G6). Shows only when this child's latest classes were missed. The coach edits and approves; nothing is sent automatically.
type Client = RpcLike & { from: (t: string) => any };
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
export function CheckInCard({ academy, academyName, student, name, timezone = 'Asia/Kolkata', now, client = supabase as unknown as Client | null }: { academy: string; academyName: string; student: string; name: string; timezone?: string; now?: Date; client?: Client | null }) {
  const [state, setState] = useState<{ run: Run; link: string | null } | null | 'failed'>(null), [text, setText] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [sent, setSent] = useState(false), lock = useRef(false);
  const load = useCallback(async () => {
    if (!client) { setState('failed'); return; }
    try {
      const clock = now ?? new Date();
      const en = await client.from('enrolments').select('batch_id').eq('academy_id', academy).eq('student_id', student); if (en.error) throw en.error;
      const batches = [...new Set(((en.data ?? []) as { batch_id: string }[]).map(x => x.batch_id))]; if (!batches.length) { setState(null); return; }
      const ss = await client.from('class_sessions').select('id,starts_at,status').eq('academy_id', academy).in('batch_id', batches).lte('starts_at', clock.toISOString()).neq('status', 'cancelled').order('starts_at', { ascending: false }).limit(12); if (ss.error) throw ss.error;
      const ids = ((ss.data ?? []) as { id: string }[]).map(x => x.id); if (!ids.length) { setState(null); return; }
      const [m, ln] = await Promise.all([client.from('attendance').select('session_id,status').eq('academy_id', academy).eq('student_id', student).in('session_id', ids), client.from('parent_coach_links').select('id,active').eq('academy_id', academy).eq('student_id', student).order('linked_at', { ascending: false }).limit(1).maybeSingle()]);
      if (m.error || ln.error) throw m.error ?? ln.error;
      const run = recentAbsences(ss.data ?? [], m.data ?? [], clock, timezone); setText(draftCheckIn(name, academyName, run)); setState(run.count >= 3 ? { run, link: ln.data?.active ? ln.data.id : null } : null);
    } catch { setState('failed'); }
  }, [academy, academyName, client, name, now, student, timezone]);
  useEffect(() => { setState(null); setSent(false); void load(); }, [load]);
  if (state === 'failed') return <View style={s.card}><Text accessibilityRole="alert" style={s.err}>Check-in could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void load(); }} /></View>;
  if (!state) return null;
  const send = async () => {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); const r = await sendCheckIn(client, state.link!, text, academyName);
    if (r.ok) setSent(true); else setError(r.reason); lock.current = false; setBusy(false);
  };
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Kind check-in for {name}'s family</Text>
    <Text style={s.small}>{name} was marked absent for {state.run.count} classes in a row. Edit the message if you like. It is sent only when you approve.</Text>
    {sent ? <Text accessibilityRole="alert" style={s.small}>Check-in sent.</Text> : <>
      <TextInput accessibilityLabel="Check-in message" value={text} onChangeText={v => { setText(v); setError(''); }} multiline style={s.input} />
      {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
      {state.link ? <Btn label="Approve and send check-in" disabled={busy} onPress={() => { void send(); }} /> : <><Text style={s.small}>{name}'s family is not connected in the app. Copy the message and send it yourself.</Text><Btn label="Check this message" soft onPress={() => setError(checkCheckIn(text, academyName) ?? 'This message is fine to send.')} /></>}
    </>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text, minHeight: 90 }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
