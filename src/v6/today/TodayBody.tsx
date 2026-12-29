// Today, top to bottom, for each stage (02-DESIGN-SPEC.md section 5; the prototype's SC.today). Words, colours and pictures come from the library.
import React, { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import type { AppTextKey } from '../../library';
import type { CoachTypeEntry } from '../../curriculum';
import { Btn, Chip, T, useReducedMotion } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import * as P from '../../ui/v6/parts';
import { ErrorCard } from '../../ui/v6/states';
import { TABS, type RouteName, type Tab } from '../shell/routes';
import { emptyLine, nextStep as stepOf } from '../coachType';
import { drawnSubject } from '../../onboarding/v6Subjects';
import { countdown, secondLine, type TodayView, type UpdateView } from './model';
import { knownFor } from '../classes/teachFacts';
import { DraftNotice, isDraftSport } from '../classes/DraftNotice';
import { useIdeaHistory, useLesson } from '../classes/lesson';
import { roadCard, roadLine, themeOf } from '../classes/picked';
import { ideaOf, type FactRows } from '../classes/picked';
import { peek, splitAccent, splitName } from './teach';
import { useNow } from './useNow';
import { homeStands } from '../../start/stands';
import { Activities } from './Activities';
import { activitiesOf, type ClassActivity } from '../classes/activities';
import type { RecordAsk } from '../shell/sheets';

export type TodayBodyProps = { /** Reads Today again. */ reload?: () => void;
  view: TodayView; /** Questions about timings on their page while they were away. */ asked: number; /** Classes ended here that Today still shows as running. */ ended: readonly string[]; /** The class that is being ended: its button says so. */ ending: string | null; /** The library's words for this type of coach (V6-PER-01 to 13); null: V6's own words. */ entry: CoachTypeEntry | null; /** What the lesson and the idea are chosen from. */ teach: FactRows; userId: string; /** The academy owner. Only they may add students, batches and classes: the database refuses an admin or a staff coach. */ owns: boolean; /** False for an invited coach: growth, the page and the kit are the academy owner's, and their screens refuse. */ grows: boolean; busy: boolean;
  go: (route: RouteName, params?: Record<string, string>) => void; tab: (tab: Tab) => void; onApprove: () => void; onEnd: (sessionId: string) => void; /** "Not yet. Remind me later". */ onLater: () => void;
  /** What the coach did and said in the running class (V6.6-CHG-43). */ during: { done: ReadonlySet<string>; lastTime: (a: ClassActivity) => string | null; onDone: (a: ClassActivity, done: boolean) => void };
  record: (ask: RecordAsk) => void; /** The review of the class that just ended: its card, and whether it is saved (V6.6-CHG-44). */ review: { card: React.ReactNode; saved: boolean };
};
const STATUS = { 2: 'today.status.setup', 3: 'today.status.classes', 4: 'today.status.students', 5: 'today.status.classes', 6: 'today.status.course', 7: 'today.status.classes' } as const;

export function TodayBody(p: TodayBodyProps) {
  const { view, go, tab, userId, owns, grows } = p, { lib, t, c, coach } = useLook(), stage = view.stage;
  const tone = (slot: string, vars: Record<string, string | number> = {}) => lib.toneText(slot, { name: coach.name, ...vars });
  const today = new Date().toISOString().slice(0, 10);
  // Some courses load on demand: nothing is said about a plan or an idea until the subject's own has arrived.
  // The same lesson as on Plan and Class: the one the coach saved, else the one chosen for that class.
  const about = view.live ?? view.next, taught = useMemo(() => about && { id: about.sessionId, batchId: about.batchId, session: { id: about.sessionId, batch_id: about.batchId, starts_at: about.startsAt, ends_at: about.endsAt } }, [about?.sessionId, about?.batchId, about?.startsAt, about?.endsAt]); // eslint-disable-line react-hooks/exhaustive-deps -- the view is made anew each minute
  const known = useMemo(() => p.teach && knownFor(p.teach, taught?.session.starts_at), [p.teach, taught?.session.starts_at]), course = useLesson(taught, known), { facts, pack } = course, plan = course.ready && !course.failed ? course.plan : null, history = useIdeaHistory(stage === 11 ? userId : '');
  // The files of the course come before those that nobody waits for (start/stands.ts).
  const waits = !!taught && !course.ready && !course.failed; useEffect(() => { if (!waits) homeStands(); }, [waits]);
  const idea = useMemo(() => (stage === 11 && pack && history && !p.teach.unread ? ideaOf(pack, facts, userId, today, history)?.title ?? null : null), [stage, pack, facts, history, userId, today, p.teach.unread]);

  const greeting = (text: string, size = 14) => { const [a, name, b] = splitName(text, coach.name); return <T size={size} weight={600}>{a}{!!name && <T size={20} weight={800}>{name}</T>}{b}</T>; };
  const hi = (words: string) => <T size={14} weight={600}>{words}</T>;
  const eyebrow = (key: AppTextKey) => <P.Label color={c.main}>{t(key)}</P.Label>;
  // V6's next-step card. What stands in it is the library's line for this type of coach; V6's own words where there is none. A member of staff has no words of V6's to fall back on: those are about what only the owner may do.
  const step = stepOf(p.entry, stage === 5 && !owns && view.hasTaught ? 7 : stage /* the owner has chosen no course yet, but this coach has met the children (QA-DEF-14015) */, { owns, grows, hasClasses: view.facts.hasClasses, session: (stage === 9 ? view.ended?.id : view.next?.sessionId) ?? null });
  const open = () => { if (!step) return; const at = TABS.find(x => x === step.to); if (at) tab(at); else go(step.to, step.params); };
  const nextStep = (label: AppTextKey, title: AppTextKey, sub: AppTextKey, to: () => void, top = 11) => (step || owns) &&
    <P.Card next onPress={step ? open : to} top={top}>{eyebrow(label)}<P.Title>{step?.title ?? t(title)}</P.Title><P.Quiet>{step?.text ?? t(sub)}</P.Quiet></P.Card>;
  const simple = (title: AppTextKey, sub: AppTextKey, to: () => void, next = false, top = 11, line: { title: string; text: string } | null = null) =>
    <P.Card next={next} onPress={to} top={top}><P.Title>{line?.title ?? t(title)}</P.Title><P.Quiet>{line?.text ?? t(sub)}</P.Quiet></P.Card>;

  const hero = <P.Hero minHeight={238} top={6} padding={[16, 14]} maxWidth={null}>
    <P.BetweenOrUnder style={{ marginBottom: 12, gap: 8 }}>{greeting(tone('today.greeting'))}<P.Tick>{stage === 2 && !owns ? t('common.your-week') : tone(STATUS[stage as keyof typeof STATUS] ?? 'today.status.classes')}</P.Tick></P.BetweenOrUnder>
    <P.HeroMain onPersonalize={() => go('personalise')} onPage={grows && (view.facts.hasClasses || view.facts.hasStudents) ? () => go('page') : undefined} items={[
      { icon: 'week', title: t('common.your-week'), onPress: () => tab('classes') },
      { icon: 'mic', title: t('today.record-feedback'), onPress: () => tab('feedback') },
      { icon: 'bulb', title: t('today.explore-class-activities'), onPress: () => go('ideas') },
      { icon: 'spark', title: t('common.try-this-today'), onPress: () => go('try') }]} />
  </P.Hero>;
  const theme = view.next && !view.live && pack && !p.teach.unread ? themeOf(pack, facts) : null;
  const band = (withSecond: boolean, top: number) => view.next && <Band view={view} theme={theme} chooses={owns} withSecond={withSecond} top={top} go={go} />;
  const addAndDoors = <>
    {owns && <P.AddButtons top={12} items={[{ icon: 'addStudent', title: t('today.add-students'), onPress: () => go('addstudents') }, { icon: 'group', title: t('today.add-a-batch'), onPress: () => go('b_schedule') }]} />}
    <P.Doors top={10} items={[
      { icon: 'week', title: t('today.schedule'), sub: t('today.your-class-calendar'), onPress: () => tab('classes') },
      { icon: 'bulb', title: t('common.ideas'), sub: t('common.activities-inspiration'), onPress: () => go('ideas') },
      ...(grows ? [{ icon: 'growth' as const, title: t('common.growth'), sub: t('common.expand-your-classes'), onPress: () => go('growth') }] : [])]} />
  </>;
  const rhythm = <P.RhythmCard weeks={view.rhythm.weeks} done={view.rhythm.done} planned={view.rhythm.planned} days={view.rhythm.days.map(d => (d === 'done' ? 'done' : d === 'due' ? 'planned' : 'free'))} />;
  // The shared card says nothing until the second week in a row (V6-R-18).
  const rhythmShown = view.rhythm.weeks >= 2;

  if (stage === 2) return <>{hero}
    {owns && nextStep('today.start-here', 'today.tell-us-when-you-teach', 'today.voice-photo-text-or-manual', () => go('b_schedule'), 12)}
    {owns && simple('today.picture-your-students-here', 'today.bring-them-in-when-you-re-ready', () => go('addstudents'), false, 11, emptyLine(p.entry, 'students', stage))}
    {!owns && simple('a_assigned.your-classes', grows ? 'a_assigned.owner-adds' : 'a_assigned.none-yet', () => tab('classes'), false, 12)}{/* the same sentence as on Classes and Feedback (QA-DEF-13486) */}</>;

  if (stage === 8 && view.live) {
    const live = view.live, now = { sessionId: live.sessionId, batchId: live.batchId }, activities = plan ? activitiesOf(plan, pack) : [];
    return <>
      <P.Card key={live.sessionId} next top={12}>{eyebrow('today.class-in-progress')}
        <P.Between style={{ marginVertical: 10 }}><View style={{ flexShrink: 1 }}><P.Title size={22}>{live.batchName}</P.Title><P.Quiet>{t('today.time-now-now', { time: live.hours, now: live.now })}</P.Quiet></View>
          <P.TimeRing share={live.elapsed} value={String(live.minutesLeft)} unit={t('today.minutes-min', { minutes: '' })} label={t('today.minutes-min', { minutes: live.minutesLeft })} /></P.Between>
        <P.Quiet style={{ marginBottom: 10 }}>{live.students ? t('today.done-of-students-marked-present', { done: live.marked, students: live.students }) : t(live.allPaused ? 'feedback.all-paused' : 'class.no-students-yet')}</P.Quiet>
        <P.Together>
          {/* The database refuses an administrator (QA-DEF-13318). */}
          {(owns || !grows) && live.students > 0 && <Btn small rows kind="main" title={t('today.mark-attendance')} onPress={() => go('attendance', { session: live.sessionId })} />}
          {/* Nobody to mark: the owner adds the children, as from the class itself (QA-DEF-14009). */}
          {owns && !live.students && !live.allPaused && <Btn small rows kind="main" title={t('today.add-students')} onPress={() => go('addstudents', { batch: live.batchId })} />}
          <Btn small rows title={t('today.moment')} onPress={() => p.record({ way: 'photo', class: now })} />
          <Btn small rows title={t('today.quick-note')} onPress={() => p.record({ way: 'text', class: now })} />
          <Btn small rows title={t(p.ending === live.sessionId ? 'auth.please-wait' : 'today.end-class')} disabled={p.busy || p.ended.includes(live.sessionId)} onPress={() => p.onEnd(live.sessionId)} />
        </P.Together>
      </P.Card>
      {/* The stages of the lesson (V6-GAP-23). A plan of the coach's own words has none: then the plan itself. */}
      {plan && activities.length > 0 ? <Activities activities={activities} done={p.during.done} lastTime={p.during.lastTime} onPlan={() => go('plan', { session: live.sessionId })} onDone={p.during.onDone} onOpen={a => go('actm', { activity: a.key, name: a.name, batch: live.batchId, session: live.sessionId })} onRecord={a => p.record({ class: now, activity: { key: a.key, name: a.name } })} />
        : plan && <P.Card onPress={() => go('plan', { session: live.sessionId })}><P.Label>{t('common.your-plan')}</P.Label><P.Title>{`${plan.title} · ${peek(plan)}`}</P.Title><P.Quiet>{t('today.tap-to-peek-while-you-teach')}</P.Quiet></P.Card>}
      {plan && <DraftNotice pack={course.pack} />}
      {course.failed && <ErrorCard part onRetry={() => { p.reload?.(); course.retry(); }} />}
    </>;
  }

  if (stage === 9) {
    const [a, b] = splitAccent(tone('class.done.title', { count: view.rhythm.done }), String(view.rhythm.done)), next = view.next;
    return <>
      <P.Hero minHeight={190} top={6} over={hi(tone('class.done.greeting'))} title={a} accentTitle={b}>{view.attendanceSaved && <P.Tick size={12.5}>{t('today.attendance-saved')}</P.Tick>}</P.Hero>
      {/* Someone who does not teach has another next step than a review (src/library/data/coach-types). */}
      {step && step.to !== 'feedback' ? <P.Card next top={12} onPress={open}>{eyebrow('today.next-2-minutes')}<P.Title>{step.title}</P.Title><P.Quiet>{step.text}</P.Quiet>
        <P.Space /><View style={{ alignSelf: 'flex-start', paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: 'transparent', backgroundColor: c.main }}><T size={12.5} weight={700} color={c.onMain}>{t('today.open')}</T></View></P.Card>
        : <>{p.review.card}{p.review.saved && <P.LinkCard title={t('today.tell-the-parents')} sub={t('today.you-approve-every-message')} onPress={() => go('feedback', { session: view.ended!.id, pane: 'msg' })} />}</>}
      {rhythm}
      {next && <P.Card onPress={() => go('plan', { session: next.sessionId })}><P.Label>{t(view.tomorrow ? 'today.tomorrow' : 'today.next-class')}</P.Label>
        <P.Title>{plan ? `${next.label} · ${plan.title}` : next.label}</P.Title>{plan && <P.Quiet>{t('today.plan-is-ready')}</P.Quiet>}</P.Card>}
      {plan && <DraftNotice pack={course.pack} pull={8} />}
      {addAndDoors}</>;
  }

  if (stage === 10) return <>
    <P.Card next top={12}>{eyebrow('today.ready-for-your-approval')}
      <P.Title>{view.updates.length === 1 ? t('today.one-update-is-waiting') : t('today.count-updates-are-waiting', { count: view.updates.length })}</P.Title><P.Quiet>{t('today.nothing-is-sent-until-you-say-so')}</P.Quiet>
      {/* Only words that "send all" would send are shown here; a note that needs a look is read in the review. */}
      {view.updates.filter((u: UpdateView) => u.sendable).map(u => <P.ListRow key={u.id} title={u.name ?? t('common.whole-group')} sub={u.text} />)}
      <P.Together style={{ marginTop: 8 }}>
        {p.owns && <Btn small rows kind="main" title={t(p.busy && !p.ending ? 'auth.please-wait' : 'today.approve-and-send-all')} disabled={p.busy} onPress={p.onApprove} />}
        <Btn small rows kind={p.owns ? undefined : 'main'} title={t('today.review-one-by-one')} onPress={() => go('review')} />
      </P.Together>
    </P.Card>
    {band(false, 11)}{addAndDoors}</>;

  if (stage === 11) {
    const [a, b] = splitAccent(tone('back.recent.title'), 2);
    return <>
      <P.Hero minHeight={190} top={6} over={hi(t('today.welcome-back-name'))} title={a} accentTitle={b} />
      <P.Card top={12}><P.Label>{t('today.while-you-were-away')}</P.Label>
        <P.ListRow lead={<P.Mark>✓</P.Mark>} title={t('today.everything-is-safe')} sub={t('today.classes-students-notes')} last={!idea && !p.asked} />
        {p.asked > 0 && <P.ListRow lead={<P.Mark>💬</P.Mark>} title={p.asked === 1 ? t('today.asked-timings-once') : t('today.asked-timings', { count: p.asked })} sub={t('today.asked-on-your-page')} last={!idea} />}
        {idea && <P.ListRow lead={<P.Mark>💡</P.Mark>} title={t('today.a-new-idea-for-your-next-class')} sub={idea} last />}
      </P.Card>
      {idea && <DraftNotice pack={course.pack} pull={8} />}
      {band(false, idea && isDraftSport(course.pack) ? 8 : 11) /* the notice and the band both keep 8, also where cards stand closer */}{addAndDoors}</>;
  }

  if (stage === 12) {
    const [a, b] = splitAccent(tone('back.long.title'), '. ');
    return <>
      <P.Hero minHeight={170} top={6} over={hi(tone('today.greeting'))} title={a} accentTitle={b} titleSize={26} />
      {/* A next class is promised only where there is one (QA-DEF-14420). */}
      {view.next || (step && step.to !== 'plan') ? simple('today.pick-up-with-your-next-class', 'today.your-plan-is-ready-when-you-are', step ? open : () => go('plan', view.next ? { session: view.next.sessionId } : {}), true, 12, step)
        : owns ? simple('today.tell-us-when-you-teach', 'today.voice-photo-text-or-manual', () => go('b_schedule'), true, 12) : simple('a_assigned.your-classes', grows ? 'a_assigned.owner-adds' : 'a_assigned.none-yet', () => tab('classes'), true, 12)}
      {owns && !!view.next && simple('today.my-schedule-changed', 'today.update-your-week-in-one-minute', () => go('b_schedule'))}
      {simple('today.not-yet-remind-me-later', 'today.we-won-t-nag-promise', p.onLater)}
      <P.Quiet center style={{ marginTop: 10 }}>{t('today.nothing-was-deleted-students-classes-and-not')}</P.Quiet></>;
  }

  const confirmed = !!view.course;
  // V6 breaks "Week 1 of 4 | is ready" after the number of weeks.
  const ready = view.course ? (view.course.week === 1 ? tone('roadmap.ready') : t('today.week-n-of-4-is-ready', { week: view.course.week })).replace(/(of 4) /, '$1\n') : null;
  // Under a card the gap is the card's 11; under the clock band it is the band's 8.
  const road = view.facts.hasClasses && <P.RoadmapBand course={facts.course} top={stage === 5 || (stage === 7 && rhythmShown) ? 11 : 8}
    title={ready ?? (facts.course === coach.subject && drawnSubject(facts.course) ? lib.themeText('roadmap.title') : t(roadCard(facts.course)))}
    sub={t(roadLine(facts.course))} action={t(confirmed ? 'today.open' : 'today.explore')} onPress={() => go('roadmap')} />;
  if (stage === 4) return <>{hero}
    {nextStep('common.next-step', 'today.turn-them-into-a-class', 'today.tell-us-when-you-teach-and-we-group-everyone', () => go('b_schedule'), 12)}
    <P.Card><P.Label>{t('today.your-students')}</P.Label><P.Chips style={{ marginTop: 6 }}>{view.studentNames.map((n, i) => <Chip key={i} title={n} />)}</P.Chips></P.Card>
    {addAndDoors}</>;

  return <>{hero}
    {stage === 6 && nextStep('common.next-step', 'today.add-your-first-students', 'today.your-course-is-ready-for-them', () => go('addstudents'), 12)}
    {band(stage >= 5, stage === 6 ? 11 : 12)}
    {stage === 5 && nextStep(!step || step.to === 'roadmap' ? 'common.make-it-yours' : 'common.next-step', 'today.pick-a-course-for-these-classes', 'today.a-ready-to-review-plan-that-fits-your-style', () => go('roadmap'))}
    {stage === 7 && rhythm}
    {road}
    {stage === 7 && <><P.SectionTitle>{t('today.explore-what-s-ready-for-you')}</P.SectionTitle><P.Rail items={([
      ['📊', 'common.your-coaching-business-at-a-glance', 'glance'], ['🗓', 'today.smart-schedule-observations', 'observe'], ['🚀', 'today.business-growth-simulator', 'sim'],
      ['🪪', 'today.marketing-kit-poster-brochure-card', 'kit'], ['💡', 'today.try-this-out', 'try'], ['🎯', 'today.your-4-week-roadmap', 'roadmap']] as const)
      
      .filter(([, , to]) => grows || !OWNERS.includes(to)).map(([icon, key, to]) => ({ icon, title: t(key), onPress: () => go(to) }))} /></>}
    {addAndDoors}</>;
}

const OWNERS: readonly string[] = ['glance', 'sim', 'kit'];

/** The accent band: its clock ticks by itself, so the rest of Today is not drawn again each second. */
function Band({ view, theme, chooses, withSecond, top, go }: { view: TodayView; theme: string | null; chooses: boolean; withSecond: boolean; top: number; go: TodayBodyProps['go'] }) {
  const { t } = useLook(), calm = useReducedMotion(), now = useNow(calm), next = view.next!; // V6-R-08, 02-DESIGN-SPEC section 8
  const second = withSecond ? secondLine(view.stage, next.students, next.hasCourse, chooses, view.courseUnknown) : null;
  return <P.NextClassBand top={top} title={t('today.next-class')} timer={t('today.in-countdown', { time: countdown(Date.parse(next.startsAt) - now, calm) })} time={next.label} theme={theme ? t('today.theme', { theme }) : undefined}
    sub={second ? t(second.key, { students: second.students }) : undefined} opens={t('today.next-class-open-plan')} onPress={() => go('plan', { session: next.sessionId })} />;
}
