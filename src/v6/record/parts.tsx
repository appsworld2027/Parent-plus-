// The pieces that Record anything (lane D) and the class review (lane E) share. Pure drawing: nothing here reads, saves or sends. Import from '../record/parts'.
//
//   <CaptureSheet size="half" | "full" title step={0|1|2} foot message onClose onBack>   the sheet itself, with the three-step line. half: while capturing, the screen behind stays in sight; full: once there is something to check.
//        `step` left out: no line (a question such as "Keep this draft?"). `controls`: the foot holds record controls and gets their space. `at`: change it to send the focus back to the title (a new page of the sheet).
//   <Steps at={1} />                     Capture · Review · Keep on its own.
//   <Middle> <Head>                      what stands in the middle of the sheet, 8 (half) or 12 (full) between its parts.
//   <RoundControl kind="record" | "stop" | "photo" size label onPress disabled turning />   the round buttons with the ring that turns: slowly, 'fast' while recording, 'off' on pause.
//   <FilmBox kind="video" | "photo" uri seconds onDiscard again onAgain onEnded seek>    a video or photo in memory with Discard, time and the second button over it. Play in the middle; no browser controls, no full screen,
//        no download, no share, no casting, no picture-in-picture, no long-press menu; covered while the app is in the background. `children`: a button over it (Fill in the notes). `onEnded`: it has played to its end.
//   <SoundBar sound={blob | null} seconds={12} />    play and pause for a sound in memory. One sound plays at a time. null: the button is off.
//   <SourceLabel source="said" at={6} />  where a line comes from (V6-R-80). <SkillLabel skill value="up" | "work" />
//   <SwitchRow title sub on onChange />   a line with a switch.
//   useAway()                             true while the coach looks away from the app.
//   clock(75) is "1:15".
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Modal, Platform, Pressable, ScrollView, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { usePrototypeModalStyle } from '../../ui/PrototypeFrame';
import { SHEET, useBack } from '../../ui/v6/back';
import { T, Tap, useBottomSpace, useReducedMotion, useTopSpace } from '../../ui/v6/kit';
import { TextSize, useLook } from '../../ui/v6/look';
import { RISE_MS, move } from '../../ui/v6/motion';
import { RoundRing } from '../../ui/v6/ring';
import { SECOND_TAP_MS } from '../../ui/v6/Sheet';
import type { AppTextKey } from '../../library';

