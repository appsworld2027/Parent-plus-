// V6-SCR-60, route `chist` (V6.6-CHG-37): what the coach kept about one class. Overview, Moments, Activities. `batch`: which class; left out, the next one.
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTight } from '../../../ui/v6/dock';
import { Chip, T } from '../../../ui/v6/kit';
import { useLook } from '../../../ui/v6/look';
import { Card, Chips, Label, ListRow, Mark, Quiet, SectionTitle, Segments } from '../../../ui/v6/parts';
import { ErrorCard, Loading } from '../../../ui/v6/states';
import { activitiesOf } from '../../classes/activities';
import { useCourse, useGroupFacts, useLesson } from '../../classes/lesson';
import { classFor, classesOf } from '../../classes/model';
import { courseOf, inCourse, monthOffered } from '../../classes/picked';
import { useClasses } from '../../classes/useClasses';
import { useShell } from '../../shell/context';
import { Page } from '../../shell/Frame';
import type { V6Screen } from '../../shell/lane';
import { seen } from '../../shell/seen';
import { AIM, MomentList, ReviewRow, actsOf, aimOf, aimWords, covered, coveredLine, lastFive, momentsOf, needsAttention, useMemory, type ClassDay } from '..';
import { activitiesIn, answeredByReader, classLabels, courseNow, inClass } from './model';
import { NothingYet, useDay, useOpenMoment } from './parts';

