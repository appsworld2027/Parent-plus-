// Feedback by voice (V6-SCR-28, Voice): record, read what was heard, settle an unclear name. The sound goes to the words service and is kept nowhere (spoken.ts, V6-R-77).
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Btn, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet, RoundButton } from '../../ui/v6/parts';
import { createWebEngine, type RecorderEngine } from '../../voice/Recorder';
import { MAX_VOICE_SECONDS, isSafetyFlag, type PendingDraft } from '../../voice/service';
import { REVIEW_FUNCTIONS } from '../../contracts/reviewAi';
import { resting, wakeServices } from '../review/quiet';
import { reviewServices } from '../review/services';
import type { WordsPart } from '../../contracts/reviewAi';
import { isHere, type SpokenDraft } from './onPhone';
import type { Services } from '../review/prepare';
import { useShell } from '../shell/context';
import { useTight } from '../../ui/v6/dock';
import type { Written } from './forms';
import { whichOf } from './model';
import { newId } from './newId';
import { heardWords, spokenDraft } from './spoken';
import { holdPage } from './standing';
import { WhoIsIt } from './WhoIsIt';

/** The child a sentence is about: settled by the server or the coach, or the child chosen under "For" when the sentence names nobody. undefined: still to ask. */
export function childOf(item: PendingDraft['items'][number], settled: Record<string, string>, chosen: string, kids: { id: string; name: string }[]): string | null | undefined {
  if (item.scope === 'batch') return null;
  return settled[item.id] ?? item.studentId ?? (chosen && kids.some(k => k.id === chosen) && !item.nameUnclear && whichOf(item.text, kids).name === null ? chosen : undefined);
}
export function VoicePanel({ academy, batch, kids, shown, chosen, voice, onVoice, onLate, engine: given, services = reviewServices }: { academy: string; batch: string; kids: { id: string; name: string }[]; shown: (id: string) => string; chosen: string; voice: Written['voice']; onVoice: (v: Written['voice']) => void; /** The words came when the coach had left. */ onLate: (v: NonNullable<Written['voice']>) => void; engine?: RecorderEngine | null; services?: Pick<Services, 'words' | 'online'> }) {
  const { t } = useLook(), tight = useTight(), { toast } = useShell(), [engine] = useState(() => given === undefined ? createWebEngine() : given);
  const [listening, setListening] = useState(false), [busy, setBusy] = useState(false), live = useRef(true), stopping = useRef(false), /** The browser is asking for the microphone. */ asking = useRef(false), /** Lets the page go again (standing.ts). */ letGo = useRef<(() => void) | null>(null), cap = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // A recording that could not be read is read again instead of recorded again: in memory only, gone when the coach leaves.
  const sound = useRef<Blob | null>(null), /** The same, for the screen: the next tap sends it, so the button says so. */ [waits, setWaits] = useState(false);
  /** The words service said that it is off, or cannot be reached (quiet.ts): no words are promised, and nobody talks for nothing (15061). Looked at again while it is shown: it may be back. */
  const off = !busy && !listening && resting(REVIEW_FUNCTIONS.words), [, look] = useState(0);
  useEffect(() => { if (!off) return; const timer = setInterval(() => look(n => n + 1), 5000); return () => clearInterval(timer); }, [off]);
  useEffect(() => { live.current = true; return () => { live.current = false; clearTimeout(cap.current); engine?.cancel(); letGo.current?.(); letGo.current = null; }; }, [engine]);
  /** Nothing was recorded, and no words stand here. */ const nothing = () => { if (voice) return; letGo.current?.(); letGo.current = null; };
  async function read(said: Blob) {
    sound.current = said; setWaits(false); setBusy(true);
    try {
      let missed = false; const parts: WordsPart[] = [], text = await heardWords(academy, said, services, p => { missed ||= !p.length; parts.push(...p); });
      // The recording goes only when its words are with the coach.
      if (!text) { if (live.current) toast(t('feedback.no-words'), 6000); return; }
      const next = { draft: spokenDraft({ academy, batch, kids, text, parts }, newId), transcript: text, settled: {} }; sound.current = null; if (live.current) { onVoice(next); if (missed) toast(t('rev.part-empty'), 6000); } else onLate(next);
    } catch { if (live.current && !resting(REVIEW_FUNCTIONS.words)) toast(t('feedback.voice-unavailable')); /* else it stands on the card */ } finally { if (live.current) { setBusy(false); setWaits(!!sound.current); } }
  }
  async function stop() {
    if (stopping.current) return; stopping.current = true; clearTimeout(cap.current); setListening(false);
    let audio; try { audio = await engine!.stop(); } catch { nothing(); toast(t('feedback.no-microphone')); return; }
    await read(audio.blob);
  }
  /** The app went to the background, or the 3 minutes are over: the microphone is given back and nothing is sent. The coach's next tap reads what was said (P357). */
  const hush = useRef(async () => {}); hush.current = async () => {
    if (stopping.current || !engine) return; stopping.current = true; clearTimeout(cap.current); setListening(false);
    try { sound.current = (await engine.stop()).blob; } catch { nothing(); return; } if (live.current) { setWaits(true); toast(t('rec.ended-early'), 6000); }
  };
  useEffect(() => {
    if (!listening || typeof document === 'undefined' || !document.addEventListener) return; const gone = () => void hush.current(), look = () => { if (document.hidden) gone(); }; look();
    document.addEventListener('visibilitychange', look); window.addEventListener('pagehide', gone); return () => { document.removeEventListener('visibilitychange', look); window.removeEventListener('pagehide', gone); };
  }, [listening]);
  async function tap() {
    if (busy || asking.current) return; if (listening) return stop(); if (sound.current) { wakeServices(); /* their own tap: asked again */ return read(sound.current); }
    if (!engine || resting(REVIEW_FUNCTIONS.words) /* said before they talk, not after */) { toast(t('feedback.voice-unavailable')); return; }
    asking.current = true; letGo.current ??= holdPage();
    try { await engine.start(); } catch { nothing(); if (live.current) toast(t('feedback.no-microphone')); return; } finally { asking.current = false; }
    stopping.current = false; setListening(true); cap.current = setTimeout(() => { void hush.current(); }, MAX_VOICE_SECONDS * 1000);
  }
  const ask = voice?.draft.items.find(i => !isSafetyFlag(i.flag) && childOf(i, voice.settled, chosen, kids) === undefined);
  const doubt = voice && isHere(voice.draft) ? voice.draft as SpokenDraft : null;
  return <Card top={10}>
    <RoundButton icon={listening ? '■' : '🎙'} size={74} iconSize={28} label={t(listening ? 'feedback.stop-recording' : waits && off ? 'shell.try-again' : waits ? 'feedback.recording-waits' : 'feedback.record-feedback')} disabled={busy || (off && !waits)} onPress={() => { void tap(); }} />
    <View aria-live="polite"><Quiet center style={{ marginTop: 10 }}>{t(off ? 'feedback.voice-unavailable' : busy ? 'feedback.reading' : listening ? 'feedback.listening' : waits ? 'feedback.recording-waits' : 'feedback.tap-and-talk')}</Quiet></View>
    {(!off || waits) && <Quiet center>{t(off ? 'feedback.recording-stays' : 'feedback.names-are-matched')}</Quiet>}
    {/* Stop sends the sound, so it is said before the first tap (V6-R-79); V6 does not draw it. Gone when words stand there, so that "Which Mira?" keeps its place. */}
    {(!voice || waits) && (!off || waits) && <Quiet size={11} center style={{ marginTop: 6 }}>{t('feedback.sound-goes')}</Quiet>}
    {voice && <Card><T>{`“${voice.transcript}”`}</T></Card>}
    {waits && !busy && <Btn small kind="ghost" title={t('feedback.remove-recording')} onPress={() => { sound.current = null; setWaits(false); }} style={{ alignSelf: 'center' }} />}
    {!!doubt?.unsure?.length && <Quiet center style={{ marginTop: 6 }}>{t('rev.heard-unsure', { words: doubt.unsure.join(', ') })}</Quiet>}
    {!!doubt?.other?.length && <Quiet center style={{ marginTop: 6 }}>{t('rev.heard-other', { words: doubt.other.join(' ') })}</Quiet>}
    {voice && ask && <View style={{ marginTop: tight ? 0 : 3 }}><WhoIsIt text={ask.text} kids={kids} shown={shown} onPick={id => onVoice({ ...voice, settled: { ...voice.settled, [ask.id]: id } })} /></View>}
  </Card>;
}
