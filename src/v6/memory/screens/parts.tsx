// What the memory screens share: a kept line with its source and exact words (V6-R-80), a moment, a class date, the empty page. Sizes are the prototype's (`noteLine`, `memCard`, `memList`, `recRow`).
import React, { useState } from 'react';
import { View, type ViewStyle } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import type { AppTextKey } from '../../../library';
import type { Aim } from '../../../contracts/classReview';
import { T, Tap } from '../../../ui/v6/kit';
import { v6Date } from '../../../ui/v6/dates';
import { useLook } from '../../../ui/v6/look';
import { ListRow } from '../../../ui/v6/parts';
import { EmptyCard } from '../../../ui/v6/states';
import { SkillLabel } from '../../record/parts';
import { useShell } from '../../shell/context';
import { sourceOf, type ClassDay, type MemoryNote } from '../rules';
import type { DayMoments } from './model';

const first = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1), line: ViewStyle = { flexDirection: 'row', flexWrap: 'wrap', gap: 6 };
export const AIM: Record<Aim, readonly [string, AppTextKey]> = { yes: ['✓', 'chist.aim-reached'], part: ['◐', 'chist.aim-partly'], no: ['○', 'chist.aim-not-yet'] };
export const aimOf = (d: ClassDay): Aim | null => d.reviews[0]?.aim ?? null;
export const useZone = () => useAuth().academy?.timezone ?? 'Asia/Kolkata';
/** "Wed, 16 Dec", and "16 Dec" where V6 has no room. */
export const useDay = () => { const timeZone = useZone(); return { long: (iso: string) => v6Date(iso, { timeZone, year: false }), short: (iso: string) => v6Date(iso, { timeZone, year: false, weekday: false }) }; };

