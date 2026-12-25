import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { MAX_VOICE_SECONDS, type RecordedAudio } from './service';

export type RecorderEngine = { start(): Promise<void>; stop(): Promise<RecordedAudio>; cancel(): void };

// Web records with MediaRecorder. Native returns null for now (expo-audio is installed;
// the native engine needs a device to verify), so native tutors use the upload fallback.
export function createWebEngine(): RecorderEngine | null {
  const g = globalThis as any;
  if (Platform.OS !== 'web' || !g.navigator?.mediaDevices?.getUserMedia || typeof g.MediaRecorder === 'undefined') return null;
  let rec: any = null, stream: any = null, chunks: Blob[] = [], startedAt = 0, turn = 0;
  const release = () => { stream?.getTracks?.().forEach((t: any) => t.stop()); stream = null; };
  return {
    async start() {
      const mine = ++turn, given = await g.navigator.mediaDevices.getUserMedia({ audio: true });
      // Left while the browser was asking: the microphone is given back at once and never records.
      if (mine !== turn) { given.getTracks?.().forEach((t: any) => t.stop()); throw new Error('Cancelled'); }
      stream = given;
      chunks = []; rec = new g.MediaRecorder(stream);
      rec.ondataavailable = (e: any) => { if (e.data?.size) chunks.push(e.data); };
      rec.start(); startedAt = Date.now();
    },
    stop() {
      return new Promise<RecordedAudio>((resolve, reject) => {
        if (!rec) { reject(new Error('Not recording')); return; }
        rec.onstop = () => { const mime = (rec.mimeType || 'audio/webm').split(';')[0]; const seconds = (Date.now() - startedAt) / 1000; release(); rec = null; resolve({ blob: new Blob(chunks, { type: mime }), seconds, mime }); };
        rec.onerror = () => { release(); reject(new Error('Recording failed')); };
        rec.stop();
      });
    },
    cancel() { turn++; try { if (rec && rec.state !== 'inactive') { rec.onstop = null; rec.stop(); } } catch { /* already stopped */ } rec = null; release(); },
  };
}

async function durationOf(file: File): Promise<number> {
  const g = globalThis as any;
  try {
    return await new Promise<number>((resolve, reject) => {
      const a = new g.Audio(); const url = g.URL.createObjectURL(file);
      // Some browsers never report a length for a file; do not leave the tutor on "Saving" (0 is sent as 1 second).
      const timer = setTimeout(() => { g.URL.revokeObjectURL(url); resolve(0); }, 3000);
      a.preload = 'metadata'; a.onloadedmetadata = () => { clearTimeout(timer); g.URL.revokeObjectURL(url); resolve(Number.isFinite(a.duration) ? a.duration : 0); };
      a.onerror = () => { clearTimeout(timer); g.URL.revokeObjectURL(url); reject(new Error('unreadable')); };
      a.src = url;
    });
  } catch { return 0; }
}

