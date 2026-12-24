// The money cards of the fee records in the V6 look: payment details, fee plan, helper, reconciliation, a parent's claim and a credit note (V6-XSC-33, 35 to 37).
// Looks only: the hooks beside the earlier cards in src/fees own every rule and request; the server decides every amount.
import React from 'react';
import { View } from 'react-native';
import { planKinds, rupees, useFeePlanHelper } from '../../fees/FeePlanCard';
import { useMoneyPanel } from '../../fees/MoneyPanel';
import { useFeePlanVersion, usePaymentSettings, useReconciliation } from '../../fees/MoneyScreens';
import { useUpiPay } from '../../fees/UpiPayCard';
import type { FeeContext } from '../../fees/model';
import { reconciliationLines, type PaymentTarget } from '../../fees/money';
import { formatFee } from '../../roster/model';
import { Btn, ErrorText, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet, Title } from '../../ui/v6/parts';
import { ErrorCard } from '../../ui/v6/states';
import { Choice, Choices, Field, Said, Stack, Status } from './feeParts';
import { CardTitle } from './parts';

export function PlanCards({ academy, context, failed, onRetry, today, onChanged }: { academy: string; context: FeeContext | null; /** The classes could not be read. */ failed: boolean; onRetry: () => void; today: string; onChanged: () => void }) {
  const { t } = useLook();
  // QA-DEF-2004: wait for the batches before the plan card decides there are none.
  return <><PaymentDetails academy={academy} />{context ? <PlanVersion academy={academy} batches={context.batches.filter(b => !b.archived_at) as never} today={today} onChanged={onChanged} /> : failed ? <ErrorCard part onRetry={onRetry} /> : <Card><Quiet>{t('feerecords.loading-batches')}</Quiet></Card>}<PlanHelper /></>;
}
export function PaymentDetails({ academy }: { academy: string }) {
  const { t } = useLook(), p = usePaymentSettings(academy);
  return <Card><Stack><CardTitle>{t('feerecords.payment-details')}</CardTitle><Quiet>{t('feerecords.pay-directly')}</Quiet>
    <Field label={t('feerecords.upi-id')} hint={t('feerecords.upi-hint')} value={p.vpa} onChange={p.setVpa} disabled={p.saving} max={80} />
    <Field label={t('feerecords.name-families-see')} value={p.payee} onChange={p.setPayee} disabled={p.saving} max={60} />
    {!!p.message && <Said>{p.message}</Said>}
    <Btn kind="main" title={t('feerecords.save-payment-details')} disabled={p.saving} onPress={() => { void p.save(); }} /></Stack></Card>;
}
export function PlanVersion(props: Parameters<typeof useFeePlanVersion>[0]) {
  const { t } = useLook(), { batches } = props, p = useFeePlanVersion(props);
  if (!batches.length) return <Card><Quiet>{t('feerecords.add-a-batch')}</Quiet></Card>;
  return <Card><Stack><CardTitle>{t('feerecords.plan-versions')}</CardTitle>
    <Choices>{batches.map(b => <Choice key={b.id} title={b.name} on={b.id === p.batch} onPress={() => p.setBatch(b.id)} />)}</Choices>
    <Quiet>{p.current?.monthly_fee_paise != null ? t('feerecords.current-fee', { amount: formatFee(p.current.monthly_fee_paise) }) : t('feerecords.fee-not-set')}</Quiet>
    <Field label={t('feerecords.new-fee')} money max={12} value={p.amount} onChange={p.setAmount} disabled={p.saving} />
    <Field label={t('feerecords.starts-on')} max={10} value={p.from} onChange={p.setFrom} disabled={p.saving} />
    {!!p.message && <Said>{p.message}</Said>}
    <Btn title={t('feerecords.save-new-fee')} disabled={p.saving} onPress={() => { void p.save(); }} /></Stack></Card>;
}
export function PlanHelper({ defaultAmount }: { defaultAmount?: string }) {
  const { t } = useLook(), p = useFeePlanHelper(defaultAmount);
  const field = (label: string, value: string, set: (v: string) => void) => <Field label={label} value={value} onChange={set} disabled={false} keyboardType="numeric" />;
  return <Card><Stack><CardTitle>{t('feerecords.helper')}</CardTitle>
    <Choices>{planKinds(t).map(k => <Choice key={k.kind} title={k.label} on={p.kind === k.kind} onPress={() => p.setKind(k.kind)} />)}</Choices>
    {field(t(p.kind === 'perClass' ? 'feerecords.rupees-per-class' : p.kind === 'term' ? 'feerecords.rupees-term' : 'feerecords.rupees-month'), p.amount, p.setAmount)}
    {p.kind === 'perClass' && field(t('feerecords.classes-this-month'), p.classes, p.setClasses)}
    {p.kind === 'term' && <>{field(t('feerecords.months-in-term'), p.months, p.setMonths)}{field(t('feerecords.which-month'), p.month, p.setMonth)}</>}
    {field(t('feerecords.sibling-discount'), p.sibling, p.setSibling)}
    {!p.sibling.trim() ? <View testID="fee-plan-error"><Quiet>{t('feerecords.sibling-blank')}</Quiet></View> : p.first.ok ? <View testID="fee-plan-result" style={{ gap: 4 }}>
      <Title>{t('feerecords.first-child', { amount: rupees(p.first.paise) })}</Title>{p.second.ok && p.second.paise !== p.first.paise && <Title>{t('feerecords.second-child', { amount: rupees(p.second.paise) })}</Title>}
      <Quiet>{t('feerecords.proposal-only')}</Quiet></View> : <View testID="fee-plan-error"><Quiet>{p.amount ? p.first.message : t('feerecords.enter-an-amount')}</Quiet></View>}
  </Stack></Card>;
}
export function Reconcile({ academy, month, onOpenInvoice }: { academy: string; month: string; onOpenInvoice: (id: string) => void }) {
  const { t } = useLook(), { data, failed, load } = useReconciliation(academy, month);
  if (failed) return <Card><Stack><Quiet>{t('feerecords.recon-failed')}</Quiet><Btn title={t('feerecords.retry')} onPress={() => { void load(); }} /></Stack></Card>;
  if (!data) return <Card><Quiet>{t('feerecords.loading')}</Quiet></Card>;
  return <Card><Stack><CardTitle>{t('feerecords.recon-month', { month: data.month })}</CardTitle>
    {reconciliationLines(data, t).map(l => <Quiet key={l.label}>{l.kind === 'amount' ? `${l.label}: ${l.value}` : l.label}</Quiet>)}
    {data.awaiting_confirmation.map((a, i) => <Btn key={a.claim_id} title={t('feerecords.open-claim', { n: i + 1, of: data.awaiting_confirmation.length })} onPress={() => onOpenInvoice(a.invoice_id)} />)}
    {data.reversed.map((r, i) => <Btn key={r.payment_id} title={t('feerecords.open-reversed', { n: i + 1, of: data.reversed.length })} onPress={() => onOpenInvoice(r.invoice_id)} />)}</Stack></Card>;
}
/** A parent's "I have paid" to confirm, or the advice to add a UPI id; then the credit note. */
export function MoneyCards(props: Parameters<typeof useMoneyPanel>[0]) {
  const { t } = useLook(), p = useMoneyPanel(props);
  if (p.failed) return <Card><Stack><Quiet>{p.failed}</Quiet><Btn title={t('feerecords.retry')} onPress={() => { void p.load(); }} /></Stack></Card>;
  if (!p.target) return null;
  return <><Claim target={p.target} claimId={p.claim} onConfirm={p.confirmIt} />
    {props.balancePaise > 0 && <Card><Stack><CardTitle>{t('feerecords.credit-note')}</CardTitle><Quiet>{t('feerecords.credit-line')}</Quiet>
      <Field label={t('feerecords.credit-amount')} money max={10} value={p.amount} onChange={p.setAmount} disabled={p.saving} />
      <Field label={t('feerecords.credit-reason')} hint={t('feerecords.credit-reason-hint')} max={500} value={p.reason} onChange={p.setReason} disabled={p.saving} />
      {!!p.message && <Said>{p.message}</Said>}
      <Btn title={t('feerecords.issue-credit')} disabled={p.saving} onPress={() => { void p.credit(); }} /></Stack></Card>}</>;
}
export function Claim({ target, claimId, onConfirm }: { target: PaymentTarget; claimId: string | null; onConfirm: () => Promise<void> }) {
  const { t, c } = useLook(), { state, once, due, says, coachSees } = useUpiPay(target, claimId);
  if (!coachSees) return null;
  return <Card><Stack>
    {due <= 0 ? <Quiet>{t('feerecords.nothing-due')}</Quiet> : !target.vpa && <Quiet>{t('feerecords.add-upi')}</Quiet>}
    {says && <Status title={t('feerecords.parent-says-paid')} />}
    {says && state !== 'done' && <><CardTitle>{t('feerecords.check-your-bank')}</CardTitle><Quiet>{t('feerecords.confirm-only')}</Quiet><Btn kind="main" title={t('feerecords.confirm-receipt')} disabled={state === 'saving'} onPress={() => { void once(onConfirm); }} /></>}
    {state === 'done' && <T accessibilityLiveRegion="polite" size={13} weight={700} color={c.good}>{t('feerecords.receipt-recorded')}</T>}
    {state === 'failed' && <View accessibilityLiveRegion="polite"><ErrorText size={13} message={t('feerecords.not-saved')} /></View>}
  </Stack></Card>;
}
