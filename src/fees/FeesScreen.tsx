import { prototypeWeight } from '../ui/prototypeTheme';
import { coachColors as c } from '../ui/coachTheme';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Linking, Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { whatsappLink, whatsappNumber } from '../outbound/familyWhatsapp';
import { supabase } from '../auth/client';
import { randomUUID } from 'expo-crypto';
import { localParts } from '../classes/model';
import { deviceStorage } from '../deviceStorage';
import { formatFee } from '../roster/model';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useFeedbackMessage } from '../ui/ActionFeedback';
import { reminder } from './reminder';
import { balanceAfter, canReceipt, forFamily, receiptDate, receiptNumber, receiptText } from './receipt';
import { invoiceDueDate, nextMonth, operationSummary, paymentAmount, receiptProblem, reverseReasonProblem, validDay } from './model';
import type { FeeContext, FeeDetail, FeeOperation, FeePayment, Invoice, PendingFee } from './model';
import { seen, useReturned } from '../v6/shell/seen';
import { createPendingFees } from './pending';
import { feeOverview, type StudentFee } from './summary';
import { Chip, FeeRow, ProgressBar, StatusPill } from './FeeV3';
import { FeePlanCard } from './FeePlanCard';
import { MoneyPanel } from './MoneyPanel';
import { FeePlanVersionCard, PaymentSettingsForm, ReconciliationCard } from './MoneyScreens';
import { addFeeFollowup, applyDueFeePlans, recordReminder } from './moneyService';
import { reminderChannel } from './money';
import { FEE_FILTERS, billableForMonth, filterFeeRows, invoiceChip, invoiceTitle, dayLabel, methodLabel, monthChips, monthHeadline, monthLong, recordedAtLabel, rowSubtitle, type FeeFilter } from './v3';
import { allMonthInvoices, executeFee, feeFailure, feeRejected, getInvoice, listInvoices, loadFeeContext, loadOpenDisputes, loadOverdueInvoices, setDispute } from './service';

const pendingFees = createPendingFees(deviceStorage);
function Button({ label, onPress, disabled = false, soft = false }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={[s.button, soft && s.soft, disabled && { opacity: 0.5 }]}><Text style={[s.buttonText, soft && s.softText]}>{label}</Text></Pressable>;
}
function Field({ label, value, onChange, disabled, money = false, max = 10 }: { label: string; value: string; onChange: (text: string) => void; disabled: boolean; money?: boolean; max?: number }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChange}
    editable={!disabled} maxLength={max} autoCorrect={false} autoCapitalize="none" keyboardType={money ? 'decimal-pad' : 'default'} style={s.input} /></View>;
}

