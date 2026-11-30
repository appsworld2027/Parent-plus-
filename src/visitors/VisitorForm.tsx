import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { supabase } from '../auth/client';
import { checkVisitor, submitVisitor, type RpcLike } from './rules';

// Visitor trial form on the shared coach page (G9). No sign-in. The family is told only that the coach will contact them.
export function VisitorForm({ token, client = supabase as unknown as RpcLike | null }: { token: string; client?: RpcLike | null }) {
  const [child, setChild] = useState(''), [phone, setPhone] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [sent, setSent] = useState(false);
  const lock = useRef(false);
  async function send() {
    if (busy || lock.current) return; const bad = checkVisitor({ child, phone, note }); if (bad) { setError(bad); return; }
    lock.current = true; setBusy(true); setError(''); const r = await submitVisitor(client, token, { child, phone, note });
    if (r.ok) setSent(true); else setError(r.reason); lock.current = false; setBusy(false);
  }
  if (sent) return <View style={s.box}><Text accessibilityRole="alert" style={s.bold}>Thank you. The coach will contact you on the number you gave.</Text></View>;
  return <View style={s.box}>
    <Text accessibilityRole="header" style={s.bold}>Ask for a trial class</Text>
    <Text style={s.small}>Only the coach sees this. Please do not add emails or links.</Text>
    <TextInput accessibilityLabel="Child first name" value={child} onChangeText={v => { setChild([...v].slice(0, 80).join('')); setError(''); }} placeholder="Child's first name" style={s.input} />
    <TextInput accessibilityLabel="Your phone number" value={phone} onChangeText={v => { setPhone(v); setError(''); }} placeholder="Your phone number" keyboardType="phone-pad" style={s.input} />
    <TextInput accessibilityLabel="Note for the coach" value={note} onChangeText={v => { setNote([...v].slice(0, 200).join('')); setError(''); }} placeholder="Anything the coach should know (optional)" style={s.input} />
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    <Pressable accessibilityRole="button" accessibilityLabel="Send trial request" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => { void send(); }} style={[s.btn, busy && { opacity: 0.6 }]}><Text style={s.btnText}>Send request</Text></Pressable>
  </View>;
}
const s = StyleSheet.create({ box: { marginTop: 14, gap: 6 }, bold: { color: c.text, fontWeight: '700', fontSize: 16 }, small: { color: c.muted, fontSize: 13 }, err: { color: '#B3261E' },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 12, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' } });
