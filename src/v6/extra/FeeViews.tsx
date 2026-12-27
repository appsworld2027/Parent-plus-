// The pages of the fee records: the list, monthly invoices, one invoice with its receipts and corrections, a fee received, the fee plan and reconciliation.
// V6 draws none of it, so it uses V6's parts and keeps its earlier words. Looks only.
import React from 'react';
import { View } from 'react-native';
import type { FeeRecords as Records, FeeRecordsProps } from '../../fees/FeesScreen';
import { invoiceDueDate, nextMonth, operationSummary } from '../../fees/model';
import { canReceipt, receiptDate, receiptNumber } from '../../fees/receipt';
import { chipLabel, feeFilters, invoiceChip, invoiceTitle, methodLabel, monthChips, monthLong, rowSubtitle } from '../../fees/v3';
import { formatFee } from '../../roster/model';
import { Btn, ErrorText, T } from '../../ui/v6/kit';
import { v6Date, v6Days, v6Moment } from '../../ui/v6/dates';
import { useLook, type Look } from '../../ui/v6/look';
import { Banner, Between, Card, ProgressBar, Quiet, Title } from '../../ui/v6/parts';
import { Ask } from '../../ui/v6/Sheet';
import { ErrorCard, Loading } from '../../ui/v6/states';
import { MoneyCards, PlanCards, Reconcile } from './FeeMoney';
import { Choice, Choices, Field, PersonRow, Stack, Status, Warning } from './feeParts';
import { CardTitle } from './parts';