type Tab = 'overview' | 'moments' | 'activities';
/** What the coach was looking at, for the way back from a class, a child or an activity. Of one coach, and only while the page is opened for the same class. */
let last: { key: string; picked?: string; tab: Tab } = { key: '', tab: 'overview' };
seen.onForget(() => { last = { key: '', tab: 'overview' }; });
export const ClassHistory: V6Screen = ({ params }) => {
  const { t } = useLook(), shell = useShell(), openMoment = useOpenMoment(), data = useClasses(), rows = data.rows, live = rows?.batches.filter(b => !b.archived_at) ?? [], key = `${data.key} ${params.batch}`;
  const [{ picked, tab }, setSeen] = useState(() => (last.key === key ? last : { key, picked: params.batch, tab: 'overview' as Tab })), look = (now: { picked?: string; tab?: Tab }) => setSeen(was => (last = { ...was, ...now, key }));
  const batch = picked ?? (rows ? classFor(rows, data.now)?.batchId ?? live[0]?.id ?? null : undefined), memory = useMemory(batch), everywhere = useMemory(null), title = t('chist.class-history');
  // The lesson of the class that is on now or comes next: its activities stand in the list before anything was kept about them.
  const near = rows && batch ? classesOf(rows, data.now).filter(x => x.batchId === batch && !x.cancelled) : [], today = near.find(x => x.date === data.today) ?? near.find(x => !x.over) ?? near.at(-1), lesson = useLesson(today, rows?.teach);
  const facts = useGroupFacts(rows?.teach, batch ?? ''), course = useCourse(facts.course);
  if (data.failed || memory.failed) return <Page title={title}><ErrorCard onRetry={() => { data.reload(); memory.again(); }} /></Page>;
  if (!rows || !memory.days) return <Page title={title}><Loading /></Page>;
  // No class exists any more and none was asked for: the one taught last.
  const all = memory.days, days = batch ? all : all.filter(d => d.batch === all.at(-1)?.batch), name = live.find(b => b.id === batch)?.name ?? days.at(-1)?.className, labels = classLabels(live, rows.sessions, data.timezone);
  const now = batch ? courseOf(rows.teach, batch, data.now) : null, plan = courseNow(now, (batch && rows.agreed?.[batch]) || [], course.pack ? monthOffered(course.pack, facts)?.weeks.map(w => w.theme) ?? [] : []);
  // A review from before the course was confirmed says nothing about its weeks; the Roadmap counts the same way. While no course was ever confirmed (`now` is null) there is nothing to have covered: no card.
  const taught = (at: string) => !!batch && inCourse(rows.teach, batch, at), courseDays = days.filter(d => taught(d.startsAt)), courseRows = memory.rows.filter(r => taught(r.starts_at));
  return <Page title={title} sub={name}>
    {live.length > 1 && <View role="group" accessibilityLabel={t('chist.which-class')}><Chips>{live.map(b => <Chip key={b.id} title={labels[b.id]} on={b.id === batch} onPress={() => look({ picked: b.id })} />)}</Chips></View>}
    {!days.length ? <NothingYet title={t('chist.no-reviews-yet')} message={t('chist.no-reviews-message')} /> : <>
      <Segments label={t('chist.what-to-see')} value={tab} onChange={tab => look({ tab })} items={[{ id: 'overview', name: t('chist.overview') }, { id: 'moments', name: t('chist.moments') }, { id: 'activities', name: t('chist.activities') }]} />
      {tab === 'moments' ? <MomentList who items={momentsOf(days)} timeZone={data.timezone} onOpen={openMoment} />
        : tab === 'activities' ? <Activities days={days} lesson={activitiesOf(lesson.plan, lesson.pack)} batch={batch ?? undefined} session={today?.id} />
        : <>
          <LastFive days={days} />
          <Worked days={days} />
          {!!batch && !!everywhere.days && <Attention days={everywhere.days} here={inClass(batch, rows.enrolments, data.today)} />}
          {!!now && plan.weeks.length > 0 && <Card><Label>{t('chist.curriculum-covered')}</Label>{plan.weeks.map((w, i) => { const at = { course: facts.course, month: plan.month, week: i + 1 }, count = covered(courseDays, at), theirs = count > 0 && !answeredByReader(courseRows, at, count);
            return <ListRow key={i} lead={<Mark tone={count ? 'done' : 'waits'}>{i + 1}</Mark>} title={w} sub={theirs ? t(count === 1 ? 'chist.their-covered-one' : 'chist.their-covered', { count }) : coveredLine(count, t)} last={i === plan.weeks.length - 1} />; })}</Card>}
          <SectionTitle>{t('chist.all-classes')}</SectionTitle>{[...days].reverse().map((d, i) => <ReviewRow key={d.session} day={d} timeZone={data.timezone} last={i === days.length - 1} onPress={() => shell.go('crec', { session: d.session, batch: d.batch })} />)}
        </>}
    </>}
  </Page>;
};
/** The first card under the tabs: their 10 is the larger space where cards stand closer. */
const useUnderTabs = () => ({ apart: true, top: useTight() ? 10 : 11 });
function Activities({ days, lesson, batch, session }: { days: readonly ClassDay[]; lesson: readonly { key: string; name: string }[]; batch?: string; session?: string }) {
  const { t } = useLook(), shell = useShell(), all = activitiesIn(days, lesson), under = useUnderTabs();
  return <Card {...under}>{all.map((a, i) => { const said = [...(a.worked ? [t('chist.worked-short', { count: a.worked })] : []), ...(a.not ? [t('chist.not-short', { count: a.not })] : [])].join(' · '), sub = !a.classes ? t('chist.no-moments-yet') : said || (a.moments === 1 ? t('chist.one-moment') : t('chist.count-moments', { count: a.moments })), name = a.name.charAt(0).toLocaleUpperCase() + a.name.slice(1);
    return <ListRow key={a.key} lead={<Mark tone="number">{a.classes}</Mark>} title={name} sub={sub} right="›" last={i === all.length - 1} onPress={() => shell.go('actm', { activity: a.key, name, ...(session && { session }), ...(batch && { batch }) })} />; })}</Card>;
}
function LastFive({ days }: { days: readonly ClassDay[] }) {
  const { t, c } = useLook(), day = useDay(), last = lastFive(days);
  return <Card {...useUnderTabs()}><Label>{t(last.length === 1 ? 'chist.last-class' : 'chist.last-classes', { count: last.length })}</Label>
    <View style={{ flexDirection: 'row', gap: 6, marginTop: 12, marginBottom: 8 }}>{Array.from({ length: 5 }, (_, i) => { const d = last[i]; if (!d) return <View key={i} style={{ flex: 1 }} />; const aim = aimOf(d);
      return <View key={i} accessible accessibilityLabel={`${day.short(d.startsAt)}, ${aimWords(aim, t)}`} style={{ flex: 1, alignItems: 'center' }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, marginBottom: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: aim === 'yes' ? c.good : aim === 'part' ? c.aimPart : c.weekWaits }}><T size={18} weight={800} color={aim === 'yes' ? c.onGood : aim === 'part' ? c.warn : c.ink}>{aim ? AIM[aim] : '–'}</T></View>
        <T size={11.5} line={19.6 / 11.5} color={c.muted} style={{ textAlign: 'center' }}>{day.short(d.startsAt)}</T></View>; })}</View>
    <Quiet>{t('chist.aim-key')}</Quiet></Card>;
}
function Worked({ days }: { days: readonly ClassDay[] }) {
  const { t } = useLook(), all = actsOf(days).filter(a => a.worked || a.not); if (!all.length) return null;
  return <Card><Label>{t('chist.activities')}</Label>{all.map((a, i) => <ListRow key={a.key} title={a.name.charAt(0).toLocaleUpperCase() + a.name.slice(1)} last={i === all.length - 1}
    sub={[...(a.worked ? [t(a.worked === 1 ? 'memory.worked-once' : 'memory.worked-times', { count: a.worked })] : []), ...(a.not ? [t(a.not === 1 ? 'memory.not-once' : 'memory.not-times', { count: a.not })] : [])].join(' · ')} />)}</Card>;
}
/** A child's pattern is judged from all their classes, as on their own page; only the children of this class stand here. */
function Attention({ days, here }: { days: readonly ClassDay[]; here: ReadonlySet<string> }) {
  const { t } = useLook(), shell = useShell(), all = needsAttention(days, t, here); if (!all.length) return null;
  return <Card><Label>{t('chist.needs-attention')}</Label>{all.map((x, i) => <ListRow key={`${x.student} ${x.skill}`} title={`${x.name}, ${x.skill.toLocaleLowerCase()}`} sub={x.sentence} right="›" last={i === all.length - 1} onPress={() => shell.go('student', { student: x.student })} />)}</Card>;
}
