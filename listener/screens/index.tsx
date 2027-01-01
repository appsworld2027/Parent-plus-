// The screens of the Class listener. The parts come in as props (CONTRACT.md, "What the parts give each other"); nothing here opens the microphone or leaves the phone by itself.
import React, { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { BackHandler, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { Ability, AiId, ClassInfo, CoachVoice, Gate, Hearing, PhoneAi, Recorder, StopReason, Summarise } from '../core/types.ts';
import type { Phone } from '../report/index.ts';
import { clock, day, STOPPED } from '../report/words.ts';
import { useCloud } from './cloud.tsx';
import { deskOf, type Hears, type Listed } from './desk.ts';
import { Downloads } from './engines.ts';
import { Button, Card, H, P, Page, s, Say, Sure } from './kit.tsx';
import { Listening } from './Listening.tsx';
import { type CompareProps, OneClass } from './OneClass.tsx';
import type { Give } from './Report.tsx';
import { Start } from './Start.tsx';

export type { CompareProps };
export type ScreensProps = { recorder: Recorder; hearing: Hearing; gate: Gate; summarise: Summarise; /** Founder's comparison (listener/screens/compare). */ Compare?: ComponentType<CompareProps> | null; /** Later track (CONTRACT.md, decision 12); left out: shown as not built yet. */ phoneAi?: PhoneAi; coachVoice?: CoachVoice; /** The version of this app, for the report. */ app?: string; /** How the report leaves: the phone's share sheet when left out. */ give?: Give };
type At = { on: 'list' } | { on: 'start' } | { on: 'listening'; info: ClassInfo; hears: Promise<Hears> | null } | { on: 'class'; id: string };
/** A class that runs, but whose details cannot be read. */
const bare = (id: string): ClassInfo => ({ id, name: 'Class', plan: '', skills: [], children: [], engine: 'shruti', ai: 'rules', language: 'auto', startedAt: '' });
function thisPhone(app = ''): Phone { const k = Platform.constants as Record<string, unknown>, text = (...v: unknown[]) => v.filter(x => typeof x === 'string' || typeof x === 'number').join(' ').trim(); return Platform.OS === 'android' ? { phone: text(k.Manufacturer, k.Model), system: text('Android', k.Release), app } : Platform.OS === 'ios' ? { phone: 'iPhone', system: text(k.systemName, k.osVersion), app } : { phone: '', system: '', app }; }

export function Screens({ recorder, hearing, gate, summarise, Compare, phoneAi: phonesAi, coachVoice, app, give }: ScreensProps) {
  const parts = useMemo(() => ({ recorder, hearing, gate, summarise }), [recorder, hearing, gate, summarise]), loads = useMemo(() => new Downloads(hearing), [hearing]), desk = useMemo(() => deskOf(parts, thisPhone(app)), [parts, app]), cloud = useCloud(gate);
  const [at, go] = useState<At | null>(null), [list, setList] = useState<Listed[] | null>(null), [lost, setLost] = useState(false), [cut, setCut] = useState<{ id: string; reason: StopReason }[]>([]), [phoneAi, setPhoneAi] = useState<Ability<AiId>>();
  useEffect(() => { let live = true; phonesAi?.ability().then(a => { if (live) setPhoneAi(a); }, () => undefined); return () => { live = false; }; }, [phonesAi]);
  const refresh = useCallback(async () => { try { setLost(false); setList(await desk.list()); } catch { setLost(true); } }, [desk]);
  // The app may have been closed while the recorder went on, or the phone may have ended both.
  useEffect(() => { let live = true; void (async () => {
    const [now, cutOff] = await Promise.all([recorder.status().catch(() => null), recorder.recovered().catch(() => [] as string[])]); if (!live) return;
    setCut([...cutOff.map(id => ({ id, reason: now?.classId === id && now.reason && now.reason !== 'asked' ? now.reason : ('killed' as const) })), ...(now?.state === 'stopped' && now.classId && now.reason && now.reason !== 'asked' && !cutOff.includes(now.classId) ? [{ id: now.classId, reason: now.reason }] : [])]);
    if (now?.classId && (now.state === 'recording' || now.state === 'silenced')) { const info = await desk.infoOf(now.classId).catch(() => null); if (live) go({ on: 'listening', hears: null, info: info ?? bare(now.classId) }); return; }
    go({ on: 'list' });
  })(); return () => { live = false; }; }, [recorder, desk]);
  useEffect(() => { if (at?.on === 'list') void refresh(); }, [at, refresh]);
  // A start that gave up, but the recorder records after all: its Stop must be on the screen.
  useEffect(() => { let live = true; const off = recorder.onStatus(x => { if (x.classId && (x.state === 'recording' || x.state === 'silenced')) void desk.late(x.classId).then(late => { if (live && late) go({ on: 'listening', ...late }); }); }); return () => { live = false; off(); }; }, [recorder, desk]);
  const home = useCallback(() => go({ on: 'list' }), []), held = useRef(false);
  useEffect(() => { if (Platform.OS !== 'android') return; const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (at?.on !== 'start' && at?.on !== 'class') return false; if (!(at.on === 'start' && held.current)) home(); return true; }); return () => sub.remove(); }, [at, home]);

  const draw = () => {
    if (!at) return <Page title="Class listener"><P>Opening…</P></Page>;
    if (at.on === 'start') return <Start parts={parts} desk={desk} loads={loads} cloud={cloud} phoneAi={phoneAi} coachVoice={coachVoice} last={list?.find(x => x.info)?.info ?? null} onBack={home} onBusy={b => { held.current = b; }} onStarted={(info, hears) => go({ on: 'listening', info, hears })} />;
    if (at.on === 'listening') return <Listening parts={parts} desk={desk} info={at.info} hears={at.hears} onDone={() => go({ on: 'class', id: at.info.id })} />;
    if (at.on === 'class') return <OneClass key={at.id} id={at.id} parts={parts} desk={desk} cloud={cloud} phoneAi={phoneAi} Compare={Compare} give={give} onBack={() => { setCut(old => old.filter(x => x.id !== at.id)); home(); }} />;
    return <Page title="Class listener">
      <Card tone="warn"><P>A test app. Invented names and adults only.</P></Card>
      <Button id="start-class" label="Start class" kind="main" off={!list && !lost} onPress={() => go({ on: 'start' })} />
      {cut.map(x => { const its = list?.find(l => l.id === x.id); return its ? <Card key={x.id} tone="bad" label="A class was cut off"><P>{`${its.info?.name ?? 'A class'}: ${STOPPED[x.reason]}`}</P><P>{`What was recorded until then is safe: ${clock(its.end)}.`}</P><Button label="Open it" name={`Open ${its.info?.name ?? 'the class'} that was cut off`} onPress={() => go({ on: 'class', id: x.id })} /></Card> : null; })}
      <H>Classes</H>
      {lost ? <><Say tone="bad">The classes could not be read.</Say><Button label="Try again" onPress={() => void refresh()} /></> : !list ? <P>Looking…</P> : list.length ? list.map(x => { const name = x.info?.name ?? 'Class without details', when = `${x.info ? day(x.info.startedAt) : 'Date not known'} · ${clock(x.end)}`;
        if (x.running) return <Card key={x.id} label={`${name}, being recorded`}><P>{name}</P><P small>It is being recorded now.</P><Button label="Go to the recording" name={`Go to the recording of ${name}`} onPress={() => go({ on: 'listening', hears: null, info: x.info ?? bare(x.id) })} /></Card>;
        return <Card key={x.id} label={`${name}, ${when}`}><P>{name}</P><P small>{when}</P><View style={s.row}><Button label="Open" name={`Open ${name}, ${when}`} onPress={() => go({ on: 'class', id: x.id })} /><Sure label="Delete" name={`Delete ${name}, ${when}`} ask="Delete the sound, the words, the summary and the report of this class? It cannot be undone." yes="Delete" onYes={async () => { await desk.remove(x.id); await refresh(); }} /></View></Card>; }) : <P>No class yet.</P>}
      {!!list?.length && !list.some(x => x.running) && <Sure label="Delete all" ask="Delete every class with its sound, words, summary and report, and the voice sample of the coach? It cannot be undone." yes="Delete everything" onYes={async () => { await desk.removeAll(); await refresh(); }} />}
    </Page>;
  };
  return <SafeAreaProvider>{draw()}</SafeAreaProvider>;
}
