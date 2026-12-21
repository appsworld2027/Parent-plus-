import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { useShowsOwnerSetup } from '../today/ownerSetup';
import { cancelWorkshopRpc, createWorkshopRpc, enrolRpc, formatRupees, workshopError, type EnrolResult } from './service';
export type WorkshopRow = { id: string; title: string; starts_on: string; ends_on: string; capacity: number; fee_paise: number; kit_fee_paise: number; status: 'open' | 'cancelled'; enrolled: number; enrolments?: { student_id: string; with_kit: boolean }[] };
type Db = { rpc: (name: string, args: Record<string, unknown>) => any };
// V7 S-42: workshops and camps. Fee and kit are separate lines; cancelling tells enrolled families in the app only and never refunds by itself.
export function WorkshopsCard({ academy, students, workshops, db, onChanged, disabled }: { academy: string; students: { id: string; name: string }[]; workshops: WorkshopRow[]; db: Db; onChanged: () => void; disabled: boolean }) {
  const ownerTools = useShowsOwnerSetup(); // P119: Coach-role staff (or an unknown role) never see workshop fees or owner actions
  const [f, setF] = useState({ title: '', startsOn: '', endsOn: '', capacity: '', fee: '', kit: '' }), [kit, setKit] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState(''), [err, setErr] = useState(''), [bill, setBill] = useState<Record<string, EnrolResult>>({}), [cancelling, setCancelling] = useState<string | null>(null), [reason, setReason] = useState(''), [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => { if (busy || disabled) return; setBusy(true); setErr(''); try { await fn(); } catch (e) { setErr(workshopError(e, 'That did not work. Nothing was lost.')); } finally { setBusy(false); } };
  const create = () => run(async () => { await createWorkshopRpc(db, academy, { id: randomUUID(), title: f.title, startsOn: f.startsOn, endsOn: f.endsOn, capacity: Number(f.capacity), feeRupees: f.fee, kitRupees: f.kit }); setF({ title: '', startsOn: '', endsOn: '', capacity: '', fee: '', kit: '' }); setMsg('Workshop created.'); onChanged(); });
  const enrol = (w: WorkshopRow, s: { id: string; name: string }) => run(async () => { const r = await enrolRpc(db, academy, w.id, s.id, !!kit[`${w.id}:${s.id}`], randomUUID()); setBill(b => ({ ...b, [`${w.id}:${s.id}`]: r })); setMsg(`${s.name} is enrolled.`); onChanged(); });
  const cancel = (w: WorkshopRow) => run(async () => { const r = await cancelWorkshopRpc(db, academy, w.id, reason); setCancelling(null); setReason(''); setMsg(`${r.notified} ${r.notified === 1 ? 'family' : 'families'} told in the app. No refund is sent automatically; review each payment yourself.`); onChanged(); });
  const field = (label: string, key: keyof typeof f) => <TextInput accessibilityLabel={label} placeholder={label} value={f[key]} onChangeText={v => setF(x => ({ ...x, [key]: v }))} style={s.input} />;
  if (!ownerTools) return null;
  return <View style={s.card}><Text style={s.title}>Workshops and camps</Text>
    <Text style={s.body}>Fee and kit are separate lines. Cancelling tells enrolled families inside the app only; refunds are never automatic.</Text>
    {workshops.map(w => <View key={w.id} style={s.item}>
      <Text style={s.name}>{w.title}{w.status === 'cancelled' ? ' · Cancelled' : ''}</Text>
      <Text style={s.body}>{w.starts_on} to {w.ends_on} · {w.enrolled}/{w.capacity} enrolled · Fee {formatRupees(w.fee_paise)}{w.kit_fee_paise > 0 ? ` · Kit ${formatRupees(w.kit_fee_paise)}` : ''}</Text>
      {w.status === 'open' && students.map(st => { const k = `${w.id}:${st.id}`; const b = bill[k]; const saved = w.enrolments?.find(e => e.student_id === st.id); const done = !!b || !!saved; const lineText = b ? `${b.lines.map(l => `${l.kind === 'kit' ? 'Kit' : 'Fee'} ${formatRupees(l.amount_paise)}`).join(' · ')} · Total ${formatRupees(b.total_paise)}` : saved ? `Fee ${formatRupees(w.fee_paise)}${saved.with_kit && w.kit_fee_paise > 0 ? ` · Kit ${formatRupees(w.kit_fee_paise)} · Total ${formatRupees(w.fee_paise + w.kit_fee_paise)}` : ` · Total ${formatRupees(w.fee_paise)}`}` : ''; return <View key={st.id} style={s.row}>
        <Text style={s.body}>{st.name}</Text>
        {!done && w.kit_fee_paise > 0 && <Pressable accessibilityRole="checkbox" accessibilityLabel={`Include kit for ${st.name} in ${w.title}`} accessibilityState={{ checked: !!kit[k] }} onPress={() => setKit(x => ({ ...x, [k]: !x[k] }))} style={s.btn}><Text style={s.btnText}>{kit[k] ? '✓ Kit' : 'Kit'}</Text></Pressable>}
        {done ? <Text style={s.body}>Enrolled</Text> : <Pressable accessibilityRole="button" accessibilityLabel={`Enrol ${st.name} in ${w.title}`} disabled={busy || disabled} onPress={() => { void enrol(w, st); }} style={s.btn}><Text style={s.btnText}>Enrol</Text></Pressable>}
        {!!lineText && <Text style={s.body}>{lineText}</Text>}</View>; })}
      {w.status === 'open' && (cancelling === w.id
        ? <View style={s.row}><TextInput accessibilityLabel={`Reason for cancelling ${w.title}`} placeholder="Short reason" value={reason} onChangeText={setReason} style={s.input} />
            <Pressable accessibilityRole="button" accessibilityLabel={`Confirm cancel ${w.title}`} disabled={busy || disabled} onPress={() => { void cancel(w); }} style={s.btn}><Text style={s.btnText}>Confirm cancel</Text></Pressable></View>
        : <Pressable accessibilityRole="button" accessibilityLabel={`Cancel ${w.title}`} onPress={() => { setCancelling(w.id); setErr(''); }} style={s.btn}><Text style={s.btnText}>Cancel workshop</Text></Pressable>)}
    </View>)}
    <Text style={s.name}>New workshop</Text>
    {field('Workshop title', 'title')}{field('Starts on (YYYY-MM-DD)', 'startsOn')}{field('Ends on (YYYY-MM-DD)', 'endsOn')}{field('Capacity', 'capacity')}{field('Fee in rupees', 'fee')}{field('Kit fee in rupees (optional)', 'kit')}
    <Pressable accessibilityRole="button" accessibilityLabel="Create workshop" disabled={busy || disabled} onPress={() => { void create(); }} style={s.btn}><Text style={s.btnText}>Create workshop</Text></Pressable>
    {!!err && <Text accessibilityRole="alert" style={s.err}>{err}</Text>}{!!msg && <Text accessibilityRole="alert" style={s.body}>{msg}</Text>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 10 }, title: { fontSize: 16, fontWeight: '800', color: c.text }, name: { fontSize: 14, fontWeight: '800', color: c.text }, body: { fontSize: 13, color: c.muted ?? c.text }, item: { gap: 6, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 8 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' }, btn: { borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 }, btnText: { fontWeight: '800', color: c.text }, err: { color: c.rose ?? '#b00', fontSize: 13 }, input: { borderWidth: 1, borderColor: c.border, borderRadius: 10, padding: 10, color: c.text } });
