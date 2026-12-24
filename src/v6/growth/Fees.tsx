// V6-SCR-47 Fees, route `fees`: who has paid this month. A paid row and the last line open the full records (receipts, corrections, UPI details), which V6 does not draw.
import React, { useRef, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { localParts } from '../../classes/model';
import { deviceStorage } from '../../deviceStorage';
import type { PendingFee } from '../../fees/model';
import { createPendingFees } from '../../fees/pending';
import { allMonthInvoices, loadFeeContext } from '../../fees/service';
import { feeOverview, withoutFee, type NoFee, type StudentFee } from '../../fees/summary';
import { formatFee } from '../../roster/model';
import { Btn, Chip, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Banner, ListRow, Quiet } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import { isConfirm, needsClass, paidOperation, sendPaid } from './feesConfirm';
import { seen } from '../shell/seen';
import { useRead } from './notifRead';

const store = createPendingFees(deviceStorage);
export function Fees() {
  const { t } = useLook(), shell = useShell(), auth = useAuth();
  const academy = auth.academy, owner = auth.session?.user.id ?? '', allowed = appRole(academy) !== 'Coach'; // no request at all for a coach who may not see fees
  const today = localParts(new Date().toISOString(), academy?.timezone ?? 'Asia/Kolkata').date, month = today.slice(0, 7);
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState<'fees.changed' | 'fees.not-kept' | null>(null), lock = useRef(false);
  const [asked, setAsked] = useState<{ list: unknown; enrolment?: string } | null>(null); // a payment was sent: the list on the screen is from before it
  const [unsure, setUnsure] = useState<PendingFee | null>(null); // kept here too: when the phone is offline the list, which also reads it, cannot be read again
  const list = `fees ${academy?.id} ${month}`;
  const read = useRead(`${allowed ? academy?.id ?? '' : ''}-${month}`, async () => {
    if (!academy || !allowed) return { rows: [] as StudentFee[], others: [] as NoFee[], pending: null as PendingFee | null };
    // Only the list may be from before; a payment without an answer is always read from the phone itself.
    const [listed, pending] = await Promise.all([seen.read(list, async () => {
      const [context, invoices] = await Promise.all([loadFeeContext(academy.id), allMonthInvoices(academy.id, month)]), { rows } = feeOverview(context, invoices, month, today);
      return { rows, others: withoutFee(context, rows, today) };
    }), store.read(owner, academy.id)]);
    return { ...listed, pending };
  });
  const send = async (pending: PendingFee, enrolment?: string) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setProblem(null);
    const outcome = await sendPaid(pending, store);
    setUnsure(outcome === 'unsure' ? pending : null);
    if (outcome !== 'unsure') seen.drop(list); // it says something else now
    if (outcome === 'saved') shell.toast(t('fees.marked-paid-by-you'));
    if (outcome === 'rejected') setProblem('fees.changed');
    if (outcome === 'not-kept') setProblem('fees.not-kept');
    if (outcome !== 'not-kept') setAsked({ list: shown.current, enrolment });
    read.reload(); lock.current = false; setBusy(false);
  };
  const v = read.value, shown = useRef<unknown>(null); shown.current = v;
  const old = !!asked && asked.list === v, waits = busy || (old && !read.stale); // nothing is sent until the new list is here; when it cannot be read, the child just confirmed still waits for it
  const stuck = v?.pending ?? (unsure && unsure.academy === academy?.id ? unsure : null);
  const row = (r: StudentFee) => {
    const paid = r.expected > 0 && r.pending <= 0, due = r.pending > 0, amount = formatFee(due ? r.pending : r.expected);
    const line = paid ? t('fees.amount-paid', { amount }) : due ? t('fees.amount-due', { amount }) : t('fees.no-fee-this-month'), sub = needsClass(v!.rows, r) ? `${line} · ${r.batch}` : line;
    return <ListRow key={r.enrolment} item={r.enrolment} title={r.student} sub={sub} onPress={paid ? () => shell.earlier('Fees', r.invoice ? { invoice: r.invoice.id } : undefined) : undefined} label={paid ? t('fees.open-name', { name: r.student }) : undefined}
      right={paid ? <Chip on title={t('fees.paid')} /> : due ? <Btn small title={t('fees.confirm-paid')} label={t('fees.confirm-name-paid', { name: r.student, amount })} disabled={waits || !!stuck || (old && asked?.enrolment === r.enrolment)} onPress={() => { if (academy) void send({ version: 1, owner, academy: academy.id, operation: paidOperation(r, randomUUID(), month, today) }, r.enrolment); }} /> : undefined} />;
  };
  // Every child is listed (QA-DEF-13391): one who owes nothing opens their own page, where the owner gives them a class.
  const other = (k: NoFee) => { const sub = t(k.inClass ? 'fees.no-fee-this-month' : 'students.not-in-a-class-yet'); return <ListRow key={k.id} title={k.name} sub={sub} label={`${k.name}, ${sub}`} onPress={() => shell.go('student', { student: k.id })} />; };
  return <Page title={t('fees.fees')} sub={t('fees.this-month')} paddingTop={7}>
    {!allowed ? <EmptyCard icon="₹" title={t('fees.owner-only-title')} message={t('fees.owner-only')} action={t('common.back-to-today')} onPress={() => shell.tab('today')} />
      : read.failed ? <ErrorCard onRetry={read.reload} /> : !v ? <Loading /> : <>
        {!!problem && <Banner>{t(problem)}</Banner>}
        {stuck && !isConfirm(stuck) && <><Banner>{t('fees.unfinished-records')}</Banner><Btn small title={t('fees.open-fee-records')} onPress={() => shell.earlier('Fees')} /></>}
        {stuck && isConfirm(stuck) && <><Banner>{t('fees.unsure')}</Banner><Btn small title={t('fees.try-again')} disabled={waits} onPress={() => void send(stuck)} /></>}
        {v.rows.length + v.others.length ? <>{v.rows.map(row)}{v.others.map(other)}</> : appRole(academy) === 'Owner' ? <EmptyCard icon="₹" title={t('fees.no-fees-yet')} message={t('fees.add-students-first')} action={t('fees.add-students')} onPress={() => shell.go('addstudents')} />
          : <EmptyCard icon="₹" title={t('fees.no-fees-yet')} message={t('fees.no-fees-staff')} action={t('common.back-to-today')} onPress={() => shell.tab('today')} /> /* an admin confirms fees; only the owner adds students */}
        <Tap reach={{ top: 7, right: 0, bottom: 21, left: 0 }} accessibilityLabel={t('fees.open-records')} onPress={() => shell.earlier('Fees')} style={{ marginTop: v.rows.length + v.others.length ? 8 : 11 }}><Quiet>{t('fees.parents-pay-you-directly-by-upi-link-you-con')}</Quiet></Tap>
      </>}
  </Page>;
}
