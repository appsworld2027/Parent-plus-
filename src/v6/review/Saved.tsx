// Saved (V6-SHT-45): where every line went, what is new across the classes, and the way to a message for a parent. Nothing was sent to anybody.
import React from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { Btn, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Label, ListRow, Mark, Quiet } from '../../ui/v6/parts';
import { countNotes, dayName } from '../memory/parts';
import { perTab } from '../outbox/live';
import { CaptureSheet, Head } from '../record/parts';
import { useShell } from '../shell/context';
import { WIDE, type PageProps } from './Asked';

export function Saved({ work: w, d, sheet }: PageProps) {
  const { c, t, coach } = useLook(), shell = useShell(), { academy } = useAuth(), done = w.done!, { data } = done, by = new Map<string, number>(); data.lines.forEach(l => { if (l.student) by.set(l.student, (by.get(l.student) ?? 0) + 1); });
  const cls = data.lines.filter(l => l.section === 'class').length, nx = data.lines.filter(l => l.section === 'next').length, y = data.reflections.length, aim = data.review.aim;
  // Only the owner's words reach a parent (V6-R-24); a line with a safety word is never offered for one.
  const first = appRole(academy) === 'Owner' ? [...by.keys()].find(id => data.lines.some(l => l.student === id && !l.safety)) : undefined;
  const goTo = (route: 'chist' | 'student' | 'teach' | 'plan' | 'feedback', params: Record<string, string> = {}) => { w.onClose(); shell.go(route, params); };
  const to = (key: string, icon: string, title: string, sub: string, onPress: () => void) => <ListRow key={key} lead={<Mark tone="number">{icon}</Mark>} title={title} sub={sub} right="›" onPress={onPress} />;
  return <CaptureSheet {...sheet} size="full" title={t('rev.saved')} step={2} foot={<><Btn {...WIDE} kind="main" title={t('rev.done')} onPress={w.onClose} />{!!first && <Btn wide kind="ghost" title={t('rev.write-to-parent')} onPress={() => goTo('feedback', { batch: d.class.batch, session: d.class.session, student: first })} />}</>}>
    <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 6 }}><View aria-hidden style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: c.good, alignItems: 'center', justifyContent: 'center' }}><T size={30} weight={800} color={c.onGood}>✓</T></View><View style={{ marginTop: 10 }}><Head>{t('rev.done-coach', { name: coach.name })}</Head></View><Quiet>{t('rev.class-day', { name: d.class.name, date: dayName(d.class.startsAt, w.world.timeZone) })}</Quiet></View>
    {(!done.sent || done.cancelled) && <View role="status" style={{ borderRadius: 18, backgroundColor: c.warnBox, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 8 }}><T size={13.5} line={1.5}>{t(done.cancelled ? 'rev.class-cancelled' : perTab ? 'rev.waits-open' : 'rev.waits')}</T></View>}
    {done.news.length > 0 && <View style={{ borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}><Label>{t('rev.new-across')}</Label>{done.news.map(n => <T key={n.about + n.line} size={13.5} line={1.5} style={{ marginTop: 4 }}>{t('rev.news', { about: n.about, line: n.line })}</T>)}</View>}
    {to('class', '📅', t('rev.went-class'), aim ? t('rev.went-aim', { notes: countNotes(cls, t), aim: t(aim === 'yes' ? 'rev.aim-reached' : aim === 'part' ? 'rev.aim-part' : 'rev.aim-no') }) : countNotes(cls, t), () => goTo('chist', { batch: d.class.batch }))}
    {[...by].map(([id, n]) => { const name = data.shown.children[id] ?? ''; return to(id, [...name][0] ?? '', name, t('rev.added-to-page', { count: n, name: name.split(' ')[0] }), () => goTo('student', { student: id })); })}
    {y > 0 && to('teach', '🌱', t('rev.went-teach'), y === 1 ? t('rev.reflection') : t('rev.reflections', { count: y }), () => goTo('teach'))}{nx > 0 && to('plan', '🗓', t('rev.went-plan'), nx === 1 ? t('rev.idea-added') : t('rev.ideas-added', { count: nx }), () => goTo('plan'))}
    <Quiet style={{ marginTop: 10 }}>{t(done.lostSound ? 'rev.sound-lost' : done.keep ? 'rev.recording-stays' : done.had ? 'rev.recording-deleted' : 'rev.nothing-else')}</Quiet></CaptureSheet>;
}
