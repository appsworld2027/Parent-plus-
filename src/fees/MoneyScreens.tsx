// V5 money screens: payment settings, fee plan version, reconciliation. The server decides amounts; nothing here computes a balance.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { formatFee } from '../roster/model';
import { feePlanInput, reconciliationLines, settingsInput, type Reconciliation } from './money';
import { isTransientFailure } from '../auth/retry';
import { loadPaymentSettings, loadReconciliation, savePaymentSettings, setFeePlan } from './moneyService';

// R6 E: a network failure or timeout (no database code) is not the coach's mistake, so it must not say "check the details".
// Saving the same details again is harmless (one settings row per academy).
const settingsFailure = (failure: unknown) => isTransientFailure(failure) ? 'Could not reach the server. Nothing was saved. Try again.' : 'Not saved. Check the details and try again.';
export function usePaymentSettings(academy: string) {
  const [vpa, setVpa] = useState(''), [payee, setPayee] = useState(''), [message, setMessage] = useState(''), [saving, setSaving] = useState(false), lock = useRef(false);
  useEffect(() => { let live = true; loadPaymentSettings(academy).then(v => { if (live && v) { setVpa(v.upi_vpa); setPayee(v.payee_name); } }).catch(() => { if (live) setMessage('Saved details could not be loaded. You can still enter them.'); }); return () => { live = false; }; }, [academy]);
  async function save() {
    if (lock.current) return; const r = settingsInput(vpa, payee); if (!r.ok) { setMessage(r.message); return; }
    lock.current = true; setSaving(true); setMessage('');
    try { await savePaymentSettings(academy, r.vpa, r.payee); setMessage('Saved. Families see this name and UPI id when they pay.'); } catch (failure) { setMessage(settingsFailure(failure)); } finally { lock.current = false; setSaving(false); }
  }
  return { vpa, setVpa, payee, setPayee, message, saving, save };
}
export function PaymentSettingsForm({ academy }: { academy: string }) {
  const { vpa, setVpa, payee, setPayee, message, saving, save } = usePaymentSettings(academy);
  return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Payment details</Text>
    <Text style={s.body}>Families pay you directly by UPI. We never hold the money.</Text>
    <TextInput accessibilityLabel="UPI id" placeholder="UPI id, for example name@bank" value={vpa} onChangeText={setVpa} editable={!saving} autoCapitalize="none" maxLength={80} style={s.input} />
    <TextInput accessibilityLabel="Name families see" placeholder="Name families see" value={payee} onChangeText={setPayee} editable={!saving} maxLength={60} style={s.input} />
    {!!message && <Text accessibilityLiveRegion="polite" style={s.body}>{message}</Text>}
    <Btn label="Save payment details" onPress={() => { void save(); }} disabled={saving} /></View>;
}

