// V6-SCR-05 Tell us when you teach, and Add a class. Four ways in, one result: sittings handed to the caller.
// V6-ACT-28 (the tabs), 29 (days), 32 (read the schedule), 33 (I'll add this later).
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Btn, Chip, FieldBox, Steps, T } from '../../ui/v6/kit';
import { v6Date } from '../../ui/v6/dates';
import { Card, Chips, Label, LaterLink, Quiet, RoundButton, Segments } from '../../ui/v6/parts';
import { Page } from '../shell/Frame';
import { ClassLine } from './ClassLine';
import { useLook } from '../../ui/v6/look';
import { Ask } from '../../ui/v6/Sheet';
import { useShell, useUnsaved } from '../shell/context';
import { createWebEngine, type RecorderEngine } from '../../voice/Recorder';
import { dayText, heardText } from './text';
import { DAYS, classRows, manualSessions, type Day, type Missed, type Sitting } from './week';
import type { StartsLater } from './save';
import { readPhoto, readText, readVoice, type Read } from './service';

export type Way = 'voice' | 'photo' | 'text' | 'manual';
const PROBLEM = { unreadable: 'b_schedule.could-not-read', unavailable: 'b_schedule.voice-unavailable', limit: 'b_schedule.limit', offline: 'b_schedule.offline' } as const;
const RECORD_SECONDS = 90;

