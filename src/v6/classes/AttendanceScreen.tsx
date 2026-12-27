// V6-SCR-24 Attendance: one row per child, Present or Absent. V6-ACT "att". Nobody is marked for the coach; Done saves once every child is marked.
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { loadClassSafetyNotes } from '../../safety/ClassSafetyCard';
import { useSafetyFlags } from '../../safety/SafetyIndicator';
import { Btn, Chip, FieldBox } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Banner, Initial, ListRow, Quiet } from '../../ui/v6/parts';
import { Sheet } from '../../ui/v6/Sheet';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { useShell, useUnsaved } from '../shell/context';
import { KEPT, dropAttendance, seenAttendance } from '../outbox';
import { Page } from '../shell/Frame';
import type { V6Screen } from '../shell/lane';
import { localParts } from '../../classes/model';
import { tellApart } from '../students/model';
import { NoClass, useClass } from './ClassScreen';
import { countMarked, shownMark, useMarks } from './marks';
import type { OneClass } from './model';
import { problem } from './service';
import { useClasses } from './useClasses';

/** Safety notes stay in sight (05-DECISIONS section 3): the note for whoever runs the academy, only that there is one for a staff coach. A failed read says so. */
function SafetyNotes({ c, academyId, manages, shown }: { c: OneClass; academyId: string; manages: boolean; shown: (id: string) => string }) {
  const { t } = useLook(), flags = useSafetyFlags(academyId), [notes, setNotes] = useState<{ student_id: string; note: string }[] | 'failed' | null>(null), ids = c.students.map(s => s.id).join();
  useEffect(() => { let live = true; if (manages) loadClassSafetyNotes(ids ? ids.split(',') : []).then(n => { if (live) setNotes(n); }, () => { if (live) setNotes('failed'); }); return () => { live = false; }; }, [ids, manages]);
  if (manages ? notes === 'failed' : flags.status === 'failed') return <Banner>{t('attendance.safety-failed')}</Banner>;
  const lines = c.students.flatMap(s => { const note = Array.isArray(notes) ? notes.find(n => n.student_id === s.id)?.note : undefined; return note ? [`⚠ ${shown(s.id)}: ${note}`] : flags.status === 'ready' && flags.flags.has(s.id) ? [t('attendance.has-a-safety-note', { child: shown(s.id) })] : []; });
  return lines.length ? <Banner>{lines.join('\n')}</Banner> : null;
}

export const AttendanceScreen: V6Screen = ({ params }) => {
  const data = useClasses(), c = useClass(data, params.session), { t } = useLook(), shell = useShell(), m = useMarks(c, data.userId, data.academyId);
  const [why, setWhy] = useState<string | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), lock = useRef(false);
  useUnsaved(m.changed);
  // A refusal counts as told only now that the very class it is about is open.
  const { refused } = m, open = c?.id; useEffect(() => { if (refused && open) void seenAttendance(data.userId, open); }, [refused, open, data.userId]);
  /** Leaves after Done, which has already said what is saved and what is kept: nothing left to ask. */
  const leave = () => { shell.hold(false); shell.back(); };
  if (data.rows && !c) return <NoClass title={t('common.attendance')} asked={params.session} onLeave={() => { void dropAttendance(data.userId, params.session!); }} />;
  if (data.failed || m.failed || !data.rows || !c || !m.marks) return <Page title={t('common.attendance')} sub={c?.name}>{data.failed || m.failed ? <ErrorCard onRetry={() => { data.reload(); m.retry(); }} /> : <Loading />}</Page>;
  if (!c.students.length) return <Page title={t('common.attendance')} sub={c.name}><EmptyCard icon="🙂" title={t('class.no-students-yet')} message={data.manages ? t('attendance.add-the-children-first') : t('addstudents.owner-adds')} action={data.manages ? t('addstudents.add-students') : undefined} onPress={() => shell.replace('addstudents', { batch: c.batchId })} /></Page>;
  const shown = tellApart(data.rows, { today: localParts(data.now.toISOString(), data.timezone).date, timezone: data.timezone }, t), marks = m.marks!, left = c.students.length - countMarked(marks, c.students);
  const save = async (reason?: string) => {
    if (lock.current) return; lock.current = true; setBusy(true); setError('');
    try { const end = await m.save(reason); setWhy(null); shell.toast(t(end === 'kept' ? KEPT() : 'attendance.saved')); leave(); }
    catch (e) { const key = problem(e); if (reason === undefined) shell.toast(t(key)); else setError(t(key)); }
    lock.current = false; setBusy(false);
  };
  const done = () => {
    if (!m.changed) { void m.settled(); shell.back(); return; }
    if (left) { shell.toast(t(left === 1 ? 'attendance.one-still-to-mark' : 'attendance.still-to-mark', { left })); leave(); return; }
    if (m.corrects) setWhy(''); else void save();
  };
  return <Page title={t('common.attendance')} sub={c.name}>
    {m.differ.length > 0 && <Banner>{t('outbox.differs', { children: m.differ.map(shown).join(', ') })}</Banner>}
    <SafetyNotes c={c} academyId={data.academyId} manages={data.manages} shown={shown} />
    {c.students.map(s => { const now = shownMark(marks[s.id]); return <ListRow key={s.id} lead={<Initial name={s.name} />} title={shown(s.id)} right={<View role="group" accessibilityLabel={shown(s.id)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, flexShrink: 1 }}>
      {(data.teaches || now === 'present') && <Chip title={t('attendance.present')} on={now === 'present'} onPress={data.teaches ? () => m.mark(s.id, 'present') : undefined} />}{(data.teaches || now === 'absent') && <Chip title={t('attendance.absent')} on={now === 'absent'} onPress={data.teaches ? () => m.mark(s.id, 'absent') : undefined} />}</View>} />; })}
    {data.teaches ? <><View style={{ height: 10 }} /><Btn kind="main" title={t('attendance.done')} disabled={busy} onPress={done} /></> : <Quiet style={{ marginTop: 11 }}>{t('attendance.who-marks')}</Quiet>}
    <Sheet visible={why !== null} onClose={() => setWhy(null)} title={t('attendance.change-saved-title')}>
      <View style={{ marginTop: 12 }}><FieldBox label={t('attendance.why-the-change')} value={why ?? ''} onChangeText={setWhy} maxLength={300} /></View>
      <View style={{ marginTop: 14, gap: 10 }}>{!!error && <Banner top={0}>{error}</Banner>}<Btn kind="main" title={t('attendance.save-the-change')} disabled={busy || (why ?? '').trim().length < 3} onPress={() => { void save(why ?? ''); }} /><Btn title={t('classes.not-now')} onPress={() => setWhy(null)} /></View>
    </Sheet>
  </Page>;
};
