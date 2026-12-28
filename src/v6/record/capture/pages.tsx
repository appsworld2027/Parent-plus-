// The pages of the first step of Record anything, V6-SHT-01 to 12 and 22 to 25, as the prototype's crBox draws them. What they do is in useCapture.ts.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View, useWindowDimensions, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import type { AppTextKey } from '../../../library';
import { Btn, Chip, T } from '../../../ui/v6/kit';
import { useLook } from '../../../ui/v6/look';
import { Wave } from '../../../ui/v6/motion';
import { Quiet } from '../../../ui/v6/parts';
import { kindName } from '../check/model';
import { CaptureSheet, Head, Middle, NO_SAVE, RoundControl, SwitchRow, clock } from '../parts';
import type { Capture, Way } from './useCapture';

const WEB = Platform.OS === 'web', TITLE = { audio: 'rec.audio', video: 'rec.video', photo: 'rec.photo' } as const, ICON = { audio: '🎙', video: '🎥', photo: '📷', file: '📄', text: '✎' } as const;
type Page = { of: Capture };
const Row = ({ children }: React.PropsWithChildren) => <View style={{ flexDirection: 'row', gap: 8 }}>{children}</View>;
const Sign = ({ children }: { children: string }) => <T aria-hidden size={28} line={1.2}>{children}</T>;
const Box = ({ children }: React.PropsWithChildren) => { const { c } = useLook(); return <View style={{ marginTop: 10, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: c.field }}>{children}</View>; };
const Half = { flex: 1 } as const;
/** Very large words: a button goes under its neighbour before a word is broken. */
const WHOLE = WEB ? 'min-content' as unknown as number : undefined, Side: ViewStyle = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: WHOLE };

/** What is happening with the microphone or the camera, always visible while it is on and read aloud when it changes. */
export function Pill({ on, film = false, children }: { on: boolean; film?: boolean; children: string }) {
  const { c } = useLook(), me = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => { if (WEB) (me.current as unknown as HTMLElement | null)?.scrollIntoView?.({ block: 'nearest' }); }, [children]); // with very large words the page may stand further down
  return <View ref={me} role="status" style={{ maxWidth: '100%', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 13, backgroundColor: on ? (film ? c.filmRecord : c.bad) : film ? c.filmBar : c.chip }}><T size={12.5} weight={700} color={on ? (film ? c.white : c.stop) : film ? c.white : c.muted}>{children}</T></View>;
}
const stateOf = (s: Capture['step']): AppTextKey => (s === 'rec' ? 'rec.recording' : s === 'hold' || s === 'end' ? 'rec.paused' : s === 'wait' ? 'rec.waiting' : 'rec.ready');

