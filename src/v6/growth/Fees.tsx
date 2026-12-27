// V6-SCR-47 Fees, route `fees`: who has paid this month. A paid row and the last line open the full records (receipts, corrections, UPI details), which V6 does not draw.
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { localParts } from '../../classes/model';
import { deviceStorage } from '../../deviceStorage';
import type { PendingFee } from '../../fees/model';
import { createPendingFees } from '../../fees/pending';
import { allMonthInvoices, loadFeeContext, settlePlannedFee } from '../../fees/service';
import { plansUnused, type Unused } from '../../fees/duePlans';
import { AskRow } from '../names/AskRow';
import { feeOverview, withoutFee, type NoFee, type StudentFee } from '../../fees/summary';
import { formatFee } from '../../roster/model';
import { Btn, Chip, Tap } from '../../ui/v6/kit';
import { useStill } from '../../ui/v6/still';
import { named } from '../../ui/v6/named';
import { useLook } from '../../ui/v6/look';
import { Banner, ListRow, Quiet } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading, OfflineBanner } from '../../ui/v6/states';
import { Sheet } from '../../ui/v6/Sheet';
import { Page } from '../shell/Frame';
import { useEmptyLine } from '../coachType/useEmptyLine';
import { useShell } from '../shell/context';
import { PAID_BY, isConfirm, needsClass, paidOperation, sendPaid, type PaidBy } from './feesConfirm';
import { seen, useLostRead } from '../shell/seen';
import { useRead } from './notifRead';

