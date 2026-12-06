import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { announcementLimit } from '../today/announcementRules';
import { connectedGuardians, loadAudience, retryFailedDeliveries, sendBatchAnnouncement, type Audience, type RpcLike } from './announcementService';

const newKey = () => (globalThis.crypto && 'randomUUID' in globalThis.crypto ? globalThis.crypto.randomUUID() : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}-4000-8000-${Math.random().toString(16).slice(2, 14).padEnd(12, '0')}`);
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} aria-disabled={!!disabled} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export function AnnounceSendCard({ batch, client = supabase as unknown as RpcLike | null }: { batch: string; client?: RpcLike | null }) {
  const [aud, setAud] = useState<Audience | null>(null), [audError, setAudError] = useState(''), [text, setText] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [sentId, setSentId] = useState<string | null>(null), key = useRef(newKey()), lock = useRef(false);
  const load = useCallback(async () => { const r = await loadAudience(client, batch); if (r.ok) { setAud(r.audience); setAudError(''); } else setAudError(r.reason); }, [client, batch]);
  useEffect(() => { setAud(null); setAudError(''); void load(); }, [load]);
  const edit = (v: string) => { setText(v.slice(0, announcementLimit)); if (sentId) { setSentId(null); key.current = newKey(); } setNotice(''); };
  async function send() {
    if (lock.current || busy || sentId || !aud) return; lock.current = true; setBusy(true); setError(''); setNotice('');
    const r = await sendBatchAnnouncement(client, batch, text, aud.children, key.current);
    if (r.ok) { setSentId(r.announcementId); setNotice(r.duplicate ? 'This message was already sent. Nobody was sent it twice.' : `Sent to ${plural(r.recipients, 'family', 'families')} in the app.`); } else setError(r.reason);
    lock.current = false; setBusy(false);
  }
  async function retry() {
    if (lock.current || busy || !sentId) return; lock.current = true; setBusy(true); setError('');
    const r = await retryFailedDeliveries(client, sentId);
    if (r.ok) setNotice(r.requeued === 0 ? 'No failed deliveries to retry.' : `${plural(r.requeued, 'delivery', 'deliveries')} queued again.`); else setError(r.reason);
    lock.current = false; setBusy(false);
  }
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Announce to this class</Text>
    {!!audError && <Text accessibilityRole="alert" style={s.err}>{audError}</Text>}
    {!aud && !audError && <Text style={s.small}>Loading…</Text>}
    {!!aud && !aud.children.length && <Text style={s.small}>No children in this class yet.</Text>}
    {!!aud && aud.children.length > 0 && <View>
      <Text style={s.bold}>{plural(aud.recipients, 'family', 'families')} will be told in the app.</Text>
      <Text style={s.small}>{connectedGuardians(aud.recipients)}</Text>
      {aud.unconnected.length > 0 && <Text style={s.small}>{aud.unconnected.length} {aud.unconnected.length === 1 ? 'child has no connected parent and will not receive it' : 'children have no connected parent and will not receive it'}: {aud.unconnected.map(u => u.name).join(', ')}.</Text>}
    </View>}
    <TextInput accessibilityLabel="Announcement text" multiline value={text} onChangeText={edit} placeholder="Write one message for the whole class. Do not name a child." style={s.input} />
    <Text style={s.small}>{text.length} of {announcementLimit}</Text>
    {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    <Btn label="Send announcement" disabled={busy || !!sentId || !aud} onPress={() => { void send(); }} />
    {!!sentId && <Text style={s.small}>Retry failed only: families already told are never sent it twice.</Text>}
    {!!sentId && <Btn label="Retry failed deliveries" soft disabled={busy} onPress={() => { void retry(); }} />}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700', marginTop: 6 }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 8, minHeight: 80, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 12, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
