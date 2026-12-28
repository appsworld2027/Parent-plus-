// The small parts of Check and choose, drawn as the prototype draws them (.dst, .csr, .banner, .skc, .rvperm, .aic, .rvi). Pure drawing.
import React, { useState } from 'react';
import { Platform, ScrollView, View, type ViewStyle } from 'react-native';
import { INK } from '../../../ui/v6/ink';
import { Btn, FieldBox, T, Tap } from '../../../ui/v6/kit';
import { useLook } from '../../../ui/v6/look';
import { Quiet, Together } from '../../../ui/v6/parts';
import { guessId } from '../../review/inSight';
import { SwitchRow, clock } from '../parts';
import type { Problem } from './notes';
import type { CheckValues, Kid, Point, Skill } from './types';

const WEB = Platform.OS === 'web', NONE = { top: 0, right: 0, bottom: 0, left: 0 };
/** Choices beside each other in one row that slides. */
export function ChoiceRow<K extends string>({ items, on, onPick, label }: { items: readonly { id: K; name: string }[]; on: (id: K) => boolean; onPick: (id: K) => void; label: string }) {
  const { c } = useLook();
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" role="group" aria-label={label} style={{ marginTop: 5, marginHorizontal: -3, flexGrow: 0 }} contentContainerStyle={{ flexGrow: 1, gap: 6, padding: 3 }}>{items.map(x => { const chosen = on(x.id);
    return <Tap key={x.id} reach={{ ...NONE, top: 3, bottom: 3 }} accessibilityRole="button" accessibilityLabel={x.name} aria-pressed={chosen} onPress={() => onPick(x.id)} style={{ flexGrow: 1, flexShrink: 0, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 6, borderRadius: 999, borderWidth: 1, borderColor: chosen ? 'transparent' : c.line, backgroundColor: chosen ? c.accent : c.chip }}><T size={12.5} weight={600} color={chosen ? c.onAccent : c.ink} numberOfLines={1}>{x.name}</T></Tap>; })}</ScrollView>;
}
export function Box({ children, top = 10 }: React.PropsWithChildren<{ top?: number }>) { const { c } = useLook(); return <View style={{ marginTop: top, borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}>{children}</View>; }
export function Heading({ children }: React.PropsWithChildren) { return <T accessibilityRole="header" aria-level={3} size={17} weight={700} line={1.2} track={-0.01} style={{ marginTop: 20, marginBottom: 4 }}>{children}</T>; }
/** V6's own text box: 2.4 points higher than FieldBox draws one of the same lines. */
export function Words({ lines, ...props }: { lines: number } & Omit<React.ComponentProps<typeof FieldBox>, 'multiline' | 'numberOfLines' | 'showLabel'>) { const { scale } = useLook(); return <FieldBox {...props} showLabel={false} multiline numberOfLines={lines} style={{ minHeight: 24 + 19.6 * lines * scale }} />; }
/** The button stands in the line of the words, as in V6; on a phone's app under them. */
export function Warn({ children, alert = false, action, onPress }: { children: string; alert?: boolean; action?: string; onPress?: () => void }) {
  const { c } = useLook(), button = !!action && <Btn small title={action} onPress={onPress!} />;
  return <View {...(alert ? { role: 'alert' as const } : {})} style={{ marginVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: c.warn, backgroundColor: c.warnSoft, paddingVertical: 9, paddingHorizontal: 12, gap: 8 }}><T size={12.5} weight={600} color={c.warn}>{children}{WEB && button && <>{' '}<View style={{ display: 'inline-flex' as 'flex', marginLeft: 4 }}>{button}</View></>}</T>{!WEB && button}</View>;
}
export function SkillChips({ skills, chosen, onTap }: { skills: readonly string[]; chosen: readonly Skill[]; onTap: (skill: string) => void }) {
  const { t, c } = useLook();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{skills.map(skill => { const v = chosen.find(s => s.skill === skill)?.value, tone = v === 'up' ? c.good : v === 'work' ? c.warn : c.ink;
    return <Tap key={skill} under reach={{ top: 5, right: 2, bottom: 6, left: 2 }} accessibilityRole="button" accessibilityLabel={t(v === 'up' ? 'check.skill-up' : v === 'work' ? 'check.skill-work' : 'check.skill-none', { skill })} onPress={() => onTap(skill)} style={{ minHeight: 33.5, justifyContent: 'center', paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: v ? tone : c.line, backgroundColor: v === 'up' ? c.dotUp : v === 'work' ? c.dotWork : c.chip, marginTop: 3, marginRight: 4 }}><T size={12.5} weight={600} color={tone}>{`${v === 'up' ? '▲ ' : v === 'work' ? '○ ' : ''}${skill}`}</T></Tap>; })}</View>;
}
export function Confirm({ on, onChange, children }: { on: boolean; onChange: (on: boolean) => void; children: string }) {
  const { c } = useLook(), tap = () => onChange(!on); return <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 10 }}><Tap role="checkbox" aria-checked={on} accessibilityLabel={children} reach={{ top: 11, right: 10, bottom: 11, left: 12 }} onPress={tap} style={{ width: 22, height: 22, borderRadius: 4, borderWidth: 1, borderColor: on ? c.main : c.muted, backgroundColor: on ? c.main : c.field, alignItems: 'center', justifyContent: 'center' }}>{on ? <T size={14} weight={800} color={c.onMain}>✓</T> : null}</Tap>
    <View aria-hidden onStartShouldSetResponder={() => true} onResponderRelease={tap} style={{ flex: 1 }}><T size={13}>{children}</T></View></View>;
}

