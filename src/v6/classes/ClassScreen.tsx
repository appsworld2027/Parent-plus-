// V6-SCR-22 Class detail: plan, prepare, attendance, start. V6-ACT-40 (startclass) uses start_class, shared with Today, where the running class lives.
import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { attendanceOpen } from '../../classes/scheduleView';
import { Btn } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Label, Quiet, Title } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { useShell } from '../shell/context';
import { Page } from '../shell/Frame';
import type { V6Screen } from '../shell/lane';
import { dayText } from '../week/text';
import { DraftNotice } from './DraftNotice';
import { countMarked, useMarks } from './marks';
import { classFor, weekOf, type OneClass } from './model';
import { problem, startOne } from './service';
import { pinLesson, useLesson } from './lesson';
import { useClasses, usePick, type Classes } from './useClasses';

/** The class a screen is about: the one it was opened for, else the one chosen in Classes, else the next one. */
export function useClass(data: Classes, id?: string): OneClass | null {
  const [pick] = usePick(data);
  if (!data.rows) return null;
  if (id) return classFor(data.rows, data.now, id);
  const picked = pick.id ? classFor(data.rows, data.now, pick.id) : null; // a picked class that was removed since: the next one, as before anything is picked
  return picked ?? weekOf(data.rows, data.now).days.find(d => d.date === pick.date)?.classes[0] ?? classFor(data.rows, data.now);
}
/** `asked`: a class was asked for by name and is not in these weeks any more. `onLeave`: what the coach then has read about it. */
export function NoClass({ title, asked, onLeave }: { title: string; asked?: string; onLeave?: () => void }) {
  const { t } = useLook(), shell = useShell();
  if (asked) return <Page title={title}><EmptyCard title={t('class.not-here')} message={t('class.not-here-message')} action={t('common.classes')} onPress={() => { onLeave?.(); shell.tab('classes'); }} /></Page>;
  return <Page title={title}><EmptyCard title={t('b_review.no-classes-yet')} message={t('classes.your-week-appears-here')} action={t('shell.add-my-schedule')} onPress={() => shell.go('b_schedule')} /></Page>;
}

export const ClassScreen: V6Screen = ({ params }) => {
  const data = useClasses(), c = useClass(data, params.session), { t, lib } = useLook(), shell = useShell(), marks = useMarks(c, data.userId, data.academyId), lesson = useLesson(c, data.rows?.teach), [busy, setBusy] = useState(false), lock = useRef(false);
  if (data.failed || !data.rows) return <Page title={t('common.classes')}>{data.failed ? <ErrorCard onRetry={data.reload} /> : <Loading />}</Page>;
  if (!c) return <NoClass title={t('common.classes')} asked={params.session} />;
  const total = c.students.length, minutes = Math.round((Date.parse(c.session.ends_at) - Date.parse(c.session.starts_at)) / 60_000);
  const start = async () => {
    if (lock.current) return; lock.current = true; setBusy(true);
    try { await startOne(c); if (lesson.ready && !lesson.failed && !lesson.version && lesson.plan) void pinLesson({ owner: data.userId, academy: data.academyId }, c, lesson.plan); shell.tab('today'); }
    catch (e) { const key = problem(e); shell.toast(t(key === 'classes.changed-meanwhile' ? 'class.start-on-its-day' : key)); }
    lock.current = false; setBusy(false);
  };
  const attendance = () => { if (!total) shell.go(data.manages ? 'addstudents' : 'attendance', data.manages ? { batch: c.batchId } : { session: c.id }); else if (c.cancelled || !attendanceOpen(c.session, data.now.toISOString(), data.timezone)) shell.toast(t(c.cancelled ? 'class.was-cancelled' : 'class.attendance-on-its-day')); else shell.go('attendance', { session: c.id }); };
  return <Page title={c.name} sub={`${dayText(lib, c.day)} · ${c.hours}`}>
    <Card onPress={() => shell.go('plan', { session: c.id })}><Label>{t('class.plan')}</Label><Title>{lesson.plan?.title || t('common.your-plan')}</Title><Quiet>{t('class.minutes-minutes-ready', { minutes })}</Quiet></Card>
    {!!lesson.plan && <DraftNotice pack={lesson.pack} pull={8} />}
    <Card onPress={() => shell.go('prep', { session: c.id })}><Label>{t('class.prepare')}</Label><Title>{t('common.make-it-your-own')}</Title><Quiet>{t('class.add-your-own-plan-or-take-help')}</Quiet></Card>
    <Card onPress={attendance}><Label>{t('common.attendance')}</Label><Title>{total ? t('class.done-of-students-marked', { done: countMarked(marks.saved ?? {}, c.students), students: total }) : t('class.no-students-yet')}</Title></Card>
    {!c.cancelled && !c.over && <View style={{ marginTop: 21 }}><Btn kind="main" title={t(c.running ? 'class.back-to-the-class' : 'class.start-class')} disabled={busy} onPress={() => { if (c.running) shell.tab('today'); else void start(); }} /></View>}
  </Page>;
};