type P = { fee: Records; academy: FeeRecordsProps['academy']; owner: string };
export function feeTitle({ view, invoice }: Records, t: Look['t']): { title: string; sub?: string } {
  switch (view) {
    case 'create': return { title: t('feerecords.monthly-invoices'), sub: t('feerecords.one-per-enrolment') };
    case 'detail': return { title: invoice ? invoiceTitle(invoice) : t('feerecords.fee-details') };
    case 'collect': return { title: t('feerecords.record-fee-received') };
    case 'plan': return { title: t('feerecords.fee-plan') };
    case 'recon': return { title: t('feerecords.reconciliation') };
    default: return { title: t('fees.fees') };
  }
}
/** What the page is about, whole: V6.5's title bar has one line, and these sentences are longer (V6.5 CHG-28). */
function aboutPage({ view, invoice }: Records, t: Look['t']): string {
  if (view === 'detail') return invoice ? t('feerecords.fixed-line', { batch: invoice.batch_name, amount: formatFee(invoice.amount_paise), day: v6Date(invoice.due_on, { year: false }) }) : '';
  return view === 'plan' ? t('feerecords.plan-line') : ['create', 'collect', 'recon'].includes(view) ? '' : t('feerecords.outside-the-app');
}
export function FeeViews(p: P) {
  const { t } = useLook(), { fee, academy } = p, { view } = fee, toList = () => fee.setView('list'), about = aboutPage(fee, t);
  return <>
    {!!about && <Quiet style={{ marginTop: 6, marginBottom: 8 }}>{about}</Quiet>}
    {fee.loading && <View accessible accessibilityLabel={t('feerecords.loading-fees')}><Loading /></View>}
    <Unfinished {...p} />
    {view === 'list' ? <List {...p} />
      : view === 'plan' ? <><PlanCards academy={academy.id} context={fee.context} failed={fee.listFailed} onRetry={() => { void fee.reload(fee.filterMonth); }} today={fee.today} onChanged={() => { void fee.reload(fee.filterMonth); }} /><ToFees onPress={toList} /></>
      : view === 'recon' ? <><Reconcile academy={academy.id} month={fee.filterMonth} onOpenInvoice={id => { void fee.openInvoice(id); }} /><ToFees onPress={toList} /></>
      : view === 'create' ? <Monthly {...p} /> : view === 'collect' && fee.collectTarget ? <Collect {...p} /> : <Detail {...p} />}
    <Questions {...p} />
  </>;
}
function ToFees({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) { const { t } = useLook(); return <Btn title={t('feerecords.back-to-fees')} disabled={disabled} onPress={onPress} style={{ marginTop: 12 }} />; }

/** A save the database has not answered yet comes first on every page: nothing else is saved until it is settled. */
function Unfinished({ fee }: P) {
  const { t } = useLook(), { pending } = fee;
  return <>
    {fee.storageBlocked && <Btn title={t('feerecords.retry-reading')} disabled={fee.busy} onPress={() => { void fee.readPending(); }} style={{ marginTop: 8 }} />}
    {pending && <View testID="fee-pending"><Card next><Stack>
      <Title>{t('feerecords.resolve-pending')}</Title><Quiet>{operationSummary(pending.operation, t)}</Quiet>
      {'amount' in pending.operation && <Title>{formatFee(pending.operation.amount)}</Title>}
      <Quiet>{t(fee.pendingDurable ? 'feerecords.pending-kept' : 'feerecords.pending-in-memory')}</Quiet>
      <Btn kind="main" title={t('feerecords.retry-pending')} disabled={fee.busy || fee.storageBlocked} onPress={() => { void fee.run(pending); }} />
    </Stack></Card></View>}
  </>;
}
function Questions({ fee, academy, owner }: P) {
  const { t } = useLook(), { confirmation: q, bulk } = fee, money = q?.kind === 'payment' || q?.kind === 'collection', yes = fee.busy ? t('auth.please-wait') : t('feerecords.confirm-save'), no = t('feerecords.keep-editing');
  const about = q ? [`${operationSummary(q, t)}. ${'amount' in q ? t('feerecords.ask-amount', { amount: formatFee(q.amount) }) : t('feerecords.ask-reason', { reason: q.reason })}`, t(q.kind === 'invoice' ? 'feerecords.ask-fixed' : money ? 'feerecords.ask-received' : 'feerecords.ask-records-only')].join('\n') : '';
  const all = bulk ? [t(bulk.rows.length === 1 ? 'feerecords.bulk-one' : 'feerecords.bulk-many', { count: bulk.rows.length, month: monthLong(bulk.month), total: formatFee(bulk.total) }), bulk.month !== fee.filterMonth ? t('feerecords.bulk-other-month', { month: monthLong(fee.filterMonth) }) : ''].filter(Boolean).join(' ') : '';
  return <>
    {/* A question leaves the page as soon as it is answered: fading away, it can take the keyboard back from the heading (QA-DEF-2210; seen by another lane, not here). */}
    {!!q && <Ask visible title={t(money ? 'feerecords.ask-payment-title' : q?.kind === 'invoice' ? 'feerecords.ask-invoice-title' : 'feerecords.ask-correction-title')} message={about} yes={yes} no={no} busy={fee.busy}
      onNo={() => fee.setConfirmation(null)} onYes={() => { if (q) void fee.run({ version: 1, owner, academy: academy.id, operation: q }); }} />}
    {!!bulk && <Ask visible title={t('feerecords.bulk-title')} message={all} yes={yes} no={no} busy={fee.busy} onNo={() => fee.setBulk(null)} onYes={() => { if (bulk) void fee.runBulk(bulk); }} />}
    {fee.discard && <Ask visible title={t('feerecords.discard-title')} message={t('feerecords.discard-message')} yes={t('feerecords.discard-yes')} no={no} onNo={() => fee.setDiscard(false)} onYes={fee.closeForm} />}
  </>;
}

function List({ fee }: P) {
  const { t } = useLook(), { list, headline, rows, unbilled, busy, disabled, today } = fee;
  return <>
    <Choices>{monthChips(today).map(m => <Choice key={m.month} title={m.label} on={fee.filterMonth === m.month} disabled={disabled} onPress={() => fee.chooseMonth(m.month)} />)}</Choices>
    {list && <Card top={5}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', columnGap: 8, flexWrap: 'wrap' }}><T testID="fee-collected" size={24} weight={700} track={-0.02}>{formatFee(headline.collected)}</T><View testID="fee-total"><Quiet>{t('feerecords.of-total', { amount: formatFee(headline.total) })}</Quiet></View></View>
      <View testID="fee-progress"><ProgressBar share={headline.percent / 100} label={t('feerecords.progress')} /></View>
      <View testID="fee-due-overdue"><Quiet>{t('feerecords.due-overdue', { due: formatFee(headline.due), overdue: formatFee(headline.overdue) })}</Quiet></View>
      <Btn title={t('feerecords.review-overdue')} disabled={busy} onPress={() => fee.setFeeFilter('Overdue')} style={{ marginTop: 12 }} />
    </Card>}
    {fee.listFailed ? <ErrorCard part onRetry={() => { void fee.reload(fee.filterMonth); }} /> : <View style={{ marginTop: 6 }}><Choices>{feeFilters(t).map(f => <Choice key={f.key} title={f.label} on={fee.feeFilter === f.key} disabled={busy} onPress={() => fee.setFeeFilter(f.key)} />)}</Choices></View>}
    {list && <Card top={5}>
      {!rows.length && <Quiet>{t('feerecords.no-invoices')}</Quiet>}
      {rows.map((r, i) => <PersonRow key={r.id} last={i === rows.length - 1} name={r.student_name} sub={rowSubtitle(r, t)} paid={invoiceChip(r, today) === 'Paid' && !fee.disputes.has(r.id)} status={fee.disputes.has(r.id) && !r.voided_at ? t('feerecords.disputed') : chipLabel(invoiceChip(r, today), t)}
        label={t('feerecords.open-invoice', { name: r.student_name })} disabled={busy} onPress={() => { void fee.openInvoice(r.id); }} />)}
      {list.more && <Btn title={t('feerecords.load-more')} disabled={fee.loading || busy} onPress={() => { void fee.more(); }} style={{ marginTop: 10 }} />}
    </Card>}
    {!!fee.overview && unbilled.length > 0 && <Card>
      <CardTitle>{t('feerecords.not-invoiced')}</CardTitle><Quiet size={12} style={{ marginTop: 4 }}>{t('feerecords.not-invoiced-line')}</Quiet>
      {unbilled.map((r, i) => <PersonRow testID="fee-unbilled-row" key={r.enrolment} last={i === unbilled.length - 1} name={r.student} sub={`${r.batch} · ${fee.filterMonth} · ${formatFee(r.expected)}`} status={t('feerecords.due')}
        label={t('feerecords.record-fee-for', { name: r.student })} disabled={disabled} onPress={() => fee.startCollect(r)} />)}
    </Card>}
    <Stack style={{ marginTop: 14 }}>
      <Btn kind="main" title={t('feerecords.create-monthly')} disabled={disabled || !list} onPress={fee.startCreate} />
      <Btn title={t('feerecords.fee-plan')} disabled={busy} onPress={() => fee.setView('plan')} />
      <Btn title={t('feerecords.reconciliation')} disabled={busy} onPress={() => fee.setView('recon')} />
      <Btn title={t('feerecords.refresh')} disabled={fee.loading || busy} onPress={() => { void fee.reload(fee.filterMonth); }} />
    </Stack>
  </>;
}
function Monthly({ fee }: P) {
  const { t } = useLook(), { billable, invMonth, disabled } = fee;
  return <>
    <Choices>{monthChips(nextMonth(fee.today.slice(0, 7))).map(m => <Choice key={m.month} title={m.label} on={invMonth === m.month} disabled={disabled} onPress={() => fee.chooseInvMonth(m.month)} />)}</Choices>
    <View testID="monthly-month" style={{ marginTop: 6 }}><Title>{t('feerecords.invoices-for', { month: monthLong(invMonth) })}</Title></View>
    {fee.monthFailed ? <ErrorCard part onRetry={fee.retryMonth} /> : <Card><Stack>
      {!billable ? <Quiet>{t('feerecords.loading-month')}</Quiet> : <>
        <View testID="monthly-summary"><Title>{t(billable.rows.length === 1 ? 'feerecords.one-invoice' : 'feerecords.count-invoices', { count: billable.rows.length, total: formatFee(billable.total) })}</Title></View>
        <Quiet>{billable.rows.slice(0, 40).map(r => `${r.student} (${r.batch}) ${formatFee(r.amount)}`).join(', ') || t('feerecords.everyone-invoiced')}</Quiet>
        {billable.rows.length > 40 && <Quiet size={12}>{t('feerecords.first-forty', { count: billable.rows.length })}</Quiet>}
        {billable.rows.length > 0 && <Btn kind="main" title={t('feerecords.create-these')} disabled={disabled} onPress={() => fee.setBulk({ month: invMonth, rows: billable.rows, total: billable.total })} />}
      </>}
      <Quiet size={12}>{t('feerecords.monthly-note', { date: v6Date(invoiceDueDate(invMonth, fee.today), { year: false, weekday: false }) })}</Quiet>
    </Stack></Card>}
    <ToFees disabled={fee.busy} onPress={fee.back} />
  </>;
}

/** Amount, date, how and reference: the same four fields for a receipt and for a fee without an invoice. */
const wrongIn = (fee: Records, field: NonNullable<Records['mistake']>['field']) => (fee.mistake?.field === field ? fee.mistake.message : null);
function ReceivedFields({ fee }: { fee: Records }) {
  const { t, c } = useLook(), { disabled } = fee;
  return <>
    <Field label={t('feerecords.amount-received')} money max={13} value={fee.amount} disabled={disabled} onChange={fee.setAmount} wrong={wrongIn(fee, 'amount')} />
    <Field label={t('feerecords.received-date')} max={10} value={fee.date} disabled={disabled} onChange={fee.setDate} wrong={wrongIn(fee, 'date')} />
    <View><T nativeID="fee-method-label" size={13} color={c.muted}>{t('feerecords.received-via')}</T>
      <Choices accessibilityRole="radiogroup" aria-labelledby="fee-method-label">{(['cash', 'bank', 'upi', 'other'] as const).map(m => <Choice key={m} role="radio" title={m.toUpperCase()} on={fee.method === m} disabled={disabled} onPress={() => fee.setMethod(m)} />)}</Choices></View>
    <Field label={t('feerecords.receipt-reference')} max={120} value={fee.reference} disabled={disabled} onChange={fee.setReference} wrong={wrongIn(fee, 'reference')} />
  </>;
}
function Collect({ fee }: P) {
  const { t } = useLook(), who = fee.collectTarget!;
  return <Card><Stack>
    <View><Title>{who.student}</Title><Quiet>{`${who.batch} · ${fee.filterMonth}`}</Quiet></View>
    <Title>{t('feerecords.pending-amount', { amount: formatFee(who.pending) })}</Title>
    <ReceivedFields fee={fee} />
    <Quiet>{t('feerecords.collect-note')}</Quiet>
    <Btn kind="main" title={t('feerecords.review-fee')} disabled={fee.disabled} onPress={fee.review} />
    <Btn title={t('feerecords.back-to-fees')} disabled={fee.busy} onPress={fee.back} />
  </Stack></Card>;
}

function Detail({ fee, academy, owner }: P) {
  const { t } = useLook(), { invoice, detail, form, busy, disabled } = fee;
  if (!invoice || !detail) return <ToFees disabled={busy} onPress={fee.back} />;
  const day = (iso: string) => v6Moment(iso, academy.timezone), credit = invoice.credit_paise ?? 0;
  const parts = [t('feerecords.part-invoice', { amount: formatFee(invoice.amount_paise) }), t('feerecords.part-received', { amount: formatFee(invoice.paid_paise) }), credit > 0 ? t('feerecords.part-credit', { amount: formatFee(credit) }) : '', t('feerecords.balance', { amount: formatFee(invoice.balance_paise) })].filter(Boolean).join(' · ');
  return <>
    <Card><Stack>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}><Status title={chipLabel(invoiceChip(invoice, fee.today), t)} paid={invoiceChip(invoice, fee.today) === 'Paid'} /><Status title={t('feerecords.balance', { amount: formatFee(invoice.balance_paise) })} />{fee.disputes.has(invoice.id) && <Status title={t('feerecords.dispute-open')} />}</View>
      {!!invoice.voided_at && <View><Title>{t('feerecords.voided-invoice')}</Title><Quiet>{t('feerecords.voided-line', { when: day(invoice.voided_at), reason: invoice.void_reason ?? '' })}</Quiet></View>}
      {fee.canRemind && <Btn title={t('feerecords.remind-parent')} onPress={() => { void fee.remindParent(invoice); }} />}
      {fee.canRemind && <Btn title={t('feerecords.add-follow-up')} onPress={fee.followUp} />}
      {!!fee.receiptNote && !fee.receiptOpen && <Quiet size={12}>{fee.receiptNote}</Quiet>}
      {/* V2-20: the numbers always add up on screen: invoice = received + credit + balance (a voided invoice owes nothing). */}
      <View testID="fee-breakdown"><Quiet size={12}>{t('feerecords.breakdown', { parts })}</Quiet></View>
      {invoice.test_paise > 0 && <Quiet>{t('feerecords.test-records', { amount: formatFee(invoice.test_paise) })}</Quiet>}
      {invoice.excess_paise > 0 && <Warning>{t('feerecords.excess', { amount: formatFee(invoice.excess_paise) })}</Warning>}
      <Quiet size={12}>{t(invoice.created_by === owner ? 'feerecords.created-by-you' : 'feerecords.created-by-other', { when: day(invoice.created_at) })}</Quiet>
      {form === 'payment' ? <>
        <CardTitle>{t('feerecords.record-a-receipt')}</CardTitle><ReceivedFields fee={fee} /><Quiet>{t('feerecords.only-received')}</Quiet>
        <Btn kind="main" title={t('feerecords.save-receipt')} disabled={disabled} onPress={fee.saveReceipt} />
        <Btn title={t('feerecords.review-payment')} disabled={disabled} onPress={fee.review} />
      </> : form === 'reverse' ? <>
        <CardTitle>{t('feerecords.reverse-receipt')}</CardTitle>
        <Quiet>{t('feerecords.reversal-line', { amount: formatFee(detail.payments.find(e => e.id === fee.payment)?.amount_paise ?? 0) })}</Quiet><Quiet size={12}>{t('feerecords.record-correct')}</Quiet>
        <Field label={t('feerecords.reason-required')} max={500} value={fee.reason} disabled={disabled} onChange={fee.setReason} wrong={wrongIn(fee, 'reason')} />
        <Btn kind="main" title={t('feerecords.review-correction')} disabled={disabled} onPress={fee.review} />
      </> : <>
        {!invoice.voided_at && invoice.balance_paise > 0 && <Btn kind="main" title={t('feerecords.record-payment')} disabled={disabled} onPress={() => fee.beginForm('payment')} />}
        <Btn title={t('feerecords.refresh-invoice')} disabled={busy || fee.loading} onPress={() => { void fee.openInvoice(invoice.id); }} />
      </>}
      <Btn title={t(form ? 'feerecords.cancel-entry' : 'feerecords.back-to-fees')} disabled={busy} onPress={fee.back} />
    </Stack></Card>
    {!form && <Receipts fee={fee} academy={academy} owner={owner} />}
    {!form && !invoice.voided_at && <><MoneyCards academy={academy.id} invoiceId={invoice.id} balancePaise={invoice.balance_paise} onChanged={() => { void fee.openInvoice(invoice.id); }} /><Corrections fee={fee} academy={academy} owner={owner} /></>}
  </>;
}
function Receipts({ fee, academy, owner }: P) {
  const { t, c } = useLook(), { detail, invoice, disabled } = fee, day = (iso: string) => v6Moment(iso, academy.timezone);
  return <Card><CardTitle>{t('feerecords.receipts')}</CardTitle>
    {!detail!.payments.length && <Quiet style={{ marginTop: 6 }}>{t('feerecords.none-recorded')}</Quiet>}
    {detail!.payments.map((e, i) => <View key={e.id} testID="fee-receipt" style={{ gap: 10, paddingTop: 12, marginTop: i ? 14 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
      <View><Between><Title>{formatFee(e.amount_paise)}</Title>{!!e.reversal && <Status title={t('feerecords.reversed')} />}</Between>
        <Quiet>{[v6Days(receiptDate(e, academy.timezone)), methodLabel(e, t), e.mode === 'test' ? t('feerecords.test') : '', e.reversal ? t('feerecords.reversed-because', { reason: e.reversal.reason }) : ''].filter(Boolean).join(' · ')}</Quiet>
        {!!e.reference && <Quiet>{t('feerecords.reference', { reference: e.reference })}</Quiet>}
        <Quiet size={12}>{t(e.recorded_by === owner ? 'feerecords.recorded-by-you' : e.source === 'gateway' ? 'feerecords.recorded-by-service' : 'feerecords.recorded-legacy', { when: day(e.recorded_at) })}</Quiet></View>
      {canReceipt(e) && <Btn title={t(fee.receiptOpen === e.id ? 'feerecords.hide-receipt' : 'feerecords.view-receipt')} onPress={() => fee.toggleReceipt(e)} />}
      {fee.receiptOpen === e.id && canReceipt(e) && <Stack>
        <T selectable size={13} color={c.muted}>{fee.textOf(e)}</T>
        <Btn title={t('feerecords.share-receipt', { number: receiptNumber(e) })} disabled={fee.fromBefore} onPress={() => { void fee.shareReceipt(fee.textOf(e)); }} />
        {fee.receiptPhone ? <Btn title={t('feerecords.send-receipt')} disabled={fee.fromBefore} onPress={() => fee.sendReceipt(e)} /> : <Quiet size={12}>{t('feerecords.no-number')}</Quiet>}
        {!!fee.receiptNote && <Quiet size={12}>{fee.receiptNote}</Quiet>}
      </Stack>}
      {e.reversal ? <Warning>{t('feerecords.reversed-line', { when: day(e.reversal.reversed_at), reason: e.reversal.reason })}</Warning>
        : e.source === 'manual' && !invoice!.voided_at && <Btn title={t('feerecords.reverse')} disabled={disabled} onPress={() => fee.beginForm('reverse', e.id)} />}
    </View>)}
  </Card>;
}
function Corrections({ fee }: P) {
  const { t } = useLook(), { invoice, disabled, busy } = fee, open = fee.disputes.has(invoice!.id);
  return <Card><Stack>
    <CardTitle>{t('feerecords.corrections')}</CardTitle>
    <Field label={t('feerecords.reason-required')} max={500} value={fee.reason} disabled={disabled} onChange={fee.setReason} wrong={wrongIn(fee, 'reason')} />
    <Btn title={t('feerecords.void-invoice')} disabled={disabled} onPress={fee.reviewVoid} />
    {!!wrongIn(fee, 'void') && <ErrorText size={13} message={wrongIn(fee, 'void')!} />}
    {fee.disputeFailed ? <><View testID="fee-dispute-failed"><Banner top={0}>{t('feerecords.disputes-failed')}</Banner></View><Btn title={t('feerecords.retry-disputes')} disabled={busy} onPress={() => { void fee.retryDisputes(); }} /></>
      : fee.disputeAvailable ? <Btn title={t(open ? 'feerecords.resolve-dispute' : 'feerecords.open-dispute')} disabled={disabled} onPress={() => { void fee.changeDispute(invoice!.id, open ? 'Resolved' : 'Open'); }} />
      : <View testID="fee-dispute-unavailable"><Quiet size={12}>{t('feerecords.disputes-unavailable')}</Quiet></View>}
    {fee.detail!.payments.some(canReceipt) && <Btn title={t('feerecords.preview-receipt')} disabled={busy} onPress={fee.previewReceipt} />}
    <Quiet size={12}>{t('feerecords.correction-note')}</Quiet>
  </Stack></Card>;
}
