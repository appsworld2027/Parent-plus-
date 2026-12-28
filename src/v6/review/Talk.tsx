// Capture (V6-SHT-28 to 33, 38 to 41): talk, listen back, write, or taps; the wait while it is prepared; and what the coach reads when a way is closed. Writing always works.
import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Btn, FieldBox, NO_REACH, T, Tap, useReducedMotion } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Light, Wave } from '../../ui/v6/motion';
import { Label, Quiet } from '../../ui/v6/parts';
import { MAX_VOICE_SECONDS } from '../../voice/service';
import { dayName } from '../memory/parts';
import { CaptureSheet, Head, Middle, RoundControl, SoundBar, SwitchRow, clock } from '../record/parts';
import { useShell } from '../shell/context';
import { classTime } from '../today/model';
import { WIDE, type PageProps } from './Asked';
import { momentsIn, secondsOf } from './draft';
import type { Problem } from './prepare';

const TROUBLE = { blocked: ['🔒', 'rev.blocked', 'rev.blocked-message'], offline: ['📡', 'rev.offline', 'rev.offline-message'], error: ['⚠️', 'rev.error', 'rev.error-message'], empty: ['🔎', 'rev.empty', 'rev.empty-message'], busy: ['⚠️', 'rev.busy', 'rev.error-message'], long: ['⚠️', 'rev.long', 'rev.long-message'] } as const satisfies Record<Problem | 'blocked', readonly [string, string, string]>;
/** What happens with it, said before the tap (V6-R-79). */
function Told({ words }: { words: string }) { const { c, t } = useLook(); return <View style={{ borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}><T weight={700}>{t('rev.if-prepare')}</T><T size={12.5} line={1.45} color={c.muted} style={{ marginTop: 4 }}>{words}</T></View>; }

export function Trouble({ work: w, d, sheet }: PageProps) {
  const { t } = w, [icon, head, words] = TROUBLE[w.trouble], mic = w.trouble === 'blocked', nothing = !d.sounds.length && d.mode !== 'write', half = mic || d.step === 'choose'; // nothing to check yet: the class stays in sight
  return <CaptureSheet {...sheet} size={half ? 'half' : 'full'} title={t('rev.review-class')} step={0} foot={<><Btn {...WIDE} kind="main" title={t(mic ? 'rev.try-microphone' : 'rev.try-again')} onPress={() => { if (w.trouble === 'long' && nothing) w.pick(); else void (mic ? w.retry() : nothing ? w.record(d) : w.ready(d)); }} /><Btn wide title={t('rev.write-instead')} onPress={w.write} />{mic || nothing ? <Btn wide title={t('rev.use-taps')} onPress={w.taps} /> : <Btn wide kind="ghost" title={t('rev.back-to-words')} onPress={() => w.setPage('work')} />}</>}>
    <View role="alert" style={{ flexGrow: 1 }}><Middle><T aria-hidden size={half ? 28 : 44} line={half ? 1.2 : 1.45}>{icon}</T><Head>{t(head)}</Head><Quiet center>{t(words)}</Quiet></Middle></View></CaptureSheet>;
}
export function Recording({ work: w, sheet }: PageProps) {
  const { c, t } = useLook(), { running, elapsed } = w;
  return <CaptureSheet {...sheet} size="half" title={t('rev.how-did-it-go')} step={0} controls foot={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Btn title={t(running ? 'rev.pause' : 'rev.resume')} onPress={running ? w.pause : w.resume} style={{ flex: 1, paddingHorizontal: 8 }} /><RoundControl kind="stop" turning={running ? 'fast' : 'off'} label={t('rev.stop-and-listen')} onPress={() => { void w.stop(); }} /><Btn kind="ghost" title={t('rev.start-again')} onPress={w.restart} style={{ flex: 1, paddingHorizontal: 8 }} /></View>}>
    <Middle><View role="status" style={{ borderRadius: 99, paddingVertical: 6, paddingHorizontal: 13, backgroundColor: running ? c.bad : c.aim }}><T size={12.5} weight={700} color={running ? c.stop : c.muted}>{t(running ? 'rev.recording-on-phone' : 'rev.paused')}</T></View><T role="timer" size={36} weight={800} line={1.1} track={-0.03} style={{ fontVariant: ['tabular-nums'] }}>{clock(Math.min(elapsed, MAX_VOICE_SECONDS))}</T>
      <Wave on={running} color={c.main} height={30} />
      {/* Three minutes; the part from 30 to 60 seconds is marked. */}<View aria-hidden style={{ width: '100%', maxWidth: 260, height: 6, borderRadius: 6, backgroundColor: c.source }}><View style={{ width: `${Math.min(100, elapsed / MAX_VOICE_SECONDS * 100)}%`, height: '100%', borderRadius: 6, backgroundColor: c.main }} /><View style={{ position: 'absolute', left: '16.6%', width: '16.7%', top: -3, bottom: -3, borderWidth: 1.5, borderColor: c.accent, borderRadius: 6 }} /></View><Quiet center>{t('rev.stops-at')}</Quiet>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>{(['rev.hint-class', 'rev.hint-child', 'rev.hint-you'] as const).map(k => <View key={k} style={{ borderWidth: 1, borderColor: c.line, borderRadius: 99, paddingVertical: 3, paddingHorizontal: 9 }}><T size={12} color={c.muted}>{t(k)}</T></View>)}</View></Middle></CaptureSheet>;
}
/** One step after the other, 0.7 seconds apart; with reduced motion all three stand there at once. */
export function Preparing({ work: w, d, sheet }: PageProps) {
  const { c, t } = useLook(), still = useReducedMotion(), [lines, setLines] = useState(1);
  useEffect(() => { if (still || lines >= 3) return; const timer = setTimeout(() => setLines(lines + 1), 700); return () => clearTimeout(timer); }, [lines, still]);
  return <CaptureSheet {...sheet} size="full" title={t('rev.preparing')} step={1} foot={<>{w.sortHere && <Btn {...WIDE} title={t('rev.sort-here')} onPress={() => { void w.sortHere?.(); }} />}{d.mode !== 'write' && <Btn wide kind="ghost" title={t('rev.write-myself')} onPress={w.write} />}</>}><View role="status" style={{ flexGrow: 1 }}><Middle><View aria-hidden style={{ width: 78, height: 78, borderRadius: 39, backgroundColor: c.main, alignItems: 'center', justifyContent: 'center' }}><T size={30} color={c.onMain}>✨</T></View>
    <View>{([d.mode === 'write' ? 'rev.step-read' : 'rev.step-hear', 'rev.step-names', 'rev.step-sort'] as const).map((k, i) => <Light key={k} on={still || i < lines} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}><View aria-hidden style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.good, alignItems: 'center', justifyContent: 'center' }}><T weight={800} color={c.onGood}>✓</T></View><T>{t(k)}</T></Light>)}</View></Middle></View></CaptureSheet>;
}
export function Writing({ work: w, d, sheet }: PageProps) {
  const { t, scale } = useLook(), some = !!d.words.trim();
  return <CaptureSheet {...sheet} size="full" title={t('rev.write-a-few-words')} step={0} foot={<><Btn {...WIDE} kind="main" title={t('rev.prepare')} disabled={!some} onPress={() => { void w.ready(d); }} /><Btn wide kind="ghost" title={t('rev.save-as-they-are')} disabled={!some} onPress={w.plain} /></>}>
    <Quiet>{`${d.class.name} · ${dayName(d.class.startsAt, w.world.timeZone)}`}</Quiet>{/* Recorded, but not turned into words: the coach listens and writes. */}{d.sounds.map(s => <View key={s.id} style={{ marginTop: 10 }}><SoundBar sound={w.soundOf(s.id)} seconds={s.seconds} /></View>)}
    <View style={{ marginTop: 10, marginBottom: 20 }}><FieldBox multiline showLabel={false} style={{ minHeight: 24 + 156.8 * scale }} numberOfLines={8} label={t('rev.your-words')} placeholder={t('rev.placeholder')} maxLength={2000} value={d.words} onChangeText={words => w.setD({ ...d, words })} /></View><Told words={t('rev.words-go')} /></CaptureSheet>;
}
export function Listening({ work: w, d, sheet }: PageProps) {
  const { c, t } = useLook(), file = d.mode === 'file', { allowed } = w;
  return <CaptureSheet {...sheet} size="full" title={t('rev.listen-back')} step={0} foot={<><Btn {...WIDE} kind="main" title={t('rev.prepare')} disabled={(file && !allowed) || !d.sounds.length} onPress={() => { void w.ready(d); }} /><Btn wide kind="ghost" title={t('rev.write-myself')} onPress={w.write} /></>}>
    <Middle><Head>{file ? t('rev.your-recording') : t('rev.recorded', { time: clock(secondsOf(d)) })}</Head>{d.sounds.map(s => <SoundBar key={s.id} sound={w.soundOf(s.id)} seconds={s.seconds} />)}
      {file ? <Tap role="checkbox" aria-checked={allowed} reach={NO_REACH} onPress={() => w.setAllowed(!allowed)} style={{ flexDirection: 'row', gap: 10, minHeight: 44 }}><View aria-hidden style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: allowed ? c.main : c.muted, backgroundColor: allowed ? c.main : 'transparent', alignItems: 'center', justifyContent: 'center' }}><T size={13} weight={800} color={c.onMain}>{allowed ? '✓' : ''}</T></View><T size={13} style={{ flex: 1 }}>{t('rev.permission')}</T></Tap>
        : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>{secondsOf(d) < MAX_VOICE_SECONDS - 1 && <Btn small title={t('rev.add-more')} onPress={() => { void w.record(d, true); }} />}<Btn small kind="ghost" title={t('rev.record-again')} onPress={() => { void w.record(d); }} /></View>}</Middle><Told words={t('rev.sound-goes')} /></CaptureSheet>;
}
export function Choose({ work: w, d, sheet }: PageProps) {
  const { c, t } = useLook(), shell = useShell(), here = { sessionId: d.class.session, batchId: d.class.batch }, moments = momentsIn(d.lines), out = (ids: string[]) => w.setD({ ...d, lines: d.lines.filter(l => !ids.includes(l.id)), gone: [...d.gone, ...ids] });
  const ways = [['⌨', 'rev.write', w.write], ['👆', 'rev.taps', w.taps], ['📷', 'rev.photo', () => shell.record({ way: 'photo', class: here, back: () => shell.review({ class: here }) })], ['⤴', 'rev.upload', w.pick]] as const;
  return <CaptureSheet {...sheet} size="half" title={t('rev.how-did-it-go')} step={0} foot={<Quiet center>{t('rev.stays-here')}</Quiet>}>
    <Quiet>{`${d.class.name} · ${dayName(d.class.startsAt, w.world.timeZone)} · ${classTime(d.class.startsAt, d.class.endsAt, w.world.timeZone)}`}</Quiet><Middle><View style={{ marginTop: 14, marginBottom: 8, borderRadius: 36, boxShadow: `0 0 0 12px ${c.nextGlow}` }}><RoundControl kind="record" size={72} label={t('rev.start-recording')} disabled={w.asking} onPress={() => { void w.record(d); }} /></View><Head>{t(w.asking ? 'rev.waiting-microphone' : 'rev.tap-and-talk')}</Head><Quiet center>{t('rev.plenty')}{'\n'}{t('rev.plenty-about')}</Quiet></Middle>
    {moments.length > 0 && <View style={{ borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}><Label>{t('rev.kept-during-class')}</Label><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 10, paddingBottom: 2 }}>{moments.map(m => <View key={m.key} style={{ width: 104 }}>
      <View aria-hidden style={{ height: 72, borderRadius: 12, backgroundColor: c.aim, alignItems: 'center', justifyContent: 'center' }}><T size={12} line={1.3}>{m.spoken ? '🎙' : '✎'}</T></View><T numberOfLines={1} size={12} line={1.3} style={{ marginTop: 4 }}>{m.text}</T>
      <Tap reach={{ top: 7, bottom: 7, left: 7, right: 7 }} accessibilityLabel={t('rev.delete-moment', { moment: m.text })} onPress={() => out(m.ids)} style={{ position: 'absolute', top: 2, right: 2, width: 30, height: 30, borderRadius: 15, backgroundColor: c.overTile, alignItems: 'center', justifyContent: 'center' }}><T size={12} line={1.3} color={c.white}>✕</T></Tap></View>)}</ScrollView></View>}
    <View style={{ flexDirection: 'row', gap: 7 }}>{ways.map(([icon, name, onPress]) => <Tap key={name} reach={NO_REACH} accessibilityLabel={t(name)} onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 5, paddingVertical: 11, paddingHorizontal: 3, borderRadius: 16, backgroundColor: c.field }}><T aria-hidden size={20} weight={600} line={1.2}>{icon}</T><T size={12} weight={600} line={1.2}>{t(name)}</T></Tap>)}</View>{w.writesAlong !== null && <View style={{ marginTop: 10, borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}><SwitchRow title={t('rec.write-down')} sub={t('rec.write-down-sub')} on={w.writesAlong} onChange={w.writeAlong} /></View>}</CaptureSheet>;
}
