// V6.4, "Class setup": one sheet for Voice, Photo and Text with the same three steps: tell us, AI reads, you check (V6-R-50 to 60; CHG-11, 12).
// The recording, the photo and the words live in this component's memory only. They go when it closes, saved or not (V6-R-55, 56). Nothing is saved before Save my classes (V6-R-54).
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Modal, Platform, Pressable, ScrollView, View, type ViewStyle } from 'react-native';
import { usePrototypeModalStyle } from '../../ui/PrototypeFrame';
import { SHEET, useBack } from '../../ui/v6/back';
import { Btn, FieldBox, T, Tap, useBottomSpace, useTopSpace } from '../../ui/v6/kit';
import { TextSize, useLook } from '../../ui/v6/look';
import { Appear, Light, Wave } from '../../ui/v6/motion';
import { FieldReach, Label, LaterLink, Quiet } from '../../ui/v6/parts';
import type { AppTextKey } from '../../library';
import type { RecorderEngine } from '../../voice/Recorder';
import type { RecordedAudio } from '../../voice/service';
import { useUnsaved } from '../shell/context';
import { Finder, useCamera } from './Camera';
import { useGone } from './hidden';
import { sameTimeAs, timeRange, withoutRepeats } from './clash';
import { draftsToSittings, missing, type Draft, type Mark } from './drafts';
import { SameTime } from './ClassLine';
import type { Heard } from './service';
import { dayText } from './text';
import { DayRow, TimeBox, TimeRow, useTimeRow } from './TimeRow';
import { classRows, timeLabel, type Sitting } from './week';

export type SheetWay = 'voice' | 'photo' | 'text';
export type SheetServices = { engine: RecorderEngine | null; /** The recording's words. */ hear: (academy: string, audio: RecordedAudio) => Promise<Heard>; /** The photo's words. */ see: (academy: string, uri: string, still: () => boolean) => Promise<Heard>; /** Words to classes. */ read: (academy: string, way: SheetWay, words: string) => Promise<Draft[]> };
export const WAYS: readonly SheetWay[] = ['voice', 'photo', 'text'];
export const RECORD_SECONDS = 90, /** The three lines of "AI reads" light one after another; the classes come after the last one. */ LINE_MS = 800, READ_MS = 2600;
const WEB = Platform.OS === 'web', NO_RING = (WEB ? { outlineStyle: 'none' } : {}) as unknown as ViewStyle;
type Why = 'blocked' | 'none' | 'offline' | 'limit' | 'month' | 'error' | 'empty';
const EMPTY: Draft = { name: '', days: [], start: null, end: null, place: null, chk: {} };
const refused = (e: unknown) => /NotAllowed|Security|Permission/i.test(`${(e as Error)?.name} ${(e as Error)?.message}`), noDevice = (e: unknown) => /NotFound/i.test((e as Error)?.name ?? '');
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)), clock = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

/** Sends the keyboard (and a screen reader) to a part of the sheet once it is drawn. */
function useSpots() {
  const spots = useRef<Record<string, unknown>>({}), [want, go] = useState<{ to: string } | null>(null);
  useEffect(() => {
    if (!want) return; const at = spots.current[want.to] as HTMLElement | undefined; if (!at) return;
    if (!WEB) { (at as { focus?: () => void }).focus?.(); return; }
    const inside = at.matches?.('input,textarea,[tabindex]') ? at : at.querySelector<HTMLElement>('input,textarea,[role=button],button'); (inside ?? at).focus(); if (/name|day/.test(want.to)) inside?.scrollIntoView?.({ block: 'nearest' });
  }, [want]);
  return { spot: (id: string) => (el: unknown) => { if (el) spots.current[id] = el; else delete spots.current[id]; }, go: (to: string) => go({ to }) };
}