const WEB = Platform.OS === 'web', NO_RING = (WEB ? { outlineStyle: 'none' } : {}) as unknown as ViewStyle;
const FILL: ViewStyle = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 };
export const clock = (seconds: number) => { const s = Math.max(0, Math.floor(seconds)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function Steps({ at, half = false }: { at: 0 | 1 | 2; half?: boolean }) {
  const { t, c } = useLook();
  return <View role="list" style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingBottom: half ? 6 : 10 }}>{(['rec.step-capture', 'rec.step-review', 'rec.step-keep'] as const).map((name, i) => <View key={name} role="listitem" {...(i === at ? { 'aria-current': 'step' } as object : {})} style={{ flex: 1, ...(WEB && { minWidth: 'min-content' as unknown as number }) /* no word is broken */, borderTopWidth: 3, borderColor: i === at ? c.main : i < at ? c.accent : c.line, paddingTop: 6 }}><T size={11.5} weight={700} color={i === at ? c.ink : c.muted}>{t(name)}</T></View>)}</View>;
}
const Half = React.createContext(false);
/** When a sheet of several pages was opened. It comes up once: the pages after the first stand still, and a page that takes the place of another while the sheet still rises goes on from there. */
export const Opened = React.createContext<number | null>(null);
export const useOpened = () => useState(() => performance.now())[0];
export type CaptureSheetProps = React.PropsWithChildren<{
  size: 'half' | 'full'; /** Left out: Record anything. */ title?: string; step?: 0 | 1 | 2; foot?: React.ReactNode; controls?: boolean; /** The short white message over the foot. */ message?: React.ReactNode; testID?: string;
  /** Close, Back, Escape and a tap beside the sheet. The sheet that uses it asks first where work would be lost. */ onClose: () => void; /** The same, when Back means one step back inside the sheet. */ onBack?: () => void; at?: string;
  /** False: it takes the place of a sheet that is already up, so it does not slide in again. */ enters?: boolean;
}>;
export function CaptureSheet({ size, title: given, step, foot, controls = false, message, testID = 'v6-capture-sheet', onClose, onBack = onClose, at = '', enters = true, children }: CaptureSheetProps) {
  const { t, c } = useLook(), frame = usePrototypeModalStyle(), top = useTopSpace(), bottom = useBottomSpace(), still = useReducedMotion(), half = size === 'half', title = given ?? t('rec.title'), head = useRef<React.ComponentRef<typeof View>>(null), [high, setHigh] = useState(0), [slides] = useState(enters);
  useBack(SHEET, onBack);
  // The second of two quick taps on Record must not press what has just come up under the finger, as in Sheet.tsx (QA-DEF-14201).
  const [settled, setSettled] = useState(false); useEffect(() => { const timer = setTimeout(() => setSettled(true), SECOND_TAP_MS); return () => clearTimeout(timer); }, []);
  useEffect(() => { if (WEB) (head.current as unknown as HTMLElement | null)?.focus(); else AccessibilityInfo.announceForAccessibility(title); }, [at, title]);
  const card: ViewStyle = half ? { height: '54%', minHeight: Math.min(430, high * 0.88), borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, boxShadow: `0 -14px 40px ${c.halfShade}` } : { flex: 1, paddingTop: Math.max(26, top - 2.8) };
  const opened = React.useContext(Opened), [gone] = useState(() => (opened === null ? 0 : performance.now() - opened)), rises = half && !still && slides && gone < RISE_MS;
  // Only the card comes up; what holds off a second tap covers the screen from the start.
  return <Modal visible transparent animationType={!WEB && rises ? 'slide' : 'none'} aria-label={title} onRequestClose={onBack}>
    <View testID={testID} onLayout={e => setHigh(e.nativeEvent.layout.height)} style={[{ flex: 1, justifyContent: 'flex-end', backgroundColor: half ? c.halfWindow : c.window }, frame]}>
      <View aria-hidden onStartShouldSetResponder={() => true} onResponderRelease={onClose} style={FILL} />
      <View {...(WEB ? {} : { role: 'dialog' as const, accessibilityViewIsModal: true, accessibilityLabel: title })} style={[{ borderColor: c.line, backgroundColor: c.glow, overflow: 'hidden' }, card, WEB && rises && move('rise', RISE_MS, { delay: -Math.round(gone), easing: 'ease-out' })]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: half ? 10 : 14, paddingHorizontal: 16, paddingBottom: half ? 6 : 8 }}>
          <View ref={head} {...(WEB ? { tabIndex: -1 as const } : {})} style={[{ flex: 1 }, NO_RING]}><T accessibilityRole="header" aria-level={2} size={20} weight={800} line={1.15} track={-0.02}>{title}</T></View>
          <Tap reach={{ top: 4, right: 4, bottom: 4, left: 4 }} accessibilityLabel={t('rec.close')} onPress={onClose} style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: c.main, alignItems: 'center', justifyContent: 'center' }}><T size={18} color={c.main}>×</T></Tap>
        </View>
        {step !== undefined && <Steps at={step} half={half} />}
        <ScrollView key={at} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: 4, paddingHorizontal: 16, paddingBottom: (half ? 10 : 14) + (foot ? 0 : bottom) /* the phone's own bar */ }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}><Half.Provider value={half}><TextSize>{children}</TextSize></Half.Provider></ScrollView>
        {!!message && <View role="status" accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginHorizontal: 16, marginBottom: 10, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, backgroundColor: c.toastBack }}>{typeof message === 'string' ? <T size={13} weight={600} color={c.toastInk} style={{ flex: 1 }}>{message}</T> : message}</View>}
        {!!foot && <View style={{ gap: 8, paddingTop: half && controls ? 18 : 12, paddingHorizontal: 16, paddingBottom: (half ? (controls ? 20 : 14) : 20) + bottom, borderTopWidth: 1, borderTopColor: c.line }}><Half.Provider value={half}>{foot}</Half.Provider></View>}
      </View>
      {!settled && <View aria-hidden testID="v6-sheet-settling" onStartShouldSetResponder={() => true} style={FILL} />}
    </View>
  </Modal>;
}
export function Middle({ children }: React.PropsWithChildren) { const half = React.useContext(Half); return <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: half ? 8 : 12, paddingVertical: half ? 4 : 10 }}>{children}</View>; }
export function Head({ children }: React.PropsWithChildren) { const half = React.useContext(Half); return <T accessibilityRole="header" aria-level={3} size={half ? 18 : 21} weight={700} line={1.2} track={-0.01} style={{ textAlign: 'center' }}>{children}</T>; }