/* ---------- Fill in the notes ---------- */
export type AiState = { at: 'ask' } | { at: 'run'; step: 0 | 1 } | { at: 'done' } | { at: 'fail'; problem: Problem; names: string };
/** The ring of colours is a line around the card, with the colours behind it: the two-part background of V6 does not come through on the web. A line, not a space: browsers round 1.5 down for the one and up for the other. */
const RING = { marginTop: 14, borderRadius: 20, borderWidth: 1.5, ...(WEB ? { borderColor: 'transparent', backgroundImage: `conic-gradient(from 90deg,${INK.ring.join(',')})`, backgroundOrigin: 'border-box' } : { borderColor: INK.ring[0] }) } as ViewStyle;
const FAILED = { who: ['check.ai-who', 'check.ai-who-sub'], agree: ['check.ai-agree', 'check.ai-agree-sub'], none: ['check.ai-none', 'check.ai-none-sub'], busy: ['check.ai-busy', 'check.ai-busy-sub'], pic: ['check.ai-pic', 'check.ai-pic-sub'], bad: ['check.ai-bad', 'check.ai-bad-sub'] } as const;
export function AiCard({ state, onStart, onStop }: { state: AiState; onStart: () => void; onStop: () => void }) {
  const { t, c } = useLook(), step = (done: boolean, words: string, first = false) => <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 12, marginTop: first ? 8 : 0, marginBottom: 8 }}><View aria-hidden style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.good, alignItems: 'center', justifyContent: 'center' }}><T weight={800} color={c.onGood}>{done ? '✓' : '…'}</T></View><T style={{ flex: 1 }}>{words}</T></View>;
  const card = (inside: React.ReactNode, live = false) => <View testID="v6-ai-card" {...(live ? { role: 'status' as const, accessibilityLiveRegion: 'polite' as const } : {})} style={RING}><View style={{ padding: 14, borderRadius: 18.5, backgroundColor: c.aiCard }}>{inside}</View></View>;
  if (state.at === 'run') return card(<><T weight={700}>{t('check.ai-writing')}</T>{step(state.step > 0, t('check.ai-step-pictures'), true)}{state.step > 0 && step(false, t('check.ai-step-notes'))}<Quiet>{t('check.ai-usually')}</Quiet><Btn small title={t('check.ai-stop')} onPress={onStop} /></>, true);
  if (state.at === 'done') return card(<><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><T weight={700} style={{ flexShrink: 1 }}>{t('check.ai-done')}</T><Btn small kind="ghost" title={t('check.ai-again')} onPress={onStart} /></View><Quiet>{t('check.ai-check')}</Quiet></>);
  const [title, sub] = state.at === 'fail' ? FAILED[state.problem] : ['check.ai-title', 'check.ai-about'] as const, words = <><T weight={700}>{t(title, title === 'check.ai-agree' ? { names: state.at === 'fail' ? state.names : '' } : {})}</T><Quiet>{t(sub)}</Quiet></>;
  return card(<>{state.at === 'fail' ? <View role="alert">{words}</View> : words}{!(state.at === 'fail' && (state.problem === 'none' || state.problem === 'agree')) && <Btn kind="accent" wide title={t('check.ai-button')} onPress={onStart} style={{ marginTop: 10 }} />}<Quiet size={12} style={{ marginTop: 8 }}>{t('check.ai-sent')}</Quiet></>);
}
/** Over the video, once it has been seen to its end. */
export function AiButton({ onPress }: { onPress: () => void }) {
  const { t, c } = useLook(); return <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 14, alignItems: 'center' }}><Tap reach={NONE} accessibilityRole="button" accessibilityLabel={t('check.ai-button')} onPress={onPress} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 22, backgroundColor: c.recordFace, boxShadow: c.aiShade }}><T weight={800} color={c.recordInk}>{t('check.ai-button')}</T></Tap></View>;
}

