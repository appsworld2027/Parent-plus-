// QA-DEF-6315: the parent's Receipts tab: the live payments of the selected child (read-only). The server returns only payments of invoices of children the
// parent is ACTIVELY linked to, never a reference, recorder or reversal reason; reversed, test-mode and voided-invoice payments are left out.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c, prototypeWeight } from '../ui/prototypeTheme';
import { monthLong } from '../fees/model';
import { receiptNumber } from '../fees/receipt';
import { formatFee } from '../roster/model';
import type { CoachLink } from './model';
import { loadParentReceipts, type FeeClient, type ParentReceipt } from './fees';

const METHOD: Record<string, string> = { cash: 'Cash', upi: 'UPI', bank: 'Bank', other: 'Other' };
const dayLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const paidDay = (r: ParentReceipt) => r.paid_on ?? r.recorded_at.slice(0, 10);
type Props = { client: FeeClient | null | undefined; links: Pick<CoachLink, 'academy_id' | 'student_id' | 'active'>[]; childName: string };
export function ParentReceipts({ client, links, childName }: Props) {
  const [rows, setRows] = useState<ParentReceipt[] | null | 'failed' | 'loading'>('loading');
  const linkKey = links.filter(l => l.active).map(l => `${l.academy_id}:${l.student_id}`).sort().join(',');
  const request = useRef(0);
  const load = useCallback(async () => {
    const mine = ++request.current; setRows('loading');
    try { const next = await loadParentReceipts(client, links); if (mine === request.current) setRows(next); }
    catch { if (mine === request.current) setRows('failed'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, linkKey]);
  useEffect(() => { void load(); return () => { request.current++; }; }, [load]);
  if (rows === 'loading') return <Text style={s.body}>Loading receipts…</Text>;
  if (rows === 'failed') return <View style={s.card}><Text style={s.body}>Receipts could not be loaded.</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Retry receipts" onPress={() => { void load(); }} style={s.button}><Text style={s.buttonText}>Retry receipts</Text></Pressable></View>;
  if (!rows || !rows.length) return <Text style={s.body}>No receipts yet. Payments you make for {childName || 'your child'} appear here.</Text>;
  return <View style={s.list} testID="parent-receipts">{rows.map(r => <View key={r.payment_id} style={s.card}>
    <Text style={s.title}>{receiptNumber({ id: r.payment_id })} · {formatFee(r.amount_paise)}</Text>
    <Text style={s.body}>{r.method ? `${METHOD[r.method] ?? 'Other'} · ` : ''}{dayLabel(paidDay(r))} · {monthLong(r.billing_month)}{r.academy_name ? ` · ${r.academy_name}` : ''}</Text>
  </View>)}</View>;
}
const s = StyleSheet.create({
  list: { gap: 10 }, card: { padding: 14, gap: 6, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  title: { fontSize: 15, lineHeight: 21, fontWeight: prototypeWeight(700), color: c.text }, body: { fontSize: 13, lineHeight: 19.5, color: c.muted },
  button: { minHeight: 44, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.text, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 13.5, fontWeight: prototypeWeight(800), color: c.background },
});