/** record: blue with a microphone. stop: red with a square. photo: the white shutter. `film`: as they lie on the camera's picture. */
export function RoundControl({ kind, size: given, label, onPress, disabled = false, turning = 'slow', film = false }: { film?: boolean; kind: 'record' | 'stop' | 'photo'; size?: number; label: string; onPress: () => void; disabled?: boolean; turning?: 'slow' | 'fast' | 'off' }) {
  const { c } = useLook(), half = React.useContext(Half), size = given ?? (film ? (kind === 'photo' ? 46 : 52) : kind === 'photo' ? (half ? 54 : 68) : half ? 62 : 78), photo = kind === 'photo', stop = kind === 'stop';
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1, backgroundColor: photo || (film && stop) ? c.white : film ? c.filmRecord : stop ? c.bad : c.main, ...(photo && { borderWidth: 5, borderColor: c.glow, boxShadow: `0 0 0 3px ${c.white}` }) }}>
    <RoundRing size={photo ? size - 10 /* it is measured from inside the shutter's own line */ : size} out={photo ? (film ? 12 : 14) : 8} turning={turning} />{stop ? <View style={film ? { width: 22, height: 22, borderRadius: 6, backgroundColor: c.filmRecord } : { width: 26, height: 26, borderRadius: 6, backgroundColor: c.stop }} /> : film && !photo ? <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: c.white }} /> : kind === 'record' ? <T aria-hidden size={given === 72 ? 29 /* the review's first page */ : half ? 25 : 30} color={c.onMain}>🎙</T> : null}</Pressable>;
}

