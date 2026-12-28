import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { MAX_VOICE_SECONDS, type RecordedAudio } from './service';

/** How long a recorder is waited for that was told to stop. */
const STOP_WAIT_MS = 3000;
export type RecorderEngine = { /** `ended`: the recording stopped without being asked to; stop() then gives what was recorded. */ start(ended?: () => void): Promise<void>; stop(): Promise<RecordedAudio>; cancel(): void };
export type Facing = 'environment' | 'user';
/** What V6.6 needs besides: a pause that does not count, and the camera. A video brings its sound beside it, because only the sound of a video may be kept (V6-R-77). */
export type CaptureEngine = Omit<RecorderEngine, 'stop'> & {
  /** Shows the camera; nothing is recorded yet. Again with the other side: turns it round. `lost`: another app took it. */ open(facing: Facing, lost?: () => void): Promise<MediaStream>;
  stop(): Promise<RecordedAudio & { sound?: Blob | null }>;
  /** What was recorded up to now, as one sound (of a video only its sound), without stopping: for the draft on the phone, so that a page the phone drops loses seconds and not everything. null: nothing yet. */ soFar(): Promise<RecordedAudio | null>;
  pause(): void; resume(): void; /** Recorded so far, without the pauses. */ seconds(): number;
};
/** off: refused, or in use elsewhere. none: this device has none. */
export const whyNot = (e: unknown): 'off' | 'none' => (/^(?:NotFound|DevicesNotFound|Overconstrained)Error$/.test((e as Error)?.name) ? 'none' : 'off');
/** A microphone that stays silenced this long was taken by a call: phones do not end it, they only mute it. */
const MUTED_MS = 2000;
/** Two minutes stay small enough for a phone's memory. */
const SIZE = { width: { ideal: 1280 } };
const SOUND_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'], VIDEO_TYPES = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];

