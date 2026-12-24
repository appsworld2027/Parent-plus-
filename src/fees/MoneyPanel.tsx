// Coach invoice panel: UPI card (S-29) and credit note form (S-31). Loads from the server; the amount is never typed here except a credit. After a credit or confirm the target is reloaded (QA-DEF-2008).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { useWords } from '../ui/v6/look';
import { creditInput, type PaymentTarget } from './money';
import { confirmClaim, claimPaid, issueCredit, loadOpenClaim, loadPaymentTarget } from './moneyService';
import { UpiPayCard } from './UpiPayCard';
import { feeFailure } from './service';

type PanelProps = { academy: string; invoiceId: string; balancePaise: number; onChanged: () => void };
export function useMoneyPanel({ academy, invoiceId, balancePaise, onChanged }: PanelProps) {
  const t = useWords();
  const [target, setTarget] = useState<PaymentTarget | null>(null), [claim, setClaim] = useState<string | null>(null), [failed, setFailed] = useState('');
  const [amount, setAmount] = useState(''), [reason, setReason] = useState(''), [message, setMessage] = useState(''), [saving, setSaving] = useState(false);
  const request = useRef(randomUUID()), lock = useRef(false);
  const load = useCallback(async () => {
    try { const [due, k] = await Promise.all([loadPaymentTarget(invoiceId), loadOpenClaim(academy, invoiceId)]); setTarget(due); setClaim(k); setFailed(''); } catch (failure) { setFailed(feeFailure(failure, t('feerecords.details-not-loaded'), t)); }
  }, [academy, invoiceId, t]);
  useEffect(() => { void load(); }, [load]);
  async function credit() {
    if (lock.current) return;
    const r = creditInput(amount, reason, balancePaise, t); if (!r.ok) { setMessage(r.message); return; }
    lock.current = true; setSaving(true); setMessage('');
    try { await issueCredit(academy, invoiceId, r.paise, r.reason, request.current); request.current = randomUUID(); setAmount(''); setReason(''); setMessage(t('feerecords.credit-recorded')); onChanged(); await load(); }
    catch (failure) { setMessage(feeFailure(failure, t('feerecords.credit-not-saved'), t)); }
    finally { lock.current = false; setSaving(false); } // R6 B: a failure keeps request.current, so a retry reuses the same request id
  }
  const claimIt = () => claimPaid(invoiceId, randomUUID());
  const confirmIt = async () => { await confirmClaim(academy, claim!, randomUUID()); onChanged(); await load(); };
  return { target, claim, failed, amount, setAmount, reason, setReason, message, saving, load, credit, claimIt, confirmIt };
}
export function MoneyPanel(props: PanelProps) {
  const { balancePaise } = props, { target, claim, failed, amount, setAmount, reason, setReason, message, saving, load, credit, claimIt, confirmIt } = useMoneyPanel(props);
  if (failed) return <View style={s.card}><Text style={s.body}>{failed}</Text><Btn label="Retry" onPress={() => { void load(); }} /></View>;
  if (!target) return null;
  return <>
    <UpiPayCard role="coach" target={target} claimId={claim} onClaim={claimIt} onConfirm={confirmIt} />
    {balancePaise > 0 && <View style={s.card}>
      <Text accessibilityRole="header" style={s.title}>Credit note</Text>
      <Text style={s.body}>This lowers what the family owes. It cannot be more than the balance.</Text>
      <TextInput accessibilityLabel="Credit amount in rupees" placeholder="Credit amount in rupees" value={amount} onChangeText={setAmount} editable={!saving} keyboardType="decimal-pad" maxLength={10} style={s.input} />
      <TextInput accessibilityLabel="Credit reason" placeholder="Reason for the credit" value={reason} onChangeText={setReason} editable={!saving} maxLength={500} style={s.input} />
      {!!message && <Text accessibilityLiveRegion="polite" style={s.body}>{message}</Text>}
      <Btn label="Issue credit note" onPress={() => { void credit(); }} disabled={saving} />
    </View>}
  </>;
}
function Btn({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} onPress={onPress} style={[s.button, disabled && { opacity: 0.5 }]}><Text style={s.buttonText}>{label}</Text></Pressable>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, padding: 14, borderRadius: 18, gap: 12 }, title: { color: c.text, fontSize: 15.5, fontWeight: '700' }, body: { color: c.muted, fontSize: 13, lineHeight: 20 },
  input: { minHeight: 44, borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 11, color: c.text, backgroundColor: c.raised, fontSize: 13 },
  button: { minHeight: 44, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }, buttonText: { color: c.black, fontSize: 13.5, fontWeight: '800' },
});
