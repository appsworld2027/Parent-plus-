// Listening: is it still recording, does it hear, and one tap to stop. The recorder is the truth: this screen only shows it, also after the app was closed and opened again.
import React, { useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import type { Ability, ClassInfo, RecorderStatus, Utterance } from '../core/types.ts';
import { clock, ENGINES, span, STAYS, STOPPED } from '../report/words.ts';
import type { Desk, Hears, Parts } from './desk.ts';
import { Button, c, Card, H, P, Page, s, Say, Text, w } from './kit.tsx';

const SHOWN = 3, /** Milliseconds until the way out is offered: an engine may need a while for the last words. */ LONG = 20_000;
const textOf = (u: Utterance) => u.words.map(x => x.text).join(' ');
export function Level({ value }: { value: number }) {
  const part = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return <View role="progressbar" aria-label="Loudness" aria-valuemin={0} aria-valuemax={100} aria-valuenow={part} style={{ height: 18, borderRadius: 9, backgroundColor: c.raised, borderWidth: 1, borderColor: c.muted, overflow: 'hidden' }}><View style={{ width: `${part}%`, height: '100%', backgroundColor: c.mint }} /></View>;
}
export function Listening({ parts, desk, info, hears, onDone }: { parts: Parts; desk: Desk; info: ClassInfo; /** null: the class was running already. */ hears: Promise<Hears> | null; onDone: () => void }) {
  const [now, setNow] = useState<RecorderStatus | null>(null), [last, setLast] = useState<Utterance[]>([]), [does, setDoes] = useState<{ runsAs: string | null; stays: Ability['stays'] } | null>(null), [stopping, setStopping] = useState(false), [failed, setFailed] = useState(false), asked = useRef(false);
  const [deaf, setDeaf] = useState<Exclude<Hears, true> | null>(null), [finishing, setFinishing] = useState(false), [long, setLong] = useState(false), left = useRef(false);
  useEffect(() => { let live = true; void hears?.then(h => { if (live) setDeaf(h === true ? null : h); }); return () => { live = false; }; }, [hears]);
  useEffect(() => { if (!finishing) return; const t = setTimeout(() => setLong(true), LONG); return () => clearTimeout(t); }, [finishing]);
  useEffect(() => {
    let live = true; const { recorder, hearing } = parts, id = info.id;
    const take = (x: RecorderStatus) => { if (!live || (x.classId !== null && x.classId !== id)) return; if (x.state === 'stopped') desk.ended(id); setNow(x); };
    // What was said while the app was closed or asleep is in the file of the engine.
    const catchUp = () => { recorder.status().then(take, () => undefined); hearing.transcript(id, info.engine).then(t => { if (!live || !t) return; if (t.runsAs) setDoes({ runsAs: t.runsAs, stays: t.stays }); setLast(old => { const end = t.utterances.at(-1)?.from ?? -1; return [...t.utterances.slice(-SHOWN), ...old.filter(u => u.from > end)].slice(-SHOWN); }); }, () => undefined); };
    catchUp(); hearing.abilities().then(all => { const a = all.find(x => x.id === info.engine); if (live && a) setDoes(old => old ?? { runsAs: a.runsAs, stays: a.stays }); }, () => undefined);
    const offs = [recorder.onStatus(take), hearing.onUtterance((cls, engine, u) => { if (live && cls === id && engine === info.engine && u.words.length) setLast(old => [...old.filter(x => x.id !== u.id), u].sort((a, b) => a.from - b.from).slice(-SHOWN)); })], app = AppState.addEventListener('change', x => { if (x === 'active') catchUp(); });
    return () => { live = false; for (const off of offs) off(); app.remove(); };
  }, [parts, desk, info]);

  /** Once only: an engine that ends after the way out was taken does not bring this class back on the screen. */
  const leave = () => { if (!left.current) { left.current = true; onDone(); } };
  async function finish() { setFinishing(true); await desk.finish(info.id); leave(); }
  async function stop() { if (asked.current) return; asked.current = true; setStopping(true); setFailed(false); try { await desk.stop(info.id); } catch { asked.current = false; setStopping(false); setFailed(true); return; } await finish(); }
  const over = !stopping && now?.state === 'stopped', missing = now?.missing ?? 0;
  return <Page title={info.name}>
    <View style={s.stack}>
      <View aria-live="polite"><H>{stopping ? 'Finishing…' : over ? 'Stopped' : now?.state === 'silenced' ? 'No sound just now' : now ? 'Listening' : 'Looking…'}</H></View>
      <Text testID="listening-time" style={{ fontSize: 52, fontWeight: w(800), fontVariant: ['tabular-nums'] }} aria-label={`Recorded for ${span(now?.seconds ?? 0)}`}>{clock(now?.seconds ?? 0)}</Text>
      {!over && !stopping && <Level value={now?.level ?? 0} />}
    </View>
    {over ? <><Card tone="bad" label="The recording has stopped"><P>{STOPPED[now?.reason ?? 'error']}</P><P>What was recorded until then is safe on this phone.</P></Card><Button label="See the summary" kind="main" onPress={() => { asked.current = true; setStopping(true); void finish(); }} /></>
      : stopping ? <><P>The engine hears the last words. Then the summary is written.</P>{long && <><Say tone="warn">This takes long. The recording is safe. You can go on now; the last words may then be missing from the summary.</Say><Button label="Go on without the last words" onPress={leave} /></>}</>
        : <Button id="stop-class" label="Stop" name="Stop the recording" kind="main" onPress={() => void stop()} style={{ minHeight: 72 }} />}
    <Say tone="bad">{failed ? 'The recording could not be stopped. Tap Stop again.' : null}</Say>
    <Say tone="warn">{!over && now?.state === 'silenced' ? 'A call or another app has the microphone. The recording goes on by itself when it is free again.' : null}</Say>
    {missing >= 1 && <P>{`Missing so far: ${span(missing)}. A call or another app had the microphone.`}</P>}
    <Say tone="warn">{deaf ? `The engine did not start, so no words come now. The recording goes on.${deaf.why ? ` ${deaf.why.replace(/\.$/, '')}.` : ''}` : null}</Say>
    <Card label="Last words"><H>Last words</H>{last.length ? last.map(u => <View key={u.id}><Text style={s.small}>{clock(u.from)}</Text><P>{textOf(u)}</P></View>) : <P small>No words yet.</P>}</Card>
    <Card label="Engine"><P>{`${ENGINES[info.engine]}${does?.runsAs ? ` (${does.runsAs})` : ''}`}</P>{does && <P small>{`${STAYS[does.stays]}.`}</P>}</Card>
    {!over && !stopping && <P small>You can lock the phone or use other apps. The recording goes on.</P>}
  </Page>;
}
