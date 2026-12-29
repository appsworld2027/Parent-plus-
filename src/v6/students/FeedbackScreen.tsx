// V6-SCR-28, route `feedback`, in two parts (V6.6-CHG-50): After class (AfterClass.tsx) and To parents. To parents: Quick, Voice or Type, for the whole group or one child. V6-ACT-43 to 50. Nothing here is sent: Preview only opens the exact words (V6-R-24).
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { appRole } from '../../auth/role';
import { localParts } from '../../classes/model';
import { getPack } from '../../curriculum';
import { Btn, Chip, FieldBox } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Chips, Quiet, Segments, Space } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { NOTE_BOX, tooManyLetters } from '../../shared/noteLimit';
import { isSafetyFlag } from '../../voice/service';
import { TooLong } from '../names/TooLong';
import { useMemory } from '../memory';
import { firstName } from '../memory/names';
import { SharedPictures } from '../picture/shares';
import { TabScreen } from '../shell/Frame';
import { useShell } from '../shell/context';
import type { Params } from '../shell/nav';
import { AfterClass, useSoon } from './AfterClass';
import { choosePane, paneOf, type Pane } from './feedbackPane';
import { everyoneIn } from './childPage';
import { begun, linesFrom, startFrom, withLine, type KeptLine } from './fromReview';
import { HeldLines } from './HeldLines';
import { Heading } from './Heading';
import { VoicePanel, childOf } from './VoicePanel';
import { feedbackForms, keep, written, type Written } from './forms';
import { busy, choose, chosenIn, numbered } from './formStore';
import { classFor, compose, fieldsOf, inClassToday, offersOf, tellApart, type Form } from './model';
import { dayIn } from './service';
import { notedOf, saidTo, usePast } from './past';
import { forChild, skillsFor, suggestedFor } from './taught';
import { usePeople } from './usePeople';
import { seen } from '../shell/seen';
import { useCourse, useGroupFacts, useLesson } from '../classes/lesson';

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
export function FeedbackScreen({ params }: { params: Params }) {
  const { t } = useLook(), [, draw] = useState(0), pane = paneOf(params), change = (to: Pane) => { choosePane(to, params); draw(n => n + 1); };
  const tabs = <Segments label={t('common.feedback')} items={[{ id: 'rev' as const, name: t('feedback.after-class') }, { id: 'msg' as const, name: t('feedback.to-parents') }]} value={pane} onChange={change} />;
  return pane === 'rev' ? <AfterClass tabs={tabs} /> : <ToParents key={`${params.batch} ${params.session} ${params.review} ${params.student}`} params={params} tabs={tabs} />;
}
function ToParents({ params, tabs }: { params: Params; tabs: React.ReactNode }) {
  const { t, lib } = useLook(), shell = useShell(), { academy, userId, timezone, role, people, failed, reload } = usePeople(true), /** Adding students and classes is the owner's alone in the database. */ owner = appRole(role) === 'Owner', today = dayIn(timezone);
  const found = useMemo(() => people && classFor(people.roster, people.sessions, Date.now(), params.review && !params.session ? { ...params, session: params.review } : params, today, people.runs), [people, params, today]), batch = found?.batch.id ?? '', facts = useGroupFacts(people?.teach, batch, found?.session), course = useCourse(facts.course), lesson = useLesson(found?.session ? { id: found.session.id, batchId: batch, session: found.session } : null, people?.teach);
  const [now, setNow] = useState<Written | null>(null), past = usePast(academy);
  // From a class review the message starts with that child's kept lines (V6.6-CHG-52): asked for a moment, never waited for longer.
  const aboutChild = params.student ?? '', /** `Saved.tsx` names the class date and the child; the child's own page says `pane`, and starts empty. */ review = (aboutChild && (params.review ?? (params.pane ? null : params.session))) || null, memory = useMemory(review ? null : undefined), kept = useSoon(!review || memory.days !== null || memory.failed, `${review} ${aboutChild}`);
  // What was being written comes back after a reload.
  useEffect(() => { let live = true; setNow(null); setBegins(''); if (academy && batch) void feedbackForms.restore(userId, academy).then(() => { if (!live) return; const chosen = chosenIn(params, batch); setNow(chosen !== undefined ? feedbackForms.openFor(userId, academy, batch, chosen) : review ? begun(written, userId, academy, batch, aboutChild) : written(userId, academy, batch, params.student, true)); }); return () => { live = false; }; }, [academy, userId, batch, params, review, aboutChild]);
  // An answer to an earlier message may come while the coach writes here.
  useEffect(() => feedbackForms.onAnswer(() => { if (academy && batch) setNow(was => was && feedbackForms.openFor(userId, academy, batch, was.form.who)); }), [academy, userId, batch]);
  const inClass = !!people && !!batch && inClassToday(people.roster, batch, today).some(k => k.id === aboutChild), lines = useMemo(() => (review && memory.days && inClass ? linesFrom(memory.rows, review, aboutChild, everyoneIn(memory.children, memory.rows), t) : null), [review, aboutChild, memory.days, memory.rows, memory.children, inClass, t]);
  const [begins, setBegins] = useState(''), /** Known when the message begins, or not shown: nothing moves the button later. */ [held, setHeld] = useState<KeptLine[]>([]), [added, setAdded] = useState<string[]>([]);
  useEffect(() => {
    const ask = `${batch} ${review} ${aboutChild}`; if (!review || !now || !kept || !academy || begins === ask) return;
    const here = now.form.who === aboutChild /* else another child was chosen here before */, used = feedbackForms.used(userId, academy, review, aboutChild), ours = used || !lines ? [] : [...lines.held, ...lines.harm];
    let next = here ? startFrom(now, aboutChild, review, used ? null : lines && lines.sent.map(l => l.line).join(' ')) : now; if (here && ours.length && !busy(next)) next = { ...next, form: { ...next.form, mode: 'type' } } /* the empty message opens where they are seen */; setHeld(ours); setAdded([]); if (next !== now) { const begins = numbered(next); keep(userId, academy, batch, begins); setNow(begins); } setBegins(ask);
  }, [review, aboutChild, now, kept, lines, academy, batch, userId, begins]);
  if (failed || people?.teach.unread) return <TabScreen><Heading>{t('common.feedback')}</Heading><ErrorCard onRetry={reload} /></TabScreen>;
  if (!people || (found && (!now || (review && begins !== `${batch} ${review} ${aboutChild}`) || !past || (!course.pack && !course.failed) || (found.session && !lesson.ready && !lesson.failed)))) return <TabScreen><Heading>{t('common.feedback')}</Heading><Loading /></TabScreen>;
  if (!found || !now || !past || !academy) return <TabScreen><Heading>{t('common.feedback')}</Heading>{tabs}<EmptyCard icon="💬" title={t('feedback.no-class-yet')} message={t(owner ? 'feedback.no-class-yet-message' : appRole(role) === 'Admin' ? 'a_assigned.owner-adds' : 'a_assigned.none-yet')} action={owner ? t('today.add-a-batch') : undefined} onPress={() => shell.go('b_schedule')} /></TabScreen>;

  const kids = inClassToday(people.roster, batch, today), shown = tellApart(people.roster, { today, timezone }, t), day = found.session && localParts(found.session.starts_at, timezone).date;
  const sub = !day ? found.batch.name : day === today ? t('feedback.classname-today', { className: found.batch.name }) : `${found.batch.name} · ${t(`classes.${WEEKDAYS[new Date(`${day}T00:00:00Z`).getUTCDay()]}`)}`;
  if (!kids.length && inClassToday(people.roster, batch, today, true).length) return <TabScreen><Heading sub={sub}>{t('common.feedback')}</Heading>{tabs}
    <EmptyCard icon="🙂" title={t('feedback.all-paused')} message={t('feedback.all-paused-message')} /></TabScreen>;
  if (!kids.length) return <TabScreen><Heading sub={sub}>{t('common.feedback')}</Heading>{tabs}
    <EmptyCard icon="🙂" title={t(owner ? 'feedback.no-students-yet' : 'addstudents.owner-adds')} message={t(owner ? 'feedback.add-the-children-first' : 'addstudents.owner-adds-message')} action={owner ? t('addstudents.add-students') : undefined} onPress={() => shell.go('addstudents', { batch })} /></TabScreen>;

  const put = (to: Written) => { const next = numbered(to); keep(userId, academy, batch, next); setNow(next); }, form = now.form, set = (change: Partial<Form>) => put({ ...now, form: { ...form, ...change } });
  const turn = (who: string) => { choose(params, batch, who); keep(userId, academy, batch, now); setNow(feedbackForms.turnTo(userId, academy, batch, who)); };
  const child = kids.find(k => k.id === form.who) ?? null, /** Its child has left this class or is paused: the words stay, but they are not the group's (QA-DEF-15067). */ nobody = !!form.who && !child, pack = course.pack ?? getPack('general'), about = child ? forChild(facts, people.roster.students.find(s => s.id === child.id)?.age_years) : facts;
  const suggested = suggestedFor({ pack, facts: about, plan: lesson.plan, lib, tapped: form.skills, said: saidTo(past, batch, child?.id ?? null), child: !!child }), fields = fieldsOf(form, suggested), offers = { ...offersOf(form, suggested, t), milestone: suggested.milestone ?? '', home: '' }, skills = skillsFor(pack, about, { plan: lesson.plan, noted: child ? notedOf(past, child.id) : [], keep: form.skills });
  const one = (value: string, of: 'conf' | 'eff', title = value) => <Chip key={value} title={title} on={form[of] === value} onPress={() => set({ [of]: form[of] === value ? '' : value })} />;
  const preview = () => {
    const where: Params = { batch, ...(found.session ? { session: found.session.id } : {}) };
    if (form.mode === 'voice') {
      if (!now.voice) { shell.toast(t('feedback.say-something-first')); return; }
      const settled = Object.fromEntries(now.voice.draft.items.filter(i => !isSafetyFlag(i.flag)).map(i => [i.id, childOf(i, now.voice!.settled, child?.id ?? '', kids)]).filter((x): x is [string, string] => !!x[1]));
      put({ ...now, voice: { ...now.voice, settled } }); shell.go('review', { ...where, draft: now.voice.draft.draftId }); return;
    }
    if (nobody) { shell.toast(t('review.choose-who-first')); return; }
    if (!compose(form, suggested, child?.name ?? null, t)) { shell.toast(t('feedback.write-something-first')); return; }
    put({ ...now, form, offered: suggested }); shell.go('review', { ...where, from: 'form', way: form.mode });
  };
  const field = (key: 'topic' | 'milestone' | 'next' | 'home', label: string) => {
    // A topic and a next step are offered in grey until the coach takes them, by a tap or Enter, or writes something else (V6.6-CHG-52). The milestone's grey words are only an example.
    const takes = (key === 'topic' || key === 'next') && form[key] === undefined && !!offers[key], take = takes ? () => set({ [key]: offers[key] }) : undefined;
    return <View style={{ marginTop: 10 }}><FieldBox label={label} labelLine={18.2} value={fields[key]} placeholder={(takes || key === 'milestone') && offers[key] ? offers[key] : undefined} onChangeText={v => set({ [key]: v })} onSubmitEditing={take} {...(Platform.OS === 'web' ? { onClick: take } : { onPress: take })} maxLength={300} /></View>;
  };
  return <TabScreen>
    <Heading sub={sub}>{t('common.feedback')}</Heading>{tabs}<SharedPictures />
    <Segments label={t('feedback.to-parents')} items={[{ id: 'quick' as const, name: t('feedback.quick') }, { id: 'voice' as const, name: t('common.voice') }, { id: 'type' as const, name: t('feedback.type') }]} value={form.mode} onChange={mode => set({ mode })} />
    <Quiet style={{ marginTop: 10 }}>{t('feedback.for')}</Quiet>
    <Chips><Chip title={t('common.whole-group')} on={!child && !nobody} onPress={() => turn('')} />{kids.map(k => <Chip key={k.id} title={shown(k.id)} on={child?.id === k.id} onPress={() => turn(k.id)} />)}</Chips>
    {nobody && form.mode !== 'voice' && <Quiet style={{ marginTop: 10 }}>{t('review.choose-who-first')}</Quiet>}
    <Space high={12.4} />
    {form.mode === 'quick' && <>
      <Quiet style={{ pointerEvents: 'none' } /* the last row of names above answers in 44 */}>{t('feedback.skills-i-saw')}</Quiet>
      <Chips>{skills.map(s => <Chip key={s} title={s} on={form.skills.includes(s)} onPress={() => set({ skills: form.skills.includes(s) ? form.skills.filter(x => x !== s) : [...form.skills, s] })} />)}</Chips>
      <Quiet style={{ marginTop: 10 }}>{t('feedback.confidence-effort')}</Quiet>
      <Chips>{([t('feedback.growing'), t('feedback.steady'), t('feedback.strong')]).map(v => one(v, 'conf'))}<View pointerEvents="none" style={{ width: '100%', height: 0 }} />{one(t('feedback.low'), 'eff', t('feedback.effort-low'))}{one(t('feedback.good'), 'eff', t('feedback.effort-good'))}{one(t('feedback.great'), 'eff', t('feedback.effort-great'))}</Chips>
      {field('topic', t('feedback.topic-covered'))}{field('milestone', t('feedback.milestone-optional'))}{field('next', t('common.next-step'))}{field('home', t('feedback.try-at-home'))}
    </>}
    {form.mode === 'voice' && <VoicePanel key={batch} academy={academy} batch={batch} kids={kids} shown={shown} chosen={child?.id ?? ''} voice={now.voice} onVoice={voice => { put({ ...written(userId, academy, batch), voice }); /* the words may come when another name was tapped: into the form that stands here now */ shell.setWaiting(true); /* as Home would light the bell */ seen.outdate('today '); }} onLate={voice => feedbackForms.late(userId, academy, batch, voice)} />}
    {form.mode === 'type' && <><FieldBox showLabel={false} label={t('feedback.write-feedback')} placeholder={t('feedback.write-in-your-own-words')} value={form.text} onChangeText={text => set({ text })} multiline numberOfLines={6} maxLength={NOTE_BOX} style={{ height: 141.6 }} />
      <TooLong text={form.text} />
      <Quiet style={{ marginTop: 10.5 }}>{t('feedback.the-assistant-only-tidies')}</Quiet></>}
    {!!review && child?.id === aboutChild && form.mode !== 'voice' && <HeldLines name={firstName(child.name)} lines={held.filter(l => l.harm || (!added.includes(l.id) && !form.text.includes(l.line)))} onAdd={l => { put(withLine(now, aboutChild, review, l.line)); setAdded([...added, l.id]); }} />}
    <Btn kind="main" title={t('feedback.preview-message')} disabled={form.mode === 'type' && tooManyLetters(form.text) > 0} onPress={preview} style={{ marginTop: form.mode === 'voice' ? 21 : 10 }} />
  </TabScreen>;
}