/** The app went to the background, or the window lost the coach's attention: a picture of a child is covered then. */
export function useAway(): boolean {
  const [away, setAway] = useState(false);
  useEffect(() => {
    if (!WEB || typeof document === 'undefined') return;
    const look = () => setAway(document.hidden), gone = () => setAway(true), here = () => setAway(document.hidden);
    document.addEventListener('visibilitychange', look); window.addEventListener('blur', gone); window.addEventListener('focus', here); window.addEventListener('pagehide', gone);
    return () => { document.removeEventListener('visibilitychange', look); window.removeEventListener('blur', gone); window.removeEventListener('focus', here); window.removeEventListener('pagehide', gone); };
  }, []);
  return away;
}
/** Nothing on a video or photo can be saved: no menu on a long press or right click, no dragging. */
const KEEP_OUT = (WEB ? { onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(), onDragStart: (e: { preventDefault: () => void }) => e.preventDefault() } : {}) as object;
export const NO_SAVE = { WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none', WebkitUserDrag: 'none' } as const;
const FILM = { position: 'absolute', width: '100%', height: '100%', objectFit: 'contain', ...NO_SAVE } as const;
export type FilmBoxProps = React.PropsWithChildren<{ kind: 'video' | 'photo'; /** The address of the video or photo in memory. */ uri: string; seconds?: number; onDiscard: () => void; /** The words of the second button: Record again, Take again, Choose another. */ again: string; onAgain: () => void; onEnded?: () => void; /** Goes to this second and stands still there; a new object each time. */ seek?: { at: number } | null }>;
export function FilmBox({ kind, uri, seconds = 0, onDiscard, again, onAgain, onEnded, seek, children }: FilmBoxProps) {
  const { t, c } = useLook(), film = useRef<HTMLVideoElement | null>(null), away = useAway(), narrow = useWindowDimensions().width <= 350, video = kind === 'video', [playing, setPlaying] = useState(false), [at, setAt] = useState(0), [bar, setBar] = useState(0);
  useEffect(() => { if (away) film.current?.pause(); }, [away]);
  useEffect(() => { const v = film.current; if (v && seek) { v.pause(); v.currentTime = seek.at; } }, [seek]);
  useEffect(() => { const v = film.current; if (!v) return; try { v.disablePictureInPicture = true; (v as { disableRemotePlayback?: boolean }).disableRemotePlayback = true; } catch { /* a browser without them has no such button */ } }, [uri]);
  const toggle = () => { const v = film.current; if (!v) return; if (v.paused) void v.play().catch(() => undefined); else v.pause(); };
  const press = (title: string, onPress: () => void, colour: string) => <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', paddingHorizontal: narrow ? 11 : 16, borderRadius: 22, backgroundColor: pressed ? c.filmPressed : c.filmButton })}><T size={narrow ? 13 : 14} weight={700} color={colour} style={{ textShadow: c.filmShade } as object}>{title}</T></Pressable>;
  return <View testID="v6-film" {...KEEP_OUT} style={{ height: Math.max(236, 2 * bar + 68) /* very large words: Play stays clear of the bar */, borderRadius: 22, overflow: 'hidden', backgroundColor: c.film }}>
    <View aria-hidden={away} style={[FILL, away && { opacity: 0 }]}>{video && WEB ? <video ref={film} src={uri} aria-label={t('rec.your-video')} playsInline preload="auto" controls={false} controlsList="nodownload nofullscreen noremoteplayback" disablePictureInPicture draggable={false} style={FILM}
      onPlay={() => { quiet?.(); quiet = null; setPlaying(true); }} onPause={() => setPlaying(false)} onTimeUpdate={e => setAt(e.currentTarget.currentTime)} onEnded={() => { setPlaying(false); onEnded?.(); }} />
      : WEB ? <img src={uri} alt={t('rec.your-photo')} draggable={false} style={FILM} /> : <Image source={{ uri }} accessibilityLabel={t(video ? 'rec.your-video' : 'rec.your-photo')} resizeMode="contain" style={{ position: 'absolute', width: '100%', height: '100%' }} />}</View>
    {/* Over the picture, so a finger or a mouse never reaches it. */}<View aria-hidden style={FILL} />
    {video && <Pressable accessibilityRole="button" accessibilityLabel={t(playing ? 'rec.pause-video' : 'rec.play-video')} onPress={toggle} style={({ pressed }) => ({ position: 'absolute', left: '50%', top: '50%', width: 60, height: 60, marginTop: -32, marginLeft: -30, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.filmPressed : c.filmButton })}>
      {playing ? <View style={{ width: 20, height: 22, borderLeftWidth: 6, borderRightWidth: 6, borderColor: c.white }} /> : <View style={{ width: 0, height: 0, marginLeft: 5, borderTopWidth: 12, borderBottomWidth: 12, borderLeftWidth: 20, borderColor: 'transparent', borderLeftColor: c.white }} />}</Pressable>}
    {children}
    <View pointerEvents="box-none" onLayout={e => setBar(e.nativeEvent.layout.height)} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 10, paddingHorizontal: 10, paddingBottom: 12 }}>
      {press(t('rec.discard'), onDiscard, c.filmBad)}<T size={narrow ? 11.5 : 12.5} weight={700} color={c.white} style={{ flexGrow: 1, flexShrink: 0, textAlign: 'center', ...(WEB && { whiteSpace: 'nowrap' } as object), fontVariant: ['tabular-nums'], textShadow: c.filmShade } as object}>{video ? `${clock(Math.min(at, seconds))} / ${clock(seconds)}` : ''}</T>{press(again, onAgain, c.white)}</View>
    {video && <View aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, backgroundColor: c.filmTrack }}><View style={{ height: '100%', width: `${Math.min(100, at / (seconds || 1) * 100)}%`, backgroundColor: c.white }} /></View>}
    {away && <View testID="v6-film-cover" style={[FILL, { backgroundColor: c.cover, alignItems: 'center', justifyContent: 'center', padding: 30 }]}><T weight={600} color={c.white} style={{ textAlign: 'center' }}>{t('rec.hidden')}</T></View>}
  </View>;
}