type BatchFee = { id: string; name: string; monthly_fee_paise: number | null };
type VersionProps = { academy: string; batches: BatchFee[]; today: string; onChanged: () => void };
export function useFeePlanVersion({ academy, batches, today, onChanged }: VersionProps) {
  const [batch, setBatch] = useState(batches[0]?.id ?? ''), [amount, setAmount] = useState(''), [from, setFrom] = useState(today), [message, setMessage] = useState(''), [saving, setSaving] = useState(false);
  const request = useRef(randomUUID()), lock = useRef(false), current = batches.find(b => b.id === batch);
  async function save() {
    if (lock.current) return; const r = feePlanInput(amount, from, today); if (!r.ok) { setMessage(r.message); return; }
    lock.current = true; setSaving(true); setMessage('');
    try { await setFeePlan(academy, batch, r.paise, r.fromDay, request.current); request.current = randomUUID(); setAmount(''); setMessage(`Saved from ${r.fromDay}. Past invoices are not changed.`); onChanged(); }
    catch (e) { setMessage((e as { code?: string })?.code === '22023' ? 'Check the fee (up to Rs 1,00,000 a month) and the start date (today or later). Nothing was saved.' : 'Not saved. Refresh and try again.'); } finally { lock.current = false; setSaving(false); }
  }
  return { batch, setBatch, amount, setAmount, from, setFrom, message, saving, current, save };
}
export function FeePlanVersionCard(props: VersionProps) {
  const { batches } = props, { batch, setBatch, amount, setAmount, from, setFrom, message, saving, current, save } = useFeePlanVersion(props);
  if (!batches.length) return <View style={s.card}><Text style={s.body}>Add a batch before setting a fee plan.</Text></View>;
  return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Fee plan versions</Text>
    <View style={s.row}>{batches.map(b => <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={b.name} accessibilityState={{ selected: b.id === batch }} onPress={() => setBatch(b.id)} style={[s.chip, b.id === batch && s.chipOn]}><Text style={s.body}>{b.name}</Text></Pressable>)}</View>
    <Text style={s.body}>Current fee: {current?.monthly_fee_paise != null ? `${formatFee(current.monthly_fee_paise)} a month` : 'not set'}</Text>
    <TextInput accessibilityLabel="New monthly fee in rupees" placeholder="New monthly fee in rupees" value={amount} onChangeText={setAmount} editable={!saving} keyboardType="decimal-pad" maxLength={12} style={s.input} />
    <TextInput accessibilityLabel="Starts on (YYYY-MM-DD)" placeholder="Starts on (YYYY-MM-DD)" value={from} onChangeText={setFrom} editable={!saving} maxLength={10} style={s.input} />
    {!!message && <Text accessibilityLiveRegion="polite" style={s.body}>{message}</Text>}
    <Btn label="Save new fee" onPress={() => { void save(); }} disabled={saving} /></View>;
}

export function useReconciliation(academy: string, month: string) {
  const [data, setData] = useState<Reconciliation | null>(null), [failed, setFailed] = useState(false);
  const load = useCallback(async () => { try { setData(await loadReconciliation(academy, month)); setFailed(false); } catch { setFailed(true); } }, [academy, month]);
  useEffect(() => { void load(); }, [load]);
  return { data, failed, load };
}
export function ReconciliationCard({ academy, month, onOpenInvoice }: { academy: string; month: string; onOpenInvoice: (invoice: string) => void }) {
  const { data, failed, load } = useReconciliation(academy, month);
  if (failed) return <View style={s.card}><Text style={s.body}>Reconciliation could not be loaded.</Text><Btn label="Retry" onPress={() => { void load(); }} /></View>;
  if (!data) return <View style={s.card}><Text style={s.body}>Loading…</Text></View>;
  return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Reconciliation {data.month}</Text>
    {reconciliationLines(data).map(l => <Text key={l.label} style={s.body}>{l.kind === 'amount' ? `${l.label}: ${l.value}` : l.label}</Text>)}
    {data.awaiting_confirmation.map((a, i) => <Btn key={a.claim_id} label={`Open paid claim ${i + 1} of ${data.awaiting_confirmation.length}`} onPress={() => onOpenInvoice(a.invoice_id)} />)}
    {data.reversed.map((r, i) => <Btn key={r.payment_id} label={`Open reversed receipt ${i + 1} of ${data.reversed.length}`} onPress={() => onOpenInvoice(r.invoice_id)} />)}</View>;
}
function Btn({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} onPress={onPress} style={[s.button, disabled && { opacity: 0.5 }]}><Text style={s.buttonText}>{label}</Text></Pressable>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, padding: 14, borderRadius: 18, gap: 12 }, title: { color: c.text, fontSize: 15.5, fontWeight: '700' }, body: { color: c.muted, fontSize: 13, lineHeight: 20 },
  input: { minHeight: 44, borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 11, color: c.text, backgroundColor: c.raised, fontSize: 13 }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.border }, chipOn: { borderColor: c.text },
  button: { minHeight: 44, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }, buttonText: { color: c.black, fontSize: 13.5, fontWeight: '800' },
});
