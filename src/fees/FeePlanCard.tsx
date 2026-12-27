import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { shipped, type Words } from '../library';
import { useWords } from '../ui/v6/look';
import { planAmount, type FeePlan } from './plans';

export const planKinds = (t: Words = shipped): { kind: FeePlan['kind']; label: string }[] => [{ kind: 'monthly', label: t('feerecords.kind-monthly') }, { kind: 'perClass', label: t('feerecords.kind-per-class') }, { kind: 'term', label: t('feerecords.kind-term') }];
export const PLAN_KINDS = planKinds();
export const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: paise % 100 ? 2 : 0 })}`;
// QA-DEF-3302 (TEST_DATA D-46), PROVISIONAL decision by P28 6 Dec 2026: a blank sibling discount is refused, never read as 0.
export const SIBLING_BLANK = shipped('feerecords.sibling-blank');
// Helper only (FP-06): shows a proposed amount. Nothing is saved; the coach enters it as the batch fee in Students.
export function useFeePlanHelper(defaultAmount = '') {
  const t = useWords(), [kind, setKind] = useState<FeePlan['kind']>('monthly'), [amount, setAmount] = useState(defaultAmount), [classes, setClasses] = useState('8'), [months, setMonths] = useState('3'), [month, setMonth] = useState('1'), [sibling, setSibling] = useState('0');
  const plan = { kind, rupees: amount, months: Number(months), siblingPercent: Number(sibling) } as FeePlan;
  const second = planAmount(plan, { classesInMonth: Number(classes), monthIndex: Number(month) - 1, siblingNumber: 2 }, t), first = planAmount(plan, { classesInMonth: Number(classes), monthIndex: Number(month) - 1, siblingNumber: 1 }, t);
  return { kind, setKind, amount, setAmount, classes, setClasses, months, setMonths, month, setMonth, sibling, setSibling, first, second };
}
export function FeePlanCard({ defaultOpen = false, defaultAmount = '' }: { defaultOpen?: boolean; defaultAmount?: string }) {
  const { kind, setKind, amount, setAmount, classes, setClasses, months, setMonths, month, setMonth, sibling, setSibling, first, second } = useFeePlanHelper(defaultAmount), [open, setOpen] = useState(defaultOpen);
  const field = (label: string, value: string, set: (t: string) => void) => <View style={s.field}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} keyboardType="numeric" value={value} onChangeText={set} style={s.input} /></View>;
  if (!open) return <View style={s.card}><Pressable accessibilityRole="button" accessibilityLabel="Fee plan helper" onPress={() => setOpen(true)} style={s.secondary}><Text style={s.secondaryLabel}>Fee plan helper: per class, term or sibling discount</Text></Pressable></View>;
  return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Fee plan helper</Text>
    <View style={s.row}>{PLAN_KINDS.map(k => <Pressable key={k.kind} accessibilityRole="button" accessibilityLabel={k.label} accessibilityState={{ selected: kind === k.kind }} onPress={() => setKind(k.kind)} style={[s.chip, kind === k.kind && s.chipOn]}><Text style={s.chipText}>{k.label}</Text></Pressable>)}</View>
    {field(kind === 'perClass' ? 'Rupees per class' : kind === 'term' ? 'Rupees for the whole term' : 'Rupees per month', amount, setAmount)}
    {kind === 'perClass' && field('Classes this month', classes, setClasses)}
    {kind === 'term' && <>{field('Months in the term', months, setMonths)}{field('Which month of the term (1 = first)', month, setMonth)}</>}
    {field('Sibling discount percent (second child onward, 0 to 50)', sibling, setSibling)}
    {!sibling.trim() ? <Text testID="fee-plan-error" style={s.hint}>{SIBLING_BLANK}</Text> : first.ok ? <View testID="fee-plan-result" style={s.result}><Text style={s.strong}>First child: {rupees(first.paise)}</Text>{second.ok && second.paise !== first.paise && <Text style={s.strong}>Second child onward: {rupees(second.paise)}</Text>}
      <Text style={s.hint}>This is a proposal only. Nothing is saved or invoiced. Enter the amount as the batch fee in Students.</Text></View>
      : <Text testID="fee-plan-error" style={s.hint}>{amount ? first.message : 'Enter an amount to see the proposal.'}</Text>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 10, marginBottom: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 16 }, field: { gap: 6 }, label: { fontSize: 12.5, color: c.muted, fontWeight: '600' },
  input: { backgroundColor: c.raised, borderRadius: 12, borderWidth: 1, borderColor: c.outline, color: c.text, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 }, row: { flexDirection: 'row', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.dim }, chipOn: { borderColor: c.text }, chipText: { color: c.text }, result: { gap: 4 }, strong: { color: c.text, fontWeight: '700' }, hint: { fontSize: 12.5, lineHeight: 18, color: c.muted },
  secondary: { borderWidth: 1, borderColor: c.outline, borderRadius: 14, paddingVertical: 12, alignItems: 'center' }, secondaryLabel: { color: c.text, fontWeight: '600' } });