/** Whoever plays now. Starting another sound, or a video, stops it; a sound stops a video. */
let quiet: (() => void) | null = null;
export function SoundBar({ sound, seconds }: { sound: Blob | null; seconds: number }) {
  const { t, c } = useLook(), [playing, setPlaying] = useState(false), [at, setAt] = useState(0), audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    setAt(0); setPlaying(false); if (!sound || !WEB || typeof Audio === 'undefined') return;
    const uri = URL.createObjectURL(sound), a = audio.current = new Audio(uri), stop = () => { a.pause(); setPlaying(false); };
    a.ontimeupdate = () => setAt(a.currentTime); a.onended = () => { setPlaying(false); setAt(0); a.currentTime = 0; }; a.onpause = () => setPlaying(false); a.onplay = () => { if (quiet !== stop) quiet?.(); quiet = stop; document.querySelectorAll<HTMLVideoElement>('[data-testid=v6-film] video').forEach(v => v.pause()); setPlaying(true); };
    return () => { stop(); if (quiet === stop) quiet = null; a.removeAttribute('src'); audio.current = null; URL.revokeObjectURL(uri); };
  }, [sound]);
  const toggle = () => { const a = audio.current; if (!a) return; if (a.paused) void a.play().catch(() => setPlaying(false)); else a.pause(); };
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%' }}>
    <Pressable accessibilityRole="button" accessibilityLabel={t(playing ? 'rec.pause' : 'rec.play')} accessibilityState={{ disabled: !sound }} disabled={!sound} onPress={toggle} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: c.main, alignItems: 'center', justifyContent: 'center', opacity: sound ? 1 : 0.4 }}><T aria-hidden size={15} color={c.onMain}>{playing ? '❚❚' : '▶'}</T></Pressable>
    <View aria-hidden style={{ flex: 1, height: 6, borderRadius: 8, overflow: 'hidden', backgroundColor: c.bar }}><View style={{ height: '100%', width: `${Math.min(100, at / (seconds || 1) * 100)}%`, borderRadius: 8, backgroundColor: c.main }} /></View>
    <T size={13} color={c.muted} style={{ fontVariant: ['tabular-nums'] }}>{`${clock(Math.min(at, seconds))} / ${clock(seconds)}`}</T></View>;
}

/** NoteSource of src/contracts/classReview.ts. */
export type Source = 'said' | 'wrote' | 'added' | 'tapped' | 'moment' | 'ai_saw' | 'ai_heard' | 'ai_idea';
const SOURCE: Record<Source, readonly [AppTextKey, 'said' | 'source' | 'idea']> = {
  said: ['rec.source-said', 'said'], wrote: ['rec.source-wrote', 'said'], added: ['rec.source-added', 'said'], tapped: ['rec.source-tapped', 'said'], moment: ['rec.source-moment', 'source'], ai_saw: ['rec.source-ai-saw', 'source'], ai_heard: ['rec.source-ai-heard', 'said'], ai_idea: ['rec.source-ai-idea', 'idea'],
};
/** `at`: the second in the video, for what AI saw. */
export function SourceLabel({ source, at }: { source: Source; at?: number | null }) {
  const { t, c } = useLook(), [key, look] = SOURCE[source], idea = look === 'idea', words = source === 'ai_saw' && at != null ? t('rec.source-ai-saw-at', { time: clock(at) }) : t(key);
  return <View testID={`v6-source-${source}`} style={{ borderRadius: 8, alignSelf: 'flex-start', ...(idea ? { borderWidth: 1, borderStyle: 'dashed', borderColor: c.warn, paddingVertical: 3, paddingHorizontal: 7 } : { paddingVertical: 4, paddingHorizontal: 8, backgroundColor: c[look] }) }}><T size={11.5} weight={600} line={1.2} color={idea ? c.warn : look === 'said' ? c.saidInk : c.date}>{words}</T></View>;
}
/** ▲ going well, ○ needs practice; a screen reader hears the words. */
export function SkillLabel({ skill, value }: { skill: string; value: 'up' | 'work' }) {
  const { t, c } = useLook(), up = value === 'up';
  return <View accessible accessibilityLabel={t(up ? 'rec.skill-up' : 'rec.skill-work', { skill })} {...(WEB ? { role: 'img' as const } : {})} style={{ borderRadius: 8, alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 8, backgroundColor: up ? c.goodSoft : c.warnSoft }}><T size={11.5} weight={600} line={1.2} color={up ? c.good : c.warn}>{`${up ? '▲' : '○'} ${skill}`}</T></View>;
}
export function SwitchRow({ title, sub, on, onChange }: { title: string; sub: string; on: boolean; onChange: (on: boolean) => void }) {
  const { c } = useLook(); // its name is both lines, as in V6: a warning in `sub` is read aloud too
  return <Tap role="switch" aria-checked={on} reach={{ top: 0, right: 0, bottom: 0, left: 0 }} onPress={() => onChange(!on)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%', minHeight: 44 }}>
    <View style={{ flex: 1 }}><T weight={700}>{title}</T><T size={12} line={1.35} color={c.muted} style={{ marginTop: 2 }}>{sub}</T></View>
    <View aria-hidden style={{ width: 46, height: 28, borderRadius: 28, backgroundColor: on ? c.main : c.switchOff }}><View style={{ position: 'absolute', left: on ? 21 : 3, top: 3, width: 22, height: 22, borderRadius: 11, backgroundColor: c.white }} /></View></Tap>;
}
