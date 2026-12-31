// Start class: what the summary needs to know, and which engine and AI work on it.
import React, { useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import type { Ability, AiId, ClassInfo, CoachVoice, EngineId, Language } from '../core/types.ts';
import { ENGINES, LANGUAGES, STAYS } from '../report/words.ts';
import { AiChoice, aisOf, type Cloud } from './cloud.tsx';
import { newId, type Desk, type Hears, type Parts } from './desk.ts';
import { Button, Card, Choice, Choices, Field, P, Page, s, Say } from './kit.tsx';
import { Voice } from './Voice.tsx';

const listOf = (t: string) => [...new Set(t.split(/[,\n;]/).map(x => x.trim()).filter(Boolean))];
const SPOKEN: Record<string, string> = { en: 'English', hi: 'Hindi', hinglish: 'mixed' };
/** The same words as the engine's own refusal (IndicAble.language in core/Indic.kt). */
const HINDI_ONLY = 'IndicConformer hears Hindi only. Choose Hindi or mixed, or another engine.';
const spoken = (codes: string[]) => [...new Set(codes.map(l => SPOKEN[l] ?? SPOKEN[l.split(/[-_]/)[0]] ?? l))].join(', ');

export function Start({ parts, desk, cloud, phoneAi, coachVoice, last, onBack, onBusy, onStarted }: { parts: Parts; desk: Desk; cloud: Cloud; phoneAi?: Ability<AiId>; coachVoice?: CoachVoice; /** The class before: its answers are filled in. */ last: ClassInfo | null; onBack: () => void; /** Between the tap and the first sound there is no way back. */ onBusy: (busy: boolean) => void; onStarted: (info: ClassInfo, /** Does the engine hear? Told when it is known. */ hears: Promise<Hears>) => void }) {
  const [name, setName] = useState(last?.name ?? ''), [plan, setPlan] = useState(last?.plan ?? ''), [skills, setSkills] = useState((last?.skills ?? []).join(', ')), [children, setChildren] = useState((last?.children ?? []).join(', '));
  const [engine, setEngine] = useState<EngineId | null>(null), [ai, setAi] = useState<AiId>('rules'), [language, setLanguage] = useState<Language>(last?.language ?? 'auto');
  const [engines, setEngines] = useState<Ability[] | null>(null), [lost, setLost] = useState(false), [say, setSay] = useState<string | null>(null), [settings, setSettings] = useState(false), [busy, setBusy] = useState(false), [reading, setReading] = useState(false), once = useRef(false);
  const noEnglish = (id: EngineId | null) => id === 'indic' && language === 'en', picked = noEnglish(engine) ? null : engine;
  const ais = aisOf(cloud, phoneAi), chosen: AiId = ais.find(a => a.id === ai)?.ready ? ai : 'rules';
  const look = () => { setLost(false); parts.hearing.abilities().then(all => { setEngines(all); setEngine(e => { const can = (id?: EngineId | null) => all.some(a => a.id === id && a.ready && a.stays === 'phone'); return can(e) ? e : can(last?.engine) ? last!.engine : all.find(a => can(a.id))?.id ?? null; }); }, () => setLost(true)); };
  useEffect(look, [parts.hearing]); // eslint-disable-line react-hooks/exhaustive-deps

  const [loading, setLoading] = useState<{ engine: EngineId; part: number | null } | null>(null), [unloaded, setUnloaded] = useState<EngineId | null>(null), here = useRef(true); useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  function download(id: EngineId) { setUnloaded(null); setLoading({ engine: id, part: null }); parts.hearing.download(id, part => { if (here.current) setLoading(x => x && { ...x, part }); }).then(a => { if (here.current) setEngines(all => all && all.map(x => (x.id === id ? a : x))); }, () => { if (here.current) setUnloaded(id); }).finally(() => { if (here.current) setLoading(null); }); }

  async function start() {
    if (once.current) return; const kids = listOf(children);
    if (!name.trim()) return setSay('Give the class a name first.'); if (!kids.length) return setSay('Write at least one invented name. The summary finds children only by these names.'); if (!picked) return setSay('Choose an engine first.');
    once.current = true; setBusy(true); onBusy(true); setSay(null); setSettings(false);
    try {
      let may = await parts.recorder.permission(); if (may !== 'granted') may = await parts.recorder.ask();
      if (may !== 'granted') { setSettings(may === 'blocked'); setSay(may === 'blocked' ? 'The microphone is not allowed, and the phone does not ask again. Allow it in the settings of this app, then come back and tap Start.' : 'Without the microphone nothing can be recorded. Tap Start again and allow it.'); return; }
      const info: ClassInfo = { id: newId(), name: name.trim(), plan: plan.trim(), skills: listOf(skills), children: kids, engine: picked, ai: chosen, language, startedAt: new Date().toISOString() }, { hears } = await desk.begin(info);
      onStarted(info, hears);
    } catch { setSay('The recording could not start. Nothing was recorded. Another app or a call may have the microphone.'); } finally { once.current = false; setBusy(false); onBusy(false); }
  }
  return <Page title="Start class" back={busy ? undefined : onBack}>
    <Card tone="warn" label="Before you start"><P>Invented names only.</P><P>Adults only: do not record a class with children in it.</P></Card>
    {last && <P small>Filled in from your last class. Change what is different.</P>}
    <Field label="Class" value={name} onChange={setName} />
    <Field label="Plan of the day" value={plan} onChange={setPlan} tall />
    <Field label="Skills" hint="With a comma between them" value={skills} onChange={setSkills} />
    <Field label="Names of the children, invented" hint="With a comma between them. First names are enough. You may add a middle name and a surname. If two children share the name you call, neither gets a line." value={children} onChange={setChildren} tall />
    <Choices label="Language">{(Object.keys(LANGUAGES) as Language[]).map(l => <Choice key={l} name={LANGUAGES[l]} on={language === l} onPress={() => setLanguage(l)} />)}</Choices>
    {engines ? <Choices label="Engine that writes the words">{engines.map(a => { const deaf = a.ready && a.stays === 'phone' && noEnglish(a.id), off = deaf || !a.ready || a.stays !== 'phone'; return <View key={a.id} style={s.stack}><Choice name={ENGINES[a.id]} on={picked === a.id} off={off} onPress={() => setEngine(a.id)} lines={[deaf ? HINDI_ONLY : off ? (a.ready ? (a.stays === 'leaves' ? 'Sound would leave the phone, so it is not used for a class.' : 'It is not known if its sound stays on the phone, so it is not used for a class.') : a.why ?? 'It cannot run on this phone.') : null, `${STAYS[a.stays]}. ${a.cost === 'free' ? 'Free' : 'Paid'}`, a.languages.length ? `Languages: ${spoken(a.languages)}` : null]} />
        {!a.ready && a.needs === 'download' && <><Button label={loading?.engine === a.id ? `Downloading…${loading.part === null ? '' : ` ${Math.round(loading.part * 100)} %`}` : 'Download'} name={loading?.engine === a.id ? undefined : `Download ${ENGINES[a.id]}`} off={!!loading} onPress={() => download(a.id)} /><P small>Only the model comes to the phone. No sound and no words leave it.</P></>}
        {unloaded === a.id && <Say tone="bad">The download did not finish. Try again.</Say>}</View>; })}</Choices>
      : lost ? <><Say tone="bad">The engines of this phone could not be read.</Say><Button label="Try again" onPress={look} /></> : <P small>Looking which engines this phone has…</P>}
    {engines && !engine && <Card tone="bad"><P>No engine can run on this phone, so a class cannot be written down.</P></Card>}
    <AiChoice label="Who writes the summary" ais={ais} value={chosen} onChange={setAi} cloud={cloud} />
    <Voice voice={coachVoice} off={busy} onBusy={setReading} />
    <P small>The recording goes on with the screen locked and in other apps. The phone shows a notice while it records.</P>
    <Say tone="bad">{say}</Say>{settings && <Button label="Open the settings" onPress={() => void Linking.openSettings().catch(() => undefined)} />}
    {reading && <P small>A sentence is being listened to. You can start the class when it is done.</P>}
    <Button id="start-recording" label={busy ? 'Starting…' : 'Start'} name={busy ? 'Starting…' : 'Start the recording'} kind="main" off={busy || reading} onPress={() => void start()} />
  </Page>;
}
