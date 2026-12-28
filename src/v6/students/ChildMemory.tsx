// The three parts of a child's page: Overview, Moments, Next steps (V6.6-CHG-49; the prototype's `SC.student`). Only the coach's own notes; every line comes through `forChildPage`, so no other child is named here (V6-R-84).
import React from 'react';
import type { Words } from '../../library';
import { useLook } from '../../ui/v6/look';
import { View } from 'react-native';
import { Between, Card, Label, ListRow, Quiet, Title } from '../../ui/v6/parts';
import { Btn, T } from '../../ui/v6/kit';
import { useTight } from '../../ui/v6/dock';
import { Dots, MomentList, NoteLine, ThenNowCard, childNotes, dayName, dotsOf, forChildPage, lastFive, momentsOf, nextFor, skillsOf, sourceOf, stillHard, thenAndNow, type ClassDay, type KnownChild, type MemoryNote, type Moment } from '../memory';
import { firstName } from '../memory/names';
import { comesUpIn } from './childPage';

type Props = { days: readonly ClassDay[]; child: { id: string; name: string }; children: readonly KnownChild[]; timeZone: string };
/** The moments of this child as this page may show them, newest class first. */
export function useChildMoments({ days, child, children, spellings }: Omit<Props, 'timeZone'> & { /** Read again when the children's names in other letters arrive. */ spellings: unknown }): Moment[] {
  const { t } = useLook(); return React.useMemo(() => momentsOf(days, n => n.student === child.id).map(m => ({ ...m, note: namedApart(m.note, children, child.id, t) })), [days, child.id, children, t, spellings]); // eslint-disable-line react-hooks/exhaustive-deps -- the rule about names reads the spellings itself
}
/** An activity can carry a name too, in a coach's own plan ("Rehan's relay"). */
function namedApart(note: MemoryNote, children: readonly KnownChild[], own: string, t: Words): MemoryNote {
  const shown = forChildPage(note, children, own, t); return shown.activity ? { ...shown, activity: { ...shown.activity, name: forChildPage({ body: shown.activity.name, quote: null }, children, own, t).body } } : shown;
}
/** Under the three parts, which keep 10 below them where cards stand closer. */
const useUnderParts = () => ({ top: useTight() ? 10 : 11, apart: true });
function NoneYet({ name }: { name: string }) { const { t } = useLook(), student = firstName(name); return <Card {...useUnderParts()}><Title>{t('student.no-moments-yet', { student })}</Title><Quiet>{t('student.no-moments-message', { student })}</Quiet></Card>; }
export function Overview({ days, child, children, timeZone, moments }: Props & { moments: readonly Moment[] }) {
  const { t, c } = useLook(), notes = childNotes(days, child.id), pair = thenAndNow(notes), skills = skillsOf(notes, t), last = lastFive(days), under = useUnderParts(), newest = moments[0]?.day, own = <N extends { body: string; quote: string | null }>(n: N) => forChildPage(n, children, child.id, t);
  const noticed = newest ? moments.filter(m => m.day.session === newest.session).reverse().slice(0, 3) /* as they were said */ : [];
  return <>
    {pair && <ThenNowCard timeZone={timeZone} pair={{ ...pair, then: own(pair.then), now: own(pair.now) }} />}
    {newest ? <Card {...(pair ? { top: 12 } : under)}><Label>{t(noticed.every(m => m.note.mine) ? 'student.noticed-last' : 'student.noted-last' /* an owner reads a staff coach's lines too */, { date: dayName(newest.startsAt, timeZone) })}</Label>{noticed.map((m, i) => <NoteLine key={m.note.id} note={m.note} last={i === noticed.length - 1} />)}</Card> : <NoneYet name={child.name} />}
    {skills.length > 0 && <Card><Label>{t(last.length === 1 ? 'student.last-class' : 'student.last-classes', { count: last.length })}</Label>
      {skills.map(s => <View key={s.skill} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line }}><Between><T weight={700} style={{ flexShrink: 1 }}>{s.skill}</T><Dots values={dotsOf(s, days)} /></Between><Quiet color={s.kind === 'up' ? c.good : s.kind === 'work' ? c.warn : undefined}>{s.sentence}</Quiet></View>)}
      <Quiet size={12} style={{ marginTop: 8 }}>{t(notes.every(n => n.mine || !n.skills.length) ? 'student.dots-meaning' : 'student.dots-meaning-noted')}</Quiet></Card>}</>;
}
export function Moments({ moments, name, timeZone, onOpen, picture, rest }: { /** Under the list: what was kept without a note. */ rest?: React.ReactNode; moments: readonly Moment[]; name: string; timeZone: string; onOpen: (m: Moment) => void; picture: (note: MemoryNote) => React.ReactNode }) { return <>{moments.length ? <MomentList items={moments} timeZone={timeZone} onOpen={onOpen} picture={picture} /> : <NoneYet name={name} />}{rest}</>; }
/** `lesson`: of the child's next class, for "Comes up in". */
export function NextSteps({ days, child, children, timeZone, lesson }: Props & { lesson: { title: string; observe: readonly string[] } | null }) {
  const { t } = useLook(), under = useUnderParts(), hard = stillHard(skillsOf(childNotes(days, child.id), t)), kept = nextFor(days, { id: child.id, name: child.name }, children).map(n => forChildPage(n, children, child.id, t));
  return <>
    {hard.length > 0 && <Card {...under}><Label>{t('student.needs-practice')}</Label>{hard.map((s, i) => { const where = comesUpIn(s.skill, lesson); return <ListRow key={s.skill} title={s.skill} sub={`${s.sentence}${where ? `\n${t('student.comes-up-in', { lesson: where })}` : ''}`} last={i === hard.length - 1} />; })}</Card>}
    {kept.length > 0 && <Card {...(!hard.length && under)}><Label>{t(kept.every(n => n.mine) ? 'student.kept-for-next' : 'student.noted-for-next')}</Label>{kept.map((n, i) => <ListRow key={n.id} plain={n.body} sub={`${dayName(n.startsAt, timeZone)}${n.mine ? '' : ` · ${sourceOf(n, t)}` /* an owner reads whose line it is */}`} last={i === kept.length - 1} />)}</Card>}
    {!hard.length && !kept.length && <Card {...under}><Title>{t('student.nothing-waiting', { student: firstName(child.name) })}</Title><Quiet>{t('student.nothing-waiting-message')}</Quiet></Card>}</>;
}
/** `under`: a list of moments stands above it, which brings its own space. */
export function RecordAMoment({ name, under, onPress }: { name: string; under: boolean; onPress: () => void }) { const { t } = useLook(), tight = useTight(); return <Btn title={t('student.record-a-moment-with', { student: firstName(name) })} onPress={onPress} style={{ marginTop: !under ? 11 : tight ? 0 : 3 }} />; }
