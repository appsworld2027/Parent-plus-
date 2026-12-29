// The pieces of the memory that several screens draw (V6.6-CHG-37 to 50): a kept line with its source, the dots, then and now, moments, the review card. Sizes are the prototype's own.
import React, { useState } from 'react';
import { View, type ViewStyle } from 'react-native';
import type { Aim, SkillValue } from '../../contracts/classReview';
import type { Words } from '../../library';
import { v6Date } from '../../ui/v6/dates';
import { Btn, NO_REACH, T, Tap } from '../../ui/v6/kit';
import { useTight } from '../../ui/v6/dock';
import { useLook } from '../../ui/v6/look';
import { Card, Label, Mark, Quiet, Title } from '../../ui/v6/parts';
import { Gradient, underLine } from '../../ui/v6/pictures';
import { sourceOf, type ClassDay, type MemoryNote, type ThenAndNow } from './rules';

const capital = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);
const row: ViewStyle = { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, tag: ViewStyle = { borderRadius: 8, paddingVertical: 4, paddingHorizontal: 8 };
/** "Mon, 21 Dec" and "21 Dec", in the academy's day. */
export const dayName = (at: string, timeZone: string) => v6Date(at, { timeZone, year: false }), dayShort = (at: string, timeZone: string) => v6Date(at, { timeZone, year: false, weekday: false });
export function SkillTag({ skill, value }: { skill: string; value: SkillValue }) {
  const { c, t } = useLook(), up = value === 'up'; return <View style={[tag, { backgroundColor: up ? c.goodSoft : c.warnSoft }]}><T size={11.5} weight={600} line={1.2} color={up ? c.good : c.warn}>{`${up ? '▲' : '○'} ${skill}`}</T></View>;
}
/** Where a line came from; an idea has a broken line around it. */
export function SourceTag({ note, opens = false }: { note: Pick<MemoryNote, 'source' | 'edited' | 'at'> & { mine?: boolean }; opens?: boolean }) {
  const { c, t } = useLook(), idea = note.source === 'ai_idea', reg = note.source === 'ai_saw' || note.source === 'moment';
  return <View style={idea ? { ...tag, paddingVertical: 3, paddingHorizontal: 7, borderWidth: 1, borderStyle: 'dashed', borderColor: c.warn } : { ...tag, backgroundColor: reg ? c.source : c.number }}><T size={11.5} weight={600} line={1.2} color={idea ? c.warn : reg ? c.date : c.saidInk}>{`${sourceOf(note, t)}${opens ? ' ⌄' : ''}`}</T></View>;
}
/** The exact words behind a line. */
export function Quote({ children, idea = false }: { children: string; idea?: boolean }) { const { c } = useLook(); return <View style={{ borderLeftWidth: 3, borderLeftColor: idea ? c.warn : c.main, paddingVertical: 2, paddingLeft: 10, marginTop: 8 }}><T size={13} line={1.45} color={c.date}>{children}</T></View>; }
/** One kept line. On a child's page give it through `forChildPage` first. */
export function NoteLine({ note, last = false, by }: { note: MemoryNote; last?: boolean; /** Whose line it is, where two coaches wrote about one class. */ by?: string }) {
  const { c, t } = useLook(), [open, setOpen] = useState(false), words = note.source !== 'tapped' ? note.quote : null, tags = note.skills.map(s => <SkillTag key={s.skill} skill={capital(s.skill)} value={s.value} />);
  return <View style={{ paddingTop: 9, paddingBottom: last ? 0 : 9, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}><T>{note.body}</T>{note.safety && <T size={12.5} weight={600} color={c.warn} style={{ marginTop: 2 }}>{t('crec.about-safety')}</T>}{!!by && <Quiet size={12} style={{ marginTop: 2 }}>{by}</Quiet>}
    {words ? <Tap reach={{ ...NO_REACH, top: 8, bottom: 8 }} aria-expanded={open} accessibilityLabel={t(open ? 'memory.hide-words' : 'memory.show-words', { source: [sourceOf(note, t), ...note.skills.map(s => t(s.value === 'up' ? 'rec.skill-up' : 'rec.skill-work', { skill: s.skill }))].join(', ') })} onPress={() => setOpen(!open)} style={[row, { marginTop: 4, paddingVertical: 3 }]}><SourceTag note={note} opens />{tags}</Tap> : <View style={[row, { marginTop: 4 }]}><SourceTag note={note} />{tags}</View>}
    {open && !!words && <Quote idea={note.source === 'ai_idea'}>{note.source === 'ai_idea' ? t('memory.because', { words }) : `“${words}”`}</Quote>}</View>;
}
/** The last five classes: going well, needs practice, not noted. */
export function Dots({ values }: { values: readonly (SkillValue | null)[] }) {
  const { c, t } = useLook(), list = values.map(v => t(v === 'up' ? 'memory.dot-up' : v === 'work' ? 'memory.dot-work' : 'memory.dot-none')).join(', ');
  return <View accessible accessibilityLabel={t('memory.dots', { count: values.length, list })} style={{ flexDirection: 'row', gap: 5 }}>{values.map((v, i) => <View key={i} style={{ width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: v === 'up' ? c.dotUp : v === 'work' ? c.dotWork : c.field }}><T size={11} weight={v === 'work' ? 800 : 400} color={v === 'up' ? c.good : v === 'work' ? c.warn : c.muted}>{v === 'up' ? '▲' : v === 'work' ? '○' : '·'}</T></View>)}</View>;
}
/** The first and the newest note on one skill. The lines come through `forChildPage`. What follows it takes `top={12}`: it is the larger of the two spaces. */
export function ThenNowCard({ pair, timeZone }: { pair: ThenAndNow; timeZone: string }) {
  const { c, t } = useLook(), stops = [[c.thenFrom, 0], [c.thenTo, 1]] as const;
  const side = (n: ThenAndNow['then'], then: boolean) => <View style={{ flex: 1, minWidth: 0 }}><T size={35 / 3} weight={700} line={1.68} color={c.muted}>{dayShort(n.startsAt, timeZone)}</T><T line={1.35} style={{ marginTop: 3, marginBottom: 8 }}>{n.body}</T><View style={{ flexDirection: 'row' }}><SkillTag skill={t(n.value === 'up' ? 'memory.going-well-now' : then ? 'memory.needed-practice-then' : 'memory.needs-practice-now')} value={n.value} /></View></View>;
  return <View style={[{ marginTop: 12, padding: 16, borderRadius: 24, borderWidth: 1, borderColor: c.thenLine, overflow: 'hidden' }, underLine(140, stops)]}><Gradient under angle={140} stops={stops} /><Label>{t('memory.then-and-now', { skill: pair.skill })}</Label>
    <View style={{ flexDirection: 'row', gap: 8, marginVertical: 10 }}>{side(pair.then, true)}<T aria-hidden size={24} color={c.good} style={{ alignSelf: 'center' }}>›</T>{side(pair.now, false)}</View><Quiet size={12}>{t(pair.then.mine && pair.now.mine ? 'memory.not-a-test' : 'memory.kept-not-a-test')}</Quiet></View>;
}
export type Moment = { day: Pick<ClassDay, 'session' | 'startsAt' | 'reviewed'>; note: MemoryNote };
/** Kept lines by class day, newest first. `picture`: the shared picture of a line, drawn by lane G. */
export function MomentList({ items, who = false, top = 16, timeZone, onOpen, picture }: { items: readonly Moment[]; /** Names the child on each. */ who?: boolean; /** The space above the first day. */ top?: number; timeZone: string; onOpen: (m: Moment) => void; picture?: (note: MemoryNote) => React.ReactNode }) {
  const { c, t } = useLook();
  return <>{items.map((m, i) => { const shared = picture?.(m.note) ?? null, title = capital(m.note.activity?.name ?? '') || t(m.note.student ? 'memory.in-class' : 'memory.the-class');
    return <React.Fragment key={m.note.id}>{m.day.session !== items[i - 1]?.day.session && <T accessibilityRole="header" size={13} weight={700} color={c.muted} style={{ marginTop: i ? 8 : top, marginBottom: 6 }}>{dayName(m.day.startsAt, timeZone)}</T>}
      <Tap reach={NO_REACH} onPress={() => onOpen(m)} style={{ flexDirection: 'row', gap: 12, padding: 12, borderRadius: 20, backgroundColor: c.segments, borderWidth: 1, borderColor: c.line, marginBottom: 8 }}>
        <View aria-hidden style={{ width: 64, height: 64, borderRadius: 16, overflow: 'hidden', backgroundColor: c.number, alignItems: 'center', justifyContent: 'center' }}>{shared ?? <T size={22} weight={800}>{m.note.student ? [...(m.note.studentName ?? '')][0]?.toUpperCase() : '★'}</T>}</View>
        <View style={{ flex: 1, minWidth: 0 }}><T size={14.5} weight={700} line={1.3}>{title}</T>{who && !!m.note.studentName && <Quiet size={12} style={{ marginTop: 2.95 }}>{m.note.studentName}</Quiet>}<T size={13.5} style={{ marginTop: 2 }}>{m.note.body}</T>
          {m.note.safety && <T size={12.5} weight={600} color={c.warn} style={{ marginTop: 2 }}>{t('crec.about-safety')}</T>}
          {(m.note.skills.length > 0 || !m.day.reviewed || !m.note.mine) && <View style={[row, { marginTop: 4 }]}>{!m.note.mine && <SourceTag note={m.note} />}{m.note.skills.map(s => <SkillTag key={s.skill} skill={capital(s.skill)} value={s.value} />)}{!m.day.reviewed && <View style={[tag, { backgroundColor: c.source }]}><T size={11.5} weight={600} line={1.2} color={c.date}>{t('memory.not-reviewed-yet')}</T></View>}</View>}</View>
      </Tap></React.Fragment>; })}</>;
}
export const momentsOf = (days: readonly ClassDay[], keep: (n: MemoryNote) => boolean = () => true): Moment[] => [...days].reverse().flatMap(day => day.notes.filter(n => n.section !== 'you' && n.section !== 'next' && keep(n)).map(note => ({ day, note })));

/* ---------- the class review, on Home, Feedback and Class history ---------- */
export const AIM = { yes: '✓', part: '◐', no: '○' } as const;
/** The aim as it was answered: the reader's own answer first, else the first coach who gave one. */
export const aimOf = (day: Pick<ClassDay, 'reviews'>): Aim | null => day.reviews.find(r => r.aim)?.aim ?? null;
export const aimWords = (aim: Aim | null, t: Words) => t(aim === 'yes' ? 'review.aim-yes' : aim === 'part' ? 'review.aim-part' : aim === 'no' ? 'review.aim-no' : 'review.aim-none');
export const countNotes = (n: number, t: Words) => (n === 1 ? t('review.one-note') : t('review.count-notes', { count: n }));
/** One class in a list: the aim, the day, how much was kept. */
export function ReviewRow({ day, timeZone, last = false, onPress }: { day: ClassDay; timeZone: string; last?: boolean; onPress: () => void }) {
  const { c, t } = useLook(), tight = useTight(), aim = aimOf(day), title = dayName(day.startsAt, timeZone), sub = `${day.reviewed ? aimWords(aim, t) : t('memory.not-reviewed-yet')} · ${countNotes(day.notes.length, t)}`;
  return <Tap reach={NO_REACH} accessibilityLabel={`${title}. ${sub}`} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: tight ? 8 : 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}><Mark tone="number" weight={700}>{aim ? AIM[aim] : '–'}</Mark><View style={{ flex: 1 }}><T weight={700}>{title}</T><Quiet>{sub}</Quiet></View><T>›</T></Tap>;
}
/** The round button with the microphone. */
export function TalkButton({ label, onPress, size = 64, sign = 25 }: { label: string; onPress: () => void; size?: number; sign?: number }) { const { c } = useLook(); return <Tap reach={NO_REACH} accessibilityLabel={label} onPress={onPress} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.main, alignItems: 'center', justifyContent: 'center' }}><T size={sign} color={c.onMain}>🎙</T></Tap>; }
/** Home and Feedback once a class is over: to review, reviewed, or reviewed and still only on this phone. */
export function ReviewCard({ name, startsAt, timeZone, notes, waits, moments, onReview, onTalk, onOpen, top }: { name: string; startsAt: string; timeZone: string; /** How many were saved; null: not reviewed yet. */ notes: number | null; /** So many are not sent yet (`MemoryRow`); undefined: all are saved. */ waits?: number; moments: number; onReview: () => void; onTalk: () => void; onOpen: () => void; top?: number }) {
  const { c, t } = useLook(), date = dayName(startsAt, timeZone);
  if (notes !== null) return <Card top={top} onPress={onOpen}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}><View style={{ flex: 1 }}><Label color={waits === undefined ? c.good : c.warn}>{waits === undefined ? t('review.class-reviewed') : `⏳ ${t('saved.not-yet')}`}</Label><Title>{`${name}, ${date}`}</Title>{waits === undefined ? <Quiet>{notes === 1 ? t('review.note-saved') : t('review.notes-saved', { count: notes })}</Quiet> : waits > 0 && <Quiet>{countNotes(waits, t)}</Quiet>}</View><T>›</T></View></Card>;
  return <Card next top={top}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Tap reach={NO_REACH} onPress={onReview} style={{ flex: 1, minWidth: 0 }}><Label color={c.main}>{date}</Label><Title size={21}>{t('review.review-class', { name })}</Title><Quiet>{t('review.talk-line')}</Quiet>{moments > 0 && <Quiet>{moments === 1 ? t('review.moment-kept') : t('review.moments-kept', { count: moments })}</Quiet>}</Tap><TalkButton label={t('review.start-talking')} onPress={onTalk} /></View></Card>;
}
export function DraftCard({ name, startsAt, timeZone, onContinue, onDiscard, top }: { name: string; startsAt: string; timeZone: string; onContinue: () => void; onDiscard: () => void; top?: number }) {
  const { c, t } = useLook(); return <Card top={top}><Label color={c.warn}>{t('review.unfinished')}</Label><Title>{`${name}, ${dayName(startsAt, timeZone)}`}</Title><Quiet>{t('review.private-draft')}</Quiet><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}><Btn kind="main" small title={t('review.continue')} onPress={onContinue} /><Btn kind="ghost" small title={t('review.discard')} onPress={onDiscard} /></View></Card>;
}