const store = createPendingFees(deviceStorage), STANDS_MS = 450;
export function Fees() {
  const own = useEmptyLine('fees');
  const { t } = useLook(), shell = useShell(), auth = useAuth();
  const academy = auth.academy, owner = auth.session?.user.id ?? '', allowed = appRole(academy) !== 'Coach'; // no request at all for a coach who may not see fees
  const today = localParts(new Date().toISOString(), academy?.timezone ?? 'Asia/Kolkata').date, month = today.slice(0, 7);
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState<'fees.changed' | 'fees.not-kept' | null>(null), lock = useRef(false);
  // Payments sent since the list was really read. A read without an answer gives the old list again (seen.ts), so its number tells, not that something arrived.
  const [asked, setAsked] = useState<{ list: number; value: unknown; enrolments: readonly string[] } | null>(null), reads = useRef(0), [settled, setSettled] = useState(''); // settled: the payment that has its answer, also while the phone's own note of it cannot be read again
  const [unsure, setUnsure] = useState<PendingFee | null>(null); // kept here too: when the phone is offline the list, which also reads it, cannot be read again
  const list = `fees ${academy?.id} ${month}`;
  const read = useRead(`${allowed ? academy?.id ?? '' : ''}-${month}`, async () => {
    if (!academy || !allowed) return { list: 0, rows: [] as StudentFee[], others: [] as NoFee[], unused: [] as Unused[], pending: null as PendingFee | null };
    // Only the list may be from before; a payment without an answer is always read from the phone itself.
    const [listed, pending] = await Promise.all([seen.read(list, async () => {
      const [context, invoices] = await Promise.all([loadFeeContext(academy.id), allMonthInvoices(academy.id, month)]), { rows } = feeOverview(context, invoices, month, today, t);
      return { list: Date.now() + ++reads.current / 1000, rows, others: withoutFee(context, rows, today), unused: plansUnused(context.batches, context.plans ?? [], today) };
    }), store.read(owner, academy.id)]);
    return { ...listed, pending };
  });
  const send = async (pending: PendingFee) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setProblem(null);
    const outcome = await sendPaid(pending, store);
    setUnsure(outcome === 'unsure' ? pending : null);
    if (outcome === 'saved') shell.toast(t('fees.marked-paid-by-you'));
    if (outcome === 'rejected') setProblem('fees.changed');
    if (outcome === 'not-kept') setProblem('fees.not-kept');
    if (outcome === 'saved' || outcome === 'rejected') setSettled(pending.operation.id);
    const now = shown.current, enrolment = pending.operation.kind === 'collection' ? pending.operation.enrolment : null;
    if (outcome !== 'not-kept' && now) setAsked(was => ({ list: now.list, value: now, enrolments: [...(was?.list === now.list ? was.enrolments : []), ...(enrolment ? [enrolment] : [])] }));
    read.reload(); lock.current = false; setBusy(false);
  };
  const [paying, setPaying] = useState<StudentFee | null>(null), kept = useRef<StudentFee | null>(null); if (paying) kept.current = paying; // its words stay while the sheet closes
  // The second tap of a double tap on Confirm paid would land on what has just come up: on an answer nobody chose, or beside the question and close it.
  const [stands, setStands] = useState(false); useEffect(() => { if (!paying) { setStands(false); return; } const wait = setTimeout(() => setStands(true), STANDS_MS); return () => clearTimeout(wait); }, [paying]);
  const pay = (by: PaidBy) => { const r = paying; if (!r || !academy) return; setPaying(null); void send({ version: 1, owner, academy: academy.id, operation: paidOperation(r, randomUUID(), month, today, by) }); };
  // V6 does not draw this line (05-DECISIONS): a planned fee that a fee typed by hand kept from starting.
  const still = useStill(), taking = useRef(false), [notTaken, setNotTaken] = useState(false), settle = async (u: Unused, take: 'planned' | 'typed') => { if (taking.current || !academy) return; taking.current = true; setBusy(true); setNotTaken(false); try { await settlePlannedFee(academy.id, u, take, today, randomUUID(), still()); } catch { setNotTaken(true); } taking.current = false; setBusy(false); read.reload(); };
  const v = read.value, shown = useRef(v); shown.current = v;
  // Nothing is sent until the list has been read again; when it cannot be, the fees already confirmed wait for it and the others go on.
  const old = !!asked && asked.list === v?.list, waits = busy || (old && asked!.value === v && !read.stale), before = useLostRead();
  const note = v?.pending && v.pending.operation.id !== settled ? v.pending : null, stuck = note ?? (unsure && unsure.academy === academy?.id ? unsure : null), asks = !!stuck && isConfirm(stuck);
  const isOld = read.stale || (old && !waits);
  const row = (r: StudentFee) => {
    const paid = r.expected > 0 && r.pending <= 0, due = r.pending > 0, amount = formatFee(due ? r.pending : r.expected);
    const line = paid ? t('fees.amount-paid', { amount }) : due ? t('fees.amount-due', { amount }) : t('fees.no-fee-this-month'), twice = needsClass(v!.rows, r), sub = twice ? `${line} · ${r.batch}` : line; // two buttons of one name say which class
    return <ListRow key={r.enrolment} item={r.enrolment} title={r.student} sub={sub} onPress={paid ? () => shell.earlier('Fees', r.invoice ? { invoice: r.invoice.id } : undefined) : undefined} label={paid ? named(r.student, sub, t('fees.open-name', { name: r.student })) : undefined}
      right={paid ? <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" /* the line beside it says so already */><Chip on title={t('fees.paid')} /></View> : due ? <Btn small title={t('fees.confirm-paid')} label={named(t('fees.confirm-name-paid', { name: r.student, amount }), twice && r.batch)} disabled={waits || !!stuck || (old && asked!.enrolments.includes(r.enrolment))} onPress={() => setPaying(r)} /> : undefined} />;
  };
  // Every child is listed (QA-DEF-13391): one who owes nothing opens their own page, where the owner gives them a class.
  const other = (k: NoFee) => { const sub = t(k.inClass ? 'fees.no-fee-this-month' : 'students.not-in-a-class-yet'); return <ListRow key={k.id} title={k.name} sub={sub} label={`${k.name}, ${sub}`} onPress={() => shell.go('student', { student: k.id })} />; };
  return <Page title={t('fees.fees')} sub={t('fees.this-month')} paddingTop={7}>
    {!allowed ? <EmptyCard icon="₹" title={t('fees.owner-only-title')} message={t('fees.owner-only')} action={t('common.back-to-today')} onPress={() => shell.tab('today')} />
      : read.failed ? <ErrorCard onRetry={read.reload} /> : !v ? <Loading /> : <>
        {isOld && <>{!before && <OfflineBanner>{t('outbox.no-answer')}</OfflineBanner>}{!asks && <Btn small title={t('shell.try-again')} onPress={read.reload} style={{ marginBottom: 8 }} />}</>}
        {!!problem && !waits && <Banner>{t(problem === 'fees.changed' && isOld ? 'fees.changed-old' : problem)}</Banner>}
        {stuck && !isConfirm(stuck) && <><Banner>{t('fees.unfinished-records')}</Banner><Btn small title={t('fees.open-fee-records')} onPress={() => shell.earlier('Fees')} /></>}
        {asks && <><Banner>{t('fees.unsure')}</Banner><Btn small title={t('fees.try-again')} disabled={waits} onPress={() => void send(stuck!)} /></>}
        {notTaken && <Banner>{t('fees.planned-not-saved')}</Banner>}
        {v.unused.map(u => { const answer = (take: 'planned' | 'typed') => () => { if (!waits && !stuck) void settle(u, take); };
          const answers = [...(appRole(academy) === 'Owner' || u.from < today ? [{ id: 'use', title: t('fees.use-planned'), onPress: answer('planned') }] : []), ...(u.now > 0 ? [{ id: 'keep', title: t('fees.keep-typed', { amount: formatFee(u.now) }), onPress: answer('typed') }] : [])];
          return answers.length ? <AskRow key={u.batch} calm top={0} question={t('fees.planned-not-used', { amount: formatFee(u.planned), name: u.name })} answers={answers} /> : null; })}
        {v.rows.length + v.others.length ? <>{v.rows.map(row)}{v.others.map(other)}</> : appRole(academy) === 'Owner' ? <EmptyCard icon="₹" title={own?.title ?? t('fees.no-fees-yet')} message={own?.text ?? t('fees.add-students-first')} action={t('fees.add-students')} onPress={() => shell.go('addstudents')} />
          : <EmptyCard icon="₹" title={t('fees.no-fees-yet')} message={t('fees.no-fees-staff')} action={t('common.back-to-today')} onPress={() => shell.tab('today')} /> /* an admin confirms fees; only the owner adds students */}
        <Tap reach={{ top: 7, right: 0, bottom: 21, left: 0 }} accessibilityLabel={named(t('fees.parents-pay-you-directly-by-upi-link-you-con'), t('fees.open-records'))} onPress={() => shell.earlier('Fees')} style={{ marginTop: v.rows.length + v.others.length ? 8 : 11 }}><Quiet>{t('fees.parents-pay-you-directly-by-upi-link-you-con')}</Quiet></Tap>
        <Sheet visible={!!paying} title={kept.current ? t('fees.how-paid', { name: kept.current.student, amount: formatFee(kept.current.pending) }) : ''} onClose={() => { if (stands) setPaying(null); }}>
          {PAID_BY.map(([by, words], i) => <Btn key={by} title={t(words)} disabled={!stands} onPress={() => pay(by)} style={{ marginTop: i ? 10 : 14 }} />)}
        </Sheet>
      </>}
  </Page>;
}
