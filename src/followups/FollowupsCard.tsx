import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { supabase } from '../auth/client';
import { localParts } from '../classes/model';
import { OUTCOMES, addFollowup, checkTitle, closeFollowup, isOverdue, sortOpen, type Followup, type Outcome, type RpcLike } from './rules';

// Follow-up queue (G5a). Private to the coach. An item closes only when an outcome is recorded.
type Client = RpcLike & { from: (t: string) => any };
const Btn = ({ label, text, onPress, disabled, soft }: { label: string; text?: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{text ?? label}</Text></Pressable>;
export function FollowupsCard({ academy, timezone, today, client = supabase as unknown as Client | null }: { academy: string; timezone: string; today?: string; client?: Client | null }) {
  const [rows, setRows] = useState<Followup[] | null>(null), [failed, setFailed] = useState(false), [title, setTitle] = useState(''), [due, setDue] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const lock = useRef(false), day = today ?? localParts(new Date().toISOString(), timezone).date;
  const load = useCallback(async () => {
    if (!client) { setFailed(true); return; }
    try {
      const base = () => client.from('coach_followups').select('id,title,kind,student_id,due_on,status,outcome,created_at').eq('academy_id', academy);
      const [o, d] = await Promise.all([base().in('status', ['open']).order('created_at', { ascending: true }).limit(200), base().in('status', ['closed']).order('closed_at', { ascending: false }).limit(5)]);
      if (o.error || d.error) throw o.error ?? d.error; setRows([...(o.data ?? []), ...(d.data ?? [])] as Followup[]); setFailed(false);
    } catch { setFailed(true); }
  }, [academy, client]);
  useEffect(() => { setRows(null); void load(); }, [load]);
  async function run(fn: () => Promise<{ ok: true } | { ok: false; reason: string }>, done: string, after?: () => void) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); const r = await fn();
    if (r.ok) { setNotice(done); after?.(); await load(); } else setError(r.reason); lock.current = false; setBusy(false);
  }
  if (failed) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Follow-ups</Text><Text accessibilityRole="alert" style={s.err}>Follow-ups could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void load(); }} /></View>;
  if (!rows) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Follow-ups</Text><Text style={s.small}>Loading…</Text></View>;
  const open = sortOpen(rows, day), closed = rows.filter(r => r.status === 'closed');
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Follow-ups</Text>
    <Text style={s.small}>Private to you. An item closes only when you record an outcome.</Text>
    {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
    {!open.length && <Text style={s.small}>No follow-ups.</Text>}
    {open.map(f => <View key={f.id} style={s.row}>
      <Text style={s.bold}>{f.title}{isOverdue(f, day) ? ' · Overdue' : ''}</Text>{!!f.due_on && <Text style={s.small}>Due {f.due_on}</Text>}
      <View style={s.wrap}>{OUTCOMES.map(o => <Btn key={o} label={`Close ${f.title} as ${o}`} text={o} soft disabled={busy} onPress={() => { void run(() => closeFollowup(client, f.id, o as Outcome), `Closed: ${f.title} (${o}).`); }} />)}</View>
    </View>)}
    {closed.map(f => <View key={f.id} style={s.row}><Text style={s.bold}>{f.title}</Text><Text style={s.small}>Closed: {f.outcome}</Text></View>)}
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    <TextInput accessibilityLabel="Follow-up title" value={title} onChangeText={v => { setTitle(v.slice(0, 120)); setError(''); }} placeholder="What do you need to follow up?" style={s.input} />
    <TextInput accessibilityLabel="Follow-up due date" value={due} onChangeText={setDue} placeholder="Due date (YYYY-MM-DD, optional)" style={s.input} />
    <Btn label="Add follow-up" disabled={busy} onPress={() => { const bad = checkTitle(title); if (bad) { setError(bad); return; } void run(() => addFollowup(client, academy, { title, kind: 'other', student: null, due: due.trim() || null }), 'Follow-up added.', () => { setTitle(''); setDue(''); }); }} />
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700' }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, row: { marginTop: 10 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