// QA-DEF-2211: the payment method is a radio group; the selection is announced by aria-checked, not only as text.
type Method = 'cash' | 'bank' | 'upi' | 'other';
function MethodChips({ value, onChange, disabled }: { value: Method; onChange: (value: Method) => void; disabled: boolean }) {
  return <View accessibilityRole="radiogroup" aria-labelledby="fee-method-label" style={s.methods}>
    {(['cash', 'bank', 'upi', 'other'] as const).map(m => <Pressable key={m} accessibilityRole="radio" aria-checked={value === m} accessibilityState={{ checked: value === m, disabled }} disabled={disabled}
      onPress={() => onChange(m)} style={[s.button, value !== m && s.soft, disabled && { opacity: 0.5 }]}><Text style={[s.buttonText, value !== m && s.softText]}>{m.toUpperCase()}</Text></Pressable>)}
  </View>;
}
// initialFilter (QA-PC-006/008): "N fees overdue" on Today opens Fees with the Overdue filter already selected.
export type FeeRecordsProps = {
  academy: { id: string; timezone: string; name?: string }; owner: string; onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void; onViewChange: () => void; initialFilter?: FeeFilter; inPlace?: boolean;
};
export type FeeRecords = ReturnType<typeof useFeeRecords>;
// Every state, request, check and message of the fee records. Two drawings use it: FeesScreen below and the V6 look (src/v6/extra/FeeRecords.tsx).
// It stays in this file because only this file may build a WhatsApp link for fees (testing/v4/unit/privacy/channels.test.ts).
export function useFeeRecords({ academy, owner, onDirtyChange, onBusyChange, onViewChange, initialFilter = 'All', inPlace = false }: FeeRecordsProps) {
  const today = localParts(new Date().toISOString(), academy.timezone).date;
  const [filterMonth, setFilterMonth] = useState(today.slice(0, 7));
  const [context, setContext] = useState<FeeContext | null>(null);
  const [overdueInvoices, setOverdueInvoices] = useState<Invoice[]>([]);
  const [list, setList] = useState<Awaited<ReturnType<typeof listInvoices>> | null>(null);
  const [detail, setDetail] = useState<FeeDetail | null>(null);
  const [view, setView] = useState<'list' | 'create' | 'detail' | 'collect' | 'plan' | 'recon'>('list');
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false), [discard, setDiscard] = useState(false);
  const [invMonth, setInvMonth] = useState(nextMonth(today.slice(0, 7)).slice(0, 7));
  const [invExisting, setInvExisting] = useState<Invoice[] | null>(null);
  const [bulk, setBulk] = useState<{ month: string; rows: { id: string; student: string; batch: string; amount: number }[]; total: number } | null>(null);
  const [feeFilter, setFeeFilter] = useState<FeeFilter>(initialFilter);
  const [collectTarget, setCollectTarget] = useState<StudentFee | null>(null);
  /** The open record is what was read before the connection was lost: nothing about it goes to a parent. */
  const [fromBefore, setFromBefore] = useState(false);
  const [form, setForm] = useState<'payment' | 'reverse' | null>(null);
  const [disputes, setDisputes] = useState<Set<string>>(new Set()), [disputeAvailable, setDisputeAvailable] = useState(true), [disputeFailed, setDisputeFailed] = useState(false);
  const [amount, setAmount] = useState(''), [date, setDate] = useState(today);
  const [method, setMethod] = useState<'cash' | 'bank' | 'upi' | 'other'>('cash');
  const [receiptOpen, setReceiptOpen] = useState(''), [receiptNote, setReceiptNote] = useState(''), [receiptPhone, setReceiptPhone] = useState<string | null>(null);
  // Parent's WhatsApp number for the receipt (FR-10): first valid number on file; none means the button is not offered.
  async function phoneFor(enrolmentId: string): Promise<string | null> {
    try {
      const studentId = context?.enrolments.find(e => e.id === enrolmentId)?.student_id; if (!studentId || !supabase) return null;
      const r = await supabase.from('student_contacts').select('student_id,phone').eq('academy_id', academy.id).eq('student_id', studentId);
      if (r.error) return null;
      return ((r.data ?? []) as { phone: string | null }[]).find(c => c.phone && whatsappNumber(c.phone))?.phone ?? null;
    } catch { return null; }
  }
  async function remindParent(inv: Invoice) {
    const draft = reminder(academy.name ?? 'Your academy', inv, today); if (!draft) return;
    const phone = await phoneFor(inv.enrolment_id); const link = phone ? whatsappLink(phone, draft.text) : null;
    if (link) { setReceiptNote(''); void Linking.openURL(link); } else setReceiptNote('No parent phone number on file. Add one in Students to send a reminder.');
    if (link) try { await recordReminder(academy.id, inv.id, draft.level, reminderChannel(true), randomUUID()); } catch { /* the log is a record only; the reminder itself already went */ }
  }
  async function loadReceiptPhone(enrolmentId: string) {
    setReceiptPhone(null);
    try {
      const studentId = context?.enrolments.find(e => e.id === enrolmentId)?.student_id; if (!studentId || !supabase) return;
      const r = await supabase.from('student_contacts').select('student_id,phone').eq('academy_id', academy.id).eq('student_id', studentId);
      if (r.error) return;
      setReceiptPhone(((r.data ?? []) as { phone: string | null }[]).find(c => c.phone && whatsappNumber(c.phone))?.phone ?? null);
    } catch { /* No number means no WhatsApp button; sharing still works. */ }
  }
  const shareReceipt = async (message: string) => { try { await Share.share({ message }); setReceiptNote(''); } catch { setReceiptNote('Sharing is not available here. Copy the receipt text above or take a screenshot.'); } };
  const [reference, setReference] = useState(''), [reason, setReason] = useState(''), [payment, setPayment] = useState('');
  const [confirmation, setConfirmation] = useState<FeeOperation | null>(null);
  const [pending, setPending] = useState<PendingFee | null>(null), [storageBlocked, setStorageBlocked] = useState(true);
  const [pendingDurable, setPendingDurable] = useState(false);
  const [, say] = useFeedbackMessage('error', 'Fees need attention');
  // A mistake in the form. The V6 look (`inPlace`) shows it under its field, where it covers nothing; the earlier look shows it as a message.
  const [mistake, setMistake] = useState<{ field: 'amount' | 'date' | 'reference' | 'reason' | 'void'; message: string } | null>(null);
  const error = useCallback<typeof say>((message, options) => { setMistake(null); say(message, options); }, [say]);
  const wrong = (field: NonNullable<typeof mistake>['field'], message: string, options?: Parameters<typeof say>[1]) => { if (inPlace) setMistake({ field, message }); else error(message, options); };
  const [, notice] = useFeedbackMessage('success', 'Saved to your workspace');
  const alive = useRef(true), lock = useRef(false), version = useRef(0);
  // QA-DEF-2210: after "Confirm fee save" the dialog and its opener are gone; focus the screen heading so the next Tab continues here.
  const screen = useRef<React.ComponentRef<typeof View>>(null);
  const [focusTurn, setFocusTurn] = useState(0);
  useEffect(() => {
    if (!focusTurn || Platform.OS !== 'web') return;
    const node = (screen.current as unknown as HTMLElement | null)?.querySelector?.<HTMLElement>('[role="heading"]');
    node?.setAttribute('tabindex', '-1'); node?.focus();
  }, [focusTurn]);
  const disabled = busy || loading || storageBlocked || !!pending;
  const billable = context && invExisting ? billableForMonth(context, invExisting, invMonth) : null;
  const overview = context && list ? feeOverview(context,list.invoices,filterMonth,today) : null;
  const headline = monthHeadline(list?.invoices ?? [], today);
  const rows = filterFeeRows(feeFilter, list?.invoices ?? [], overdueInvoices, today);
  const unbilled = overview ? overview.rows.filter(row => !row.invoice && !row.voided && row.expected > 0) : [];

  const reload = useCallback(async (targetMonth: string) => {
    const generation = ++version.current;
    setLoading(true); setList(null);
    try {
      const [data, invoices, overdue, disputed] = await seen.read(`fees records ${academy.id} ${targetMonth} ${today}`, () => Promise.all([loadFeeContext(academy.id), allMonthInvoices(academy.id, targetMonth), loadOverdueInvoices(academy.id, today), loadOpenDisputes(academy.id).catch(() => ({ ids: [] as string[], available: true, failed: true as const }))]));
      if (alive.current && generation === version.current) { setDisputes(new Set(disputed.ids)); setDisputeAvailable(disputed.available); setDisputeFailed('failed' in disputed); setContext(data); setList({ invoices, more: false }); setOverdueInvoices(overdue); return true; }
    } catch (failure) { if (alive.current && generation === version.current) error(feeFailure(failure, 'Fees could not be loaded. Check your connection and retry.')); }
    finally { if (alive.current && generation === version.current) setLoading(false); }
    return false;
  }, [academy.id, error, today]);
  async function readPending() {
    setStorageBlocked(true);
    try {
      const saved = await pendingFees.read(owner, academy.id);
      if (alive.current) { setPending(saved); setPendingDurable(!!saved); setStorageBlocked(false); }
    } catch { error('The pending fee save on this device could not be read. New fee saves are paused to prevent duplicates. Retry reading it; if it continues, contact support.'); }
  }
  useEffect(() => {
    alive.current = true; void readPending(); void reload(filterMonth);
    return () => { alive.current = false; version.current++; };
  }, [academy.id, owner, reload]);
  const returned = useReturned();
  useEffect(() => { if (!returned) return; if (view === 'list') void reload(filterMonth); else if (view === 'detail' && detail && !form) void openInvoice(detail.invoice.id); }, [returned]); // eslint-disable-line react-hooks/exhaustive-deps -- once each time the connection is back; a form being filled in stays as it is
  // A memory-only recovery request still needs the unsaved-change guard. Merely
  // showing the pending panel does not prove device persistence succeeded.
  useEffect(() => {
    onDirtyChange((dirty && !pending) || (!!pending && !pendingDurable));
    return () => onDirtyChange(false);
  }, [dirty, pending, pendingDurable, onDirtyChange]);
  useEffect(() => { onBusyChange(busy); return () => onBusyChange(false); }, [busy, onBusyChange]);
  useEffect(onViewChange, [view, form, onViewChange]);

  async function openInvoice(id: string) {
    if (lock.current) return;
    lock.current = true; setBusy(true); error('');
    let fresh = false;
    try { const saved = await seen.read(`fees invoice ${academy.id} ${id}`, async () => { const read = await getInvoice(academy.id, id); fresh = true; return read; }); if (alive.current) { setFromBefore(!fresh); setDetail(saved); setView('detail'); setForm(null); setDirty(false); } }
    catch (failure) { error(feeFailure(failure, 'The invoice could not be loaded. Retry before recording a payment.')); }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  function back() {
    Keyboard.dismiss();
    if (dirty) { setDiscard(true); return; }
    closeForm();
  }
  function closeForm() {
    setMistake(null);
    setDiscard(false); setDirty(false);
    if (form) setForm(null); else { setDetail(null); setView('list'); void reload(filterMonth); }
  }
  function review() {
    error(''); Keyboard.dismiss();
    if (view === 'collect' && collectTarget) {
      const paise=paymentAmount(amount,collectTarget.pending);
      if(paise===null || !validDay(date) || date>today){wrong(paise===null?'amount':'date','Enter a positive amount within the pending fee and a valid received date.');return;}
      setConfirmation({kind:'collection',id:randomUUID(),enrolment:collectTarget.enrolment,month:`${filterMonth}-01`,invoice:collectTarget.invoice?.id??null,
        fee:collectTarget.expected,amount:paise,date,method,reference:reference.trim()});
    } else if (detail && form === 'payment') {
      const operation = receiptOperation();
      if (operation) setConfirmation(operation);
    } else if (detail && form === 'reverse') {
      const problem = reverseReasonProblem(reason);
      if (problem) { wrong('reason', problem, { title: '' }); return; }
      setConfirmation({ kind: 'reverse', id: randomUUID(), invoice: detail.invoice.id, payment, reason: reason.trim() });
    }
  }
  // Prototype v4 receipt form: the same checked, idempotent payment request, used by Review (with confirm) and Save receipt (direct).
  function receiptOperation(): FeeOperation | null {
    if (!detail) return null;
    const problem = receiptProblem(amount, date, detail.invoice.balance_paise, today) ?? (reference.length > 120 ? 'Keep the receipt reference to 120 characters or fewer.' : null);
    if (problem) { wrong(paymentAmount(amount, detail.invoice.balance_paise) === null ? 'amount' : !validDay(date) || date > today ? 'date' : 'reference', problem, { title: '' }); return null; }
    return { kind: 'payment', id: randomUUID(), invoice: detail.invoice.id, amount: paymentAmount(amount, detail.invoice.balance_paise) as number, date, method, reference: reference.trim() };
  }
  function saveReceipt() {
    error(''); Keyboard.dismiss();
    const operation = receiptOperation();
    if (operation) void run({ version: 1, owner, academy: academy.id, operation }, 'Receipt saved.');
  }
  // Persist the complete immutable request before sending it. An uncertain
  // response freezes this request across navigation/restart until an exact retry
  // confirms it. New amounts never reuse its idempotency ID.
  async function run(snapshot: PendingFee, saved_message?: string) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setConfirmation(null); error(''); notice(''); setPending(snapshot);
    setPendingDurable(pendingDurable && JSON.stringify(pending) === JSON.stringify(snapshot));
    let sent = false, saved = false;
    try {
      await pendingFees.save(snapshot);
      if (alive.current) setPendingDurable(true);
      sent = true;
      const id = await executeFee(academy.id, snapshot.operation);
      saved = true;
      await pendingFees.clear(snapshot);
      if (!alive.current) return;
      setPending(null); setPendingDurable(false); setDirty(false); setForm(null); setDetail(null);
      const o = snapshot.operation;
      notice(saved_message ?? (o.kind === 'invoice' ? 'Invoice created. Its amount is fixed. No payment request was sent.'
        : (o.kind === 'payment' || o.kind === 'collection') ? 'Manual payment recorded. This app did not move money or verify a gateway payment.'
        : o.kind === 'reverse' ? 'Manual record reversed. The original entry and correction remain in history. No refund was made.'
        : 'Invoice voided. Its original details and reason remain in history.'));
      setView('detail'); setFocusTurn(n => n + 1);
      try { const result = await getInvoice(academy.id, id); if (alive.current) { setFromBefore(false); setDetail(result); } }
      catch (failure) { error(feeFailure(failure, 'The save is confirmed, but the updated invoice could not be loaded. Go back and refresh.')); }
    } catch (failure) {
      if (sent && !saved && feeRejected(failure)) {
        try { await pendingFees.clear(snapshot); if (alive.current) { setPending(null); setPendingDurable(false); } }
        catch { error('The request was rejected, but its device record could not be cleared. Retry the pending save to resolve it safely.'); return; }
        error(feeFailure(failure, 'The save was rejected. Your form is retained. Refresh and review the saved records.'));
      } else error(saved ? 'The save succeeded, but its device record could not be cleared. Retry this same pending save to finish safely.'
        : !sent ? 'The fee request could not be saved safely on this device. No request was sent. Keep this screen open and retry the pending save.'
        : feeFailure(failure, 'The save could not be confirmed. Retry the pending fee save; it uses the same request to prevent duplicates.'));
    } finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  // One saved request per invoice, each stored on this device before it is sent. Stops at the first failure; an uncertain
  // one stays as the pending save so the exact request can be retried without a duplicate.
  async function runBulk(plan: NonNullable<typeof bulk>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setBulk(null); error(''); notice('');
    let made = 0;
    try {
      let rows = plan.rows;
      // A fee change that has reached its start day takes effect first; the amounts are then read again so billing never uses a stale fee.
      try { await applyDueFeePlans(academy.id); const fresh = await loadFeeContext(academy.id); setContext(fresh); if (invExisting) rows = billableForMonth(fresh, invExisting, plan.month).rows; } catch { /* billing continues; the server rejects a stale amount instead of billing it */ }
      for (const row of rows) {
        const snapshot: PendingFee = { version: 1, owner, academy: academy.id, operation: { kind: 'invoice', id: randomUUID(), enrolment: row.id, month: `${plan.month}-01`, due: invoiceDueDate(plan.month, today), amount: row.amount } };
        try { await pendingFees.save(snapshot); } catch { error(`${made} of ${rows.length} invoices created. The next request could not be saved safely on this device, so nothing more was sent. Retry.`); return; }
        setPending(snapshot); setPendingDurable(true);
        try { await executeFee(academy.id, snapshot.operation); }
        catch (failure) {
          if (feeRejected(failure)) {
            try { await pendingFees.clear(snapshot); setPending(null); setPendingDurable(false); } catch { error('The request was rejected, but its device record could not be cleared. Retry the pending save to resolve it safely.'); return; }
            if ((failure as { code?: string } | null)?.code === '23505') continue; // already invoiced on another device
            error(`${made} of ${rows.length} invoices created. ${feeFailure(failure, 'The save was rejected. Refresh and review the saved records.')}`); return;
          }
          error(`${made} of ${rows.length} invoices created. The save could not be confirmed. Retry the pending fee save; it uses the same request to prevent duplicates.`); return;
        }
        try { await pendingFees.clear(snapshot); } catch { error('The save succeeded, but its device record could not be cleared. Retry this same pending save to finish safely.'); return; }
        setPending(null); setPendingDurable(false); made++;
      }
      if (!alive.current) return;
      notice(made === 1 ? 'Invoice created. Its amount is fixed. No payment request was sent.' : `${made} invoices created. Their amounts are fixed. No payment request was sent.`);
      setFilterMonth(plan.month); setFeeFilter('All'); setView('list'); setDirty(false); setFocusTurn(n => n + 1);
      await reload(plan.month);
    } finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  useEffect(() => {
    if (view !== 'create') return;
    let live = true;
    allMonthInvoices(academy.id, invMonth).then(rows => { if (live) setInvExisting(rows); }).catch(failure => { if (live) error(feeFailure(failure, 'Invoices for this month could not be loaded. Go back and retry.')); });
    return () => { live = false; };
  }, [view, invMonth, academy.id]);
  async function retryDisputes() {
    try { const d = await loadOpenDisputes(academy.id); if (alive.current) { setDisputes(new Set(d.ids)); setDisputeAvailable(d.available); setDisputeFailed(false); } }
    catch { if (alive.current) { setDisputeFailed(true); error('Disputes could not be loaded. Retry.'); } }
  }
  function reviewVoid() {
    error(''); Keyboard.dismiss();
    if (!detail) return;
    if (detail.payments.some(p => !p.reversal)) { wrong('void', 'Reverse every receipt before voiding.'); return; }
    if (!reason.trim() || reason.length > 500) { wrong('reason', 'A reason is required, up to 500 characters.'); return; }
    setConfirmation({ kind: 'void', id: randomUUID(), invoice: detail.invoice.id, reason: reason.trim() });
  }
  async function changeDispute(id: string, next: 'Open' | 'Resolved') {
    if (lock.current) return;
    error(''); notice('');
    if (!reason.trim() || reason.length > 500) { wrong('reason', 'A reason is required, up to 500 characters.'); return; }
    lock.current = true; setBusy(true);
    try {
      await setDispute(academy.id, id, next, reason.trim());
      if (alive.current) { setDisputes(prev => { const n = new Set(prev); if (next === 'Open') n.add(id); else n.delete(id); return n; }); setReason(''); setDirty(false); notice(next === 'Open' ? 'Dispute opened. Nothing was sent to the family.' : 'Dispute resolved.'); }
    } catch (failure) { error(feeFailure(failure, 'The dispute could not be saved. Your reason is kept. Retry.')); }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  function beginForm(next: 'payment' | 'reverse', target = '') {
    setForm(next); setPayment(target); setReason(''); setAmount(''); setDate(today); setMethod('cash'); setReference(''); setDirty(false); error(''); notice('');
  }
  async function more() {
    if (!list || lock.current) return;
    lock.current = true; setBusy(true);
    try {
      const result = await listInvoices(academy.id, filterMonth, list.invoices.at(-1));
      if (alive.current) setList({ invoices: [...list.invoices, ...result.invoices.filter(row => !list.invoices.some(old => old.id === row.id))], more: result.more });
    } catch (failure) { error(feeFailure(failure, 'More invoices could not be loaded. Retry.')); }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  const invoice = detail?.invoice;
  const clearMessages = () => { error(''); notice(''); };
  const touch = <T,>(set: (value: T) => void) => (value: T) => { set(value); setDirty(true); setMistake(null); };
  const chooseMonth = (month: string) => { setFilterMonth(month); void reload(month); };
  const chooseInvMonth = (month: string) => { if (month !== invMonth) { setInvMonth(month); setInvExisting(null); } };
  function startCreate() { setView('create'); setInvMonth(nextMonth(today.slice(0, 7)).slice(0, 7)); setInvExisting(null); setDirty(false); clearMessages(); }
  function startCollect(row: StudentFee) { setCollectTarget(row); setView('collect'); setAmount(''); setDate(today); setMethod('cash'); setReference(''); setDirty(false); clearMessages(); }
  const textOf = (entry: FeePayment) => receiptText(academy.name ?? 'Your academy', forFamily(invoice!, context?.students), entry, academy.timezone, balanceAfter(invoice!, detail!.payments, entry));
  function toggleReceipt(entry: FeePayment) { const open = receiptOpen === entry.id; setReceiptOpen(open ? '' : entry.id); setReceiptNote(''); if (!open) void loadReceiptPhone(invoice!.enrolment_id); }
  function sendReceipt(entry: FeePayment) { const link = whatsappLink(receiptPhone!, textOf(entry)); if (link) void Linking.openURL(link); }
  function previewReceipt() { const latest = detail!.payments.find(canReceipt)!; setReceiptOpen(latest.id); setReceiptNote(''); void loadReceiptPhone(invoice!.enrolment_id); }
  function followUp() { void addFeeFollowup(academy.id, invoice!.id, null).then(() => setReceiptNote('Added to your follow-ups.'), () => setReceiptNote('Not added. Try again.')); }
  const canRemind = !!invoice && !fromBefore && !!reminder('', invoice, today);
  return {
    mistake, screen, today, view, setView, form, invoice, detail, context, list, overview, headline, rows, unbilled, billable, disputes, disputeAvailable, disputeFailed,
    loading, busy, disabled, storageBlocked, pending, pendingDurable, readPending, run, runBulk, confirmation, setConfirmation, bulk, setBulk, discard, setDiscard, closeForm, back,
    filterMonth, chooseMonth, feeFilter, setFeeFilter, reload, more, openInvoice, startCreate, invMonth, chooseInvMonth, startCollect, collectTarget,
    amount, setAmount: touch(setAmount), date, setDate: touch(setDate), method, setMethod: touch(setMethod), reference, setReference: touch(setReference), reason, setReason: touch(setReason), payment,
    review, saveReceipt, beginForm, reviewVoid, changeDispute, retryDisputes, canRemind, remindParent, followUp, fromBefore,
    receiptOpen, receiptNote, receiptPhone, toggleReceipt, textOf, shareReceipt, sendReceipt, previewReceipt,
  };
}
export function FeesScreen(props: FeeRecordsProps) {
  const { academy, owner } = props;
  const { screen, today, view, setView, form, invoice, detail, context, list, overview, headline, rows, unbilled, billable, disputes, disputeAvailable, disputeFailed,
    loading, busy, disabled, storageBlocked, pending, pendingDurable, readPending, run, runBulk, confirmation, setConfirmation, bulk, setBulk, discard, setDiscard, closeForm, back,
    filterMonth, chooseMonth, feeFilter, setFeeFilter, reload, more, openInvoice, startCreate, invMonth, chooseInvMonth, startCollect, collectTarget,
    amount, setAmount, date, setDate, method, setMethod, reference, setReference, reason, setReason, payment,
    review, saveReceipt, beginForm, reviewVoid, changeDispute, retryDisputes, canRemind, remindParent, followUp, fromBefore,
    receiptOpen, receiptNote, receiptPhone, toggleReceipt, textOf, shareReceipt, sendReceipt, previewReceipt } = useFeeRecords(props);
  return <View ref={screen} style={s.root}>
    <Text accessibilityRole="header" style={s.heading}>{view === 'create' ? 'Monthly invoices' : view === 'detail' ? (invoice ? invoiceTitle(invoice) : 'Fee details') : view === 'collect' ? 'Record fee received' : view === 'plan' ? 'Fee plan' : view === 'recon' ? 'Reconciliation' : 'Fees'}</Text>
    {(view === 'list' || view === 'plan' || view === 'create' || (view === 'detail' && !!invoice)) && <Text style={s.body}>{view === 'create' ? 'One per enrolment per month.' : view === 'detail' && invoice ? `${invoice.batch_name} · amount fixed at ${formatFee(invoice.amount_paise)} · due ${dayLabel(invoice.due_on)}` : view === 'plan' ? 'Set how families pay you and when a new fee starts. The helper at the bottom saves nothing.' : 'A record of money received outside the app. Coach Plus takes no payment.'}</Text>}
    {loading && <ActivityIndicator accessibilityLabel="Loading fees" color={c.sky} />}
    {storageBlocked && <Button label="Retry reading pending fee save" disabled={busy} soft onPress={() => { void readPending(); }} />}
    {pending && <View style={s.pending}>
      <Text style={s.title}>Resolve pending fee save</Text><Text style={s.body}>{operationSummary(pending.operation)}</Text>
      {'amount' in pending.operation && <Text style={s.title}>{formatFee(pending.operation.amount)}</Text>}
      <Text style={s.body}>{pendingDurable
        ? 'Retry this exact request before adding another. It may already be saved. This recovery record is retained on this device, including after sign-out, for this account only.'
        : 'This request is only in memory until device storage succeeds. Keep this screen open and retry; closing or reloading can lose these entries.'}</Text>
      <Button label="Retry pending fee save" disabled={busy || storageBlocked} onPress={() => { void run(pending); }} />
    </View>}
    <ConfirmDialog visible={!!confirmation} title={(confirmation?.kind === 'payment' || confirmation?.kind === 'collection') ? 'Record this manual payment?' : confirmation?.kind === 'invoice' ? 'Create this invoice?' : 'Confirm this correction?'}
      message={confirmation ? `${operationSummary(confirmation)}.${'amount' in confirmation ? ` Amount: ${formatFee(confirmation.amount)}.` : ` Reason: ${'reason' in confirmation ? confirmation.reason : ''}`}
${confirmation.kind === 'invoice' ? 'The amount is fixed once created.' : (confirmation.kind === 'payment' || confirmation.kind === 'collection') ? 'Confirm you received this money outside the app. This is a manual record.' : 'This changes records only. No money is moved and no refund is made.'}` : ''}
      confirmLabel="Confirm fee save" cancelLabel="Keep editing" busy={busy} onCancel={() => setConfirmation(null)}
      onConfirm={() => { if (confirmation) void run({ version: 1, owner, academy: academy.id, operation: confirmation }); }} />
    <ConfirmDialog visible={!!bulk} title="Create these invoices?" message={bulk ? `${bulk.rows.length} invoice${bulk.rows.length === 1 ? '' : 's'} for ${monthLong(bulk.month)}, ${formatFee(bulk.total)} in total. Amounts are fixed once created. No payment request is sent.${bulk.month !== filterMonth ? ` Note: Fees list was showing ${monthLong(filterMonth)}.` : ''}` : ''}
      confirmLabel="Confirm fee save" cancelLabel="Keep editing" busy={busy} onCancel={() => setBulk(null)} onConfirm={() => { if (bulk) void runBulk(bulk); }} />
    <ConfirmDialog visible={discard} title="Discard unsaved fee entries?" message="This form is only on this screen. Keep editing to retain it, or discard it to go back."
      confirmLabel="Discard fee entries" cancelLabel="Keep editing" onConfirm={closeForm} onCancel={() => setDiscard(false)} />
    {view === 'list' ? <>
      <View style={s.monthRow}>
        {monthChips(today).map(chip => <Chip key={chip.month} label={chip.label} selected={filterMonth === chip.month} disabled={disabled}
          onPress={() => chooseMonth(chip.month)} />)}
      </View>
      {list && <View style={s.card}>
        <View style={s.headline}><Text testID="fee-collected" style={s.heroAmount}>{formatFee(headline.collected)}</Text><Text testID="fee-total" style={s.body}>of {formatFee(headline.total)}</Text></View>
        <ProgressBar percent={headline.percent} />
        <Text testID="fee-due-overdue" style={s.body}>Due {formatFee(headline.due)} · Overdue (this month) {formatFee(headline.overdue)}</Text>
        <Button label="Review all overdue follow-ups" soft disabled={busy} onPress={() => setFeeFilter('Overdue')} />
      </View>}
      <View style={s.monthRow}>{FEE_FILTERS.map(f => <Chip key={f.key} label={f.label} selected={feeFilter === f.key} disabled={busy} onPress={() => setFeeFilter(f.key)} />)}</View>
      {list && <View style={s.card}>
        {!rows.length && <Text style={s.body}>No invoices here.</Text>}
        {rows.map((row, index) => <FeeRow key={row.id} index={index} name={row.student_name} subtitle={rowSubtitle(row)} chip={disputes.has(row.id) && !row.voided_at ? 'Disputed' : invoiceChip(row, today)}
          label={`Open invoice for ${row.student_name}`} disabled={busy} onPress={() => { void openInvoice(row.id); }} />)}
        {list.more && <Button label="Load more invoices" soft disabled={loading || busy} onPress={() => { void more(); }} />}
      </View>}
      {overview && unbilled.length > 0 && <View style={s.card}>
        <Text style={s.title}>Not invoiced yet</Text>
        <Text style={s.caption}>Record a fee received for these students without creating an invoice first.</Text>
        {unbilled.map((row, index) => <FeeRow testID="fee-unbilled-row" key={row.enrolment} index={index} name={row.student} subtitle={`${row.batch} · ${filterMonth} · ${formatFee(row.expected)}`} chip="Due"
          label={`Record fee for ${row.student}`} disabled={disabled} onPress={() => startCollect(row)} />)}
      </View>}
      <View style={s.monthRow}>
        <Button label="Create monthly invoices" disabled={disabled || !list} onPress={startCreate} />
        <Button label="Fee plan" soft disabled={busy} onPress={() => setView('plan')} />
        <Button label="Reconciliation" soft disabled={busy} onPress={() => setView('recon')} />
      </View>
      <Button label="Refresh fees" soft disabled={loading || busy} onPress={()=>{void reload(filterMonth);}} />
    </> : view === 'plan' ? <>
      <PaymentSettingsForm academy={academy.id} />
      {/* QA-DEF-2004: wait for the batches before the plan card decides there are none. */}
      {context ? <FeePlanVersionCard academy={academy.id} batches={context.batches.filter(b => !b.archived_at) as never} today={today} onChanged={() => { void reload(filterMonth); }} />
        : <View style={s.card}><ActivityIndicator accessibilityLabel="Loading your batches" /><Text style={s.body}>Loading your batches…</Text></View>}
      <FeePlanCard defaultOpen />
      <Button label="Back to fees" soft onPress={() => setView('list')} />
    </> : view === 'recon' ? <>
      <ReconciliationCard academy={academy.id} month={filterMonth} onOpenInvoice={id => { void openInvoice(id); }} />
      <Button label="Back to fees" soft onPress={() => setView('list')} />
    </> : view === 'create' ? <>
      <View style={s.monthRow}>{monthChips(nextMonth(today.slice(0, 7))).map(chip => <Chip key={chip.month} label={chip.label} selected={invMonth === chip.month} disabled={disabled}
        onPress={() => chooseInvMonth(chip.month)} />)}</View>
      <Text testID="monthly-month" style={s.title}>Invoices for {monthLong(invMonth)}</Text>
      <View style={s.card}>
        {!billable ? <Text style={s.body}>Loading invoices for this month…</Text> : <>
          <Text testID="monthly-summary" style={s.title}>{billable.rows.length} invoice{billable.rows.length === 1 ? '' : 's'} · {formatFee(billable.total)}</Text>
          <Text style={s.body}>{billable.rows.slice(0, 40).map(row => `${row.student} (${row.batch}) ${formatFee(row.amount)}`).join(', ') || 'Everyone enrolled already has an invoice.'}</Text>
          {billable.rows.length > 40 && <Text style={s.caption}>Showing the first 40 names. All {billable.rows.length} are created.</Text>}
          {billable.rows.length > 0 && <Button label="Create these invoices" disabled={disabled} onPress={() => setBulk({ month: invMonth, rows: billable.rows, total: billable.total })} />}
        </>}
        <Text style={s.caption}>Due on the 10th. The full monthly batch fee is used; there is no part-month proration, and later fee changes never alter an invoice.</Text>
      </View>
      <Button label="Back to fees" soft disabled={busy} onPress={back} />
    </> : view === 'collect' && collectTarget ? <View style={s.card}>
      <Text style={s.title}>{collectTarget.student}</Text><Text style={s.body}>{collectTarget.batch} · {filterMonth}</Text>
      <Text style={s.title}>Pending: {formatFee(collectTarget.pending)}</Text>
      <Field label="Amount received (₹)" money max={13} value={amount} disabled={disabled} onChange={setAmount} />
      <Field label="Received date (YYYY-MM-DD)" value={date} disabled={disabled} onChange={setDate} />
      <Text nativeID="fee-method-label" style={s.label}>Received via</Text>
      <MethodChips value={method} disabled={disabled} onChange={setMethod} />
      <Field label="Receipt reference (optional)" max={120} value={reference} disabled={disabled} onChange={setReference} />
      <Text style={s.body}>Record money already received outside the app. The monthly charge and receipt are saved together; you do not need to create an invoice first.</Text>
      <Button label="Review fee received" disabled={disabled} onPress={review} />
      <Button label="Back to fees" soft disabled={busy} onPress={back} />
    </View> : <>
      {!invoice && <Button label="Back to fees" soft disabled={busy} onPress={back} />}
      {invoice && <View style={s.card}>
        <View style={s.monthRow}>
          <StatusPill label={invoiceChip(invoice, today)} />
          <StatusPill label={`Balance ${formatFee(invoice.balance_paise)}`} />
          {disputes.has(invoice.id) && <StatusPill label="Dispute Open" />}
        </View>
        {invoice.voided_at && <Text style={s.title}>Voided invoice</Text>}
        {invoice.voided_at && <Text style={s.body}>Voided {recordedAtLabel(invoice.voided_at, academy.timezone)}. Reason: {invoice.void_reason}</Text>}
        {canRemind && <Button label="Remind parent on WhatsApp" soft onPress={() => { void remindParent(invoice); }} />}
        {canRemind && <Button label="Add to follow-ups" soft onPress={followUp} />}
        {!!receiptNote && !receiptOpen && <Text style={s.caption}>{receiptNote}</Text>}
        {/* V2-20: the four numbers always add up on screen: invoice = received + credit + balance (a voided invoice owes nothing). */}
        <Text style={s.caption} testID="fee-breakdown">{[`Invoice ${formatFee(invoice.amount_paise)}`, `Received ${formatFee(invoice.paid_paise)}`, (invoice.credit_paise ?? 0) > 0 ? `Credit ${formatFee(invoice.credit_paise ?? 0)}` : '', `Balance ${formatFee(invoice.balance_paise)}`].filter(Boolean).join(' · ')}. Manual entries are not gateway verified.</Text>
        {invoice.test_paise > 0 && <Text style={s.body}>Test payment records: {formatFee(invoice.test_paise)}. Excluded from real balance.</Text>}
        {invoice.excess_paise > 0 && <Text style={s.warning}>Excess received: {formatFee(invoice.excess_paise)}. Review required; no automatic refund.</Text>}
        <Text style={s.caption}>Created {recordedAtLabel(invoice.created_at, academy.timezone)} · {invoice.created_by === owner ? 'by you' : 'legacy record / other authorized actor'}</Text>
        {form === 'payment' ? <>
          <Text style={s.title}>Record a receipt</Text>
          <Field label="Amount received (₹)" money max={13} value={amount} disabled={disabled} onChange={setAmount} />
          <Field label="Received date (YYYY-MM-DD)" value={date} disabled={disabled} onChange={setDate} />
          <Text nativeID="fee-method-label" style={s.label}>Received via</Text>
          <MethodChips value={method} disabled={disabled} onChange={setMethod} />
          <Field label="Receipt reference (optional)" max={120} value={reference} disabled={disabled} onChange={setReference} />
          <Text style={s.body}>Only record money you have already received. This app does not collect or independently verify it.</Text>
          <Button label="Save receipt" disabled={disabled} onPress={saveReceipt} />
          <Button label="Review manual payment" soft disabled={disabled} onPress={review} />
        </> : form === 'reverse' ? <>
          <Text style={s.title}>Reverse receipt</Text>
          <Text style={s.body}>{`${formatFee(detail?.payments.find(entry => entry.id === payment)?.amount_paise ?? 0)}. A reversal is not a refund. The original is kept.`}</Text>
          <Text style={s.caption}>Record the correct entry afterwards if needed.</Text>
          <Field label="Reason (required)" max={500} value={reason} disabled={disabled} onChange={setReason} />
          <Button label="Review correction" disabled={disabled} onPress={review} />
        </> : <>
          {!invoice.voided_at && invoice.balance_paise > 0 && <Button label="Record manual payment" disabled={disabled} onPress={() => beginForm('payment')} />}
          <Button label="Refresh invoice" soft disabled={busy || loading} onPress={() => { void openInvoice(invoice.id); }} />
        </>}
        <Button label={form ? 'Cancel fee entry' : 'Back to fees'} soft disabled={busy} onPress={back} />
      </View>}
      {detail && invoice && !form && <View style={s.card}>
        <Text accessibilityRole="header" style={s.title}>Receipts</Text>
        {!detail.payments.length && <Text style={s.body}>None recorded.</Text>}
        {detail.payments.map(entry => <View key={entry.id} testID="fee-receipt" style={s.ledger}>
          <View style={s.headline}><Text style={s.title}>{formatFee(entry.amount_paise)}</Text>{entry.reversal && <StatusPill label="Reversed" />}</View>
          <Text style={s.body}>{receiptDate(entry, academy.timezone)} · {methodLabel(entry)}{entry.mode === 'test' ? ' · TEST' : ''}{entry.reversal ? ` · reversed: ${entry.reversal.reason}` : ''}</Text>
          {!!entry.reference && <Text style={s.body}>Reference: {entry.reference}</Text>}
          <Text style={s.caption}>Recorded {recordedAtLabel(entry.recorded_at, academy.timezone)} · {entry.recorded_by === owner ? 'by you' : entry.source === 'gateway' ? 'by payment service' : 'legacy record'}</Text>
          {canReceipt(entry) && <Button label={receiptOpen === entry.id ? 'Hide receipt' : 'View receipt'} soft onPress={() => toggleReceipt(entry)} />}
          {receiptOpen === entry.id && canReceipt(entry) && <View style={s.ledger}>
            <Text selectable style={s.body}>{textOf(entry)}</Text>
            <Button label={`Share receipt ${receiptNumber(entry)}`} soft disabled={fromBefore} onPress={() => { void shareReceipt(textOf(entry)); }} />
            {receiptPhone ? <Button label="Send receipt on WhatsApp" soft disabled={fromBefore} onPress={() => sendReceipt(entry)} />
              : <Text style={s.caption}>No parent phone number on file. Use Share, or add a number in Students.</Text>}
            {!!receiptNote && <Text style={s.caption}>{receiptNote}</Text>}
          </View>}
          {entry.reversal ? <Text style={s.warning}>Reversed {recordedAtLabel(entry.reversal.reversed_at, academy.timezone)}. Reason: {entry.reversal.reason}</Text>
            : entry.source === 'manual' && !invoice.voided_at && <Button label="Reverse" soft disabled={disabled} onPress={() => beginForm('reverse', entry.id)} />}
        </View>)}
      </View>}
      {detail && invoice && !form && !invoice.voided_at && <MoneyPanel academy={academy.id} invoiceId={invoice.id} balancePaise={invoice.balance_paise} onChanged={() => { void openInvoice(invoice.id); }} />}
      {detail && invoice && !form && !invoice.voided_at && <View style={s.card}>
        <Text accessibilityRole="header" style={s.title}>Corrections</Text>
        <Field label="Reason (required)" max={500} value={reason} disabled={disabled} onChange={setReason} />
        <View style={s.monthRow}>
          <Button label="Void invoice" disabled={disabled} onPress={reviewVoid} />
          {disputeFailed
            ? <><Text testID="fee-dispute-failed" style={s.caption}>Disputes could not be loaded. Retry.</Text>
              <Button label="Retry loading disputes" soft disabled={busy} onPress={() => { void retryDisputes(); }} /></>
            : disputeAvailable
            ? <Button label={disputes.has(invoice.id) ? 'Resolve dispute' : 'Open dispute'} soft disabled={disabled} onPress={() => { void changeDispute(invoice.id, disputes.has(invoice.id) ? 'Resolved' : 'Open'); }} />
            : <Text testID="fee-dispute-unavailable" style={s.caption}>Disputes are not available yet. The fees database update is pending.</Text>}
          {detail.payments.some(canReceipt) && <Button label="Preview receipt to this family" soft disabled={busy} onPress={previewReceipt} />}
        </View>
        <Text style={s.caption}>A correction needs a reason. Receipt preview shown here is not sent automatically; use Share or WhatsApp from the receipt.</Text>
      </View>}
    </>}
  </View>;
}
const s = StyleSheet.create({
  methods: { gap: 8 },
  headline:{flexDirection:'row',alignItems:'baseline',gap:8},summaryHero:{backgroundColor:c.surface,borderWidth:1,borderColor:c.border,padding:14,borderRadius:18,gap:12},heroLabel:{color:c.muted,fontSize:12,lineHeight:18},heroAmount:{color:c.text,fontSize:24,letterSpacing:-0.8,fontWeight:'700'},metricRow:{flexDirection:'row',justifyContent:'space-between',gap:12,flexWrap:'wrap'},metricValue:{color:c.text,fontSize:19,letterSpacing:-0.6,fontWeight:'700'},moneyValue:{color:c.text,fontSize:19,fontWeight:'700'},monthRow:{flexDirection:'row',flexWrap:'wrap',gap:8,alignItems:'center'},batchHeading:{gap:6},
  root:{gap:16},kicker:{color:c.sky,fontSize:10,fontWeight:'800',letterSpacing:1.5},heading:{color:c.text,fontSize:30,lineHeight:31.5,letterSpacing:-1.2,fontWeight:'700'},title:{color:c.text,fontSize:15.5,fontWeight:'700',letterSpacing:-0.2},
  body:{color:c.muted,fontSize:13,lineHeight:20},caption:{color:c.muted,fontSize:11.5,lineHeight:17},card:{backgroundColor:c.surface,borderWidth:1,borderColor:c.border,padding:14,borderRadius:18,gap:14},
  pending:{backgroundColor:c.raised,padding:14,borderRadius:18,gap:12,borderWidth:1,borderColor:c.sun},warning:{color:c.sun,fontSize:13,lineHeight:20},badge:{color:c.sky,fontWeight:'800',fontSize:13},field:{gap:7},label:{color:c.muted,fontSize:12,fontWeight:prototypeWeight(750)},
  input:{minHeight:44,borderWidth:1,borderColor:c.border,borderRadius:12,paddingVertical:10,paddingHorizontal:11,color:c.text,backgroundColor:c.raised,fontSize:13},
  button:{minHeight:44,paddingVertical:13,paddingHorizontal:16,borderRadius:14,backgroundColor:c.white,alignItems:'center',justifyContent:'center'},buttonText:{color:c.black,fontSize:13.5,fontWeight:'800'},soft:{backgroundColor:c.raised},softText:{color:c.text},
  ledger:{gap:10,borderTopWidth:1,borderColor:c.border,paddingTop:14},
});
