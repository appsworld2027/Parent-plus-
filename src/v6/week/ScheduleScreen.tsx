// V6-SCR-05 Tell us when you teach, and Add a class. Four ways in, one result: sittings handed to the caller.
// V6-ACT-28 (the tabs), 29 (days), 32 (read the schedule), 33 (I'll add this later).
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Btn, Chip, FieldBox, Stage, Steps, T, TitleBar, v6 } from '../../ui/v6/kit';
import { createWebEngine, type RecorderEngine } from '../../voice/Recorder';
import { Body, Card, ClassLine, Later, Quiet, Say, Tabs } from './parts';
import { dayText, rowText, type Look } from './look';
import { DAYS, classRows, manualSessions, type Day, type Sitting } from './week';
import { readPhoto, readText, readVoice, type Read } from './service';

export type Way = 'voice' | 'photo' | 'text' | 'manual';
const PROBLEM = { unreadable: 'b_schedule.could-not-read', unavailable: 'b_schedule.voice-unavailable', limit: 'b_schedule.limit', offline: 'b_schedule.offline' } as const;
const RECORD_SECONDS = 90;

export function ScheduleScreen({ look, academy, addDay, added, onBack, onRead, onAdd, onPreview, onLater, engine: given }: {
  look: Look; academy: string;
  /** Set when a class is added from an empty day (V6-R-23): only the manual form, that day picked, no steps. */
  addDay?: Day | null;
  added: Sitting[]; onBack: () => void; onRead: (week: Sitting[]) => void;
  /** Resolves false when the class could not be saved (add mode). */
  onAdd: (week: Sitting[]) => Promise<boolean> | boolean; onPreview: () => void; onLater: () => void; engine?: RecorderEngine | null;
}) {
  const { lib, main, accent } = look, adding = !!addDay;
  const [way, setWay] = useState<Way>(adding ? 'manual' : 'voice');
  const [days, setDays] = useState<Day[]>(addDay ? [addDay] : []);
  const [time, setTime] = useState('4:00 PM'), [name, setName] = useState(''), [text, setText] = useState('');
  const [said, setSaid] = useState<{ text: string; bad: boolean }>({ text: '', bad: false });
  const [listening, setListening] = useState(false), [busy, setBusy] = useState(false);
  const [engine] = useState(() => given === undefined ? createWebEngine() : given);
  const live = useRef(true), lock = useRef(false), cap = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => { live.current = true; return () => { live.current = false; clearTimeout(cap.current); engine?.cancel(); }; }, [engine]);
  const bad = (t: string) => setSaid({ text: t, bad: true }), quiet = () => setSaid({ text: '', bad: false });
  const pickWay = (w: Way) => { if (listening) { clearTimeout(cap.current); engine?.cancel(); setListening(false); } setWay(w); quiet(); };

  function take(r: Read, from: Way) {
    if (!r.problem) { onRead(r.week); return; }
    const key = r.problem === 'unreadable' && from === 'photo' ? 'b_schedule.photo-unreadable' : r.problem === 'unavailable' && from === 'photo' ? 'b_schedule.photo-unavailable' : PROBLEM[r.problem];
    bad(lib.text(key));
  }
  async function work(job: () => Promise<void>) {
    if (lock.current) return; lock.current = true; setBusy(true); quiet();
    try { await job(); } finally { lock.current = false; if (live.current) setBusy(false); }
  }
  async function stop() {
    clearTimeout(cap.current); setListening(false);
    await work(async () => {
      let audio; try { audio = await engine!.stop(); } catch { bad(lib.text('b_schedule.no-microphone')); return; }
      const r = await readVoice(academy, audio); if (live.current) take(r, 'voice');
    });
  }
  async function mic() {
    if (busy) return;
    if (listening) return stop();
    if (!engine) { bad(lib.text('b_schedule.voice-unavailable')); return; }
    quiet();
    try { await engine.start(); } catch { bad(lib.text('b_schedule.no-microphone')); return; }
    setListening(true); cap.current = setTimeout(() => { void stop(); }, RECORD_SECONDS * 1000);
  }
  const photo = (uri?: string) => work(async () => {
    let from = uri;
    if (!from) { const image = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, base64: false }); if (image.canceled) return; from = image.assets[0].uri; }
    const r = await readPhoto(academy, from); if (live.current) take(r, 'photo');
  });
  // Dropping a picture on the box works where there is a mouse.
  const drop = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    const node = drop.current as unknown as HTMLElement | null;
    if (Platform.OS !== 'web' || way !== 'photo' || !node?.addEventListener) return;
    const over = (e: Event) => e.preventDefault();
    const dropped = (e: DragEvent) => { e.preventDefault(); const file = e.dataTransfer?.files?.[0]; if (file?.type.startsWith('image/')) void photo(URL.createObjectURL(file)); };
    node.addEventListener('dragover', over); node.addEventListener('drop', dropped);
    return () => { node.removeEventListener('dragover', over); node.removeEventListener('drop', dropped); };
  }, [way]); // eslint-disable-line react-hooks/exhaustive-deps
  async function addByHand() {
    if (!days.length) { bad(lib.text('b_schedule.pick-a-day')); return; }
    const week = manualSessions(days, time, name); if (!week.length) { bad(lib.text('b_schedule.use-a-time')); return; }
    await work(async () => {
      if (!await onAdd(week)) { bad(lib.text('b_schedule.not-saved')); return; }
      if (!adding && live.current) { setName(''); setSaid({ text: lib.text('b_schedule.added'), bad: false }); }
    });
  }
  const rows = classRows(added);
  const ways = (['voice', 'photo', 'text', 'manual'] as const).map(w => [w, lib.text(`b_schedule.${w}`)] as const);
  return <Stage testID="v6-schedule" glow={lib.look.theme.colors.glow} base={lib.look.theme.colors.base}>
    <TitleBar title={lib.text(adding ? 'b_schedule.add-a-class' : 'b_schedule.tell-us-when-you-teach')} onBack={onBack} main={main} />
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><Body>
      {!adding && <Steps at={3} names={[lib.text('common.profile'), lib.text('common.academy'), lib.text('common.classes')]} main={main} />}
      <T accessibilityRole="header" size={21} weight={700} line={1.2} track={-0.01}>{adding ? lib.text('b_schedule.add-a-class-on', { day: dayText(lib, addDay!) }) : lib.text('common.we-ll-do-the-rest')}</T>
      <Quiet>{lib.text(adding ? 'b_schedule.pick-the-day' : 'b_schedule.classes-plan-and-page-follow-from-this-one-s')}</Quiet>
      {!adding && <Tabs items={ways} at={way} main={main} onPick={pickWay} />}

      {way === 'voice' && <Card style={{ alignItems: 'center' }}>
        <Quiet style={{ textAlign: 'center' }}>{lib.text('b_schedule.say-it-the-way-you-d-tell-a-friend')}</Quiet>
        <Pressable accessibilityRole="button" accessibilityLabel={lib.text(listening ? 'b_schedule.stop-recording' : 'b_schedule.start-recording')} disabled={busy} onPress={() => { void mic(); }}
          style={{ width: 78, height: 78, borderRadius: 39, marginTop: 10, backgroundColor: listening ? v6.bad : main, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.4 : 1 }}><T size={30} weight={800} color={v6.onAccent}>{listening ? '■' : '🎙'}</T></Pressable>
        <Quiet style={{ marginTop: 10, textAlign: 'center' }}>{lib.text(busy ? 'b_schedule.reading' : listening ? 'b_schedule.tap-to-stop' : 'b_schedule.tap-the-mic')}</Quiet>
      </Card>}

      {way === 'photo' && <Card>
        <Quiet>{lib.text('b_schedule.photograph')}</Quiet>
        <View ref={drop}><Pressable accessible={false} disabled={busy} onPress={() => { void photo(); }} style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: v6.line, borderRadius: 18, padding: 26, marginVertical: 10, alignItems: 'center' }}>
          <T size={14}>📷</T><Quiet>{lib.text('b_schedule.drop-a-photo-here')}</Quiet></Pressable></View>
        <View style={{ flexDirection: 'row' }}><Btn small title={lib.text(busy ? 'b_schedule.reading' : 'b_schedule.choose-a-photo')} disabled={busy} onPress={() => { void photo(); }} /></View>
      </Card>}

      {way === 'text' && <Card>
        <Quiet>{lib.text('b_schedule.type-or-paste')}</Quiet>
        <View style={{ marginTop: 8, marginBottom: 12.5 }}><FieldBox showLabel={false} label={lib.text('b_schedule.your-schedule')} value={text} onChangeText={setText} multiline numberOfLines={4} maxLength={2000} style={{ height: 102.4, paddingVertical: 11, lineHeight: 19.6, textAlignVertical: 'top' }} /></View>
        <View style={{ flexDirection: 'row' }}><Btn kind="main" title={lib.text('b_schedule.read-my-schedule')} onPress={() => { quiet(); take(readText(text), 'text'); }} style={{ width: 'auto', backgroundColor: main }} /></View>
      </Card>}

      {way === 'manual' && <Card>
        <Quiet>{lib.text('b_schedule.pick-days')}</Quiet>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>{DAYS.map(d => <Chip key={d} title={dayText(lib, d)} on={days.includes(d)} accent={accent}
          onPress={() => setDays(now => now.includes(d) ? now.filter(x => x !== d) : [...now, d])} />)}</View>
        <View style={{ flexDirection: 'row', gap: 8, marginVertical: 10 }}>
          <View style={{ flexGrow: 115, flexBasis: 0, minWidth: 0 }}><FieldBox showLabel={false} label={lib.text('b_schedule.time')} value={time} onChangeText={setTime} autoCorrect={false} maxLength={20} /></View>
          <View style={{ flexGrow: 201, flexBasis: 0, minWidth: 0 }}><FieldBox showLabel={false} label={lib.text('b_schedule.class-name')} value={name} onChangeText={setName} maxLength={100} /></View>
        </View>
        <Btn small title={lib.text('b_schedule.add-this-class')} disabled={busy} onPress={() => { void addByHand(); }} style={{ width: '100%' }} />
      </Card>}
      {way === 'manual' && !adding && rows.length > 0 && <>
        <T size={10.5} weight={700} track={0.13} color={v6.muted} style={{ marginTop: 12, marginBottom: 2, textTransform: 'uppercase' }}>{lib.text('b_schedule.added-so-far')}</T>
        {rows.map(r => <ClassLine key={r.key} name={r.name} when={rowText(lib, r)} />)}
        <View style={{ height: 10 }} />
        <Btn kind="main" title={lib.text('b_schedule.preview-my-week')} onPress={onPreview} style={{ backgroundColor: main }} />
      </>}

      <Say text={said.text} bad={said.bad} />
      <Later top={way === 'manual' && !adding && rows.length ? 34 : 23} title={lib.text(adding ? 'b_schedule.cancel' : 'b_schedule.i-ll-add-this-later')} onPress={adding ? onBack : onLater} />
      {(way === 'voice' || way === 'photo') && <Quiet size={11} style={{ textAlign: 'center', marginTop: 8 }}>{lib.text(way === 'voice' ? 'b_schedule.voice-note' : 'b_schedule.photo-note')}</Quiet>}
    </Body></KeyboardAvoidingView>
  </Stage>;
}
