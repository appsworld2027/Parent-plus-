import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { supabase } from '../auth/client';
import { addHoliday, checkHoliday, loadHolidays, removeHoliday, sortHolidays, type Holiday, type RpcLike } from './rules';

// Your own holidays (G9). The repeat planner skips these dates. Nothing is cancelled by saving one.
type Client = RpcLike & { from: (t: string) => any };
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
export function HolidaysCard({ academy, client = supabase as unknown as Client | null }: { academy: string; client?: Client | null }) {
  const [rows, setRows] = useState<Holiday[] | null>(null), [failed, setFailed] = useState(false), [date, setDate] = useState(''), [name, setName] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const lock = useRef(false);
  const load = useCallback(async () => { if (!client) { setFailed(true); return; } try { setRows(sortHolidays(await loadHolidays(client, academy))); setFailed(false); } catch { setFailed(true); } }, [academy, client]);
  useEffect(() => { setRows(null); void load(); }, [load]);
  async function run(fn: () => Promise<{ ok: true } | { ok: false; reason: string }>, done: string, after?: () => void) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); const r = await fn();
    if (r.ok) { setNotice(done); after?.(); await load(); } else setError(r.reason); lock.current = false; setBusy(false);
  }
  if (failed) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Your holidays</Text><Text accessibilityRole="alert" style={s.err}>Holidays could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void load(); }} /></View>;
  if (!rows) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Your holidays</Text><Text style={s.small}>Loading…</Text></View>;
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Your holidays</Text>
    <Text style={s.small}>Dates your classes are off. Repeating classes skip them. Nothing is cancelled for you.</Text>
    {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
    {!rows.length && <Text style={s.small}>No holidays saved.</Text>}
    {rows.map(h => <View key={h.id} style={s.row}><Text style={s.bold}>{h.on_date} · {h.name}</Text><Btn label={`Remove ${h.name} ${h.on_date}`} soft disabled={busy} onPress={() => { void run(() => removeHoliday(client, h.id), `Removed ${h.name}.`); }} /></View>)}
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    <TextInput accessibilityLabel="Holiday date" value={date} onChangeText={v => { setDate(v); setError(''); }} placeholder="Date (YYYY-MM-DD)" style={s.input} />
    <TextInput accessibilityLabel="Holiday name" value={name} onChangeText={v => { setName([...v].slice(0, 60).join('')); setError(''); }} placeholder="Name, for example Diwali break" style={s.input} />
    <Btn label="Add holiday" disabled={busy} onPress={() => { const bad = checkHoliday(date, name); if (bad) { setError(bad); return; } void run(() => addHoliday(client, academy, { date, name }), 'Holiday added.', () => { setDate(''); setName(''); }); }} />
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700' }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, row: { marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