export function ClassSheet({ way, academy, week, services, onWay, onClose, onManual, onSave }: { way: SheetWay; academy: string; /** The classes the coach has already, for "Same time as ...". */ week: readonly Sitting[]; services: SheetServices; onWay: (way: SheetWay) => void; onClose: () => void; onManual: () => void; /** Every class is complete. */ onSave: (classes: Sitting[], way: SheetWay) => void }) {
  const { lib, t, c, scale } = useLook(), frame = usePrototypeModalStyle(), top = useTopSpace(), bottom = useBottomSpace(), { engine } = services;
  const [step, setStep] = useState<'tell' | 'read' | 'check' | Why>('tell'), [text, setText] = useState(''), [photo, setPhoto] = useState<string | null>(null), [said, setSaid] = useState(''), [classes, setClasses] = useState<Draft[]>([]);
  const [editing, setEditing] = useState(-1), [quit, setQuit] = useState(false), [seconds, setSeconds] = useState<number | null>(null), [lines, setLines] = useState(0), /** A recording that ended without the coach's tap: it is sent by the next one. */ [waits, setWaits] = useState(false), { spot, go } = useSpots();
  // `turn`: the one thing under way. What answers for an earlier turn (another way chosen, begun again, closed) is not listened to.
  const turn = useRef(0), audio = useRef<RecordedAudio | null>(null), heard = useRef(''), stopping = useRef(false), held = useRef(''), done = useRef(false);
  const camera = useCamera(way === 'photo' && step === 'tell' && !photo);
  const show = (next: typeof step, focus = 'title') => { setStep(next); setQuit(false); go(focus); };
  const dropPhoto = () => { if (held.current.startsWith('blob:')) URL.revokeObjectURL(held.current); held.current = ''; setPhoto(null); };
  const keepPhoto = (uri: string) => { dropPhoto(); held.current = uri; setPhoto(uri); go('title'); };

  async function record() {
    const mine = ++turn.current; stopping.current = false; engine?.cancel(); audio.current = null; heard.current = ''; setSeconds(null); setWaits(false); setStep('tell');
    if (!engine) { setStep('none'); return; }
    try { await engine.start(() => { if (mine === turn.current) void hushed.current(); }); } catch (e) { if (mine === turn.current) show(refused(e) ? 'blocked' : noDevice(e) ? 'none' : 'error'); return; }
    if (mine === turn.current) setSeconds(0);
  }
  /** From nothing, in this way: at first, after "Say it again", and when another way is chosen. */
  function begin() { heard.current = ''; audio.current = null; dropPhoto(); /* what another way was given is let go (V6-R-55) */ setClasses([]); setEditing(-1); setQuit(false); setWaits(false); if (way === 'voice') { void record(); go('title'); return; } turn.current++; setStep('tell'); go(way === 'text' ? 'text' : 'title'); }
  const start = useRef(begin); start.current = begin;
  useEffect(() => { start.current(); return () => { turn.current++; engine?.cancel(); }; }, [way, engine]);
  useEffect(() => () => { audio.current = null; heard.current = ''; if (held.current.startsWith('blob:')) URL.revokeObjectURL(held.current); }, []);
  const running = seconds !== null && !waits && step === 'tell' && way === 'voice';
  useEffect(() => { if (!running) return; const from = Date.now(), tick = setInterval(() => { const s = Math.floor((Date.now() - from) / 1000); setSeconds(Math.min(s, RECORD_SECONDS)); if (s >= RECORD_SECONDS) void hushed.current(); }, 250); return () => clearInterval(tick); }, [running]);

  async function stop() {
    if (stopping.current || !engine) return; stopping.current = true; const mine = turn.current;
    let got: RecordedAudio; try { got = await engine.stop(); } catch { if (mine === turn.current) show('error'); return; }
    if (mine !== turn.current) return; audio.current = got; setSeconds(null); void read();
  }
  /** In the background, at the 90 seconds, or when a call took the microphone: it is given back and nothing is sent. What was said waits in memory for the coach's tap (QA-DEF-15055, V6-R-79). */
  async function hush() {
    if (stopping.current || !engine) return; stopping.current = true; const mine = turn.current;
    let got: RecordedAudio; try { got = await engine.stop(); } catch { if (mine === turn.current) show('error'); return; }
    if (mine !== turn.current) return; audio.current = got; setWaits(true); go('title');
  }
  const hushed = useRef(hush); hushed.current = hush; useGone(running, () => void hushed.current());
  async function read() {
    const mine = ++turn.current, from = Date.now(); setLines(1); show('read'); const still = () => mine === turn.current;
    const later = [1, 2].map(i => setTimeout(() => { if (still()) setLines(i + 1); }, i * LINE_MS));
    const end = (next: typeof step) => { later.forEach(clearTimeout); if (still()) show(next); };
    try {
      if (way === 'text') heard.current = text.trim();
      if (!heard.current) {
        const got = way === 'voice' ? await services.hear(academy, audio.current!) : await services.see(academy, held.current, still); if (!still()) return;
        if (got.problem) return end(got.problem === 'unavailable' ? 'error' : got.problem);
        heard.current = got.words; audio.current = null; // the words are here: the recording is not needed any more (V6-R-55)
      }
      const found = await services.read(academy, way, heard.current); if (!still()) return;
      await new Promise(ok => setTimeout(ok, Math.max(0, READ_MS - (Date.now() - from)))); if (!still()) return;
      setSaid(heard.current); if (!found.length) { heard.current = ''; return end('empty'); }
      setClasses(found); setEditing(-1); end('check');
    } catch { end('error'); }
  }
  /** After "could not read": what was given is still here and goes again. After a microphone that did not start there is nothing to send. */
  const again = () => { if (step === 'empty' || (way === 'voice' && !audio.current && !heard.current)) begin(); else void read(); };

  const words = !!text.trim(), asks = step === 'check' ? classes.length > 0 : words; useUnsaved(asks);
  const leave = () => { turn.current = 0; done.current = true; onClose(); };
  const close = () => { if (quit) return; if (asks) { setQuit(true); go('stay'); } else leave(); };
  const stay = () => { setQuit(false); go('title'); };
  useBack(SHEET, () => (quit ? stay() : close()));

  const change = (i: number, next: Partial<Draft>) => setClasses(now => now.map((x, n) => (n === i ? { ...x, ...next } : x)));
  const edit = (i: number) => { setEditing(i); setQuit(false); go('name'); };
  const finish = (i: number) => { change(i, { name: classes[i].name.replace(/\s+/g, ' ').trim(), chk: {} }); setEditing(-1); go(`edit-${i}`); };
  const open = classes.filter(x => missing(x).length).length, sessions = classes.reduce((n, x) => n + x.days.length, 0);
  function save() {
    const first = classes.findIndex(x => missing(x).length); if (first >= 0) return edit(first);
    const all = draftsToSittings(classes); if (!all?.length || done.current) return; done.current = true; onSave(all, way);
  }
  const at = step === 'read' ? 1 : step === 'check' ? 2 : 0, title = step === 'check' ? t('cap.check-your-classes') : t(`cap.${way}-title`);
  const button = (key: AppTextKey, onPress: () => void, kind: 'main' | 'plain' = 'plain') => <Btn wide={false} kind={kind} title={t(key)} onPress={onPress} style={{ flex: 1 }} />;
  const note = <Quiet size={11} center>{t(`cap.${way}-note`)}</Quiet>;

  let body: React.ReactNode = null, foot: React.ReactNode = null;
  if (step === 'tell' && way === 'voice') {
    body = <Middle under={note}><Head>{t(waits ? 'cap.voice-source' : 'cap.listening')}</Head>{waits ? <View role="status"><Quiet center>{t('rec.ended-early')}</Quiet></View> : <View><Quiet center>{t('cap.say-it')}</Quiet><Quiet center>{t('cap.say-it-example')}</Quiet></View>}<Wave on={running} color={c.main} />
      <T role="timer" size={44} weight={800} track={-0.03} style={{ fontVariant: ['tabular-nums'] }}>{`${Math.floor((seconds ?? 0) / 60)}:${String((seconds ?? 0) % 60).padStart(2, '0')}`}</T><Quiet center>{t('cap.up-to-90')}</Quiet></Middle>;
    foot = <><Pressable accessibilityRole="button" accessibilityLabel={t(waits ? 'feedback.recording-waits' : 'cap.done-speaking')} accessibilityState={{ disabled: !running && !waits }} disabled={!running && !waits} onPress={() => { if (waits) { setSeconds(null); setWaits(false); void read(); } else void stop(); }} style={{ alignSelf: 'center', width: 78, height: 78, borderRadius: 39, backgroundColor: waits ? c.main : c.bad, alignItems: 'center', justifyContent: 'center' }}>{waits ? <T size={30} color={c.onMain} aria-hidden>✨</T> : <View style={{ width: 26, height: 26, borderRadius: 6, backgroundColor: c.stop }} />}</Pressable>
      <T weight={700} style={{ textAlign: 'center' }}>{t(waits ? 'feedback.recording-waits' : 'cap.tap-when-done')}</T><View style={{ marginBottom: -6 }}><LaterLink wide top={0} title={t('cap.start-again')} onPress={() => { void record(); }} /></View></>;
  }
  const pick = async () => { const mine = turn.current, ImagePicker = await import('expo-image-picker'), image = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, base64: false }); if (image.canceled || mine !== turn.current) return; keepPhoto(image.assets[0].uri); setStep('tell'); };
  const noPicture = way === 'photo' && step === 'tell' && !photo, shown: typeof step = noPicture && camera.state === 'off' ? 'blocked' : noPicture && !camera.ready && camera.state === 'none' ? 'none' : step;
  if (shown === 'tell' && way === 'photo') {
    body = <><Quiet style={{ marginBottom: 10 }}>{t(photo ? 'cap.are-they-clear' : 'cap.fit-the-timetable')}</Quiet><Finder video={photo ? undefined : camera.video}>{!!photo && <Image source={{ uri: photo }} accessibilityLabel={t('cap.photo-source')} resizeMode="contain" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} />}</Finder><View style={{ marginTop: 8 }}>{note}</View></>;
    foot = photo ? <View style={{ flexDirection: 'row', gap: 8 }}>{button('cap.photo-again', () => { dropPhoto(); go('title'); })}{button('cap.use-photo', () => { void read(); }, 'main')}</View>
      : <><Pressable accessibilityRole="button" accessibilityLabel={t('cap.take-photo')} accessibilityState={{ disabled: !camera.ready }} disabled={!camera.ready} onPress={() => { const mine = turn.current; void camera.shoot().then(uri => { if (mine !== turn.current || !uri) return; if (uri === 'off') show('blocked'); else keepPhoto(uri); }).catch(() => undefined); }}
        style={{ alignSelf: 'center', width: 68, height: 68, borderRadius: 34, borderWidth: 5, borderColor: c.glow, backgroundColor: c.white, boxShadow: `0 0 0 3px ${c.white}`, opacity: camera.ready ? 1 : 0.4 }}>{null}</Pressable>
        <View style={{ marginBottom: -6 }}><LaterLink wide top={4} title={t('cap.choose-photo')} onPress={() => { void pick(); }} /></View></>;
  }
  if (step === 'tell' && way === 'text') {
    body = <><Quiet>{t('cap.write-it')}</Quiet><View ref={spot('text')} style={{ marginVertical: 10 }}><FieldBox showLabel={false} label={t('cap.in-your-words')} placeholder={t('cap.write-example')} value={text} onChangeText={setText} multiline numberOfLines={7} maxLength={2000} style={{ minHeight: 24 + 7 * 19.6 * scale }} /></View>{note}</>;
    foot = <Btn kind="main" title={t('cap.set-up-my-classes')} disabled={!words} onPress={() => { void read(); }} />;
  }
  if (step === 'read') body = <View role="status" accessibilityLiveRegion="polite" style={{ flexGrow: 1 }}><Middle><View aria-hidden style={{ width: 78, height: 78, borderRadius: 39, backgroundColor: c.main, alignItems: 'center', justifyContent: 'center' }}><T size={30} color={c.onMain}>✨</T></View><Head>{t('cap.setting-up')}</Head>
    <View>{([`cap.${way}-reading`, 'cap.finding', 'cap.putting-together'] as const).map((key, i) => <Light key={key} on={i < lines} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}><View aria-hidden style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.good, alignItems: 'center', justifyContent: 'center' }}><T size={14} weight={800} color={c.onGood}>✓</T></View><T>{t(key)}</T></Light>)}</View></Middle></View>;
  if (shown !== 'tell' && shown !== 'read' && shown !== 'check') {
    const [icon, head, line] = ({
      blocked: ['🔒', way === 'voice' ? 'cap.microphone-off' : 'cap.camera-off', 'cap.allow-it'], none: way === 'photo' ? ['📷', 'cap.no-camera', 'cap.no-camera-message'] : ['🎙', 'cap.no-voice', 'cap.use-another-way'], offline: ['📡', 'cap.offline', 'cap.offline-message'], limit: ['⚠️', 'cap.limit', 'cap.limit-message'], month: ['⚠️', 'cap.limit-month', 'cap.limit-message'],
      error: ['⚠️', 'cap.could-not-read', 'cap.try-in-a-moment'], empty: ['🔎', 'cap.no-class-found', way === 'photo' ? 'cap.closer-photo' : 'cap.mention-a-day'] } as const satisfies Record<Why, readonly [string, AppTextKey, AppTextKey]>)[shown];
    body = <View role="alert" style={{ flexGrow: 1 }}><Middle><T size={44} aria-hidden>{icon}</T><Head>{t(head)}</Head><Quiet center>{t(line)}</Quiet></Middle></View>;
    foot = <>{(shown === 'offline' || shown === 'error' || shown === 'empty') && <Btn kind="main" title={t(shown === 'empty' ? `cap.${way}-again` : 'cap.try-again')} onPress={again} />}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{WAYS.filter(w => w !== way).map(w => <Btn key={w} wide={false} title={t(`b_schedule.${w}`)} onPress={() => onWay(w)} style={{ flexGrow: 1, flexBasis: 0, paddingHorizontal: 10, minWidth: 'min-content' as never }} />)}<Btn wide={false} title={t('b_schedule.manual')} onPress={onManual} style={{ flexGrow: 1, flexBasis: 0, paddingHorizontal: 10, minWidth: 'min-content' as never }} /></View>
      {/* A photo from the gallery needs no camera. */}{(shown === 'blocked' || shown === 'none') && way === 'photo' && <View style={{ marginBottom: -6 }}><LaterLink wide top={0} title={t('cap.choose-photo')} onPress={() => { void pick(); }} /></View>}</>;
  }
  if (step === 'check') {
    const rows = classes.map(x => ({ name: x.name, start: x.start ?? '', end: x.end ?? undefined, days: x.days })), others = classRows(withoutRepeats(rows.flatMap(r => r.days.map(day => ({ day, name: r.name, start: r.start, end: '' }))), week)).map(r => ({ name: r.name, start: r.start, end: r.end as string | undefined, days: r.days })), all = [...rows, ...others].filter(r => r.start);
    body = <><Given title={t(`cap.${way}-source`)} again={t(`cap.${way}-again`)} onAgain={begin} photo={way === 'photo' ? photo : null} words={said} />
      <T accessibilityRole="header" aria-level={3} size={18} weight={700} line={1.2} track={-0.01} style={{ marginTop: 16 }}>{!classes.length ? t('cap.no-classes-left') : classes.length === 1 ? t('cap.one-class-to-check') : t('cap.classes-to-check', { count: classes.length })}</T>
      {classes.map((x, i) => editing === i ? <EditRow key={i} value={x} nameSpot={spot('name')} onChange={next => change(i, next)} onRemove={() => { setClasses(now => now.filter((_, n) => n !== i)); setEditing(-1); go('title'); }} onDone={() => finish(i)} />
        : <CheckRow key={i} value={x} same={x.start ? sameTimeAs(rows[i], [rows[i], ...all.filter(r => r !== rows[i])]) : []} editSpot={spot(`edit-${i}`)} onEdit={() => edit(i)} onRight={() => { change(i, { chk: {} }); go(`edit-${i}`); }} />)}
      <Btn small kind="ghost" title={t('b_review.add-a-class')} onPress={() => { setClasses(now => [...now, EMPTY]); edit(classes.length); }} style={{ marginTop: 12 }} /></>;
    foot = editing >= 0 ? <Quiet center>{t('cap.tap-done')}</Quiet> : <><Btn kind="main" title={!open ? t('cap.save') : open === 1 ? t('cap.complete-one') : t('cap.complete', { count: open })} disabled={!classes.length} onPress={save} />
      <Quiet center>{`${sessions === 1 ? t('cap.one-session') : t('cap.sessions', { count: sessions })} ${t(`cap.${way}-deleted`)}`}</Quiet></>;
  }
  if (quit) foot = <><T weight={700}>{t(step === 'check' ? 'cap.leave-title' : 'cap.leave-words')}</T><View style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 1 }}><Btn title={t('cap.leave')} onPress={leave} /></View><View ref={spot('stay')} style={{ flex: 1 }}><Btn kind="main" title={t(step === 'check' ? 'cap.keep-checking' : 'cap.keep-writing')} onPress={stay} /></View></View></>;

  useEffect(() => { if (!WEB) AccessibilityInfo.announceForAccessibility(title); }, [title]);
  return <Modal visible transparent animationType="none" aria-label={t(`cap.${way}-title`)} onRequestClose={() => (quit ? stay() : close())}>
    <View testID="v6-class-sheet" style={[{ flex: 1, justifyContent: 'flex-end', backgroundColor: c.window, paddingTop: Math.max(50, top + 14) }, frame]}>
      <View aria-hidden onStartShouldSetResponder={() => true} onResponderRelease={close} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <Appear ms={200} style={{ flex: 1 }}><View {...(WEB ? {} : { role: 'dialog' as const, accessibilityViewIsModal: true, accessibilityLabel: title })} style={{ flex: 1, borderRadius: 26, borderWidth: 1, borderColor: c.line, backgroundColor: c.glow, overflow: 'hidden', boxShadow: `0 24px 60px ${c.windowShade}` }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 14, paddingHorizontal: 16, paddingBottom: 8 }}>
          <View ref={spot('title')} {...(WEB ? { tabIndex: -1 as const } : {})} style={[{ flex: 1 }, NO_RING]}><T accessibilityRole="header" aria-level={2} size={20} weight={800} line={1.15} track={-0.02}>{title}</T></View>
          <Tap reach={{ top: 4, right: 4, bottom: 4, left: 4 }} accessibilityLabel={t('cap.close')} onPress={close} style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: c.main, alignItems: 'center', justifyContent: 'center' }}><T size={18} color={c.main}>×</T></Tap>
        </View>
        <View role="list" style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingBottom: 10 }}>{[t(`cap.${way}-step`), t('cap.step-reads'), t('cap.step-check')].map((name, i) => <View key={i} role="listitem" {...(i === at ? { 'aria-current': 'step' } as object : {})} style={{ flex: 1, borderTopWidth: 3, borderColor: i === at ? c.main : i < at ? c.accent : c.line, paddingTop: 6 }}><T size={11.5} weight={700} color={i === at ? c.ink : c.muted}>{name}</T></View>)}</View>
        <ScrollView key={step === 'check' ? 'check' : 'tell'} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: 4, paddingHorizontal: 16, paddingBottom: 14 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}><TextSize>{body}</TextSize></ScrollView>
        {!!foot && <View style={{ gap: 8, paddingTop: 12, paddingHorizontal: 16, paddingBottom: 20 + bottom, borderTopWidth: 1, borderTopColor: c.line }}>{foot}</View>}
      </View></Appear>
    </View>
  </Modal>;
}
function Head({ children }: React.PropsWithChildren) { return <T accessibilityRole="header" aria-level={3} size={21} weight={700} line={1.2} track={-0.01} style={{ textAlign: 'center' }}>{children}</T>; }
/** In the middle of the sheet, 12 between its parts. `under`: a small line at the bottom that moves nothing. */
function Middle({ children, under }: React.PropsWithChildren<{ under?: React.ReactNode }>) {
  return <View style={{ flexGrow: 1, alignItems: 'center' }}><View style={{ flexGrow: 1, flexBasis: 0 }} /><View style={{ alignItems: 'center', gap: 12, paddingVertical: 10 }}>{children}</View><View style={{ flexGrow: 1, flexBasis: 0, justifyContent: 'flex-end', minHeight: under ? (WEB ? 'min-content' as never : 34) : 0 }}>{under}</View></View>;
}
/** What the coach gave, always beside the classes found in it (V6-R-52). */
function Given({ title, again, onAgain, photo, words }: { title: string; again: string; onAgain: () => void; photo: string | null; words: string }) {
  const { t, c } = useLook(), [big, setBig] = useState(false), [shape, setShape] = useState(1.4), [wide, setWide] = useState(0);
  useEffect(() => { if (photo) Image.getSize(photo, (w, h) => setShape(w / h || 1.4), () => undefined); }, [photo]);
  const high = wide / shape;
  return <View style={{ borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Label style={{ flex: 1 }}>{title}</Label><Btn small kind="ghost" reach={{ top: 8, right: 6, bottom: 4, left: 6 }} title={again} onPress={onAgain} /></View>
    {photo ? <><Pressable accessibilityRole="button" accessibilityLabel={t(big ? 'cap.make-it-smaller' : 'cap.see-the-photo')} aria-expanded={big} onPress={() => setBig(v => !v)} onLayout={e => setWide(e.nativeEvent.layout.width)} style={{ /* V6 has the 8 above the photo inside the button */ height: big ? high + 8 : Math.min(112, high + 8 || 112), paddingTop: 8, borderRadius: 8, overflow: 'hidden' }}><Image accessible={false} source={{ uri: photo }} resizeMode="cover" style={{ width: '100%', height: high || 104, borderRadius: 6 }} /></Pressable>
      <Quiet size={12} style={{ marginTop: 4 }}>{t(big ? 'cap.tap-to-shrink' : 'cap.tap-to-see')}</Quiet></> : <T size={14.5} line={1.5} style={{ marginTop: 4 }}>{words}</T>}
  </View>;
}
const MARK: Record<Mark, { gone: AppTextKey; guessed: AppTextKey }> = { name: { gone: 'cap.a-name', guessed: 'cap.name' }, days: { gone: 'cap.days', guessed: 'cap.days' }, time: { gone: 'cap.a-time', guessed: 'cap.time' } };
const line: ViewStyle = { paddingVertical: 12, borderBottomWidth: 1 };
function CheckRow({ value: x, same, editSpot, onEdit, onRight }: { value: Draft; same: ReturnType<typeof sameTimeAs>; editSpot: (el: unknown) => void; onEdit: () => void; onRight: () => void }) {
  const { lib, t, c } = useLook(), gone = missing(x), guessed = (['name', 'days', 'time'] as const).filter(m => x.chk[m]), name = x.name || t('cap.no-name-yet');
  const listed = (all: string[]) => (all.length < 2 ? all.join('') : t('cap.and', { first: all.slice(0, -1).join(', '), last: all[all.length - 1] }));
  const when = [x.days.map(d => dayText(lib, d)).join(' · ') || t('cap.no-days-yet'), !x.start ? t('cap.no-time-yet') : x.end ? timeRange(x.start, x.end) : timeLabel(x.start), ...(x.place ? [x.place] : [])].join(' · ');
  return <View style={[line, { borderBottomColor: c.line }]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ flex: 1, minWidth: 0 }}><T weight={700}>{name}</T><T size={12.5} color={c.muted}>{when}</T><SameTime classes={same} /></View><View ref={editSpot}><Btn small kind="ghost" title={t('cap.edit')} label={t('cap.edit-name', { name })} onPress={onEdit} /></View></View>
    {(gone.length > 0 || guessed.length > 0) && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, paddingVertical: 8, paddingRight: 8, paddingLeft: 12, borderRadius: 12, backgroundColor: c.warnBox }}>
      <T size={12.5} weight={600} color={c.warn} style={{ flex: 1 }}>{gone.length ? t('cap.add-missing', { what: listed(gone.map(m => t(MARK[m].gone))) }) : t('cap.we-guessed', { what: listed(guessed.map(m => t(MARK[m].guessed))) })}</T>
      {!gone.length && <Btn small title={t('cap.thats-right')} label={t('cap.name-is-right', { name })} onPress={onRight} tone="warn" />}</View>}
  </View>;
}
function EditRow({ value: x, nameSpot, onChange, onRemove, onDone }: { value: Draft; nameSpot: (el: unknown) => void; onChange: (next: Partial<Draft>) => void; onRemove: () => void; onDone: () => void }) {
  const { t, c, scale } = useLook();
  // A new start keeps how long the class was, when the coach said its end.
  const time = useTimeRow(x.start ?? '', start => { const to = x.start && x.end ? minutes(start) + minutes(x.end) - minutes(x.start) : 0; onChange({ start, end: to && to < 1440 ? clock(to) : null }); });
  const label = (text: string) => <T aria-hidden size={12.5} color={c.muted} style={{ marginTop: 10, marginBottom: 4 }}>{text}</T>;
  return <View style={[line, { borderBottomColor: c.line }]}>
    {label(t('cap.class-name'))}<View ref={nameSpot}><FieldReach by={2} grow><FieldBox showLabel={false} label={t('cap.class-name')} value={x.name} onChangeText={name => onChange({ name })} maxLength={100} style={{ height: 41.5, fontSize: 12.5 * scale }} /></FieldReach></View>
    {label(t('cap.days-label'))}<DayRow top={0} high={9} days={x.days} onChange={days => onChange({ days })} />
    {label(t('cap.start-time'))}<TimeBox small time={time} /><TimeRow time={time} top={8} bottom={0} />
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}><Btn small kind="ghost" title={t('b_review.remove')} label={x.name ? `${t('b_review.remove')} ${x.name}` : undefined} onPress={onRemove} /><Btn small kind="accent" title={t('cap.done')} onPress={() => { time.close(); onDone(); }} style={{ flex: 1 }} /></View>
  </View>;
}
