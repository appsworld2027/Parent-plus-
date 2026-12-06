import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { createWorkshopRpc, formatRupees, loadWorkshops } from './service';
import type { WorkshopRow } from './WorkshopsCard';
// V7 S-42 (prototype v4 V.feetypes "Packs, terms and camps"): records only. Camps are built on the workshop records (candidate 202612051600):
// capacity, fee and kit fee are separate lines. Class packs and terms are not built yet (said on the page, never a dead tap).
// Enrolling a child and cancelling a camp happen on the Workshops screen (WorkshopsCard), which tells families in the app only.
type Db = { rpc: (name: string, args: Record<string, unknown>) => any; from: (t: string) => any };
export const FEETYPES_TITLE = 'Packs, terms and camps';
export const FEETYPES_LINE = 'Records only. No money moves through the app. Monthly fees stay under Fees.';
export function PacksTermsCamps({ academy, db, today }: { academy: string; db: Db | null; today: string }) {
  const [rows, setRows] = useState<WorkshopRow[] | null>(null), [failed, setFailed] = useState(false), [adding, setAdding] = useState(false), [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: 'Camp', starts: today, ends: today, capacity: '', fee: '', kit: '' }), [err, setErr] = useState(''), [msg, setMsg] = useState('');
  const load = useCallback(() => { if (!db) { setFailed(true); return; } loadWorkshops(db, academy).then(r => { setRows(r); setFailed(false); }, () => setFailed(true)); }, [db, academy]);
  useEffect(() => { load(); }, [load]);
  async function save() {
    if (!db || busy) return; setBusy(true); setErr(''); setMsg('');
    try { await createWorkshopRpc(db, academy, { id: randomUUID(), title: f.name, startsOn: f.starts.trim(), endsOn: f.ends.trim(), capacity: Number(f.capacity.trim() || 'x'), feeRupees: f.fee, kitRupees: f.kit });
      setAdding(false); setF({ name: 'Camp', starts: today, ends: today, capacity: '', fee: '', kit: '' }); setMsg('Camp saved.'); load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'The camp could not be saved. Nothing was lost.'); } finally { setBusy(false); }
  }
  const field = (label: string, key: keyof typeof f, numeric = false) => <TextInput accessibilityLabel={label} placeholder={label} value={f[key]} keyboardType={numeric ? 'numeric' : 'default'} onChangeText={v => { setF(x => ({ ...x, [key]: v })); setErr(''); }} style={s.input} />;
  const camps = (rows ?? []).slice().sort((a, b) => a.starts_on < b.starts_on ? 1 : -1);
  return <View style={s.wrap}>
    <Text accessibilityRole="header" style={s.title}>{FEETYPES_TITLE}</Text>
    <Text style={s.body}>{FEETYPES_LINE}</Text>
    {failed ? <Text accessibilityRole="alert" style={s.err}>Camps could not be loaded. Check the connection and try again.</Text>
      : rows === null ? <Text style={s.body}>Loading camps…</Text>
      : camps.length === 0 ? <Text style={s.body}>No camps yet.</Text>
      : camps.map(w => <View key={w.id} style={s.card}>
          <Text style={s.name}>{w.title}{w.status === 'cancelled' ? ' · Cancelled' : ''}</Text>
          <Text style={s.body}>{w.starts_on === w.ends_on ? w.starts_on : `${w.starts_on} to ${w.ends_on}`}</Text>
          <Text style={s.line}>{`Fee ${formatRupees(w.fee_paise)}`}</Text>
          {w.kit_fee_paise > 0 && <Text style={s.line}>{`Kit ${formatRupees(w.kit_fee_paise)}`}</Text>}
          <Text style={s.line}>{`Capacity ${w.capacity}`}</Text>
          <Text style={s.body}>{`${w.enrolled} enrolled`}</Text>
        </View>)}
    <Text style={s.small}>Class packs and terms are not built yet. Enrol children in a camp from Workshops.</Text>
    {adding ? <View style={s.card}>
      <Text style={s.name}>Add a camp</Text>
      {field('Camp name', 'name')}{field('Camp starts on (YYYY-MM-DD)', 'starts')}{field('Camp ends on (YYYY-MM-DD)', 'ends')}
      {field('Camp capacity', 'capacity', true)}{field('Camp fee', 'fee', true)}{field('Camp kit fee', 'kit', true)}
      <View style={s.row}>
        <Pressable accessibilityRole="button" accessibilityLabel="Save camp" disabled={busy} onPress={() => { void save(); }} style={s.btn}><Text style={s.btnText}>{busy ? 'Saving…' : 'Save camp'}</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Cancel adding a camp" disabled={busy} onPress={() => { setAdding(false); setErr(''); }} style={s.btn}><Text style={s.btnText}>Cancel</Text></Pressable>
      </View>
    </View> : <Pressable accessibilityRole="button" accessibilityLabel="Add a camp" onPress={() => { setAdding(true); setMsg(''); }} style={s.btn}><Text style={s.btnText}>Add a camp</Text></Pressable>}
    {!!err && <Text accessibilityRole="alert" style={s.err}>{err}</Text>}{!!msg && <Text accessibilityRole="alert" style={s.body}>{msg}</Text>}
  </View>;
}
const s = StyleSheet.create({ wrap: { gap: 10 }, title: { fontSize: 20, fontWeight: '800', color: c.text }, body: { fontSize: 13, color: c.muted ?? c.text }, small: { fontSize: 12, color: c.muted ?? c.text },
  card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 6 }, name: { fontSize: 15, fontWeight: '800', color: c.text }, line: { fontSize: 14, color: c.text },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' }, btn: { borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, alignSelf: 'flex-start' }, btnText: { fontWeight: '800', color: c.text },
  input: { borderWidth: 1, borderColor: c.border, borderRadius: 10, padding: 10, color: c.text }, err: { color: c.rose ?? '#b00', fontSize: 13 } });