function Source({ note, opens }: { note: MemoryNote; opens: boolean }) {
  const { t, c } = useLook(), idea = note.source === 'ai_idea', words = ['said', 'wrote', 'added', 'tapped', 'ai_heard'].includes(note.source), title = sourceOf(note, t);
  return <View style={{ borderRadius: 8, ...(idea ? { borderWidth: 1, borderStyle: 'dashed', borderColor: c.warn, paddingVertical: 3, paddingHorizontal: 7 } : { paddingVertical: 4, paddingHorizontal: 8, backgroundColor: words ? c.said : c.source }) }}><T size={11.5} weight={600} line={1.2} color={idea ? c.warn : words ? c.saidInk : c.date}>{opens ? `${title} ⌄` : title}</T></View>;
}
export function Skills({ note }: { note: MemoryNote }) { return <>{note.skills.map(s => <SkillLabel key={s.skill} skill={first(s.skill)} value={s.value} />)}</>; }
/** One kept line. A tap on where it came from shows the exact words behind it. */
export function NoteLine({ note, last }: { note: MemoryNote; last: boolean }) {
  const { t, c } = useLook(), [open, setOpen] = useState(false), words = note.source === 'tapped' ? null : note.quote;
  return <View style={{ paddingTop: 9, paddingBottom: last ? 0 : 9, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
    <T>{note.body}</T>
    {note.safety && <T size={12.5} weight={600} color={c.warn} style={{ marginTop: 2 }}>{t('crec.about-safety')}</T>}
    {words ? <Tap reach={{ top: 8, right: 0, bottom: 8, left: 0 }} aria-expanded={open} accessibilityState={{ expanded: open }} onPress={() => setOpen(o => !o)} style={[line, { marginTop: 4, paddingVertical: 3 }]}><Source note={note} opens /><Skills note={note} /></Tap>
      : <View style={[line, { marginTop: 4 }]}><Source note={note} opens={false} /><Skills note={note} /></View>}
    {open && !!words && <View style={{ marginTop: 8, paddingVertical: 2, paddingLeft: 10, borderLeftWidth: 3, borderLeftColor: note.source === 'ai_idea' ? c.warn : c.main }}><T size={13} line={1.45} color={c.date}>{t(note.source === 'ai_idea' ? 'crec.because-of' : 'crec.quote', { words })}</T></View>}
  </View>;
}
/** The moments of each class date. A tap opens the recording it came from, or the class review. */
export function Moments({ list, top }: { list: readonly DayMoments[]; /** The space above the first day. */ top: number }) {
  const { c } = useLook(), day = useDay();
  return <>{list.map(({ day: d, notes }, i) => <View key={d.session}><T accessibilityRole="header" aria-level={3} size={13} weight={700} color={c.muted} style={{ marginTop: i ? 16 : top, marginBottom: 6 }}>{day.long(d.startsAt)}</T>{notes.map((n, k) => <Moment key={n.id} day={d} note={n} top={k ? 8 : 0} />)}</View>)}<View pointerEvents="none" style={{ height: 8 }} /></>;
}
function Moment({ day, note, top }: { day: ClassDay; note: MemoryNote; top: number }) {
  const { t, c } = useLook(), shell = useShell(), child = note.section === 'student' ? note.studentName ?? '' : '', chips = note.skills.length > 0 || !day.reviewed;
  return <Tap reach={{ top: 0, right: 0, bottom: 0, left: 0 }} onPress={() => (note.capture && note.mine ? shell.go('rec1', { capture: note.capture }) : shell.go('crec', { session: day.session, batch: day.batch }))}
    style={{ flexDirection: 'row', alignItems: 'stretch', gap: 12, marginTop: top, padding: 12, borderRadius: 20, borderWidth: 1, borderColor: c.line, backgroundColor: c.segments }}>
    <View aria-hidden style={{ width: 64, height: 64, borderRadius: 16, backgroundColor: c.number, alignItems: 'center', justifyContent: 'center' }}><T size={22} weight={800}>{child ? [...child.trim()][0]?.toLocaleUpperCase() : '★'}</T></View>
    <View style={{ flex: 1, minWidth: 0 }}>
      <T size={14.5} weight={700} line={1.3}>{note.activity?.name ? first(note.activity.name) : t(child ? 'chist.in-class' : 'chist.the-class')}</T>
      {!!child && <T size={12} color={c.muted} style={{ marginTop: 2.95 }}>{child}</T>}
      <T size={13.5} style={{ marginTop: 2 }}>{note.body}</T>
      {chips && <View style={[line, { marginTop: 4 }]}><Skills note={note} />{!day.reviewed && <View style={{ borderRadius: 8, paddingVertical: 4, paddingHorizontal: 8, backgroundColor: c.source }}><T size={11.5} weight={600} line={1.2} color={c.date}>{t('chist.not-reviewed-yet')}</T></View>}</View>}
    </View></Tap>;
}
/** A round sign or number at the start of a row. */
export function Round({ children, back, color, weight = 700, sign = false }: { children: string; /** The words beside it say the same. */ sign?: boolean; back?: string; color?: string; weight?: 700 | 800 }) { const { c } = useLook(); return <View aria-hidden={sign} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: back ?? c.number, alignItems: 'center', justifyContent: 'center' }}><T weight={weight} color={color ?? c.ink}>{children}</T></View>; }
/** One class date of the list. */
export function DayRow({ day, last }: { day: ClassDay; last: boolean }) {
  const { t } = useLook(), shell = useShell(), date = useDay().long(day.startsAt), aim = aimOf(day), n = day.notes.length;
  const state = !day.reviewed ? t('chist.not-reviewed-yet') : aim ? t(AIM[aim][1]) : t('chist.aim-not-recorded'), sub = `${state} · ${n === 1 ? t('chist.one-note') : t('chist.count-notes', { count: n })}`;
  return <ListRow lead={<Round sign>{aim ? AIM[aim][0] : '–'}</Round>} title={date} sub={sub} right="›" last={last} onPress={() => shell.go('crec', { session: day.session, batch: day.batch })} />;
}
export function NothingYet({ title, message }: { title: AppTextKey; message: AppTextKey }) { const { t } = useLook(), shell = useShell(); return <EmptyCard title={t(title)} message={t(message)} action={t('chist.review-a-class')} onPress={() => shell.review()} />; }