type Status = 'idle' | 'recording' | 'uploading' | 'failed';
export function Recorder({ engine: given, upload, onUploaded, onCapped, onBusy, maxSeconds = MAX_VOICE_SECONDS, allowFileUpload = true }: {
  engine?: RecorderEngine | null; upload: (audio: RecordedAudio) => Promise<{ voiceNoteId: string }>;
  onUploaded: (voiceNoteId: string) => void; onCapped?: () => void; maxSeconds?: number; allowFileUpload?: boolean;
  /** Told true while recording or uploading, false otherwise, so the screen can lock choices that would lose the note. */
  onBusy?: (busy: boolean) => void;
}) {
  const [engine] = useState(() => given === undefined ? createWebEngine() : given);
  const [status, setStatus] = useState<Status>('idle');
  const busyRef = useRef(onBusy); busyRef.current = onBusy;
  useEffect(() => { busyRef.current?.(status === 'recording' || status === 'uploading'); }, [status]);
  const [message, setMessage] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [capped, setCapped] = useState(false);
  const cappedRef = useRef(false);
  const held = useRef<RecordedAudio | null>(null);
  const stopping = useRef(false);
  const mounted = useRef(true);
  const timers = useRef<{ cap?: ReturnType<typeof setTimeout>; tick?: ReturnType<typeof setInterval> }>({});
  const clear = () => { clearTimeout(timers.current.cap); clearInterval(timers.current.tick); };
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; clear(); engine?.cancel(); }; }, [engine]);

  async function send(audio: RecordedAudio) {
    held.current = audio; setStatus('uploading'); setMessage('');
    try { const { voiceNoteId } = await upload(audio); held.current = null; if (mounted.current) { setStatus('idle'); onUploaded(voiceNoteId); } }
    catch (e) { if (mounted.current) { setStatus('failed'); setMessage(e instanceof Error && e.message ? e.message : 'The recording could not be uploaded. Try again.'); } }
  }
  async function start() {
    if (!engine) return;
    setMessage('');
    try { await engine.start(); }
    catch (e: any) {
      const denied = e?.name === 'NotAllowedError' || e?.name === 'SecurityError' || e?.name === 'PermissionDeniedError';
      setStatus('idle'); setMessage(denied ? 'Microphone access was denied. Allow the microphone in your browser or phone settings, or upload a recording instead.' : 'Recording could not start. Try again, or upload a recording instead.'); return;
    }
    stopping.current = false; setElapsed(0); cappedRef.current = false; setCapped(false); setStatus('recording');
    timers.current.tick = setInterval(() => setElapsed(v => v + 1), 1000);
    timers.current.cap = setTimeout(() => { cappedRef.current = true; setCapped(true); onCapped?.(); void stop(); }, maxSeconds * 1000);
  }
  async function stop() {
    if (!engine || stopping.current) return;
    stopping.current = true; clear();
    let audio: RecordedAudio;
    try { audio = await engine.stop(); }
    catch { if (mounted.current) { setStatus('idle'); setMessage('The recording could not be saved. Try again.'); } return; }
    await send({ ...audio, seconds: Math.min(audio.seconds, maxSeconds) });
  }
  async function onFile(file: File | undefined) {
    if (!file) return;
    const seconds = await durationOf(file);
    if (seconds > maxSeconds) { setMessage(`Recordings can be at most ${maxSeconds} seconds.`); return; }
    await send({ blob: file, seconds, mime: file.type || 'audio/webm' });
  }

  const busy = status === 'recording' || status === 'uploading';
  return <View style={s.box}>
    {!engine && <Text style={s.body}>This device cannot record in the app yet. Upload a recording instead.</Text>}
    {engine && status !== 'recording' && status !== 'failed' && <Pressable accessibilityRole="button" accessibilityLabel="Start recording" disabled={busy} onPress={() => { void start(); }} style={[s.button, busy && s.off]}><Text style={s.buttonText}>Start recording</Text></Pressable>}
    {status === 'recording' && <>
      <Text style={s.body}>Recording… {elapsed}s of {maxSeconds}s</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Stop recording" onPress={() => { void stop(); }} style={s.button}><Text style={s.buttonText}>Stop recording</Text></Pressable>
    </>}
    {status === 'uploading' && <Text style={s.body}>Saving your recording…</Text>}
    {capped && status !== 'recording' && status !== 'idle' && <Text style={s.body}>Reached {maxSeconds} seconds. We used what was said.</Text>}
    {status === 'failed' && held.current && <Pressable accessibilityRole="button" accessibilityLabel="Try again" onPress={() => { void send(held.current!); }} style={s.button}><Text style={s.buttonText}>Try again</Text></Pressable>}
    {!!message && <Text accessibilityRole="alert" style={s.body}>{message}</Text>}
    {allowFileUpload && Platform.OS === 'web' && !busy && React.createElement('input', {
      type: 'file', accept: 'audio/*', 'aria-label': 'Upload a recording',
      onChange: (e: any) => { const f = e.target?.files?.[0]; if (e.target) e.target.value = ''; void onFile(f); },
    })}
  </View>;
}
const s = StyleSheet.create({
  box: { gap: 10 }, body: { color: c.muted, fontSize: 13, lineHeight: 20 },
  button: { minHeight: 44, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 13.5, color: c.black, fontWeight: '800' }, off: { opacity: 0.5 },
});
