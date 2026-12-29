// V6-SCR-16 to 20: Your plan, Prepare your class, Try this today, Ideas, Course roadmap. Words come from the library, lessons from the course.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import { PICTURES, type AppTextKey } from '../../library';
import { Btn, Chip, FieldBox, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { ActivityCard, Banner, Card, Chips, Hero, Label, LinkCard, ListRow, Mark, Quiet, Space, Title } from '../../ui/v6/parts';
import { drawnSubject } from '../../onboarding/v6Subjects';
import { Gradient, underLine } from '../../ui/v6/pictures';
import { Sheet } from '../../ui/v6/Sheet';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { KEPT, dropPlan } from '../outbox';
import { useShell, useUnsaved } from '../shell/context';
import { Page } from '../shell/Frame';
import type { V6Screen } from '../shell/lane';
import { NoClass, useClass } from './ClassScreen';
import { CourseHeld, DraftNotice, isDraftSport } from './DraftNotice';
import { OWN_MAX, addIdea, agesOf, asideIdea, confirmCourse, historyNow, keepIdea, saveOwn, subjectsOf, useClassFacts, useCourses, useIdea, useIdeaHistory, useLesson, useOffered } from './lesson';
import { savedIdeas } from '../../teaching';
import { SavedIdeas, ideasOf } from './SavedIdeas';
import { COURSE_STYLES, classFor, type CourseStyle } from './model';
import { type Month } from './month';
import { batchFacts, courseOf, inCourse, ideaOf, madeForYounger, monthOffered, noClass, noIdeasForAges, noneForAges, roadLine, roadTitle, stepsOf, weeksFit, whyNoIdea } from './picked';
import { saveStyle } from './service';
import { ClassQuestions } from './ClassQuestions';
import { Remember, useKeptOf } from './Remember';
import { covered } from '../memory';
import { useTight } from '../../ui/v6/dock';
import { useClasses, type Classes } from './useClasses';
import { dayOfClass } from './day';

const today = () => new Date().toISOString().slice(0, 10); // the same day Today uses for its idea
export const PlanScreen: V6Screen = ({ params }) => {
  const data = useClasses(), c = useClass(data, params.session), { t, lib } = useLook(), shell = useShell(), lesson = useLesson(c, data.rows?.teach), { idea } = useIdea(data.userId, data.rows?.teach, c?.session), kept = useKeptOf(c?.batchId), title = t('common.your-plan');
  if (data.failed || lesson.failed) return <Page title={title}><ErrorCard onRetry={() => { data.reload(); lesson.retry(); }} /></Page>;
  if (data.rows && !c) return <NoClass title={title} asked={params.session} />;
  if (!c || !lesson.ready || !kept.ready) return <Page title={title}><Loading /></Page>;
  const { plan, pack, own } = lesson, sub = `${dayOfClass(lib, c, data.now, data.timezone)}, ${c.hours}`, draft = isDraftSport(pack);
  return <Page title={title} sub={sub}>
    {plan && <><Hero minHeight={150} top={4} maxWidth={300}><HeroWords label={t('common.theme')} title={plan.title} sub={agesOf(pack!, plan) ? t('plan.minutes-minutes-ages-ages', { minutes: plan.minutes, ages: agesOf(pack!, plan) }) : t('try.minutes-minutes', { minutes: plan.minutes })} /></Hero><View style={{ height: 12 }} /></>}
    {plan && madeForYounger(pack!, lesson.facts) && <Banner>{t('plan.none-for-ages')}</Banner>}
    {lesson.stale && <Banner>{t('plan.saved-no-longer-fits')}</Banner>}
    <Remember kept={kept} c={c} timeZone={data.timezone} top={plan ? 0 : 6} under={11} />{/* the plan opens with it (V6.6-CHG-47) */}
    {!!own && <Card top={plan ? 0 : 6}><Label>{t('plan.your-own-plan')}</Label><T style={{ marginTop: 4 }}>{own}</T></Card>}
    {plan ? <>{plan.stages.map((s, i) => <ListRow key={i} lead={<Mark tone="number" size={12}>{`${s.minutes}′`}</Mark>} title={s.title} sub={s.steps.join(' ')} />)}
      <Card><Label>{t('plan.you-ll-need')}</Label><Chips>{plan.materials.map(m => <Chip key={m} title={m} />)}</Chips></Card><DraftNotice pack={pack} /></>
      : !own && <EmptyCard title={t('plan.no-plan-yet')} message={t(noneForAges(pack!, lesson.facts) ? 'plan.none-for-ages' : 'class.add-your-own-plan-or-take-help')} />}
    <Btn kind="main" title={t('common.make-it-your-own')} onPress={() => shell.go('prep', { session: c.id })} style={{ marginTop: plan && draft ? 0 : 11 }} />
    {idea && <Card top={21} style={{ marginBottom: 11 }} onPress={() => shell.go('try', { session: c.id })}><Label>{t('common.try-this-today')}</Label><Title>{idea.title}</Title></Card>}
    <CourseHeld course={lesson.facts.course} />
    {data.manages && !!data.rows && courseOf(data.rows.teach, c.batchId, data.now)?.confirmed && !weeksFit(pack!, lesson.facts, data.rows?.agreed?.[c.batchId] ?? []) && <Card style={{ marginBottom: 11 }} onPress={() => shell.go('roadmap')}><Title>{t('plan.weeks-no-longer-fit')}</Title><Quiet>{t('plan.weeks-no-longer-fit-message')}</Quiet></Card>}
    <ClassQuestions data={data} c={c} pack={pack!} facts={lesson.facts} />
  </Page>;
};
function HeroWords({ label, title, sub }: { label: string; title: string; sub: string }) {
  const { c } = useLook();
  return <><Label color={c.accent}>{label}</Label><T accessibilityRole="header" size={26} weight={800} line={1.03} track={-0.03} style={{ marginTop: 6, marginBottom: 12 }}>{title}</T><Quiet>{sub}</Quiet></>;
}

export const PrepScreen: V6Screen = ({ params }) => {
  const data = useClasses(), c = useClass(data, params.session), { t, lib, coach } = useLook(), scale = lib.look.textScale, shell = useShell(), lesson = useLesson(c, data.rows?.teach), title = t('prep.prepare-your-class');
  const [text, setText] = useState<string | null>(null), [busy, setBusy] = useState(false), shown = text ?? lesson.refused ?? lesson.own, dirty = shown.trim() !== lesson.own.trim(), { idea } = useIdea(data.userId, data.rows?.teach, c?.session);
  /** The saved version the coach saw when they began to type: a plan read again meanwhile, from another phone, is never saved over unseen. */
  const began = useRef<number | null>(null), type = (words: string) => { began.current ??= lesson.version; setText(words); };
  useUnsaved(dirty);
  if (data.failed || lesson.failed) return <Page title={title}><ErrorCard onRetry={() => { data.reload(); lesson.retry(); }} /></Page>;
  if (data.rows && !c) return <NoClass title={title} asked={params.session} onLeave={() => { void dropPlan(data.userId, params.session!); }} />;
  if (!c || !lesson.ready) return <Page title={title}><Loading /></Page>;
  const save = async () => {
    if (!shown.trim() && !lesson.own.trim()) { shell.toast(t('prep.write-first')); return; }
    setBusy(true); setText(shown); // the words stay in the box whatever the answer is
    const end = await saveOwn({ owner: data.userId, academy: data.academyId }, data.rows!.teach!, subjectsOf(coach), lesson.pack!, c, lesson.saved, shown, began.current ?? lesson.version).catch((e: { code?: unknown }) => (e.code === 'P0409' ? 'changed' as const : 'no' as const));
    setBusy(false); if (end !== 'gone') /* what became of it is said where it was sent */ shell.toast(t(end === 'saved' ? (shown.trim() ? 'prep.plan-saved' : 'prep.words-gone') : end === 'kept' ? KEPT() : end === 'changed' ? 'outbox.plan-refused-message' : 'prep.not-saved')); if (end !== 'no') { began.current = null; lesson.retry(); data.reload(); /* the lesson was chosen from the facts of now: the page shows them too */ }
  };
  return <Page title={title} sub={`${dayOfClass(lib, c, data.now, data.timezone)} · ${c.hours}`}>
    <T accessibilityRole="header" size={32} weight={700} track={-0.03} style={{ marginTop: 6, marginBottom: 6 }}>{t('prep.make-it-your-own')}</T><Quiet>{t('common.your-plan')}</Quiet>
    <View style={{ marginTop: 6, marginBottom: 16.5 }}><FieldBox showLabel={false} label={t('common.your-plan')} placeholder={t('prep.what-would-you-like-to-teach')} value={shown} onChangeText={type} multiline numberOfLines={4} maxLength={OWN_MAX} style={{ minHeight: 102.4 * scale }} /></View>
    <Btn kind="main" title={t('prep.save-my-plan')} disabled={busy} onPress={() => { void save(); }} />
    {idea && <ActivityCard title={t('prep.a-little-help-if-you-like')} sub={idea.title} onPress={() => shell.go('try', { session: c.id })} />}
    <Card onPress={() => shell.go('roadmap')}><Title>{t('prep.a-ready-to-review-course')}</Title><Quiet>{t('prep.make-it-fit-your-teaching-style')}</Quiet></Card>
    <DraftNotice pack={lesson.pack} /><CourseHeld course={lesson.facts.course} />
    <Quiet style={{ marginTop: isDraftSport(lesson.pack) ? 0 : 11 }}>{t('prep.the-assistant-only-suggests-you-edit-you-dec')}</Quiet>
  </Page>;
};

/** The class an idea is for: the one whose plan it was opened from, else the next one. */
const useNext = ({ rows, now }: Classes, asked?: string) => useMemo(() => rows && ((asked && classFor(rows, now, asked)) || classFor(rows, now)), [rows, now, asked]);
export const TryScreen: V6Screen = ({ params }) => {
  const data = useClasses(), next = useNext(data, params.session), facts = useClassFacts(data.rows?.teach, next?.session), { pack, idea, ready, failed, retry } = useIdea(data.userId, data.rows?.teach, next?.session), { t, lib, coach } = useLook(), shell = useShell(), history = useIdeaHistory(data.userId), [busy, setBusy] = useState(false), title = t('common.try-this-today');
  if (data.failed || failed || data.rows?.teach?.unread) return <Page title={title}><ErrorCard onRetry={() => { data.reload(); retry(); }} /></Page>;
  if (!pack || !ready || !data.rows) return <Page title={title}><Loading /></Page>;
  if (!idea) return <Page title={title}><EmptyCard title={t('try.nothing-yet')} message={t(whyNoIdea(pack, facts, data.userId, today(), history ?? []))} /></Page>;
  const steps = stepsOf(idea, t);
  const aside = async () => {
    setBusy(true); const ok = await asideIdea(idea.id, today()), after = ok ? await historyNow(data.userId) : null; setBusy(false);
    // What stands there now, chosen as this screen chooses it from what was saved, never foretold (QA-DEF-13586).
    const other = after && ideaOf(pack, facts, data.userId, new Date().toISOString().slice(0, 10), after), left = !after || (!!other && other.id !== idea.id); shell.toast(t(!ok ? 'prep.not-saved' : left ? 'try.put-aside' : 'try.put-aside-last')); };
  const add = async () => {
    if (!next) { shell.toast(t('try.add-a-class-first')); return; }
    setBusy(true); const ok = await addIdea({ academy: data.academyId }, data.rows!.teach!, subjectsOf(coach), next, idea); setBusy(false); if (!ok) data.reload(); // it may be for the ages of before: then another one takes its place
    shell.toast(ok ? t('try.added-to-day-s-plan', { day: lib.text(`try.${next.day.toLowerCase()}` as AppTextKey) }) : t('prep.not-saved'));
  };
  return <Page title={title} sub={t('try.minutes-minutes', { minutes: idea.minutes })}>
    {noIdeasForAges(pack, facts) && <Banner>{t('try.for-younger')}</Banner>}{/* made for younger children: said here as on Your plan (QA-DEF-14460) */}
    <ActivityCard picture={idea.tags?.pictureId === `activity/${coach.home}`} tag={next ? t('try.new-for-your-next-class') : undefined /* there is none (QA-DEF-13855) */} title={idea.title} sub={idea.objective} />
    <Card apart><Label>{t('try.how-to-run-it')}</Label>{steps.map((s, i) => <ListRow key={i} lead={<Mark tone="number">{i + 1}</Mark>} plain={s} last={i === steps.length - 1} />)}</Card>
    <Card><Label>{t('try.why-it-works')}</Label><T style={{ marginTop: 4 }}>{idea.objective}</T></Card>
    <DraftNotice pack={pack} /><CourseHeld course={facts.course} />
    <Btn kind="main" title={t('try.add-to-my-next-class')} disabled={busy} onPress={() => { void add(); }} style={{ marginTop: isDraftSport(pack) ? 0 : 11 }} />
    <View testID="v6-aside" style={{ marginTop: 10 }}><Btn title={t('try.not-for-me')} disabled={busy} onPress={() => { void aside(); }} /></View>
    <View testID="v6-ways"><Card><Label>{t('try.easier')}</Label><T style={{ marginTop: 4, marginBottom: 10 }}>{idea.easier}</T><Label>{t('try.harder')}</Label><T style={{ marginTop: 4 }}>{idea.harder}</T></Card></View>
  </Page>;
};

const NONE: never[] = [];
export const IdeasScreen: V6Screen = () => {
  const data = useClasses(), { userId } = data, next = useNext(data), facts = useClassFacts(data.rows?.teach, next?.session), { pack, idea, more, ready, failed, retry } = useIdea(userId, data.rows?.teach, next?.session), history = useIdeaHistory(userId), { t } = useLook(), shell = useShell(), offered = useOffered({ teach: data.rows?.teach, batches: data.rows?.batches ?? NONE }, pack, facts), [now, setNow] = useState<string[]>([]), [list, setList] = useState(false);
  const saved = ideasOf([...new Set([...now, ...savedIdeas(history ?? [])])], offered, t);
  const keep = async (id: string) => { const ok = await keepIdea(id, today()); if (ok) setNow(ids => [id, ...ids.filter(x => x !== id)]); shell.toast(t(ok ? 'ideas.saved-to-your-ideas' : 'prep.not-saved')); };
  if (list) return <SavedIdeas ideas={saved} onBack={() => setList(false)} />;
  return <Page title={t('common.ideas')} sub={t('common.activities-inspiration')}>{failed || data.failed || data.rows?.teach?.unread ? <ErrorCard onRetry={() => { data.reload(); retry(); }} /> : !ready ? <Loading /> : <>
    {(idea || more.length > 0) && noIdeasForAges(pack!, facts) && <Banner>{t('try.for-younger')}</Banner>}
    {idea && <ActivityCard tag={t('common.try-this-today')} title={idea.title} sub={idea.objective} onPress={() => shell.go('try')} />}
    {!idea && !more.length && <EmptyCard title={t('try.nothing-yet')} message={t(whyNoIdea(pack!, facts, userId, today(), history ?? []))} />}
    {more.map(a => <Card key={a.id} onPress={() => { void keep(a.id); }}><Title>{a.title}</Title><Quiet>{a.objective}</Quiet></Card>)}
    {saved.length > 0 && <LinkCard title={t('ideas.your-saved-ideas')} sub={saved.length === 1 ? t('ideas.one-saved') : t('ideas.count-saved', { count: saved.length })} onPress={() => setList(true)} />}{(idea || more.length > 0) && <DraftNotice pack={pack} />}<CourseHeld course={facts.course} /></>}</Page>;
};

export const RoadmapScreen: V6Screen = () => {
  const data = useClasses(), kept = useKeptOf(null), { t, coach } = useLook(), shell = useShell(), subjects = coach.subjects ?? [coach.subject], own = noClass(subjects);
  const teach = data.rows?.teach, live = data.rows?.batches.filter(b => !b.archived_at) ?? [], factsOf = (id: string) => (teach ? batchFacts(teach, subjects, id, data.now) : own), all = live.map(b => factsOf(b.id).course);
  const { packs, ready, failed, retry } = useCourses([own.course, ...all]), monthOf = (id: string) => { const f = factsOf(id); return monthOffered(packs[f.course], f); };
  // A class whose four weeks are over gets the next month to look at, if the course has other weeks for it.
  const now4 = (id: string) => (teach ? courseOf(teach, id, data.now) : null), due = (id: string) => { const now = now4(id); return !!now && !now.confirmed && !!monthOf(id); };
  // Title, weeks and pictures speak of one class: the first that waits for a course and can get one, else the first.
  const unfit = !ready ? [] : live.filter(b => now4(b.id)?.confirmed && !weeksFit(packs[factsOf(b.id).course], factsOf(b.id), data.rows?.agreed?.[b.id] ?? [])), outdated = unfit.filter(b => monthOf(b.id)), waiting = live.filter(b => !data.rows?.courses.includes(b.id) || unfit.includes(b) || (ready && due(b.id))), first = (ready && waiting.find(b => monthOf(b.id))) || waiting[0] || live[0], about = first ? factsOf(first.id) : own;
  const [style, setStyle] = useState<CourseStyle | null>(null), [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), lock = useRef(false), title = t(roadTitle(about.course)), sub = t(roadLine(about.course));
  useEffect(() => { if (data.rows) setStyle(now => now ?? data.rows!.style); }, [data.rows]);
  if (data.failed || failed || teach?.unread) return <Page title={title} sub={sub}><ErrorCard onRetry={() => { data.reload(); retry(); }} /></Page>;
  if (!data.rows || !ready || !kept.ready) return <Page title={title} sub={sub}><Loading /></Page>;
  const rows = data.rows, pack = packs[about.course], sport = [pack, ...live.map(b => packs[factsOf(b.id).course])].find(isDraftSport) ?? pack;
  const confirmed = live.length > 0 && !waiting.length, chosen = style ?? rows.style;
  // Classes of different subjects, ages or kit can get different months; a class no month fits gets none.
  const offers: { pack: typeof pack; month: Month; classes: typeof live; months: Month[] }[] = [], weeksOf = (m: Month) => JSON.stringify(m.weeks.map(w => w.theme)), none: typeof live = [];
  for (const b of waiting) { const month = monthOf(b.id), from = packs[factsOf(b.id).course], same = month && offers.find(o => o.pack === from && weeksOf(o.month) === weeksOf(month)); if (same) { same.classes.push(b); same.months.push(month!); } else if (month) offers.push({ pack: from, month, classes: [b], months: [month] }); else none.push(b); }
  const shown = live.length ? offers[0]?.month ?? live.map(b => monthOf(b.id)).find(Boolean) ?? null : monthOffered(pack, about);
  // Once every class has its course, what parents were given is shown, not what would be chosen today; classes with different weeks each under their names (QA-DEF-13503).
  /** The weeks a class has: those its parents were given, else those it is offered. */
  const weeksFor = (b: (typeof live)[number]) => (!waiting.includes(b) && rows.agreed?.[b.id]?.length ? rows.agreed[b.id] : monthOf(b.id)?.weeks.map(w => w.theme) ?? []);
  const months: { names: string[]; weeks: string[]; classes: typeof live }[] = [];
  if (confirmed) for (const b of live) { const weeks = weeksFor(b); if (!weeks.length) continue; const same = months.find(m => JSON.stringify(m.weeks) === JSON.stringify(weeks)); if (same) { same.names.push(b.name); same.classes.push(b); } else months.push({ names: [b.name], weeks, classes: [b] }); }
  else if (shown) months.push({ names: [], weeks: shown.weeks.map(w => w.theme), classes: live.filter(b => JSON.stringify(weeksFor(b)) === weeksOf(shown)) });
  /** Classes held in this week of the month these weeks stand for, whose coach said that the aim was reached or partly reached: nothing else counts (V6.6-CHG-48, V6-R-88).
   *  What was taught before a course was confirmed belongs to none of its weeks. Dates of a class that was joined into this one belong to the course of that class. */
  const done = (classes: typeof live, week: number) => classes.reduce((n, b) => { const f = factsOf(b.id); return n + covered((kept.days ?? []).filter(d => d.batch === b.id && !!teach && inCourse(teach, b.id, d.startsAt)), { course: f.course, month: (f.block ?? 0) + 1, week }); }, 0);
  const names: Record<CourseStyle, string> = { playful: t('common.playful'), structured: t('roadmap.structured'), exam: t('roadmap.exam-focused') };
  const pick = (s: CourseStyle) => { const before = chosen; setStyle(s); void saveStyle(s).then(() => data.reload(), () => { setStyle(before); shell.toast(t('prep.not-saved')); }); };
  const use = async () => {
    if (lock.current) return; lock.current = true; setBusy(true); setError('');
    const done = await Promise.all(offers.flatMap(o => o.classes.map((b, i) => confirmCourse(o.pack, o.months[i], b.id, new Date()).catch(() => false))));
    if (done.every(Boolean)) { setAsking(false); shell.toast(t('roadmap.course-confirmed')); } else setError(t('roadmap.not-confirmed'));
    data.reload(); lock.current = false; setBusy(false);
  };
  return <Page title={title} sub={sub}>
    <RoadPanel course={about.course} title={t('roadmap.your-4-week-plan')} sub={t('roadmap.a-ready-plan-you-can-make-your-own')} />
    {months.map((m, n) => <React.Fragment key={n}>{months.length > 1 && <Label>{m.names.join(', ')}</Label>}
      {m.weeks.map((theme, i) => <WeekRow key={i} lead={<Mark tone={confirmed && i === 0 ? 'done' : 'number'}>{i + 1}</Mark>} title={t('profprev.week', { n: i + 1 })} theme={theme} covered={done(m.classes, i + 1)} />)}</React.Fragment>)}
    <Card><Label>{t('roadmap.make-it-fit-your-style')}</Label><Chips>{COURSE_STYLES.map(s => <Chip key={s} title={names[s]} on={s === chosen} onPress={() => pick(s)} />)}</Chips></Card>
    <DraftNotice pack={sport} /><CourseHeld course={about.course} />
    {outdated.length > 0 && <Banner>{t('roadmap.weeks-no-longer-fit', { classes: outdated.map(b => b.name).join(', ') })}</Banner>}
    {none.length > 0 && <Banner>{t('roadmap.none-fits', { classes: none.map(b => b.name).join(', ') })}</Banner>}
    {confirmed ? <Banner tone="good" top={isDraftSport(sport) ? 0 : 11}>{t('roadmap.course-confirmed-style', { style: names[chosen] })}</Banner>
      : data.manages ? (!live.length || offers.length > 0) && <Btn kind="main" style={{ marginTop: isDraftSport(sport) ? 0 : 11 }} title={t('roadmap.use-this-course')} onPress={() => { if (live.length) setAsking(true); else shell.go('b_schedule'); }} />
      : <Quiet style={{ marginTop: 11 }}>{t('a_assigned.owner-confirms')}</Quiet>}
    <Sheet visible={asking} onClose={() => setAsking(false)} title={t('roadmap.use-this-course')}>
      {offers.map((o, n) => <React.Fragment key={o.classes[0].id}><Quiet style={{ marginTop: 6 }}>{t('roadmap.parents-will-see', { classes: o.classes.map(b => b.name).join(', ') })}</Quiet>
        {/* once for each sport */ offers.findIndex(x => x.pack === o.pack) === n && <DraftNotice pack={o.pack} />}{/* why these are general weeks, before parents get them (QA-DEF-13569) */ [...new Set(o.classes.map(b => factsOf(b.id).course))].map(course => <CourseHeld key={course} course={course} />)}
        <Card top={12}><Label>{t('classes.parents-will-read')}</Label>{o.month.weeks.map((w, i) => <Quiet key={i} style={{ marginTop: 4 }}>{`${t('profprev.week', { n: i + 1 })} · ${w.theme}`}</Quiet>)}</Card></React.Fragment>)}
      <View style={{ marginTop: 14, gap: 10 }}>{!!error && <Banner top={0}>{error}</Banner>}<Btn kind="main" title={t('roadmap.approve-the-course')} disabled={busy} onPress={() => { void use(); }} /><Btn title={t('classes.not-now')} onPress={() => setAsking(false)} /></View>
    </Sheet>
  </Page>;
};
/** A week, and under it in how many classes it was covered. */
function WeekRow({ lead, title, theme, covered: n }: { lead: React.ReactNode; title: string; theme: string; covered: number }) {
  const { t, c } = useLook(), tight = useTight(); if (!n) return <ListRow lead={lead} title={title} sub={theme} />;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: tight ? 8 : 12, borderBottomWidth: 1, borderBottomColor: c.line }}>{lead}<View style={{ flex: 1 }}><T weight={700}>{title}</T><Quiet>{theme}</Quiet><Quiet color={c.good}>{n === 1 ? t('roadmap.covered-one') : t('roadmap.covered', { count: n })}</Quiet></View></View>;
}
/** The course's picture over its name, on the subject's band colours. */
function RoadPanel({ course, title, sub }: { course: string; title: string; sub: string }) {
  const { c, lib } = useLook(), drawn = drawnSubject(course), id = `road/${course}`, uri = lib.picture(id, 122, 2), size = PICTURES.find(p => p.id === id)?.files[0], stops = [[c.bandFrom, 0], [c.bandFrom, 0.45], [c.bandTo, 1]] as const;
  return <View style={[{ marginTop: 6, marginBottom: 6, borderRadius: 16, borderWidth: 1, borderColor: c.bandLine, overflow: 'hidden' }, underLine(100, stops)]}><Gradient under angle={100} stops={stops} />
    {drawn && !!uri && !!size && <Image accessible={false} source={{ uri }} resizeMode="stretch" style={{ width: '34%', aspectRatio: size.width / size.height, marginBottom: 4.6 }} />}
    <View style={{ width: '58%', minHeight: 84, paddingVertical: 8, paddingHorizontal: 12, gap: 6, justifyContent: 'center' }}><T size={17} weight={700} line={1.15} color={c.bandText}>{title}</T><T size={11} weight={500} line={1.25} color={c.bandText} style={{ marginTop: 1, opacity: 0.8 }}>{sub}</T></View></View>;
}
