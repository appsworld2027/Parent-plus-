// V6-SCR-22 Class detail: what to remember, plan, prepare, attendance, its history, review once it is over (V6.6-CHG-46), start. V6-ACT-40 (startclass) uses start_class, shared with Today, where the running class lives.
import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { attendanceOpen } from '../../classes/scheduleView';
import { Btn, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Between, Card, Label, Quiet, Title } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { useShell } from '../shell/context';
import { Page } from '../shell/Frame';
import type { V6Screen } from '../shell/lane';
import { DraftNotice } from './DraftNotice';
import { countMarked, useMarks } from './marks';
import { classFor, mayStart, weekOf, type OneClass } from './model';
import { dayOfClass } from './day';
import { problem, startOne } from './service';
import { pinStart, subjectsOf, useLesson } from './lesson';
import { Remember, useKeptOf } from './Remember';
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

const TO_READ_MS = 8000; // it says when to come back
export const ClassScreen: V6Screen = ({ params }) => {
  const data = useClasses(), c = useClass(data, params.session), { t, lib, coach } = useLook(), shell = useShell(), marks = useMarks(c, data.userId, data.academyId), lesson = useLesson(c, data.rows?.teach), kept = useKeptOf(c?.batchId), [busy, setBusy] = useState(false), lock = useRef(false);
  if (data.failed || !data.rows) return <Page title={t('common.classes')}>{data.failed ? <ErrorCard onRetry={data.reload} /> : <Loading />}</Page>;
  if (!c) return <NoClass title={t('common.classes')} asked={params.session} />;
  if (!kept.ready) return <Page title={c.name} sub={`${dayOfClass(lib, c, data.now, data.timezone)} · ${c.hours}`}><Loading /></Page>;
  const reviews = kept.days?.filter(d => d.reviewed) ?? null, toReview = (!!reviews || kept.failed) /* late: not offered before it is known */ && c.over && !c.cancelled && !reviews?.some(d => d.session === c.id);
  const total = c.students.length, minutes = Math.round((Date.parse(c.session.ends_at) - Date.parse(c.session.starts_at)) / 60_000);
  const { teach } = data.rows, early = () => shell.toast(t('class.start-on-its-day'), TO_READ_MS);
  const start = async () => {
    if (lock.current) return; if (!mayStart(c, Date.now())) return early(); // not asked: the server answers it with a 500 (P366)
    lock.current = true; setBusy(true);
    try { await startOne(c); if (lesson.ready && !lesson.failed && lesson.open) void pinStart({ owner: data.userId, academy: data.academyId }, teach, subjectsOf(coach), c); shell.tab('today'); }
    catch (e) { const key = problem(e); if (key === 'classes.changed-meanwhile') early(); else shell.toast(t(key)); }
    lock.current = false; setBusy(false);
  };
  const attendance = () => { if (!total) shell.go(data.manages ? 'addstudents' : 'attendance', data.manages ? { batch: c.batchId } : { session: c.id }); else if (c.cancelled || !attendanceOpen(c.session, data.now.toISOString(), data.timezone)) shell.toast(t(c.cancelled ? 'class.was-cancelled' : 'class.attendance-on-its-day')); else shell.go('attendance', { session: c.id }); };
  return <Page title={c.name} sub={`${dayOfClass(lib, c, data.now, data.timezone)} · ${c.hours}`}>
    <Remember kept={kept} c={c} timeZone={data.timezone} />
    <Card onPress={() => shell.go('plan', { session: c.id })}><Label>{t('class.plan')}</Label><Title>{lesson.plan?.title || t('common.your-plan')}</Title><Quiet>{t('class.minutes-minutes-ready', { minutes })}</Quiet></Card>
    {!!lesson.plan && <DraftNotice pack={lesson.pack} pull={8} />}
    <Card onPress={() => shell.go('prep', { session: c.id })}><Label>{t('class.prepare')}</Label><Title>{t('common.make-it-your-own')}</Title><Quiet>{t('class.add-your-own-plan-or-take-help')}</Quiet></Card>
    <Card onPress={attendance}><Label>{t('common.attendance')}</Label><Title>{total ? t('class.done-of-students-marked', { done: countMarked(marks.done ?? {}, c.students), students: total }) : t('class.no-students-yet')}</Title></Card>
    {!!reviews && <Card onPress={() => shell.go('chist', { batch: c.batchId })}><Between><View style={{ flexShrink: 1 }}><Label>{t('chist.class-history')}</Label><Title>{!reviews.length ? t(data.manages ? 'class.no-reviews-yet' : 'class.none-from-you-yet') /* only the owner is given what a colleague kept */ : reviews.length === 1 ? t('class.one-review') : t('class.count-reviews', { count: reviews.length })}</Title></View><T size={14}>›</T></Between></Card>}
    {toReview && <Btn title={t('class.review-this-class')} onPress={() => shell.review({ class: { sessionId: c.id, batchId: c.batchId } })} style={{ marginTop: 11 }} />}
    {!c.cancelled && !c.over && <Btn kind="main" style={{ marginTop: 21 }} title={t(c.running ? 'class.back-to-the-class' : 'class.start-class')} disabled={busy} onPress={() => { if (c.running) shell.tab('today'); else void start(); }} />}
  </Page>;
};
