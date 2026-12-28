// Saved (V6-SHT-45): where every line went, what is new across the classes, and the way to a message for a parent. Nothing was sent to anybody.
import React from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { Btn, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Label, ListRow, Quiet } from '../../ui/v6/parts';
import { classesOf } from '../classes/model';
import { useClasses } from '../classes/useClasses';
import { countNotes, dayName, dayShort } from '../memory/parts';
import { KEPT, useKept, useOutbox } from '../outbox';
import { refusedReview } from '../outbox/review';
import { CaptureSheet, Head } from '../record/parts';
import { KEPT_MS } from '../record/store';
import { useShell } from '../shell/context';
import { WIDE, type PageProps } from './Asked';
import { kindOf } from './sort';

export function Saved({ work: w, d, sheet }: PageProps) {
  const { c, t, coach } = useLook(), shell = useShell(), { academy } = useAuth(), classes = useClasses(), done = w.done!, { data } = done, zone = w.world.timeZone;
  // Every line that was kept: a moment nobody changed is not sent again, it joins on the server, and counts here like the others. Then the ideas the coach added.
  const lines = [...d.lines.filter(l => l.on && kindOf(l) === 'line' && !!l.text.trim()), ...data.lines.filter(l => !d.lines.some(x => x.id === l.id))].map(l => ({ section: l.section, student: l.student ?? null, safety: l.safety ?? null, /** A guess nobody had in sight is never offered for a parent. */ unseen: 'guess' in l && !!l.guess && !l.seen })), of = (section: string) => lines.filter(l => l.section === section).length, kids = [...new Set(lines.flatMap(l => (l.student ? [l.student] : [])))], cls = of('class'), nx = of('next'), y = of('you'), aim = data.review.aim;
  /** "Saved" only once the server has it: until then the page says so, and it follows when the answer comes (15047). */
  const waits = useKept('review', d.class.session) !== '' && !done.sent, no = useOutbox().refused.find(i => i.kind === 'review' && i.key === d.class.session), later = (sub: string) => (waits ? `${t('saved.when-saved')}: ${sub}` : sub);
  // Only the owner's words reach a parent (V6-R-24); a line with a safety word is never offered for one, nor a note the server does not have yet.
  const first = !waits && appRole(academy) === 'Owner' ? kids.find(id => lines.some(l => l.student === id && !l.safety && !l.unseen)) : undefined;
  /** The next date of this very class: another class may come first today. */
  const next = classes.rows && classesOf(classes.rows, classes.now).filter(x => x.batchId === d.class.batch && !x.cancelled && Date.parse(x.session.starts_at) > Date.parse(d.class.startsAt)).sort((a, b) => Date.parse(a.session.starts_at) - Date.parse(b.session.starts_at))[0];
  const goTo = (route: 'chist' | 'student' | 'teach' | 'plan' | 'feedback', params: Record<string, string> = {}) => { w.onClose(); shell.go(route, params); };
  const to = (key: string, icon: string, title: string, sub: string, onPress: () => void) => <ListRow key={key} lead={<View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.goodSoft, alignItems: 'center', justifyContent: 'center' }}><T weight={700}>{icon}</T></View>} title={title} {...(!(waits && no) && { sub })} right="›" paddingVertical={8} onPress={onPress} />;
  return <CaptureSheet {...sheet} size="full" title={t(waits ? 'saved.not-yet' : 'rev.saved')} step={2} foot={<><Btn {...WIDE} kind="main" title={t('rev.done')} onPress={w.onClose} />{!!first && <Btn wide kind="ghost" title={t('rev.write-to-parent')} onPress={() => goTo('feedback', { batch: d.class.batch, session: d.class.session, student: first })} />}</>}>
    <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 6 }}><View aria-hidden style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: waits ? c.warnBox : c.good, alignItems: 'center', justifyContent: 'center' }}><T size={30} weight={800} color={c.onGood}>{waits ? '⏳' : '✓'}</T></View><View style={{ marginTop: 10 }}><Head>{waits ? d.class.name : t('rev.done-coach', { name: coach.name })}</Head></View><Quiet>{waits ? dayName(d.class.startsAt, zone) : `${d.class.name} · ${dayName(d.class.startsAt, zone)}`}</Quiet></View>
    {(waits || done.cancelled) && <View role="status" style={{ borderRadius: 18, backgroundColor: c.warnBox, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 8 }}><T size={13.5} line={1.5}>{done.cancelled ? t('rev.class-cancelled') : no ? t(refusedReview(no.why)) : `${t(KEPT())}.`}</T></View>}
    {done.news.length > 0 && <View style={{ borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}><Label>{t('rev.new-across')}</Label>{done.news.map(n => <T key={n.about + n.line} size={13.5} line={1.5} style={{ marginTop: 4 }}><T size={13.5} line={1.5} weight={700}>{`${n.about}:`}</T>{` ${n.line}.`}</T>)}</View>}
    {to('class', '📅', t('rev.went-class'), later(aim ? t('rev.went-aim', { notes: countNotes(cls, t), aim: t(aim === 'yes' ? 'rev.aim-reached' : aim === 'part' ? 'rev.aim-part' : 'rev.aim-no') }) : countNotes(cls, t)), () => goTo('chist', { batch: d.class.batch }))}
    {kids.map(id => { const name = data.shown.children[id] ?? ''; return to(id, [...name][0] ?? '', name, waits ? later(countNotes(lines.filter(l => l.student === id).length, t)) : t('rev.added-to-page', { count: lines.filter(l => l.student === id).length, name: name.split(' ')[0] }), () => goTo('student', { student: id })); })}
    {y > 0 && to('teach', '🌱', t('rev.went-teach'), later(y === 1 ? t('rev.reflection') : t('rev.reflections', { count: y })), () => goTo('teach'))}{nx > 0 && to('plan', '🗓', t('rev.went-plan'), later(nx === 1 ? t('rev.idea-added') : t('rev.ideas-added', { count: nx })), () => goTo('plan', next ? { session: next.id } : {}))}
    <Quiet style={{ marginTop: 10 }}>{done.keep && !done.lostSound ? t('rev.recording-stays', { date: dayShort(new Date(Date.now() + KEPT_MS).toISOString(), zone) }) : t(done.lostSound ? 'rev.sound-lost' : done.had ? 'rev.recording-deleted' : 'rev.nothing-else')}</Quiet></CaptureSheet>;
}
