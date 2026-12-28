// The three parts of a child's page: Overview, Moments, Next steps (V6.6-CHG-49; the prototype's `SC.student`). Only the coach's own notes; every line comes through `forChildPage`, so no other child is named here (V6-R-84).
import React from 'react';
import { useLook } from '../../ui/v6/look';
import { View } from 'react-native';
import { Between, Card, Label, ListRow, Quiet, Title } from '../../ui/v6/parts';
import { T } from '../../ui/v6/kit';
import { Dots, MomentList, NoteLine, ThenNowCard, childNotes, dayName, dotsOf, forChildPage, lastFive, momentsOf, nextFor, skillsOf, stillHard, thenAndNow, type ClassDay, type KnownChild, type Moment } from '../memory';
import { firstName } from '../memory/names';
import { comesUpIn } from './childPage';

type Props = { days: readonly ClassDay[]; child: { id: string; name: string }; children: readonly KnownChild[]; timeZone: string };
/** The moments of this child as this page may show them, newest class first. */
export function useChildMoments({ days, child, children }: Omit<Props, 'timeZone'>): Moment[] {
  const { t } = useLook(); return React.useMemo(() => momentsOf(days, n => n.student === child.id).map(m => ({ ...m, note: forChildPage(m.note, children, child.id, t) })), [days, child.id, children, t]);
}
function NoneYet({ name }: { name: string }) { const { t } = useLook(), student = firstName(name); return <Card><Title>{t('student.no-moments-yet', { student })}</Title><Quiet>{t('student.no-moments-message', { student })}</Quiet></Card>; }
export function Overview({ days, child, children, timeZone, moments }: Props & { moments: readonly Moment[] }) {
  const { t, c } = useLook(), notes = childNotes(days, child.id), pair = thenAndNow(notes), skills = skillsOf(notes, t), last = lastFive(days), newest = moments[0]?.day, own = <N extends { body: string; quote: string | null }>(n: N) => forChildPage(n, children, child.id, t);
  const noticed = newest ? moments.filter(m => m.day.session === newest.session).slice(0, 3) : [];
  return <>
    {pair && <ThenNowCard timeZone={timeZone} pair={{ ...pair, then: own(pair.then), now: own(pair.now) }} />}
    {newest ? <Card><Label>{t('student.noticed-last', { date: dayName(newest.startsAt, timeZone) })}</Label>{noticed.map((m, i) => <NoteLine key={m.note.id} note={m.note} last={i === noticed.length - 1} />)}</Card> : <NoneYet name={child.name} />}
    {skills.length > 0 && <Card><Label>{t(last.length === 1 ? 'student.last-class' : 'student.last-classes', { count: last.length })}</Label>
      {skills.map(s => <View key={s.skill} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line }}><Between><T weight={700} style={{ flexShrink: 1 }}>{s.skill}</T><Dots values={dotsOf(s, days)} /></Between><Quiet color={s.kind === 'up' ? c.good : s.kind === 'work' ? c.warn : undefined}>{s.sentence}</Quiet></View>)}
      <Quiet size={12} style={{ marginTop: 8 }}>{t('student.dots-meaning')}</Quiet></Card>}</>;
}
export function Moments({ moments, name, timeZone, onOpen }: { moments: readonly Moment[]; name: string; timeZone: string; onOpen: (m: Moment) => void }) { return moments.length ? <MomentList items={moments} timeZone={timeZone} onOpen={onOpen} /> : <NoneYet name={name} />; }
/** `lesson`: of the child's next class, for "Comes up in". */
export function NextSteps({ days, child, children, timeZone, lesson }: Props & { lesson: { title: string; observe: readonly string[] } | null }) {
  const { t } = useLook(), hard = stillHard(skillsOf(childNotes(days, child.id), t)), kept = nextFor(days, { id: child.id, name: child.name }, children).map(n => forChildPage(n, children, child.id, t));
  return <>
    {hard.length > 0 && <Card><Label>{t('student.needs-practice')}</Label>{hard.map((s, i) => { const where = comesUpIn(s.skill, lesson); return <ListRow key={s.skill} title={s.skill} sub={`${s.sentence}${where ? `\n${t('student.comes-up-in', { lesson: where })}` : ''}`} last={i === hard.length - 1} />; })}</Card>}
    {kept.length > 0 && <Card><Label>{t('student.kept-for-next')}</Label>{kept.map((n, i) => <ListRow key={n.id} plain={n.body} sub={dayName(n.startsAt, timeZone)} last={i === kept.length - 1} />)}</Card>}
    {!hard.length && !kept.length && <Card><Title>{t('student.nothing-waiting', { student: firstName(child.name) })}</Title><Quiet>{t('student.nothing-waiting-message')}</Quiet></Card>}</>;
}
