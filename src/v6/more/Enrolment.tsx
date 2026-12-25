// V6-XSC-66: the batches of one student: pause and resume, a planned last class date and its undo, transfer.
// Looks only: useRosterData and useEnrolment in src/roster own every rule, request, message and the double-tap lock, for this view and the earlier one.
import React, { useEffect, useRef, useState } from 'react';
import { View, type ScrollView } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { localParts } from '../../classes/model';
import { enrolmentDates, type Batch, type Enrolment as Row, type Student } from '../../roster/model';
import { currentPause, pauseDetail, pauseLabel } from '../../roster/pauses';
import { enrolmentsOf, useEnrolment } from '../../roster/useEnrolment';
import { useRosterData } from '../../roster/useRosterData';
import { useBusyRelease } from '../../ui/saveGuard';
import { Btn, FieldBox, T } from '../../ui/v6/kit';
import { v6Days } from '../../ui/v6/dates';
import { useLook } from '../../ui/v6/look';
import { Banner, Between, Card, Quiet, Title } from '../../ui/v6/parts';
import { EmptyCard, Loading } from '../../ui/v6/states';
import { useShell } from '../shell/context';
import { can } from './can';
import { Alert, Framed, Tag } from './studentParts';

type Props = { student: string; name: string; onBack: () => void };
export function Enrolment(p: Props) {
  const { t } = useLook(), { academy } = useAuth();
  if (!academy || !can.enrolment(academy)) return <Framed testID="v6-enrolment" title={t('enrolment.enrolments')} sub={p.name} onBack={p.onBack}><Alert>{t('classes.not-allowed')}</Alert></Framed>;
  return <Batches key={`${academy.id}-${p.student}`} academy={academy.id} timezone={academy.timezone ?? 'Asia/Kolkata'} {...p} />;
}
function Batches({ academy, timezone, student, name, onBack }: Props & { academy: string; timezone: string }) {
  const { t } = useLook(), shell = useShell(), scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [error, setError] = useState(''), [notice, setNotice] = useState(''), [saving, setSaving] = useState(false);
  const today = localParts(new Date().toISOString(), timezone).date;
  const roster = useRosterData(academy, setError, setNotice), { data, loading, reload, loadVersion, busy, settling } = roster, locked = busy || settling;
  const e = useEnrolment({ academy, today, student, roster, setError, setNotice }), form = e.leaving?.batch.id ?? e.transferring?.id ?? e.pausing?.batch.id;
  useEffect(() => { void reload(); return () => { loadVersion.current++; }; }, [reload, loadVersion]);
  // As the earlier app: nothing leaves this page while a save is running.
  useEffect(() => { setSaving(busy); }, [busy]); useBusyRelease(saving, () => setSaving(false));
  const leave = (go: () => void) => { if (saving) shell.toast(t('shell.wait-for-save')); else go(); };
  // What happened is said at the top; what is wrong with an open form is said in that form.
  useEffect(() => { if (notice || (error && !form)) scroll.current?.scrollTo?.({ y: 0, animated: false }); }, [notice, error, form]);
  const page = (body: React.ReactNode) => <Framed testID="v6-enrolment" title={t('enrolment.enrolments')} sub={name} onBack={onBack} leave={leave} scrollRef={scroll}>{body}</Framed>;
  const profile = data?.students.find(x => x.id === student);
  if (!data) return page(error && !loading ? <><Alert>{error}</Alert><Btn title={t('shell.try-again')} onPress={() => { void reload(); }} /></> : <Loading />);
  if (!profile) return page(<EmptyCard icon="🙂" title={t('student.not-found')} message={t('student.not-found-message')} action={t('common.students')} onPress={() => shell.tab('students')} />);
  const { enrolments, targets, skipped } = enrolmentsOf(data, profile, today);
  return page(<>
    {!!notice && <Banner tone="good">{v6Days(notice)}</Banner>}
    {!!error && !form && <Alert>{error}</Alert>}
    {!!profile.archived_at && <Quiet>{t('enrolment.archived-student')}</Quiet>}
    {!enrolments.length && <Card><Quiet>{t('enrolment.no-batch')}</Quiet></Card>}
    {enrolments.map(({ enrolment, batch }) => { const pause = currentPause(data.pauses, enrolment.id, today), dates = v6Days(enrolmentDates(enrolment, today, t)), paused = !!pause && pause.paused_from <= today && !batch.archived_at;
      return <Card key={batch.id}>
        <Between><Title style={{ flexShrink: 1 }}>{batch.name}</Title><Tag label={t(paused ? 'enrolment.paused' : batch.archived_at ? 'enrolment.archived' : 'enrolment.active')} tone={paused ? 'warn' : batch.archived_at ? 'plain' : 'good'} /></Between>
        <Quiet style={{ marginTop: 4 }}>{batch.archived_at ? t('enrolment.read-only', { dates }) : dates}</Quiet>
        {!!pause && <T size={13} accessibilityLabel={v6Days(pauseLabel(pause, today, t))} style={{ marginTop: 4 }}>{t('enrolment.pause-line', { pause: v6Days(pauseDetail(pause, t)) })}</T>}
        <Btn title={t('enrolment.see-batch', { batch: batch.name })} disabled={busy || !!batch.archived_at} onPress={() => shell.go('classes')} style={{ marginTop: 12 }} />
        {!profile.archived_at && !batch.archived_at && (form === batch.id ? <Form e={e} profile={profile} batch={batch} targets={targets.filter(b => b.id !== batch.id)} skipped={skipped} locked={locked} error={error} clear={() => setError('')} />
          : <Actions e={e} profile={profile} batch={batch} enrolment={enrolment} paused={!!pause} today={today} locked={locked} fresh={() => { setError(''); setNotice(''); }} />)}
      </Card>; })}
  </>);
}
type Part = { e: ReturnType<typeof useEnrolment>; profile: Student; batch: Batch; locked: boolean };
function Actions({ e, profile, batch, enrolment, paused, today, locked, fresh }: Part & { enrolment: Row; paused: boolean; today: string; fresh: () => void }) {
  // 35 high at least, so that with its reach each answers in 44 points with Small text too.
  const { t } = useLook(), close = () => { e.setPausing(null); e.setLeaving(null); e.setTransferring(null); }, open = (what: () => void) => () => { close(); what(); fresh(); };
  const does = (title: string, label: string, onPress: () => void) => <Btn small title={title} label={label} disabled={locked} onPress={onPress} style={{ minHeight: 35 }} />, of = { batch: batch.name };
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 13, marginTop: 13 }}>
    {paused ? does(t('enrolment.resume'), t('enrolment.resume-batch', of), () => { void e.confirmResume(profile, batch); })
      : does(t('enrolment.pause'), t('enrolment.pause-batch', of), open(() => e.setPausing({ batch, from: '', until: '' })))}
    {enrolment.ends_on && enrolment.ends_on >= today ? does(t('enrolment.undo-leaving'), t('enrolment.undo-leaving-batch', of), () => { close(); void e.undoLeave(profile, batch); })
      : does(t('enrolment.leave-this-batch'), t('enrolment.leave-batch', of), open(() => e.setLeaving({ batch, date: '' })))}
    {does(t('enrolment.transfer'), t('enrolment.transfer-batch', of), open(() => e.setTransferring(batch)))}
  </View>;
}
/** The one open form: leaving, transfer or pause. */
function Form({ e, profile, batch, targets, skipped, locked, error, clear }: Part & { targets: Batch[]; skipped: Batch[]; error: string; clear: () => void }) {
  const { t, c } = useLook(), { leaving, transferring, pausing } = e, of = { batch: batch.name, student: profile.name };
  const day = (label: string, value: string, onChange: (v: string) => void) => <FieldBox label={label} value={value} onChangeText={onChange} editable={!locked} maxLength={10} autoCorrect={false} autoCapitalize="none" style={locked && { opacity: 0.5 }} />;
  const answer = <>{!!error && <Alert>{error}</Alert>}</>;
  return <View style={{ gap: 11, marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: c.line }}>
    {leaving ? <>
      {day(t('enrolment.last-date', of), leaving.date, date => e.setLeaving({ batch, date }))}
      <Quiet size={12}>{t('enrolment.leave-line', of)}</Quiet>{answer}
      <Btn kind="main" title={t('enrolment.confirm-leaving', of)} disabled={locked} onPress={() => { void e.confirmLeave(profile); }} />
      <Btn title={t('enrolment.keep-in', of)} disabled={locked} onPress={() => { e.setLeaving(null); clear(); }} />
    </> : transferring ? <>
      <Title>{t('enrolment.transfer-out', of)}</Title><Quiet size={12}>{t('enrolment.transfer-line', of)}</Quiet>{answer}
      {targets.length ? targets.map(to => <Btn key={to.id} title={t('enrolment.transfer-to', { batch: to.name })} disabled={locked} onPress={() => { void e.confirmTransfer(profile, batch, to); }} />) : <Quiet>{t('enrolment.no-other-batch')}</Quiet>}
      {!!skipped.length && <Quiet size={12}>{t('enrolment.not-offered', { student: profile.name, batches: skipped.map(b => b.name).join(', ') })}</Quiet>}
      <Btn title={t('enrolment.cancel-transfer')} disabled={locked} onPress={() => e.setTransferring(null)} />
    </> : pausing && <>
      <Title>{t('enrolment.pause-in', of)}</Title>
      {day(t('enrolment.first-paused', of), pausing.from, from => e.setPausing({ batch, from, until: pausing.until }))}
      {day(t('enrolment.last-paused', of), pausing.until, until => e.setPausing({ batch, from: pausing.from, until }))}
      <Quiet size={12}>{t('enrolment.pause-rules', of)}</Quiet>{answer}
      <Btn kind="main" title={t('enrolment.confirm-pause', of)} disabled={locked} onPress={() => { void e.confirmPause(profile); }} />
      <Btn title={t('enrolment.keep-active', of)} disabled={locked} onPress={() => { e.setPausing(null); clear(); }} />
    </>}
  </View>;
}
