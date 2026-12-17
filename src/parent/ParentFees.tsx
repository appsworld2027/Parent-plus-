// QA-DEF-2001 (S2, P117): the parent's fee view for the selected child (S-29 parent leg; V4 `upi` view, CP-I3/I4).
// Open invoices of this child only, the coach's plain UPI link and "I have paid". A claim never marks an invoice paid: the coach
// checks their bank and confirms. No money moves in the app. Reuses the coach-side UpiPayCard (role "parent") and the money RPCs.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Text } from '../ui/Typography';
import { prototypeColors as c, prototypeWeight } from '../ui/prototypeTheme';
import { UpiPayCard } from '../fees/UpiPayCard';
import { parseTarget, type PaymentTarget } from '../fees/money';
import { monthLong } from '../fees/model';
import { upiLink } from '../fees/upiLink';
import { formatFee } from '../roster/model';
import type { CoachLink } from './model';
import { loadParentInvoices, type FeeClient, type ParentInvoice } from './fees';

export const FEES_TITLE = 'Fees';
type Props = { client: FeeClient | null | undefined; links: Pick<CoachLink, 'academy_id' | 'student_id' | 'active'>[]; childName: string };
const dueLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function ParentFees({ client, links, childName }: Props) {
  const [rows, setRows] = useState<ParentInvoice[] | null | 'failed' | 'loading'>('loading');
  const [open, setOpen] = useState<string | null>(null);
  const linkKey = links.filter(l => l.active).map(l => `${l.academy_id}:${l.student_id}`).sort().join(',');
  const request = useRef(0);
  const load = useCallback(async () => {
    const mine = ++request.current;
    setRows('loading');
    try { const next = await loadParentInvoices(client, links); if (mine === request.current) setRows(next); }
    catch { if (mine === request.current) setRows('failed'); }
    // links are compared by linkKey so a re-render with equal links does not reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, linkKey]);
  useEffect(() => { void load(); return () => { request.current++; }; }, [load]);

  if (rows === null || rows === 'loading') return null;
  return <View style={s.wrap} testID="parent-fees">
    <Text accessibilityRole="header" style={s.title}>{FEES_TITLE}</Text>
    {rows === 'failed' ? <View style={s.card}>
      <Text style={s.body}>Fees could not be loaded.</Text>
      <Btn label="Retry fees" onPress={() => { void load(); }} />
    </View>
      : !rows.length ? <Text style={s.body}>Nothing is due for {childName}.</Text>
      : rows.map(row => <View key={row.invoice_id} style={s.card}>
        <Text style={s.cardTitle}>{monthLong(row.billing_month)} · {formatFee(row.balance_paise)}</Text>
        {row.amount_paise !== null && <Text style={s.body} testID="parent-fee-breakdown">{[`Invoice ${formatFee(row.amount_paise)}`, row.paid_paise > 0 ? `Paid so far ${formatFee(row.paid_paise)}` : '', row.credit_paise > 0 ? `Credit ${formatFee(row.credit_paise)}` : '', `Left to pay ${formatFee(row.balance_paise)}`].filter(Boolean).join(' · ')}</Text>}
        <Text style={s.body}>{row.academy_name ? `${row.academy_name} · ` : ''}Due {dueLabel(row.due_on)}</Text>
        {row.open_claim ? <Text accessibilityLiveRegion="polite" style={s.body}>You said this is paid. Waiting for the coach to confirm.</Text>
          : open === row.invoice_id ? <PayInvoice client={client} invoice={row.invoice_id} />
          : <Btn label={`Pay ${formatFee(row.balance_paise)} by UPI`} onPress={() => setOpen(row.invoice_id)} />}
      </View>)}
  </View>;
}

function PayInvoice({ client, invoice }: { client: FeeClient | null | undefined; invoice: string }) {
  const [target, setTarget] = useState<PaymentTarget | null | 'failed'>(null);
  // One request id per invoice: a retried "I have paid" is the same claim on the server.
  const claimRequest = useRef(randomUUID());
  const load = useCallback(async () => {
    setTarget(null);
    try {
      if (!client) throw new Error('Client unavailable');
      const r = await client.rpc('get_fee_payment_target', { target_invoice: invoice });
      const t = r.error ? null : parseTarget(r.data);
      setTarget(t && t.invoice_id === invoice ? t : 'failed');
    } catch { setTarget('failed'); }
  }, [client, invoice]);
  useEffect(() => { void load(); }, [load]);
  if (target === 'failed') return <View style={s.sub}><Text style={s.body}>Payment details could not be loaded.</Text><Btn label="Retry payment details" onPress={() => { void load(); }} /></View>;
  if (!target) return <Text style={s.body}>Loading payment details…</Text>;
  const link = target.vpa && target.payee && target.amount_paise > 0 ? upiLink({ vpa: target.vpa, payee: target.payee, amountPaise: target.amount_paise, note: target.note }) : null;
  return <View style={s.sub}>{link && <Btn label="Open UPI app" onPress={() => { void Linking.openURL(link).catch(() => {}); }} />}<UpiPayCard role="parent" target={target} claimId={null} onConfirm={async () => {}}
    onClaim={async () => {
      if (!client) throw new Error('Client unavailable');
      const r = await client.rpc('claim_fee_paid', { target_invoice: invoice, claim_request: claimRequest.current });
      if (r.error) throw new Error('Claim not saved');
    }} /></View>;
}

function Btn({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.button}><Text style={s.buttonText}>{label}</Text></Pressable>;
}
const s = StyleSheet.create({
  wrap: { gap: 10 }, title: { fontSize: 17, lineHeight: 24, fontWeight: prototypeWeight(700), color: c.text },
  card: { padding: 14, gap: 10, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }, sub: { gap: 10 },
  cardTitle: { fontSize: 15, lineHeight: 21, fontWeight: prototypeWeight(700), color: c.text }, body: { fontSize: 13, lineHeight: 19.5, color: c.muted },
  button: { minHeight: 44, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.text, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 13.5, fontWeight: prototypeWeight(800), color: c.background },
});