type PointsProps = { points: readonly Point[]; changing: string | null; onChanging: (id: string | null) => void; onKeep: (id: string) => void; onText: (id: string, text: string) => void; onRemove: (id: string) => void; onSkill: (id: string, skill: string) => void; onShow: (at: number) => void; kids: readonly Kid[]; onNotThem: (id: string) => void };
export function Points({ points, ...on }: PointsProps) { const { t } = useLook(); return points.length ? <><Heading>{t('check.key-points')}</Heading>{points.map(p => (on.changing === p.id ? <Changing key={p.id} p={p} {...on} /> : <PointRow key={p.id} p={p} {...on} />))}</> : null; }
type RowProps = Omit<PointsProps, 'points'> & { p: Point };
const useRow = (): ViewStyle => { const { c } = useLook(); return { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: c.line }; };
function Changing({ p, onText, onRemove }: RowProps) {
  const { t } = useLook(), [text, setText] = useState(p.body);
  return <View style={useRow()}><View style={{ flex: 1 }}><Words label={t('check.point-edit-box')} lines={2} maxLength={500} autoFocus value={text} onChangeText={setText} />
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}><Btn small kind="ghost" title={t('check.point-remove')} onPress={() => onRemove(p.id)} /><Btn small kind="accent" title={t('check.point-done')} onPress={() => onText(p.id, text)} style={{ flex: 1, alignSelf: 'auto' }} /></View></View></View>;
}
function PointRow({ p, onChanging, onKeep, onRemove, onSkill, onShow, kids, onNotThem }: RowProps) {
  const { t, c } = useLook(), row = useRow(), label: ViewStyle = { borderRadius: 8, paddingVertical: 4, paddingHorizontal: 8 }, small = (words: string, back: string, ink: string) => <View style={[label, { backgroundColor: back }]}><T size={11.5} weight={600} line={1.2} color={ink}>{words}</T></View>;
  if (p.source === 'ai_idea') return <View style={[row, { alignItems: 'center' }]}><View style={{ flex: 1 }}><T size={14.5} weight={600} line={1.35}>{p.body}</T><View style={{ flexDirection: 'row', marginTop: 4 }}><View style={{ borderRadius: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: c.warn, paddingVertical: 3, paddingHorizontal: 7 }}><T size={11.5} weight={600} line={1.2} color={c.warn}>{t('check.idea-for-next')}</T></View></View></View>
    {p.on ? <Btn small kind="accent" title={t('check.idea-added')} onPress={() => onKeep(p.id)} style={{ alignSelf: 'center' }} /> : <><Btn small title={t('check.idea-add')} label={t('check.idea-add-label', { text: p.body })} onPress={() => onKeep(p.id)} style={{ alignSelf: 'center' }} /><Tap reach={{ top: 5, right: 5, bottom: 5, left: 5 }} accessibilityRole="button" accessibilityLabel={t('check.idea-no', { text: p.body })} onPress={() => onRemove(p.id)} style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' }}><T color={c.muted}>✕</T></Tap></>}</View>;
  const heard = [...p.quote].length > 38 ? `${[...p.quote].slice(0, 36).join('')}…` : p.quote;
  return <View style={row}><Tap role="checkbox" aria-checked={p.on} reach={{ top: 9, right: 9, bottom: 9, left: 9 }} accessibilityLabel={t('check.point-keep', { text: p.body })} onPress={() => onKeep(p.id)} style={{ width: 26, height: 26, marginVertical: 1, borderRadius: 9, borderWidth: 1.5, borderColor: p.on ? c.good : c.muted, backgroundColor: p.on ? c.good : 'transparent', alignItems: 'center', justifyContent: 'center' }}><T weight={800} color={c.onGood}>{p.on ? '✓' : ''}</T></Tap>
    <View style={{ flex: 1 }}><Tap nativeID={`v6-point-${p.id}`} reach={{ ...NONE, top: 9 }} accessibilityRole="button" accessibilityLabel={t('check.point-edit', { text: p.body })} onPress={() => onChanging(p.id)} style={{ width: '100%', paddingVertical: 3 }}><T size={14.5} color={p.on ? c.ink : c.muted} style={!p.on && { textDecorationLine: 'line-through' }}>{p.body}</T></Tap>
      <Together style={{ gap: 6, marginTop: 4, opacity: p.on ? 1 : 0.55 }}>
        {p.source === 'ai_saw' && p.at !== null ? <Tap under reach={{ top: 10, right: 2, bottom: 10, left: 2 }} accessibilityRole="button" accessibilityLabel={t('check.point-saw-label', { time: clock(p.at) })} onPress={() => onShow(p.at!)} style={[label, { backgroundColor: c.source }]}><T size={11.5} weight={600} line={1.2} color={c.date}>{t('check.point-saw', { time: clock(p.at) })}</T></Tap> : small(t('check.point-heard', { words: heard }), c.said, c.saidInk)}
        {p.edited && small(t('check.point-edited'), c.said, c.saidInk)}
        {p.skills.map(s => { const up = s.value === 'up'; return <Tap key={s.skill} under reach={{ top: 10, right: 2, bottom: 10, left: 2 }} accessibilityRole="button" accessibilityLabel={t(up ? 'check.point-skill-up' : 'check.point-skill-work', { skill: s.skill })} onPress={() => onSkill(p.id, s.skill)} style={[label, { backgroundColor: up ? c.goodSoft : c.warnSoft }]}><T size={11.5} weight={600} line={1.2} color={up ? c.good : c.warn}>{`${up ? '▲' : '○'} ${s.skill}`}</T></Tap>; })}
      </Together>
      {!!p.guess && p.on && !!p.student && <View testID="v6-guess" nativeID={guessId(p)}><Quiet style={{ marginTop: 4 }} color={c.warn}>{t('check.point-guess', { name: kids.find(k => k.id === p.student)?.name ?? t('check.point-guess-child'), words: p.quote })}</Quiet><Btn small kind="ghost" title={t('check.point-not-them', { name: kids.find(k => k.id === p.student)?.shown ?? t('check.point-guess-child') })} onPress={() => onNotThem(p.id)} style={{ alignSelf: 'flex-start' }} /></View>}</View></View>;
}
/** The skills of the ticked points count over time only when the coach says so. */
export function LinkProgress({ v, kids, onChange }: { v: CheckValues; kids: readonly Kid[]; onChange: (on: boolean) => void }) {
  const { t } = useLook(), of = [...new Set(v.points.filter(p => p.on && p.student && p.skills.length).map(p => p.student!))]; if (!of.length || v.purpose === 'keep' || v.purpose === 'me') return null;
  return <Box><SwitchRow title={of.length === 1 ? t('check.link-one', { name: kids.find(k => k.id === of[0])?.shown ?? '' }) : t('check.link-many')} sub={t('check.link-sub')} on={v.progress} onChange={onChange} /></Box>;
}