// Web records with MediaRecorder, sound and video alike. Native returns null for now (expo-audio is installed;
// the native engine needs a device to verify), so native tutors use the upload fallback.
export function createWebEngine(kind: 'audio' | 'video' | 'photo' = 'audio'): CaptureEngine | null {
  const g = globalThis as any, film = kind !== 'audio';
  if (Platform.OS !== 'web' || !g.navigator?.mediaDevices?.getUserMedia) return null;
  if (kind !== 'photo' && typeof g.MediaRecorder === 'undefined') return null; // an older Safari still takes a photo
  if (kind === 'video' && g.MediaRecorder.isTypeSupported && !VIDEO_TYPES.some(t => g.MediaRecorder.isTypeSupported(t))) return null;
  let rec: any = null, beside: any = null, stream: any = null, chunks: Blob[] = [], sounds: Blob[] = [], startedAt = 0, endedAt = 0, heldAt = 0, held = 0, turn = 0, asked = false, over: Promise<void> = Promise.resolve(), besideOver: Promise<void> = Promise.resolve();
  const giveBack = (s: any) => s?.getTracks?.().forEach((t: any) => t.stop()), release = () => { giveBack(stream); stream = null; };
  const now = () => (startedAt ? Math.max(0, (heldAt || endedAt || Date.now()) - startedAt - held) / 1000 : 0);
  const make = (from: any, types: string[]) => { const mimeType = g.MediaRecorder.isTypeSupported ? types.find(t => g.MediaRecorder.isTypeSupported(t)) : undefined; return mimeType && film ? new g.MediaRecorder(from, { mimeType, ...(from === stream && { videoBitsPerSecond: 2_500_000 }) }) : new g.MediaRecorder(from); };
  async function open(facing: Facing, lost?: () => void) {
    release(); const mine = ++turn, ask = (want: object) => g.navigator.mediaDevices.getUserMedia(want), picture = { video: { facingMode: facing, ...SIZE } };
    const given = await (!film ? ask({ audio: true }) : kind === 'photo' ? ask(picture) : ask({ ...picture, audio: true }).catch((e: unknown) => { if (mine !== turn || whyNot(e) !== 'none') throw e; return ask(picture); /* a camera without a microphone still films */ }));
    // Left while the browser was asking: the microphone or camera is given back at once and never records.
    if (mine !== turn) { giveBack(given); throw new Error('Cancelled'); }
    stream = given; if (lost) given.getTracks().forEach((t: any) => t.addEventListener?.('ended', () => { if (mine === turn && stream === given && !startedAt) lost(); }));
    return given;
  }
  return {
    open,
    async start(ended) {
      if (!film || !stream) await open('environment');
      const mine = turn; asked = false; endedAt = heldAt = held = startedAt = 0;
      const seen: Blob[] = chunks = [], heard: Blob[] = sounds = []; rec = make(stream, VIDEO_TYPES);
      rec.ondataavailable = (e: any) => { if (e.data?.size) seen.push(e.data); };
      // Listened for from the start: a call or a pulled headset ends the recording without anybody asking.
      over = new Promise<void>(done => {
        const end = () => { if (mine !== turn || endedAt) return; endedAt = heldAt || Date.now(); heldAt = 0; if (beside && beside.state !== 'inactive') try { beside.stop(); } catch { /* it has ended too */ } release(); if (!asked) ended?.(); };
        rec.onerror = end; /* what was said is handed over after it, and then "stop" (QA-DEF-14997) */ rec.onstop = () => { done(); end(); };
      });
      // Only the camera, or only the microphone, may be taken: the recorder itself would go on with a still picture or in silence.
      stream.getTracks().forEach((t: any) => { let quiet: ReturnType<typeof setTimeout> | undefined; const own = rec, gone = () => { clearTimeout(quiet); if (rec === own && mine === turn && !endedAt && own.state !== 'inactive') try { own.stop(); } catch { /* it has ended */ } };
        const silent = () => { clearTimeout(quiet); quiet = setTimeout(gone, MUTED_MS); }; t.addEventListener?.('ended', gone); t.addEventListener?.('mute', silent); t.addEventListener?.('unmute', () => clearTimeout(quiet)); if (t.muted) silent(); /* taken before Start already */ });
      beside = null; besideOver = Promise.resolve();
      if (kind === 'video' && stream.getAudioTracks?.().length) try {
        const b = make(new g.MediaStream(stream.getAudioTracks()), SOUND_TYPES); b.ondataavailable = (e: any) => { if (e.data?.size) heard.push(e.data); }; besideOver = new Promise<void>(done => { b.onstop = b.onerror = () => done(); }); b.start(); beside = b;
      } catch { beside = null; besideOver = Promise.resolve(); /* the video goes on without a sound that could be kept */ }
      rec.start(); startedAt = Date.now();
    },
    pause() { if (rec?.state !== 'recording' || heldAt) return; heldAt = Date.now(); [rec, beside].forEach(r => { try { r?.pause?.(); } catch { /* it has just ended */ } }); },
    resume() { if (!heldAt || rec?.state !== 'paused') return; held += Date.now() - heldAt; heldAt = 0; [rec, beside].forEach(r => { try { r?.resume?.(); } catch { /* it has just ended */ } }); },
    seconds: now,
    async soFar() {
      const from = film ? beside : rec, mine = turn, store = film ? sounds : chunks; if (!from || !startedAt) return null; const long = now();
      if (from.state !== 'inactive') await new Promise<void>(done => { const late = setTimeout(done, 1000), end = () => { clearTimeout(late); done(); }; from.addEventListener?.('dataavailable', end, { once: true }); try { from.requestData(); } catch { end(); } });
      if (mine !== turn || !store.length || long < 0.5) return null; const mime = (from.mimeType || 'audio/webm').split(';')[0]; return { blob: new Blob(store, { type: mime }), seconds: long, mime };
    },
    async stop() {
      if (!rec) throw new Error('Not recording');
      const mine = rec, second = beside; asked = true; let late: ReturnType<typeof setTimeout> | undefined; const long = now();
      [mine, second].forEach(r => { try { if (r && r.state !== 'inactive') r.stop(); } catch { /* it has ended by itself: what it heard is used */ } });
      await Promise.race([Promise.all([over, besideOver]), new Promise<void>(done => { late = setTimeout(done, STOP_WAIT_MS); })]); clearTimeout(late);
      if (rec !== mine) return new Promise<never>(() => undefined); // left meanwhile: as before, nobody is told anything
      const mime = (mine.mimeType || (film ? 'video/webm' : 'audio/webm')).split(';')[0], blob = new Blob(chunks, { type: mime }), sound = second && sounds.length ? new Blob(sounds, { type: (second.mimeType || 'audio/webm').split(';')[0] }) : null;
      release(); rec = beside = null; chunks = []; sounds = []; startedAt = 0;
      if (!blob.size) throw new Error('Nothing recorded');
      return { blob, seconds: long, mime, ...(film && { sound }) };
    },
    cancel() { turn++; [rec, beside].forEach(r => { try { if (r && r.state !== 'inactive') r.stop(); } catch { /* already stopped */ } }); rec = beside = null; chunks = []; sounds = []; startedAt = heldAt = held = 0; release(); },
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
