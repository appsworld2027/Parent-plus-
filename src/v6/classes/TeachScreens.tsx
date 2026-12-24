// V6-SCR-16 to 20: Your plan, Prepare your class, Try this today, Ideas, Course roadmap. Words come from the library, lessons from the course.
import React, { useEffect, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import { localParts } from '../../classes/model';
import { PICTURES, type AppTextKey } from '../../library';
import { Btn, Chip, FieldBox, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { ActivityCard, Banner, Card, Chips, Hero, Label, LinkCard, ListRow, Mark, Quiet, Title } from '../../ui/v6/parts';
import { Gradient, underLine, useDrawnActivities } from '../../ui/v6/pictures';
import { Sheet } from '../../ui/v6/Sheet';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { KEPT, dropPlan } from '../outbox';
import { useShell, useUnsaved } from '../shell/context';
import { Page } from '../shell/Frame';
import type { V6Screen } from '../shell/lane';
import { dayText } from '../week/text';
import { NoClass, useClass } from './ClassScreen';
import { DraftNotice, isDraftSport } from './DraftNotice';
import { DRAWN, OWN_MAX, addIdea, agesOf, confirmCourse, keepIdea, roadLine, saveOwn, useCourse, useIdea, useIdeaHistory, useLesson } from './lesson';
import { savedIdeas } from '../../teaching';
import { MORE, SavedIdeas, ideasOf, warmUp } from './SavedIdeas';
import { COURSE_STYLES, classFor, type CourseStyle } from './model';
import { bandOfBatch, fourWeeks, type Month } from './month';
import { saveStyle } from './service';
import { useClasses } from './useClasses';

const today = () => new Date().toISOString().slice(0, 10); // the same day Today uses for its idea
export const PlanScreen: V6Screen = ({ params }) => {
  const data = useClasses(), c = useClass(data, params.session), { t, lib } = useLook(), shell = useShell(), lesson = useLesson(c), { idea } = useIdea(data.userId), title = t('common.your-plan');
  if (data.failed || lesson.failed) return <Page title={title}><ErrorCard onRetry={() => { data.reload(); lesson.retry(); }} /></Page>;
  if (data.rows && !c) return <NoClass title={title} asked={params.session} />;
  if (!c || !lesson.ready) return <Page title={title}><Loading /></Page>;
  const { plan, pack, own } = lesson, sub = `${dayText(lib, c.day)}, ${c.hours}`, draft = isDraftSport(pack);
  return <Page title={title} sub={sub}>
    {plan && <><Hero minHeight={150} top={4} maxWidth={300}><HeroWords label={t('common.theme')} title={plan.title} sub={agesOf(pack!, plan) ? t('plan.minutes-minutes-ages-ages', { minutes: plan.minutes, ages: agesOf(pack!, plan) }) : t('try.minutes-minutes', { minutes: plan.minutes })} /></Hero><View style={{ height: 12 }} /></>}
    {!!own && <Card top={plan ? 0 : 6}><Label>{t('plan.your-own-plan')}</Label><T style={{ marginTop: 4 }}>{own}</T></Card>}
    {plan ? <>{plan.stages.map((s, i) => <ListRow key={i} lead={<Mark tone="number" size={12}>{`${s.minutes}′`}</Mark>} title={s.title} sub={s.steps.join(' ')} />)}
      <Card><Label>{t('plan.you-ll-need')}</Label><Chips>{plan.materials.map(m => <Chip key={m} title={m} />)}</Chips></Card><DraftNotice pack={pack} /></>
      : !own && <EmptyCard title={t('plan.no-plan-yet')} message={t('class.add-your-own-plan-or-take-help')} />}
    <View style={{ marginTop: plan && draft ? 0 : 11 }}><Btn kind="main" title={t('common.make-it-your-own')} onPress={() => shell.go('prep', { session: c.id })} /></View>
    {idea && <Card top={21} style={{ marginBottom: 11 }} onPress={() => shell.go('try')}><Label>{t('common.try-this-today')}</Label><Title>{idea.title}</Title></Card>}
  </Page>;
};
function HeroWords({ label, title, sub }: { label: string; title: string; sub: string }) {
  const { c } = useLook();
  return <><Label color={c.accent}>{label}</Label><T accessibilityRole="header" size={26} weight={800} line={1.03} track={-0.03} style={{ marginTop: 6, marginBottom: 12 }}>{title}</T><Quiet>{sub}</Quiet></>;
}

export const PrepScreen: V6Screen = ({ params }) => {
  const data = useClasses(), c = useClass(data, params.session), { t, lib } = useLook(), scale = lib.look.textScale, shell = useShell(), lesson = useLesson(c), title = t('prep.prepare-your-class');
  const [text, setText] = useState<string | null>(null), [busy, setBusy] = useState(false), shown = text ?? lesson.refused ?? lesson.own, dirty = shown.trim() !== lesson.own.trim(), { idea } = useIdea(data.userId);
  useUnsaved(dirty);
  if (data.failed || lesson.failed) return <Page title={title}><ErrorCard onRetry={() => { data.reload(); lesson.retry(); }} /></Page>;
  if (data.rows && !c) return <NoClass title={title} asked={params.session} onLeave={() => { void dropPlan(data.userId, params.session!); }} />;
  if (!c || !lesson.ready) return <Page title={title}><Loading /></Page>;
  const save = async () => {
    if (!shown.trim() && !lesson.own.trim()) { shell.toast(t('prep.write-first')); return; }
    setBusy(true); setText(shown); // the words stay in the box whatever the answer is
    const end = await saveOwn({ owner: data.userId, academy: data.academyId }, lesson.pack!, c, lesson.plan, shown, lesson.version).catch((e: { code?: unknown }) => (e.code === 'P0409' ? 'changed' as const : 'no' as const));
    setBusy(false); shell.toast(t(end === 'saved' ? (shown.trim() ? 'prep.plan-saved' : 'prep.words-gone') : end === 'kept' ? KEPT() : end === 'changed' ? 'outbox.plan-refused-message' : 'prep.not-saved')); if (end !== 'no') lesson.retry();
  };
  return <Page title={title} sub={`${dayText(lib, c.day)} · ${c.hours}`}>
    <T accessibilityRole="header" size={32} weight={700} track={-0.03} style={{ marginTop: 6, marginBottom: 6 }}>{t('prep.make-it-your-own')}</T><Quiet>{t('common.your-plan')}</Quiet>
    <View style={{ marginTop: 6, marginBottom: 16.5 }}><FieldBox showLabel={false} label={t('common.your-plan')} placeholder={t('prep.what-would-you-like-to-teach')} value={shown} onChangeText={setText} multiline numberOfLines={4} maxLength={OWN_MAX} style={{ minHeight: 102.4 * scale }} /></View>
    <Btn kind="main" title={t('prep.save-my-plan')} disabled={busy} onPress={() => { void save(); }} />
    {idea && <ActivityCard title={t('prep.a-little-help-if-you-like')} sub={idea.title} onPress={() => shell.go('try')} />}
    <Card onPress={() => shell.go('roadmap')}><Title>{t('prep.a-ready-to-review-course')}</Title><Quiet>{t('prep.make-it-fit-your-teaching-style')}</Quiet></Card>
    <DraftNotice pack={lesson.pack} />
    <Quiet style={{ marginTop: isDraftSport(lesson.pack) ? 0 : 11 }}>{t('prep.the-assistant-only-suggests-you-edit-you-dec')}</Quiet>
  </Page>;
};

export const TryScreen: V6Screen = () => {
  const data = useClasses(), { pack, idea, ready, failed, retry } = useIdea(data.userId), { t, lib } = useLook(), shell = useShell(), [busy, setBusy] = useState(false), title = t('common.try-this-today');
  if (data.failed || failed) return <Page title={title}><ErrorCard onRetry={() => { data.reload(); retry(); }} /></Page>;
  if (!pack || !ready || !data.rows) return <Page title={title}><Loading /></Page>;
  if (!idea) return <Page title={title}><EmptyCard title={t('try.nothing-yet')} message={t('try.nothing-fits-yet')} /></Page>;
  const next = classFor(data.rows, data.now);
  const add = async () => {
    if (!next) { shell.toast(t('try.add-a-class-first')); return; }
    setBusy(true); const ok = await addIdea(pack, next, idea); setBusy(false);
    shell.toast(ok ? t('try.added-to-day-s-plan', { day: lib.text(`try.${next.day.toLowerCase()}` as AppTextKey) }) : t('prep.not-saved'));
  };
  return <Page title={title} sub={t('try.minutes-minutes', { minutes: idea.minutes })}>
    <ActivityCard picture tag={t('try.new-for-your-next-class')} title={idea.title} sub={idea.preparation.filter(x => x.length > 6).join(' ')} />
    <Card><Label>{t('try.how-to-run-it')}</Label>{idea.steps.map((s, i) => <ListRow key={i} lead={<Mark tone="number">{i + 1}</Mark>} plain={s} last={i === idea.steps.length - 1} />)}</Card>
    <Card><Label>{t('try.why-it-works')}</Label><T style={{ marginTop: 4 }}>{idea.objective}</T></Card>
    <DraftNotice pack={pack} />
    <View style={{ marginTop: isDraftSport(pack) ? 0 : 11 }}><Btn kind="main" title={t('try.add-to-my-next-class')} disabled={busy} onPress={() => { void add(); }} /></View>
  </Page>;
};

export const IdeasScreen: V6Screen = () => {
  const { userId } = useClasses(), { pack, idea, ready, failed, retry } = useIdea(userId), history = useIdeaHistory(userId), { t } = useLook(), shell = useShell(), warm = warmUp(pack), [now, setNow] = useState<string[]>([]), [list, setList] = useState(false);
  const saved = ideasOf([...new Set([...now, ...savedIdeas(history ?? [])])], pack, t);
  const keep = async (id: string) => { const ok = await keepIdea(id, today()); if (ok) setNow(ids => [id, ...ids.filter(x => x !== id)]); shell.toast(t(ok ? 'ideas.saved-to-your-ideas' : 'prep.not-saved')); };
  if (list) return <SavedIdeas ideas={saved} pack={pack} onBack={() => setList(false)} />;
  return <Page title={t('common.ideas')} sub={t('common.activities-inspiration')}>{failed ? <ErrorCard onRetry={retry} /> : !ready ? <Loading /> : <>
    {idea && <ActivityCard tag={t('common.try-this-today')} title={idea.title} sub={idea.objective} onPress={() => shell.go('try')} />}
    {MORE.map(([id, name, sub]) => <Card key={id} onPress={() => { void keep(id); }}><Title>{t(name)}</Title><Quiet>{sub ? t(sub) : warm}</Quiet></Card>)}
    {saved.length > 0 && <LinkCard title={t('ideas.your-saved-ideas')} sub={saved.length === 1 ? t('ideas.one-saved') : t('ideas.count-saved', { count: saved.length })} onPress={() => setList(true)} />}<DraftNotice pack={pack} /></>}</Page>;
};

export const RoadmapScreen: V6Screen = () => {
  const data = useClasses(), { pack, failed, retry } = useCourse(), { t, lib, coach } = useLook(), shell = useShell();
  const [style, setStyle] = useState<CourseStyle | null>(null), [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), lock = useRef(false), title = DRAWN.includes(coach.subject) ? t(`roadmap.title-${coach.subject}` as AppTextKey) : lib.themeText('roadmap.title'), sub = t(roadLine(coach));
  useEffect(() => { if (data.rows) setStyle(now => now ?? data.rows!.style); }, [data.rows]);
  if (data.failed || failed) return <Page title={title} sub={sub}><ErrorCard onRetry={() => { data.reload(); retry(); }} /></Page>;
  if (!data.rows || !pack) return <Page title={title} sub={sub}><Loading /></Page>;
  const rows = data.rows, date = localParts(data.now.toISOString(), data.timezone).date, monthOf = (id: string) => fourWeeks(pack, bandOfBatch(rows, id, date));
  const live = rows.batches.filter(b => !b.archived_at), waiting = live.filter(b => !rows.courses.includes(b.id)), confirmed = live.length > 0 && !waiting.length, chosen = style ?? rows.style;
  // Classes of different ages can get different months; a class no month fits gets none.
  const offers: { month: Month; classes: typeof live }[] = [], none: typeof live = [];
  for (const b of waiting) { const month = monthOf(b.id), same = month && offers.find(o => o.month.id === month.id); if (same) same.classes.push(b); else if (month) offers.push({ month, classes: [b] }); else none.push(b); }
  const shown = live.length ? offers[0]?.month ?? live.map(b => monthOf(b.id)).find(Boolean) ?? null : fourWeeks(pack);
  const names: Record<CourseStyle, string> = { playful: t('common.playful'), structured: t('roadmap.structured'), exam: t('roadmap.exam-focused') };
  const pick = (s: CourseStyle) => { const before = chosen; setStyle(s); void saveStyle(s).then(() => data.reload(), () => { setStyle(before); shell.toast(t('prep.not-saved')); }); };
  const use = async () => {
    if (lock.current) return; lock.current = true; setBusy(true); setError('');
    const done = await Promise.all(offers.flatMap(o => o.classes.map(b => confirmCourse(pack, o.month, b.id, new Date()).catch(() => false))));
    if (done.every(Boolean)) { setAsking(false); shell.toast(t('roadmap.course-confirmed')); } else setError(t('roadmap.not-confirmed'));
    data.reload(); lock.current = false; setBusy(false);
  };
  return <Page title={title} sub={sub}>
    <RoadPanel title={t('roadmap.your-4-week-plan')} sub={t('roadmap.a-ready-plan-you-can-make-your-own')} />
    {shown?.weeks.map((w, i) => <ListRow key={i} lead={<Mark tone={confirmed && i === 0 ? 'done' : 'number'}>{i + 1}</Mark>} title={t('profprev.week', { n: i + 1 })} sub={w.theme} />)}
    <Card><Label>{t('roadmap.make-it-fit-your-style')}</Label><Chips>{COURSE_STYLES.map(s => <Chip key={s} title={names[s]} on={s === chosen} onPress={() => pick(s)} />)}</Chips></Card>
    <DraftNotice pack={pack} />
    {none.length > 0 && <Banner>{t('roadmap.none-fits', { classes: none.map(b => b.name).join(', ') })}</Banner>}
    {confirmed ? <Banner tone="good" top={isDraftSport(pack) ? 0 : 11}>{t('roadmap.course-confirmed-style', { style: names[chosen] })}</Banner>
      : data.manages ? (!live.length || offers.length > 0) && <View style={{ marginTop: isDraftSport(pack) ? 0 : 11 }}><Btn kind="main" title={t('roadmap.use-this-course')} onPress={() => { if (live.length) setAsking(true); else shell.go('b_schedule'); }} /></View>
      : <Quiet style={{ marginTop: 11 }}>{t('a_assigned.owner-confirms')}</Quiet>}
    <Sheet visible={asking} onClose={() => setAsking(false)} title={t('roadmap.use-this-course')}>
      <DraftNotice pack={pack} />
      {offers.map(o => <React.Fragment key={o.month.id}><Quiet style={{ marginTop: 6 }}>{t('roadmap.parents-will-see', { classes: o.classes.map(b => b.name).join(', ') })}</Quiet>
        <Card top={12}><Label>{t('classes.parents-will-read')}</Label>{o.month.weeks.map((w, i) => <Quiet key={i} style={{ marginTop: 4 }}>{`${t('profprev.week', { n: i + 1 })} · ${w.theme}`}</Quiet>)}</Card></React.Fragment>)}
      <View style={{ marginTop: 14, gap: 10 }}>{!!error && <Banner top={0}>{error}</Banner>}<Btn kind="main" title={t('roadmap.approve-the-course')} disabled={busy} onPress={() => { void use(); }} /><Btn title={t('classes.not-now')} onPress={() => setAsking(false)} /></View>
    </Sheet>
  </Page>;
};
/** The course's picture over its name, on the subject's band colours. */
function RoadPanel({ title, sub }: { title: string; sub: string }) {
  const { c, lib, coach } = useLook(), drawn = useDrawnActivities(), id = `road/${coach.home}`, uri = lib.picture(id, 122, 2), size = PICTURES.find(p => p.id === id)?.files[0], stops = [[c.bandFrom, 0], [c.bandFrom, 0.45], [c.bandTo, 1]] as const;
  return <View style={[{ marginTop: 6, marginBottom: 6, borderRadius: 16, borderWidth: 1, borderColor: c.bandLine, overflow: 'hidden' }, underLine(100, stops)]}><Gradient under angle={100} stops={stops} />
    {drawn && !!uri && !!size && <Image accessible={false} source={{ uri }} resizeMode="cover" style={{ width: '34%', aspectRatio: size.width / size.height, marginBottom: 4.6 }} />}
    <View style={{ width: '58%', minHeight: 84, paddingVertical: 8, paddingHorizontal: 12, gap: 6, justifyContent: 'center' }}><T size={17} weight={700} line={1.15} color={c.bandText}>{title}</T><T size={11} weight={500} line={1.25} color={c.bandText} style={{ marginTop: 1, opacity: 0.8 }}>{sub}</T></View></View>;
}