export function ScheduleScreen({ academy, addDay, added, onBack, onTitleBack, onRead, onAdd, onPreview, onLater, engine: given }: {
  academy: string;
  /** Set when a class is added from an empty day (V6-R-23): only the manual form, that day picked, no steps. */
  addDay?: Day | null;
  added: Sitting[]; onBack: () => void;
  /** Set when nothing is behind and the title's Back must go somewhere of this screen's own. */ onTitleBack?: () => void; onRead: (week: Sitting[], missed: Missed[], /** How it came in. */ from: Way) => void;
  /** Resolves false when the class could not be saved, 'there' when it was on the schedule already, 'left' when the coach left first and nothing was made, or the first date when today's hour has gone (add mode). */
  onAdd: (week: Sitting[]) => Promise<boolean | 'there' | 'left' | StartsLater> | boolean; onPreview: () => void; onLater: () => void; engine?: RecorderEngine | null;
}) {
  const { lib, c } = useLook(), { toast, hold } = useShell(), adding = !!addDay;
  const [way, setWay] = useState<Way>(adding ? 'manual' : 'voice');
  const [days, setDays] = useState<Day[]>(addDay ? [addDay] : []);
  const [time, setTime] = useState(''), [name, setName] = useState(''), [text, setText] = useState('');
  const [listening, setListening] = useState(false), [busy, setBusy] = useState(false);
  const [engine] = useState(() => given === undefined ? createWebEngine() : given);
  const typed = !!text.trim() || !!name.trim(); useUnsaved(typed);
  // The shell asks for its own Back; a Back of this screen's own asks here (QA-DEF-13369).
  const [leaving, setLeaving] = useState(false), titleBack = onTitleBack && (() => { if (typed) setLeaving(true); else onTitleBack(); });
  const live = useRef(true), lock = useRef(false), /** The browser is asking for the microphone: which request. */ asking = useRef<object | null>(null), cap = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => { live.current = true; return () => { live.current = false; clearTimeout(cap.current); engine?.cancel(); }; }, [engine]);
  const pickWay = (w: Way) => { if (listening || asking.current) { asking.current = null; clearTimeout(cap.current); engine?.cancel(); setListening(false); } setWay(w); };

  function take(r: Read, from: Way) {
    if (!r.problem) { hold(false); onRead(r.week, r.missed ?? [], from); return; } // what was typed is in the week now: nothing to ask
    const key = r.problem === 'unreadable' && from === 'photo' ? 'b_schedule.photo-unreadable' : r.problem === 'unavailable' && from === 'photo' ? 'b_schedule.photo-unavailable' : PROBLEM[r.problem];
    toast(lib.text(key));
  }
  async function work(job: () => Promise<void>) {
    if (lock.current) return; lock.current = true; setBusy(true);
    try { await job(); } finally { lock.current = false; if (live.current) setBusy(false); }
  }
  async function stop() {
    clearTimeout(cap.current); setListening(false);
    await work(async () => {
      let audio; try { audio = await engine!.stop(); } catch { toast(lib.text('b_schedule.no-microphone')); return; }
      const r = await readVoice(academy, audio); if (live.current) take(r, 'voice');
    });
  }
  async function mic() {
    if (busy || asking.current) return; // a second tap while the browser asks is the same one (P306)
    if (listening) return stop();
    if (!engine) { toast(lib.text('b_schedule.voice-unavailable')); return; }
    const mine = asking.current = {}; // another way chosen and back again: this request is no longer the one asked about
    try { await engine.start(); } catch { if (live.current && asking.current === mine) toast(lib.text('b_schedule.no-microphone')); return; } finally { if (asking.current === mine) asking.current = null; }
    setListening(true); cap.current = setTimeout(() => { void stop(); }, RECORD_SECONDS * 1000);
  }
  const photo = (uri?: string) => work(async () => {
    let from = uri;
    if (!from) { const ImagePicker = await import('expo-image-picker'); const image = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, base64: false }); if (image.canceled) return; from = image.assets[0].uri; if (!live.current) return; }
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
    if (!days.length) { toast(lib.text('b_schedule.pick-a-day')); return; }
    const week = manualSessions(days, time, name); if (!week.length) { toast(lib.text('b_schedule.use-a-time')); return; }
    // A second quick tap finds the name already cleared: without a name, a class at times that are all taken is that tap, not another class (QA-DEF-13332).
    if (!name.trim() && week.every(s => added.some(a => a.day === s.day && a.start === s.start))) return;
    await work(async () => {
      if (adding) hold(false); // saving leaves this screen by itself
      const saved = await onAdd(week); if (!saved) { if (live.current) hold(typed); /* else it is the next screen that would ask */ toast(lib.text('b_schedule.not-saved')); return; }
      if (saved === 'left') return;
      if (saved === 'there') { if (live.current) hold(typed); toast(lib.text('b_schedule.already-there', { name: week[0].name })); return; }
      if (adding && typeof saved === 'object') toast(lib.text('b_schedule.class-starts-on', { day: dayText(lib, saved.day), date: v6Date(saved.date, { year: false }) }));
      else if (adding) toast(lib.text('b_schedule.class-added-on', { day: dayText(lib, week[0].day) }));
      else if (live.current) { setName(''); toast(lib.text('b_schedule.added')); }
    });
  }
  const rows = classRows(added);
  const ways = (['voice', 'photo', 'text', 'manual'] as const).map(id => ({ id, name: lib.text(`b_schedule.${id}`) }));
  return <Page title={lib.text(adding ? 'b_schedule.add-a-class' : 'b_schedule.tell-us-when-you-teach')} onBack={titleBack}>
      {!!onTitleBack && <Ask visible={leaving} title={lib.text('shell.leave-title')} message={lib.text('shell.leave-message')} yes={lib.text('shell.leave')} no={lib.text('shell.keep-editing')}
        onYes={() => { setLeaving(false); onTitleBack(); }} onNo={() => setLeaving(false)} />}
      {!adding && <Steps at={3} names={[lib.text('common.profile'), lib.text('common.academy'), lib.text('common.classes')]} />}
      <T accessibilityRole="header" size={21} weight={700} line={1.2} track={-0.01}>{adding ? lib.text('b_schedule.add-a-class-on', { day: dayText(lib, addDay!) }) : lib.text('common.we-ll-do-the-rest')}</T>
      <Quiet>{lib.text(adding ? 'b_schedule.pick-the-day' : 'b_schedule.classes-plan-and-page-follow-from-this-one-s')}</Quiet>
      {!adding && <Segments items={ways} value={way} onChange={pickWay} />}

      {way === 'voice' && <Card>
        <Quiet center>{lib.text('b_schedule.say-it-the-way-you-d-tell-a-friend')}</Quiet>
        <View style={{ marginTop: 10 }}><RoundButton icon={listening ? '■' : '🎙'} label={lib.text(listening ? 'b_schedule.stop-recording' : 'b_schedule.start-recording')} disabled={busy} onPress={() => { void mic(); }} /></View>
        <Quiet center style={{ marginTop: 10 }}>{lib.text(busy ? 'b_schedule.reading' : listening ? 'b_schedule.tap-to-stop' : 'b_schedule.tap-the-mic')}</Quiet>
      </Card>}

      {way === 'photo' && <Card>
        <Quiet>{lib.text('b_schedule.photograph')}</Quiet>
        <View ref={drop}><Pressable accessible={false} disabled={busy} onPress={() => { void photo(); }} style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: c.line, borderRadius: 18, padding: 26, marginVertical: 10, alignItems: 'center' }}>
          <T size={14}>📷</T><Quiet>{lib.text('b_schedule.drop-a-photo-here')}</Quiet></Pressable></View>
        <Btn small title={lib.text(busy ? 'b_schedule.reading' : 'b_schedule.choose-a-photo')} disabled={busy} onPress={() => { void photo(); }} style={{ alignSelf: 'flex-start' }} />
      </Card>}

      {way === 'text' && <Card>
        <Quiet>{lib.text('b_schedule.type-or-paste')}</Quiet>
        <View style={{ marginTop: 8, marginBottom: 12.5 }}><FieldBox showLabel={false} label={lib.text('b_schedule.your-schedule')} value={text} onChangeText={setText} multiline numberOfLines={4} maxLength={2000} style={{ height: 102.4, paddingVertical: 11, lineHeight: 19.6, textAlignVertical: 'top' }} /></View>
        <Btn kind="main" wide={false} title={lib.text('b_schedule.read-my-schedule')} onPress={() => take(readText(text), 'text')} style={{ alignSelf: 'flex-start' }} />
      </Card>}

      {way === 'manual' && <Card>
        <Quiet>{lib.text('b_schedule.pick-days')}</Quiet>
        <Chips style={{ marginTop: 6 }}>{DAYS.map(d => <Chip key={d} title={dayText(lib, d)} on={days.includes(d)} onPress={() => setDays(now => now.includes(d) ? now.filter(x => x !== d) : [...now, d])} />)}</Chips>
        <View style={{ flexDirection: 'row', gap: 8, marginVertical: 10 }}>
          <View style={{ flexGrow: 115, flexBasis: 0, minWidth: 0 }}><FieldBox showLabel={false} label={lib.text('b_schedule.time')} placeholder={lib.text('b_schedule.time-example')} value={time} onChangeText={setTime} autoCorrect={false} maxLength={20} /></View>
          <View style={{ flexGrow: 201, flexBasis: 0, minWidth: 0 }}><FieldBox showLabel={false} label={lib.text('b_schedule.class-name')} placeholder={lib.text('b_schedule.class-name-example')} value={name} onChangeText={setName} maxLength={100} /></View>
        </View>
        <Btn small wide title={lib.text('b_schedule.add-this-class')} disabled={busy} onPress={() => { void addByHand(); }} />
      </Card>}
      {way === 'manual' && !adding && rows.length > 0 && <>
        <Label style={{ marginTop: 12, marginBottom: 2 }}>{lib.text('b_schedule.added-so-far')}</Label>
        {rows.map(r => <ClassLine key={r.key} name={r.name} when={heardText(lib, r)} />)}
        <Btn kind="main" title={lib.text('b_schedule.preview-my-week')} onPress={onPreview} style={{ marginTop: 10 }} />
      </>}

      <LaterLink title={lib.text(adding ? 'b_schedule.cancel' : 'b_schedule.i-ll-add-this-later')} onPress={adding ? onBack : onLater} />
      {(way === 'voice' || way === 'photo') && <Quiet size={11} center style={{ marginTop: 8 }}>{lib.text(way === 'voice' ? 'b_schedule.voice-note' : 'b_schedule.photo-note')}</Quiet>}
  </Page>;
}