/** V6-SHT-01, and 22 with its Undo. */
export function Choose({ of: { do: d, gone, pref, say } }: Page) {
  const { t, c } = useLook(), [remember, setRemember] = useState(!!pref.mode), [scope, setScope] = useState(pref.scope);
  const ways = [['audio', 'video'], ['photo', 'file']] as const, message = say ? t(say) : gone ? <><T size={13} weight={600} color={c.toastInk} style={{ flex: 1 }}>{t(gone.taken.mode === 'photo' ? 'rec.photo-discarded' : 'rec.video-discarded')}</T><Pressable accessibilityRole="button" onPress={d.bringBack} hitSlop={4} style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, backgroundColor: c.toastInk }}><T size={13} weight={700} color={c.white}>{t('rec.undo')}</T></Pressable></> : undefined;
  return <CaptureSheet size="half" step={0} onClose={d.close} testID="v6-record-sheet" at="choose" message={message}><Quiet>{t('rec.about')}</Quiet><T size={12.5} weight={600} style={{ marginTop: 4, marginBottom: 8 }}>{t('rec.promise')}</T>
    <View style={{ gap: 9, marginBottom: 9 }}>{ways.map(row => <View key={row[0]} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>{row.map(way => <Pressable key={way} accessibilityRole="button" onPress={() => d.start(way, remember, scope)} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 130, minWidth: WHOLE ?? 130, flexDirection: 'row', alignItems: 'center', gap: 9, padding: 10, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.field }}>
      <View aria-hidden style={{ width: 36, height: 36, borderRadius: 13, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}><T size={18}>{ICON[way]}</T></View><View style={{ flex: 1, gap: 1, paddingRight: 1 }}><T size={13.5} weight={700}>{t(`rec.${way}`)}</T><T size={11.5} line={1.3} color={c.muted}>{t(`rec.${way}-sub`)}</T></View></Pressable>)}</View>)}</View>
    <Btn title={t('rec.write')} onPress={() => d.start('text', remember, scope)} />
    <Box><SwitchRow title={t('rec.next-time')} sub={t('rec.next-time-sub')} on={remember} onChange={on => { setRemember(on); if (!on) d.startWith({ mode: '', scope: 'button' }); }} />
      {remember && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(['button', 'all'] as const).map(s => <Chip key={s} title={t(`rec.scope-${s}`)} on={scope === s} onPress={() => { setScope(s); if (pref.mode) d.startWith({ mode: pref.mode, scope: s }); }} />)}</View>}
      <T size={12} color={c.muted} style={{ marginTop: 8 }}>{pref.mode ? t(pref.scope === 'all' ? 'rec.now-start-all' : 'rec.now-start', { way: kindName(pref.mode, t) }) : t('rec.now-ask')}</T></Box></CaptureSheet>;
}
/** V6-SHT-02 to 04. */
export function Sound({ of: { do: d, step, seconds, words, say } }: Page) {
  const { t, c } = useLook(), ends = step === 'end' /* being put together: nothing here may throw it away */, busy = step === 'rec' || step === 'hold' || ends, on = step === 'rec', small = { paddingHorizontal: 8 };
  return <CaptureSheet size="half" title={t('rec.audio')} step={0} onClose={d.close} testID="v6-record-sheet" at="audio" controls message={say ? t(say) : undefined} foot={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
    <View style={Half}>{busy ? <Btn key="pause" disabled={ends} title={t(on ? 'rec.pause' : 'rec.resume')} onPress={on ? d.hold : d.resume} style={small} /> : <Btn key="change" kind="ghost" title={t('rec.change')} onPress={d.change} style={small} />}</View>
    <RoundControl kind={busy ? 'stop' : 'record'} turning={on ? 'fast' : busy ? 'off' : 'slow'} disabled={step === 'wait' || step === 'end'} label={t(busy ? 'rec.stop' : 'rec.start')} onPress={() => { void (busy ? d.stop() : d.go()); }} />
    <View style={Half}>{!busy && <Btn kind="ghost" title={t('rec.write-short')} onPress={() => d.choose('text')} style={small} />}</View></View>}>
    <Middle><Pill on={on}>{t(stateOf(step))}</Pill><T role="timer" size={36} weight={800} line={1.1} track={-0.03} style={{ fontVariant: ['tabular-nums'] }}>{clock(busy ? seconds : 0)}</T><Wave on={on} color={c.main} height={30} /><Quiet center>{t(busy ? 'rec.up-to-3' : 'rec.tap-to-record')}</Quiet></Middle>
    {!busy && words !== null && <Box><SwitchRow title={t('rec.write-down')} sub={t('rec.write-down-sub')} on={words} onChange={d.writeDown} /></Box>}</CaptureSheet>;
}
const Over = ({ children, style, onLayout }: React.PropsWithChildren<{ style: ViewStyle; onLayout?: (e: LayoutChangeEvent) => void }>) => <View onLayout={onLayout} pointerEvents="box-none" style={[{ position: 'absolute', zIndex: 3 }, style]}>{children}</View>;
function BarButton({ title, onPress, bad = false, disabled = false }: { title: string; onPress: () => void; bad?: boolean; disabled?: boolean }) { const { c } = useLook(); return <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }} onPress={onPress} style={{ opacity: disabled ? 0.4 : 1, minHeight: 44, maxWidth: '100%', justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22, backgroundColor: c.filmPlain }}><T size={14} weight={700} color={bad ? c.filmBad : c.white}>{title}</T></Pressable>; }
/** V6-SHT-05 to 08: the controls lie on the camera's picture. */
export function Picture({ of: { do: d, way, step, seconds, words, say, opening, attach } }: Page) {
  const { t, c } = useLook(), video = way === 'video', ends = video && step === 'end' && !opening, busy = step === 'rec' || step === 'hold' || ends, on = step === 'rec', waits = step === 'wait' || step === 'end' || step === 'away', { width } = useWindowDimensions(), [high, setHigh] = useState({ all: 0, top: 0, bar: 0 }), see = (k: keyof typeof high) => (e: LayoutChangeEvent) => { const h = e.nativeEvent.layout.height; setHigh(x => (Math.abs(x[k] - h) < 1 ? x : { ...x, [k]: h })); };
  // V6 puts Pause a little over the middle. Very large words above and below it get the room they need.
  const pauseTop = Math.max(high.top + 16, Math.min(high.all / 2 - 81, high.all - high.bar - 74));
  return <CaptureSheet size="half" title={t(TITLE[way])} step={0} onClose={d.close} testID="v6-record-sheet" at={way} message={say ? t(say) : opening ? t('rec.file-opening') : undefined}>
    <View testID="v6-camera" onLayout={see('all')} style={{ flexGrow: 1, flexShrink: 0, flexBasis: 300, minHeight: Math.max(300, high.top + high.bar + 98), borderRadius: 22, overflow: 'hidden', backgroundColor: c.finder }}>
      {step === 'wait' ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 26, paddingBottom: 120 }}><Quiet center>{t('rec.opening-camera')}</Quiet></View>
        : WEB && <video ref={attach} muted playsInline autoPlay disablePictureInPicture controls={false} aria-label={t('rec.live-picture')} onContextMenu={e => e.preventDefault()} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', ...NO_SAVE }} />}
      <Over onLayout={see('top')} style={{ left: 12, right: 12, top: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'flex-start', justifyContent: 'space-between' }}>{step !== 'wait' ? <Pill film on={on}>{t(video ? stateOf(step) : 'rec.no-faces')}</Pill> : <View />}
        {video && <View style={{ borderRadius: 14, paddingVertical: 5, paddingHorizontal: 11, backgroundColor: c.filmBar }}><T role="timer" size={15} weight={800} line={1.3} track={-0.03} color={c.white} style={{ fontVariant: ['tabular-nums'] }}>{clock(busy ? seconds : 0)}</T></View>}</Over>
      {busy && !ends && <Pressable accessibilityRole="button" accessibilityLabel={t(on ? 'rec.pause-recording' : 'rec.resume-recording')} onPress={on ? d.hold : d.resume} style={({ pressed }) => ({ position: 'absolute', zIndex: 4, left: '50%', top: pauseTop, width: 70, height: 70, marginLeft: -35, borderRadius: 35, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.filmPressed : c.filmButton })}>
        {on ? <View style={{ width: 20, height: 22, borderLeftWidth: 6, borderRightWidth: 6, borderColor: c.white }} /> : <View style={{ width: 0, height: 0, marginLeft: 5, borderTopWidth: 12, borderBottomWidth: 12, borderLeftWidth: 20, borderColor: 'transparent', borderLeftColor: c.white }} />}</Pressable>}
      <Over onLayout={see('bar')} style={{ left: 0, right: 0, bottom: 0, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: width < 350 ? 6 : 12, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: c.filmBar }}>
        <View style={[Side, { alignItems: 'flex-start' }]}>{busy ? <BarButton key="discard" bad disabled={ends} title={t('rec.discard')} onPress={d.discardFilm} /> : <BarButton key="cancel" title={t('rec.cancel')} onPress={d.change} />}</View>
        <View style={{ alignItems: 'center', gap: 12, paddingTop: 6 }}>{video ? <RoundControl film kind={busy ? 'stop' : 'record'} turning={on ? 'fast' : busy ? 'off' : 'slow'} disabled={waits} label={t(busy ? 'rec.stop' : 'rec.start')} onPress={() => { void (busy ? d.stop() : d.go()); }} /> : <View style={{ marginVertical: 4 }}><RoundControl film kind="photo" disabled={waits} label={t('rec.take-photo')} onPress={() => { void d.shoot(); }} /></View>}
          <T aria-hidden size={13} weight={700} color={c.white}>{t(video ? (busy ? 'rec.word-stop' : 'rec.word-record') : 'rec.word-photo')}</T></View>
        <View style={[Side, { alignItems: 'flex-end' }]}>{!busy && (step === 'live' ? <BarButton key="flip" title={t('rec.flip')} onPress={d.flip} /> : <BarButton key="files" title={t('rec.files')} onPress={() => d.pick(way)} />)}</View></Over>
    </View>
    <Quiet center style={{ marginTop: 8 }}>{t(video ? 'rec.up-to-2' : 'rec.deleted-after')}</Quiet>
    {video && !busy && words !== null && <Box><SwitchRow title={t('rec.write-down-video')} sub={t('rec.write-down-video-sub')} on={words} onChange={d.writeDown} /></Box>}</CaptureSheet>;
}
/** V6-SHT-09. */
export function Pick({ of: { do: d, opening, say } }: Page) {
  const { t } = useLook();
  return <CaptureSheet size="half" title={t('rec.file')} step={0} onClose={d.close} testID="v6-record-sheet" at="pick" message={say ? t(say) : opening ? t('rec.file-opening') : undefined} foot={<><Btn stays kind="main" disabled={opening} title={t('rec.file')} onPress={() => d.pick('any')} /><Btn kind="ghost" title={t('rec.record-instead')} onPress={d.change} /></>}>
    <Middle><Sign>{ICON.file}</Sign><Head>{t('rec.file-kinds')}</Head><Quiet center>{t('rec.file-about')}</Quiet></Middle></CaptureSheet>;
}
const why = (fail: NonNullable<Capture['fail']>, way: Way): AppTextKey => (fail === 'empty' ? 'rec.check-microphone' : fail === 'cannot' ? (WEB ? `rec.cannot-${way}` : 'rec.cannot-app') : `rec.${fail}-${way === 'audio' ? 'microphone' : 'camera'}`);
/** V6-SHT-11 and 12. Where the browser cannot record at all, trying again is not offered. */
export function Failed({ of: { do: d, way, fail, opening, say } }: Page) {
  const { t } = useLook(), cannot = fail === 'cannot', file = WEB && <Btn key="file" wide={!cannot} stays kind={cannot ? 'main' : 'plain'} style={cannot ? undefined : Half} disabled={opening} title={t('rec.file')} onPress={() => d.pick(way)} />, write = <Btn key="write" style={cannot ? undefined : Half} title={t('rec.write-instead')} onPress={() => d.choose('text')} />;
  return <CaptureSheet size="half" step={0} onClose={d.close} testID="v6-record-sheet" at={`fail ${fail}`} message={say ? t(say) : opening ? t('rec.file-opening') : undefined} foot={cannot ? <>{file}{write}</> : <><Btn stays kind="main" title={t('rec.try-again')} onPress={d.tryAgain} /><Row>{file}{write}</Row></>}>
    <Middle><View role="alert" style={{ alignItems: 'center', gap: 8 }}><Sign>{fail === 'empty' ? '🔎' : '🔒'}</Sign><Head>{t(fail === 'empty' ? 'rec.nothing' : way === 'audio' ? 'rec.no-microphone' : 'rec.no-camera')}</Head><Quiet center>{t(why(fail!, way))}</Quiet></View></Middle></CaptureSheet>;
}
/** V6-SHT-23. */
export function Draft({ of: { do: d, draft } }: Page) {
  const { t } = useLook(), { taken, values, className } = draft!, own = values?.purpose !== 'keep' && values?.purpose !== 'me', name = values?.title.trim() || (own && values?.activity?.name) || (own && className ? `${kindName(taken.mode, t)}, ${className}` : kindName(taken.mode, t));
  return <CaptureSheet size="half" title={t('rec.unfinished')} onClose={() => d.finish()} testID="v6-record-sheet" at="draft" foot={<><Btn stays kind="main" title={t('rec.continue')} onPress={d.takeUp} /><Btn kind="ghost" title={t('rec.discard-new')} onPress={d.dropDraft} /></>}>
    <Middle><Sign>{ICON[taken.mode]}</Sign><Head>{name}</Head><Quiet center>{t('rec.private-draft')}</Quiet></Middle></CaptureSheet>;
}
/** V6-SHT-24: left while recording. It is paused. */
export function LeaveRecording({ of: { do: d } }: Page) {
  const { t } = useLook();
  return <CaptureSheet size="half" title={t('rec.stop-question')} onClose={d.close} testID="v6-record-sheet" at="leave" foot={<><Btn stays kind="main" title={t('rec.keep-recording')} onPress={d.resume} /><Btn title={t('rec.stop')} onPress={() => { void d.stop(); }} /><Btn kind="ghost" title={t('rec.discard')} onPress={d.drop} /></>}>
    <Middle><Sign>⏸</Sign><Head>{t('rec.is-paused')}</Head><Quiet center>{t('rec.only-here')}</Quiet></Middle></CaptureSheet>;
}
/** V6-SHT-25: left while checking. A sound, a PDF and words outlive the page (section 5); a photo or a video does not, and the words say so. */
export function LeaveCheck({ of: { do: d, taken, say } }: Page) {
  const { t } = useLook(), film = taken?.mode === 'photo' || taken?.mode === 'video';
  return <CaptureSheet size="full" title={t('rec.keep-question')} message={say ? t(say) : undefined} onClose={d.stay} testID="v6-record-sheet" at="leave" foot={<><Btn stays kind="main" title={t('rec.finish-later')} onPress={() => { void d.later(); }} /><Btn title={t('rec.keep-reviewing')} onPress={d.stay} /><Btn kind="ghost" title={t('rec.discard')} onPress={d.drop} /></>}>
    <Middle><T aria-hidden size={40}>📝</T><Head>{t('rec.not-saved-yet')}</Head><Quiet center>{t(film ? 'rec.keep-original' : 'rec.keep-sound')}</Quiet></Middle></CaptureSheet>;
}
