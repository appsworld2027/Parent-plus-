// The coach's voice: three sentences read once, so that the app can mark speech that sounds like the coach. The sample stays on the phone and can be deleted.
import React, { useCallback, useEffect, useState } from 'react';
import type { CoachVoice } from '../core/types.ts';
import { Button, Card, H, P, Say, Sure } from './kit.tsx';

export const SENTENCES = ['Good evening everyone, please make a line and listen to me.', 'Aaj hum forward roll karenge, dhyan se dekho aur phir try karo.', 'Slowly bend your knees, keep your back straight and look ahead.'] as const;
type State = Awaited<ReturnType<CoachVoice['state']>>;
export function Voice({ voice, off = false, onBusy }: { voice?: CoachVoice; /** A class is starting: nothing is listened to. */ off?: boolean; /** While a sentence is listened to, the microphone is not free. */ onBusy?: (busy: boolean) => void }) {
  const [at, set] = useState<State | null>(null), [step, setStep] = useState<0 | 1 | 2 | null>(null), [busy, setBusy] = useState(false), [say, setSay] = useState<string | null>(null), [part, setPart] = useState<number | null>(null);
  const look = useCallback(async () => { if (voice) set(await voice.state().catch(() => ({ ready: false, enrolled: true /* not known: so it can be deleted */, why: 'It could not be read.' }))); }, [voice]);
  useEffect(() => { void look(); }, [look]); useEffect(() => () => { void voice?.leave?.().catch(() => undefined); }, [voice]); // leaving the page
  async function read(n: 0 | 1 | 2) {
    setBusy(true); onBusy?.(true); setSay(null); const r = await voice!.enrol(n).catch(() => ({ ok: false, why: null })); setBusy(false); onBusy?.(false);
    if (!r.ok) return setSay(`${r.why ?? 'It was not heard well.'} Read this sentence again.`); if (n < 2) setStep((n + 1) as 1 | 2); else { setStep(null); void look(); }
  }
  async function notNow() { try { await voice!.leave?.(); setStep(null); setSay(null); } catch { setSay('The sentences you read could not be deleted. Tap “Not now” again.'); } }
  async function get() { setPart(0); setSay(null); await voice!.download!(setPart).catch((e: unknown) => setSay(e instanceof Error && e.message ? e.message : 'It could not be got.')); setPart(null); await look(); }
  const forget = <Sure label="Delete the voice sample" ask="Delete the sample of the coach’s voice?" yes="Delete" onYes={async () => { await voice!.remove(); await look(); }} />;
  return <Card label="The coach’s voice"><H>The coach’s voice</H>
    {!voice ? <P small>Not built yet. All speech is written down, without saying who spoke.</P> : !at ? <P small>Looking…</P> : !at.ready ? <><P small>{at.why ?? 'It cannot run on this phone.'}</P>
      {at.needs === 'download' && voice.download && <><P small>It comes from the internet once. Nothing of your voice or of a class is sent.</P><Say tone="bad">{say}</Say><Button label={part === null ? 'Get the file' : `Getting it: ${Math.floor(part * 100)}%`} off={part !== null} onPress={() => void get()} /></>}{at.enrolled && forget}</> : step !== null ? <>
      <P small>{`Sentence ${step + 1} of 3. Tap the button, then read aloud:`}</P><P>{SENTENCES[step]}</P><Say tone="bad">{say}</Say><Button label={busy ? 'Listening…' : 'Read this sentence'} off={busy || off} onPress={() => void read(step)} /><Button label="Not now" off={busy} onPress={() => void notNow()} /></>
      : at.enrolled ? <><P small>The voice is known. After a class, speech that sounds like the coach is marked in the transcript; open the class again to see the marks. A mark can be wrong. The sample stays on this phone.</P>{forget}</>
        : <><P small>Read three sentences once, so that the app can mark what the coach says. The sample stays on this phone.</P><Button label="Read the three sentences" onPress={() => setStep(0)} /></>}
  </Card>;
}
